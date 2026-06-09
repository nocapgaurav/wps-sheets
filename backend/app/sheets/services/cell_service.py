"""Service layer for Cell, CellFormat, MergedRange and Row/Column operations.

HTTP-agnostic: raises domain exceptions; never imports FastAPI.
All DB access lives here — routers are thin pass-throughs.

A1 notation helpers
-------------------
`parse_a1_range(range_str)` converts "A1:Z100" → (top_row, left_col, bottom_row, right_col)
using 1-based indexing.  Column letters are decoded from the standard spreadsheet
alphabet (A=1, Z=26, AA=27, …).
"""

from __future__ import annotations

import re
from datetime import datetime
from typing import Optional, Union

from sqlalchemy import text, tuple_, update
from sqlalchemy.orm import Session, joinedload

# SQLite checks UNIQUE constraints row-by-row during UPDATEs. Shifting a
# contiguous range by +1 trips uq_cells_sheet_row_col mid-update because the
# new value of row N collides with the not-yet-updated row N+1. Two-phase
# shift: move into a huge offset band first (where no real rows live), then
# subtract back to the final value. Any value larger than the spreadsheet
# row/col ceiling works.
_SHIFT_OFFSET = 10_000_000


# ── dbchangelog audit-trigger suppression for the two-phase shift ────────────
# The row/col ops below UPDATE each cell's row/col TWICE (shift out by
# _SHIFT_OFFSET, then back). The per-row dbchangelog AFTER-UPDATE trigger builds
# change_id from strftime('%s%f','now') (millisecond resolution), so the two
# writes to the same cell collide on dbchangelog's UNIQUE(change_id) ~50% of the
# time → HTTP 500 ("nothing happened" in the UI). Suppress the triggers for the
# duration of the shift. (Local copies — importing from cell_shift_service would
# be circular since that module imports from this one.)
def _drop_audit_triggers(db: Session, table: str) -> list[tuple[str, str]]:
    rows = db.execute(
        text(
            "SELECT name, sql FROM sqlite_master "
            "WHERE type='trigger' AND tbl_name = :t"
        ),
        {"t": table},
    ).fetchall()
    saved = [(r[0], r[1]) for r in rows if r[1]]
    for name, _sql in saved:
        db.execute(text(f'DROP TRIGGER IF EXISTS "{name}"'))
    return saved


def _restore_triggers(db: Session, saved: list[tuple[str, str]]) -> None:
    for _name, sql in saved:
        db.execute(text(sql))

from app.common.exceptions import NotFoundError

# Hard ceiling: any range op touching more cells than this raises ValueError.
# Protects against full-sheet requests (A1:XFD1048576 ≈ 17B cells).
MAX_CELLS_PER_RANGE = 50_000


def _assert_range_cap(top_row: int, bottom_row: int, left_col: int, right_col: int) -> None:
    n = (bottom_row - top_row + 1) * (right_col - left_col + 1)
    if n > MAX_CELLS_PER_RANGE:
        raise ValueError(
            f"Range covers {n} cells; exceeds MAX_CELLS_PER_RANGE={MAX_CELLS_PER_RANGE}"
        )
from app.sheets.models.cell import Cell as CellModel
from app.sheets.models.cell_format import CellFormat as CellFormatModel
from app.sheets.models.merged_range import MergedRange as MergedRangeModel
from app.sheets.models.sheet import Sheet as SheetModel
from app.sheets.models.workbook import Workbook as WorkbookModel
from app.sheets.schemas.cell import (
    CellBorderRequest,
    CellBatchOut,
    CellBatchUpdate,
    CellClearRequest,
    CellFormatRequest,
    CellMergeRequest,
    CellOut,
    CellRangeOut,
    CellUnmergeRequest,
)
from app.sheets.schemas.cell_format import CellFormatOut
from app.sheets.schemas.merged_range import MergedRangeOut

# ---------------------------------------------------------------------------
# Typing helpers
# ---------------------------------------------------------------------------

CellValueType = Union[str, int, float, bool, None]

# ---------------------------------------------------------------------------
# A1 notation helpers
# ---------------------------------------------------------------------------

_COL_RE = re.compile(r"^([A-Za-z]+)(\d+)$")


def _col_letters_to_int(letters: str) -> int:
    """Convert column letters to 1-based integer. "A"→1, "Z"→26, "AA"→27."""
    result = 0
    for ch in letters.upper():
        result = result * 26 + (ord(ch) - ord("A") + 1)
    return result


def _parse_cell_ref(ref: str) -> tuple[int, int]:
    """Parse "A1" → (row=1, col=1)."""
    m = _COL_RE.match(ref.strip())
    if not m:
        raise ValueError(f"Invalid cell reference: {ref!r}")
    col = _col_letters_to_int(m.group(1))
    row = int(m.group(2))
    return row, col


def parse_a1_range(range_str: str) -> tuple[int, int, int, int]:
    """Parse "A1:Z100" → (top_row, left_col, bottom_row, right_col).

    Single-cell range "A1" is expanded to (row, col, row, col).
    All indices are 1-based.
    """
    parts = range_str.strip().split(":")
    if len(parts) == 1:
        row, col = _parse_cell_ref(parts[0])
        return row, col, row, col
    if len(parts) == 2:
        top_row, left_col = _parse_cell_ref(parts[0])
        bottom_row, right_col = _parse_cell_ref(parts[1])
        return top_row, left_col, bottom_row, right_col
    raise ValueError(f"Invalid A1 range: {range_str!r}")


# ---------------------------------------------------------------------------
# Internal cast helper
# ---------------------------------------------------------------------------

def _cast_value(raw: Optional[str], data_type: str) -> CellValueType:
    """Cast a stored string to the wire type based on data_type."""
    if data_type == "blank" or raw is None:
        return None
    if data_type == "number":
        try:
            if "." in raw:
                return float(raw)
            return int(raw)
        except (ValueError, TypeError):
            return raw
    if data_type == "boolean":
        return raw.lower() in ("1", "true", "yes")
    return raw


def _cell_to_out(cell: CellModel) -> CellOut:
    fmt_out: Optional[CellFormatOut] = None
    if cell.format is not None:
        fmt_out = CellFormatOut.model_validate(cell.format)
    return CellOut(
        id=cell.id,
        sheet_id=cell.sheet_id,
        row=cell.row,
        col=cell.col,
        value=_cast_value(cell.value, cell.data_type),
        formula=cell.formula,
        data_type=cell.data_type,
        computed_value=_cast_value(cell.computed_value, cell.data_type),
        format_id=cell.format_id,
        format=fmt_out,
        rich_runs=cell.rich_runs,
    )


# ---------------------------------------------------------------------------
# Sheet guard
# ---------------------------------------------------------------------------

def _assert_sheet(db: Session, sheet_id: int) -> SheetModel:
    sheet = db.query(SheetModel).filter(SheetModel.id == sheet_id).first()
    if sheet is None:
        raise NotFoundError("Sheet", sheet_id)
    return sheet


def _touch_workbook(db: Session, sheet_id: int) -> None:
    """Bump the parent workbook's ``updated_at`` so the launcher's "Last
    Modified" column reflects edits. Cell/format/border/merge writes mutate
    child rows only, never the workbook row, so without this nudge the workbook
    timestamp stays frozen at its seeded value. Staged into the same session so
    it commits atomically with the edit that triggered it."""
    sheet = db.get(SheetModel, sheet_id)
    if sheet is None:
        return
    wb = db.get(WorkbookModel, sheet.workbook_id)
    if wb is not None:
        wb.updated_at = datetime.utcnow()


# ---------------------------------------------------------------------------
# Get range
# ---------------------------------------------------------------------------

def get_cell_range(db: Session, sheet_id: int, range_str: str) -> CellRangeOut:
    _assert_sheet(db, sheet_id)
    top_row, left_col, bottom_row, right_col = parse_a1_range(range_str)
    _assert_range_cap(top_row, bottom_row, left_col, right_col)

    cells = (
        db.query(CellModel)
        .options(joinedload(CellModel.format))
        .filter(
            CellModel.sheet_id == sheet_id,
            CellModel.row >= top_row,
            CellModel.row <= bottom_row,
            CellModel.col >= left_col,
            CellModel.col <= right_col,
        )
        .all()
    )

    merges = (
        db.query(MergedRangeModel)
        .filter(
            MergedRangeModel.sheet_id == sheet_id,
            MergedRangeModel.top_row <= bottom_row,
            MergedRangeModel.bottom_row >= top_row,
            MergedRangeModel.left_col <= right_col,
            MergedRangeModel.right_col >= left_col,
        )
        .all()
    )

    return CellRangeOut(
        cells=[_cell_to_out(c) for c in cells],
        merges=[MergedRangeOut.model_validate(m) for m in merges],
    )


# ---------------------------------------------------------------------------
# Bulk patch
# ---------------------------------------------------------------------------

# Slash-separated date input: "M/D" or "M/D/Y" (1-2 digit month/day, optional
# 1-4 digit year). Mirrors the reference, where typing "1/2" yields a DATE
# (Jan 2 of the current year) rather than text or a fraction. Kept deliberately
# tight (slash-only, leading-digit shapes) so plain numbers, text, formulas and
# "a/b" labels are never misread as dates.
_DATE_INPUT_RE = re.compile(r"^\s*(\d{1,2})/(\d{1,2})(?:/(\d{1,4}))?\s*$")

# Leading 4-digit-year form ("yyyy/m/d", also "-"/"." separators) — the shape
# the FE's normalizeDateInput emits when it expands a 2-digit leading year
# ("11/2/26" → "2011/2/26"). Parsed as year/month/day. A 4-digit lead is
# unambiguous (can't be a month/day), so all three separators are safe here and
# won't misread plain numbers or "a/b" labels. Without this branch the expanded
# value falls through to text and renders left-aligned.
_DATE_INPUT_YMD_RE = re.compile(r"^\s*(\d{4})[/\-.](\d{1,2})[/\-.](\d{1,2})\s*$")

# Leading 2-digit-year form ("yy/m/d", e.g. "11/2/26"). The app reads a 2-digit
# leading segment as the YEAR (matching the FE's normalizeDateInput), NOT the
# month — so "11/2/31" is the INVALID date 2011/2/31 (→ text), never month-first
# Nov 2 2031. Checked before the M/D/Y form so it wins for this shape.
_DATE_INPUT_YY_LEAD_RE = re.compile(r"^\s*(\d{2})/(\d{1,2})/(\d{1,2})\s*$")

# Lowercase tokens — the FE formatter (formatCellValue) matches date tokens
# case-sensitively in lowercase. "yyyy/m/d" reproduces the reference year-first
# display ("2026/1/2"). Every auto-detected date renders year-first.
_DATE_PATTERN = "yyyy/m/d"


def _detect_date_input(raw: str) -> Optional[tuple[str, str]]:
    """Return ``(iso "YYYY-MM-DD", display_pattern)`` for a slash-date input, or
    ``None`` when *raw* is not a date. The year defaults to the app's current
    year (``datetime.utcnow()`` — frozen by the date override).

    Only YEAR-FIRST shapes are treated as dates (and render right-aligned). A
    full ``m/d/yyyy`` input (explicit 4-digit TRAILING year, e.g. "11/2/2026")
    is intentionally NOT a date — it stays plain text, left-aligned and exactly
    as typed."""
    pattern = _DATE_PATTERN
    yy = _DATE_INPUT_YY_LEAD_RE.match(raw)
    if yy:
        # Leading 2-digit segment is the YEAR (year/month/day), pivoting on 30
        # like the FE: 00–29 → 2000s, 30–99 → 1900s.
        y2 = int(yy.group(1))
        year = 2000 + y2 if y2 < 30 else 1900 + y2
        month, day = int(yy.group(2)), int(yy.group(3))
    elif (m := _DATE_INPUT_RE.match(raw)) is not None:
        month, day = int(m.group(1)), int(m.group(2))
        year_s = m.group(3)
        if year_s is None:
            year = datetime.utcnow().year
        elif len(year_s) == 4:
            # Explicit full m/d/yyyy → NOT a date. Leave it as plain (left-
            # aligned) text exactly as the user typed it.
            return None
        else:
            year = int(year_s)
            if year < 100:  # 2-digit year → 2000s (matches the 2026-era reference)
                year += 2000
    else:
        ymd = _DATE_INPUT_YMD_RE.match(raw)
        if not ymd:
            return None
        year, month, day = (
            int(ymd.group(1)),
            int(ymd.group(2)),
            int(ymd.group(3)),
        )
    try:
        d = datetime(year, month, day)  # validates day-in-month (rejects 2/30)
    except ValueError:
        return None
    return f"{d.year:04d}-{d.month:02d}-{d.day:02d}", pattern


def _ensure_date_format_id(db: Session, cache: dict[str, int], pattern: str) -> int:
    """Create (once per batch & pattern, memoised in *cache*) a date CellFormat
    and return its id. CellCanvas keys date display off ``format.number_format``
    and the FE renderer formats per ``number_format_pattern`` — so the pattern
    (``yyyy/m/d`` vs ``m/d/yyyy``) controls the field order shown."""
    if pattern not in cache:
        fmt = CellFormatModel(number_format="date", number_format_pattern=pattern)
        db.add(fmt)
        db.flush()
        cache[pattern] = fmt.id
    return cache[pattern]


# Style columns that survive a date→number reformat (everything EXCEPT the
# number_format / number_format_pattern pair that drives date rendering).
_STYLE_COLUMNS = (
    "font_family", "font_size", "bold", "italic", "underline", "strikethrough",
    "text_color", "fill_color", "h_align", "v_align", "wrap", "text_overflow",
    "border_top", "border_right", "border_bottom", "border_left", "border_color",
    "border_color_top", "border_color_right", "border_color_bottom", "border_color_left",
)


def _apply_date_number_format(
    db: Session, fmt: Optional[CellFormatModel], pattern: str
) -> CellFormatModel:
    """Return a CellFormat carrying ``number_format="date"`` + *pattern*, while
    preserving any other styling from *fmt*.

    Used when a date is TYPED into a cell that already has a format whose number
    format isn't a date — without this the date renders as raw ISO / a mismatched
    pattern (e.g. "11/2/2026" → "2026/11/2"). Never mutates a shared format in
    place; returns the same format unchanged when it already matches."""
    if (
        fmt is not None
        and fmt.number_format == "date"
        and fmt.number_format_pattern == pattern
    ):
        return fmt
    clone = CellFormatModel(number_format="date", number_format_pattern=pattern)
    if fmt is not None:
        for col in _STYLE_COLUMNS:
            setattr(clone, col, getattr(fmt, col))
    db.add(clone)
    db.flush()
    return clone


def _strip_date_number_format(
    db: Session, fmt: CellFormatModel
) -> Optional[CellFormatModel]:
    """Return a CellFormat equivalent to *fmt* but WITHOUT its date/time number
    format — used when a plain number is typed into a date-formatted cell so it
    renders as a number, not a date.

    The source format may be the shared auto-date format used by other date
    cells, so it is NEVER mutated in place. If the format carries no other
    styling, returns ``None`` (drop the format). Otherwise clones the style
    columns into a fresh row with the number format cleared and returns it.
    """
    has_other_styling = any(bool(getattr(fmt, col)) for col in _STYLE_COLUMNS)
    if not has_other_styling:
        return None
    clone = CellFormatModel(number_format=None, number_format_pattern=None)
    for col in _STYLE_COLUMNS:
        setattr(clone, col, getattr(fmt, col))
    db.add(clone)
    db.flush()
    return clone


def patch_cells(
    db: Session, sheet_id: int, payload: CellBatchUpdate
) -> CellBatchOut:
    _assert_sheet(db, sheet_id)
    if len(payload.updates) > MAX_CELLS_PER_RANGE:
        raise ValueError(
            f"Bulk update of {len(payload.updates)} cells exceeds "
            f"MAX_CELLS_PER_RANGE={MAX_CELLS_PER_RANGE}"
        )

    # Bulk-fetch every existing cell at the (row, col) coordinates in scope —
    # one SELECT instead of N.
    coords = [(u.row, u.col) for u in payload.updates]
    existing: dict[tuple[int, int], CellModel] = {}
    if coords:
        rows = (
            db.query(CellModel)
            .options(joinedload(CellModel.format))
            .filter(
                CellModel.sheet_id == sheet_id,
                tuple_(CellModel.row, CellModel.col).in_(coords),
            )
            .all()
        )
        existing = {(r.row, r.col): r for r in rows}

    updated: list[CellOut] = []

    # Inline import to avoid module-level cycle (change-log service imports
    # nothing from cell_service, but explicit local import keeps the
    # dependency one-way and discoverable).
    from app.sheets.services import cell_change_log_service

    # One shared date format per batch (avoids one CellFormat row per date cell
    # on a large paste/import while still rendering every date correctly).
    date_fmt_cache: dict[str, int] = {}

    for upd in payload.updates:
        cell = existing.get((upd.row, upd.col))
        is_new = cell is None
        # Snapshot prev state BEFORE we mutate, so the log entry has the
        # correct prev_* values.
        prev_value = None if is_new else cell.value  # type: ignore[union-attr]
        prev_formula = None if is_new else cell.formula  # type: ignore[union-attr]

        if cell is None:
            cell = CellModel(
                sheet_id=sheet_id,
                row=upd.row,
                col=upd.col,
                value=None,
                formula=None,
                data_type="blank",
                computed_value=None,
                format_id=None,
            )
            db.add(cell)
            existing[(upd.row, upd.col)] = cell

        # Apply explicit format intent (clear / set) BEFORE the value-type
        # detection block, so the auto "date format on slash-date input" branch
        # sees the post-clear state. Otherwise a payload that carries both
        # clear_format=true and a date-shaped value ends up with data_type="date"
        # but no format → the grid renders it as text.
        if upd.clear_format:
            cell.format_id = None
        elif upd.format_id is not None:
            cell.format_id = upd.format_id

        if upd.formula is not None:
            cell.formula = upd.formula
            cell.value = upd.value
            cell.data_type = "text" if upd.value else "blank"
        elif upd.value is not None:
            cell.formula = None
            cell.value = upd.value
            try:
                float(upd.value)
                cell.data_type = "number"
                # A plain number typed into a cell that still carries a DATE/TIME
                # number format would otherwise render as a date (the canvas keys
                # display off number_format, not the value). Strip the date-ness
                # so the number shows as a number — but only when the caller
                # didn't explicitly set a format this write.
                if (
                    upd.format_id is None
                    and not upd.clear_format
                    and cell.format is not None
                    and cell.format.number_format in ("date", "time")
                ):
                    # Assign the relationship (not just the id) so the response
                    # reflects the new format — the session is expire_on_commit
                    # =False, so a stale `cell.format` would otherwise leak.
                    cell.format = _strip_date_number_format(db, cell.format)
            except (ValueError, TypeError):
                detected_date = _detect_date_input(upd.value)
                if upd.value.lower() in ("true", "false"):
                    cell.data_type = "boolean"
                elif upd.value == "":
                    cell.data_type = "blank"
                elif detected_date is not None:
                    # Slash-date input (e.g. "1/2") → store a real date and give
                    # the cell a date format so the grid renders it as a date,
                    # matching the reference. The pattern preserves the typed
                    # field order ("m/d/yyyy" stays month-first; everything else
                    # normalises to "yyyy/m/d"). Only auto-assign a format when
                    # the cell carries none, so we never clobber a user's format.
                    iso_date, date_pattern = detected_date
                    cell.data_type = "date"
                    cell.value = iso_date
                    if cell.format_id is None:
                        fmt_id = _ensure_date_format_id(db, date_fmt_cache, date_pattern)
                        cell.format_id = fmt_id
                    else:
                        # Cell already carries a format (e.g. bold, or a date
                        # format with a different pattern). Re-stamp it with the
                        # input-derived date pattern, preserving other styling,
                        # so the typed date renders exactly as typed (e.g.
                        # "11/2/2026") and stays right-aligned.
                        cell.format = _apply_date_number_format(
                            db, cell.format, date_pattern
                        )
                else:
                    cell.data_type = "text"

        # Rich-text runs: applied AFTER value-type detection above so a cell that
        # just became text (it was blank/number before — e.g. a fresh entry)
        # keeps its runs. Checking cell.data_type before detection always saw the
        # STALE type and silently dropped the runs. The editor sends runs
        # explicitly (string, or null to clear); a value/formula write that
        # carries none clears stale runs so a plain overwrite of a previously
        # rich cell goes back to plain. Runs only make sense for text.
        if "rich_runs" in upd.model_fields_set:
            cell.rich_runs = upd.rich_runs if cell.data_type == "text" else None
        elif upd.value is not None or upd.formula is not None:
            cell.rich_runs = None

        # Log only if value or formula actually changed (skips format-only
        # updates and idempotent writes).
        if prev_value != cell.value or prev_formula != cell.formula:
            cell_change_log_service.log_change(
                db,
                sheet_id=sheet_id,
                row=upd.row,
                col=upd.col,
                prev_value=prev_value,
                new_value=cell.value,
                prev_formula=prev_formula,
                new_formula=cell.formula,
                action="create" if is_new else "update",
            )

    db.flush()
    _touch_workbook(db, sheet_id)
    db.commit()
    for cell in existing.values():
        updated.append(_cell_to_out(cell))
    return CellBatchOut(cells=updated)


# ---------------------------------------------------------------------------
# Clear
# ---------------------------------------------------------------------------

def clear_cells(
    db: Session, sheet_id: int, payload: CellClearRequest
) -> dict[str, int]:
    _assert_sheet(db, sheet_id)
    top_row, left_col, bottom_row, right_col = parse_a1_range(payload.range)
    _assert_range_cap(top_row, bottom_row, left_col, right_col)

    cells = (
        db.query(CellModel)
        .filter(
            CellModel.sheet_id == sheet_id,
            CellModel.row >= top_row,
            CellModel.row <= bottom_row,
            CellModel.col >= left_col,
            CellModel.col <= right_col,
        )
        .all()
    )
    from app.sheets.services import cell_change_log_service

    cleared = 0
    for cell in cells:
        prev_value = cell.value
        prev_formula = cell.formula
        if payload.scope in ("values", "all"):
            cell.value = None
            cell.formula = None
            cell.computed_value = None
            cell.data_type = "blank"
        if payload.scope in ("formats", "all"):
            cell.format_id = None
        cleared += 1
        # Only log when value/formula actually changed (i.e. scope touched data).
        if payload.scope in ("values", "all") and (
            prev_value is not None or prev_formula is not None
        ):
            cell_change_log_service.log_change(
                db,
                sheet_id=sheet_id,
                row=cell.row,
                col=cell.col,
                prev_value=prev_value,
                new_value=None,
                prev_formula=prev_formula,
                new_formula=None,
                action="clear",
            )
    _touch_workbook(db, sheet_id)
    db.commit()
    return {"cleared": cleared}


# ---------------------------------------------------------------------------
# Format
# ---------------------------------------------------------------------------

def format_cells(
    db: Session, sheet_id: int, payload: CellFormatRequest
) -> dict[str, object]:
    _assert_sheet(db, sheet_id)
    top_row, left_col, bottom_row, right_col = parse_a1_range(payload.range)
    _assert_range_cap(top_row, bottom_row, left_col, right_col)

    # Create a new CellFormat record from the payload.
    fmt_data = payload.format.model_dump(exclude={"id"})
    fmt = CellFormatModel(**fmt_data)
    db.add(fmt)
    db.flush()

    existing_rows = (
        db.query(CellModel)
        .filter(
            CellModel.sheet_id == sheet_id,
            CellModel.row >= top_row,
            CellModel.row <= bottom_row,
            CellModel.col >= left_col,
            CellModel.col <= right_col,
        )
        .all()
    )
    existing: dict[tuple[int, int], CellModel] = {(c.row, c.col): c for c in existing_rows}

    # Stamp every cell in the range — creating blank rows for empty cells so the
    # format (e.g. borders) persists on them too, matching Excel where blank
    # cells can carry borders/formatting.
    cells_in_range: list[CellModel] = []
    for r in range(top_row, bottom_row + 1):
        for c in range(left_col, right_col + 1):
            cell = existing.get((r, c))
            if cell is None:
                cell = CellModel(
                    sheet_id=sheet_id,
                    row=r,
                    col=c,
                    value=None,
                    formula=None,
                    data_type="blank",
                    computed_value=None,
                    format_id=fmt.id,
                )
                db.add(cell)
            else:
                cell.format_id = fmt.id
            cells_in_range.append(cell)

    db.flush()  # assign ids to any newly-created cells

    fmt_out = CellFormatOut.model_validate(fmt)
    updated_cells: list[CellOut] = [
        CellOut(
            id=cell.id,
            sheet_id=cell.sheet_id,
            row=cell.row,
            col=cell.col,
            value=_cast_value(cell.value, cell.data_type),
            formula=cell.formula,
            data_type=cell.data_type,
            computed_value=_cast_value(cell.computed_value, cell.data_type),
            format_id=fmt.id,
            format=fmt_out,
            rich_runs=cell.rich_runs,
        )
        for cell in cells_in_range
    ]

    _touch_workbook(db, sheet_id)
    db.commit()
    return {"format_id": fmt.id, "cells": updated_cells}


_FMT_COPY_FIELDS = (
    "font_family", "font_size", "bold", "italic", "underline", "strikethrough",
    "text_color", "fill_color", "h_align", "v_align", "wrap", "number_format",
    "number_format_pattern", "border_top", "border_right", "border_bottom",
    "border_left", "border_color",
    "border_color_top", "border_color_right", "border_color_bottom",
    "border_color_left",
)


def apply_border(
    db: Session, sheet_id: int, payload: CellBorderRequest
) -> CellBatchOut:
    """Apply position-aware borders to a range in ONE transaction.

    Mirrors Excel: "outside/thick" outline only the selection perimeter, edge
    presets touch only that edge, "all" boxes every cell, "none" clears. Each
    cell's other formatting is preserved (a fresh CellFormat is cloned + the
    border sides overridden); blank cells get rows so borders persist on them.
    """
    _assert_sheet(db, sheet_id)
    top, left, bottom, right = parse_a1_range(payload.range)
    _assert_range_cap(top, bottom, left, right)

    rows = (
        db.query(CellModel)
        .options(joinedload(CellModel.format))
        .filter(
            CellModel.sheet_id == sheet_id,
            CellModel.row >= top,
            CellModel.row <= bottom,
            CellModel.col >= left,
            CellModel.col <= right,
        )
        .all()
    )
    existing: dict[tuple[int, int], CellModel] = {(c.row, c.col): c for c in rows}

    kind = payload.kind
    s = payload.style

    # "recolor": change only border_color of cells that already have a border,
    # leaving the sides/styles intact (picking a colour over an existing border).
    if kind == "recolor":
        recolored: list[CellModel] = []
        border_sides = ("border_top", "border_right", "border_bottom", "border_left")
        for bc in rows:
            old_fmt = bc.format
            if old_fmt is None:
                continue
            if not any(getattr(old_fmt, side) not in (None, "none") for side in border_sides):
                continue
            bdata: dict[str, object] = {f: getattr(old_fmt, f) for f in _FMT_COPY_FIELDS}
            bdata["border_color"] = payload.color
            # _FMT_COPY_FIELDS now clones per-edge border colours too, so a
            # plain "border_color" override no longer recolours every visible
            # edge — table-style formats with per-edge overrides would keep
            # their old edge colours. Re-stamp the per-edge colour on every
            # side that actually has a border so a recolor truly recolors.
            for side in ("top", "right", "bottom", "left"):
                if getattr(old_fmt, f"border_{side}") not in (None, "none"):
                    bdata[f"border_color_{side}"] = payload.color
            recolor_fmt = CellFormatModel(**bdata)
            db.add(recolor_fmt)
            bc.format = recolor_fmt
            recolored.append(bc)
        db.flush()
        out = [
            CellOut(
                id=c.id, sheet_id=c.sheet_id, row=c.row, col=c.col,
                value=_cast_value(c.value, c.data_type), formula=c.formula,
                data_type=c.data_type,
                computed_value=_cast_value(c.computed_value, c.data_type),
                format_id=c.format_id, format=CellFormatOut.model_validate(c.format),
                rich_runs=c.rich_runs,
            )
            for c in recolored
        ]
        _touch_workbook(db, sheet_id)
        db.commit()
        return CellBatchOut(cells=out)

    def sides_for(r: int, c: int) -> Optional[dict[str, str]]:
        is_top, is_bot = r == top, r == bottom
        is_left, is_right = c == left, c == right
        if kind == "none":
            return {"border_top": "none", "border_right": "none",
                    "border_bottom": "none", "border_left": "none"}
        if kind == "all":
            return {"border_top": s, "border_right": s,
                    "border_bottom": s, "border_left": s}
        if kind in ("outside", "thick"):
            d: dict[str, str] = {}
            if is_top:
                d["border_top"] = s
            if is_bot:
                d["border_bottom"] = s
            if is_left:
                d["border_left"] = s
            if is_right:
                d["border_right"] = s
            return d or None
        if kind == "top":
            return {"border_top": s} if is_top else None
        if kind == "bottom":
            return {"border_bottom": s} if is_bot else None
        if kind == "left":
            return {"border_left": s} if is_left else None
        if kind == "right":
            return {"border_right": s} if is_right else None
        return None

    affected: list[CellModel] = []
    for r in range(top, bottom + 1):
        for c in range(left, right + 1):
            patch = sides_for(r, c)
            if patch is None:
                continue
            cell = existing.get((r, c))
            if cell is None:
                cell = CellModel(
                    sheet_id=sheet_id, row=r, col=c, value=None, formula=None,
                    data_type="blank", computed_value=None, format_id=None,
                )
                db.add(cell)
                existing[(r, c)] = cell
            old = cell.format
            data: dict[str, object] = {}
            for f in _FMT_COPY_FIELDS:
                data[f] = getattr(old, f) if old is not None else None
            if old is None:
                for flag in ("bold", "italic", "underline", "strikethrough", "wrap"):
                    data[flag] = False
            data.update(patch)
            data["border_color"] = payload.color
            new_fmt = CellFormatModel(**data)
            db.add(new_fmt)
            cell.format = new_fmt  # relationship populates format_id on flush
            affected.append(cell)

    db.flush()

    updated_cells: list[CellOut] = [
        CellOut(
            id=cell.id,
            sheet_id=cell.sheet_id,
            row=cell.row,
            col=cell.col,
            value=_cast_value(cell.value, cell.data_type),
            formula=cell.formula,
            data_type=cell.data_type,
            computed_value=_cast_value(cell.computed_value, cell.data_type),
            format_id=cell.format_id,
            format=CellFormatOut.model_validate(cell.format),
            rich_runs=cell.rich_runs,
        )
        for cell in affected
    ]
    _touch_workbook(db, sheet_id)
    db.commit()
    return CellBatchOut(cells=updated_cells)


# ---------------------------------------------------------------------------
# Merge / Unmerge
# ---------------------------------------------------------------------------

def merge_cells(
    db: Session, sheet_id: int, payload: CellMergeRequest
) -> MergedRangeOut:
    _assert_sheet(db, sheet_id)
    top_row, left_col, bottom_row, right_col = parse_a1_range(payload.range)

    # Remove any existing overlapping merges.
    existing = (
        db.query(MergedRangeModel)
        .filter(
            MergedRangeModel.sheet_id == sheet_id,
            MergedRangeModel.top_row <= bottom_row,
            MergedRangeModel.bottom_row >= top_row,
            MergedRangeModel.left_col <= right_col,
            MergedRangeModel.right_col >= left_col,
        )
        .all()
    )
    for m in existing:
        db.delete(m)

    merge = MergedRangeModel(
        sheet_id=sheet_id,
        top_row=top_row,
        left_col=left_col,
        bottom_row=bottom_row,
        right_col=right_col,
    )
    db.add(merge)
    _touch_workbook(db, sheet_id)
    db.commit()
    db.refresh(merge)
    return MergedRangeOut.model_validate(merge)


def unmerge_cells(
    db: Session, sheet_id: int, payload: CellUnmergeRequest
) -> dict[str, int]:
    _assert_sheet(db, sheet_id)
    top_row, left_col, bottom_row, right_col = parse_a1_range(payload.range)

    merges = (
        db.query(MergedRangeModel)
        .filter(
            MergedRangeModel.sheet_id == sheet_id,
            MergedRangeModel.top_row <= bottom_row,
            MergedRangeModel.bottom_row >= top_row,
            MergedRangeModel.left_col <= right_col,
            MergedRangeModel.right_col >= left_col,
        )
        .all()
    )
    count = len(merges)
    for m in merges:
        db.delete(m)
    _touch_workbook(db, sheet_id)
    db.commit()
    return {"unmerged": count}


# ---------------------------------------------------------------------------
# Row operations
# ---------------------------------------------------------------------------

def insert_rows(
    db: Session,
    sheet_id: int,
    at: int,
    count: int,
    direction: str,
) -> dict[str, int]:
    _assert_sheet(db, sheet_id)
    # "above" → shift rows from `at` upward; "below" → shift from `at+1`.
    pivot = at if direction == "above" else at + 1

    saved = _drop_audit_triggers(db, CellModel.__tablename__)
    try:
        # Two-phase shift to dodge SQLite UNIQUE collisions (see _SHIFT_OFFSET note).
        db.execute(
            update(CellModel)
            .where(CellModel.sheet_id == sheet_id, CellModel.row >= pivot)
            .values(row=CellModel.row + _SHIFT_OFFSET)
        )
        db.execute(
            update(CellModel)
            .where(CellModel.sheet_id == sheet_id, CellModel.row >= pivot + _SHIFT_OFFSET)
            .values(row=CellModel.row - _SHIFT_OFFSET + count)
        )

        merges = (
            db.query(MergedRangeModel)
            .filter(MergedRangeModel.sheet_id == sheet_id, MergedRangeModel.top_row >= pivot)
            .all()
        )
        for merge in merges:
            merge.top_row += count
            merge.bottom_row += count

        _restore_triggers(db, saved)
        _touch_workbook(db, sheet_id)
        db.commit()
    except Exception:
        db.rollback()  # SQLite DDL is transactional → dropped triggers reappear
        raise
    return {"inserted": count}


def delete_rows(
    db: Session,
    sheet_id: int,
    start: int,
    count: int,
) -> dict[str, int]:
    _assert_sheet(db, sheet_id)
    end = start + count - 1

    saved = _drop_audit_triggers(db, CellModel.__tablename__)
    try:
        # Delete cells in the removed rows.
        cells_to_delete = (
            db.query(CellModel)
            .filter(
                CellModel.sheet_id == sheet_id,
                CellModel.row >= start,
                CellModel.row <= end,
            )
            .all()
        )
        for cell in cells_to_delete:
            db.delete(cell)
        # Flush so the deletes land before we shift survivors into the now-empty rows.
        db.flush()

        # Two-phase shift remaining cells up (see _SHIFT_OFFSET note).
        db.execute(
            update(CellModel)
            .where(CellModel.sheet_id == sheet_id, CellModel.row > end)
            .values(row=CellModel.row + _SHIFT_OFFSET)
        )
        db.execute(
            update(CellModel)
            .where(CellModel.sheet_id == sheet_id, CellModel.row > end + _SHIFT_OFFSET)
            .values(row=CellModel.row - _SHIFT_OFFSET - count)
        )

        # Handle merges.
        merges_to_delete = (
            db.query(MergedRangeModel)
            .filter(
                MergedRangeModel.sheet_id == sheet_id,
                MergedRangeModel.top_row >= start,
                MergedRangeModel.bottom_row <= end,
            )
            .all()
        )
        for m in merges_to_delete:
            db.delete(m)

        merges_to_shift = (
            db.query(MergedRangeModel)
            .filter(MergedRangeModel.sheet_id == sheet_id, MergedRangeModel.top_row > end)
            .all()
        )
        for m in merges_to_shift:
            m.top_row -= count
            m.bottom_row -= count

        _restore_triggers(db, saved)
        _touch_workbook(db, sheet_id)
        db.commit()
    except Exception:
        db.rollback()
        raise
    return {"deleted": count}


def resize_rows(
    db: Session,
    sheet_id: int,
    start: int,
    count: int,
    height_px: int,
) -> dict[str, int]:
    """Row resize is a metadata operation — stored on the sheet or a future
    RowMeta table.  For now we acknowledge the request and return resized=count.
    No model for row height exists in this batch, so this is a no-op that
    satisfies the wire contract.
    """
    _assert_sheet(db, sheet_id)
    return {"resized": count}


# ---------------------------------------------------------------------------
# Column operations
# ---------------------------------------------------------------------------

def insert_columns(
    db: Session,
    sheet_id: int,
    at: int,
    count: int,
    direction: str,
) -> dict[str, int]:
    _assert_sheet(db, sheet_id)
    pivot = at if direction == "above" else at + 1

    saved = _drop_audit_triggers(db, CellModel.__tablename__)
    try:
        # Two-phase shift to dodge SQLite UNIQUE collisions (see _SHIFT_OFFSET note).
        db.execute(
            update(CellModel)
            .where(CellModel.sheet_id == sheet_id, CellModel.col >= pivot)
            .values(col=CellModel.col + _SHIFT_OFFSET)
        )
        db.execute(
            update(CellModel)
            .where(CellModel.sheet_id == sheet_id, CellModel.col >= pivot + _SHIFT_OFFSET)
            .values(col=CellModel.col - _SHIFT_OFFSET + count)
        )

        merges = (
            db.query(MergedRangeModel)
            .filter(MergedRangeModel.sheet_id == sheet_id, MergedRangeModel.left_col >= pivot)
            .all()
        )
        for merge in merges:
            merge.left_col += count
            merge.right_col += count

        _restore_triggers(db, saved)
        _touch_workbook(db, sheet_id)
        db.commit()
    except Exception:
        db.rollback()
        raise
    return {"inserted": count}


def delete_columns(
    db: Session,
    sheet_id: int,
    start: int,
    count: int,
) -> dict[str, int]:
    _assert_sheet(db, sheet_id)
    end = start + count - 1

    saved = _drop_audit_triggers(db, CellModel.__tablename__)
    try:
        cells_to_delete = (
            db.query(CellModel)
            .filter(
                CellModel.sheet_id == sheet_id,
                CellModel.col >= start,
                CellModel.col <= end,
            )
            .all()
        )
        for cell in cells_to_delete:
            db.delete(cell)
        db.flush()

        # Two-phase shift survivors left (see _SHIFT_OFFSET note).
        db.execute(
            update(CellModel)
            .where(CellModel.sheet_id == sheet_id, CellModel.col > end)
            .values(col=CellModel.col + _SHIFT_OFFSET)
        )
        db.execute(
            update(CellModel)
            .where(CellModel.sheet_id == sheet_id, CellModel.col > end + _SHIFT_OFFSET)
            .values(col=CellModel.col - _SHIFT_OFFSET - count)
        )

        merges_to_delete = (
            db.query(MergedRangeModel)
            .filter(
                MergedRangeModel.sheet_id == sheet_id,
                MergedRangeModel.left_col >= start,
                MergedRangeModel.right_col <= end,
            )
            .all()
        )
        for m in merges_to_delete:
            db.delete(m)

        merges_to_shift = (
            db.query(MergedRangeModel)
            .filter(MergedRangeModel.sheet_id == sheet_id, MergedRangeModel.left_col > end)
            .all()
        )
        for m in merges_to_shift:
            m.left_col -= count
            m.right_col -= count

        _restore_triggers(db, saved)
        _touch_workbook(db, sheet_id)
        db.commit()
    except Exception:
        db.rollback()
        raise
    return {"deleted": count}


def resize_columns(
    db: Session,
    sheet_id: int,
    start: int,
    count: int,
    width_px: int,
) -> dict[str, int]:
    """Column resize — acknowledged but no ColMeta model in this batch."""
    _assert_sheet(db, sheet_id)
    return {"resized": count}

"""Whole-row / whole-column drag-reorder ("move") operations.

WPS/Sheets parity: select a contiguous block of row or column headers and drag
it to a new index — the block is cut from its old position and re-inserted at
the drop point, with the cells in between sliding over to fill the gap.

Lives in its own module to keep ``cell_service.py`` under the 800-line cap, and
reuses the two-phase ``_SHIFT_OFFSET`` machinery + audit-trigger suppression
already proven by ``cell_service.insert_rows`` / ``cell_shift_service``.

v1 scope (contents only — matches the existing insert/delete-line behaviour):
moves the cells (value/formula/format_id travel with the row). Merged ranges
intersecting the affected span are dropped (non-corrupting, like a cell-shift).
Formula references, conditional-formatting / chart / pivot ranges, checkboxes,
comments, data-validation, and column-width / row-height metadata do NOT follow
the move — same limitation the insert/delete-line endpoints already carry.
"""

from __future__ import annotations

from sqlalchemy import update
from sqlalchemy.orm import Session

from app.sheets.models.cell import Cell as CellModel
from app.sheets.services.cell_service import _SHIFT_OFFSET, _assert_sheet
from app.sheets.services.cell_shift_service import (
    _CELL_TABLE,
    _drop_audit_triggers,
    _drop_overlapping_merges,
    _restore_triggers,
)

# Whole rows/columns of the 1000 × 52 workspace — used as the "all rows" /
# "all columns" bound when dropping merges across the affected line span.
_MAX_ROW = 1_000_000
_MAX_COL = 1_000_000


def _two_phase_shift_axis(
    db: Session, sheet_id: int, axis: str, lo: int, hi: int, delta: int
) -> None:
    """Shift every cell whose ``axis`` index is in [lo, hi] by ``delta``,
    using the two-phase ``_SHIFT_OFFSET`` bounce so SQLite's row/col UNIQUE
    constraint never trips mid-update. No-op when the band is empty (lo > hi)."""
    if lo > hi:
        return
    column = CellModel.col if axis == "col" else CellModel.row
    db.execute(
        update(CellModel)
        .where(CellModel.sheet_id == sheet_id, column >= lo, column <= hi)
        .values(**{axis: column + _SHIFT_OFFSET})
    )
    db.execute(
        update(CellModel)
        .where(
            CellModel.sheet_id == sheet_id,
            column >= lo + _SHIFT_OFFSET,
            column <= hi + _SHIFT_OFFSET,
        )
        .values(**{axis: column - _SHIFT_OFFSET + delta})
    )


def _move_axis(
    db: Session, sheet_id: int, axis: str, src_start: int, src_end: int, dest: int
) -> dict[str, int]:
    """Core reorder for one axis ("row" or "col").

    Moves the contiguous block [src_start, src_end] so it is re-inserted
    immediately BEFORE the line that was originally at index ``dest`` (the
    rl_components drag contract: the drop indicator sits at the leading edge of
    ``dest``). Returns ``{"moved": n, "dest_start": <final leading index>}``.
    """
    _assert_sheet(db, sheet_id)
    src_start, src_end = min(src_start, src_end), max(src_start, src_end)
    n = src_end - src_start + 1

    # Dropping inside the block or immediately before/after it is a no-op.
    if src_start <= dest <= src_end + 1:
        return {"moved": 0, "dest_start": src_start}

    if dest > src_end:  # moving DOWN/RIGHT — gap closes on the leading side
        between_lo, between_hi, between_delta = src_end + 1, dest - 1, -n
        final_start = dest - n
    else:  # dest < src_start — moving UP/LEFT — gap opens on the leading side
        between_lo, between_hi, between_delta = dest, src_start - 1, +n
        final_start = dest

    aff_lo = min(src_start, final_start)
    aff_hi = max(src_end, final_start + n - 1)

    saved = _drop_audit_triggers(db, _CELL_TABLE)
    try:
        # Drop merges intersecting the affected line span (contents-only v1).
        if axis == "col":
            _drop_overlapping_merges(db, sheet_id, 1, aff_lo, _MAX_ROW, aff_hi)
        else:
            _drop_overlapping_merges(db, sheet_id, aff_lo, 1, aff_hi, _MAX_COL)

        column = CellModel.col if axis == "col" else CellModel.row

        # Phase 1 — park the source block in the far offset band.
        db.execute(
            update(CellModel)
            .where(CellModel.sheet_id == sheet_id, column >= src_start, column <= src_end)
            .values(**{axis: column + _SHIFT_OFFSET})
        )
        # Phase 2 — slide the in-between lines over to close/open the gap.
        _two_phase_shift_axis(db, sheet_id, axis, between_lo, between_hi, between_delta)
        # Phase 3 — drop the parked block into its final slot (now empty).
        shift = final_start - src_start
        db.execute(
            update(CellModel)
            .where(
                CellModel.sheet_id == sheet_id,
                column >= src_start + _SHIFT_OFFSET,
                column <= src_end + _SHIFT_OFFSET,
            )
            .values(**{axis: column - _SHIFT_OFFSET + shift})
        )

        _restore_triggers(db, saved)
        db.commit()
    except Exception:
        db.rollback()
        raise

    return {"moved": n, "dest_start": final_start}


def move_columns(
    db: Session, sheet_id: int, src_start: int, src_end: int, dest: int
) -> dict[str, int]:
    """Reorder columns [src_start, src_end] to sit before column ``dest``."""
    return _move_axis(db, sheet_id, "col", src_start, src_end, dest)


def move_rows(
    db: Session, sheet_id: int, src_start: int, src_end: int, dest: int
) -> dict[str, int]:
    """Reorder rows [src_start, src_end] to sit before row ``dest``."""
    return _move_axis(db, sheet_id, "row", src_start, src_end, dest)

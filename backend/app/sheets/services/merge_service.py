"""Merge / unmerge cell operations for the sheets silo.

Split out of ``cell_service`` (which is at the 800-line cap) so the six WPS
merge behaviours live in one focused module:

  merge_center   one rectangular merge over the whole selection (top-left value
                 kept; the caller centres it via the format API)
  merge_by_row   one merge per row, spanning all selected columns
  merge_same     per column, merge consecutive vertical runs of equal values
  merge_content  one rectangular merge; concatenate every non-empty value
                 (row-major) into the top-left cell
  unmerge        drop every merge overlapping the selection
  split_fill     unmerge, then backfill every covered cell with the merge's
                 top-left value

A merge is a pure overlay (a ``sheets_merged_range`` row); underlying cell
values are left untouched EXCEPT where a behaviour explicitly rewrites them
(merge_content concatenates, split_fill backfills).
"""

from __future__ import annotations

from sqlalchemy.orm import Session

from app.sheets.models.cell import Cell as CellModel
from app.sheets.models.merged_range import MergedRange as MergedRangeModel
from app.sheets.schemas.cell import CellMergeRequest, CellSplitFillRequest, CellUnmergeRequest
from app.sheets.schemas.merged_range import MergedRangeOut
from app.sheets.services.cell_service import _assert_sheet, parse_a1_range

# Legacy kinds (sent by older clients) mapped onto the current behaviour set.
_KIND_ALIASES = {
    "merge_all": "merge_center",
    "merge_vertical": "merge_center",
    "merge_horizontal": "merge_by_row",
}


def _overlapping_merges(
    db: Session, sheet_id: int, top: int, left: int, bottom: int, right: int
) -> list[MergedRangeModel]:
    return (
        db.query(MergedRangeModel)
        .filter(
            MergedRangeModel.sheet_id == sheet_id,
            MergedRangeModel.top_row <= bottom,
            MergedRangeModel.bottom_row >= top,
            MergedRangeModel.left_col <= right,
            MergedRangeModel.right_col >= left,
        )
        .all()
    )


def _clear_overlaps(
    db: Session, sheet_id: int, top: int, left: int, bottom: int, right: int
) -> None:
    for m in _overlapping_merges(db, sheet_id, top, left, bottom, right):
        db.delete(m)


def _clear_values_except(
    db: Session,
    sheet_id: int,
    top: int,
    left: int,
    bottom: int,
    right: int,
    keep: set[tuple[int, int]],
) -> None:
    """Blank every cell value in the rectangle except those in *keep* — WPS
    Merge & Center / Merge by Row keep only the surviving cell's value and
    permanently discard the rest (the FE warns before calling this)."""
    cells = _cells_in_range(db, sheet_id, top, left, bottom, right)
    for (r, c), cell in cells.items():
        if (r, c) in keep:
            continue
        cell.formula = None
        cell.value = None
        cell.data_type = "blank"
        cell.computed_value = None


def _add_merge(
    db: Session, sheet_id: int, top: int, left: int, bottom: int, right: int
) -> MergedRangeModel:
    merge = MergedRangeModel(
        sheet_id=sheet_id,
        top_row=top,
        left_col=left,
        bottom_row=bottom,
        right_col=right,
    )
    db.add(merge)
    return merge


def _cells_in_range(
    db: Session, sheet_id: int, top: int, left: int, bottom: int, right: int
) -> dict[tuple[int, int], CellModel]:
    rows = (
        db.query(CellModel)
        .filter(
            CellModel.sheet_id == sheet_id,
            CellModel.row >= top,
            CellModel.row <= bottom,
            CellModel.col >= left,
            CellModel.col <= right,
        )
        .all()
    )
    return {(c.row, c.col): c for c in rows}


def _get_or_create_cell(
    db: Session,
    existing: dict[tuple[int, int], CellModel],
    sheet_id: int,
    row: int,
    col: int,
) -> CellModel:
    cell = existing.get((row, col))
    if cell is None:
        cell = CellModel(
            sheet_id=sheet_id,
            row=row,
            col=col,
            value=None,
            formula=None,
            data_type="blank",
            computed_value=None,
            format_id=None,
        )
        db.add(cell)
        existing[(row, col)] = cell
    return cell


def merge_cells(
    db: Session, sheet_id: int, payload: CellMergeRequest
) -> list[MergedRangeOut]:
    """Apply a merge behaviour over ``payload.range``. Returns every range
    created (one for the rectangular kinds, possibly many for per-row / same)."""
    _assert_sheet(db, sheet_id)
    top, left, bottom, right = parse_a1_range(payload.range)
    kind = _KIND_ALIASES.get(payload.kind, payload.kind)

    # A single cell can't be merged — WPS keeps the menu item enabled but
    # applying it is a no-op (no degenerate 1x1 merged range is created). For
    # Merge & Center the FE still applies centering to the lone cell.
    if top == bottom and left == right:
        return []

    if kind == "merge_by_row":
        created = _merge_by_row(db, sheet_id, top, left, bottom, right)
    elif kind == "merge_same":
        created = _merge_same(db, sheet_id, top, left, bottom, right)
    elif kind == "merge_content":
        created = _merge_content(db, sheet_id, top, left, bottom, right)
    else:  # merge_center (and aliases)
        _clear_overlaps(db, sheet_id, top, left, bottom, right)
        _clear_values_except(db, sheet_id, top, left, bottom, right, {(top, left)})
        created = [_add_merge(db, sheet_id, top, left, bottom, right)]

    db.commit()
    for m in created:
        db.refresh(m)
    return [MergedRangeOut.model_validate(m) for m in created]


def _merge_by_row(
    db: Session, sheet_id: int, top: int, left: int, bottom: int, right: int
) -> list[MergedRangeModel]:
    if right <= left:  # nothing to merge within a single column
        return []
    _clear_overlaps(db, sheet_id, top, left, bottom, right)
    # Each row keeps its leftmost cell; the rest of that row is discarded.
    _clear_values_except(
        db, sheet_id, top, left, bottom, right, {(r, left) for r in range(top, bottom + 1)}
    )
    return [_add_merge(db, sheet_id, r, left, r, right) for r in range(top, bottom + 1)]


def _merge_content(
    db: Session, sheet_id: int, top: int, left: int, bottom: int, right: int
) -> list[MergedRangeModel]:
    cells = _cells_in_range(db, sheet_id, top, left, bottom, right)
    # WPS parity: Merge Content concatenates EVERY non-empty cell in the
    # selection (no data dropped) and puts each on its own line so the result
    # stacks vertically inside the merged area. With wrap on, each line can
    # itself wrap to multiple lines if a single value is wider than the
    # merged cell.
    parts: list[str] = []
    for r in range(top, bottom + 1):
        for c in range(left, right + 1):
            cell = cells.get((r, c))
            if cell and cell.value not in (None, ""):
                parts.append(str(cell.value))
    _clear_overlaps(db, sheet_id, top, left, bottom, right)
    # Blank every source cell except the top-left so the concatenated value
    # doesn't sit alongside the original values — otherwise an unmerge would
    # resurrect the old cells next to the joined result (data duplicated).
    # Mirrors the cleanup _merge_center / _merge_by_row already perform.
    _clear_values_except(db, sheet_id, top, left, bottom, right, {(top, left)})
    tl = _get_or_create_cell(db, cells, sheet_id, top, left)
    tl.formula = None
    # WPS parity: every cell's value is preserved in the merged result, joined
    # with a newline so they appear stacked by default. Only the portion that
    # fits vertically inside the merged area is visible (looks like "first
    # column only"). Toggling Wrap on the merged cell switches the canvas to
    # space-join + word-wrap so the full content reads as one paragraph.
    tl.value = "\n".join(parts)
    tl.data_type = "text" if parts else "blank"
    tl.computed_value = None
    return [_add_merge(db, sheet_id, top, left, bottom, right)]


def _merge_same(
    db: Session, sheet_id: int, top: int, left: int, bottom: int, right: int
) -> list[MergedRangeModel]:
    """Per column, merge consecutive vertical runs of equal non-empty values."""
    cells = _cells_in_range(db, sheet_id, top, left, bottom, right)
    _clear_overlaps(db, sheet_id, top, left, bottom, right)
    created: list[MergedRangeModel] = []
    for c in range(left, right + 1):
        run_start = top
        run_val = _value_at(cells, run_start, c)
        for r in range(top + 1, bottom + 2):
            cur = _value_at(cells, r, c) if r <= bottom else object()
            if r > bottom or cur != run_val:
                if run_val not in (None, "") and r - 1 > run_start:
                    created.append(_add_merge(db, sheet_id, run_start, c, r - 1, c))
                run_start, run_val = r, cur
    return created


def _value_at(
    cells: dict[tuple[int, int], CellModel], row: int, col: int
) -> object:
    cell = cells.get((row, col))
    return cell.value if cell is not None else None


def unmerge_cells(
    db: Session, sheet_id: int, payload: CellUnmergeRequest
) -> dict[str, int]:
    _assert_sheet(db, sheet_id)
    top, left, bottom, right = parse_a1_range(payload.range)
    merges = _overlapping_merges(db, sheet_id, top, left, bottom, right)
    count = len(merges)
    for m in merges:
        db.delete(m)
    db.commit()
    return {"unmerged": count}


def split_and_fill(
    db: Session, sheet_id: int, payload: CellSplitFillRequest
) -> dict[str, int]:
    """Unmerge every range overlapping the selection, then copy each merge's
    top-left value into all the cells it covered."""
    _assert_sheet(db, sheet_id)
    top, left, bottom, right = parse_a1_range(payload.range)
    merges = _overlapping_merges(db, sheet_id, top, left, bottom, right)
    filled = 0
    for m in merges:
        cells = _cells_in_range(
            db, sheet_id, m.top_row, m.left_col, m.bottom_row, m.right_col
        )
        src = cells.get((m.top_row, m.left_col))
        for r in range(m.top_row, m.bottom_row + 1):
            for c in range(m.left_col, m.right_col + 1):
                if r == m.top_row and c == m.left_col:
                    continue
                cell = _get_or_create_cell(db, cells, sheet_id, r, c)
                cell.formula = None
                cell.value = src.value if src else None
                cell.data_type = src.data_type if src else "blank"
                cell.computed_value = src.computed_value if src else None
                filled += 1
        db.delete(m)
    db.commit()
    return {"split": len(merges), "filled": filled}

"""Range-scoped cell shift operations — Insert/Delete Cells with Shift.

Excel/WPS parity: "Insert Cells → Shift Down/Right" and "Delete Cells →
Shift Up/Left" operate ONLY on the selected rectangle, not the entire row or
column. This is the distinction that the whole-row/whole-column endpoints in
``cell_service`` do NOT provide, so the shift variants live here.

Lives in its own module to keep ``cell_service.py`` under the 800-line cap.

Mechanics mirror ``cell_service.insert_rows`` / ``delete_rows``: a two-phase
update via ``_SHIFT_OFFSET`` dodges the ``(sheet_id, row, col)`` UNIQUE
collision SQLite would otherwise raise mid-shift. Every move is a single bulk
UPDATE (never per-row), so the per-row audit triggers stay quiet.
"""

from __future__ import annotations

from sqlalchemy import text, update
from sqlalchemy.orm import Session

from app.sheets.models.cell import Cell as CellModel
from app.sheets.models.merged_range import MergedRange as MergedRangeModel
from app.sheets.services.cell_service import _SHIFT_OFFSET, _assert_sheet

# The four shift operations the Insert→Cell menu exposes.
_OPERATIONS = {"insert-down", "insert-right", "delete-left", "delete-up"}

_CELL_TABLE = "sheets_cell"


def _drop_audit_triggers(db: Session, table: str) -> list[tuple[str, str]]:
    """Drop (and return the DDL of) every per-row audit trigger on ``table``.

    The two-phase shift updates each cell twice; the dbchangelog AFTER-UPDATE
    trigger builds ``change_id`` from ``strftime('%s%f','now')`` (millisecond
    resolution), so the two writes to the same cell collide on dbchangelog's
    UNIQUE(change_id) ~50% of the time and the whole op 500s. Suppressing the
    triggers for the duration is the documented fix for bulk cell writes.

    SQLite DDL is transactional: if the caller rolls back, the DROPs are undone
    and the triggers reappear, so the success path simply re-creates them.
    """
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
    """Re-create the triggers captured by :func:`_drop_audit_triggers`."""
    for _name, sql in saved:
        db.execute(text(sql))


def _drop_overlapping_merges(
    db: Session, sheet_id: int, r1: int, c1: int, r2: int, c2: int
) -> None:
    """Delete any merge intersecting the selected rectangle.

    Excel blocks a cell-shift that would split a merged region; the clone takes
    the simpler, non-corrupting path of dropping the intersecting merges so the
    shifted cells never land on a half-merge.
    """
    overlapping = (
        db.query(MergedRangeModel)
        .filter(
            MergedRangeModel.sheet_id == sheet_id,
            MergedRangeModel.top_row <= r2,
            MergedRangeModel.bottom_row >= r1,
            MergedRangeModel.left_col <= c2,
            MergedRangeModel.right_col >= c1,
        )
        .all()
    )
    for m in overlapping:
        db.delete(m)


def shift_cells(
    db: Session,
    sheet_id: int,
    r1: int,
    c1: int,
    r2: int,
    c2: int,
    operation: str,
) -> dict[str, object]:
    """Shift the cells of a selected rectangle.

    ``r1/c1`` and ``r2/c2`` are the (inclusive) corners of the selection in
    1-based row/col coordinates. ``operation`` is one of ``_OPERATIONS``.
    """
    _assert_sheet(db, sheet_id)
    if operation not in _OPERATIONS:
        raise ValueError(f"unknown shift operation: {operation!r}")

    # Normalise corners so callers may pass anchor/focus in any order.
    r1, r2 = min(r1, r2), max(r1, r2)
    c1, c2 = min(c1, c2), max(c1, c2)
    n_rows = r2 - r1 + 1
    n_cols = c2 - c1 + 1

    # Suppress the per-row audit triggers for the duration of the two-phase
    # bulk shift (see _drop_audit_triggers). Any failure rolls the whole
    # transaction back, which also restores the triggers.
    saved_triggers = _drop_audit_triggers(db, _CELL_TABLE)
    try:
        _shift_band(db, sheet_id, r1, c1, r2, c2, n_rows, n_cols, operation)
        _restore_triggers(db, saved_triggers)
        db.commit()
    except Exception:
        db.rollback()
        raise

    return {"operation": operation, "rows": n_rows, "cols": n_cols}


def _shift_band(
    db: Session,
    sheet_id: int,
    r1: int,
    c1: int,
    r2: int,
    c2: int,
    n_rows: int,
    n_cols: int,
    operation: str,
) -> None:
    """Run the merge cleanup + two-phase cell moves for one shift operation."""
    _drop_overlapping_merges(db, sheet_id, r1, c1, r2, c2)

    if operation == "insert-down":
        # Within the selected columns, push cells at/below r1 down by n_rows.
        db.execute(
            update(CellModel)
            .where(
                CellModel.sheet_id == sheet_id,
                CellModel.col >= c1,
                CellModel.col <= c2,
                CellModel.row >= r1,
            )
            .values(row=CellModel.row + _SHIFT_OFFSET)
        )
        db.execute(
            update(CellModel)
            .where(
                CellModel.sheet_id == sheet_id,
                CellModel.col >= c1,
                CellModel.col <= c2,
                CellModel.row >= r1 + _SHIFT_OFFSET,
            )
            .values(row=CellModel.row - _SHIFT_OFFSET + n_rows)
        )

    elif operation == "insert-right":
        # Within the selected rows, push cells at/right-of c1 right by n_cols.
        db.execute(
            update(CellModel)
            .where(
                CellModel.sheet_id == sheet_id,
                CellModel.row >= r1,
                CellModel.row <= r2,
                CellModel.col >= c1,
            )
            .values(col=CellModel.col + _SHIFT_OFFSET)
        )
        db.execute(
            update(CellModel)
            .where(
                CellModel.sheet_id == sheet_id,
                CellModel.row >= r1,
                CellModel.row <= r2,
                CellModel.col >= c1 + _SHIFT_OFFSET,
            )
            .values(col=CellModel.col - _SHIFT_OFFSET + n_cols)
        )

    elif operation == "delete-left":
        _delete_range(db, sheet_id, r1, c1, r2, c2)
        # Within the selected rows, pull cells right-of c2 left by n_cols.
        db.execute(
            update(CellModel)
            .where(
                CellModel.sheet_id == sheet_id,
                CellModel.row >= r1,
                CellModel.row <= r2,
                CellModel.col > c2,
            )
            .values(col=CellModel.col + _SHIFT_OFFSET)
        )
        db.execute(
            update(CellModel)
            .where(
                CellModel.sheet_id == sheet_id,
                CellModel.row >= r1,
                CellModel.row <= r2,
                CellModel.col > c2 + _SHIFT_OFFSET,
            )
            .values(col=CellModel.col - _SHIFT_OFFSET - n_cols)
        )

    else:  # delete-up
        _delete_range(db, sheet_id, r1, c1, r2, c2)
        # Within the selected columns, pull cells below r2 up by n_rows.
        db.execute(
            update(CellModel)
            .where(
                CellModel.sheet_id == sheet_id,
                CellModel.col >= c1,
                CellModel.col <= c2,
                CellModel.row > r2,
            )
            .values(row=CellModel.row + _SHIFT_OFFSET)
        )
        db.execute(
            update(CellModel)
            .where(
                CellModel.sheet_id == sheet_id,
                CellModel.col >= c1,
                CellModel.col <= c2,
                CellModel.row > r2 + _SHIFT_OFFSET,
            )
            .values(row=CellModel.row - _SHIFT_OFFSET - n_rows)
        )


def _delete_range(
    db: Session, sheet_id: int, r1: int, c1: int, r2: int, c2: int
) -> None:
    """Hard-delete every cell inside the selected rectangle, then flush so the
    freed coordinates are available before survivors shift in."""
    cells = (
        db.query(CellModel)
        .filter(
            CellModel.sheet_id == sheet_id,
            CellModel.row >= r1,
            CellModel.row <= r2,
            CellModel.col >= c1,
            CellModel.col <= c2,
        )
        .all()
    )
    for cell in cells:
        db.delete(cell)
    db.flush()

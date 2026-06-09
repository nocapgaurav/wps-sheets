"""Service layer for ColumnWidth operations.

HTTP-agnostic: raises domain exceptions; never imports FastAPI.
All DB access lives here — routers are thin pass-throughs.

Upsert semantics: POST /api/sheets/sheets/{sheet_id}/column-widths is an
upsert on the (sheet_id, col_index) unique key — if a record already exists
for that column index it is updated in-place and returned.
"""

from __future__ import annotations

from sqlalchemy.orm import Session

from app.common.exceptions import NotFoundError
from app.sheets.models.column_width import ColumnWidth as ColumnWidthModel
from app.sheets.services.cell_service import _touch_workbook
from app.sheets.schemas.column_width import (
    ColumnWidthCreate,
    ColumnWidthList,
    ColumnWidthOut,
    ColumnWidthUpdate,
)


def _to_out(cw: ColumnWidthModel) -> ColumnWidthOut:
    return ColumnWidthOut.model_validate(cw)


# ---------------------------------------------------------------------------
# Queries
# ---------------------------------------------------------------------------


def list_column_widths(
    db: Session,
    sheet_id: int,
    page: int = 1,
    page_size: int = 200,
) -> ColumnWidthList:
    """Return all column-width overrides for a sheet, paginated."""
    q = db.query(ColumnWidthModel).filter(ColumnWidthModel.sheet_id == sheet_id)
    q = q.order_by(ColumnWidthModel.col_index)
    total: int = q.count()
    offset = (max(page, 1) - 1) * page_size
    items = q.offset(offset).limit(page_size).all()
    return ColumnWidthList(
        items=[_to_out(cw) for cw in items],
        total=total,
        page=page,
    )


def get_column_width(db: Session, column_width_id: int) -> ColumnWidthOut:
    cw = (
        db.query(ColumnWidthModel)
        .filter(ColumnWidthModel.id == column_width_id)
        .first()
    )
    if cw is None:
        raise NotFoundError("ColumnWidth", column_width_id)
    return _to_out(cw)


# ---------------------------------------------------------------------------
# Mutations
# ---------------------------------------------------------------------------


def upsert_column_width(
    db: Session, sheet_id: int, payload: ColumnWidthCreate
) -> ColumnWidthOut:
    """Create or update the column-width override for (sheet_id, col_index)."""
    existing = (
        db.query(ColumnWidthModel)
        .filter(
            ColumnWidthModel.sheet_id == sheet_id,
            ColumnWidthModel.col_index == payload.col_index,
        )
        .first()
    )
    if existing is not None:
        existing.width_px = payload.width_px
        existing.hidden = payload.hidden
        _touch_workbook(db, sheet_id)
        db.commit()
        db.refresh(existing)
        return _to_out(existing)

    cw = ColumnWidthModel(
        sheet_id=sheet_id,
        col_index=payload.col_index,
        width_px=payload.width_px,
        hidden=payload.hidden,
    )
    db.add(cw)
    _touch_workbook(db, sheet_id)
    db.commit()
    db.refresh(cw)
    return _to_out(cw)


def update_column_width(
    db: Session, column_width_id: int, payload: ColumnWidthUpdate
) -> ColumnWidthOut:
    """Partial-update an existing column-width record."""
    cw = (
        db.query(ColumnWidthModel)
        .filter(ColumnWidthModel.id == column_width_id)
        .first()
    )
    if cw is None:
        raise NotFoundError("ColumnWidth", column_width_id)
    if payload.width_px is not None:
        cw.width_px = payload.width_px
    if payload.hidden is not None:
        cw.hidden = payload.hidden
    db.commit()
    db.refresh(cw)
    return _to_out(cw)


def delete_column_width(db: Session, column_width_id: int) -> bool:
    cw = (
        db.query(ColumnWidthModel)
        .filter(ColumnWidthModel.id == column_width_id)
        .first()
    )
    if cw is None:
        raise NotFoundError("ColumnWidth", column_width_id)
    db.delete(cw)
    db.commit()
    return True

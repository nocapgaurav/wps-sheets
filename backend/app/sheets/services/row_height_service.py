"""Service layer for RowHeight operations.

HTTP-agnostic: raises domain exceptions; never imports FastAPI.
All DB access lives here — routers are thin pass-throughs.

Upsert semantics: POST /api/sheets/sheets/{sheet_id}/row-heights is an
upsert on the (sheet_id, row_index) unique key — if a record already exists
for that row index it is updated in-place and returned.
"""

from __future__ import annotations

from sqlalchemy.orm import Session

from app.common.exceptions import NotFoundError
from app.sheets.models.row_height import RowHeight as RowHeightModel
from app.sheets.services.cell_service import _touch_workbook
from app.sheets.schemas.row_height import (
    RowHeightCreate,
    RowHeightList,
    RowHeightOut,
    RowHeightUpdate,
)


def _to_out(rh: RowHeightModel) -> RowHeightOut:
    return RowHeightOut.model_validate(rh)


# ---------------------------------------------------------------------------
# Queries
# ---------------------------------------------------------------------------


def list_row_heights(
    db: Session,
    sheet_id: int,
    page: int = 1,
    page_size: int = 200,
) -> RowHeightList:
    """Return all row-height overrides for a sheet, paginated."""
    q = db.query(RowHeightModel).filter(RowHeightModel.sheet_id == sheet_id)
    q = q.order_by(RowHeightModel.row_index)
    total: int = q.count()
    offset = (max(page, 1) - 1) * page_size
    items = q.offset(offset).limit(page_size).all()
    return RowHeightList(
        items=[_to_out(rh) for rh in items],
        total=total,
        page=page,
    )


def get_row_height(db: Session, row_height_id: int) -> RowHeightOut:
    rh = (
        db.query(RowHeightModel)
        .filter(RowHeightModel.id == row_height_id)
        .first()
    )
    if rh is None:
        raise NotFoundError("RowHeight", row_height_id)
    return _to_out(rh)


# ---------------------------------------------------------------------------
# Mutations
# ---------------------------------------------------------------------------


def upsert_row_height(
    db: Session, sheet_id: int, payload: RowHeightCreate
) -> RowHeightOut:
    """Create or update the row-height override for (sheet_id, row_index)."""
    existing = (
        db.query(RowHeightModel)
        .filter(
            RowHeightModel.sheet_id == sheet_id,
            RowHeightModel.row_index == payload.row_index,
        )
        .first()
    )
    if existing is not None:
        existing.height_px = payload.height_px
        existing.hidden = payload.hidden
        _touch_workbook(db, sheet_id)
        db.commit()
        db.refresh(existing)
        return _to_out(existing)

    rh = RowHeightModel(
        sheet_id=sheet_id,
        row_index=payload.row_index,
        height_px=payload.height_px,
        hidden=payload.hidden,
    )
    db.add(rh)
    _touch_workbook(db, sheet_id)
    db.commit()
    db.refresh(rh)
    return _to_out(rh)


def update_row_height(
    db: Session, row_height_id: int, payload: RowHeightUpdate
) -> RowHeightOut:
    """Partial-update an existing row-height record."""
    rh = (
        db.query(RowHeightModel)
        .filter(RowHeightModel.id == row_height_id)
        .first()
    )
    if rh is None:
        raise NotFoundError("RowHeight", row_height_id)
    if payload.height_px is not None:
        rh.height_px = payload.height_px
    if payload.hidden is not None:
        rh.hidden = payload.hidden
    db.commit()
    db.refresh(rh)
    return _to_out(rh)


def delete_row_height(db: Session, row_height_id: int) -> bool:
    rh = (
        db.query(RowHeightModel)
        .filter(RowHeightModel.id == row_height_id)
        .first()
    )
    if rh is None:
        raise NotFoundError("RowHeight", row_height_id)
    db.delete(rh)
    db.commit()
    return True

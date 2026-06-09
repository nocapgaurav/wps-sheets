"""Service layer for Hyperlink operations within a Sheet.

HTTP-agnostic: raises domain exceptions; never imports FastAPI.
All DB access lives here — routers are thin pass-throughs.

Each Hyperlink represents a cell-level URL link inserted into a spreadsheet
cell (Insert → Link). The row, col, url and label are the mutable fields
post-create.
"""

from __future__ import annotations

from sqlalchemy.orm import Session

from app.common.exceptions import NotFoundError
from app.sheets.models.hyperlink import Hyperlink as HyperlinkModel
from app.sheets.models.sheet import Sheet as SheetModel
from app.sheets.schemas.hyperlink import (
    Hyperlink,
    HyperlinkCreate,
    HyperlinkList,
    HyperlinkUpdate,
)


def _to_out(hyperlink: HyperlinkModel) -> Hyperlink:
    return Hyperlink.model_validate(hyperlink)


def _assert_sheet(db: Session, sheet_id: int) -> SheetModel:
    sheet = db.query(SheetModel).filter(SheetModel.id == sheet_id).first()
    if sheet is None:
        raise NotFoundError("Sheet", sheet_id)
    return sheet


def _get_hyperlink_or_404(db: Session, hyperlink_id: int) -> HyperlinkModel:
    hyperlink = db.query(HyperlinkModel).filter(HyperlinkModel.id == hyperlink_id).first()
    if hyperlink is None:
        raise NotFoundError("Hyperlink", hyperlink_id)
    return hyperlink


# ---------------------------------------------------------------------------
# Queries
# ---------------------------------------------------------------------------


def list_hyperlinks(
    db: Session,
    sheet_id: int,
    page: int = 1,
    page_size: int | None = None,
) -> HyperlinkList:
    """Return all hyperlinks for a sheet, ordered by (row, col)."""
    _assert_sheet(db, sheet_id)
    q = (
        db.query(HyperlinkModel)
        .filter(HyperlinkModel.sheet_id == sheet_id)
        .order_by(HyperlinkModel.row, HyperlinkModel.col)
    )
    total: int = q.count()
    if page_size is not None:
        offset = (max(page, 1) - 1) * page_size
        items = q.offset(offset).limit(page_size).all()
    else:
        items = q.all()
    return HyperlinkList(items=[_to_out(h) for h in items], total=total, page=page)


# ---------------------------------------------------------------------------
# Mutations
# ---------------------------------------------------------------------------


def create_hyperlink(
    db: Session, sheet_id: int, payload: HyperlinkCreate
) -> Hyperlink:
    """Insert a new hyperlink record at the given cell in the sheet."""
    _assert_sheet(db, sheet_id)
    hyperlink = HyperlinkModel(
        sheet_id=sheet_id,
        row=payload.row,
        col=payload.col,
        url=payload.url,
        label=payload.label,
    )
    db.add(hyperlink)
    db.commit()
    db.refresh(hyperlink)
    return _to_out(hyperlink)


def update_hyperlink(
    db: Session, hyperlink_id: int, payload: HyperlinkUpdate
) -> Hyperlink:
    """Partial-update a hyperlink record."""
    hyperlink = _get_hyperlink_or_404(db, hyperlink_id)

    update_fields = payload.model_dump(exclude_unset=True)
    for field, value in update_fields.items():
        setattr(hyperlink, field, value)

    db.commit()
    db.refresh(hyperlink)
    return _to_out(hyperlink)


def delete_hyperlink(db: Session, hyperlink_id: int) -> bool:
    """Delete a hyperlink record by id."""
    hyperlink = _get_hyperlink_or_404(db, hyperlink_id)
    db.delete(hyperlink)
    db.commit()
    return True

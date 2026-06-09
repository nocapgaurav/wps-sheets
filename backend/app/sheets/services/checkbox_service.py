"""Service layer for Checkbox operations within a Sheet.

HTTP-agnostic: raises domain exceptions; never imports FastAPI.
All DB access lives here — routers are thin pass-throughs.

Each checkbox represents a single cell that the user has converted into a
checkbox via Insert → Checkbox. The checked/unchecked state and visual style
(default/square/circle) are the two mutable fields post-create.
"""

from __future__ import annotations

from datetime import datetime, timezone

from sqlalchemy.orm import Session

from app.common.exceptions import NotFoundError
from app.sheets.models.checkbox import Checkbox as CheckboxModel
from app.sheets.models.sheet import Sheet as SheetModel
from app.sheets.schemas.checkbox import (
    Checkbox,
    CheckboxCreate,
    CheckboxList,
    CheckboxUpdate,
)


def _to_out(cb: CheckboxModel) -> Checkbox:
    return Checkbox.model_validate(cb)


def _assert_sheet(db: Session, sheet_id: int) -> SheetModel:
    sheet = db.query(SheetModel).filter(SheetModel.id == sheet_id).first()
    if sheet is None:
        raise NotFoundError("Sheet", sheet_id)
    return sheet


def _get_checkbox_or_404(db: Session, checkbox_id: int) -> CheckboxModel:
    cb = db.query(CheckboxModel).filter(CheckboxModel.id == checkbox_id).first()
    if cb is None:
        raise NotFoundError("Checkbox", checkbox_id)
    return cb


# ---------------------------------------------------------------------------
# Queries
# ---------------------------------------------------------------------------


def list_checkboxes(
    db: Session,
    sheet_id: int,
    page: int = 1,
    page_size: int | None = None,
) -> CheckboxList:
    """Return all checkboxes for a sheet, ordered by (row, col)."""
    # Normalise pagination inputs: page must be >= 1; page_size must be >= 1 when given.
    page = max(page, 1)
    if page_size is not None and page_size < 1:
        page_size = 1

    _assert_sheet(db, sheet_id)
    q = (
        db.query(CheckboxModel)
        .filter(CheckboxModel.sheet_id == sheet_id)
        .order_by(CheckboxModel.row, CheckboxModel.col)
    )
    total: int = q.count()
    if page_size is not None:
        offset = (page - 1) * page_size
        items = q.offset(offset).limit(page_size).all()
    else:
        items = q.all()
    return CheckboxList(items=[_to_out(cb) for cb in items], total=total, page=page)


# ---------------------------------------------------------------------------
# Mutations
# ---------------------------------------------------------------------------


def create_checkbox(
    db: Session, sheet_id: int, payload: CheckboxCreate
) -> Checkbox:
    """Insert a new checkbox record for the given cell in the sheet."""
    _assert_sheet(db, sheet_id)
    cb = CheckboxModel(
        sheet_id=sheet_id,
        row=payload.row,
        col=payload.col,
        value=payload.value,
        style=payload.style,
    )
    db.add(cb)
    db.commit()
    db.refresh(cb)
    return _to_out(cb)


def update_checkbox(
    db: Session, checkbox_id: int, payload: CheckboxUpdate
) -> Checkbox:
    """Partial-update a checkbox record (value and/or style)."""
    cb = _get_checkbox_or_404(db, checkbox_id)

    update_fields = payload.model_dump(exclude_unset=True)
    for field, value in update_fields.items():
        setattr(cb, field, value)

    cb.updated_at = datetime.now(timezone.utc).replace(tzinfo=None)

    db.commit()
    db.refresh(cb)
    return _to_out(cb)


def delete_checkbox(db: Session, checkbox_id: int) -> bool:
    """Delete a checkbox record by id."""
    cb = _get_checkbox_or_404(db, checkbox_id)
    db.delete(cb)
    db.commit()
    return True

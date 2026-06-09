"""Thin router for Checkbox endpoints.

Spec paths:
  GET    /api/sheets/sheets/{sheet_id}/checkboxes
  POST   /api/sheets/sheets/{sheet_id}/checkboxes
  PATCH  /api/sheets/checkboxes/{id}
  DELETE /api/sheets/checkboxes/{id}

Two prefix groups: one nested under sheets for list/create, one flat for
direct checkbox operations (update/delete). Both routers are exported for
registration in app.common.api.router.
"""

from __future__ import annotations

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.launcher.api.deps import get_db
from app.common.exceptions import NotFoundError
from app.sheets.schemas.checkbox import (
    Checkbox,
    CheckboxCreate,
    CheckboxList,
    CheckboxUpdate,
)
from app.sheets.services import checkbox_service

# ── Nested under sheets: list + create ───────────────────────────────────────
sheet_checkboxes_router = APIRouter(prefix="/sheets/sheets", tags=["checkboxes"])


@sheet_checkboxes_router.get(
    "/{sheet_id}/checkboxes", response_model=CheckboxList
)
def list_checkboxes(
    sheet_id: int,
    page: int = 1,
    page_size: int | None = None,
    db: Session = Depends(get_db),
) -> CheckboxList:
    try:
        return checkbox_service.list_checkboxes(db, sheet_id, page=page, page_size=page_size)
    except NotFoundError as exc:
        raise HTTPException(status_code=404, detail=str(exc))


@sheet_checkboxes_router.post(
    "/{sheet_id}/checkboxes", response_model=Checkbox, status_code=201
)
def create_checkbox(
    sheet_id: int,
    payload: CheckboxCreate,
    db: Session = Depends(get_db),
) -> Checkbox:
    try:
        return checkbox_service.create_checkbox(db, sheet_id, payload)
    except NotFoundError as exc:
        raise HTTPException(status_code=404, detail=str(exc))


# ── Direct checkbox operations: update + delete ───────────────────────────────
checkboxes_router = APIRouter(prefix="/sheets/checkboxes", tags=["checkboxes"])


@checkboxes_router.patch("/{checkbox_id}", response_model=Checkbox)
def update_checkbox(
    checkbox_id: int,
    payload: CheckboxUpdate,
    db: Session = Depends(get_db),
) -> Checkbox:
    try:
        return checkbox_service.update_checkbox(db, checkbox_id, payload)
    except NotFoundError as exc:
        raise HTTPException(status_code=404, detail=str(exc))


@checkboxes_router.delete("/{checkbox_id}", response_model=dict)
def delete_checkbox(
    checkbox_id: int,
    db: Session = Depends(get_db),
) -> dict:
    try:
        checkbox_service.delete_checkbox(db, checkbox_id)
        return {"deleted": True}
    except NotFoundError as exc:
        raise HTTPException(status_code=404, detail=str(exc))

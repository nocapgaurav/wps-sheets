"""Thin router for Sheet (tab) endpoints.

Spec paths:
  GET    /api/sheets/workbooks/{workbook_id}/sheets
  POST   /api/sheets/workbooks/{workbook_id}/sheets
  PATCH  /api/sheets/sheets/{id}
  DELETE /api/sheets/sheets/{id}
  POST   /api/sheets/sheets/{id}/duplicate

Two prefix groups are needed; both routers are exported for inclusion in router.py.
"""

from __future__ import annotations

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.launcher.api.deps import get_db
from app.common.exceptions import ConflictError, NotFoundError
from app.sheets.schemas.sheet import SheetCreate, SheetList, SheetOut, SheetUpdate
from app.sheets.services import sheet_service

# ── Nested under workbooks ────────────────────────────────────────────────
workbook_sheets_router = APIRouter(
    prefix="/sheets/workbooks", tags=["sheets"]
)


@workbook_sheets_router.get("/{workbook_id}/sheets", response_model=SheetList)
def list_sheets(workbook_id: int, db: Session = Depends(get_db)) -> SheetList:
    try:
        return sheet_service.list_sheets(db, workbook_id)
    except NotFoundError as exc:
        raise HTTPException(status_code=404, detail=str(exc))


@workbook_sheets_router.post(
    "/{workbook_id}/sheets", response_model=SheetOut, status_code=201
)
def create_sheet(
    workbook_id: int,
    payload: SheetCreate,
    db: Session = Depends(get_db),
) -> SheetOut:
    try:
        return sheet_service.create_sheet(db, workbook_id, payload)
    except NotFoundError as exc:
        raise HTTPException(status_code=404, detail=str(exc))


# ── Direct sheet operations ───────────────────────────────────────────────
sheets_router = APIRouter(prefix="/sheets/sheets", tags=["sheets"])


@sheets_router.patch("/{sheet_id}", response_model=SheetOut)
def update_sheet(
    sheet_id: int,
    payload: SheetUpdate,
    db: Session = Depends(get_db),
) -> SheetOut:
    try:
        return sheet_service.update_sheet(db, sheet_id, payload)
    except NotFoundError as exc:
        raise HTTPException(status_code=404, detail=str(exc)) from exc
    except ConflictError as exc:
        raise HTTPException(status_code=409, detail=str(exc)) from exc


@sheets_router.delete("/{sheet_id}", response_model=dict)
def delete_sheet(sheet_id: int, db: Session = Depends(get_db)) -> dict:
    try:
        sheet_service.delete_sheet(db, sheet_id)
        return {"deleted": True}
    except NotFoundError as exc:
        raise HTTPException(status_code=404, detail=str(exc))


@sheets_router.post("/{sheet_id}/duplicate", response_model=SheetOut, status_code=201)
def duplicate_sheet(sheet_id: int, db: Session = Depends(get_db)) -> SheetOut:
    try:
        return sheet_service.duplicate_sheet(db, sheet_id)
    except NotFoundError as exc:
        raise HTTPException(status_code=404, detail=str(exc))

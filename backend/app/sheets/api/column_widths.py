"""Thin router for ColumnWidth endpoints.

Rule B1: no db.add/commit/query here — all DB work delegates to column_width_service.
Rule B2: imports app.schemas only (no app.models).
Rule B3: services raise NotFoundError; we translate to 404 here.
"""

from __future__ import annotations

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.launcher.api.deps import get_db
from app.common.exceptions import NotFoundError
from app.sheets.schemas.column_width import (
    ColumnWidthCreate,
    ColumnWidthList,
    ColumnWidthOut,
    ColumnWidthUpdate,
)
from app.sheets.services import column_width_service

# Sub-router: nested under /sheets/sheets/{sheet_id}
sheet_column_widths_router = APIRouter(
    prefix="/sheets/sheets/{sheet_id}/column-widths",
    tags=["column-widths"],
)

# Sub-router: flat resource access under /sheets/column-widths
column_widths_router = APIRouter(
    prefix="/sheets/column-widths",
    tags=["column-widths"],
)


@sheet_column_widths_router.get("", response_model=ColumnWidthList)
def list_column_widths(
    sheet_id: int,
    page: int = 1,
    page_size: int = 200,
    db: Session = Depends(get_db),
) -> ColumnWidthList:
    return column_width_service.list_column_widths(
        db, sheet_id=sheet_id, page=page, page_size=page_size
    )


@sheet_column_widths_router.post("", response_model=ColumnWidthOut, status_code=201)
def upsert_column_width(
    sheet_id: int,
    payload: ColumnWidthCreate,
    db: Session = Depends(get_db),
) -> ColumnWidthOut:
    return column_width_service.upsert_column_width(db, sheet_id=sheet_id, payload=payload)


@column_widths_router.patch("/{column_width_id}", response_model=ColumnWidthOut)
def update_column_width(
    column_width_id: int,
    payload: ColumnWidthUpdate,
    db: Session = Depends(get_db),
) -> ColumnWidthOut:
    try:
        return column_width_service.update_column_width(db, column_width_id, payload)
    except NotFoundError as exc:
        raise HTTPException(status_code=404, detail=str(exc))


@column_widths_router.delete("/{column_width_id}", response_model=dict)
def delete_column_width(
    column_width_id: int,
    db: Session = Depends(get_db),
) -> dict:
    try:
        column_width_service.delete_column_width(db, column_width_id)
        return {"deleted": True}
    except NotFoundError as exc:
        raise HTTPException(status_code=404, detail=str(exc))

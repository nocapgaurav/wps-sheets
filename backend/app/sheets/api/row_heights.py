"""Thin router for RowHeight endpoints.

Rule B1: no db.add/commit/query here — all DB work delegates to row_height_service.
Rule B2: imports app.schemas only (no app.models).
Rule B3: services raise NotFoundError; we translate to 404 here.
"""

from __future__ import annotations

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.launcher.api.deps import get_db
from app.common.exceptions import NotFoundError
from app.sheets.schemas.row_height import (
    RowHeightCreate,
    RowHeightList,
    RowHeightOut,
    RowHeightUpdate,
)
from app.sheets.services import row_height_service

# Sub-router: nested under /sheets/sheets/{sheet_id}
sheet_row_heights_router = APIRouter(
    prefix="/sheets/sheets/{sheet_id}/row-heights",
    tags=["row-heights"],
)

# Sub-router: flat resource access under /sheets/row-heights
row_heights_router = APIRouter(
    prefix="/sheets/row-heights",
    tags=["row-heights"],
)


@sheet_row_heights_router.get("", response_model=RowHeightList)
def list_row_heights(
    sheet_id: int,
    page: int = 1,
    page_size: int = 200,
    db: Session = Depends(get_db),
) -> RowHeightList:
    return row_height_service.list_row_heights(
        db, sheet_id=sheet_id, page=page, page_size=page_size
    )


@sheet_row_heights_router.post("", response_model=RowHeightOut, status_code=201)
def upsert_row_height(
    sheet_id: int,
    payload: RowHeightCreate,
    db: Session = Depends(get_db),
) -> RowHeightOut:
    return row_height_service.upsert_row_height(db, sheet_id=sheet_id, payload=payload)


@row_heights_router.patch("/{row_height_id}", response_model=RowHeightOut)
def update_row_height(
    row_height_id: int,
    payload: RowHeightUpdate,
    db: Session = Depends(get_db),
) -> RowHeightOut:
    try:
        return row_height_service.update_row_height(db, row_height_id, payload)
    except NotFoundError as exc:
        raise HTTPException(status_code=404, detail=str(exc))


@row_heights_router.delete("/{row_height_id}", response_model=dict)
def delete_row_height(
    row_height_id: int,
    db: Session = Depends(get_db),
) -> dict:
    try:
        row_height_service.delete_row_height(db, row_height_id)
        return {"deleted": True}
    except NotFoundError as exc:
        raise HTTPException(status_code=404, detail=str(exc))

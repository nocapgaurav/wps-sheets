"""Thin router for PivotTable endpoints.

Spec paths:
  GET    /api/sheets/sheets/{sheet_id}/pivot-tables  → PivotTableListOut
  POST   /api/sheets/sheets/{sheet_id}/pivot-tables  → PivotTableOut (201)
  PATCH  /api/sheets/pivot-tables/{id}               → PivotTableOut
  DELETE /api/sheets/pivot-tables/{id}               → {deleted: bool}

Two prefix groups exported for inclusion in api/router.py:
  sheet_pivot_tables_router — nested under /sheets/sheets/{sheet_id}
  pivot_tables_router       — flat resource access under /sheets/pivot-tables

Rules enforced
--------------
B1 - Zero db.add / db.commit / db.query calls here; all delegated to service.
B2 - Imports only app.schemas.* + app.services.* (no app.models).
B3 - NotFoundError from service is translated to HTTP 404 here.
"""

from __future__ import annotations

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session

from app.launcher.api.deps import get_db
from app.common.exceptions import NotFoundError
from app.sheets.schemas.pivot_table import (
    PivotTableCreate,
    PivotTableListOut,
    PivotTableOut,
    PivotTableUpdate,
)
from app.sheets.services import pivot_table_service

# ── Nested under /sheets/sheets/{sheet_id} ───────────────────────────────
sheet_pivot_tables_router = APIRouter(
    prefix="/sheets/sheets",
    tags=["pivot-tables"],
)


@sheet_pivot_tables_router.get(
    "/{sheet_id}/pivot-tables",
    response_model=PivotTableListOut,
)
def list_pivot_tables(
    sheet_id: int,
    page: int = Query(1, ge=1),
    page_size: int | None = Query(None, ge=1, le=1000),
    db: Session = Depends(get_db),
) -> PivotTableListOut:
    """GET /api/sheets/sheets/{sheet_id}/pivot-tables"""
    try:
        return pivot_table_service.list_pivot_tables(
            db, sheet_id, page=page, page_size=page_size
        )
    except NotFoundError as exc:
        raise HTTPException(status_code=404, detail=str(exc)) from exc


@sheet_pivot_tables_router.post(
    "/{sheet_id}/pivot-tables",
    response_model=PivotTableOut,
    status_code=201,
)
def create_pivot_table(
    sheet_id: int,
    payload: PivotTableCreate,
    db: Session = Depends(get_db),
) -> PivotTableOut:
    """POST /api/sheets/sheets/{sheet_id}/pivot-tables"""
    try:
        return pivot_table_service.create_pivot_table(db, sheet_id, payload)
    except NotFoundError as exc:
        raise HTTPException(status_code=404, detail=str(exc)) from exc


# ── Flat resource access under /sheets/pivot-tables ──────────────────────
pivot_tables_router = APIRouter(
    prefix="/sheets/pivot-tables",
    tags=["pivot-tables"],
)


@pivot_tables_router.patch("/{pivot_id}", response_model=PivotTableOut)
def update_pivot_table(
    pivot_id: int,
    payload: PivotTableUpdate,
    db: Session = Depends(get_db),
) -> PivotTableOut:
    """PATCH /api/sheets/pivot-tables/{id}"""
    try:
        return pivot_table_service.update_pivot_table(db, pivot_id, payload)
    except NotFoundError as exc:
        raise HTTPException(status_code=404, detail=str(exc)) from exc


@pivot_tables_router.delete("/{pivot_id}", response_model=dict)
def delete_pivot_table(
    pivot_id: int,
    db: Session = Depends(get_db),
) -> dict:
    """DELETE /api/sheets/pivot-tables/{id}"""
    try:
        pivot_table_service.delete_pivot_table(db, pivot_id)
        return {"deleted": True}
    except NotFoundError as exc:
        raise HTTPException(status_code=404, detail=str(exc)) from exc

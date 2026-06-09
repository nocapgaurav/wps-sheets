"""Thin router for Chart endpoints.

Spec paths:
  GET    /api/sheets/sheets/{sheet_id}/charts
  POST   /api/sheets/sheets/{sheet_id}/charts
  PATCH  /api/sheets/charts/{id}
  DELETE /api/sheets/charts/{id}

Two prefix groups (mirrors shapes.py): nested under sheets for list/create,
flat for per-chart mutations.
"""

from __future__ import annotations

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.launcher.api.deps import get_db
from app.common.exceptions import NotFoundError
from app.sheets.schemas.chart import ChartCreate, ChartListOut, ChartOut, ChartUpdate
from app.sheets.services import chart_service

sheet_charts_router = APIRouter(prefix="/sheets/sheets", tags=["charts"])


@sheet_charts_router.get(
    "/{sheet_id}/charts", response_model=ChartListOut
)
def list_charts(
    sheet_id: int,
    page: int = 1,
    page_size: int | None = None,
    db: Session = Depends(get_db),
) -> ChartListOut:
    try:
        return chart_service.list_charts(db, sheet_id, page=page, page_size=page_size)
    except NotFoundError as exc:
        raise HTTPException(status_code=404, detail=str(exc))


@sheet_charts_router.post(
    "/{sheet_id}/charts", response_model=ChartOut, status_code=201
)
def create_chart(
    sheet_id: int,
    payload: ChartCreate,
    db: Session = Depends(get_db),
) -> ChartOut:
    try:
        return chart_service.create_chart(db, sheet_id, payload)
    except NotFoundError as exc:
        raise HTTPException(status_code=404, detail=str(exc))


charts_router = APIRouter(prefix="/sheets/charts", tags=["charts"])


@charts_router.patch("/{chart_id}", response_model=ChartOut)
def update_chart(
    chart_id: int,
    payload: ChartUpdate,
    db: Session = Depends(get_db),
) -> ChartOut:
    try:
        return chart_service.update_chart(db, chart_id, payload)
    except NotFoundError as exc:
        raise HTTPException(status_code=404, detail=str(exc))


@charts_router.delete("/{chart_id}", response_model=dict)
def delete_chart(
    chart_id: int,
    db: Session = Depends(get_db),
) -> dict:
    try:
        chart_service.delete_chart(db, chart_id)
        return {"deleted": True}
    except NotFoundError as exc:
        raise HTTPException(status_code=404, detail=str(exc))

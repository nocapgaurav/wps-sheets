"""Thin router for Dashboard endpoints.

Spec paths:
  GET    /api/sheets/workbooks/{workbook_id}/dashboards
  POST   /api/sheets/workbooks/{workbook_id}/dashboards
  GET    /api/sheets/dashboards/{id}
  PATCH  /api/sheets/dashboards/{id}
  DELETE /api/sheets/dashboards/{id}

Two prefix groups: one nested under workbooks for list/create, one flat for
direct dashboard operations (get/update/delete). Both routers are exported for
registration in app.common.api.router.
"""

from __future__ import annotations

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.launcher.api.deps import get_db
from app.common.exceptions import NotFoundError
from app.sheets.schemas.dashboard import (
    Dashboard,
    DashboardCreate,
    DashboardList,
    DashboardUpdate,
)
from app.sheets.services import dashboard_service

# ── Nested under workbooks: list + create ────────────────────────────────────
workbook_dashboards_router = APIRouter(prefix="/sheets/workbooks", tags=["dashboards"])


@workbook_dashboards_router.get(
    "/{workbook_id}/dashboards", response_model=DashboardList
)
def list_dashboards(
    workbook_id: int,
    page: int = 1,
    page_size: int | None = None,
    db: Session = Depends(get_db),
) -> DashboardList:
    try:
        return dashboard_service.list_dashboards(db, workbook_id, page=page, page_size=page_size)
    except NotFoundError as exc:
        raise HTTPException(status_code=404, detail=str(exc))


@workbook_dashboards_router.post(
    "/{workbook_id}/dashboards", response_model=Dashboard, status_code=201
)
def create_dashboard(
    workbook_id: int,
    payload: DashboardCreate,
    db: Session = Depends(get_db),
) -> Dashboard:
    try:
        return dashboard_service.create_dashboard(db, workbook_id, payload)
    except NotFoundError as exc:
        raise HTTPException(status_code=404, detail=str(exc))


# ── Direct dashboard operations: get + update + delete ───────────────────────
dashboards_router = APIRouter(prefix="/sheets/dashboards", tags=["dashboards"])


@dashboards_router.get("/{dashboard_id}", response_model=Dashboard)
def get_dashboard(
    dashboard_id: int,
    db: Session = Depends(get_db),
) -> Dashboard:
    try:
        return dashboard_service.get_dashboard(db, dashboard_id)
    except NotFoundError as exc:
        raise HTTPException(status_code=404, detail=str(exc))


@dashboards_router.patch("/{dashboard_id}", response_model=Dashboard)
def update_dashboard(
    dashboard_id: int,
    payload: DashboardUpdate,
    db: Session = Depends(get_db),
) -> Dashboard:
    try:
        return dashboard_service.update_dashboard(db, dashboard_id, payload)
    except NotFoundError as exc:
        raise HTTPException(status_code=404, detail=str(exc))


@dashboards_router.delete("/{dashboard_id}", response_model=dict)
def delete_dashboard(
    dashboard_id: int,
    db: Session = Depends(get_db),
) -> dict:
    try:
        dashboard_service.delete_dashboard(db, dashboard_id)
        return {"deleted": True}
    except NotFoundError as exc:
        raise HTTPException(status_code=404, detail=str(exc))

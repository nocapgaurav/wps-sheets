"""Thin router for DashboardChart endpoints.

Spec paths:
  GET    /api/sheets/dashboards/{id}/charts    → DashboardChartList
  POST   /api/sheets/dashboards/{id}/charts    → DashboardChart (201)
  PATCH  /api/sheets/dashboard-charts/{id}     → DashboardChart
  DELETE /api/sheets/dashboard-charts/{id}     → {deleted: bool}

Two prefix groups exported for inclusion in app.common.api.router:
  dashboard_charts_router_parent — nested under /sheets/dashboards for list/create
  dashboard_charts_router        — flat resource access under /sheets/dashboard-charts

Rules enforced
--------------
B1 - Zero db.add / db.commit / db.query calls here; all delegated to service.
B2 - Imports only app.schemas.* + app.services.* (no app.models).
B3 - NotFoundError from service is translated to HTTP 404 here.
"""

from __future__ import annotations

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.launcher.api.deps import get_db
from app.common.exceptions import NotFoundError
from app.sheets.schemas.dashboard_chart import (
    DashboardChart,
    DashboardChartCreate,
    DashboardChartList,
    DashboardChartUpdate,
)
from app.sheets.services import dashboard_chart_service

# ── Nested under /sheets/dashboards/{id}: list + create ──────────────────────
dashboard_charts_router_parent = APIRouter(
    prefix="/sheets/dashboards",
    tags=["dashboard-charts"],
)


@dashboard_charts_router_parent.get("/{dashboard_id}/charts", response_model=DashboardChartList)
def list_dashboard_charts(
    dashboard_id: int,
    page: int = 1,
    page_size: int | None = None,
    db: Session = Depends(get_db),
) -> DashboardChartList:
    """GET /api/sheets/dashboards/{id}/charts"""
    try:
        return dashboard_chart_service.list_dashboard_charts(
            db, dashboard_id, page=page, page_size=page_size
        )
    except NotFoundError as exc:
        raise HTTPException(status_code=404, detail=str(exc))


@dashboard_charts_router_parent.post(
    "/{dashboard_id}/charts",
    response_model=DashboardChart,
    status_code=201,
)
def create_dashboard_chart(
    dashboard_id: int,
    payload: DashboardChartCreate,
    db: Session = Depends(get_db),
) -> DashboardChart:
    """POST /api/sheets/dashboards/{id}/charts"""
    try:
        return dashboard_chart_service.create_dashboard_chart(db, dashboard_id, payload)
    except NotFoundError as exc:
        raise HTTPException(status_code=404, detail=str(exc))


# ── Flat resource access under /sheets/dashboard-charts ──────────────────────
dashboard_charts_router = APIRouter(
    prefix="/sheets/dashboard-charts",
    tags=["dashboard-charts"],
)


@dashboard_charts_router.patch("/{chart_slot_id}", response_model=DashboardChart)
def update_dashboard_chart(
    chart_slot_id: int,
    payload: DashboardChartUpdate,
    db: Session = Depends(get_db),
) -> DashboardChart:
    """PATCH /api/sheets/dashboard-charts/{id}"""
    try:
        return dashboard_chart_service.update_dashboard_chart(db, chart_slot_id, payload)
    except NotFoundError as exc:
        raise HTTPException(status_code=404, detail=str(exc))


@dashboard_charts_router.delete("/{chart_slot_id}", response_model=dict)
def delete_dashboard_chart(
    chart_slot_id: int,
    db: Session = Depends(get_db),
) -> dict:
    """DELETE /api/sheets/dashboard-charts/{id}"""
    try:
        dashboard_chart_service.delete_dashboard_chart(db, chart_slot_id)
        return {"deleted": True}
    except NotFoundError as exc:
        raise HTTPException(status_code=404, detail=str(exc))

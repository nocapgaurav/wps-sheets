"""Service layer for DashboardChart operations within a Dashboard.

HTTP-agnostic: raises domain exceptions; never imports FastAPI.
All DB access lives here — routers are thin pass-throughs.

Rules
-----
B1 - All db.add / db.commit / db.query calls live here (zero in routers).
B3 - No FastAPI symbols (APIRouter, HTTPException, Depends) anywhere in this file.
"""

from __future__ import annotations

from typing import Optional

from sqlalchemy.orm import Session

from app.common.exceptions import NotFoundError
from app.sheets.models.dashboard import Dashboard as DashboardModel
from app.sheets.models.dashboard_chart import DashboardChart as DashboardChartModel
from app.sheets.schemas.dashboard_chart import (
    DashboardChart,
    DashboardChartCreate,
    DashboardChartList,
    DashboardChartUpdate,
)


# ---------------------------------------------------------------------------
# Private helpers
# ---------------------------------------------------------------------------

def _to_out(dc: DashboardChartModel) -> DashboardChart:
    return DashboardChart.model_validate(dc)


def _assert_dashboard(db: Session, dashboard_id: int) -> DashboardModel:
    dashboard = db.query(DashboardModel).filter(DashboardModel.id == dashboard_id).first()
    if dashboard is None:
        raise NotFoundError("Dashboard", dashboard_id)
    return dashboard


def _get_chart_slot_or_404(db: Session, chart_slot_id: int) -> DashboardChartModel:
    dc = db.query(DashboardChartModel).filter(DashboardChartModel.id == chart_slot_id).first()
    if dc is None:
        raise NotFoundError("DashboardChart", chart_slot_id)
    return dc


# ---------------------------------------------------------------------------
# Queries
# ---------------------------------------------------------------------------

def list_dashboard_charts(
    db: Session,
    dashboard_id: int,
    page: int = 1,
    page_size: Optional[int] = None,
) -> DashboardChartList:
    """Return all chart slots for a given dashboard, ordered by slot_index then id."""
    # Normalise pagination inputs: page must be >= 1; page_size must be >= 1 when given.
    page = max(page, 1)
    if page_size is not None and page_size < 1:
        page_size = 1

    _assert_dashboard(db, dashboard_id)
    q = (
        db.query(DashboardChartModel)
        .filter(DashboardChartModel.dashboard_id == dashboard_id)
        .order_by(DashboardChartModel.slot_index, DashboardChartModel.id)
    )
    total: int = q.count()
    if page_size is not None:
        offset = (page - 1) * page_size
        items = q.offset(offset).limit(page_size).all()
    else:
        items = q.all()
    return DashboardChartList(
        items=[_to_out(dc) for dc in items],
        total=total,
        page=page,
    )


# ---------------------------------------------------------------------------
# Mutations
# ---------------------------------------------------------------------------

def create_dashboard_chart(
    db: Session,
    dashboard_id: int,
    payload: DashboardChartCreate,
) -> DashboardChart:
    """Insert a new DashboardChart slot and return the full resource."""
    _assert_dashboard(db, dashboard_id)
    dc = DashboardChartModel(
        dashboard_id=dashboard_id,
        chart_id=payload.chart_id,
        slot_index=payload.slot_index,
        x_px=payload.x_px,
        y_px=payload.y_px,
        width_px=payload.width_px,
        height_px=payload.height_px,
    )
    db.add(dc)
    db.commit()
    db.refresh(dc)
    return _to_out(dc)


def update_dashboard_chart(
    db: Session,
    chart_slot_id: int,
    payload: DashboardChartUpdate,
) -> DashboardChart:
    """Partial-update a DashboardChart slot; only fields present in payload are written."""
    dc = _get_chart_slot_or_404(db, chart_slot_id)
    update_fields = payload.model_dump(exclude_unset=True)
    for field, value in update_fields.items():
        setattr(dc, field, value)
    db.commit()
    db.refresh(dc)
    return _to_out(dc)


def delete_dashboard_chart(db: Session, chart_slot_id: int) -> bool:
    """Delete a DashboardChart slot by id; raises NotFoundError if absent."""
    dc = _get_chart_slot_or_404(db, chart_slot_id)
    db.delete(dc)
    db.commit()
    return True

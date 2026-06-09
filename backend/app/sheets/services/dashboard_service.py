"""Service layer for Dashboard operations within a Workbook.

HTTP-agnostic: raises domain exceptions; never imports FastAPI.
All DB access lives here — routers are thin pass-throughs.

Each Dashboard is a named canvas scoped to a Workbook that can pin
multiple Charts / PivotTables via DashboardChart slots.
"""

from __future__ import annotations

from datetime import datetime, timezone

from sqlalchemy.orm import Session

from app.common.config import settings
from app.common.exceptions import NotFoundError
from app.sheets.models.dashboard import Dashboard as DashboardModel
from app.sheets.models.workbook import Workbook as WorkbookModel
from app.sheets.schemas.dashboard import (
    Dashboard,
    DashboardCreate,
    DashboardList,
    DashboardUpdate,
)


def _current_user_id() -> int:
    """Return the current user id from settings, falling back to 1."""
    return getattr(settings, "current_user_id", 1)


def _to_out(dashboard: DashboardModel) -> Dashboard:
    return Dashboard.model_validate(dashboard)


def _assert_workbook(db: Session, workbook_id: int) -> WorkbookModel:
    workbook = db.query(WorkbookModel).filter(WorkbookModel.id == workbook_id).first()
    if workbook is None:
        raise NotFoundError("Workbook", workbook_id)
    return workbook


def _get_dashboard_or_404(db: Session, dashboard_id: int) -> DashboardModel:
    dashboard = db.query(DashboardModel).filter(DashboardModel.id == dashboard_id).first()
    if dashboard is None:
        raise NotFoundError("Dashboard", dashboard_id)
    return dashboard


# ---------------------------------------------------------------------------
# Queries
# ---------------------------------------------------------------------------


def list_dashboards(
    db: Session,
    workbook_id: int,
    page: int = 1,
    page_size: int | None = None,
) -> DashboardList:
    """Return all dashboards for a workbook, ordered by id."""
    # Normalise pagination inputs: page must be >= 1; page_size must be >= 1 when given.
    page = max(page, 1)
    if page_size is not None and page_size < 1:
        page_size = 1

    _assert_workbook(db, workbook_id)
    q = (
        db.query(DashboardModel)
        .filter(DashboardModel.workbook_id == workbook_id)
        .order_by(DashboardModel.id)
    )
    total: int = q.count()
    if page_size is not None:
        offset = (page - 1) * page_size
        items = q.offset(offset).limit(page_size).all()
    else:
        items = q.all()
    return DashboardList(items=[_to_out(d) for d in items], total=total, page=page)


def get_dashboard(db: Session, dashboard_id: int) -> Dashboard:
    """Return a single dashboard by id."""
    dashboard = _get_dashboard_or_404(db, dashboard_id)
    return _to_out(dashboard)


# ---------------------------------------------------------------------------
# Mutations
# ---------------------------------------------------------------------------


def create_dashboard(
    db: Session, workbook_id: int, payload: DashboardCreate
) -> Dashboard:
    """Insert a new dashboard record for the given workbook."""
    _assert_workbook(db, workbook_id)
    dashboard = DashboardModel(
        workbook_id=workbook_id,
        name=payload.name,
        layout=payload.layout,
        theme=payload.theme,
        width_px=payload.width_px,
        height_px=payload.height_px,
        created_by_user_id=_current_user_id(),
    )
    db.add(dashboard)
    db.commit()
    db.refresh(dashboard)
    return _to_out(dashboard)


def update_dashboard(
    db: Session, dashboard_id: int, payload: DashboardUpdate
) -> Dashboard:
    """Partial-update a dashboard record (mutable fields only)."""
    dashboard = _get_dashboard_or_404(db, dashboard_id)

    update_fields = payload.model_dump(exclude_unset=True)
    for field, value in update_fields.items():
        setattr(dashboard, field, value)

    dashboard.updated_at = datetime.now(timezone.utc).replace(tzinfo=None)

    db.commit()
    db.refresh(dashboard)
    return _to_out(dashboard)


def delete_dashboard(db: Session, dashboard_id: int) -> bool:
    """Delete a dashboard record by id."""
    dashboard = _get_dashboard_or_404(db, dashboard_id)
    db.delete(dashboard)
    db.commit()
    return True

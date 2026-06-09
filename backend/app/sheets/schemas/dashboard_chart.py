"""Pydantic schemas for the DashboardChart entity.

Wire shape contract
-------------------
- DashboardChartBase   : shared mutable fields (chart_id, slot_index, x_px,
                         y_px, width_px, height_px)
- DashboardChartCreate : POST body — dashboard_id is injected from the URL
                         path param by the service layer; included here so the
                         service can build the ORM row directly.
- DashboardChartUpdate : PATCH body — all fields optional
- DashboardChart       : full resource returned by GET / POST / PATCH endpoints
- DashboardChartList   : { items, total, page } for GET list

Storage vs wire divergence
--------------------------
- chart_id : stored as nullable Integer FK; exposed as Optional[int].
             None signals an empty slot ("add chart" placeholder).
- All other fields map 1-to-1 with the DB columns; no URL resolution or
  computed fields are required for this entity.
"""

from __future__ import annotations

from typing import Optional

from pydantic import BaseModel, ConfigDict, Field


class DashboardChartBase(BaseModel):
    """Fields shared by create and read schemas.

    chart_id is Optional to represent empty slots (no chart assigned yet).
    """

    chart_id: Optional[int] = Field(
        default=None,
        description="FK to charts.id — None means empty placeholder slot",
    )
    slot_index: int = Field(default=0, ge=0)
    x_px: int = Field(default=0, ge=0)
    y_px: int = Field(default=0, ge=0)
    width_px: int = Field(default=0, ge=0)
    height_px: int = Field(default=0, ge=0)


class DashboardChartCreate(DashboardChartBase):
    """Request body for POST /api/sheets/dashboards/{id}/charts.

    dashboard_id is taken from the URL path param and injected by the service.
    """

    dashboard_id: int


class DashboardChartUpdate(BaseModel):
    """Partial-update payload for PATCH /api/sheets/dashboard-charts/{id}.

    Every field is optional; the service applies only non-None values.
    dashboard_id is immutable post-creation and is NOT included.
    chart_id uses a sentinel of -1 is NOT used here — a caller explicitly
    passing chart_id=None clears the slot back to empty placeholder state.
    """

    chart_id: Optional[int] = Field(
        default=None,
        description="Pass null explicitly to clear the slot",
    )
    slot_index: Optional[int] = Field(default=None, ge=0)
    x_px: Optional[int] = Field(default=None, ge=0)
    y_px: Optional[int] = Field(default=None, ge=0)
    width_px: Optional[int] = Field(default=None, ge=0)
    height_px: Optional[int] = Field(default=None, ge=0)


class DashboardChart(DashboardChartBase):
    """Full DashboardChart resource returned by GET / POST / PATCH endpoints."""

    model_config = ConfigDict(from_attributes=True)

    id: int
    dashboard_id: int


class DashboardChartList(BaseModel):
    """Response envelope for GET /api/sheets/dashboards/{id}/charts."""

    items: list[DashboardChart]
    total: int
    page: int

"""Pydantic schemas for the Chart entity.

Wire shape contract
-------------------
- ChartBase   : shared mutable fields
- ChartCreate : POST /sheets/{sheet_id}/charts request body
- ChartUpdate : PATCH /sheets/charts/{id} request body (all fields optional)
- ChartOut    : full Chart resource returned by writes + list items
- ChartListOut: { items, total, page } for GET list

series_json is exposed as `str | None` (intentionally not parsed) — the
renderer client deserialises as needed (same pattern as shape.path_json).
"""

from __future__ import annotations

from datetime import datetime
from typing import Literal, Optional

from pydantic import BaseModel, ConfigDict, Field

ChartType = Literal[
    "column",
    "line",
    "pie",
    "bar",
    "area",
    "scatter",
    "stock",
    "radar",
    "combination",
    "sparkline",
]


class ChartBase(BaseModel):
    """Fields shared by ChartCreate and ChartOut."""

    anchor_row: int = Field(..., ge=1)
    anchor_col: int = Field(..., ge=1)
    offset_x_px: int = Field(default=0, ge=0)
    offset_y_px: int = Field(default=0, ge=0)
    width_px: int = Field(..., ge=1)
    height_px: int = Field(..., ge=1)
    chart_type: ChartType
    chart_subtype: Optional[str] = Field(default=None, max_length=64)
    title: Optional[str] = Field(default=None, max_length=255)
    data_range: Optional[str] = Field(default=None, max_length=255)
    series_json: Optional[str] = None
    z_index: int = Field(default=0, ge=0)


class ChartCreate(ChartBase):
    """Request body for POST /api/sheets/sheets/{sheet_id}/charts."""


class ChartUpdate(BaseModel):
    """Request body for PATCH /api/sheets/charts/{id}.

    Every field is optional; the service applies only set values.
    """

    anchor_row: Optional[int] = Field(default=None, ge=1)
    anchor_col: Optional[int] = Field(default=None, ge=1)
    offset_x_px: Optional[int] = Field(default=None, ge=0)
    offset_y_px: Optional[int] = Field(default=None, ge=0)
    width_px: Optional[int] = Field(default=None, ge=1)
    height_px: Optional[int] = Field(default=None, ge=1)
    chart_type: Optional[ChartType] = None
    chart_subtype: Optional[str] = Field(default=None, max_length=64)
    title: Optional[str] = Field(default=None, max_length=255)
    data_range: Optional[str] = Field(default=None, max_length=255)
    series_json: Optional[str] = None
    z_index: Optional[int] = Field(default=None, ge=0)


class ChartOut(ChartBase):
    """Full Chart resource."""

    model_config = ConfigDict(from_attributes=True)

    id: int
    sheet_id: int
    created_at: datetime
    updated_at: datetime


class ChartListOut(BaseModel):
    """Response for GET /api/sheets/sheets/{sheet_id}/charts."""

    items: list[ChartOut]
    total: int
    page: int

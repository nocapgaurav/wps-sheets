"""Pydantic schemas for the Dashboard entity.

Wire shape contract
-------------------
- DashboardBase   : shared fields (name, layout, theme, width_px, height_px)
- DashboardCreate : POST body — client sends only the base fields.
                    workbook_id comes from the URL path param;
                    created_by_user_id is injected by the service from
                    settings.current_user_id. Neither is accepted from the client.
- DashboardUpdate : PATCH body — all mutable fields optional
- Dashboard       : full resource returned by GET/POST/PATCH endpoints
- DashboardList   : { items, total, page } for GET list

Storage vs wire divergence
--------------------------
- layout      : stored as TEXT (JSON string); exposed on the wire as plain str.
                Callers are responsible for json.loads / json.dumps as needed.
- created_at / updated_at : stored as DateTime; Pydantic serialises to ISO-8601
                            automatically via from_attributes=True.
- created_by_user_id : stored as plain Integer (cross-silo); returned verbatim.
"""

from __future__ import annotations

from datetime import datetime
from typing import Literal, Optional

from pydantic import BaseModel, ConfigDict, Field

DashboardTheme = Literal["light", "dark", "auto"]


class DashboardBase(BaseModel):
    """Fields shared by create and read schemas."""

    name: str = Field(..., max_length=512)
    layout: str = Field(default="{}", description="JSON-encoded layout descriptor")
    theme: DashboardTheme = "light"
    width_px: int = Field(default=0, ge=0)
    height_px: int = Field(default=0, ge=0)


class DashboardCreate(DashboardBase):
    """Request body accepted at POST /api/sheets/workbooks/{workbook_id}/dashboards.

    Only the base fields (name, layout, theme, width_px, height_px) come from
    the client. workbook_id is taken from the URL path param; created_by_user_id
    is injected server-side from settings.current_user_id. Neither field is
    accepted in the request body.
    """


class DashboardUpdate(BaseModel):
    """Partial-update payload for PATCH /api/sheets/dashboards/{id}.

    Every field is optional; the service applies only non-None values.
    workbook_id and created_by_user_id are immutable post-creation.
    """

    name: Optional[str] = Field(default=None, max_length=512)
    layout: Optional[str] = None
    theme: Optional[DashboardTheme] = None
    width_px: Optional[int] = Field(default=None, ge=0)
    height_px: Optional[int] = Field(default=None, ge=0)


class Dashboard(DashboardBase):
    """Full Dashboard resource returned by GET / POST / PATCH endpoints."""

    model_config = ConfigDict(from_attributes=True)

    id: int
    workbook_id: int
    created_at: datetime
    updated_at: datetime
    created_by_user_id: int


class DashboardList(BaseModel):
    """Response envelope for GET /api/sheets/workbooks/{workbook_id}/dashboards."""

    items: list[Dashboard]
    total: int
    page: int

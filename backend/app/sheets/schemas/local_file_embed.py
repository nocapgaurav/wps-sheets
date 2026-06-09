"""Pydantic schemas for the LocalFileEmbed entity.

Wire shape contract
-------------------
- LocalFileEmbedBase   : shared fields for create + read
- LocalFileEmbedCreate : POST /api/sheets/sheets/{sheet_id}/local-files — request body.
                         sheet_id comes from the URL path param;
                         created_by_user_id is injected server-side from
                         settings.current_user_id. Neither is accepted from the client.
- LocalFileEmbedUpdate : PATCH /api/sheets/local-files/{id} — all fields optional
- LocalFileEmbed       : full read schema returned by write endpoints and list items
- LocalFileEmbedList   : { items: list[LocalFileEmbed], total: int, page: int }

Storage vs wire divergence
--------------------------
- created_at           : stored as DateTime; Pydantic serialises to ISO-8601
                         automatically via model_config from_attributes=True.
- created_by_user_id   : stored as plain int (cross-silo FK); wire exposes as int.
                         No denormalisation — services handle that if needed.
"""

from __future__ import annotations

from datetime import datetime
from typing import Optional

from pydantic import BaseModel, ConfigDict, Field


class LocalFileEmbedBase(BaseModel):
    """Fields shared between LocalFileEmbedCreate and LocalFileEmbed read schema."""

    sheet_id: int
    anchor_row: int = Field(..., ge=1)
    anchor_col: int = Field(..., ge=1)
    file_name: str
    file_url: str
    file_size: int = Field(default=0, ge=0)
    mime_type: str = ""
    icon_url: str = ""


class LocalFileEmbedCreate(LocalFileEmbedBase):
    """Request body for POST /api/sheets/sheets/{sheet_id}/local-files.

    created_by_user_id is injected server-side; not accepted from the client.
    sheet_id comes from the URL path param (also in LocalFileEmbedBase for the
    read schema; the router strips it from the create path).
    """


class LocalFileEmbedUpdate(BaseModel):
    """Request body for PATCH /api/sheets/local-files/{id}.

    Every field is optional — callers send only the changed subset.
    """

    anchor_row: Optional[int] = Field(default=None, ge=1)
    anchor_col: Optional[int] = Field(default=None, ge=1)
    file_name: Optional[str] = None
    file_url: Optional[str] = None
    file_size: Optional[int] = Field(default=None, ge=0)
    mime_type: Optional[str] = None
    icon_url: Optional[str] = None


class LocalFileEmbed(LocalFileEmbedBase):
    """Full LocalFileEmbed resource — returned by write endpoints and list items.

    `created_at` is a datetime in the ORM layer; Pydantic serialises it to
    ISO-8601 strings when rendering JSON.
    """

    model_config = ConfigDict(from_attributes=True)

    id: int
    created_by_user_id: int
    created_at: datetime


class LocalFileEmbedList(BaseModel):
    """Response envelope for GET /api/sheets/sheets/{sheet_id}/local-files."""

    items: list[LocalFileEmbed]
    total: int
    page: int

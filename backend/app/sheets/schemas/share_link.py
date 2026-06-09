"""Pydantic schemas for the per-workbook Share settings.

Wire shape maps 1:1 to the ShareLink ORM columns. ``ShareLinkUpdate`` is a
partial (all optional) so the FE can PATCH just the field that changed.
"""

from __future__ import annotations

from datetime import datetime
from typing import Literal

from pydantic import BaseModel, ConfigDict

AccessScope = Literal["everyone", "specific"]
Permission = Literal["edit", "comment", "view"]
Expiry = Literal["7d", "30d", "never"]


class ShareLinkBase(BaseModel):
    is_active: bool = False
    access_scope: AccessScope = "everyone"
    permission: Permission = "edit"
    expiry: Expiry = "never"
    allow_recent_visitors: bool = True
    allow_viewer_download: bool = True
    allow_request_edit: bool = True
    allow_add_delete_sheets: bool = True


class ShareLinkUpdate(BaseModel):
    """Partial update — only the supplied fields are written."""

    is_active: bool | None = None
    access_scope: AccessScope | None = None
    permission: Permission | None = None
    expiry: Expiry | None = None
    allow_recent_visitors: bool | None = None
    allow_viewer_download: bool | None = None
    allow_request_edit: bool | None = None
    allow_add_delete_sheets: bool | None = None


class ShareLinkOut(ShareLinkBase):
    model_config = ConfigDict(from_attributes=True)

    id: int
    workbook_id: int
    link_token: str
    created_by: int | None
    created_at: datetime
    updated_at: datetime

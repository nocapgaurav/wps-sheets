"""Pydantic schemas for the Workbook entity.

Wire shape contract
-------------------
- WorkbookCreate  : fields accepted at POST /api/sheets/workbooks
- WorkbookUpdate  : fields accepted at PATCH /api/sheets/workbooks/{id}
- WorkbookOut     : full resource returned by every write + GET endpoints
- WorkbookList    : paginated list shape  { items, total, page }

Storage vs wire divergence
--------------------------
Storage keeps `last_opened_at` as a nullable datetime column.  The wire shape
exposes it as `str | None` (ISO-8601 string) to match the reference JSON where
timestamps are serialised strings.  Pydantic's `model_config` handles the
datetime → str conversion transparently when from_attributes=True.
"""

from __future__ import annotations

from datetime import datetime, timezone
from typing import Optional

from pydantic import BaseModel, ConfigDict, Field, field_serializer


class WorkbookCreate(BaseModel):
    """Payload accepted when creating a new workbook."""

    name: str = Field(..., min_length=1, max_length=512)
    template_id: Optional[int] = None


class WorkbookUpdate(BaseModel):
    """Partial-update payload; all fields optional."""

    name: Optional[str] = Field(default=None, min_length=1, max_length=512)
    starred: Optional[bool] = None


class WorkbookOut(BaseModel):
    """Full workbook resource returned on every write and GET."""

    model_config = ConfigDict(from_attributes=True)

    id: int
    slug: Optional[str]
    name: str
    owner_user_id: int
    app_type: str
    thumbnail_url: Optional[str]
    starred: bool
    is_template: bool
    template_category: Optional[str]
    created_at: datetime
    updated_at: datetime
    last_opened_at: Optional[datetime]

    @field_serializer("created_at", "updated_at", "last_opened_at")
    def _serialize_utc(self, dt: Optional[datetime]) -> Optional[str]:
        """Emit timestamps as UTC ISO-8601 with an explicit 'Z' marker.

        Stored values are naive UTC (written via ``datetime.utcnow``). Without
        the marker, the frontend's ``new Date(updated_at)`` parses the string as
        LOCAL time, skewing the dashboard's "Last Modified" by the viewer's UTC
        offset — a file edited 1 hour ago renders as "6 hours ago". Tagging the
        instant as UTC makes ``new Date`` parse it correctly.
        """
        if dt is None:
            return None
        aware = dt.replace(tzinfo=timezone.utc) if dt.tzinfo is None else dt.astimezone(timezone.utc)
        return aware.isoformat().replace("+00:00", "Z")


class WorkbookList(BaseModel):
    """Paginated list of workbooks."""

    items: list[WorkbookOut]
    total: int
    page: int

"""Pydantic schemas for the Hyperlink entity.

Wire shape contract
-------------------
- HyperlinkBase   : shared fields for create + read (sheet_id, row, col, url, label)
- HyperlinkCreate : POST /api/sheets/sheets/{sheet_id}/hyperlinks — request body
- HyperlinkUpdate : PATCH /api/sheets/hyperlinks/{id} — all fields optional
- Hyperlink       : full read schema returned by write endpoints and list items
- HyperlinkList   : { items: list[Hyperlink], total: int, page: int } for GET list

Storage vs wire divergence
--------------------------
No divergence. The Hyperlink entity has no timestamps and no computed fields.
Storage shape and wire shape are structurally identical; `from_attributes=True`
is still set so SQLAlchemy row objects can be passed directly to the schema.
"""

from __future__ import annotations

from typing import Optional

from pydantic import BaseModel, ConfigDict, Field


class HyperlinkBase(BaseModel):
    """Fields shared between HyperlinkCreate and Hyperlink read schema."""

    sheet_id: int
    row: int = Field(..., ge=1)
    col: int = Field(..., ge=1)
    url: str = Field(..., max_length=2048)
    label: str = Field(default="", max_length=512)


class HyperlinkCreate(HyperlinkBase):
    """Request body for POST /api/sheets/sheets/{sheet_id}/hyperlinks."""


class HyperlinkUpdate(BaseModel):
    """Request body for PATCH /api/sheets/hyperlinks/{id}.

    Every field is optional — callers send only the changed subset.
    """

    row: Optional[int] = Field(default=None, ge=1)
    col: Optional[int] = Field(default=None, ge=1)
    url: Optional[str] = Field(default=None, max_length=2048)
    label: Optional[str] = Field(default=None, max_length=512)


class Hyperlink(HyperlinkBase):
    """Full Hyperlink resource — returned by write endpoints and list items."""

    model_config = ConfigDict(from_attributes=True)

    id: int


class HyperlinkList(BaseModel):
    """Response envelope for GET /api/sheets/sheets/{sheet_id}/hyperlinks."""

    items: list[Hyperlink]
    total: int
    page: int

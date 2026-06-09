"""Pydantic schemas for the Image entity.

Wire shape contract
-------------------
- ImageBase   : shared fields for create + read
- ImageCreate : POST /api/sheets/sheets/{sheet_id}/images — request body
- ImageUpdate : PATCH /api/sheets/images/{id} — all fields optional
- Image       : full read schema returned by write endpoints and list items
- ImageList   : { items: list[Image], total: int, page: int }

Storage vs wire divergence
--------------------------
No divergence needed for this entity. All fields are plain scalars.
No created_at / updated_at — spec.yaml does not list them.
"""

from __future__ import annotations

from typing import Optional

from pydantic import BaseModel, ConfigDict, Field


class ImageBase(BaseModel):
    """Fields shared between ImageCreate and Image read schema."""

    sheet_id: int
    anchor_row: int = Field(..., ge=1)
    anchor_col: int = Field(..., ge=1)
    offset_x_px: int = 0
    offset_y_px: int = 0
    width_px: int = Field(..., ge=0)
    height_px: int = Field(..., ge=0)
    src_url: str
    alt_text: str = ""


class ImageCreate(ImageBase):
    """Request body for POST /api/sheets/sheets/{sheet_id}/images."""

    pass


class ImageUpdate(BaseModel):
    """Request body for PATCH /api/sheets/images/{id}.

    Every field is optional — callers send only the changed subset.
    """

    anchor_row: Optional[int] = Field(default=None, ge=1)
    anchor_col: Optional[int] = Field(default=None, ge=1)
    offset_x_px: Optional[int] = None
    offset_y_px: Optional[int] = None
    width_px: Optional[int] = Field(default=None, ge=0)
    height_px: Optional[int] = Field(default=None, ge=0)
    src_url: Optional[str] = None
    alt_text: Optional[str] = None


class Image(ImageBase):
    """Full Image resource — returned by write endpoints and list items."""

    model_config = ConfigDict(from_attributes=True)

    id: int


class ImageList(BaseModel):
    """Response envelope for GET /api/sheets/sheets/{sheet_id}/images."""

    items: list[Image]
    total: int
    page: int

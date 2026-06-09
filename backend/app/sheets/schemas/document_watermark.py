"""Pydantic schemas for the DocumentWatermark entity.

Wire shape contract
-------------------
- DocumentWatermarkBase   : fields shared between create and read
- DocumentWatermarkCreate : fields accepted at PUT /api/sheets/workbooks/{id}/watermark
                            (workbook_id required so the service can upsert)
- DocumentWatermarkUpdate : partial-update payload; all mutable fields optional
- DocumentWatermark       : full resource returned by GET + PUT endpoints

No list schema — this is a 1-to-1 workbook resource, served as GET/PUT/DELETE only.

Storage vs wire divergence
--------------------------
Storage and wire shapes are intentionally aligned here: the DB holds exactly
the columns the API returns.  A future computed_field could derive a
`preview_css` string from font/opacity/rotation without touching the model.
"""

from __future__ import annotations

from datetime import datetime
from typing import Literal, Optional

from pydantic import BaseModel, ConfigDict, Field

WatermarkKind = Literal["text", "image"]


class DocumentWatermarkBase(BaseModel):
    """Fields shared between create / read schemas."""

    kind: WatermarkKind = "text"

    # Text-kind fields
    text: Optional[str] = Field(default=None, max_length=512)
    font_family: Optional[str] = Field(default=None, max_length=128)
    font_size: Optional[int] = Field(default=None, ge=1)
    font_color: Optional[str] = Field(default=None, max_length=32)
    font_bold: Optional[bool] = None
    font_italic: Optional[bool] = None

    # Shared layout
    opacity: int = Field(default=100, ge=0, le=100)
    rotation_deg: int = Field(default=45, ge=-360, le=360)
    layout: str = Field(default="diagonal", max_length=64)

    # Image-kind fields
    image_url: Optional[str] = Field(default=None, max_length=1024)
    image_scale_percent: Optional[int] = Field(default=None, ge=1, le=1000)


class DocumentWatermarkCreate(DocumentWatermarkBase):
    """Payload accepted when creating (or upserting) a watermark on a workbook."""

    workbook_id: int


class DocumentWatermarkUpdate(BaseModel):
    """Partial-update payload; every field is optional.

    The service applies only the non-None values to the stored row.
    """

    kind: Optional[WatermarkKind] = None

    # Text-kind fields
    text: Optional[str] = Field(default=None, max_length=512)
    font_family: Optional[str] = Field(default=None, max_length=128)
    font_size: Optional[int] = Field(default=None, ge=1)
    font_color: Optional[str] = Field(default=None, max_length=32)
    font_bold: Optional[bool] = None
    font_italic: Optional[bool] = None

    # Shared layout
    opacity: Optional[int] = Field(default=None, ge=0, le=100)
    rotation_deg: Optional[int] = Field(default=None, ge=-360, le=360)
    layout: Optional[str] = Field(default=None, max_length=64)

    # Image-kind fields
    image_url: Optional[str] = Field(default=None, max_length=1024)
    image_scale_percent: Optional[int] = Field(default=None, ge=1, le=1000)


class DocumentWatermark(DocumentWatermarkBase):
    """Full watermark resource returned by GET and PUT endpoints."""

    model_config = ConfigDict(from_attributes=True)

    id: int
    workbook_id: int
    created_at: datetime
    updated_at: datetime

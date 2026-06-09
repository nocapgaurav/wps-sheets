"""Pydantic schemas for the Shape entity.

Wire shape contract
-------------------
- ShapeBase   : shared fields for create + update
- ShapeCreate : POST /sheets/{sheet_id}/shapes request body
- ShapeUpdate : PATCH /sheets/shapes/{id} request body (all fields optional)
- ShapeOut    : full Shape resource — returned by all write endpoints and
                every item in the GET list response

Storage vs wire divergence
--------------------------
- path_json    : stored as TEXT; exposed on the wire as `str | None`.
                 Intentionally NOT parsed to list[dict] — callers deserialise
                 as needed (per spec note "keep as str | None for now").
- fill_color   : stored as TEXT hex; wire is `str | None` (nullable for
                 stroke-only shapes).
- *_color      : all stored as TEXT hex; wire is `str`.
- created_at / updated_at : stored as DateTime; Pydantic serialises to
                 ISO-8601 string automatically via `from_attributes=True`.

All list endpoints for Shapes return { items: list[ShapeOut], total: int, page: int }.
All write endpoints return the full ShapeOut resource.
"""

from __future__ import annotations

from datetime import datetime
from typing import Literal, Optional

from pydantic import BaseModel, ConfigDict, Field

ShapeKind = Literal[
    "rectangle",
    "rounded_rectangle",
    "ellipse",
    "triangle",
    "line",
    "arrow",
    "double_arrow",
    "diamond",
    "pentagon",
    "hexagon",
    "star",
    "callout",
    "speech_bubble",
    "flowchart_process",
    "flowchart_decision",
    "flowchart_terminator",
    "freeform",
]

StrokeStyle = Literal["solid", "dashed", "dotted"]
TextAlign = Literal["left", "center", "right"]


class ShapeBase(BaseModel):
    """Fields shared between ShapeCreate and ShapeOut."""

    anchor_row: int = Field(..., ge=1)
    anchor_col: int = Field(..., ge=1)
    offset_x_px: int = Field(default=0, ge=0)
    offset_y_px: int = Field(default=0, ge=0)
    width_px: int = Field(..., ge=1)
    height_px: int = Field(..., ge=1)
    kind: ShapeKind
    path_json: Optional[str] = None
    fill_color: Optional[str] = None
    fill_opacity: int = Field(default=100, ge=0, le=100)
    stroke_color: str
    stroke_width_px: int = Field(..., ge=0)
    stroke_style: StrokeStyle = "solid"
    rotation_deg: int = Field(default=0, ge=0, le=359)
    z_index: int = Field(default=0, ge=0)
    text: Optional[str] = None
    text_color: Optional[str] = None
    font_family: Optional[str] = None
    font_size: Optional[int] = Field(default=None, ge=1)
    font_bold: bool = False
    font_italic: bool = False
    text_align: Optional[TextAlign] = None


class ShapeCreate(ShapeBase):
    """Request body for POST /api/sheets/sheets/{sheet_id}/shapes."""


class ShapeUpdate(BaseModel):
    """Request body for PATCH /api/sheets/shapes/{id}.

    Every field is optional so callers send only the changed subset.
    """

    anchor_row: Optional[int] = Field(default=None, ge=1)
    anchor_col: Optional[int] = Field(default=None, ge=1)
    offset_x_px: Optional[int] = Field(default=None, ge=0)
    offset_y_px: Optional[int] = Field(default=None, ge=0)
    width_px: Optional[int] = Field(default=None, ge=1)
    height_px: Optional[int] = Field(default=None, ge=1)
    kind: Optional[ShapeKind] = None
    path_json: Optional[str] = None
    fill_color: Optional[str] = None
    fill_opacity: Optional[int] = Field(default=None, ge=0, le=100)
    stroke_color: Optional[str] = None
    stroke_width_px: Optional[int] = Field(default=None, ge=0)
    stroke_style: Optional[StrokeStyle] = None
    rotation_deg: Optional[int] = Field(default=None, ge=0, le=359)
    z_index: Optional[int] = Field(default=None, ge=0)
    text: Optional[str] = None
    text_color: Optional[str] = None
    font_family: Optional[str] = None
    font_size: Optional[int] = Field(default=None, ge=1)
    font_bold: Optional[bool] = None
    font_italic: Optional[bool] = None
    text_align: Optional[TextAlign] = None


class ShapeOut(ShapeBase):
    """Full Shape resource — returned by write endpoints and list items.

    `created_at` / `updated_at` are datetime objects in the ORM layer;
    Pydantic serialises them to ISO-8601 strings when rendering JSON.
    """

    model_config = ConfigDict(from_attributes=True)

    id: int
    sheet_id: int
    created_at: datetime
    updated_at: datetime


class ShapeListOut(BaseModel):
    """Response for GET /api/sheets/sheets/{sheet_id}/shapes."""

    items: list[ShapeOut]
    total: int
    page: int

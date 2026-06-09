"""Pydantic schemas for the CellFormat entity.

Wire shape contract
-------------------
- CellFormatCreate  : accepted at POST /api/sheets/sheets/{id}/cells/format
- CellFormatUpdate  : partial update (all optional)
- CellFormatOut     : full resource returned by write endpoints
                      (also embedded inside CellOut.format when eager-loaded)

Storage vs wire divergence
--------------------------
Border fields are stored as plain strings in the DB (storage shape = wire shape
for this entity).  If a structured Border object is required in a future
iteration, add a Pydantic @computed_field that assembles
  { top, right, bottom, left, color }
from the four individual columns without changing the ORM model.

Number format enum is validated via Literal but kept as a plain str in the
DB — no DB-level enum constraint, which keeps SQLite migrations simple.
"""

from __future__ import annotations

from typing import Literal, Optional

from pydantic import BaseModel, ConfigDict, Field

# Accepted values for the number_format column (mirrors spec.yaml enum comment)
NumberFormatKey = Literal[
    "general",
    "number",
    "currency",
    "accounting",
    "date",
    "time",
    "percentage",
    "fraction",
    "scientific",
    "text",
    "special",
    "custom",
]

# Accepted values for border weight fields
BorderStyle = Literal[
    "none", "hair", "thin", "medium", "thick", "dashed", "dotted", "double",
    "dashdot", "dashdotdot", "mdashed", "mdashdot", "mdashdotdot", "slantdashdot",
]


class CellFormatCreate(BaseModel):
    """Full format object accepted when creating or applying a format."""

    font_family: Optional[str] = Field(default=None, max_length=128)
    font_size: Optional[int] = Field(default=None, ge=1, le=409)
    bold: bool = False
    italic: bool = False
    underline: bool = False
    strikethrough: bool = False
    text_color: Optional[str] = Field(default=None, max_length=16)
    fill_color: Optional[str] = Field(default=None, max_length=16)
    h_align: Optional[Literal["left", "center", "right"]] = None
    v_align: Optional[Literal["top", "middle", "bottom"]] = None
    wrap: bool = False
    text_overflow: Optional[Literal["overflow", "wrap", "truncate"]] = None
    number_format: Optional[NumberFormatKey] = None
    number_format_pattern: Optional[str] = Field(default=None, max_length=128)
    border_top: Optional[BorderStyle] = None
    border_right: Optional[BorderStyle] = None
    border_bottom: Optional[BorderStyle] = None
    border_left: Optional[BorderStyle] = None
    border_color: Optional[str] = Field(default=None, max_length=16)
    # Per-edge colour overrides (NULL → fall back to border_color, then black).
    border_color_top: Optional[str] = Field(default=None, max_length=16)
    border_color_right: Optional[str] = Field(default=None, max_length=16)
    border_color_bottom: Optional[str] = Field(default=None, max_length=16)
    border_color_left: Optional[str] = Field(default=None, max_length=16)


class CellFormatUpdate(CellFormatCreate):
    """Partial update — identical fields to Create; all are already Optional."""


class CellFormatOut(BaseModel):
    """Full CellFormat resource as returned on the wire."""

    model_config = ConfigDict(from_attributes=True)

    id: int
    font_family: Optional[str]
    font_size: Optional[int]
    bold: bool
    italic: bool
    underline: bool
    strikethrough: bool
    text_color: Optional[str]
    fill_color: Optional[str]
    h_align: Optional[str]
    v_align: Optional[str]
    wrap: bool
    text_overflow: Optional[str]
    number_format: Optional[str]
    number_format_pattern: Optional[str]
    border_top: Optional[str]
    border_right: Optional[str]
    border_bottom: Optional[str]
    border_left: Optional[str]
    border_color: Optional[str]
    border_color_top: Optional[str]
    border_color_right: Optional[str]
    border_color_bottom: Optional[str]
    border_color_left: Optional[str]

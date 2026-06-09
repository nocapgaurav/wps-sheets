"""Pydantic schemas for the Sheet entity.

Wire shape contract
-------------------
- SheetCreate  : fields accepted at POST /api/sheets/workbooks/{id}/sheets
- SheetUpdate  : fields accepted at PATCH /api/sheets/sheets/{id}
- SheetOut     : full resource returned by every write + GET endpoints
- SheetList    : paginated list shape  { items, total, page }

Storage vs wire divergence
--------------------------
Storage and wire shapes are identical for this entity; all fields serialise
naturally from the ORM columns.
"""

from __future__ import annotations

from typing import Optional

from pydantic import BaseModel, ConfigDict, Field


class SheetCreate(BaseModel):
    """Payload accepted when creating a new sheet tab."""

    name: str = Field(..., min_length=1, max_length=255)
    index: Optional[int] = None


class SheetUpdate(BaseModel):
    """Partial-update payload for a sheet; all fields optional."""

    name: Optional[str] = Field(default=None, min_length=1, max_length=255)
    index: Optional[int] = None
    tab_color: Optional[str] = Field(default=None, max_length=16)
    hidden: Optional[bool] = None
    freeze_rows: Optional[int] = Field(default=None, ge=0)
    freeze_cols: Optional[int] = Field(default=None, ge=0)
    clipped_rows: Optional[int] = Field(default=None, ge=0)
    clipped_cols: Optional[int] = Field(default=None, ge=0)
    view_zoom: Optional[int] = Field(default=None, ge=10, le=500)
    view_grid_lines: Optional[bool] = None
    view_headings: Optional[bool] = None
    view_eye_protect: Optional[bool] = None
    view_interlaced_color: Optional[str] = Field(default=None, max_length=16)
    view_highlight_color: Optional[str] = Field(default=None, max_length=16)
    default_column_width_px: Optional[int] = Field(default=None, ge=0, le=2000)


class SheetOut(BaseModel):
    """Full sheet resource returned on every write and GET."""

    model_config = ConfigDict(from_attributes=True)

    id: int
    workbook_id: int
    name: str
    index: int
    tab_color: Optional[str]
    hidden: bool
    protected: bool
    view_zoom: int
    view_grid_lines: bool
    view_headings: bool
    freeze_rows: int
    freeze_cols: int
    clipped_rows: int
    clipped_cols: int
    view_eye_protect: bool
    view_interlaced_color: Optional[str]
    view_highlight_color: Optional[str]
    default_column_width_px: int


class SheetList(BaseModel):
    """Paginated list of sheets."""

    items: list[SheetOut]
    total: int
    page: int

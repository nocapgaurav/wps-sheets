"""Pydantic schemas for the ExcelTable entity.

Wire shape contract
-------------------
- ExcelTableCreate : fields accepted at POST /api/sheets/{id}/tables
- ExcelTableUpdate : fields accepted at PATCH /api/tables/{id}
- ExcelTableOut    : full resource returned by every write + GET endpoints
- ExcelTableList   : paginated list shape  { items, total, page }

Storage vs wire divergence
--------------------------
Storage and wire shapes are identical for this entity.  The columns relationship
is NOT inlined in ExcelTableOut — callers use the separate
/api/tables/{id}/columns endpoint to avoid unbounded payloads.
"""

from __future__ import annotations

from typing import Optional

from pydantic import BaseModel, ConfigDict, Field


class ExcelTableCreate(BaseModel):
    """Payload accepted when creating an Excel table on a sheet."""

    name: str = Field(..., min_length=1, max_length=255)
    range_a1: str = Field(..., min_length=1, max_length=255)
    style_name: str = Field(default="TableStyleMedium2", max_length=128)
    show_header_row: bool = True
    show_totals_row: bool = False
    show_first_column: bool = False
    show_last_column: bool = False
    show_row_stripes: bool = True
    show_column_stripes: bool = False
    header_row_count: int = Field(default=1, ge=1)
    totals_row_count: int = Field(default=0, ge=0, le=1)
    auto_filter_enabled: bool = True


class ExcelTableUpdate(BaseModel):
    """Partial-update payload for an Excel table; all fields optional."""

    name: Optional[str] = Field(default=None, min_length=1, max_length=255)
    range_a1: Optional[str] = Field(default=None, min_length=1, max_length=255)
    style_name: Optional[str] = Field(default=None, max_length=128)
    show_header_row: Optional[bool] = None
    show_totals_row: Optional[bool] = None
    show_first_column: Optional[bool] = None
    show_last_column: Optional[bool] = None
    show_row_stripes: Optional[bool] = None
    show_column_stripes: Optional[bool] = None
    header_row_count: Optional[int] = Field(default=None, ge=1)
    totals_row_count: Optional[int] = Field(default=None, ge=0, le=1)
    auto_filter_enabled: Optional[bool] = None


class ExcelTableOut(BaseModel):
    """Full ExcelTable resource returned on every write and GET."""

    model_config = ConfigDict(from_attributes=True)

    id: int
    sheet_id: int
    name: str
    range_a1: str
    style_name: str
    show_header_row: bool
    show_totals_row: bool
    show_first_column: bool
    show_last_column: bool
    show_row_stripes: bool
    show_column_stripes: bool
    header_row_count: int
    totals_row_count: int
    auto_filter_enabled: bool


class ExcelTableList(BaseModel):
    """Paginated list of Excel tables."""

    items: list[ExcelTableOut]
    total: int
    page: int

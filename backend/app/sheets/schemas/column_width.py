"""Pydantic schemas for the ColumnWidth entity.

Wire shape contract
-------------------
- ColumnWidthCreate : fields accepted at POST /api/sheets/{id}/column-widths
- ColumnWidthUpdate : fields accepted at PATCH /api/column-widths/{id}
- ColumnWidthOut    : full resource returned by every write + GET endpoints
- ColumnWidthList   : paginated list shape  { items, total, page }

Storage vs wire divergence
--------------------------
Storage and wire shapes are identical for this entity.
"""

from __future__ import annotations

from typing import Optional

from pydantic import BaseModel, ConfigDict, Field


class ColumnWidthCreate(BaseModel):
    """Payload accepted when creating a column-width override."""

    col_index: int = Field(..., ge=0)
    width_px: int = Field(..., ge=0)
    hidden: bool = False


class ColumnWidthUpdate(BaseModel):
    """Partial-update payload; all fields optional."""

    width_px: Optional[int] = Field(default=None, ge=0)
    hidden: Optional[bool] = None


class ColumnWidthOut(BaseModel):
    """Full column-width resource returned on every write and GET."""

    model_config = ConfigDict(from_attributes=True)

    id: int
    sheet_id: int
    col_index: int
    width_px: int
    hidden: bool


class ColumnWidthList(BaseModel):
    """Paginated list of column-width overrides."""

    items: list[ColumnWidthOut]
    total: int
    page: int

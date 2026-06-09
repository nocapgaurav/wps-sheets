"""Pydantic schemas for the RowHeight entity.

Wire shape contract
-------------------
- RowHeightCreate : fields accepted at POST /api/sheets/{id}/row-heights
- RowHeightUpdate : fields accepted at PATCH /api/row-heights/{id}
- RowHeightOut    : full resource returned by every write + GET endpoints
- RowHeightList   : paginated list shape  { items, total, page }

Storage vs wire divergence
--------------------------
Storage and wire shapes are identical for this entity.
"""

from __future__ import annotations

from typing import Optional

from pydantic import BaseModel, ConfigDict, Field


class RowHeightCreate(BaseModel):
    """Payload accepted when creating a row-height override."""

    row_index: int = Field(..., ge=0)
    height_px: int = Field(..., ge=0)
    hidden: bool = False


class RowHeightUpdate(BaseModel):
    """Partial-update payload; all fields optional."""

    height_px: Optional[int] = Field(default=None, ge=0)
    hidden: Optional[bool] = None


class RowHeightOut(BaseModel):
    """Full row-height resource returned on every write and GET."""

    model_config = ConfigDict(from_attributes=True)

    id: int
    sheet_id: int
    row_index: int
    height_px: int
    hidden: bool


class RowHeightList(BaseModel):
    """Paginated list of row-height overrides."""

    items: list[RowHeightOut]
    total: int
    page: int

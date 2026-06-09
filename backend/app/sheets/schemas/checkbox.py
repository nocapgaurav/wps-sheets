"""Pydantic schemas for the Checkbox entity.

Wire shape contract
-------------------
- CheckboxBase   : shared fields for create + read (sheet_id, row, col, value, style)
- CheckboxCreate : POST /api/sheets/sheets/{sheet_id}/checkboxes — request body
- CheckboxUpdate : PATCH /api/sheets/checkboxes/{id} — all fields optional
- Checkbox       : full read schema returned by write endpoints and list items
- CheckboxList   : { items: list[Checkbox], total: int, page: int } for GET list

Storage vs wire divergence
--------------------------
- value      : stored as INTEGER (0/1) via SQLAlchemy Boolean; wire is Python bool.
- style      : stored as TEXT; wire uses the CheckboxStyle Literal for validation.
- created_at / updated_at : stored as DateTime; Pydantic serialises to ISO-8601
               automatically via model_config from_attributes=True.
"""

from __future__ import annotations

from datetime import datetime
from typing import Literal, Optional

from pydantic import BaseModel, ConfigDict, Field

# Style enum — 'default' | 'square' | 'circle' per spec.yaml comment
CheckboxStyle = Literal["default", "square", "circle"]


class CheckboxBase(BaseModel):
    """Fields shared between CheckboxCreate and Checkbox read schema."""

    sheet_id: int
    row: int = Field(..., ge=1)
    col: int = Field(..., ge=1)
    value: bool = False
    style: CheckboxStyle = "default"


class CheckboxCreate(CheckboxBase):
    """Request body for POST /api/sheets/sheets/{sheet_id}/checkboxes."""


class CheckboxUpdate(BaseModel):
    """Request body for PATCH /api/sheets/checkboxes/{id}.

    Every field is optional — callers send only the changed subset.
    """

    row: Optional[int] = Field(default=None, ge=1)
    col: Optional[int] = Field(default=None, ge=1)
    value: Optional[bool] = None
    style: Optional[CheckboxStyle] = None


class Checkbox(CheckboxBase):
    """Full Checkbox resource — returned by write endpoints and list items.

    `created_at` / `updated_at` are datetime objects in the ORM layer;
    Pydantic serialises them to ISO-8601 strings when rendering JSON.
    """

    model_config = ConfigDict(from_attributes=True)

    id: int
    created_at: datetime
    updated_at: datetime


class CheckboxList(BaseModel):
    """Response envelope for GET /api/sheets/sheets/{sheet_id}/checkboxes."""

    items: list[Checkbox]
    total: int
    page: int

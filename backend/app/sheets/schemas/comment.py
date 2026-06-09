"""Pydantic schemas for Comment.

Wire shape contract
-------------------
- CommentCreate : POST /api/sheets/sheets/{sheet_id}/comments
- CommentUpdate : PATCH /api/sheets/comments/{comment_id}
- CommentOut    : full resource returned by every write + GET endpoint
- CommentList   : paginated list { items, total, page }

Storage vs wire divergence
--------------------------
Identical for MVP. row_end/col_end are accepted in payloads but unused by
the UI today (ranged comments are deferred).
"""

from __future__ import annotations

from datetime import datetime
from typing import Optional

from pydantic import BaseModel, ConfigDict, Field


class CommentCreate(BaseModel):
    """Payload accepted at POST /sheets/{sheet_id}/comments."""

    row_start: int = Field(..., ge=1)
    col_start: int = Field(..., ge=1)
    row_end: Optional[int] = Field(default=None, ge=1)
    col_end: Optional[int] = Field(default=None, ge=1)
    content: str = Field(..., min_length=1, max_length=4000)
    parent_comment_id: Optional[int] = None


class CommentUpdate(BaseModel):
    """Partial-update payload — comments can be edited and resolved."""

    content: Optional[str] = Field(default=None, min_length=1, max_length=4000)
    is_resolved: Optional[bool] = None
    color: Optional[str] = Field(default=None, max_length=16)


class CommentOut(BaseModel):
    """Full comment resource. `cell_ref` is computed server-side from
    row_start/col_start (single cell) or row_end/col_end (range) — not a
    stored column."""

    model_config = ConfigDict(from_attributes=True)

    id: int
    workbook_id: int
    sheet_id: int
    user_id: int
    row_start: int
    col_start: int
    row_end: Optional[int]
    col_end: Optional[int]
    cell_ref: str
    content: Optional[str]
    is_resolved: bool
    color: Optional[str]
    parent_comment_id: Optional[int]
    created_at: datetime
    updated_at: datetime


class CommentList(BaseModel):
    """Paginated comment list (per spec: { items, total, page })."""

    items: list[CommentOut]
    total: int
    page: int

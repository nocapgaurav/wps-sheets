"""Pydantic schemas for CellChangeLog (read-only from the wire — never POSTed
by the UI; entries are appended internally by cell_service)."""

from __future__ import annotations

from datetime import datetime
from typing import Literal, Optional

from pydantic import BaseModel, ConfigDict

CellChangeAction = Literal["update", "clear", "create"]


class CellChangeOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    sheet_id: int
    row: int
    col: int
    cell_ref: str   # Computed in the service (e.g. "B3").
    prev_value: Optional[str]
    new_value: Optional[str]
    prev_formula: Optional[str]
    new_formula: Optional[str]
    action: CellChangeAction
    user_id: int
    created_at: datetime


class CellChangeList(BaseModel):
    items: list[CellChangeOut]
    total: int
    page: int

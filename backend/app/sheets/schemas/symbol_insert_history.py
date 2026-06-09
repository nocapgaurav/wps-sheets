"""Pydantic schemas for the SymbolInsertHistory entity.

Wire shape contract
-------------------
- SymbolInsertHistoryCreate : POST /api/sheets/symbol-history — request body
  (user_id is injected server-side from current_user_id, not supplied by client)
- SymbolInsertHistory       : full read schema returned by write endpoints and list items
- SymbolInsertHistoryList   : { items, total, page } for GET list

Storage vs wire divergence
--------------------------
- used_at   : stored as DateTime; Pydantic serialises to ISO-8601 automatically
              via model_config from_attributes=True.
- user_id   : stored as plain Integer FK (cross-silo, no relationship object);
              injected from settings.current_user_id on every write; read back
              in the full resource shape.
"""

from __future__ import annotations

from datetime import datetime

from pydantic import BaseModel, ConfigDict, Field


class SymbolInsertHistoryCreate(BaseModel):
    """Request body for POST /api/sheets/symbol-history.

    The client supplies only codepoint + font_family.
    user_id is injected server-side.
    """

    codepoint: str = Field(..., max_length=32, description="Unicode codepoint, e.g. 'U+00A9'")
    font_family: str = Field(default="", max_length=128)


class SymbolInsertHistory(BaseModel):
    """Full SymbolInsertHistory resource — returned by write endpoints and list items."""

    model_config = ConfigDict(from_attributes=True)

    id: int
    user_id: int
    codepoint: str
    font_family: str
    used_at: datetime
    use_count: int


class SymbolInsertHistoryList(BaseModel):
    """Response envelope for GET /api/sheets/symbol-history."""

    items: list[SymbolInsertHistory]
    total: int
    page: int

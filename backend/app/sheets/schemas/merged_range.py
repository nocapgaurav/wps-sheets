"""Pydantic schemas for the MergedRange entity.

Wire shape contract
-------------------
- MergedRangeCreate  : body accepted at POST /cells/merge (after server resolves A1 range)
- MergedRangeOut     : full resource returned by merge endpoint + embedded in CellRangeOut

Storage vs wire divergence
--------------------------
Storage and wire shapes are identical for this entity.
"""

from __future__ import annotations

from pydantic import BaseModel, ConfigDict, Field


class MergedRangeCreate(BaseModel):
    """Internal creation payload (built by the service from an A1 range string)."""

    sheet_id: int
    top_row: int = Field(..., ge=1)
    left_col: int = Field(..., ge=1)
    bottom_row: int = Field(..., ge=1)
    right_col: int = Field(..., ge=1)


class MergedRangeOut(BaseModel):
    """Full MergedRange resource as returned on the wire."""

    model_config = ConfigDict(from_attributes=True)

    id: int
    sheet_id: int
    top_row: int
    left_col: int
    bottom_row: int
    right_col: int

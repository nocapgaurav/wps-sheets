"""Pydantic schemas for the persisted AutoFilter state.

Wire shape:

  GET /sheets/{sheet_id}/filter-state
    → FilterStateOut { range, columns[], include_blank_rows }

  PUT /sheets/{sheet_id}/filter-state/range
    body: FilterRangeIn

  PUT /sheets/{sheet_id}/filter-state/columns/{col_idx}
    body: ColumnFilterIn
"""

from __future__ import annotations

from datetime import datetime
from typing import Literal, Optional

from pydantic import BaseModel, ConfigDict, Field, model_validator

# Operator keys mirror the FE's `ConditionOp` (filterPredicates.ts) verbatim.
ConditionOp = Literal[
    "eq", "neq", "gt", "gte", "lt", "lte",
    "between", "contains", "not_contains", "begins", "ends",
]


class ColumnCondition(BaseModel):
    """A "By Condition" filter for one column — up to two operator clauses
    combined with And/Or. ``op2 is None`` means only the first clause is active.
    ``v?b`` is the second value, used only by the ``between`` operator."""

    op1: ConditionOp
    v1a: str = ""
    v1b: str = ""
    joiner: Literal["and", "or"] = "and"
    op2: Optional[ConditionOp] = None
    v2a: str = ""
    v2b: str = ""


class FilterRangeBase(BaseModel):
    start_row: int = Field(..., ge=1)
    end_row: int = Field(..., ge=1)
    start_col: int = Field(..., ge=1)
    end_col: int = Field(..., ge=1)


class FilterRangeIn(FilterRangeBase):
    """Body for PUT /filter-state/range."""

    include_blank_rows: bool = False


class FilterRangeOut(FilterRangeBase):
    model_config = ConfigDict(from_attributes=True)

    id: int
    sheet_id: int
    include_blank_rows: bool
    created_at: datetime
    updated_at: datetime


class ColumnFilterIn(BaseModel):
    """Body for PUT /filter-state/columns/{col_idx}.

    Carries EITHER a "By Item" allowed-values list OR a "By Condition" filter
    — never both. The validator below rejects ambiguous payloads instead of
    silently dropping ``allowed_values`` (which would let a malformed client
    request appear successful while changing the stored semantics)."""

    allowed_values: list[str] = Field(default_factory=list)
    condition: Optional[ColumnCondition] = None

    @model_validator(mode="after")
    def _exclusive_modes(self) -> "ColumnFilterIn":
        if self.condition is not None and len(self.allowed_values) > 0:
            raise ValueError(
                "ColumnFilterIn: `allowed_values` and `condition` are mutually "
                "exclusive — send exactly one of them per request."
            )
        return self


class ColumnFilterOut(BaseModel):
    model_config = ConfigDict(from_attributes=False)

    id: int
    sheet_id: int
    col_idx: int
    allowed_values: list[str]
    condition: Optional[ColumnCondition] = None
    created_at: datetime
    updated_at: datetime


class FilterStateOut(BaseModel):
    """Combined view returned by GET /filter-state — the whole sheet's filter."""

    range: FilterRangeOut | None
    columns: list[ColumnFilterOut]

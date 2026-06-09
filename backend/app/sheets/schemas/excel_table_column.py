"""Pydantic schemas for the ExcelTableColumn entity.

Wire shape contract
-------------------
- ExcelTableColumnCreate : fields accepted at POST /api/tables/{id}/columns
- ExcelTableColumnUpdate : fields accepted at PATCH /api/table-columns/{id}
- ExcelTableColumnOut    : full resource returned by every write + GET endpoints
- ExcelTableColumnList   : paginated list shape  { items, total, page }

Storage vs wire divergence
--------------------------
totals_function is stored as a plain str in the DB and validated here as a
Literal to keep the DB column forward-compatible.

data_dxf_id / header_dxf_id store FK integers (storage shape).
The wire shape returns these same integers; resolved CellFormat objects are NOT
inlined to avoid a join on every list call.
"""

from __future__ import annotations

from typing import Literal, Optional

from pydantic import BaseModel, ConfigDict, Field

TotalsFunction = Literal[
    "none", "sum", "average", "count", "max", "min", "stdev", "var", "custom"
]


class ExcelTableColumnCreate(BaseModel):
    """Payload accepted when creating a column definition inside an Excel table."""

    col_index: int = Field(..., ge=0)
    name: str = Field(..., min_length=1, max_length=255)
    totals_label: Optional[str] = Field(default=None, max_length=255)
    totals_function: TotalsFunction = "none"
    totals_custom_formula: Optional[str] = None
    data_dxf_id: Optional[int] = None
    header_dxf_id: Optional[int] = None


class ExcelTableColumnUpdate(BaseModel):
    """Partial-update payload for a table column; all fields optional."""

    name: Optional[str] = Field(default=None, min_length=1, max_length=255)
    totals_label: Optional[str] = Field(default=None, max_length=255)
    totals_function: Optional[TotalsFunction] = None
    totals_custom_formula: Optional[str] = None
    data_dxf_id: Optional[int] = None
    header_dxf_id: Optional[int] = None


class ExcelTableColumnOut(BaseModel):
    """Full ExcelTableColumn resource returned on every write and GET."""

    model_config = ConfigDict(from_attributes=True)

    id: int
    table_id: int
    col_index: int
    name: str
    totals_label: Optional[str]
    totals_function: str
    totals_custom_formula: Optional[str]
    data_dxf_id: Optional[int]
    header_dxf_id: Optional[int]


class ExcelTableColumnList(BaseModel):
    """Paginated list of Excel table columns."""

    items: list[ExcelTableColumnOut]
    total: int
    page: int

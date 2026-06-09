"""Pydantic schemas for the PivotTable entity.

Wire shape contract
-------------------
- PivotTableBase   : shared fields for create + out
- PivotTableCreate : POST /sheets/{sheet_id}/pivot_tables request body
- PivotTableUpdate : PATCH /pivot_tables/{id} request body (all fields optional)
- PivotTableOut    : full resource — returned by all write endpoints and list items
- PivotTableListOut: paginated list { items, total, page }

Storage vs wire divergence
--------------------------
- rows_json / cols_json / values_json / filters_json : stored as TEXT in the DB;
  the wire schema keeps them as `str`. They are NOT free strings, though — a
  field validator parses each one and validates it against the typed sub-shape
  (PivotRowConfig / PivotColConfig / PivotValueConfig / PivotFilterConfig) so
  malformed JSON, non-array payloads, and bad sub-shapes are rejected with 422
  before they can reach the DB / renderer.
- layout : stored as TEXT; wire exposes as Literal["compact" | "outline" | "tabular"].
"""

from __future__ import annotations

import json
import re
from typing import Any, Literal, Optional

from pydantic import BaseModel, ConfigDict, Field, TypeAdapter, field_validator

PivotLayout = Literal["compact", "outline", "tabular"]

# Excel-parity sheet bounds — used to cap anchor coordinates so the schema can
# reject absurd anchors (e.g. 999999999) before they are persisted.
MAX_SHEET_ROW = 1_048_576
MAX_SHEET_COL = 16_384

# Canonical aggregation vocabulary. The first group is what the Fields panel
# actually emits (host writes `summarize_by: sumtype.toLowerCase()`); the second
# group are legacy/underscored aliases kept so older persisted configs validate.
PivotSummarizeBy = Literal[
    # live UI vocabulary
    "sum", "count", "counta", "countunique", "average", "max", "min",
    "median", "product", "stdev", "stdevp", "var", "varp",
    # legacy aliases
    "count_numbers", "std_dev", "std_devp",
]

# Canonical sort values the FE emits, plus "asc"/"desc" legacy aliases that
# appear in older persisted rows / seed data (so a PATCH of such a row validates).
PivotSortMode = Literal["ascending", "descending", "none", "asc", "desc"]

PivotShowAs = Literal[
    "normal", "difference_from", "percent_of", "percent_difference_from",
    "running_total", "percent_of_row", "percent_of_col",
    "percent_of_total", "index",
]


# ---------------------------------------------------------------------------
# Sub-shapes documenting the structure of the JSON array columns
# ---------------------------------------------------------------------------

class PivotRowConfig(BaseModel):
    """One entry in rows_json — a row dimension of the pivot."""

    field: str = Field(..., min_length=1)
    sort: PivotSortMode = "none"
    show_subtotals: bool = True


class PivotColConfig(BaseModel):
    """One entry in cols_json — a column dimension of the pivot."""

    field: str = Field(..., min_length=1)
    sort: PivotSortMode = "none"
    show_subtotals: bool = True


class PivotValueConfig(BaseModel):
    """One entry in values_json — a value/measure of the pivot."""

    field: str = Field(..., min_length=1)
    summarize_by: PivotSummarizeBy = "sum"
    show_as: PivotShowAs = "normal"


class PivotFilterConfig(BaseModel):
    """One entry in filters_json — a report filter applied to the pivot."""

    field: str = Field(..., min_length=1)
    include_values: list[str] = Field(default_factory=list)


# ---------------------------------------------------------------------------
# JSON-string + source-range validation helpers
# ---------------------------------------------------------------------------

_ROWS_ADAPTER = TypeAdapter(list[PivotRowConfig])
_COLS_ADAPTER = TypeAdapter(list[PivotColConfig])
_VALUES_ADAPTER = TypeAdapter(list[PivotValueConfig])
_FILTERS_ADAPTER = TypeAdapter(list[PivotFilterConfig])

# Accepts: optional `Sheet!` / `'My Sheet'!` prefix, then a cell (A1), whole
# column (A / AB), or whole row (1, 12) endpoint, optionally a range `:` pair.
# Optional `$` absolute markers are tolerated to match `parseA1Range` on the FE.
# Rows must start 1-9 → "A0", "A1:S0", "0:10" are rejected; "hello" is rejected.
_A1_ENDPOINT = (
    r"(?:\$?[A-Za-z]{1,3}\$?[1-9][0-9]*|\$?[A-Za-z]{1,3}|\$?[1-9][0-9]*)"
)
_A1_RANGE_RE = re.compile(
    rf"^(?:[^!]+!|'[^']+'!)?{_A1_ENDPOINT}(?::{_A1_ENDPOINT})?$"
)


def _validate_json_array(raw: str, adapter: TypeAdapter[Any], label: str) -> str:
    """Parse `raw` as JSON, assert it is an array, validate each entry's shape."""
    try:
        parsed = json.loads(raw)
    except (TypeError, ValueError) as exc:
        raise ValueError(f"{label} must be valid JSON") from exc
    if not isinstance(parsed, list):
        raise ValueError(f"{label} must be a JSON array")
    adapter.validate_python(parsed)  # raises ValidationError on bad sub-shape
    return raw


def _validate_source_range(v: str) -> str:
    if not _A1_RANGE_RE.match(v.strip()):
        raise ValueError(
            "source_range must be a valid A1 reference, e.g. 'A1:S37' or 'Sheet1!A1:B2'"
        )
    return v


# ---------------------------------------------------------------------------
# Main schemas
# ---------------------------------------------------------------------------

class PivotTableBase(BaseModel):
    """Fields shared between PivotTableCreate and PivotTableOut."""

    anchor_row: int = Field(..., ge=1, le=MAX_SHEET_ROW)
    anchor_col: int = Field(..., ge=1, le=MAX_SHEET_COL)
    source_range: str = Field(..., min_length=1, max_length=255)
    # Sheet holding the source data; None ⇒ same sheet as the pivot.
    source_sheet_id: Optional[int] = None
    rows_json: str = Field(default="[]")
    cols_json: str = Field(default="[]")
    values_json: str = Field(default="[]")
    filters_json: str = Field(default="[]")
    layout: PivotLayout = "compact"
    show_grand_total_rows: bool = True
    show_grand_total_cols: bool = True
    # Display-tab persisted settings
    theme_color_index: int = Field(default=0, ge=0, le=15)
    show_subtotals: bool = True
    show_row_headers: bool = True
    show_column_headers: bool = True
    item_label_repeat: bool = False
    show_expand_collapse: bool = True
    insert_blank_row: bool = False
    empty_cell_enabled: bool = True
    empty_cell_text: str = Field(default="", max_length=64)
    error_value_enabled: bool = False
    error_value_text: str = Field(default="", max_length=64)
    autofit_column_width: bool = False
    preserve_cell_formatting: bool = True


class PivotTableCreate(PivotTableBase):
    """Request body for POST /api/sheets/{sheet_id}/pivot_tables.

    Validators live here (not on PivotTableBase) so that PivotTableOut — which
    also extends PivotTableBase but is built from already-persisted, trusted ORM
    rows — does NOT re-run input validation on every read.
    """

    @field_validator("source_range")
    @classmethod
    def _v_source_range(cls, v: str) -> str:
        return _validate_source_range(v)

    @field_validator("rows_json")
    @classmethod
    def _v_rows_json(cls, v: str) -> str:
        return _validate_json_array(v, _ROWS_ADAPTER, "rows_json")

    @field_validator("cols_json")
    @classmethod
    def _v_cols_json(cls, v: str) -> str:
        return _validate_json_array(v, _COLS_ADAPTER, "cols_json")

    @field_validator("values_json")
    @classmethod
    def _v_values_json(cls, v: str) -> str:
        return _validate_json_array(v, _VALUES_ADAPTER, "values_json")

    @field_validator("filters_json")
    @classmethod
    def _v_filters_json(cls, v: str) -> str:
        return _validate_json_array(v, _FILTERS_ADAPTER, "filters_json")


class PivotTableUpdate(BaseModel):
    """Request body for PATCH /api/sheets/pivot_tables/{id}.

    Every field is optional so callers send only the changed subset. Validators
    below run ONLY for explicitly-supplied fields (pydantic does not validate
    omitted defaults), so an explicit `null` for a non-nullable column is
    rejected while an omitted field is simply left unchanged.
    """

    anchor_row: Optional[int] = Field(default=None, ge=1, le=MAX_SHEET_ROW)
    anchor_col: Optional[int] = Field(default=None, ge=1, le=MAX_SHEET_COL)
    source_range: Optional[str] = Field(default=None, min_length=1, max_length=255)
    source_sheet_id: Optional[int] = None
    rows_json: Optional[str] = None
    cols_json: Optional[str] = None
    values_json: Optional[str] = None
    filters_json: Optional[str] = None
    layout: Optional[PivotLayout] = None
    show_grand_total_rows: Optional[bool] = None
    show_grand_total_cols: Optional[bool] = None
    # Display-tab settings — all optional for partial updates
    theme_color_index: Optional[int] = Field(default=None, ge=0, le=15)
    show_subtotals: Optional[bool] = None
    show_row_headers: Optional[bool] = None
    show_column_headers: Optional[bool] = None
    item_label_repeat: Optional[bool] = None
    show_expand_collapse: Optional[bool] = None
    insert_blank_row: Optional[bool] = None
    empty_cell_enabled: Optional[bool] = None
    empty_cell_text: Optional[str] = Field(default=None, max_length=64)
    error_value_enabled: Optional[bool] = None
    error_value_text: Optional[str] = Field(default=None, max_length=64)
    autofit_column_width: Optional[bool] = None
    preserve_cell_formatting: Optional[bool] = None

    @field_validator("source_range")
    @classmethod
    def _v_source_range(cls, v: Optional[str]) -> str:
        if v is None:
            raise ValueError("source_range cannot be null")
        return _validate_source_range(v)

    @field_validator("layout")
    @classmethod
    def _v_layout(cls, v: Optional[str]) -> str:
        if v is None:
            raise ValueError("layout cannot be null")
        return v

    @field_validator("rows_json")
    @classmethod
    def _v_rows_json(cls, v: Optional[str]) -> str:
        if v is None:
            raise ValueError("rows_json cannot be null")
        return _validate_json_array(v, _ROWS_ADAPTER, "rows_json")

    @field_validator("cols_json")
    @classmethod
    def _v_cols_json(cls, v: Optional[str]) -> str:
        if v is None:
            raise ValueError("cols_json cannot be null")
        return _validate_json_array(v, _COLS_ADAPTER, "cols_json")

    @field_validator("values_json")
    @classmethod
    def _v_values_json(cls, v: Optional[str]) -> str:
        if v is None:
            raise ValueError("values_json cannot be null")
        return _validate_json_array(v, _VALUES_ADAPTER, "values_json")

    @field_validator("filters_json")
    @classmethod
    def _v_filters_json(cls, v: Optional[str]) -> str:
        if v is None:
            raise ValueError("filters_json cannot be null")
        return _validate_json_array(v, _FILTERS_ADAPTER, "filters_json")


class PivotTableOut(PivotTableBase):
    """Full PivotTable resource — returned by write endpoints and list items.

    NOTE: the JSON-string / source-range validators on PivotTableBase are NOT
    re-run here because rows read from the DB are already-validated data; the
    `model_config` below builds straight from ORM attributes.
    """

    model_config = ConfigDict(from_attributes=True)

    id: int
    sheet_id: int


class PivotTableListOut(BaseModel):
    """Response for GET /api/sheets/{sheet_id}/pivot_tables."""

    items: list[PivotTableOut]
    total: int
    page: int

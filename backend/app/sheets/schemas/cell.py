"""Pydantic schemas for the Cell entity.

Wire shape contract
-------------------
- CellUpdate      : one entry in the PATCH /cells `updates` list
- CellOut         : full cell resource — wire shape differs from storage
- CellBatchOut    : response body for PATCH /cells  { cells: list[CellOut] }
- CellRangeOut    : response body for GET  /cells   { cells: list[CellOut], merges: ... }

Storage vs wire divergence (critical)
--------------------------------------
DB storage     → `value` is TEXT (always a string or NULL)
Wire (CellOut) → `value` is `str | int | float | bool | None`

The router/service casts the stored string to the correct Python type based on
`data_type` before constructing CellOut.  The schema accepts the already-cast
value via `CellValueType` so Pydantic validates it on the way out.

Similarly, `computed_value` is stored as TEXT but exposed on the wire as
`str | int | float | bool | None`.

The `format` field is an optional embedded CellFormatOut object on the wire,
but stored only as `format_id` (FK) in the DB.  The service must join / eager-
load the relationship before constructing CellOut with `format` populated.
"""

from __future__ import annotations

from typing import Literal, Optional, Union

from pydantic import BaseModel, ConfigDict, Field

from app.sheets.schemas.cell_format import CellFormatCreate, CellFormatOut
from app.sheets.schemas.merged_range import MergedRangeOut

# Union type for the typed-value fields on the wire
CellValueType = Union[str, int, float, bool, None]

DataTypeKey = Literal["text", "number", "date", "boolean", "error", "blank"]


class CellUpdate(BaseModel):
    """One cell mutation inside a PATCH /cells request body."""

    row: int = Field(..., ge=1)
    col: int = Field(..., ge=1)
    value: Optional[str] = None          # always sent as string; server types it
    formula: Optional[str] = None
    format_id: Optional[int] = None
    # Explicitly strip the cell's formatting (a null format_id means "leave as
    # is", so a cut-move uses this to clear the vacated source's fill/borders).
    clear_format: bool = False
    # Rich-text runs as a JSON-array string (or null to clear). Only honored
    # when explicitly present in the request (tracked via model_fields_set).
    rich_runs: Optional[str] = None


class CellBatchUpdate(BaseModel):
    """Body of PATCH /api/sheets/sheets/{sheet_id}/cells."""

    updates: list[CellUpdate]


class CellOut(BaseModel):
    """Full cell resource on the wire.

    `value` and `computed_value` are typed by `data_type`:
      - "number"  → int | float
      - "boolean" → bool
      - "blank"   → None
      - otherwise → str

    The service layer performs the cast; the schema accepts the union.
    """

    model_config = ConfigDict(from_attributes=False)  # populated from dicts by service

    id: int
    sheet_id: int
    row: int
    col: int
    value: CellValueType
    formula: Optional[str]
    data_type: str
    computed_value: CellValueType
    format_id: Optional[int]
    format: Optional[CellFormatOut] = None
    # Raw JSON array of style runs, or None for plain single-style cells.
    rich_runs: Optional[str] = None


class CellBatchOut(BaseModel):
    """Response for PATCH /cells."""

    cells: list[CellOut]


class CellRangeOut(BaseModel):
    """Response for GET /cells?range=..."""

    cells: list[CellOut]
    merges: list[MergedRangeOut]


class CellClearRequest(BaseModel):
    """Body for POST /cells/clear."""

    range: str
    scope: Literal["values", "formats", "all"]


class CellFormatRequest(BaseModel):
    """Body for POST /cells/format."""

    range: str
    format: CellFormatCreate


class CellBorderRequest(BaseModel):
    """Body for POST /cells/border — applies position-aware borders to a range
    in one transaction (avoids racing per-cell format calls)."""

    range: str
    kind: Literal[
        "none", "all", "outside", "thick", "top", "bottom", "left", "right", "recolor",
    ]
    style: Literal[
        "hair", "thin", "medium", "thick", "dashed", "dotted", "double",
        "dashdot", "dashdotdot", "mdashed", "mdashdot", "mdashdotdot", "slantdashdot",
    ]
    color: str


class CellMergeRequest(BaseModel):
    """Body for POST /cells/merge.

    Current WPS kinds: merge_center, merge_same, merge_content, merge_by_row.
    The legacy kinds (merge_all/merge_horizontal/merge_vertical) are still
    accepted and mapped onto the current set in merge_service.
    """

    range: str
    kind: Literal[
        "merge_center",
        "merge_same",
        "merge_content",
        "merge_by_row",
        "merge_all",
        "merge_horizontal",
        "merge_vertical",
    ]


class CellUnmergeRequest(BaseModel):
    """Body for POST /cells/unmerge."""

    range: str


class CellSplitFillRequest(BaseModel):
    """Body for POST /cells/split-fill — unmerge then backfill each cell."""

    range: str


class CellShiftRequest(BaseModel):
    """Body for POST /cells/shift — insert/delete over the selected rectangle."""

    r1: int
    c1: int
    r2: int
    c2: int
    operation: Literal["insert-down", "insert-right", "delete-left", "delete-up"]


# ── Find & Replace (Find/Replace/Go To dialog) ──────────────────────────────


class CellFindRequest(BaseModel):
    """Body for POST /{sheet_id}/find."""

    query: str
    match_case: bool = False
    whole_cell: bool = False
    in_formulas: bool = False
    # "sheet" → only the addressed sheet; "workbook" → every sheet in the book.
    within: Literal["sheet", "workbook"] = "sheet"


class CellMatch(BaseModel):
    """One Find match — `cell` is the A1 reference (e.g. "B5"). `sheet_id` /
    `sheet_name` identify which sheet it's on (needed for workbook-scope)."""

    cell: str
    value: str
    row: int
    col: int
    sheet_id: int
    sheet_name: str


class CellFindResponse(BaseModel):
    matches: list[CellMatch]


class CellReplaceRequest(CellFindRequest):
    """Body for POST /{sheet_id}/replace — Find params plus replacement text."""

    replacement: str = ""
    replace_all: bool = False


class CellReplaceResponse(BaseModel):
    replaced: int

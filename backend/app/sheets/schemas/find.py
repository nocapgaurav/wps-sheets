"""Find (search) wire shapes for the Find/Replace dialog.

Mirrors the WPS reference "More" options:
  Search  → traversal order of returned matches (by rows / by columns)
  Look in → what text to search (all / formulas / values)
  + find_entire_cell · match_case · match_char_width
Replace is performed client-side (so the canvas refreshes + the edit is
undoable); only find is server-authoritative (it scans every cell, including
those outside the loaded viewport range).
"""

from __future__ import annotations

from typing import Literal

from pydantic import BaseModel


class FindRequest(BaseModel):
    query: str
    match_case: bool = False
    find_entire_cell: bool = False
    look_in: Literal["all", "formulas", "values"] = "all"
    search_order: Literal["by_rows", "by_cols"] = "by_rows"
    match_char_width: bool = False
    scope: Literal["sheet", "workbook"] = "sheet"


class FindMatch(BaseModel):
    cell: str  # A1 notation, e.g. "B3"
    value: str  # the cell's display value
    row: int
    col: int
    sheet_name: str  # owning sheet (relevant for workbook-scope results)
    formula: str  # the cell's formula (empty when it has none)


class FindResponse(BaseModel):
    matches: list[FindMatch]

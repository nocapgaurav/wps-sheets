"""Find / Replace over a sheet's cells.

HTTP-agnostic: raises domain exceptions; never imports FastAPI. Writes go
through ``cell_service.patch_cells`` so data_type / computed_value / audit
triggers stay consistent with every other cell mutation path.
"""

from __future__ import annotations

import re

from sqlalchemy.orm import Session

from app.sheets.models.cell import Cell as CellModel
from app.sheets.models.sheet import Sheet as SheetModel
from app.sheets.schemas.cell import (
    CellBatchUpdate,
    CellFindRequest,
    CellFindResponse,
    CellMatch,
    CellReplaceRequest,
    CellReplaceResponse,
    CellUpdate,
)
from app.sheets.services import cell_service


def _target_sheets(db: Session, sheet_id: int, within: str) -> list[SheetModel]:
    """Sheets to search: just the addressed one, or every sheet in its
    workbook (tab order) when within == "workbook"."""
    sheet = cell_service._assert_sheet(db, sheet_id)
    if within != "workbook":
        return [sheet]
    return (
        db.query(SheetModel)
        .filter(SheetModel.workbook_id == sheet.workbook_id)
        .order_by(SheetModel.index, SheetModel.id)
        .all()
    )


def _col_int_to_letters(col: int) -> str:
    """1-based column index → letters. 1→A, 27→AA."""
    letters = ""
    n = col
    while n > 0:
        n, rem = divmod(n - 1, 26)
        letters = chr(ord("A") + rem) + letters
    return letters


def _search_text(cell: CellModel, in_formulas: bool) -> str:
    """The text a Find scans for a cell: the formula when searching formulas
    (falling back to the displayed value), else the displayed value."""
    if in_formulas and cell.formula:
        return cell.formula
    if cell.computed_value is not None and cell.computed_value != "":
        return cell.computed_value
    return cell.value or ""


def _is_match(haystack: str, query: str, match_case: bool, whole_cell: bool) -> bool:
    if query == "":
        return False
    h = haystack if match_case else haystack.lower()
    q = query if match_case else query.lower()
    return h == q if whole_cell else q in h


def _replace_in_text(
    text_in: str, query: str, repl: str, match_case: bool, whole_cell: bool
) -> str:
    if whole_cell:
        return repl
    if match_case:
        return text_in.replace(query, repl)
    # Case-insensitive substring replace, preserving surrounding text.
    return re.sub(re.escape(query), lambda _m: repl, text_in, flags=re.IGNORECASE)


def find_cells(db: Session, sheet_id: int, req: CellFindRequest) -> CellFindResponse:
    """Return every matching cell in row-major order (top-to-bottom, left-to-
    right). With within == "workbook", every sheet in the book is searched in
    tab order — matches WPS Find order."""
    sheets = _target_sheets(db, sheet_id, req.within)
    if not req.query:
        return CellFindResponse(matches=[])
    matches: list[CellMatch] = []
    for sheet in sheets:
        cells = (
            db.query(CellModel)
            .filter(CellModel.sheet_id == sheet.id)
            .order_by(CellModel.row, CellModel.col)
            .all()
        )
        for c in cells:
            haystack = _search_text(c, req.in_formulas)
            if _is_match(haystack, req.query, req.match_case, req.whole_cell):
                matches.append(
                    CellMatch(
                        cell=f"{_col_int_to_letters(c.col)}{c.row}",
                        value=haystack,
                        row=c.row,
                        col=c.col,
                        sheet_id=sheet.id,
                        sheet_name=sheet.name,
                    )
                )
    return CellFindResponse(matches=matches)


def replace_cells(
    db: Session, sheet_id: int, req: CellReplaceRequest
) -> CellReplaceResponse:
    """Replace `query` with `replacement` across matching cells. When
    `replace_all` is false only the first match (row-major, tab order) is
    changed. With within == "workbook", every sheet in the book is scanned."""
    sheets = _target_sheets(db, sheet_id, req.within)
    if not req.query:
        return CellReplaceResponse(replaced=0)

    replaced = 0
    for sheet in sheets:
        cells = (
            db.query(CellModel)
            .filter(CellModel.sheet_id == sheet.id)
            .order_by(CellModel.row, CellModel.col)
            .all()
        )
        updates: list[CellUpdate] = []
        done = False
        for c in cells:
            haystack = _search_text(c, req.in_formulas)
            if not _is_match(haystack, req.query, req.match_case, req.whole_cell):
                continue
            if req.in_formulas and c.formula:
                new_formula = _replace_in_text(
                    c.formula, req.query, req.replacement, req.match_case, req.whole_cell
                )
                updates.append(CellUpdate(row=c.row, col=c.col, formula=new_formula))
            else:
                base = c.value if (c.value is not None and c.value != "") else haystack
                new_value = _replace_in_text(
                    base, req.query, req.replacement, req.match_case, req.whole_cell
                )
                updates.append(
                    CellUpdate(row=c.row, col=c.col, value=new_value, formula=None)
                )
            if not req.replace_all:
                done = True
                break
        if updates:
            cell_service.patch_cells(db, sheet.id, CellBatchUpdate(updates=updates))
            replaced += len(updates)
        if done:
            break

    return CellReplaceResponse(replaced=replaced)

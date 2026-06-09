"""HTTP-agnostic find (search) over a sheet's cells.

Scans EVERY cell of the sheet (not just a loaded range), so the Find/Replace
dialog reports off-viewport matches too. Honours the WPS "More" options:
  • look_in   — "values" (display result), "formulas" (formula-bar text), "all"
  • find_entire_cell — whole-cell equality vs substring containment
  • match_case        — case sensitivity
  • match_char_width  — when False (default) full/half-width chars are folded
  • search_order      — order matches row-major ("by_rows") or col-major
Routers translate NotFoundError into HTTP 404; this layer is pure domain.
"""

from __future__ import annotations

from app.common.exceptions import NotFoundError
from app.sheets.models.cell import Cell
from app.sheets.models.sheet import Sheet
from app.sheets.schemas.find import FindMatch, FindRequest, FindResponse
from sqlalchemy.orm import Session


def _col_to_letter(col_1based: int) -> str:
    """1 → 'A', 26 → 'Z', 27 → 'AA', ..."""
    out = ""
    n = col_1based
    while n > 0:
        rem = (n - 1) % 26
        out = chr(ord("A") + rem) + out
        n = (n - 1) // 26
    return out


def _fold_width(s: str) -> str:
    """Map full-width ASCII (U+FF01–FF5E) + full-width space to half-width, so
    "Ｈｅｌｌｏ" matches "Hello" when "Match character width" is OFF."""
    out = []
    for ch in s:
        code = ord(ch)
        if 0xFF01 <= code <= 0xFF5E:
            out.append(chr(code - 0xFEE0))
        elif code == 0x3000:  # ideographic space
            out.append(" ")
        else:
            out.append(ch)
    return "".join(out)


def _display_value(cell: Cell) -> str:
    """What the grid shows — the computed result, falling back to raw value."""
    raw = cell.computed_value if cell.computed_value is not None else cell.value
    return raw if raw is not None else ""


def _formula_text(cell: Cell) -> str:
    """The formula-bar content — the formula if present, else the raw value."""
    if cell.formula:
        return cell.formula
    return cell.value if cell.value is not None else ""


def find_in_sheet(db: Session, sheet_id: int, req: FindRequest) -> FindResponse:
    sheet = db.query(Sheet).filter(Sheet.id == sheet_id).first()
    if sheet is None:
        raise NotFoundError("Sheet", sheet_id)

    query = req.query
    if query == "":
        return FindResponse(matches=[])

    def norm(s: str) -> str:
        if not req.match_char_width:
            s = _fold_width(s)
        if not req.match_case:
            s = s.lower()
        return s

    needle = norm(query)

    def hit(haystack: str) -> bool:
        h = norm(haystack)
        return h == needle if req.find_entire_cell else needle in h

    # Workbook scope searches every sheet of the owning workbook; sheet scope
    # (the default) just this one. Either way matches carry their own row/col.
    if req.scope == "workbook":
        scope_sheets = (
            db.query(Sheet.id, Sheet.name)
            .filter(Sheet.workbook_id == sheet.workbook_id)
            .all()
        )
    else:
        scope_sheets = [(sheet.id, sheet.name)]
    sheet_ids = [sid for sid, _ in scope_sheets]
    name_by_id = {sid: name for sid, name in scope_sheets}

    cells = db.query(Cell).filter(Cell.sheet_id.in_(sheet_ids)).all()

    matches: list[FindMatch] = []
    for cell in cells:
        display = _display_value(cell)
        formula = _formula_text(cell)
        if req.look_in == "values":
            ok = hit(display)
        elif req.look_in == "formulas":
            ok = hit(formula)
        else:  # all
            ok = hit(display) or hit(formula)
        if ok:
            matches.append(
                FindMatch(
                    cell=f"{_col_to_letter(cell.col)}{cell.row}",
                    value=display,
                    row=cell.row,
                    col=cell.col,
                    sheet_name=name_by_id.get(cell.sheet_id, ""),
                    # Formula column shows the actual formula only (no value
                    # fallback) — empty for plain-value cells, per the reference.
                    formula=cell.formula or "",
                )
            )

    if req.search_order == "by_cols":
        matches.sort(key=lambda m: (m.col, m.row))
    else:
        matches.sort(key=lambda m: (m.row, m.col))

    return FindResponse(matches=matches)

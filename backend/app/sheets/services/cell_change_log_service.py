"""CellChangeLog service.

Two responsibilities:
  1. **log_change(...)** — called by cell_service after a mutation; appends one
     row per (row, col) that actually changed.
  2. **list_changes(...)** — server-side filter (sheet / cell / since-timestamp)
     used by the View ribbon's Recent Changes submenu.
"""

from __future__ import annotations

from datetime import datetime
from typing import Optional

from sqlalchemy import and_, desc
from sqlalchemy.orm import Session

from app.common.config import settings
from app.common.exceptions import NotFoundError
from app.sheets.models.cell_change_log import CellChangeLog
from app.sheets.models.sheet import Sheet
from app.sheets.schemas.cell_change_log import (
    CellChangeAction,
    CellChangeList,
    CellChangeOut,
)

# The signed-in user for this clone. Mirrors the launcher's wps_service identity
# (Kushal Talati) and the sheets seed's OWNER_USER_ID — duplicated here because
# the sheets silo must not import from launcher.
CURRENT_USER_ID = 747887098


def _current_user_id() -> int:
    """Resolve the acting user. Honours `settings.current_user_id` if the shared
    config ever defines it; otherwise falls back to this silo's known signed-in
    user (NOT 1 — that placeholder mis-attributed every write)."""
    return getattr(settings, "current_user_id", CURRENT_USER_ID)


def _col_to_letter(col_1based: int) -> str:
    if col_1based < 1:
        return ""
    out = ""
    n = col_1based
    while n > 0:
        rem = (n - 1) % 26
        out = chr(ord("A") + rem) + out
        n = (n - 1) // 26
    return out


def _cell_ref(row: int, col: int) -> str:
    return f"{_col_to_letter(col)}{row}"


def _to_out(log: CellChangeLog) -> CellChangeOut:
    return CellChangeOut(
        id=log.id,
        sheet_id=log.sheet_id,
        row=log.row,
        col=log.col,
        cell_ref=_cell_ref(log.row, log.col),
        prev_value=log.prev_value,
        new_value=log.new_value,
        prev_formula=log.prev_formula,
        new_formula=log.new_formula,
        action=log.action,  # type: ignore[arg-type]
        user_id=log.user_id,
        created_at=log.created_at,
    )


def log_change(
    db: Session,
    *,
    sheet_id: int,
    row: int,
    col: int,
    prev_value: Optional[str],
    new_value: Optional[str],
    prev_formula: Optional[str],
    new_formula: Optional[str],
    action: CellChangeAction,
    user_id: Optional[int] = None,
) -> None:
    """Append a single change entry. Caller is responsible for db.commit()."""
    entry = CellChangeLog(
        sheet_id=sheet_id,
        row=row,
        col=col,
        prev_value=prev_value,
        new_value=new_value,
        prev_formula=prev_formula,
        new_formula=new_formula,
        action=action,
        user_id=user_id if user_id is not None else _current_user_id(),
    )
    db.add(entry)


def list_changes(
    db: Session,
    sheet_id: int,
    *,
    row: Optional[int] = None,
    col: Optional[int] = None,
    since: Optional[datetime] = None,
    limit: int = 200,
) -> CellChangeList:
    """Most-recent-first list of cell changes for a sheet.

    Filters
    -------
    row+col   : restrict to a single cell (both must be set)
    since     : restrict to changes at or after this UTC timestamp
    limit     : safety cap (default 200, matches a reasonable scroll size)
    """
    sheet = db.get(Sheet, sheet_id)
    if sheet is None:
        raise NotFoundError(f"Sheet {sheet_id} not found")

    conditions = [CellChangeLog.sheet_id == sheet_id]
    if row is not None and col is not None:
        conditions.append(CellChangeLog.row == row)
        conditions.append(CellChangeLog.col == col)
    if since is not None:
        conditions.append(CellChangeLog.created_at >= since)

    rows = (
        db.query(CellChangeLog)
        .filter(and_(*conditions))
        .order_by(desc(CellChangeLog.created_at))
        .limit(limit)
        .all()
    )
    items = [_to_out(r) for r in rows]
    return CellChangeList(items=items, total=len(items), page=1)

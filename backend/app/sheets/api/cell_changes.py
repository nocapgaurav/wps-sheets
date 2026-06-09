"""Thin router exposing the cell change log for the Recent Changes UI.

Path: GET /api/sheets/sheets/{sheet_id}/changes
Query params:
  - row  + col : restrict to a single cell (both required together)
  - since      : ISO timestamp; only changes >= that moment are returned
  - limit      : safety cap (default 200)
"""

from __future__ import annotations

from datetime import datetime
from typing import Optional

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session

from app.common.exceptions import NotFoundError
from app.launcher.api.deps import get_db
from app.sheets.schemas.cell_change_log import CellChangeList
from app.sheets.services import cell_change_log_service

router = APIRouter(prefix="/sheets/sheets", tags=["cell_changes"])


@router.get("/{sheet_id}/changes", response_model=CellChangeList)
def list_changes(
    sheet_id: int,
    row: Optional[int] = Query(None, ge=1),
    col: Optional[int] = Query(None, ge=1),
    since: Optional[datetime] = Query(None),
    limit: int = Query(200, ge=1, le=1000),
    db: Session = Depends(get_db),
) -> CellChangeList:
    if (row is None) != (col is None):
        raise HTTPException(
            status_code=400,
            detail="row and col must both be provided together",
        )
    try:
        return cell_change_log_service.list_changes(
            db, sheet_id, row=row, col=col, since=since, limit=limit
        )
    except NotFoundError as exc:
        raise HTTPException(status_code=404, detail=str(exc))

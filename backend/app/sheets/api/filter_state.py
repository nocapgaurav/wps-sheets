"""HTTP router for the persisted AutoFilter state.

Paths (all prefixed by /api globally):

  GET    /api/sheets/sheets/{sheet_id}/filter-state
  PUT    /api/sheets/sheets/{sheet_id}/filter-state/range
  DELETE /api/sheets/sheets/{sheet_id}/filter-state
  PUT    /api/sheets/sheets/{sheet_id}/filter-state/columns/{col_idx}
  DELETE /api/sheets/sheets/{sheet_id}/filter-state/columns/{col_idx}

Rule B1: zero db.* here — every call delegates to ``filter_state_service``.
Rule B2: schemas only, no model imports.
Rule B3: service raises ``NotFoundError`` / ``ValueError``; we map them to
HTTP status here.
"""

from __future__ import annotations

from fastapi import APIRouter, Depends, HTTPException
from fastapi.responses import Response
from sqlalchemy.orm import Session

from app.common.exceptions import NotFoundError
from app.launcher.api.deps import get_db
from app.sheets.schemas.filter_state import (
    ColumnFilterIn,
    ColumnFilterOut,
    FilterRangeIn,
    FilterRangeOut,
    FilterStateOut,
)
from app.sheets.services import filter_state_service as svc

router = APIRouter(
    prefix="/sheets/sheets/{sheet_id}/filter-state",
    tags=["filter-state"],
)


@router.get("", response_model=FilterStateOut)
def get_filter_state(sheet_id: int, db: Session = Depends(get_db)) -> FilterStateOut:
    try:
        return svc.get_state(db, sheet_id)
    except NotFoundError as exc:
        raise HTTPException(status_code=404, detail=str(exc)) from exc


@router.put("/range", response_model=FilterRangeOut)
def put_range(
    sheet_id: int,
    payload: FilterRangeIn,
    db: Session = Depends(get_db),
) -> FilterRangeOut:
    try:
        return svc.upsert_range(db, sheet_id, payload)
    except NotFoundError as exc:
        raise HTTPException(status_code=404, detail=str(exc)) from exc
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc


@router.delete("", status_code=204, response_class=Response)
def delete_all(sheet_id: int, db: Session = Depends(get_db)) -> Response:
    try:
        svc.clear_all(db, sheet_id)
    except NotFoundError as exc:
        raise HTTPException(status_code=404, detail=str(exc)) from exc
    return Response(status_code=204)


@router.put("/columns/{col_idx}", response_model=ColumnFilterOut)
def put_column(
    sheet_id: int,
    col_idx: int,
    payload: ColumnFilterIn,
    db: Session = Depends(get_db),
) -> ColumnFilterOut:
    try:
        return svc.upsert_column(db, sheet_id, col_idx, payload)
    except NotFoundError as exc:
        raise HTTPException(status_code=404, detail=str(exc)) from exc
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc


@router.delete("/columns/{col_idx}", status_code=204, response_class=Response)
def delete_column(
    sheet_id: int, col_idx: int, db: Session = Depends(get_db)
) -> Response:
    # Mirror the validation contract from put_column — reject col_idx < 1
    # with 400 instead of silently no-op'ing the delete.
    if col_idx < 1:
        raise HTTPException(status_code=400, detail="col_idx must be >= 1")
    try:
        svc.clear_column(db, sheet_id, col_idx)
    except NotFoundError as exc:
        raise HTTPException(status_code=404, detail=str(exc)) from exc
    return Response(status_code=204)

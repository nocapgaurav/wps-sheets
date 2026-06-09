"""Thin router for SymbolInsertHistory endpoints.

Spec paths:
  GET    /api/sheets/symbol-history        → list for current user
  POST   /api/sheets/symbol-history        → upsert (record a symbol use)
  DELETE /api/sheets/symbol-history/{id}   → hard-delete one row
"""

from __future__ import annotations

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.launcher.api.deps import get_db
from app.common.exceptions import NotFoundError
from app.sheets.schemas.symbol_insert_history import (
    SymbolInsertHistory,
    SymbolInsertHistoryCreate,
    SymbolInsertHistoryList,
)
from app.sheets.services import symbol_insert_history_service

symbol_history_router = APIRouter(prefix="/sheets/symbol-history", tags=["symbol-history"])


@symbol_history_router.get("", response_model=SymbolInsertHistoryList)
def list_symbol_history(
    page: int = 1,
    page_size: int | None = None,
    db: Session = Depends(get_db),
) -> SymbolInsertHistoryList:
    return symbol_insert_history_service.list_symbol_history(
        db, page=page, page_size=page_size
    )


@symbol_history_router.post("", response_model=SymbolInsertHistory, status_code=201)
def record_symbol_use(
    payload: SymbolInsertHistoryCreate,
    db: Session = Depends(get_db),
) -> SymbolInsertHistory:
    return symbol_insert_history_service.record_symbol_use(db, payload)


@symbol_history_router.delete("/{record_id}", response_model=dict)
def delete_symbol_history(
    record_id: int,
    db: Session = Depends(get_db),
) -> dict:
    try:
        symbol_insert_history_service.delete_symbol_history(db, record_id)
        return {"deleted": True}
    except NotFoundError as exc:
        raise HTTPException(status_code=404, detail=str(exc))

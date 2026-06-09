"""Thin router for ExcelTable and ExcelTableColumn endpoints.

Rule B1: no db.add/commit/query here — all DB work delegates to excel_table_service.
Rule B2: imports app.schemas only (no app.models).
Rule B3: services raise NotFoundError; we translate to 404 here.
"""

from __future__ import annotations

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.launcher.api.deps import get_db
from app.common.exceptions import NotFoundError
from app.sheets.schemas.excel_table import (
    ExcelTableCreate,
    ExcelTableList,
    ExcelTableOut,
    ExcelTableUpdate,
)
from app.sheets.schemas.excel_table_column import ExcelTableColumnList
from app.sheets.services import excel_table_service

# Sub-router: nested under /sheets/sheets/{sheet_id}
sheet_excel_tables_router = APIRouter(
    prefix="/sheets/sheets/{sheet_id}/excel-tables",
    tags=["excel-tables"],
)

# Sub-router: flat resource access under /sheets/excel-tables
excel_tables_router = APIRouter(
    prefix="/sheets/excel-tables",
    tags=["excel-tables"],
)


@sheet_excel_tables_router.get("", response_model=ExcelTableList)
def list_excel_tables(
    sheet_id: int,
    page: int = 1,
    page_size: int = 50,
    db: Session = Depends(get_db),
) -> ExcelTableList:
    return excel_table_service.list_excel_tables(
        db, sheet_id=sheet_id, page=page, page_size=page_size
    )


@sheet_excel_tables_router.post("", response_model=ExcelTableOut, status_code=201)
def create_excel_table(
    sheet_id: int,
    payload: ExcelTableCreate,
    db: Session = Depends(get_db),
) -> ExcelTableOut:
    return excel_table_service.create_excel_table(db, sheet_id=sheet_id, payload=payload)


@excel_tables_router.get("/{table_id}", response_model=ExcelTableOut)
def get_excel_table(
    table_id: int,
    db: Session = Depends(get_db),
) -> ExcelTableOut:
    try:
        return excel_table_service.get_excel_table(db, table_id)
    except NotFoundError as exc:
        raise HTTPException(status_code=404, detail=str(exc))


@excel_tables_router.patch("/{table_id}", response_model=ExcelTableOut)
def update_excel_table(
    table_id: int,
    payload: ExcelTableUpdate,
    db: Session = Depends(get_db),
) -> ExcelTableOut:
    try:
        return excel_table_service.update_excel_table(db, table_id, payload)
    except NotFoundError as exc:
        raise HTTPException(status_code=404, detail=str(exc))


@excel_tables_router.delete("/{table_id}", response_model=dict)
def delete_excel_table(
    table_id: int,
    db: Session = Depends(get_db),
) -> dict:
    try:
        excel_table_service.delete_excel_table(db, table_id)
        return {"deleted": True}
    except NotFoundError as exc:
        raise HTTPException(status_code=404, detail=str(exc))


@excel_tables_router.get("/{table_id}/columns", response_model=ExcelTableColumnList)
def list_excel_table_columns(
    table_id: int,
    page: int = 1,
    page_size: int = 200,
    db: Session = Depends(get_db),
) -> ExcelTableColumnList:
    try:
        return excel_table_service.list_excel_table_columns(
            db, table_id=table_id, page=page, page_size=page_size
        )
    except NotFoundError as exc:
        raise HTTPException(status_code=404, detail=str(exc))

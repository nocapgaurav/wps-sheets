"""Thin router for Workbook CRUD endpoints.

Rule B1: no db.add/commit/query here — all DB work delegates to workbook_service.
Rule B2: imports app.schemas only (no app.models).
Rule B3: services raise NotFoundError; we translate to 404 here.
"""

from __future__ import annotations

from typing import Optional

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.launcher.api.deps import get_db
from app.common.exceptions import NotFoundError
from app.sheets.schemas.workbook import WorkbookCreate, WorkbookList, WorkbookOut, WorkbookUpdate
from app.sheets.services import workbook_service

router = APIRouter(prefix="/sheets/workbooks", tags=["workbooks"])


@router.get("", response_model=WorkbookList)
def list_workbooks(
    owner: Optional[str] = None,
    starred: Optional[bool] = None,
    page: int = 1,
    page_size: int = 20,
    db: Session = Depends(get_db),
) -> WorkbookList:
    return workbook_service.list_workbooks(
        db, owner=owner, starred=starred, page=page, page_size=page_size
    )


@router.post("", response_model=WorkbookOut, status_code=201)
def create_workbook(
    payload: WorkbookCreate, db: Session = Depends(get_db)
) -> WorkbookOut:
    return workbook_service.create_workbook(db, payload)


@router.get("/{workbook_ref}", response_model=WorkbookOut)
def get_workbook(workbook_ref: str, db: Session = Depends(get_db)) -> WorkbookOut:
    # workbook_ref is the alphanumeric slug OR a legacy numeric id.
    try:
        return workbook_service.get_workbook(db, workbook_ref)
    except NotFoundError as exc:
        raise HTTPException(status_code=404, detail=str(exc))


@router.patch("/{workbook_id}", response_model=WorkbookOut)
def update_workbook(
    workbook_id: int,
    payload: WorkbookUpdate,
    db: Session = Depends(get_db),
) -> WorkbookOut:
    try:
        return workbook_service.update_workbook(db, workbook_id, payload)
    except NotFoundError as exc:
        raise HTTPException(status_code=404, detail=str(exc))


@router.delete("/{workbook_id}", response_model=dict)
def delete_workbook(workbook_id: int, db: Session = Depends(get_db)) -> dict:
    try:
        workbook_service.delete_workbook(db, workbook_id)
        return {"deleted": True}
    except NotFoundError as exc:
        raise HTTPException(status_code=404, detail=str(exc))

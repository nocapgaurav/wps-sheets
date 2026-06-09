"""Thin router for PageSetup endpoints.

Rule B1: no db.add/commit/query here — all DB work delegates to page_setup_service.
Rule B2: imports app.schemas only (no app.models).
Rule B3: services raise NotFoundError; we translate to 404 here.

PageSetup is a 1-to-1 per-sheet resource.  GET auto-creates with defaults;
PUT is an idempotent full-replacement (upsert on sheet_id).
"""

from __future__ import annotations

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.launcher.api.deps import get_db
from app.common.exceptions import NotFoundError
from app.sheets.schemas.page_setup import PageSetupOut, PageSetupUpdate
from app.sheets.services import page_setup_service

router = APIRouter(
    prefix="/sheets/sheets/{sheet_id}/page-setup",
    tags=["page-setup"],
)


@router.get("", response_model=PageSetupOut)
def get_page_setup(
    sheet_id: int,
    db: Session = Depends(get_db),
) -> PageSetupOut:
    try:
        return page_setup_service.get_page_setup(db, sheet_id)
    except NotFoundError as exc:
        raise HTTPException(status_code=404, detail=str(exc))


@router.put("", response_model=PageSetupOut)
def upsert_page_setup(
    sheet_id: int,
    payload: PageSetupUpdate,
    db: Session = Depends(get_db),
) -> PageSetupOut:
    try:
        return page_setup_service.upsert_page_setup(db, sheet_id, payload)
    except NotFoundError as exc:
        raise HTTPException(status_code=404, detail=str(exc))

"""Thin router for the per-workbook ShareLink (the "Share" popover state).

Rule B1: no db.* here — all DB work delegates to the service.
Rule B2: imports app.sheets.schemas only (no app.sheets.models).
Rule B3: service raises NotFoundError; we translate to 404 here.

Final paths:
  GET   /api/sheets/workbooks/{workbook_id}/share-link
  PATCH /api/sheets/workbooks/{workbook_id}/share-link
"""

from __future__ import annotations

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.common.exceptions import NotFoundError
from app.launcher.api.deps import get_db
from app.sheets.schemas.share_link import ShareLinkOut, ShareLinkUpdate
from app.sheets.services import share_link_service as svc

router = APIRouter(
    prefix="/sheets/workbooks/{workbook_id}/share-link",
    tags=["share-link"],
)


@router.get("", response_model=ShareLinkOut)
def get_share_link(
    workbook_id: int,
    db: Session = Depends(get_db),
) -> ShareLinkOut:
    try:
        return svc.get_or_create(db, workbook_id)
    except NotFoundError as exc:
        raise HTTPException(status_code=404, detail=str(exc)) from exc


@router.patch("", response_model=ShareLinkOut)
def update_share_link(
    workbook_id: int,
    payload: ShareLinkUpdate,
    db: Session = Depends(get_db),
) -> ShareLinkOut:
    try:
        return svc.update(db, workbook_id, payload)
    except NotFoundError as exc:
        raise HTTPException(status_code=404, detail=str(exc)) from exc

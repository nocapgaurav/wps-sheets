"""Thin router for DocumentWatermark endpoints.

Spec paths (workbook-scoped singleton):
  GET    /api/sheets/workbooks/{workbook_id}/watermark  → DocumentWatermark | 404
  PUT    /api/sheets/workbooks/{workbook_id}/watermark  → DocumentWatermark (upsert)
  DELETE /api/sheets/workbooks/{workbook_id}/watermark  → {deleted: bool}

Rule B1: no db.add/commit/query here — all DB work delegates to document_watermark_service.
Rule B2: imports app.schemas only (no app.models).
Rule B3: services raise domain exceptions; we translate to HTTP here.

Pattern mirrors page_setup.py (singleton per parent) and checkboxes.py (style).
"""

from __future__ import annotations

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.launcher.api.deps import get_db
from app.sheets.schemas.document_watermark import (
    DocumentWatermark as DocumentWatermarkOut,
    DocumentWatermarkUpdate,
)
from app.sheets.services import document_watermark_service

watermark_router = APIRouter(
    prefix="/sheets/workbooks",
    tags=["watermark"],
)


@watermark_router.get("/{workbook_id}/watermark", response_model=DocumentWatermarkOut)
def get_watermark(
    workbook_id: int,
    db: Session = Depends(get_db),
) -> DocumentWatermarkOut:
    result = document_watermark_service.get_watermark(db, workbook_id)
    if result is None:
        raise HTTPException(status_code=404, detail=f"No watermark for workbook {workbook_id}")
    return result


@watermark_router.put("/{workbook_id}/watermark", response_model=DocumentWatermarkOut)
def upsert_watermark(
    workbook_id: int,
    payload: DocumentWatermarkUpdate,
    db: Session = Depends(get_db),
) -> DocumentWatermarkOut:
    return document_watermark_service.upsert_watermark(db, workbook_id, payload)


@watermark_router.delete("/{workbook_id}/watermark", response_model=dict)
def delete_watermark(
    workbook_id: int,
    db: Session = Depends(get_db),
) -> dict:
    deleted = document_watermark_service.delete_watermark(db, workbook_id)
    return {"deleted": deleted}

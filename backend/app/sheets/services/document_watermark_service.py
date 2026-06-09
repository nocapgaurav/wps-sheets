"""Service layer for DocumentWatermark operations.

HTTP-agnostic: raises domain exceptions; never imports FastAPI.
All DB access lives here — routers are thin pass-throughs.

GET returns None when no watermark exists (the router translates that to 404).
PUT is a full upsert: lookup by workbook_id, update in-place or insert new.
DELETE removes the row; returns True. Returns False if nothing was found
(router currently does not surface that distinction — both yield 200).

Rule B1 enforced: db.add / db.commit / db.query all live here, not in the router.
Rule B3 enforced: no FastAPI / HTTPException / APIRouter imports.
"""

from __future__ import annotations

from datetime import datetime, timezone

from sqlalchemy.orm import Session

from app.common.exceptions import NotFoundError
from app.sheets.models.document_watermark import DocumentWatermark as WatermarkModel
from app.sheets.schemas.document_watermark import (
    DocumentWatermark as WatermarkOut,
    DocumentWatermarkUpdate,
)


# ---------------------------------------------------------------------------
# Internal helpers
# ---------------------------------------------------------------------------

def _to_out(wm: WatermarkModel) -> WatermarkOut:
    """Convert ORM row → Pydantic output schema."""
    return WatermarkOut.model_validate(wm)


# ---------------------------------------------------------------------------
# Queries
# ---------------------------------------------------------------------------

def get_watermark(db: Session, workbook_id: int) -> WatermarkOut | None:
    """Return the watermark for the workbook, or None if none exists."""
    wm = (
        db.query(WatermarkModel)
        .filter(WatermarkModel.workbook_id == workbook_id)
        .first()
    )
    if wm is None:
        return None
    return _to_out(wm)


# ---------------------------------------------------------------------------
# Mutations
# ---------------------------------------------------------------------------

def upsert_watermark(
    db: Session, workbook_id: int, payload: DocumentWatermarkUpdate
) -> WatermarkOut:
    """Create-or-update the watermark for a workbook (PUT / upsert semantics).

    If a row already exists for workbook_id, only supplied (non-None) fields
    are applied; the rest stay unchanged.

    If no row exists, a new one is inserted — any field not in the payload
    takes its server_default from the model column definitions.
    """
    wm = (
        db.query(WatermarkModel)
        .filter(WatermarkModel.workbook_id == workbook_id)
        .first()
    )

    if wm is None:
        # Insert: start with model defaults, then layer payload fields on top.
        wm = WatermarkModel(workbook_id=workbook_id)
        db.add(wm)
        db.flush()  # allocate PK before applying fields

    # Apply only the fields that were explicitly supplied in the payload.
    for field, value in payload.model_dump(exclude_unset=True).items():
        setattr(wm, field, value)

    # Manually bump updated_at since SQLite doesn't auto-update triggers.
    wm.updated_at = datetime.now(timezone.utc).replace(tzinfo=None)

    db.commit()
    db.refresh(wm)
    return _to_out(wm)


def delete_watermark(db: Session, workbook_id: int) -> bool:
    """Remove the watermark for a workbook.

    Returns True if a row was deleted, False if none existed.
    Raises NotFoundError if callers want strict 404 behaviour (router
    currently swallows NotFoundError and still returns {deleted: false}).
    """
    wm = (
        db.query(WatermarkModel)
        .filter(WatermarkModel.workbook_id == workbook_id)
        .first()
    )
    if wm is None:
        return False
    db.delete(wm)
    db.commit()
    return True

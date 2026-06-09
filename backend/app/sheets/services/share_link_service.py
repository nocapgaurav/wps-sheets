"""Service layer for the per-workbook ShareLink.

HTTP-agnostic: raises domain exceptions; never imports FastAPI.
All DB access lives here — routers are thin pass-throughs.

There is exactly one ShareLink per workbook; ``get_or_create`` lazily
materialises the default row on first read, and ``update`` upserts.
"""

from __future__ import annotations

from sqlalchemy.orm import Session

from app.common.config import settings
from app.common.exceptions import NotFoundError
from app.sheets.models.share_link import ShareLink
from app.sheets.models.workbook import Workbook
from app.sheets.schemas.share_link import ShareLinkOut, ShareLinkUpdate


# The signed-in user for this clone. Mirrors the launcher's wps_service
# identity (Kushal Talati) and the sheets seed's OWNER_USER_ID — duplicated
# here because the sheets silo must not import from launcher. Same constant +
# rationale as cell_change_log_service / comment_service.
CURRENT_USER_ID = 747887098


def _current_user_id() -> int:
    """Resolve the acting user. Honours `settings.current_user_id` if the
    shared config ever defines it; otherwise falls back to this silo's known
    signed-in user (NOT 1 — that placeholder mis-attributed every write)."""
    return getattr(settings, "current_user_id", CURRENT_USER_ID)


def _to_out(row: ShareLink) -> ShareLinkOut:
    return ShareLinkOut.model_validate(row)


def _workbook_or_404(db: Session, workbook_id: int) -> Workbook:
    wb = db.query(Workbook).filter(Workbook.id == workbook_id).first()
    if wb is None:
        raise NotFoundError("Workbook", workbook_id)
    return wb


def get_or_create(db: Session, workbook_id: int) -> ShareLinkOut:
    """Return the workbook's share settings, creating defaults if absent."""
    _workbook_or_404(db, workbook_id)
    row = (
        db.query(ShareLink)
        .filter(ShareLink.workbook_id == workbook_id)
        .first()
    )
    if row is None:
        row = ShareLink(workbook_id=workbook_id, created_by=_current_user_id())
        db.add(row)
        db.commit()
        db.refresh(row)
    return _to_out(row)


def update(
    db: Session, workbook_id: int, payload: ShareLinkUpdate
) -> ShareLinkOut:
    """Upsert the workbook's share settings with the supplied partial."""
    _workbook_or_404(db, workbook_id)
    row = (
        db.query(ShareLink)
        .filter(ShareLink.workbook_id == workbook_id)
        .first()
    )
    if row is None:
        row = ShareLink(workbook_id=workbook_id, created_by=_current_user_id())
        db.add(row)

    data = payload.model_dump(exclude_unset=True)
    for field, value in data.items():
        setattr(row, field, value)

    db.commit()
    db.refresh(row)
    return _to_out(row)

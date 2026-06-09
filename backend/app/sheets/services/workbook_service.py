"""Service layer for Workbook operations.

HTTP-agnostic: raises domain exceptions; never imports FastAPI.
All DB access lives here — routers are thin pass-throughs.
"""

from __future__ import annotations

import secrets
from datetime import datetime
from typing import Optional

from sqlalchemy.orm import Session

from app.common.config import settings
from app.common.exceptions import NotFoundError
from app.sheets.models.workbook import Workbook as WorkbookModel
from app.sheets.schemas.workbook import WorkbookCreate, WorkbookList, WorkbookOut, WorkbookUpdate

# Slug charset/length — base62, 11 chars (~62^11 space) like common file URLs.
_SLUG_ALPHABET = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789"
_SLUG_LEN = 11


def _current_user_id() -> int:
    """Return the acting user id from config (single-user clone)."""
    # settings.current_user_id may not exist; fall back to 1.
    return getattr(settings, "current_user_id", 1)


def generate_unique_slug(db: Session) -> str:
    """Return a base62 slug not already present in sheets_workbook."""
    for _ in range(20):
        candidate = "".join(secrets.choice(_SLUG_ALPHABET) for _ in range(_SLUG_LEN))
        exists = (
            db.query(WorkbookModel.id)
            .filter(WorkbookModel.slug == candidate)
            .first()
        )
        if exists is None:
            return candidate
    # Astronomically unlikely; fall back to a longer token.
    return "".join(secrets.choice(_SLUG_ALPHABET) for _ in range(_SLUG_LEN + 6))


def _to_out(wb: WorkbookModel) -> WorkbookOut:
    return WorkbookOut.model_validate(wb)


# ---------------------------------------------------------------------------
# Queries
# ---------------------------------------------------------------------------

def list_workbooks(
    db: Session,
    *,
    owner: Optional[str] = None,
    starred: Optional[bool] = None,
    page: int = 1,
    page_size: int = 20,
) -> WorkbookList:
    q = db.query(WorkbookModel)
    if starred is not None:
        q = q.filter(WorkbookModel.starred == starred)
    q = q.order_by(WorkbookModel.updated_at.desc())
    total: int = q.count()
    offset = (max(page, 1) - 1) * page_size
    items = q.offset(offset).limit(page_size).all()
    return WorkbookList(
        items=[_to_out(w) for w in items],
        total=total,
        page=page,
    )


def get_workbook(db: Session, ref: str | int) -> WorkbookOut:
    """Resolve a workbook by its alphanumeric slug OR its numeric id.

    A purely-numeric ref is treated as the legacy id (so old links and the
    seeded `/sheets/1` fallback keep working); anything else is a slug.
    """
    ref_str = str(ref)
    q = db.query(WorkbookModel)
    # Try slug first — base62 slugs can be all-digits, so a numeric-only ref
    # might be a real slug. Fall back to the legacy numeric id only when no slug
    # matches (keeps old links and the seeded `/sheets/1` fallback working).
    wb = q.filter(WorkbookModel.slug == ref_str).first()
    if wb is None and ref_str.isdigit():
        wb = q.filter(WorkbookModel.id == int(ref_str)).first()
    if wb is None:
        raise NotFoundError("Workbook", ref_str)
    return _to_out(wb)


# ---------------------------------------------------------------------------
# Mutations
# ---------------------------------------------------------------------------

def create_workbook(db: Session, payload: WorkbookCreate) -> WorkbookOut:
    """Create a workbook AND a default "Sheet1" so editor doesn't open empty.

    Without the default sheet, the editor renders with sheetId=null and every
    cell/format/resize mutation throws "missing key" in SWR. New workbooks
    from the launcher are unusable until a sheet exists.
    """
    from app.sheets.models.sheet import Sheet as SheetModel  # local import — avoids
    # touching the module's top-level import list which is used by other code.

    now = datetime.utcnow()
    wb = WorkbookModel(
        slug=generate_unique_slug(db),
        name=payload.name,
        owner_user_id=_current_user_id(),
        app_type="et",
        starred=False,
        is_template=False,
        template_category=None,
        thumbnail_url=None,
        created_at=now,
        updated_at=now,
        last_opened_at=None,
    )
    db.add(wb)
    db.flush()  # need wb.id for the sheet FK

    default_sheet = SheetModel(
        workbook_id=wb.id,
        name="Sheet1",
        index=0,
        tab_color=None,
        hidden=False,
        protected=False,
        view_zoom=100,
        view_grid_lines=True,
        view_headings=True,
        freeze_rows=0,
        freeze_cols=0,
    )
    db.add(default_sheet)
    db.commit()
    db.refresh(wb)
    return _to_out(wb)


def update_workbook(
    db: Session, workbook_id: int, payload: WorkbookUpdate
) -> WorkbookOut:
    wb = db.query(WorkbookModel).filter(WorkbookModel.id == workbook_id).first()
    if wb is None:
        raise NotFoundError("Workbook", workbook_id)
    if payload.name is not None:
        wb.name = payload.name
    if payload.starred is not None:
        wb.starred = payload.starred
    wb.updated_at = datetime.utcnow()
    db.commit()
    db.refresh(wb)
    return _to_out(wb)


def delete_workbook(db: Session, workbook_id: int) -> bool:
    wb = db.query(WorkbookModel).filter(WorkbookModel.id == workbook_id).first()
    if wb is None:
        raise NotFoundError("Workbook", workbook_id)
    db.delete(wb)
    db.commit()
    return True

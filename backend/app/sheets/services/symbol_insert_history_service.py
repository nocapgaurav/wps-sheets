"""Service layer for SymbolInsertHistory — per-user recently-used symbols cache.

HTTP-agnostic: raises domain exceptions; never imports FastAPI.
All DB access lives here — routers are thin pass-throughs.

Spec: GET /api/sheets/symbol-history   → list for current user (sorted by used_at desc)
      POST /api/sheets/symbol-history  → upsert: increment use_count + refresh used_at
                                         if (user_id, codepoint) exists, else insert new row
      DELETE /api/sheets/symbol-history/{id} → hard-delete one row
"""

from __future__ import annotations

from datetime import datetime, timezone

from sqlalchemy.orm import Session

from app.common.config import settings
from app.common.exceptions import NotFoundError
from app.sheets.models.symbol_insert_history import (
    SymbolInsertHistory as SymbolInsertHistoryModel,
)
from app.sheets.schemas.symbol_insert_history import (
    SymbolInsertHistory,
    SymbolInsertHistoryCreate,
    SymbolInsertHistoryList,
)


def _current_user_id() -> int:
    """Return current user id from settings, falling back to 1."""
    return getattr(settings, "current_user_id", 1)


def _to_out(row: SymbolInsertHistoryModel) -> SymbolInsertHistory:
    return SymbolInsertHistory.model_validate(row)


def _get_or_404(
    db: Session, record_id: int, user_id: int | None = None
) -> SymbolInsertHistoryModel:
    """Fetch row by id; if user_id is given, also assert ownership (404 if wrong user)."""
    q = db.query(SymbolInsertHistoryModel).filter(
        SymbolInsertHistoryModel.id == record_id
    )
    if user_id is not None:
        q = q.filter(SymbolInsertHistoryModel.user_id == user_id)
    row = q.first()
    if row is None:
        raise NotFoundError("SymbolInsertHistory", record_id)
    return row


# ---------------------------------------------------------------------------
# Queries
# ---------------------------------------------------------------------------


def list_symbol_history(
    db: Session,
    page: int = 1,
    page_size: int | None = None,
) -> SymbolInsertHistoryList:
    """Return all symbol history rows for current user, ordered by used_at desc."""
    user_id = _current_user_id()
    q = (
        db.query(SymbolInsertHistoryModel)
        .filter(SymbolInsertHistoryModel.user_id == user_id)
        .order_by(SymbolInsertHistoryModel.used_at.desc())
    )
    total: int = q.count()
    if page_size is not None:
        offset = (max(page, 1) - 1) * page_size
        items = q.offset(offset).limit(page_size).all()
    else:
        items = q.all()
    return SymbolInsertHistoryList(
        items=[_to_out(row) for row in items],
        total=total,
        page=page,
    )


# ---------------------------------------------------------------------------
# Mutations
# ---------------------------------------------------------------------------


def record_symbol_use(
    db: Session, payload: SymbolInsertHistoryCreate
) -> SymbolInsertHistory:
    """Upsert a symbol use record.

    If (user_id, codepoint) already exists: increment use_count and set
    used_at = now(). Otherwise insert a new row with use_count = 1.
    """
    user_id = _current_user_id()
    now = datetime.now(timezone.utc).replace(tzinfo=None)

    existing = (
        db.query(SymbolInsertHistoryModel)
        .filter(
            SymbolInsertHistoryModel.user_id == user_id,
            SymbolInsertHistoryModel.codepoint == payload.codepoint,
        )
        .first()
    )

    if existing is not None:
        existing.use_count = existing.use_count + 1
        existing.used_at = now
        if payload.font_family:
            existing.font_family = payload.font_family
        db.commit()
        db.refresh(existing)
        return _to_out(existing)

    row = SymbolInsertHistoryModel(
        user_id=user_id,
        codepoint=payload.codepoint,
        font_family=payload.font_family,
        used_at=now,
        use_count=1,
    )
    db.add(row)
    db.commit()
    db.refresh(row)
    return _to_out(row)


def delete_symbol_history(db: Session, record_id: int) -> bool:
    """Hard-delete a symbol history row by id.

    Only the current user's own rows may be deleted — passing a foreign id
    results in a 404 (same surface as if the row didn't exist, to avoid leaking
    information about other users' records).
    """
    user_id = _current_user_id()
    row = _get_or_404(db, record_id, user_id=user_id)
    db.delete(row)
    db.commit()
    return True

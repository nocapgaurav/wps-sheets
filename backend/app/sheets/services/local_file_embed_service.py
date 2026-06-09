"""Service layer for LocalFileEmbed operations within a Sheet.

HTTP-agnostic: raises domain exceptions; never imports FastAPI.
All DB access lives here — routers are thin pass-throughs.

Each LocalFileEmbed represents a file attachment anchored to a cell
(Insert → Local Files). PDFs, docs, images-as-attachments, etc. are
rendered as an icon chip in the grid; clicking opens the file in a side panel.
"""

from __future__ import annotations

from sqlalchemy.orm import Session

from app.common.config import settings
from app.common.exceptions import NotFoundError
from app.sheets.models.local_file_embed import LocalFileEmbed as LocalFileEmbedModel
from app.sheets.models.sheet import Sheet as SheetModel
from app.sheets.schemas.local_file_embed import (
    LocalFileEmbed,
    LocalFileEmbedCreate,
    LocalFileEmbedList,
    LocalFileEmbedUpdate,
)


def _current_user_id() -> int:
    """Return current user id from settings, falling back to 1."""
    return getattr(settings, "current_user_id", 1)


def _to_out(embed: LocalFileEmbedModel) -> LocalFileEmbed:
    return LocalFileEmbed.model_validate(embed)


def _assert_sheet(db: Session, sheet_id: int) -> SheetModel:
    sheet = db.query(SheetModel).filter(SheetModel.id == sheet_id).first()
    if sheet is None:
        raise NotFoundError("Sheet", sheet_id)
    return sheet


def _get_embed_or_404(db: Session, embed_id: int) -> LocalFileEmbedModel:
    embed = db.query(LocalFileEmbedModel).filter(LocalFileEmbedModel.id == embed_id).first()
    if embed is None:
        raise NotFoundError("LocalFileEmbed", embed_id)
    return embed


# ---------------------------------------------------------------------------
# Queries
# ---------------------------------------------------------------------------


def list_local_file_embeds(
    db: Session,
    sheet_id: int,
    page: int = 1,
    page_size: int | None = None,
) -> LocalFileEmbedList:
    """Return all local file embeds for a sheet, ordered by (anchor_row, anchor_col)."""
    _assert_sheet(db, sheet_id)
    q = (
        db.query(LocalFileEmbedModel)
        .filter(LocalFileEmbedModel.sheet_id == sheet_id)
        .order_by(LocalFileEmbedModel.anchor_row, LocalFileEmbedModel.anchor_col)
    )
    total: int = q.count()
    if page_size is not None:
        offset = (max(page, 1) - 1) * page_size
        items = q.offset(offset).limit(page_size).all()
    else:
        items = q.all()
    return LocalFileEmbedList(items=[_to_out(e) for e in items], total=total, page=page)


# ---------------------------------------------------------------------------
# Mutations
# ---------------------------------------------------------------------------


def create_local_file_embed(
    db: Session, sheet_id: int, payload: LocalFileEmbedCreate
) -> LocalFileEmbed:
    """Insert a new local file embed record anchored to the given cell."""
    _assert_sheet(db, sheet_id)
    embed = LocalFileEmbedModel(
        sheet_id=sheet_id,
        anchor_row=payload.anchor_row,
        anchor_col=payload.anchor_col,
        file_name=payload.file_name,
        file_url=payload.file_url,
        file_size=payload.file_size,
        mime_type=payload.mime_type,
        icon_url=payload.icon_url,
        created_by_user_id=_current_user_id(),
    )
    db.add(embed)
    db.commit()
    db.refresh(embed)
    return _to_out(embed)


def update_local_file_embed(
    db: Session, embed_id: int, payload: LocalFileEmbedUpdate
) -> LocalFileEmbed:
    """Partial-update a local file embed record."""
    embed = _get_embed_or_404(db, embed_id)

    update_fields = payload.model_dump(exclude_unset=True)
    for field, value in update_fields.items():
        setattr(embed, field, value)

    db.commit()
    db.refresh(embed)
    return _to_out(embed)


def delete_local_file_embed(db: Session, embed_id: int) -> bool:
    """Delete a local file embed record by id."""
    embed = _get_embed_or_404(db, embed_id)
    db.delete(embed)
    db.commit()
    return True

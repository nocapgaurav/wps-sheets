"""ORM model for the per-workbook Share settings (the "Share" popover state).

One row per workbook. Mirrors the rl_excel ``workbook_links`` table in spirit
(token + permission + expiry + active flag) but is widened to persist the full
WPS Share popover: who-can-access, permission level, link expiration, and the
four Advanced-Settings toggles.

Storage shape == wire shape (no JSON), handled in schemas/share_link.py.

Enums (stored as text):
  access_scope : "everyone" | "specific"
  permission   : "edit" | "comment" | "view"
  expiry       : "7d" | "30d" | "never"
"""

from __future__ import annotations

import secrets
from datetime import datetime, timezone
from typing import TYPE_CHECKING

from sqlalchemy import (
    Boolean,
    DateTime,
    ForeignKey,
    Index,
    Integer,
    String,
    Text,
    text,
)
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.common.db.base import Base

if TYPE_CHECKING:
    from app.sheets.models.workbook import Workbook


def _utcnow() -> datetime:
    return datetime.now(timezone.utc).replace(tzinfo=None)


def _generate_link_token() -> str:
    """URL-safe secret token for the shareable link."""
    return secrets.token_urlsafe(24)


class ShareLink(Base):
    """A single workbook's share configuration (one row per workbook)."""

    __tablename__ = "sheets_share_link"

    __table_args__ = (
        Index("ix_sheets_share_link_workbook_id", "workbook_id", unique=True),
    )

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    workbook_id: Mapped[int] = mapped_column(
        Integer,
        ForeignKey("sheets_workbook.id", ondelete="CASCADE"),
        nullable=False,
    )
    # "View/Edit with others" master toggle.
    is_active: Mapped[bool] = mapped_column(
        Boolean, nullable=False, server_default=text("0")
    )
    access_scope: Mapped[str] = mapped_column(
        Text, nullable=False, server_default=text("'everyone'")
    )
    permission: Mapped[str] = mapped_column(
        Text, nullable=False, server_default=text("'edit'")
    )
    expiry: Mapped[str] = mapped_column(
        Text, nullable=False, server_default=text("'never'")
    )
    # Advanced Settings toggles.
    allow_recent_visitors: Mapped[bool] = mapped_column(
        Boolean, nullable=False, server_default=text("1")
    )
    allow_viewer_download: Mapped[bool] = mapped_column(
        Boolean, nullable=False, server_default=text("1")
    )
    allow_request_edit: Mapped[bool] = mapped_column(
        Boolean, nullable=False, server_default=text("1")
    )
    allow_add_delete_sheets: Mapped[bool] = mapped_column(
        Boolean, nullable=False, server_default=text("1")
    )
    link_token: Mapped[str] = mapped_column(
        String(64), nullable=False, default=_generate_link_token
    )
    created_by: Mapped[int | None] = mapped_column(Integer, nullable=True)

    created_at: Mapped[datetime] = mapped_column(
        DateTime, nullable=False, default=_utcnow
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime, nullable=False, default=_utcnow, onupdate=_utcnow
    )

    # Relationships
    workbook: Mapped[Workbook] = relationship("Workbook", back_populates="share_link")

    def __repr__(self) -> str:  # pragma: no cover - debug aid
        return (
            f"<ShareLink(id={self.id}, workbook_id={self.workbook_id}, "
            f"is_active={self.is_active}, permission={self.permission!r})>"
        )

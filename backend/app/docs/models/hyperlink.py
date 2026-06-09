"""writer_hyperlinks — link instances within the document body."""

from __future__ import annotations

from datetime import datetime

from sqlalchemy import CheckConstraint, DateTime, ForeignKey, Integer, String, Text
from sqlalchemy.orm import Mapped, mapped_column

from app.common.db.base import Base

from ._helpers import utcnow


class WriterHyperlink(Base):
    __tablename__ = "writer_hyperlinks"
    __table_args__ = (
        # kind='bookmark' -> target_bookmark_id required, url forbidden.
        # otherwise -> url required, target_bookmark_id forbidden.
        CheckConstraint(
            "(kind = 'bookmark' AND target_bookmark_id IS NOT NULL AND url IS NULL) "
            "OR (kind <> 'bookmark' AND target_bookmark_id IS NULL AND url IS NOT NULL)",
            name="ck_writer_hyperlink_kind_invariants",
        ),
    )

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    document_id: Mapped[int] = mapped_column(
        Integer, ForeignKey("writer_documents.id", ondelete="CASCADE"), nullable=False, index=True
    )
    anchor_block_id: Mapped[int | None] = mapped_column(
        Integer, ForeignKey("writer_blocks.id", ondelete="SET NULL"), nullable=True
    )
    anchor_offset_start: Mapped[int | None] = mapped_column(Integer, nullable=True)
    anchor_offset_end: Mapped[int | None] = mapped_column(Integer, nullable=True)

    kind: Mapped[str] = mapped_column(String(16), nullable=False, default="external")
    # external | email | file | bookmark
    url: Mapped[str | None] = mapped_column(Text, nullable=True)
    target_bookmark_id: Mapped[int | None] = mapped_column(
        Integer, ForeignKey("writer_bookmarks.id", ondelete="SET NULL"), nullable=True
    )
    label: Mapped[str | None] = mapped_column(String(512), nullable=True)
    tooltip: Mapped[str | None] = mapped_column(String(512), nullable=True)

    created_at: Mapped[datetime] = mapped_column(DateTime, default=utcnow, nullable=False)
    updated_at: Mapped[datetime] = mapped_column(
        DateTime, default=utcnow, onupdate=utcnow, nullable=False
    )

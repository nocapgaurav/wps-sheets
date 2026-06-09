"""writer_bookmarks — named anchors within a document."""

from __future__ import annotations

from datetime import datetime

from sqlalchemy import CheckConstraint, DateTime, ForeignKey, Integer, String
from sqlalchemy.orm import Mapped, mapped_column

from app.common.db.base import Base

from ._helpers import utcnow


class WriterBookmark(Base):
    __tablename__ = "writer_bookmarks"
    __table_args__ = (
        CheckConstraint(
            "anchor_offset_start IS NULL OR anchor_offset_start >= 0",
            name="ck_writer_bookmark_start_nonneg",
        ),
        CheckConstraint(
            "anchor_offset_end IS NULL OR anchor_offset_end >= 0",
            name="ck_writer_bookmark_end_nonneg",
        ),
        CheckConstraint(
            "anchor_offset_start IS NULL OR anchor_offset_end IS NULL "
            "OR anchor_offset_start <= anchor_offset_end",
            name="ck_writer_bookmark_range_order",
        ),
    )

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    document_id: Mapped[int] = mapped_column(
        Integer, ForeignKey("writer_documents.id", ondelete="CASCADE"), nullable=False, index=True
    )
    name: Mapped[str] = mapped_column(String(255), nullable=False)
    anchor_block_id: Mapped[int | None] = mapped_column(
        Integer, ForeignKey("writer_blocks.id", ondelete="SET NULL"), nullable=True
    )
    anchor_offset_start: Mapped[int | None] = mapped_column(Integer, nullable=True)
    anchor_offset_end: Mapped[int | None] = mapped_column(Integer, nullable=True)

    created_at: Mapped[datetime] = mapped_column(DateTime, default=utcnow, nullable=False)

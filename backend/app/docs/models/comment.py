"""writer_comments — threaded, range-anchored comments."""

from __future__ import annotations

from datetime import datetime

from sqlalchemy import Boolean, CheckConstraint, DateTime, ForeignKey, Index, Integer, Text
from sqlalchemy.orm import Mapped, mapped_column

from app.common.db.base import Base

from ._helpers import utcnow


class WriterComment(Base):
    __tablename__ = "writer_comments"
    __table_args__ = (
        Index("ix_writer_comments_doc_resolved", "document_id", "is_resolved"),
        # When resolved, both resolved_by + resolved_at must be set; when unresolved, both must be NULL.
        CheckConstraint(
            "(is_resolved = 0 AND resolved_by IS NULL AND resolved_at IS NULL) "
            "OR (is_resolved = 1 AND resolved_by IS NOT NULL AND resolved_at IS NOT NULL)",
            name="ck_writer_comment_resolution_consistency",
        ),
    )

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    document_id: Mapped[int] = mapped_column(
        Integer, ForeignKey("writer_documents.id", ondelete="CASCADE"), nullable=False, index=True
    )
    author_id: Mapped[int] = mapped_column(
        Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False
    )
    parent_comment_id: Mapped[int | None] = mapped_column(
        Integer, ForeignKey("writer_comments.id", ondelete="CASCADE"), nullable=True, index=True
    )
    anchor_block_id: Mapped[int | None] = mapped_column(
        Integer, ForeignKey("writer_blocks.id", ondelete="SET NULL"), nullable=True, index=True
    )
    anchor_offset_start: Mapped[int | None] = mapped_column(Integer, nullable=True)
    anchor_offset_end: Mapped[int | None] = mapped_column(Integer, nullable=True)

    body: Mapped[str | None] = mapped_column(Text, nullable=True)
    is_resolved: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False)
    resolved_by: Mapped[int | None] = mapped_column(
        Integer, ForeignKey("users.id", ondelete="SET NULL"), nullable=True
    )
    resolved_at: Mapped[datetime | None] = mapped_column(DateTime, nullable=True)

    document_version_id: Mapped[int | None] = mapped_column(
        Integer,
        ForeignKey("writer_document_versions.id", ondelete="SET NULL"),
        nullable=True,
    )

    created_at: Mapped[datetime] = mapped_column(DateTime, default=utcnow, nullable=False)
    updated_at: Mapped[datetime] = mapped_column(
        DateTime, default=utcnow, onupdate=utcnow, nullable=False
    )

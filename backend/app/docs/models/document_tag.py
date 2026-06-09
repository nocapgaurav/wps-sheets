"""writer_document_tags — many-to-many join."""

from __future__ import annotations

from datetime import datetime

from sqlalchemy import DateTime, ForeignKey, Integer
from sqlalchemy.orm import Mapped, mapped_column

from app.common.db.base import Base

from ._helpers import utcnow


class WriterDocumentTag(Base):
    __tablename__ = "writer_document_tags"

    document_id: Mapped[int] = mapped_column(
        Integer, ForeignKey("writer_documents.id", ondelete="CASCADE"), primary_key=True
    )
    tag_id: Mapped[int] = mapped_column(
        Integer, ForeignKey("writer_tags.id", ondelete="CASCADE"), primary_key=True
    )
    added_by: Mapped[int | None] = mapped_column(
        Integer, ForeignKey("users.id", ondelete="SET NULL"), nullable=True
    )
    added_at: Mapped[datetime] = mapped_column(DateTime, default=utcnow, nullable=False)

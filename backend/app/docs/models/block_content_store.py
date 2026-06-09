"""writer_block_content_store — hash-keyed content dedup pool."""

from __future__ import annotations

from datetime import datetime

from sqlalchemy import CheckConstraint, DateTime, Integer, String, Text
from sqlalchemy.orm import Mapped, mapped_column

from app.common.db.base import Base

from ._helpers import utcnow


class WriterBlockContentStore(Base):
    __tablename__ = "writer_block_content_store"
    __table_args__ = (
        CheckConstraint("reference_count >= 0", name="ck_writer_content_store_refcount_nonneg"),
    )

    content_hash: Mapped[str] = mapped_column(String(64), primary_key=True)
    content: Mapped[str | None] = mapped_column(Text, nullable=True)
    content_type: Mapped[str | None] = mapped_column(String(64), nullable=True)
    first_seen_at: Mapped[datetime] = mapped_column(DateTime, default=utcnow, nullable=False)
    reference_count: Mapped[int] = mapped_column(Integer, default=1, nullable=False)

"""writer_block_versions — change history for individual blocks."""

from __future__ import annotations

from datetime import datetime

from sqlalchemy import CheckConstraint, DateTime, ForeignKey, Integer, String
from sqlalchemy.orm import Mapped, mapped_column

from app.common.db.base import Base

from ._helpers import utcnow


class WriterBlockVersion(Base):
    __tablename__ = "writer_block_versions"
    __table_args__ = (
        CheckConstraint(
            "change_type IN ('create', 'update', 'delete')",
            name="ck_writer_block_version_change_type",
        ),
    )

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    block_id: Mapped[int] = mapped_column(
        Integer, ForeignKey("writer_blocks.id", ondelete="CASCADE"), nullable=False, index=True
    )
    block_index: Mapped[int | None] = mapped_column(Integer, nullable=True)
    block_type: Mapped[str | None] = mapped_column(String(32), nullable=True)
    content_hash: Mapped[str | None] = mapped_column(String(64), nullable=True)
    change_type: Mapped[str] = mapped_column(String(32), nullable=False)
    # create | update | delete (enforced by CHECK)
    created_at: Mapped[datetime] = mapped_column(DateTime, default=utcnow, nullable=False)

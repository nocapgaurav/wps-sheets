"""writer_document_versions — named (or auto) snapshots."""

from __future__ import annotations

from datetime import datetime

from sqlalchemy import Boolean, DateTime, ForeignKey, Index, Integer, Text, text
from sqlalchemy.orm import Mapped, mapped_column

from app.common.db.base import Base

from ._helpers import utcnow


class WriterDocumentVersion(Base):
    __tablename__ = "writer_document_versions"
    __table_args__ = (
        # Unique per-document version_number, but allow multiple rows with NULL
        # version_number (auto-saves usually leave it NULL).
        Index(
            "ux_writer_doc_version_number",
            "document_id",
            "version_number",
            unique=True,
            sqlite_where=text("version_number IS NOT NULL"),
            postgresql_where=text("version_number IS NOT NULL"),
        ),
    )

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    document_id: Mapped[int] = mapped_column(
        Integer, ForeignKey("writer_documents.id", ondelete="CASCADE"), nullable=False, index=True
    )
    version_number: Mapped[int | None] = mapped_column(Integer, nullable=True)
    created_by: Mapped[int | None] = mapped_column(
        Integer, ForeignKey("users.id", ondelete="SET NULL"), nullable=True
    )
    created_at: Mapped[datetime] = mapped_column(DateTime, default=utcnow, nullable=False)
    description: Mapped[str | None] = mapped_column(Text, nullable=True)
    is_auto_save: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False)
    metadata_snapshot: Mapped[str | None] = mapped_column(Text, nullable=True)

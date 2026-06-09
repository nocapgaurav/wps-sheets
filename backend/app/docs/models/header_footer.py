"""writer_header_footers — per-section header/footer content."""

from __future__ import annotations

from datetime import datetime

from sqlalchemy import (
    CheckConstraint,
    DateTime,
    ForeignKey,
    Integer,
    String,
    Text,
    UniqueConstraint,
)
from sqlalchemy.orm import Mapped, mapped_column

from app.common.db.base import Base

from ._helpers import utcnow


class WriterHeaderFooter(Base):
    __tablename__ = "writer_header_footers"
    __table_args__ = (
        UniqueConstraint("section_id", "kind", "scope", name="uq_writer_header_footer"),
        CheckConstraint(
            "kind IN ('header', 'footer')",
            name="ck_writer_header_footer_kind",
        ),
        CheckConstraint(
            "scope IN ('default', 'first_page', 'even_pages', 'odd_pages')",
            name="ck_writer_header_footer_scope",
        ),
    )

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    section_id: Mapped[int] = mapped_column(
        Integer,
        ForeignKey("writer_document_sections.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    kind: Mapped[str] = mapped_column(String(8), nullable=False)  # header | footer
    scope: Mapped[str] = mapped_column(String(16), nullable=False, default="default")
    # default | first_page | even_pages | odd_pages
    content_json: Mapped[str | None] = mapped_column(Text, nullable=True)

    created_at: Mapped[datetime] = mapped_column(DateTime, default=utcnow, nullable=False)
    updated_at: Mapped[datetime] = mapped_column(
        DateTime, default=utcnow, onupdate=utcnow, nullable=False
    )

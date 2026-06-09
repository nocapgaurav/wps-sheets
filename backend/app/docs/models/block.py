"""writer_blocks — unit of document body."""

from __future__ import annotations

from datetime import datetime

from sqlalchemy import (
    Boolean,
    DateTime,
    ForeignKey,
    Index,
    Integer,
    String,
    Text,
    UniqueConstraint,
)
from sqlalchemy.orm import Mapped, mapped_column

from app.common.db.base import Base

from ._helpers import utcnow


class WriterBlock(Base):
    __tablename__ = "writer_blocks"
    __table_args__ = (
        UniqueConstraint("document_id", "block_index", name="uq_writer_block_index"),
        Index("ix_writer_blocks_doc_type", "document_id", "block_type"),
    )

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    document_id: Mapped[int] = mapped_column(
        Integer, ForeignKey("writer_documents.id", ondelete="CASCADE"), nullable=False, index=True
    )
    section_id: Mapped[int | None] = mapped_column(
        Integer, ForeignKey("writer_document_sections.id", ondelete="SET NULL"), nullable=True
    )
    block_index: Mapped[int] = mapped_column(Integer, nullable=False)
    block_type: Mapped[str] = mapped_column(String(32), nullable=False)
    # paragraph | heading | list_item | quote | table | picture | text_box |
    # shape | equation | symbol | page_number | divider | break |
    # footnote_ref | endnote_ref | bookmark_ref | link_ref | toc | date_field |
    # content_control

    style_id: Mapped[int | None] = mapped_column(
        Integer, ForeignKey("writer_styles.id", ondelete="SET NULL"), nullable=True, index=True
    )
    list_id: Mapped[int | None] = mapped_column(Integer, nullable=True)
    list_level: Mapped[int | None] = mapped_column(Integer, nullable=True)

    content: Mapped[str | None] = mapped_column(Text, nullable=True)
    content_hash: Mapped[str | None] = mapped_column(String(64), nullable=True, index=True)
    page_number: Mapped[int | None] = mapped_column(Integer, nullable=True)
    properties_json: Mapped[str | None] = mapped_column(Text, nullable=True)
    alt_text: Mapped[str | None] = mapped_column(Text, nullable=True)

    is_deleted: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False)
    created_at: Mapped[datetime] = mapped_column(DateTime, default=utcnow, nullable=False)
    updated_at: Mapped[datetime] = mapped_column(
        DateTime, default=utcnow, onupdate=utcnow, nullable=False
    )

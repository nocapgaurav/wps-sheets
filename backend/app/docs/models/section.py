"""writer_document_sections — one per section break."""

from __future__ import annotations

from datetime import datetime

from sqlalchemy import (
    Boolean,
    DateTime,
    Float,
    ForeignKey,
    Integer,
    String,
    Text,
    UniqueConstraint,
)
from sqlalchemy.orm import Mapped, mapped_column

from app.common.db.base import Base

from ._helpers import utcnow


class WriterDocumentSection(Base):
    __tablename__ = "writer_document_sections"
    __table_args__ = (
        UniqueConstraint("document_id", "section_index", name="uq_writer_section_index"),
    )

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    document_id: Mapped[int] = mapped_column(
        Integer, ForeignKey("writer_documents.id", ondelete="CASCADE"), nullable=False, index=True
    )
    section_index: Mapped[int] = mapped_column(Integer, nullable=False, default=0)

    # Page setup
    paper_size: Mapped[str] = mapped_column(String(32), nullable=False, default="A4")
    paper_width_pt: Mapped[float | None] = mapped_column(Float, nullable=True)
    paper_height_pt: Mapped[float | None] = mapped_column(Float, nullable=True)
    orientation: Mapped[str] = mapped_column(String(16), nullable=False, default="portrait")

    margin_top_pt: Mapped[float] = mapped_column(Float, nullable=False, default=72.0)
    margin_right_pt: Mapped[float] = mapped_column(Float, nullable=False, default=72.0)
    margin_bottom_pt: Mapped[float] = mapped_column(Float, nullable=False, default=72.0)
    margin_left_pt: Mapped[float] = mapped_column(Float, nullable=False, default=72.0)
    gutter_pt: Mapped[float] = mapped_column(Float, nullable=False, default=0.0)

    columns_count: Mapped[int] = mapped_column(Integer, nullable=False, default=1)
    columns_spacing_pt: Mapped[float] = mapped_column(Float, nullable=False, default=0.0)
    columns_separator: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False)

    page_number_format_json: Mapped[str | None] = mapped_column(Text, nullable=True)
    starts_on: Mapped[str] = mapped_column(String(16), nullable=False, default="continuous")
    # continuous | new_page | even_page | odd_page

    created_at: Mapped[datetime] = mapped_column(DateTime, default=utcnow, nullable=False)
    updated_at: Mapped[datetime] = mapped_column(
        DateTime, default=utcnow, onupdate=utcnow, nullable=False
    )

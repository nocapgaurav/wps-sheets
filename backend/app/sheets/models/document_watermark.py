"""ORM model for DocumentWatermark — one optional watermark per workbook.

Storage shape: FK ids, nullable columns for text vs image kind, timestamps.
Wire shape is handled in schemas/document_watermark.py.

One watermark per workbook enforced via UniqueConstraint on workbook_id.
"""

from __future__ import annotations

from datetime import datetime
from typing import TYPE_CHECKING, Optional

from sqlalchemy import (
    Boolean,
    DateTime,
    ForeignKey,
    Integer,
    String,
    UniqueConstraint,
    text as sa_text,
)
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.common.db.base import Base

if TYPE_CHECKING:
    from app.sheets.models.workbook import Workbook


class DocumentWatermark(Base):
    """A watermark applied to an entire workbook.

    Columns
    -------
    id                   : surrogate PK
    workbook_id          : FK → workbooks.id (UNIQUE — one watermark per workbook)
    kind                 : 'text' | 'image'  (String(16))
    text                 : watermark text string (null for image-kind)
    font_family          : font family for text watermark
    font_size            : font size in points for text watermark
    font_color           : CSS hex colour string for text watermark
    font_bold            : bold flag for text watermark
    font_italic          : italic flag for text watermark
    opacity              : opacity 0–100 (int percent)
    rotation_deg         : rotation in degrees (e.g. 45, -45, 0)
    layout               : placement layout string (e.g. 'diagonal', 'horizontal')
    image_url            : CDN URL for image watermark (null for text-kind)
    image_scale_percent  : scale % for image watermark (null for text-kind)
    created_at           : row creation timestamp
    updated_at           : last write timestamp
    """

    __tablename__ = "sheets_document_watermark"

    __table_args__ = (
        # One-to-one with workbook — unique constraint doubles as the unique index
        UniqueConstraint("workbook_id", name="uq_document_watermarks_workbook_id"),
    )

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    workbook_id: Mapped[int] = mapped_column(
        Integer,
        ForeignKey("sheets_workbook.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )

    # Watermark type — 'text' | 'image'
    kind: Mapped[str] = mapped_column(
        String(16), nullable=False, server_default=sa_text("'text'")
    )

    # Text-kind fields (null for image-kind)
    text: Mapped[Optional[str]] = mapped_column(String(512), nullable=True)
    font_family: Mapped[Optional[str]] = mapped_column(String(128), nullable=True)
    font_size: Mapped[Optional[int]] = mapped_column(Integer, nullable=True)
    font_color: Mapped[Optional[str]] = mapped_column(String(32), nullable=True)
    font_bold: Mapped[Optional[bool]] = mapped_column(Boolean, nullable=True)
    font_italic: Mapped[Optional[bool]] = mapped_column(Boolean, nullable=True)

    # Shared layout fields
    opacity: Mapped[int] = mapped_column(
        Integer, nullable=False, server_default=sa_text("100")
    )
    rotation_deg: Mapped[int] = mapped_column(
        Integer, nullable=False, server_default=sa_text("45")
    )
    layout: Mapped[str] = mapped_column(
        String(64), nullable=False, server_default=sa_text("'diagonal'")
    )

    # Image-kind fields (null for text-kind)
    image_url: Mapped[Optional[str]] = mapped_column(String(1024), nullable=True)
    image_scale_percent: Mapped[Optional[int]] = mapped_column(Integer, nullable=True)

    # Timestamps
    created_at: Mapped[datetime] = mapped_column(
        DateTime, nullable=False, server_default=sa_text("CURRENT_TIMESTAMP")
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime, nullable=False, server_default=sa_text("CURRENT_TIMESTAMP")
    )

    # Relationships
    workbook: Mapped[Workbook] = relationship(
        "Workbook", back_populates="watermark"
    )


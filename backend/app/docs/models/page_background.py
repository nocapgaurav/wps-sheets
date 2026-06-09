"""writer_page_backgrounds — per-section background (color/image/watermark)."""

from __future__ import annotations

from sqlalchemy import ForeignKey, Integer, String, Text
from sqlalchemy.orm import Mapped, mapped_column

from app.common.db.base import Base


class WriterPageBackground(Base):
    __tablename__ = "writer_page_backgrounds"

    section_id: Mapped[int] = mapped_column(
        Integer,
        ForeignKey("writer_document_sections.id", ondelete="CASCADE"),
        primary_key=True,
    )
    kind: Mapped[str] = mapped_column(String(16), nullable=False, default="none")
    # none | color | image | pattern | watermark
    color_hex: Mapped[str | None] = mapped_column(String(16), nullable=True)
    media_asset_id: Mapped[int | None] = mapped_column(
        Integer, ForeignKey("writer_media_assets.id", ondelete="SET NULL"), nullable=True
    )
    properties_json: Mapped[str | None] = mapped_column(Text, nullable=True)

"""writer_user_document_preferences — per-user View ribbon toggles + state."""

from __future__ import annotations

from datetime import datetime

from sqlalchemy import Boolean, CheckConstraint, DateTime, ForeignKey, Integer, String, Text
from sqlalchemy.orm import Mapped, mapped_column

from app.common.db.base import Base

from ._helpers import utcnow


class WriterUserDocumentPreference(Base):
    __tablename__ = "writer_user_document_preferences"
    __table_args__ = (
        CheckConstraint(
            "view_mode IN ('standard', 'full_page', 'outline')",
            name="ck_writer_user_pref_view_mode",
        ),
        CheckConstraint(
            "zoom_pct BETWEEN 10 AND 500",
            name="ck_writer_user_pref_zoom_range",
        ),
    )

    user_id: Mapped[int] = mapped_column(
        Integer, ForeignKey("users.id", ondelete="CASCADE"), primary_key=True
    )
    document_id: Mapped[int] = mapped_column(
        Integer, ForeignKey("writer_documents.id", ondelete="CASCADE"), primary_key=True
    )

    # View ribbon toggles
    view_mode: Mapped[str] = mapped_column(String(16), nullable=False, default="standard")
    # standard | full_page | outline
    show_ruler: Mapped[bool] = mapped_column(Boolean, nullable=False, default=True)
    show_marks: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False)
    show_file_name: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False)
    eye_protection: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False)
    multiple_pages: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False)
    highlight_collab_colors: Mapped[bool] = mapped_column(Boolean, nullable=False, default=True)
    zoom_pct: Mapped[int] = mapped_column(Integer, nullable=False, default=100)

    sidebar_state_json: Mapped[str | None] = mapped_column(Text, nullable=True)
    cursor_json: Mapped[str | None] = mapped_column(Text, nullable=True)

    updated_at: Mapped[datetime] = mapped_column(
        DateTime, default=utcnow, onupdate=utcnow, nullable=False
    )

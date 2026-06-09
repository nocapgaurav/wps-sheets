"""writer_spell_check_runs — optional history of spell-check runs."""

from __future__ import annotations

from datetime import datetime

from sqlalchemy import DateTime, ForeignKey, Integer, String, Text
from sqlalchemy.orm import Mapped, mapped_column

from app.common.db.base import Base

from ._helpers import utcnow


class WriterSpellCheckRun(Base):
    __tablename__ = "writer_spell_check_runs"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    document_id: Mapped[int] = mapped_column(
        Integer, ForeignKey("writer_documents.id", ondelete="CASCADE"), nullable=False, index=True
    )
    language: Mapped[str] = mapped_column(String(16), nullable=False, default="en-US")
    ran_at: Mapped[datetime] = mapped_column(DateTime, default=utcnow, nullable=False)
    issues_json: Mapped[str | None] = mapped_column(Text, nullable=True)

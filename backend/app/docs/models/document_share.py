"""writer_document_shares — per-user / per-team sharing permissions."""

from __future__ import annotations

from datetime import datetime

from sqlalchemy import CheckConstraint, DateTime, ForeignKey, Index, Integer, String, text
from sqlalchemy.orm import Mapped, mapped_column

from app.common.db.base import Base

from ._helpers import utcnow


class WriterDocumentShare(Base):
    __tablename__ = "writer_document_shares"
    __table_args__ = (
        CheckConstraint(
            "(shared_with_user_id IS NOT NULL) <> (shared_with_team_id IS NOT NULL)",
            name="ck_writer_share_exactly_one_target",
        ),
        # Partial unique indexes — at most one share row per (doc, user) and per (doc, team).
        Index(
            "ux_writer_share_doc_user",
            "document_id",
            "shared_with_user_id",
            unique=True,
            sqlite_where=text("shared_with_user_id IS NOT NULL"),
            postgresql_where=text("shared_with_user_id IS NOT NULL"),
        ),
        Index(
            "ux_writer_share_doc_team",
            "document_id",
            "shared_with_team_id",
            unique=True,
            sqlite_where=text("shared_with_team_id IS NOT NULL"),
            postgresql_where=text("shared_with_team_id IS NOT NULL"),
        ),
    )

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    document_id: Mapped[int] = mapped_column(
        Integer, ForeignKey("writer_documents.id", ondelete="CASCADE"), nullable=False, index=True
    )
    shared_with_user_id: Mapped[int | None] = mapped_column(
        Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=True, index=True
    )
    shared_with_team_id: Mapped[int | None] = mapped_column(
        Integer, ForeignKey("teams.id", ondelete="CASCADE"), nullable=True, index=True
    )
    permission: Mapped[str] = mapped_column(String(32), nullable=False, default="view")
    # view | comment | edit | owner
    shared_by: Mapped[int | None] = mapped_column(
        Integer, ForeignKey("users.id", ondelete="SET NULL"), nullable=True
    )
    shared_at: Mapped[datetime] = mapped_column(DateTime, default=utcnow, nullable=False)

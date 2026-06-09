"""writer_documents — the top-level Writer document."""

from __future__ import annotations

from datetime import datetime

from sqlalchemy import BigInteger, Boolean, DateTime, ForeignKey, Integer, String, Text
from sqlalchemy.orm import Mapped, mapped_column

from app.common.db.base import Base

from ._helpers import utcnow


class WriterDocument(Base):
    __tablename__ = "writer_documents"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    owner_id: Mapped[int] = mapped_column(
        Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True
    )
    folder_id: Mapped[int | None] = mapped_column(
        Integer, ForeignKey("folders.id", ondelete="SET NULL"), nullable=True, index=True
    )
    team_id: Mapped[int | None] = mapped_column(
        Integer, ForeignKey("teams.id", ondelete="SET NULL"), nullable=True, index=True
    )
    template_id: Mapped[int | None] = mapped_column(
        Integer, ForeignKey("writer_templates.id", ondelete="SET NULL"), nullable=True
    )
    theme_id: Mapped[int | None] = mapped_column(
        Integer, ForeignKey("writer_themes.id", ondelete="SET NULL"), nullable=True
    )

    title: Mapped[str | None] = mapped_column(String(512), nullable=True)
    locale: Mapped[str] = mapped_column(String(10), nullable=False, default="en-US")

    # Optimistic-concurrency counter; bumped on every committed op
    version_counter: Mapped[int] = mapped_column(BigInteger, nullable=False, default=0)
    # Head of the OT op log. `use_alter=True` breaks the circular dependency
    # between writer_documents and writer_operations at table-creation time
    # (Alembic emits an ADD CONSTRAINT after both tables exist). SQLite ignores
    # DEFERRABLE so we rely on use_alter for portability.
    last_op_id: Mapped[int | None] = mapped_column(
        BigInteger,
        ForeignKey(
            "writer_operations.id",
            ondelete="SET NULL",
            use_alter=True,
            name="fk_writer_documents_last_op_id",
        ),
        nullable=True,
    )

    settings_json: Mapped[str | None] = mapped_column(Text, nullable=True)
    metadata_json: Mapped[str | None] = mapped_column("metadata", Text, nullable=True)

    # Review state
    protection_state: Mapped[str] = mapped_column(String(32), nullable=False, default="none")
    editing_mode: Mapped[str] = mapped_column(String(16), nullable=False, default="editing")
    spell_check_enabled: Mapped[bool] = mapped_column(Boolean, nullable=False, default=True)
    spell_check_language: Mapped[str | None] = mapped_column(String(16), nullable=True)
    track_changes_enabled: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False)
    track_changes_with_others: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False)
    revision_settings_json: Mapped[str | None] = mapped_column(Text, nullable=True)

    created_at: Mapped[datetime] = mapped_column(DateTime, default=utcnow, nullable=False)
    updated_at: Mapped[datetime] = mapped_column(
        DateTime, default=utcnow, onupdate=utcnow, nullable=False
    )
    last_accessed_at: Mapped[datetime | None] = mapped_column(DateTime, nullable=True)

    is_deleted: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False)
    deleted_at: Mapped[datetime | None] = mapped_column(DateTime, nullable=True)
    deleted_by: Mapped[int | None] = mapped_column(
        Integer, ForeignKey("users.id", ondelete="SET NULL"), nullable=True
    )

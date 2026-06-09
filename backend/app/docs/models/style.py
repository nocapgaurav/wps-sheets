"""writer_styles — named paragraph / character / table / list styles."""

from __future__ import annotations

from sqlalchemy import Boolean, ForeignKey, Integer, String, Text, UniqueConstraint
from sqlalchemy.orm import Mapped, mapped_column

from app.common.db.base import Base


class WriterStyle(Base):
    __tablename__ = "writer_styles"
    __table_args__ = (UniqueConstraint("document_id", "name", name="uq_writer_style_name"),)

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    document_id: Mapped[int] = mapped_column(
        Integer, ForeignKey("writer_documents.id", ondelete="CASCADE"), nullable=False, index=True
    )
    name: Mapped[str] = mapped_column(String(128), nullable=False)
    kind: Mapped[str] = mapped_column(String(16), nullable=False, default="paragraph")
    # paragraph | character | table | list
    based_on_id: Mapped[int | None] = mapped_column(
        Integer, ForeignKey("writer_styles.id", ondelete="SET NULL"), nullable=True
    )
    properties_json: Mapped[str | None] = mapped_column(Text, nullable=True)
    is_builtin: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False)

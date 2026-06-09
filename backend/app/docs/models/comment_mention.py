"""writer_comment_mentions — @-mentions inside comments."""

from __future__ import annotations

from sqlalchemy import CheckConstraint, ForeignKey, Integer, String, Text
from sqlalchemy.orm import Mapped, mapped_column

from app.common.db.base import Base


class WriterCommentMention(Base):
    __tablename__ = "writer_comment_mentions"
    __table_args__ = (
        CheckConstraint(
            "entity_type IN ('user', 'team')",
            name="ck_writer_comment_mention_entity_type",
        ),
    )

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    comment_id: Mapped[int] = mapped_column(
        Integer, ForeignKey("writer_comments.id", ondelete="CASCADE"), nullable=False, index=True
    )
    entity_type: Mapped[str] = mapped_column(String(32), nullable=False, default="user")
    # user | team (enforced by CHECK)
    entity_id: Mapped[int | None] = mapped_column(Integer, nullable=True)
    meta_json: Mapped[str | None] = mapped_column(Text, nullable=True)

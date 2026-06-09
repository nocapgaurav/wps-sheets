"""writer_operations — OT / CRDT op log driving real-time sync."""

from __future__ import annotations

from datetime import datetime

from sqlalchemy import (
    BigInteger,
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


class WriterOperation(Base):
    __tablename__ = "writer_operations"
    __table_args__ = (
        UniqueConstraint(
            "document_id",
            "author_id",
            "client_id",
            "client_seq",
            name="uq_writer_op_client_seq",
        ),
        Index("ix_writer_ops_doc_lamport", "document_id", "lamport_ts"),
    )

    id: Mapped[int] = mapped_column(BigInteger, primary_key=True, autoincrement=True)
    # FK column types match the referenced PKs (Integer), not BigInteger, so
    # FK creation succeeds on stricter DBs (e.g. PostgreSQL).
    document_id: Mapped[int] = mapped_column(
        Integer,
        ForeignKey("writer_documents.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    author_id: Mapped[int] = mapped_column(
        Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False
    )
    client_id: Mapped[str] = mapped_column(String(64), nullable=False)
    client_seq: Mapped[int] = mapped_column(BigInteger, nullable=False)
    parent_op_id: Mapped[int | None] = mapped_column(
        # writer_operations.id is BigInteger, so self-FK stays BigInteger.
        BigInteger, ForeignKey("writer_operations.id", ondelete="SET NULL"), nullable=True
    )

    op_type: Mapped[str] = mapped_column(String(32), nullable=False)
    target_block_id: Mapped[int | None] = mapped_column(
        Integer, ForeignKey("writer_blocks.id", ondelete="SET NULL"), nullable=True, index=True
    )
    target_path_json: Mapped[str | None] = mapped_column(Text, nullable=True)
    payload_json: Mapped[str] = mapped_column(Text, nullable=False)
    inverse_payload_json: Mapped[str | None] = mapped_column(Text, nullable=True)

    lamport_ts: Mapped[int] = mapped_column(BigInteger, nullable=False, default=0)
    created_at: Mapped[datetime] = mapped_column(DateTime, default=utcnow, nullable=False)
    applied_at: Mapped[datetime | None] = mapped_column(DateTime, nullable=True)

    superseded_by_op_id: Mapped[int | None] = mapped_column(
        BigInteger, ForeignKey("writer_operations.id", ondelete="SET NULL"), nullable=True
    )
    is_undone: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False)

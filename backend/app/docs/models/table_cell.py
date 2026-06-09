"""writer_table_cells — per-cell content for table blocks."""

from __future__ import annotations

from datetime import datetime

from sqlalchemy import CheckConstraint, DateTime, ForeignKey, Integer, Text, UniqueConstraint
from sqlalchemy.orm import Mapped, mapped_column

from app.common.db.base import Base

from ._helpers import utcnow


class WriterTableCell(Base):
    __tablename__ = "writer_table_cells"
    __table_args__ = (
        UniqueConstraint("block_id", "row_index", "col_index", name="uq_writer_table_cell"),
        CheckConstraint("row_index >= 0", name="ck_writer_cell_row_nonneg"),
        CheckConstraint("col_index >= 0", name="ck_writer_cell_col_nonneg"),
        CheckConstraint("row_span > 0", name="ck_writer_cell_row_span_positive"),
        CheckConstraint("col_span > 0", name="ck_writer_cell_col_span_positive"),
        # NB: overlap-of-merged-cells prevention requires Postgres ExcludeConstraint
        # (GIST + int4range), which SQLite does not support. Enforced in the
        # service layer instead.
    )

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    block_id: Mapped[int] = mapped_column(
        Integer, ForeignKey("writer_blocks.id", ondelete="CASCADE"), nullable=False, index=True
    )
    row_index: Mapped[int] = mapped_column(Integer, nullable=False)
    col_index: Mapped[int] = mapped_column(Integer, nullable=False)
    row_span: Mapped[int] = mapped_column(Integer, nullable=False, default=1)
    col_span: Mapped[int] = mapped_column(Integer, nullable=False, default=1)
    content_json: Mapped[str | None] = mapped_column(Text, nullable=True)
    style_json: Mapped[str | None] = mapped_column(Text, nullable=True)

    created_at: Mapped[datetime] = mapped_column(DateTime, default=utcnow, nullable=False)
    updated_at: Mapped[datetime] = mapped_column(
        DateTime, default=utcnow, onupdate=utcnow, nullable=False
    )

"""ORM models for the persisted AutoFilter state.

Two tables back the FE's filter pipeline:

  SheetsFilterRange   — 0..1 row per sheet. Captures the AutoFilter region
                  (header row + data rows) and the "include blank rows" flag.
  SheetsColumnFilter  — 0..N rows per sheet. One row per column with an active
                  "By Item" filter; ``allowed_values_json`` holds the string
                  list the popover wrote on OK.

Both are sheet-scoped and cascade on sheet delete.
"""

from __future__ import annotations

from datetime import datetime, timezone

from sqlalchemy import Boolean, DateTime, ForeignKey, Index, Integer, Text, UniqueConstraint
from sqlalchemy.orm import Mapped, mapped_column

from app.common.db.base import Base


def _utcnow() -> datetime:
    return datetime.now(timezone.utc).replace(tzinfo=None)


class SheetsFilterRange(Base):
    """One AutoFilter region per sheet (unique on sheet_id)."""

    __tablename__ = "sheets_filter_range"
    __table_args__ = (
        UniqueConstraint("sheet_id", name="uq_sheets_filter_range_sheet"),
        Index("ix_sheets_filter_range_sheet_id", "sheet_id"),
    )

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    sheet_id: Mapped[int] = mapped_column(
        Integer, ForeignKey("sheets_sheet.id", ondelete="CASCADE"), nullable=False
    )
    start_row: Mapped[int] = mapped_column(Integer, nullable=False)
    end_row: Mapped[int] = mapped_column(Integer, nullable=False)
    start_col: Mapped[int] = mapped_column(Integer, nullable=False)
    end_col: Mapped[int] = mapped_column(Integer, nullable=False)
    include_blank_rows: Mapped[bool] = mapped_column(
        Boolean, nullable=False, default=False
    )
    created_at: Mapped[datetime] = mapped_column(
        DateTime, nullable=False, default=_utcnow
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime, nullable=False, default=_utcnow, onupdate=_utcnow
    )


class SheetsColumnFilter(Base):
    """A single column's allowed-values list inside a sheet's AutoFilter."""

    __tablename__ = "sheets_column_filter"
    __table_args__ = (
        UniqueConstraint("sheet_id", "col_idx", name="uq_sheets_column_filter_sheet_col"),
        Index("ix_sheets_column_filter_sheet_id", "sheet_id"),
    )

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    sheet_id: Mapped[int] = mapped_column(
        Integer, ForeignKey("sheets_sheet.id", ondelete="CASCADE"), nullable=False
    )
    col_idx: Mapped[int] = mapped_column(Integer, nullable=False)
    # JSON-encoded string list. Stored as TEXT — same convention as
    # ``Cell.rich_runs``. Service is responsible for the encode/decode round-trip.
    # Empty list ("[]") when this column carries a "By Condition" filter instead.
    allowed_values_json: Mapped[str] = mapped_column(Text, nullable=False)
    # JSON-encoded "By Condition" filter (operator + value(s) + And/Or joiner +
    # optional second condition), or NULL for a plain "By Item" filter. The two
    # are mutually exclusive per column — a condition column re-evaluates each
    # row (rl_excel parity) rather than freezing a value snapshot.
    condition_json: Mapped[str | None] = mapped_column(Text, nullable=True)
    created_at: Mapped[datetime] = mapped_column(
        DateTime, nullable=False, default=_utcnow
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime, nullable=False, default=_utcnow, onupdate=_utcnow
    )

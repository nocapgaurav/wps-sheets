"""ORM model for ConditionalFormattingRule — per-sheet conditional formatting.

Storage shape: rule_type + operator + values(JSON text) + ranges(A1 text) +
format_style(JSON text) + priority + stop_if_true + enabled. Rules are
evaluated client-side in priority order; `format_style` uses the frontend
Cell-format keys (bg, fc, bl, it, ul, cl, dataBar, iconSet) so the grid can
overlay matches directly without a translation step.

Wire shape diverges: `values` and `format_style` are stored as TEXT but the
Pydantic Out schema exposes them as a parsed list / object — see
schemas/conditional_formatting_rule.py.

Rule types: "cellIs" (Highlight Cell Rules), "top10" (Top/Bottom/Average),
"dataBar", "colorScale", "iconSet", "formula".
"""

from __future__ import annotations

from datetime import datetime, timezone
from typing import TYPE_CHECKING

from sqlalchemy import (
    Boolean,
    DateTime,
    ForeignKey,
    Index,
    Integer,
    Text,
    text,
)
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.common.db.base import Base

if TYPE_CHECKING:
    from app.sheets.models.sheet import Sheet


def _utcnow() -> datetime:
    return datetime.now(timezone.utc).replace(tzinfo=None)


class ConditionalFormattingRule(Base):
    """A single conditional formatting rule scoped to one worksheet.

    Columns
    -------
    id            : surrogate PK
    sheet_id      : FK → sheets.id (CASCADE delete)
    rule_type     : "cellIs" | "top10" | "dataBar" | "colorScale" | "iconSet" | "formula"
    operator      : per-type operator, e.g. "greaterThan", "top", "dateOccurring" (nullable)
    values        : JSON-encoded list of comparison values, e.g. ["100"] / ["10","50"]
    ranges        : target range(s) in A1 notation, e.g. "A1:B10"
    format_style  : JSON-encoded format to apply on match (bg/fc/bl/it/ul/cl/dataBar/iconSet)
    priority      : evaluation order (lower = higher precedence)
    stop_if_true  : halt evaluation of lower-priority rules when this matches
    enabled       : whether the rule participates in evaluation
    """

    __tablename__ = "sheets_conditional_formatting_rules"

    __table_args__ = (
        Index("ix_sheets_cf_rules_sheet_id", "sheet_id"),
        Index("ix_sheets_cf_rules_sheet_priority", "sheet_id", "priority"),
    )

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    sheet_id: Mapped[int] = mapped_column(
        Integer,
        ForeignKey("sheets_sheet.id", ondelete="CASCADE"),
        nullable=False,
    )
    rule_type: Mapped[str] = mapped_column(Text, nullable=False)
    operator: Mapped[str | None] = mapped_column(Text, nullable=True)
    values: Mapped[str | None] = mapped_column(Text, nullable=True)
    ranges: Mapped[str] = mapped_column(Text, nullable=False)
    format_style: Mapped[str] = mapped_column(Text, nullable=False, server_default=text("'{}'"))
    priority: Mapped[int] = mapped_column(Integer, nullable=False, server_default=text("1"))
    stop_if_true: Mapped[bool] = mapped_column(
        Boolean, nullable=False, server_default=text("0")
    )
    enabled: Mapped[bool] = mapped_column(
        Boolean, nullable=False, server_default=text("1")
    )

    created_at: Mapped[datetime] = mapped_column(
        DateTime, nullable=False, default=_utcnow
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime, nullable=False, default=_utcnow, onupdate=_utcnow
    )

    # Relationships
    sheet: Mapped[Sheet] = relationship(
        "Sheet", back_populates="conditional_formatting_rules"
    )

    def __repr__(self) -> str:  # pragma: no cover - debug aid
        return (
            f"<ConditionalFormattingRule(id={self.id}, sheet_id={self.sheet_id}, "
            f"type={self.rule_type!r}, op={self.operator!r}, priority={self.priority})>"
        )

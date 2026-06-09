"""ORM model for CellChangeLog — append-only audit log of cell mutations.

Used by the View ribbon's "Recent Changes" submenu (Recent Changes to The
Cell / Changes of Today / Changes in 3 Days / Changes in 7 Days).

Hook points (cell_service):
  - patch_cells  → "update" rows for every changed (row, col)
  - clear_cells  → "clear"  rows
  - format_cells → not logged (format-only is non-essential for history MVP)
"""

from __future__ import annotations

from datetime import datetime, timezone
from typing import TYPE_CHECKING, Optional

from sqlalchemy import DateTime, ForeignKey, Index, Integer, String, Text
from sqlalchemy.orm import Mapped, mapped_column

from app.common.db.base import Base

if TYPE_CHECKING:
    pass


def _utcnow() -> datetime:
    return datetime.now(timezone.utc).replace(tzinfo=None)


class CellChangeLog(Base):
    """Append-only record of a single cell mutation.

    Fields
    ------
    sheet_id     : FK -> sheets_sheet
    row, col     : 1-based cell location
    prev_value   : stringified value BEFORE the change (NULL = was blank)
    new_value    : stringified value AFTER  the change (NULL = cleared)
    prev_formula : formula BEFORE
    new_formula  : formula AFTER
    action       : 'update' | 'clear' | 'create'
    user_id      : actor; FK -> users
    created_at   : timestamp
    """

    __tablename__ = "sheets_cell_change_log"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    sheet_id: Mapped[int] = mapped_column(
        Integer,
        ForeignKey("sheets_sheet.id", ondelete="CASCADE"),
        nullable=False,
    )
    row: Mapped[int] = mapped_column(Integer, nullable=False)
    col: Mapped[int] = mapped_column(Integer, nullable=False)
    prev_value: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    new_value: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    prev_formula: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    new_formula: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    action: Mapped[str] = mapped_column(String(16), nullable=False)
    # Actor. Plain int (no ForeignKey to launcher `users`) — sheets-silo
    # convention, same as Workbook.owner_user_id.
    user_id: Mapped[int] = mapped_column(Integer, nullable=False, index=True)
    created_at: Mapped[datetime] = mapped_column(
        DateTime, nullable=False, default=_utcnow
    )

    __table_args__ = (
        Index("ix_sheets_cell_change_log_sheet_time", "sheet_id", "created_at"),
        Index(
            "ix_sheets_cell_change_log_cell",
            "sheet_id",
            "row",
            "col",
            "created_at",
        ),
    )

    def __repr__(self) -> str:  # pragma: no cover
        return (
            f"<CellChangeLog id={self.id} sheet={self.sheet_id} "
            f"cell=({self.row},{self.col}) action={self.action}>"
        )

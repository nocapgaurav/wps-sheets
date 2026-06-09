"""ORM model for Comment — cell-anchored comment threads.

MVP: single-cell comments. row_end/col_end + parent_comment_id columns are
present for forward compatibility (ranged comments + reply threading) but
neither feature is wired into the API/UI yet.

Adapted from rl_ms_excel_scratch/backend/app/models/comment.py, reshaped for
the sheets_* table naming convention and integer FK ids.
"""

from __future__ import annotations

from datetime import datetime, timezone
from typing import TYPE_CHECKING, Optional

from sqlalchemy import Boolean, DateTime, ForeignKey, Index, Integer, String, Text
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.common.db.base import Base

if TYPE_CHECKING:
    from app.sheets.models.sheet import Sheet
    from app.sheets.models.workbook import Workbook


def _utcnow() -> datetime:
    return datetime.now(timezone.utc).replace(tzinfo=None)


class Comment(Base):
    """Cell-attached comment. Single cell for MVP; range fields reserved.

    Fields
    ------
    workbook_id  : owning workbook (denormalised so workbook-wide queries are O(1))
    sheet_id     : owning sheet
    user_id      : author (FK users.id)
    row_start    : 1-based row of the anchor cell
    col_start    : 1-based column of the anchor cell (A=1)
    row_end      : reserved for ranged comments (NULL = single cell)
    col_end      : reserved for ranged comments (NULL = single cell)
    content      : comment text (markdown not parsed)
    is_resolved  : resolved-thread flag
    parent_comment_id : reserved for reply threading; NULL = top-level

    Note: A1-style cell_ref ("B3", "C5:D7") is NOT stored as a column — the
    service computes it from row_start/col_start on read (Per the repo's
    "compute derived data on read" convention used by Cell, PageSetup, etc.).
    """

    __tablename__ = "sheets_comment"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    workbook_id: Mapped[int] = mapped_column(
        Integer,
        ForeignKey("sheets_workbook.id", ondelete="CASCADE"),
        nullable=False,
    )
    sheet_id: Mapped[int] = mapped_column(
        Integer,
        ForeignKey("sheets_sheet.id", ondelete="CASCADE"),
        nullable=False,
    )
    # Author. Plain int (no ForeignKey to the launcher `users` table) —
    # matches the sheets-silo convention used by Workbook.owner_user_id; the
    # users table isn't always in this silo's SQLAlchemy metadata.
    user_id: Mapped[int] = mapped_column(Integer, nullable=False, index=True)

    row_start: Mapped[int] = mapped_column(Integer, nullable=False)
    col_start: Mapped[int] = mapped_column(Integer, nullable=False)
    row_end: Mapped[Optional[int]] = mapped_column(Integer, nullable=True)
    col_end: Mapped[Optional[int]] = mapped_column(Integer, nullable=True)

    content: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    is_resolved: Mapped[bool] = mapped_column(
        Boolean, nullable=False, default=False
    )

    # Hex color of the cell's comment indicator (the marker triangle). NULL →
    # the FE default. Set via the thread's "Change Indicator Color" action.
    color: Mapped[Optional[str]] = mapped_column(String(16), nullable=True)

    parent_comment_id: Mapped[Optional[int]] = mapped_column(
        Integer,
        ForeignKey("sheets_comment.id", ondelete="CASCADE"),
        nullable=True,
    )

    created_at: Mapped[datetime] = mapped_column(
        DateTime, nullable=False, default=_utcnow
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime, nullable=False, default=_utcnow, onupdate=_utcnow
    )

    # Relationships
    workbook: Mapped[Workbook] = relationship("Workbook", back_populates="comments")
    sheet: Mapped[Sheet] = relationship("Sheet", back_populates="comments")

    __table_args__ = (
        # Composite (… , created_at) so the list queries — filter by sheet /
        # workbook, ORDER BY created_at — are fully index-covered (no sort step).
        Index("ix_sheets_comment_sheet_time", "sheet_id", "created_at"),
        Index("ix_sheets_comment_workbook_time", "workbook_id", "created_at"),
        Index("ix_sheets_comment_cell", "sheet_id", "row_start", "col_start"),
        Index("ix_sheets_comment_parent", "parent_comment_id"),
    )

    def __repr__(self) -> str:  # pragma: no cover
        # `cell_ref` is computed on read in comment_service, not stored on the
        # model — use the persisted coordinates instead so repr() never raises.
        return (
            f"<Comment id={self.id} "
            f"row={self.row_start} col={self.col_start}>"
        )

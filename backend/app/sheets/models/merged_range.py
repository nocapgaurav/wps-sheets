"""ORM model for MergedRange — a rectangular merge span within a Sheet.

Storage shape: top/left/bottom/right as 1-based integers.
Wire shape mirrors storage 1:1 for this entity.
"""

from __future__ import annotations

from typing import TYPE_CHECKING

from sqlalchemy import ForeignKey, Index, Integer
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.common.db.base import Base

if TYPE_CHECKING:
    from app.sheets.models.sheet import Sheet


class MergedRange(Base):
    """A rectangular block of merged cells on a worksheet.

    Columns
    -------
    id         : surrogate PK
    sheet_id   : FK → sheets.id
    top_row    : 1-based top boundary (inclusive)
    left_col   : 1-based left boundary (inclusive)
    bottom_row : 1-based bottom boundary (inclusive)
    right_col  : 1-based right boundary (inclusive)

    Indexes
    -------
    ix_merged_ranges_sheet_id — fast lookup of all merges for a given sheet.
    """

    __tablename__ = "sheets_merged_range"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    sheet_id: Mapped[int] = mapped_column(
        Integer,
        ForeignKey("sheets_sheet.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    top_row: Mapped[int] = mapped_column(Integer, nullable=False)
    left_col: Mapped[int] = mapped_column(Integer, nullable=False)
    bottom_row: Mapped[int] = mapped_column(Integer, nullable=False)
    right_col: Mapped[int] = mapped_column(Integer, nullable=False)

    # Relationships
    sheet: Mapped[Sheet] = relationship("Sheet", back_populates="merged_ranges")


# Named index for explicit reference in the migration
_idx_merged_ranges_sheet_id = Index(
    "ix_sheets_merged_range_sheet_id",
    MergedRange.__table__.c.sheet_id,
)

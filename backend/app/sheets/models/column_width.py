"""ORM model for ColumnWidth — per-column width/visibility override on a sheet.

Storage shape: sheet_id FK + col_index + width_px + hidden flag.
Wire shape mirrors storage 1:1 for this entity.
"""

from __future__ import annotations

from typing import TYPE_CHECKING

from sqlalchemy import Boolean, ForeignKey, Index, Integer, UniqueConstraint, text
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.common.db.base import Base

if TYPE_CHECKING:
    from app.sheets.models.sheet import Sheet


class ColumnWidth(Base):
    """Per-column geometry override for a single worksheet.

    Columns
    -------
    id         : surrogate PK
    sheet_id   : FK → sheets.id (CASCADE delete)
    col_index  : 0-based column index
    width_px   : column width in pixels
    hidden     : whether the column is hidden
    """

    __tablename__ = "sheets_column_width"

    __table_args__ = (
        UniqueConstraint("sheet_id", "col_index", name="uq_column_widths_sheet_col"),
        Index("ix_sheets_column_width_sheet_id_col_index", "sheet_id", "col_index"),
    )

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    sheet_id: Mapped[int] = mapped_column(
        Integer,
        ForeignKey("sheets_sheet.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    col_index: Mapped[int] = mapped_column(Integer, nullable=False)
    width_px: Mapped[int] = mapped_column(Integer, nullable=False, server_default=text("96"))
    hidden: Mapped[bool] = mapped_column(
        Boolean, nullable=False, server_default=text("0")
    )

    # Relationships
    sheet: Mapped[Sheet] = relationship("Sheet", back_populates="column_widths")

"""ORM model for RowHeight — per-row height/visibility override on a sheet.

Storage shape: sheet_id FK + row_index + height_px + hidden flag.
Wire shape mirrors storage 1:1 for this entity.
"""

from __future__ import annotations

from typing import TYPE_CHECKING

from sqlalchemy import Boolean, ForeignKey, Index, Integer, UniqueConstraint, text
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.common.db.base import Base

if TYPE_CHECKING:
    from app.sheets.models.sheet import Sheet


class RowHeight(Base):
    """Per-row geometry override for a single worksheet.

    Columns
    -------
    id         : surrogate PK
    sheet_id   : FK → sheets.id (CASCADE delete)
    row_index  : 0-based row index
    height_px  : row height in pixels
    hidden     : whether the row is hidden
    """

    __tablename__ = "sheets_row_height"

    __table_args__ = (
        UniqueConstraint("sheet_id", "row_index", name="uq_row_heights_sheet_row"),
        Index("ix_sheets_row_height_sheet_id_row_index", "sheet_id", "row_index"),
    )

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    sheet_id: Mapped[int] = mapped_column(
        Integer,
        ForeignKey("sheets_sheet.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    row_index: Mapped[int] = mapped_column(Integer, nullable=False)
    height_px: Mapped[int] = mapped_column(Integer, nullable=False, server_default=text("20"))
    hidden: Mapped[bool] = mapped_column(
        Boolean, nullable=False, server_default=text("0")
    )

    # Relationships
    sheet: Mapped[Sheet] = relationship("Sheet", back_populates="row_heights")

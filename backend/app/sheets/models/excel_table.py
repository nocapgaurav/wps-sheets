"""ORM model for ExcelTable — a structured table range within a sheet.

Storage shape: sheet_id FK + display/formatting flags.
Wire shape mirrors storage 1:1 for this entity.
"""

from __future__ import annotations

from typing import TYPE_CHECKING

from sqlalchemy import Boolean, ForeignKey, Index, Integer, String, text
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.common.db.base import Base

if TYPE_CHECKING:
    from app.sheets.models.excel_table_column import ExcelTableColumn
    from app.sheets.models.sheet import Sheet


class ExcelTable(Base):
    """A structured table (like Excel's ListObject / WPS Table) anchored to a sheet.

    Columns
    -------
    id                  : surrogate PK
    sheet_id            : FK → sheets.id (CASCADE delete)
    name                : unique table name within the workbook, e.g. "Table1"
    range_a1            : A1-notation range covering the full table, e.g. "A1:E10"
    style_name          : WPS/Excel table style token, e.g. "TableStyleMedium2"
    show_header_row     : display the header row
    show_totals_row     : display the totals row
    show_first_column   : apply first-column highlight style
    show_last_column    : apply last-column highlight style
    show_row_stripes    : banded row shading
    show_column_stripes : banded column shading
    header_row_count    : number of header rows (almost always 1)
    totals_row_count    : number of totals rows (0 or 1)
    auto_filter_enabled : whether auto-filter dropdowns are active
    """

    __tablename__ = "sheets_excel_table"

    __table_args__ = (
        Index("ix_sheets_excel_table_sheet_id", "sheet_id"),
        Index("ix_sheets_excel_table_name", "name"),
    )

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    sheet_id: Mapped[int] = mapped_column(
        Integer,
        ForeignKey("sheets_sheet.id", ondelete="CASCADE"),
        nullable=False,
    )
    name: Mapped[str] = mapped_column(String(255), nullable=False)
    range_a1: Mapped[str] = mapped_column(String(255), nullable=False)
    style_name: Mapped[str] = mapped_column(
        String(128), nullable=False, server_default=text("'TableStyleMedium2'")
    )

    # Display toggles
    show_header_row: Mapped[bool] = mapped_column(
        Boolean, nullable=False, server_default=text("1")
    )
    show_totals_row: Mapped[bool] = mapped_column(
        Boolean, nullable=False, server_default=text("0")
    )
    show_first_column: Mapped[bool] = mapped_column(
        Boolean, nullable=False, server_default=text("0")
    )
    show_last_column: Mapped[bool] = mapped_column(
        Boolean, nullable=False, server_default=text("0")
    )
    show_row_stripes: Mapped[bool] = mapped_column(
        Boolean, nullable=False, server_default=text("1")
    )
    show_column_stripes: Mapped[bool] = mapped_column(
        Boolean, nullable=False, server_default=text("0")
    )

    # Row counts
    header_row_count: Mapped[int] = mapped_column(
        Integer, nullable=False, server_default=text("1")
    )
    totals_row_count: Mapped[int] = mapped_column(
        Integer, nullable=False, server_default=text("0")
    )

    # Auto-filter
    auto_filter_enabled: Mapped[bool] = mapped_column(
        Boolean, nullable=False, server_default=text("1")
    )

    # Relationships
    sheet: Mapped[Sheet] = relationship("Sheet", back_populates="excel_tables")
    columns: Mapped[list[ExcelTableColumn]] = relationship(
        "ExcelTableColumn", back_populates="table", cascade="all, delete-orphan"
    )

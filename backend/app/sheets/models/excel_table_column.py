"""ORM model for ExcelTableColumn — one column definition within an ExcelTable.

Storage shape: table_id FK + col_index + per-column labels/functions + optional
  dxf FK refs into cell_formats (ON DELETE SET NULL).
Wire shape mirrors storage 1:1; totals_function is stored as plain str.
"""

from __future__ import annotations

from typing import TYPE_CHECKING, Optional

from sqlalchemy import ForeignKey, Index, Integer, String, Text
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.common.db.base import Base

if TYPE_CHECKING:
    from app.sheets.models.cell_format import CellFormat
    from app.sheets.models.excel_table import ExcelTable


class ExcelTableColumn(Base):
    """A single column definition inside an ExcelTable.

    Columns
    -------
    id                   : surrogate PK
    table_id             : FK → excel_tables.id (CASCADE delete)
    col_index            : 0-based position of this column within the table
    name                 : column header label
    totals_label         : label displayed in the totals row (nullable)
    totals_function      : aggregate function key — one of:
                           "none" | "sum" | "average" | "count" | "max" |
                           "min" | "stdev" | "var" | "custom"
    totals_custom_formula: formula string used when totals_function="custom" (nullable)
    data_dxf_id          : FK → cell_formats.id — body-cell differential format (nullable)
    header_dxf_id        : FK → cell_formats.id — header-cell differential format (nullable)

    Design note
    -----------
    totals_function is stored as a plain str (not an enum column) so that the
    DB remains forward-compatible with additional function keys.  Validation is
    enforced at the Pydantic layer (see schemas/excel_table_column.py).
    """

    __tablename__ = "sheets_excel_table_column"

    __table_args__ = (
        Index("ix_sheets_excel_table_column_table_id_col_index", "table_id", "col_index"),
    )

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    table_id: Mapped[int] = mapped_column(
        Integer,
        ForeignKey("sheets_excel_table.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    col_index: Mapped[int] = mapped_column(Integer, nullable=False)
    name: Mapped[str] = mapped_column(String(255), nullable=False)

    # Totals row
    totals_label: Mapped[Optional[str]] = mapped_column(String(255), nullable=True)
    totals_function: Mapped[str] = mapped_column(
        String(32), nullable=False, server_default="'none'"
    )
    totals_custom_formula: Mapped[Optional[str]] = mapped_column(Text, nullable=True)

    # Differential format references (ON DELETE SET NULL — format deletion
    # should not cascade-delete the column definition)
    data_dxf_id: Mapped[Optional[int]] = mapped_column(
        Integer,
        ForeignKey("sheets_cell_format.id", ondelete="SET NULL"),
        nullable=True,
    )
    header_dxf_id: Mapped[Optional[int]] = mapped_column(
        Integer,
        ForeignKey("sheets_cell_format.id", ondelete="SET NULL"),
        nullable=True,
    )

    # Relationships
    table: Mapped[ExcelTable] = relationship("ExcelTable", back_populates="columns")
    data_dxf: Mapped[Optional[CellFormat]] = relationship(
        "CellFormat",
        foreign_keys=[data_dxf_id],
    )
    header_dxf: Mapped[Optional[CellFormat]] = relationship(
        "CellFormat",
        foreign_keys=[header_dxf_id],
    )

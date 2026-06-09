"""ORM model for Cell — one grid cell within a Sheet.

Storage shape: row/col as integers, value/formula/computed_value as TEXT.
Wire shape diverges: `value` is typed at read-time by `data_type`
(str | int | float | bool | None) — see schemas/cell.py.

The Chart / PivotTable entities (not in this batch) follow the same pattern:
their `series_json` / `rows_json` etc. are stored as TEXT but the wire shape
would expose them as parsed list/dict — handled via Pydantic model_validator.
"""

from __future__ import annotations

from typing import TYPE_CHECKING, Optional

from sqlalchemy import ForeignKey, Index, Integer, String, Text, UniqueConstraint
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.common.db.base import Base

if TYPE_CHECKING:
    from app.sheets.models.cell_format import CellFormat
    from app.sheets.models.sheet import Sheet


class Cell(Base):
    """A single data cell in a worksheet grid.

    Columns
    -------
    id             : surrogate PK
    sheet_id       : FK → sheets.id
    row            : 1-based row index
    col            : 1-based column index (A=1, B=2, …)
    value          : raw user input as UTF-8 string; may be empty string
    formula        : formula string if the cell contains one, e.g. "=SUM(A1:A10)"
    data_type      : logical type tag used to cast `value` on read:
                     "text"|"number"|"date"|"boolean"|"error"|"blank"
    computed_value : server-side cached evaluation result (nullable)
    format_id      : FK → cell_formats.id (nullable; NULL ⟹ default format)

    Indexes
    -------
    UNIQUE (sheet_id, row, col) — spec mandates this composite unique key.
    """

    __tablename__ = "sheets_cell"

    __table_args__ = (
        UniqueConstraint("sheet_id", "row", "col", name="uq_cells_sheet_row_col"),
        Index("ix_sheets_cell_sheet_id_row_col", "sheet_id", "row", "col"),
    )

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    sheet_id: Mapped[int] = mapped_column(
        Integer, ForeignKey("sheets_sheet.id", ondelete="CASCADE"), nullable=False
    )
    row: Mapped[int] = mapped_column(Integer, nullable=False)
    col: Mapped[int] = mapped_column(Integer, nullable=False)

    # Storage: always TEXT; wire-shape casting is Pydantic's responsibility.
    value: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    formula: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    data_type: Mapped[str] = mapped_column(
        String(16), nullable=False, server_default="blank"
    )
    computed_value: Mapped[Optional[str]] = mapped_column(Text, nullable=True)

    format_id: Mapped[Optional[int]] = mapped_column(
        Integer, ForeignKey("sheets_cell_format.id", ondelete="SET NULL"), nullable=True
    )

    # Optional rich-text runs (JSON array) for cells whose text mixes more than
    # one style — e.g. a different font applied only to the letters typed after a
    # change. NULL on plain single-style cells (the common, fast path). The plain
    # `value` always mirrors the concatenated run text so formulas/sort/search
    # keep working unchanged.
    rich_runs: Mapped[Optional[str]] = mapped_column(Text, nullable=True)

    # Relationships
    sheet: Mapped[Sheet] = relationship("Sheet", back_populates="cells")
    format: Mapped[Optional[CellFormat]] = relationship("CellFormat")

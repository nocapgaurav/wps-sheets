"""ORM model for Sheet — one tab inside a Workbook.

Storage shape: FK ids, view-state integers/bools.
Wire shape is handled in schemas/sheet.py.
"""

from __future__ import annotations

from typing import TYPE_CHECKING, Optional

from sqlalchemy import Boolean, ForeignKey, Index, Integer, String, text
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.common.db.base import Base

if TYPE_CHECKING:
    from app.sheets.models.cell import Cell
    from app.sheets.models.chart import Chart
    from app.sheets.models.checkbox import Checkbox
    from app.sheets.models.column_width import ColumnWidth
    from app.sheets.models.comment import Comment
    from app.sheets.models.conditional_formatting_rule import ConditionalFormattingRule
    from app.sheets.models.data_validation import SheetsDataValidation
    from app.sheets.models.excel_table import ExcelTable
    from app.sheets.models.hyperlink import Hyperlink
    from app.sheets.models.image import Image
    from app.sheets.models.local_file_embed import LocalFileEmbed
    from app.sheets.models.merged_range import MergedRange
    from app.sheets.models.page_setup import PageSetup
    from app.sheets.models.pivot_table import PivotTable
    from app.sheets.models.row_height import RowHeight
    from app.sheets.models.shape import Shape
    from app.sheets.models.workbook import Workbook


class Sheet(Base):
    """A single worksheet tab within a workbook.

    Columns
    -------
    id               : surrogate PK
    workbook_id      : FK → workbooks.id
    name             : user-visible tab label
    index            : 0-based position within the workbook (ordering)
    tab_color        : optional hex colour for the tab strip indicator
    hidden           : whether the sheet is hidden from the tab bar
    protected        : whether the sheet is globally write-protected
    view_zoom        : zoom level in percent (100 = 100 %)
    view_grid_lines  : show/hide grid lines in view
    view_headings    : show/hide row/column headers in view
    freeze_rows      : number of frozen rows from the top
    freeze_cols      : number of frozen columns from the left
    view_eye_protect : eye-protection (warm tint) mode toggle
    view_interlaced_color : interlaced-row tint colour (hex) or null when off
    view_highlight_color  : active-cell row/col highlight colour (hex) or null when off
    """

    __tablename__ = "sheets_sheet"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    workbook_id: Mapped[int] = mapped_column(
        Integer, ForeignKey("sheets_workbook.id", ondelete="CASCADE"), nullable=False, index=True
    )
    name: Mapped[str] = mapped_column(String(255), nullable=False)
    index: Mapped[int] = mapped_column(Integer, nullable=False, server_default=text("0"))
    tab_color: Mapped[Optional[str]] = mapped_column(String(16), nullable=True)
    hidden: Mapped[bool] = mapped_column(
        Boolean, nullable=False, server_default=text("0")
    )
    protected: Mapped[bool] = mapped_column(
        Boolean, nullable=False, server_default=text("0")
    )
    view_zoom: Mapped[int] = mapped_column(
        Integer, nullable=False, server_default=text("100")
    )
    view_grid_lines: Mapped[bool] = mapped_column(
        Boolean, nullable=False, server_default=text("1")
    )
    view_headings: Mapped[bool] = mapped_column(
        Boolean, nullable=False, server_default=text("1")
    )
    freeze_rows: Mapped[int] = mapped_column(
        Integer, nullable=False, server_default=text("0")
    )
    freeze_cols: Mapped[int] = mapped_column(
        Integer, nullable=False, server_default=text("0")
    )
    # "Freeze First Row/Column" treats the leading rows/cols as visually
    # clipped — they're collapsed to zero width/height so the next visible
    # row/col looks like the first. Persisted alongside freeze_rows/cols so
    # the layout survives reloads (without these, restoring just freeze_*
    # would change the layout semantics).
    clipped_rows: Mapped[int] = mapped_column(
        Integer, nullable=False, server_default=text("0")
    )
    clipped_cols: Mapped[int] = mapped_column(
        Integer, nullable=False, server_default=text("0")
    )
    view_eye_protect: Mapped[bool] = mapped_column(
        Boolean, nullable=False, server_default=text("0")
    )
    view_interlaced_color: Mapped[Optional[str]] = mapped_column(
        String(16), nullable=True
    )
    view_highlight_color: Mapped[Optional[str]] = mapped_column(
        String(16), nullable=True
    )
    # Sheet-wide "Standard Column Width" — the default width (px) applied to
    # every column that has no explicit per-column override in
    # sheets_column_width. Defaults to 70 (the historical FE constant) so
    # existing sheets render unchanged until a standard width is set.
    default_column_width_px: Mapped[int] = mapped_column(
        Integer, nullable=False, server_default=text("70")
    )

    # Relationships
    workbook: Mapped[Workbook] = relationship("Workbook", back_populates="sheets")
    cells: Mapped[list[Cell]] = relationship(
        "Cell", back_populates="sheet", cascade="all, delete-orphan"
    )
    merged_ranges: Mapped[list[MergedRange]] = relationship(
        "MergedRange", back_populates="sheet", cascade="all, delete-orphan"
    )
    shapes: Mapped[list[Shape]] = relationship(
        "Shape", back_populates="sheet", cascade="all, delete-orphan"
    )
    charts: Mapped[list[Chart]] = relationship(
        "Chart", back_populates="sheet", cascade="all, delete-orphan"
    )
    column_widths: Mapped[list[ColumnWidth]] = relationship(
        "ColumnWidth", back_populates="sheet", cascade="all, delete-orphan"
    )
    conditional_formatting_rules: Mapped[list[ConditionalFormattingRule]] = relationship(
        "ConditionalFormattingRule", back_populates="sheet", cascade="all, delete-orphan"
    )
    row_heights: Mapped[list[RowHeight]] = relationship(
        "RowHeight", back_populates="sheet", cascade="all, delete-orphan"
    )
    page_setup: Mapped[Optional[PageSetup]] = relationship(
        "PageSetup", back_populates="sheet", cascade="all, delete-orphan", uselist=False
    )
    excel_tables: Mapped[list[ExcelTable]] = relationship(
        "ExcelTable", back_populates="sheet", cascade="all, delete-orphan"
    )
    pivot_tables: Mapped[list[PivotTable]] = relationship(
        "PivotTable", back_populates="sheet", cascade="all, delete-orphan"
    )
    checkboxes: Mapped[list[Checkbox]] = relationship(
        "Checkbox", back_populates="sheet", cascade="all, delete-orphan"
    )
    local_file_embeds: Mapped[list[LocalFileEmbed]] = relationship(
        "LocalFileEmbed", back_populates="sheet", cascade="all, delete-orphan"
    )
    images: Mapped[list[Image]] = relationship(
        "Image", back_populates="sheet", cascade="all, delete-orphan"
    )
    hyperlinks: Mapped[list[Hyperlink]] = relationship(
        "Hyperlink", back_populates="sheet", cascade="all, delete-orphan"
    )
    data_validations: Mapped[list["SheetsDataValidation"]] = relationship(
        "SheetsDataValidation", back_populates="sheet", cascade="all, delete-orphan"
    )
    # Collaboration (from main-sheets): cell-anchored comments live on the sheet.
    comments: Mapped[list["Comment"]] = relationship(
        "Comment", back_populates="sheet", cascade="all, delete-orphan"
    )


# Composite index from spec.yaml: [workbook_id, index]
_idx_sheet_workbook_index = Index(
    "ix_sheets_sheet_workbook_id_index",
    Sheet.__table__.c.workbook_id,
    Sheet.__table__.c.index,
)

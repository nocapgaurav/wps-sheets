"""ORM model for PageSetup — print configuration for a single sheet.

Storage shape: one row per sheet (UNIQUE sheet_id), all print config columns.
Wire shape mirrors storage 1:1 for this entity.
"""

from __future__ import annotations

from typing import TYPE_CHECKING, Optional

from sqlalchemy import Boolean, ForeignKey, Integer, String, Text, UniqueConstraint, text
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.common.db.base import Base

if TYPE_CHECKING:
    from app.sheets.models.sheet import Sheet


class PageSetup(Base):
    """Print / page-layout configuration for one worksheet.

    One row per sheet (UNIQUE constraint on sheet_id).

    Columns
    -------
    id                 : surrogate PK
    sheet_id           : FK → sheets.id (CASCADE delete), UNIQUE
    paper_size         : "a4" | "letter" | "legal" | "a3" | …
    paper_width_mm     : custom paper width in mm (nullable when using named size)
    paper_height_mm    : custom paper height in mm (nullable when using named size)
    orientation        : "portrait" | "landscape"
    margin_*_mm        : page margins in millimetres (top/right/bottom/left/header/footer)
    header_left / header_center / header_right : header band text (nullable)
    footer_left / footer_center / footer_right : footer band text (nullable)
    print_area         : A1-notation range, e.g. "A1:F40" (nullable = full sheet)
    print_titles_rows  : row band to repeat, e.g. "1:2" (nullable)
    print_titles_cols  : col band to repeat, e.g. "A:B" (nullable)
    scale_percent      : print scale (10–400); 100 = 100 %
    fit_to_pages_wide  : fit-to-page horizontal (0 = auto)
    fit_to_pages_tall  : fit-to-page vertical (0 = auto)
    black_and_white    : force monochrome printing
    draft_quality      : draft-mode printing
    print_gridlines    : print cell grid lines
    print_headings     : print row/column headings
    """

    __tablename__ = "sheets_page_setup"

    __table_args__ = (
        UniqueConstraint("sheet_id", name="uq_page_setups_sheet_id"),
    )

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    sheet_id: Mapped[int] = mapped_column(
        Integer,
        ForeignKey("sheets_sheet.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )

    # Paper
    paper_size: Mapped[str] = mapped_column(
        String(32), nullable=False, server_default=text("'a4'")
    )
    paper_width_mm: Mapped[Optional[int]] = mapped_column(Integer, nullable=True)
    paper_height_mm: Mapped[Optional[int]] = mapped_column(Integer, nullable=True)
    orientation: Mapped[str] = mapped_column(
        String(16), nullable=False, server_default=text("'portrait'")
    )

    # Margins (millimetres)
    margin_top_mm: Mapped[int] = mapped_column(
        Integer, nullable=False, server_default=text("15")
    )
    margin_right_mm: Mapped[int] = mapped_column(
        Integer, nullable=False, server_default=text("15")
    )
    margin_bottom_mm: Mapped[int] = mapped_column(
        Integer, nullable=False, server_default=text("15")
    )
    margin_left_mm: Mapped[int] = mapped_column(
        Integer, nullable=False, server_default=text("15")
    )
    margin_header_mm: Mapped[int] = mapped_column(
        Integer, nullable=False, server_default=text("13")
    )
    margin_footer_mm: Mapped[int] = mapped_column(
        Integer, nullable=False, server_default=text("13")
    )

    # Header / footer bands
    header_left: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    header_center: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    header_right: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    footer_left: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    footer_center: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    footer_right: Mapped[Optional[str]] = mapped_column(Text, nullable=True)

    # Print range / repeat bands
    print_area: Mapped[Optional[str]] = mapped_column(String(255), nullable=True)
    print_titles_rows: Mapped[Optional[str]] = mapped_column(String(64), nullable=True)
    print_titles_cols: Mapped[Optional[str]] = mapped_column(String(64), nullable=True)

    # Scale / fit-to-page
    scale_percent: Mapped[int] = mapped_column(
        Integer, nullable=False, server_default=text("100")
    )
    fit_to_pages_wide: Mapped[int] = mapped_column(
        Integer, nullable=False, server_default=text("0")
    )
    fit_to_pages_tall: Mapped[int] = mapped_column(
        Integer, nullable=False, server_default=text("0")
    )

    # Print options
    black_and_white: Mapped[bool] = mapped_column(
        Boolean, nullable=False, server_default=text("0")
    )
    draft_quality: Mapped[bool] = mapped_column(
        Boolean, nullable=False, server_default=text("0")
    )
    print_gridlines: Mapped[bool] = mapped_column(
        Boolean, nullable=False, server_default=text("0")
    )
    print_headings: Mapped[bool] = mapped_column(
        Boolean, nullable=False, server_default=text("0")
    )

    # Relationships
    sheet: Mapped[Sheet] = relationship("Sheet", back_populates="page_setup")

"""ORM model for CellFormat — a reusable style record shared by many cells.

Storage shape: all style attributes as primitive columns.
Wire shape mirrors storage 1:1 for this entity (border fields stay as strings
on the wire; a future refactor could wrap them in a structured Border object
via a Pydantic computed_field — see schemas/cell_format.py for the comment).
"""

from __future__ import annotations

from typing import Optional

from sqlalchemy import Boolean, Integer, String, text
from sqlalchemy.orm import Mapped, mapped_column

from app.common.db.base import Base


class CellFormat(Base):
    """Immutable-ish style record referenced by one or many cells.

    Columns
    -------
    id                   : surrogate PK
    font_family          : font name, e.g. "Calibri"
    font_size            : point size, e.g. 11
    bold / italic / underline / strikethrough : boolean style flags
    text_color           : foreground hex, e.g. "#1F2329"
    fill_color           : background hex, e.g. "#FFFFFF"
    h_align              : horizontal alignment — "left" | "center" | "right"
    v_align              : vertical alignment   — "top"  | "middle" | "bottom"
    wrap                 : text-wrap enabled
    number_format        : format category key (see spec enum)
    number_format_pattern: custom pattern string, e.g. "#,##0.00"
    border_top / border_right / border_bottom / border_left :
                           border weight — "none"|"thin"|"medium"|"thick"|
                           "dashed"|"dotted"
    border_color         : single colour applied to all four borders (hex)

    Design note: border fields are stored as simple strings (storage shape).
    The wire shape in schemas/cell_format.py mirrors this directly.  If a
    structured Border object is needed later, add a Pydantic computed_field
    that builds it from the four columns without touching this model.
    """

    __tablename__ = "sheets_cell_format"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)

    # Font
    font_family: Mapped[Optional[str]] = mapped_column(String(128), nullable=True)
    font_size: Mapped[Optional[int]] = mapped_column(Integer, nullable=True)
    bold: Mapped[bool] = mapped_column(Boolean, nullable=False, server_default=text("0"))
    italic: Mapped[bool] = mapped_column(Boolean, nullable=False, server_default=text("0"))
    underline: Mapped[bool] = mapped_column(
        Boolean, nullable=False, server_default=text("0")
    )
    strikethrough: Mapped[bool] = mapped_column(
        Boolean, nullable=False, server_default=text("0")
    )

    # Colours
    text_color: Mapped[Optional[str]] = mapped_column(String(16), nullable=True)
    fill_color: Mapped[Optional[str]] = mapped_column(String(16), nullable=True)

    # Alignment
    h_align: Mapped[Optional[str]] = mapped_column(String(16), nullable=True)
    v_align: Mapped[Optional[str]] = mapped_column(String(16), nullable=True)
    wrap: Mapped[bool] = mapped_column(Boolean, nullable=False, server_default=text("0"))
    # Text-overflow mode (WPS Wrap dropdown): "overflow" | "wrap" | "truncate".
    # NULL → "overflow" (default). Kept in sync with `wrap` (wrap == mode=="wrap").
    text_overflow: Mapped[Optional[str]] = mapped_column(String(16), nullable=True)

    # Number format
    number_format: Mapped[Optional[str]] = mapped_column(String(32), nullable=True)
    number_format_pattern: Mapped[Optional[str]] = mapped_column(
        String(128), nullable=True
    )

    # Borders (storage: plain strings — see design note in docstring)
    border_top: Mapped[Optional[str]] = mapped_column(String(16), nullable=True)
    border_right: Mapped[Optional[str]] = mapped_column(String(16), nullable=True)
    border_bottom: Mapped[Optional[str]] = mapped_column(String(16), nullable=True)
    border_left: Mapped[Optional[str]] = mapped_column(String(16), nullable=True)
    # Single colour applied to every edge that has no per-edge override below.
    border_color: Mapped[Optional[str]] = mapped_column(String(16), nullable=True)
    # Optional per-edge colour overrides. A cell can therefore carry, e.g., a
    # coloured outer-frame edge AND a black inner gridline edge at once (used by
    # Format-as-Table styles). NULL → fall back to border_color, then #000000.
    border_color_top: Mapped[Optional[str]] = mapped_column(String(16), nullable=True)
    border_color_right: Mapped[Optional[str]] = mapped_column(String(16), nullable=True)
    border_color_bottom: Mapped[Optional[str]] = mapped_column(
        String(16), nullable=True
    )
    border_color_left: Mapped[Optional[str]] = mapped_column(String(16), nullable=True)

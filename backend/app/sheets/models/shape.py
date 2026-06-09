"""ORM model for Shape — an insert object anchored inside a Sheet.

Storage shape
-------------
- path_json   : TEXT (JSON-serialised SVG-style path data; present only for
                kind="freeform"; NULL otherwise).
- fill_color  : TEXT hex string (nullable for stroke-only shapes).
- stroke_color: TEXT hex string.
- text_color  : TEXT hex string (nullable).
- created_at / updated_at : DateTime; wire shape exposes as ISO-8601 via Pydantic.

Wire shape divergence
---------------------
path_json is kept as `str | None` on the wire (not parsed to list[dict]) to
avoid the overhead of a round-trip JSON parse on every read — callers that need
path data as a structure should json.loads() themselves.  This is intentional
(per spec contract: keep as str | None for now).
"""

from __future__ import annotations

from datetime import datetime
from typing import TYPE_CHECKING, Optional

from sqlalchemy import Boolean, DateTime, ForeignKey, Index, Integer, String, Text
from sqlalchemy import text as sa_text
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.common.db.base import Base

if TYPE_CHECKING:
    from app.sheets.models.sheet import Sheet


class Shape(Base):
    """A drawing object (rectangle, ellipse, arrow, freeform, etc.) placed on a Sheet.

    Columns
    -------
    id              : surrogate PK
    sheet_id        : FK → sheets.id (CASCADE delete)
    anchor_row      : 1-based row of the anchor cell
    anchor_col      : 1-based column of the anchor cell (A=1)
    offset_x_px     : sub-pixel x offset inside the anchor cell
    offset_y_px     : sub-pixel y offset inside the anchor cell
    width_px        : bounding-box width in pixels
    height_px       : bounding-box height in pixels
    kind            : shape variant — see spec.yaml for the full enum
    path_json       : JSON path data (freeform only); NULL otherwise
    fill_color      : hex fill colour (nullable for stroke-only shapes)
    fill_opacity    : 0..100, default 100
    stroke_color    : hex stroke colour
    stroke_width_px : stroke width in pixels
    stroke_style    : "solid" | "dashed" | "dotted"
    rotation_deg    : clockwise rotation in degrees (0..359)
    z_index         : stacking order within the sheet
    text            : optional in-shape label
    text_color      : hex text colour (nullable)
    font_family     : font family name (nullable)
    font_size       : font size in pt (nullable)
    font_bold       : bold flag
    font_italic     : italic flag
    text_align      : "left" | "center" | "right"
    created_at      : creation timestamp (server-side default)
    updated_at      : last-modified timestamp (server-side default)

    Indexes
    -------
    ix_shapes_sheet_id_z_index : composite on (sheet_id, z_index) — spec.yaml
    """

    __tablename__ = "sheets_shape"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)

    sheet_id: Mapped[int] = mapped_column(
        Integer,
        ForeignKey("sheets_sheet.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )

    # Anchor position
    anchor_row: Mapped[int] = mapped_column(Integer, nullable=False)
    anchor_col: Mapped[int] = mapped_column(Integer, nullable=False)
    offset_x_px: Mapped[int] = mapped_column(
        Integer, nullable=False, server_default=sa_text("0")
    )
    offset_y_px: Mapped[int] = mapped_column(
        Integer, nullable=False, server_default=sa_text("0")
    )

    # Dimensions
    width_px: Mapped[int] = mapped_column(Integer, nullable=False)
    height_px: Mapped[int] = mapped_column(Integer, nullable=False)

    # Shape kind + freeform path
    kind: Mapped[str] = mapped_column(String(64), nullable=False)
    path_json: Mapped[Optional[str]] = mapped_column(Text, nullable=True)

    # Fill
    fill_color: Mapped[Optional[str]] = mapped_column(String(16), nullable=True)
    fill_opacity: Mapped[int] = mapped_column(
        Integer, nullable=False, server_default=sa_text("100")
    )

    # Stroke
    stroke_color: Mapped[str] = mapped_column(String(16), nullable=False)
    stroke_width_px: Mapped[int] = mapped_column(Integer, nullable=False)
    stroke_style: Mapped[str] = mapped_column(
        String(16), nullable=False, server_default=sa_text("'solid'")
    )

    # Transform
    rotation_deg: Mapped[int] = mapped_column(
        Integer, nullable=False, server_default=sa_text("0")
    )
    z_index: Mapped[int] = mapped_column(
        Integer, nullable=False, server_default=sa_text("0")
    )

    # In-shape text
    text: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    text_color: Mapped[Optional[str]] = mapped_column(String(16), nullable=True)
    font_family: Mapped[Optional[str]] = mapped_column(String(128), nullable=True)
    font_size: Mapped[Optional[int]] = mapped_column(Integer, nullable=True)
    font_bold: Mapped[bool] = mapped_column(
        Boolean, nullable=False, server_default=sa_text("0")
    )
    font_italic: Mapped[bool] = mapped_column(
        Boolean, nullable=False, server_default=sa_text("0")
    )
    text_align: Mapped[Optional[str]] = mapped_column(String(16), nullable=True)

    # Timestamps
    created_at: Mapped[datetime] = mapped_column(
        DateTime, nullable=False, server_default=sa_text("CURRENT_TIMESTAMP")
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime, nullable=False, server_default=sa_text("CURRENT_TIMESTAMP")
    )

    # Relationships
    sheet: Mapped[Sheet] = relationship("Sheet", back_populates="shapes")


# Composite index from spec.yaml: [sheet_id, z_index]
_idx_shapes_sheet_id_z_index = Index(
    "ix_sheets_shape_sheet_id_z_index",
    Shape.__table__.c.sheet_id,
    Shape.__table__.c.z_index,
)

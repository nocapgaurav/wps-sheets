"""ORM model for Chart — a floating chart object anchored to a Sheet.

Storage shape
-------------
- chart_type    : TEXT — one of: column, line, pie, bar, area, scatter,
                  stock, radar, combination, sparkline (matches the Insert
                  ribbon chart families in the FE).
- chart_subtype : TEXT — variant within the family (e.g. clustered, stacked,
                  percentStacked, doughnut, scatterSmooth, etc.). Nullable
                  to allow default subtype per family.
- data_range    : TEXT — e.g. "Sheet1!A1:B10" or "A1:C3"; nullable.
- series_json   : TEXT (JSON-serialised list of {name, range, color?}).
                  Nullable; renderers fall back to numeric cells in viewport.
- z_index       : INTEGER stacking order within the sheet (defaults to 0).
- created_at / updated_at : DateTime; ISO-8601 on the wire.

Wire shape divergence
---------------------
series_json is kept as `str | None` on the wire — same pattern as
shape.path_json — to avoid forcing every read through json.loads().
"""

from __future__ import annotations

from datetime import datetime
from typing import TYPE_CHECKING, Optional

from sqlalchemy import DateTime, ForeignKey, Index, Integer, String, Text
from sqlalchemy import text as sa_text
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.common.db.base import Base

if TYPE_CHECKING:
    from app.sheets.models.sheet import Sheet


class Chart(Base):
    """A floating chart object placed on a Sheet.

    Columns
    -------
    id              : surrogate PK
    sheet_id        : FK → sheets_sheet.id (CASCADE delete)
    anchor_row      : 1-based row of the anchor cell
    anchor_col      : 1-based column of the anchor cell (A=1)
    offset_x_px     : sub-pixel x offset inside the anchor cell
    offset_y_px     : sub-pixel y offset inside the anchor cell
    width_px        : bounding-box width in pixels
    height_px       : bounding-box height in pixels
    chart_type      : family — column | line | pie | bar | area | scatter
                              | stock | radar | combination | sparkline
    chart_subtype   : variant within the family (nullable)
    title           : chart title (nullable)
    data_range      : A1-style range, e.g. "Sheet1!A1:B10" (nullable)
    series_json     : JSON-serialised list of series defs (nullable TEXT)
    z_index         : stacking order within the sheet
    created_at      : creation timestamp (server-side default)
    updated_at      : last-modified timestamp (server-side default)

    Indexes
    -------
    ix_sheets_chart_sheet_id_z_index : composite (sheet_id, z_index)
    """

    __tablename__ = "sheets_chart"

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

    # Chart family + variant
    chart_type: Mapped[str] = mapped_column(String(32), nullable=False)
    chart_subtype: Mapped[Optional[str]] = mapped_column(String(64), nullable=True)

    # Title + data wiring
    title: Mapped[Optional[str]] = mapped_column(String(255), nullable=True)
    data_range: Mapped[Optional[str]] = mapped_column(String(255), nullable=True)
    series_json: Mapped[Optional[str]] = mapped_column(Text, nullable=True)

    # Stacking
    z_index: Mapped[int] = mapped_column(
        Integer, nullable=False, server_default=sa_text("0")
    )

    # Timestamps
    created_at: Mapped[datetime] = mapped_column(
        DateTime, nullable=False, server_default=sa_text("CURRENT_TIMESTAMP")
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime, nullable=False, server_default=sa_text("CURRENT_TIMESTAMP")
    )

    # Relationship back to Sheet
    sheet: Mapped[Sheet] = relationship("Sheet", back_populates="charts")


_idx_sheets_chart_sheet_id_z_index = Index(
    "ix_sheets_chart_sheet_id_z_index",
    Chart.__table__.c.sheet_id,
    Chart.__table__.c.z_index,
)

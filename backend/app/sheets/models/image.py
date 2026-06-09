"""ORM model for Image — a picture inserted into a spreadsheet cell region.

Storage shape
-------------
- anchor_row  : Integer — 1-based row index of the top-left anchor cell.
- anchor_col  : Integer — 1-based column index of the top-left anchor cell.
- offset_x_px : Integer — px displacement from the anchor cell's top-left (drag).
- offset_y_px : Integer — px displacement from the anchor cell's top-left (drag).
- width_px    : Integer — rendered width in pixels.
- height_px   : Integer — rendered height in pixels.
- src_url     : String  — URL to the image source (remote or object-store blob).
- alt_text    : String  — accessibility alt text.

Wire shape divergence
---------------------
No denormalisation needed. The wire shape mirrors the storage shape 1:1.
No created_at / updated_at — spec.yaml does not list them for this entity.
"""

from __future__ import annotations

from typing import TYPE_CHECKING

from sqlalchemy import ForeignKey, Integer, String
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.common.db.base import Base

if TYPE_CHECKING:
    from app.sheets.models.sheet import Sheet


class Image(Base):
    """A picture inserted into a spreadsheet (Insert → Picture).

    Columns
    -------
    id          : surrogate PK
    sheet_id    : FK → sheets.id (CASCADE delete)
    anchor_row  : 1-based row index of the top-left anchor cell
    anchor_col  : 1-based column index of the top-left anchor cell
    width_px    : rendered width in pixels
    height_px   : rendered height in pixels
    src_url     : URL to the image source
    alt_text    : accessibility alt text

    Indexes
    -------
    ix_images_sheet_id : single-column index on sheet_id (FK fast-lookup)
    """

    __tablename__ = "sheets_image"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)

    sheet_id: Mapped[int] = mapped_column(
        Integer,
        ForeignKey("sheets_sheet.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )

    anchor_row: Mapped[int] = mapped_column(Integer, nullable=False)
    anchor_col: Mapped[int] = mapped_column(Integer, nullable=False)
    # Free-floating displacement (px) from the anchor cell's top-left. Lets a
    # "place over cells" image be dragged anywhere and stay there — it floats
    # over the grid rather than snapping back to the anchor cell.
    offset_x_px: Mapped[int] = mapped_column(
        Integer, nullable=False, server_default="0"
    )
    offset_y_px: Mapped[int] = mapped_column(
        Integer, nullable=False, server_default="0"
    )
    width_px: Mapped[int] = mapped_column(Integer, nullable=False)
    height_px: Mapped[int] = mapped_column(Integer, nullable=False)
    src_url: Mapped[str] = mapped_column(String(2048), nullable=False)
    alt_text: Mapped[str] = mapped_column(String(512), nullable=False, server_default="")

    # Relationships
    sheet: Mapped[Sheet] = relationship("Sheet", back_populates="images")

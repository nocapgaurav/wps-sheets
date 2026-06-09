"""ORM model for Hyperlink — a cell-level hyperlink insert object.

Storage shape
-------------
- url   : String — the target URL.
- label : String — the display label shown in the cell.

No timestamps per spec.yaml (Hyperlink entity lists no created_at / updated_at).

Wire shape divergence
---------------------
No denormalisation needed. The wire shape mirrors the storage shape 1:1.
"""

from __future__ import annotations

from typing import TYPE_CHECKING

from sqlalchemy import ForeignKey, Index, Integer, String
from sqlalchemy import text as sa_text
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.common.db.base import Base

if TYPE_CHECKING:
    from app.sheets.models.sheet import Sheet


class Hyperlink(Base):
    """A cell-level hyperlink (Insert → Link).

    Columns
    -------
    id        : surrogate PK
    sheet_id  : FK → sheets.id (CASCADE delete)
    row       : 1-based row index of the hyperlink cell
    col       : 1-based column index of the hyperlink cell
    url       : target URL
    label     : display label shown in the cell

    Indexes
    -------
    ix_hyperlinks_sheet_id          : on sheet_id (FK fast-lookup)
    ix_hyperlinks_sheet_id_row_col  : composite on (sheet_id, row, col) — cell-level lookup
    """

    __tablename__ = "sheets_hyperlink"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)

    sheet_id: Mapped[int] = mapped_column(
        Integer,
        ForeignKey("sheets_sheet.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )

    row: Mapped[int] = mapped_column(Integer, nullable=False)
    col: Mapped[int] = mapped_column(Integer, nullable=False)

    url: Mapped[str] = mapped_column(String(2048), nullable=False)
    label: Mapped[str] = mapped_column(
        String(512), nullable=False, server_default=sa_text("''")
    )

    # Relationships
    sheet: Mapped[Sheet] = relationship("Sheet", back_populates="hyperlinks")


# Composite unique index: one hyperlink per cell (sheet_id, row, col)
_idx_hyperlinks_sheet_id_row_col = Index(
    "ix_sheets_hyperlink_sheet_id_row_col",
    Hyperlink.__table__.c.sheet_id,
    Hyperlink.__table__.c.row,
    Hyperlink.__table__.c.col,
    unique=True,
)

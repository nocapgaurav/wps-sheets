"""ORM model for Checkbox — a cell-level boolean insert object.

Storage shape
-------------
- value      : Boolean (stored as INTEGER 0/1 in SQLite via SQLAlchemy Boolean).
- style      : String — 'default' | 'square' | 'circle'. No DB-level enum;
               stored as plain TEXT. Enforced at the Pydantic layer.
- created_at / updated_at : DateTime with CURRENT_TIMESTAMP server defaults.
               Wire shape exposes as ISO-8601 via Pydantic.

Wire shape divergence
---------------------
No denormalisation needed. The wire shape mirrors the storage shape 1:1,
except timestamps are serialised to ISO-8601 strings by Pydantic.
"""

from __future__ import annotations

from datetime import datetime
from typing import TYPE_CHECKING

from sqlalchemy import Boolean, DateTime, ForeignKey, Index, Integer, String
from sqlalchemy import text as sa_text
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.common.db.base import Base

if TYPE_CHECKING:
    from app.sheets.models.sheet import Sheet


class Checkbox(Base):
    """A cell that the user has converted into a checkbox (Insert → Checkbox).

    Columns
    -------
    id         : surrogate PK
    sheet_id   : FK → sheets.id (CASCADE delete)
    row        : 1-based row index of the checkbox cell
    col        : 1-based column index of the checkbox cell
    value      : checked (True) / unchecked (False) state
    style      : visual variant — 'default' | 'square' | 'circle'
    created_at : creation timestamp (server-side default)
    updated_at : last-modified timestamp (server-side default)

    Indexes
    -------
    ix_checkboxes_sheet_id          : on sheet_id (FK fast-lookup)
    ix_checkboxes_sheet_id_row_col  : composite on (sheet_id, row, col) — spec.yaml
    """

    __tablename__ = "sheets_checkbox"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)

    sheet_id: Mapped[int] = mapped_column(
        Integer,
        ForeignKey("sheets_sheet.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )

    row: Mapped[int] = mapped_column(Integer, nullable=False)
    col: Mapped[int] = mapped_column(Integer, nullable=False)

    value: Mapped[bool] = mapped_column(
        Boolean,
        nullable=False,
        server_default=sa_text("0"),
    )

    style: Mapped[str] = mapped_column(
        String(16),
        nullable=False,
        server_default=sa_text("'default'"),
    )

    created_at: Mapped[datetime] = mapped_column(
        DateTime,
        nullable=False,
        server_default=sa_text("CURRENT_TIMESTAMP"),
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime,
        nullable=False,
        server_default=sa_text("CURRENT_TIMESTAMP"),
    )

    # Relationships
    sheet: Mapped[Sheet] = relationship("Sheet", back_populates="checkboxes")


# Composite unique index: one checkbox per cell (sheet_id, row, col)
_idx_checkboxes_sheet_id_row_col = Index(
    "ix_sheets_checkbox_sheet_id_row_col",
    Checkbox.__table__.c.sheet_id,
    Checkbox.__table__.c.row,
    Checkbox.__table__.c.col,
    unique=True,
)

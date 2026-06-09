"""ORM model for LocalFileEmbed — a file attachment anchored to a cell.

Storage shape
-------------
- file_name            : String — user-visible filename.
- file_url             : String — URL to the stored file.
- file_size            : Integer — size in bytes.
- mime_type            : String — MIME type of the file (e.g. 'application/pdf').
- icon_url             : String — URL of the icon chip rendered in the grid.
- created_at           : DateTime with CURRENT_TIMESTAMP server default.
- created_by_user_id   : Integer FK to users.id — stored as plain int; no
                         cross-silo relationship object (per project convention).

Wire shape divergence
---------------------
No denormalisation needed. The wire shape mirrors the storage shape 1:1,
except created_at is serialised to ISO-8601 strings by Pydantic.
"""

from __future__ import annotations

from datetime import datetime
from typing import TYPE_CHECKING

from sqlalchemy import DateTime, ForeignKey, Index, Integer, String
from sqlalchemy import text as sa_text
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.common.db.base import Base

if TYPE_CHECKING:
    from app.sheets.models.sheet import Sheet


class LocalFileEmbed(Base):
    """A file attachment anchored to a spreadsheet cell (Insert → Local Files).

    Columns
    -------
    id                  : surrogate PK
    sheet_id            : FK → sheets.id (CASCADE delete)
    anchor_row          : 1-based row index of the anchor cell
    anchor_col          : 1-based column index of the anchor cell
    file_name           : user-visible filename (e.g. 'report.pdf')
    file_url            : URL to the stored file content
    file_size           : file size in bytes
    mime_type           : MIME type (e.g. 'application/pdf')
    icon_url            : URL for the icon chip rendered in the grid cell
    created_at          : creation timestamp (server-side default)
    created_by_user_id  : int FK to users.id — cross-silo, stored as plain int

    Indexes
    -------
    ix_local_file_embeds_sheet_id                     : on sheet_id (FK fast-lookup)
    ix_local_file_embeds_sheet_id_anchor_row_anchor_col : composite on
        (sheet_id, anchor_row, anchor_col) — spec.yaml
    """

    __tablename__ = "sheets_local_file_embed"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)

    sheet_id: Mapped[int] = mapped_column(
        Integer,
        ForeignKey("sheets_sheet.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )

    anchor_row: Mapped[int] = mapped_column(Integer, nullable=False)
    anchor_col: Mapped[int] = mapped_column(Integer, nullable=False)

    file_name: Mapped[str] = mapped_column(String(512), nullable=False)
    file_url: Mapped[str] = mapped_column(String(2048), nullable=False)
    file_size: Mapped[int] = mapped_column(Integer, nullable=False, server_default=sa_text("0"))
    mime_type: Mapped[str] = mapped_column(String(128), nullable=False, server_default=sa_text("''"))
    icon_url: Mapped[str] = mapped_column(String(2048), nullable=False, server_default=sa_text("''"))

    created_at: Mapped[datetime] = mapped_column(
        DateTime,
        nullable=False,
        server_default=sa_text("CURRENT_TIMESTAMP"),
    )

    # Cross-silo FK — stored as plain int, no ORM relationship object
    created_by_user_id: Mapped[int] = mapped_column(Integer, nullable=False)

    # Relationships
    sheet: Mapped[Sheet] = relationship("Sheet", back_populates="local_file_embeds")


# Composite index from spec.yaml: [sheet_id, anchor_row, anchor_col]
_idx_local_file_embeds_sheet_id_anchor_row_anchor_col = Index(
    "ix_sheets_local_file_embed_sheet_id_anchor_row_anchor_col",
    LocalFileEmbed.__table__.c.sheet_id,
    LocalFileEmbed.__table__.c.anchor_row,
    LocalFileEmbed.__table__.c.anchor_col,
)

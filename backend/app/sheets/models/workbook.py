"""ORM model for Workbook — a single spreadsheet file owned by a user.

Storage shape: FK ids, timestamps, flags.
Wire shape is handled in schemas/workbook.py.
"""

from __future__ import annotations

from datetime import datetime
from typing import TYPE_CHECKING, Optional

from sqlalchemy import Boolean, DateTime, Index, Integer, String, text
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.common.db.base import Base

if TYPE_CHECKING:
    from app.sheets.models.comment import Comment
    from app.sheets.models.dashboard import Dashboard
    from app.sheets.models.document_watermark import DocumentWatermark
    from app.sheets.models.share_link import ShareLink
    from app.sheets.models.sheet import Sheet


class Workbook(Base):
    """A WPS Sheets workbook (spreadsheet file).

    Columns
    -------
    id                : surrogate PK
    name              : user-visible file name (no extension)
    owner_user_id     : FK to the owning user; kept as plain int (no ORM User
                        model in this batch — User is seeded, not modelled yet)
    app_type          : always "et" for Sheets files
    thumbnail_url     : nullable CDN URL for the thumbnail image
    starred           : bookmarked / pinned flag
    is_template       : whether this workbook is a reusable template
    template_category : category string if is_template=True
    created_at        : row creation time
    updated_at        : last write time (application-managed)
    last_opened_at    : last time any user opened this file
    """

    __tablename__ = "sheets_workbook"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    # Public alphanumeric token used in the URL (/sheets/<slug>) so links don't
    # expose sequential numeric ids. Nullable for the migration backfill; every
    # row created after the migration gets one. The numeric id still resolves in
    # the GET endpoint for backward compatibility.
    slug: Mapped[Optional[str]] = mapped_column(
        String(16), nullable=True, unique=True, index=True
    )
    name: Mapped[str] = mapped_column(String(512), nullable=False)
    owner_user_id: Mapped[int] = mapped_column(Integer, nullable=False, index=True)
    app_type: Mapped[str] = mapped_column(
        String(8), nullable=False, server_default=text("'et'")
    )
    thumbnail_url: Mapped[Optional[str]] = mapped_column(String(1024), nullable=True)
    starred: Mapped[bool] = mapped_column(
        Boolean, nullable=False, server_default=text("0")
    )
    is_template: Mapped[bool] = mapped_column(
        Boolean, nullable=False, server_default=text("0")
    )
    template_category: Mapped[Optional[str]] = mapped_column(
        String(128), nullable=True
    )
    created_at: Mapped[datetime] = mapped_column(
        DateTime, nullable=False, server_default=text("CURRENT_TIMESTAMP")
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime,
        nullable=False,
        server_default=text("CURRENT_TIMESTAMP"),
    )
    last_opened_at: Mapped[Optional[datetime]] = mapped_column(
        DateTime, nullable=True
    )

    # Relationships
    sheets: Mapped[list[Sheet]] = relationship(
        "Sheet", back_populates="workbook", cascade="all, delete-orphan"
    )
    watermark: Mapped[Optional[DocumentWatermark]] = relationship(
        "DocumentWatermark",
        back_populates="workbook",
        uselist=False,
        cascade="all, delete-orphan",
    )
    dashboards: Mapped[list[Dashboard]] = relationship(
        "Dashboard", back_populates="workbook", cascade="all, delete-orphan"
    )
    comments: Mapped[list[Comment]] = relationship(
        "Comment", back_populates="workbook", cascade="all, delete-orphan"
    )
    share_link: Mapped[Optional[ShareLink]] = relationship(
        "ShareLink",
        back_populates="workbook",
        uselist=False,
        cascade="all, delete-orphan",
    )


# Composite index from spec.yaml: [owner_user_id, updated_at]
_idx_workbook_owner_updated = Index(
    "ix_sheets_sheet_workbook_owner_user_id_updated_at",
    Workbook.__table__.c.owner_user_id,
    Workbook.__table__.c.updated_at,
)

# Single-column index: [starred]
_idx_workbook_starred = Index(
    "ix_sheets_sheet_workbook_starred",
    Workbook.__table__.c.starred,
)

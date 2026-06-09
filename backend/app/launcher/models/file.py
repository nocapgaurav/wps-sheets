"""ORM model for user-uploaded files (Docs / Sheets / Slides).

The wire shape (`RoamingMeta` etc.) is a flat surface mirrored 1:1 from the
reference; the DB shape stays normalized. Mapping between the two happens in
the service layer.
"""

from __future__ import annotations

from datetime import datetime

from sqlalchemy import BigInteger, DateTime, Integer, String
from sqlalchemy.orm import Mapped, mapped_column

from app.common.db.base import Base


class File(Base):
    """A single user file. Replaces the static seed list in wps_service."""

    __tablename__ = "files"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)

    # Reference uses int IDs in the wire shape; we keep that.
    fileid: Mapped[int] = mapped_column(BigInteger, unique=True, index=True)

    name: Mapped[str] = mapped_column(String(512), index=True)
    app_type: Mapped[str] = mapped_column(String(16), index=True)  # et | wpp | wps | otl
    ext: Mapped[str] = mapped_column(String(16))                    # xlsx | docx | pptx
    size: Mapped[int] = mapped_column(Integer)                      # bytes
    sha1: Mapped[str] = mapped_column(String(64))

    # Grouping (mirrors reference's "groupid" + "file_src")
    groupid: Mapped[int] = mapped_column(BigInteger, index=True)
    file_src: Mapped[str] = mapped_column(String(64))               # "MyCloudDocuments"
    group_type: Mapped[str] = mapped_column(String(32))             # "special"

    # Ownership
    owner_id: Mapped[int] = mapped_column(BigInteger, index=True)
    owner_name: Mapped[str] = mapped_column(String(255))

    # Roaming meta
    roamingid: Mapped[str] = mapped_column(String(64), unique=True)
    operation: Mapped[str] = mapped_column(String(16), default="open")  # open|modify|create

    # mtime is the source of truth for "last modified" — stored as unix seconds
    # so the wire shape (ms) is a simple multiplication.
    mtime: Mapped[int] = mapped_column(BigInteger, index=True)

    created_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow)
    updated_at: Mapped[datetime] = mapped_column(
        DateTime, default=datetime.utcnow, onupdate=datetime.utcnow
    )

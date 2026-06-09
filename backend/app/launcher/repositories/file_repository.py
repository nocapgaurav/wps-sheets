"""Repository for the `files` table.

Pure DB access — no FastAPI, no business logic. Returns ORM rows or simple
scalars; mapping to wire shape happens in the service layer.
"""

from __future__ import annotations

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.launcher.models import File


def list_files(
    db: Session,
    *,
    app_types: list[str] | None = None,
    count: int = 20,
    offset: int = 0,
) -> list[File]:
    """List files, newest first. Optional app_type filter (et|wps|wpp|otl)."""
    stmt = select(File).order_by(File.mtime.desc())
    if app_types:
        stmt = stmt.where(File.app_type.in_(app_types))
    stmt = stmt.offset(offset).limit(count)
    return list(db.execute(stmt).scalars().all())


def count_files(db: Session, *, app_types: list[str] | None = None) -> int:
    from sqlalchemy import func

    stmt = select(func.count(File.id))
    if app_types:
        stmt = stmt.where(File.app_type.in_(app_types))
    return int(db.execute(stmt).scalar() or 0)


def get_file(db: Session, fileid: int) -> File | None:
    return db.execute(select(File).where(File.fileid == fileid)).scalar_one_or_none()

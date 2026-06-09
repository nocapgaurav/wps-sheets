"""Aggregate file listing — drives `/api/v5/roaming`.

Reads files from the DB (`files` table) via `file_repository`, maps each row
to the wire shape (`RoamingEntry`) that mirrors the reference exactly.
"""

from __future__ import annotations

import base64

from sqlalchemy.orm import Session

from app.launcher.models import File
from app.launcher.repositories import file_repository
from app.launcher.schemas.wps import (
    RoamingEntry,
    RoamingFile,
    RoamingMeta,
    RoamingResponse,
    RoamingUser,
)


def _to_entry(f: File) -> RoamingEntry:
    me = RoamingUser(corpid=0, id=f.owner_id, name=f.owner_name)
    return RoamingEntry(
        file=RoamingFile(
            creator=me,
            fileid=f.fileid,
            ftype="file",
            fver=1,
            groupid=f.groupid,
            modifier=me,
            mtime=f.mtime,
            parent_id=0,
            sha1=f.sha1,
            tagid=0,
            userid=f.owner_id,
        ),
        roaming=RoamingMeta(
            app_type=f.app_type,
            b64fname=base64.b64encode(f.name.encode()).decode(),
            collection_time=0,
            ctime=f.mtime + 5,
            current_device_id="PC",
            current_device_name="Mozilla/5.0 (Macintosh)",
            current_device_type="Browser",
            deleted=0,
            external="{}",
            file_ctime=f.mtime,
            file_src=f.file_src,
            file_src_type="private",
            fileid=str(f.fileid),
            group_source="yundoc",
            group_type=f.group_type,
            groupid=f.groupid,
            is_tmp=0,
            mtime=f.mtime * 1000 + 7,
            name=f.name,
            operation=f.operation,
            opv=388437428143,
            original_device_id="",
            original_device_name=f.file_src,
            original_device_type="CloudDocument",
            path="",
            roamingid=f.roamingid,
            size=f.size,
            status="ok",
            summary="",
            thumbnail="",
            userid=str(f.owner_id),
        ),
    )


def get_roaming(
    db: Session,
    *,
    count: int = 20,
    offset: int = 0,
    app_types: list[str] | None = None,
) -> RoamingResponse:
    rows = file_repository.list_files(
        db, app_types=app_types, count=count, offset=offset
    )
    return RoamingResponse(list=[_to_entry(r) for r in rows])

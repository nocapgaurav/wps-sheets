"""Aggregate recent-files endpoint — drives Quick Access on the home page."""

from __future__ import annotations

from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.launcher.api.deps import get_db
from app.launcher.schemas.wps import RoamingResponse
from app.launcher.services import files_service

router = APIRouter(tags=["files"])


@router.get(
    "/v5/roaming",
    response_model=RoamingResponse,
    summary="Recent files across all apps (mirrors in-drive.wps.com/api/v5/roaming).",
)
def get_roaming(
    count: int = 20,
    offset: int = 0,
    include: str | None = None,
    exts: str | None = None,
    max_mtime: int | None = None,
    intl_include_exts: str | None = None,
    db: Session = Depends(get_db),
) -> RoamingResponse:
    return files_service.get_roaming(db, count=count, offset=offset)

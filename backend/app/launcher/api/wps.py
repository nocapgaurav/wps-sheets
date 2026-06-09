"""Cross-cutting WPS-365 routes — user profile and sidebar menus.

Per-app file listings live in `api/docs.py`, `api/sheets.py`, `api/slides.py`.
Aggregate roaming lives in `api/files.py`.
"""

from __future__ import annotations

from fastapi import APIRouter

from app.launcher.schemas.wps import MenusResponse, UserInfoResponse
from app.launcher.services import wps_service

router = APIRouter(tags=["wps"])


@router.get(
    "/v3/userinfo",
    response_model=UserInfoResponse,
    summary="Current user profile (mirrors in-drive.wps.com/api/v3/userinfo).",
)
def get_userinfo() -> UserInfoResponse:
    return wps_service.get_user_info()


@router.get(
    "/docssvr/api/v1/user/menus",
    response_model=MenusResponse,
    summary="Left-sidebar menu items (mirrors saas-in.wps.com/docssvr/api/v1/user/menus).",
)
def get_user_menus() -> MenusResponse:
    return wps_service.get_menus()

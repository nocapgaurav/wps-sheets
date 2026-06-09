"""Service layer for cross-cutting WPS-365 data (user, menus).

Per-app file listings live in `docs_service`, `sheets_service`,
`slides_service`. Aggregate roaming lives in `files_service`.
HTTP-agnostic — routers translate to FastAPI responses.
"""

from __future__ import annotations

import base64
import time

from app.launcher.schemas.wps import (
    Menu,
    MenusResponse,
    UserInfoResponse,
    UserPrivilege,
    UserVipInfo,
)

# ---------------------------------------------------------------------------
# User
# ---------------------------------------------------------------------------
_USER_ID = 747887098
_USER_NAME = "Kushal Talati"
_USER_AVATAR = "https://avatar.qwps.com/avatar/" + base64.b64encode(
    _USER_NAME.encode()
).decode().rstrip("=")
_USER_REGTIME = 1779697955


def get_user_info() -> UserInfoResponse:
    return UserInfoResponse(
        avatar=_USER_AVATAR,
        curtime=int(time.time()),
        first_login=0,
        id=_USER_ID,
        is_company_account=False,
        is_plus=True,
        name=_USER_NAME,
        privilege=UserPrivilege(create_group=True, remain_group_num=10_000_000_000),
        regtime=_USER_REGTIME,
        roamingswitch=0,
        status="active",
        vipinfo=UserVipInfo(
            enabled=None,
            expire_time=2090740645,
            has_ad=1,
            memberid=10,
            name="注册用户",
        ),
        web_guide_versions=[],
    )


# ---------------------------------------------------------------------------
# Menus (left sidebar) — small fixed catalogue, not a per-user list
# ---------------------------------------------------------------------------
_MENUS: list[Menu] = [
    Menu(id=1, key="Home", pin_able=False, pin_state="pinned", type="permanent", weight=1),
    Menu(id=2, key="Drive", pin_able=False, pin_state="pinned", type="permanent", weight=2),
    Menu(id=14, key="BusinessTry", pin_able=False, pin_state="pinned", type="permanent", weight=3),
    Menu(id=4, key="Apps", pin_able=False, pin_state="pinned", type="permanent", weight=4),
    Menu(id=5, key="Docs", pin_able=False, pin_state="pinned", type="docs", weight=5),
    Menu(id=7, key="Slides", pin_able=False, pin_state="pinned", type="docs", weight=6),
    Menu(id=6, key="Sheets", pin_able=False, pin_state="pinned", type="docs", weight=7),
    Menu(id=8, key="AirPage", pin_able=False, pin_state="pinned", type="docs", weight=8),
]


def get_menus() -> MenusResponse:
    return MenusResponse(menus=_MENUS)

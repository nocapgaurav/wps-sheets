"""Wire schemas for the WPS-365 home screen endpoints."""

from __future__ import annotations

from typing import Any, Literal, Optional

from pydantic import BaseModel, Field


# ---------------------------------------------------------------------------
# GET /api/v3/userinfo
# ---------------------------------------------------------------------------
class UserPrivilege(BaseModel):
    create_group: bool
    remain_group_num: int


class UserVipInfo(BaseModel):
    enabled: Optional[Any] = None
    expire_time: int
    has_ad: int
    memberid: int
    name: str


class UserInfoResponse(BaseModel):
    avatar: str
    curtime: int
    first_login: int
    id: int
    is_company_account: bool
    is_plus: bool
    name: str
    privilege: UserPrivilege
    regtime: int
    roamingswitch: int
    status: Literal["active", "suspended"]
    vipinfo: UserVipInfo
    web_guide_versions: list[Any] = Field(default_factory=list)


# ---------------------------------------------------------------------------
# GET /api/docssvr/api/v1/user/menus
# ---------------------------------------------------------------------------
class Menu(BaseModel):
    id: int
    key: str
    pin_able: bool
    pin_state: Literal["pinned", "unpinned"]
    type: Literal["permanent", "docs"]
    weight: int


class MenusResponse(BaseModel):
    menus: list[Menu]


# ---------------------------------------------------------------------------
# GET /api/v5/roaming
# ---------------------------------------------------------------------------
class RoamingUser(BaseModel):
    corpid: int
    id: int
    name: str


class RoamingFile(BaseModel):
    creator: RoamingUser
    fileid: int
    ftype: str
    fver: int
    groupid: int
    modifier: RoamingUser
    mtime: int
    parent_id: int
    sha1: str
    tagid: int
    userid: int


class RoamingMeta(BaseModel):
    app_type: str
    b64fname: str
    collection_time: int
    ctime: int
    current_device_id: str
    current_device_name: str
    current_device_type: str
    deleted: int
    external: str
    file_ctime: int
    file_src: str
    file_src_type: str
    fileid: str
    group_source: str
    group_type: str
    groupid: int
    is_tmp: int
    mtime: int
    name: str
    operation: str
    opv: int
    original_device_id: str
    original_device_name: str
    original_device_type: str
    path: str
    roamingid: str
    size: int
    status: str
    summary: str
    thumbnail: str
    userid: str


class RoamingEntry(BaseModel):
    file: RoamingFile
    roaming: RoamingMeta


class RoamingResponse(BaseModel):
    list: list[RoamingEntry]

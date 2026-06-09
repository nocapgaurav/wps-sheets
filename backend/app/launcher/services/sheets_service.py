"""Service for Sheets (WPS Spreadsheets / .xlsx) files.

`app_type == "et"` in the reference. Read-only listing for the clone.
"""

from __future__ import annotations

from sqlalchemy.orm import Session

from app.launcher.schemas.wps import RoamingResponse
from app.launcher.services import files_service

APP_TYPE = "et"  # matches reference's wire value for Spreadsheets/.xlsx


def list_sheets(db: Session, *, count: int = 20, offset: int = 0) -> RoamingResponse:
    return files_service.get_roaming(
        db, count=count, offset=offset, app_types=[APP_TYPE]
    )

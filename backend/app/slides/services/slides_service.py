"""Service for Slides (WPS Presentation / .pptx) files.

`app_type == "wpp"` in the reference. Read-only listing for the clone.
"""

from __future__ import annotations

from sqlalchemy.orm import Session

from app.launcher.schemas.wps import RoamingResponse
from app.launcher.services import files_service

APP_TYPE = "wpp"  # matches reference's wire value for Presentations/.pptx


def list_slides(db: Session, *, count: int = 20, offset: int = 0) -> RoamingResponse:
    return files_service.get_roaming(
        db, count=count, offset=offset, app_types=[APP_TYPE]
    )

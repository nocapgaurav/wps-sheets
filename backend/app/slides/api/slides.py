"""Slides (WPS Presentation / .pptx) routes."""

from __future__ import annotations

from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.launcher.api.deps import get_db
from app.launcher.schemas.wps import RoamingResponse
from app.slides.services import slides_service

router = APIRouter(prefix="/slides", tags=["slides"])


@router.get(
    "/files",
    response_model=RoamingResponse,
    summary="List the user's Slides (.pptx / WPS Presentation) files.",
)
def list_slides(
    count: int = 20, offset: int = 0, db: Session = Depends(get_db)
) -> RoamingResponse:
    return slides_service.list_slides(db, count=count, offset=offset)

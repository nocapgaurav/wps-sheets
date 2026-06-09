"""Docs (WPS Writer / .docx) routes."""

from __future__ import annotations

from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.launcher.api.deps import get_db
from app.launcher.schemas.wps import RoamingResponse
from app.docs.services import docs_service

router = APIRouter(prefix="/docs", tags=["docs"])


@router.get(
    "/files",
    response_model=RoamingResponse,
    summary="List the user's Docs (.docx / WPS Writer) files.",
)
def list_docs(
    count: int = 20, offset: int = 0, db: Session = Depends(get_db)
) -> RoamingResponse:
    return docs_service.list_docs(db, count=count, offset=offset)

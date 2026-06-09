"""Thin router for Hyperlink endpoints.

Spec paths:
  GET    /api/sheets/sheets/{sheet_id}/hyperlinks
  POST   /api/sheets/sheets/{sheet_id}/hyperlinks
  PATCH  /api/sheets/hyperlinks/{id}
  DELETE /api/sheets/hyperlinks/{id}

Two prefix groups: one nested under sheets for list/create, one flat for
direct hyperlink operations (update/delete). Both routers are exported for
registration in app.common.api.router.
"""

from __future__ import annotations

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.launcher.api.deps import get_db
from app.common.exceptions import NotFoundError
from app.sheets.schemas.hyperlink import (
    Hyperlink,
    HyperlinkCreate,
    HyperlinkList,
    HyperlinkUpdate,
)
from app.sheets.services import hyperlink_service

# ── Nested under sheets: list + create ───────────────────────────────────────
sheet_hyperlinks_router = APIRouter(prefix="/sheets/sheets", tags=["hyperlinks"])


@sheet_hyperlinks_router.get("/{sheet_id}/hyperlinks", response_model=HyperlinkList)
def list_hyperlinks(
    sheet_id: int,
    page: int = 1,
    page_size: int | None = None,
    db: Session = Depends(get_db),
) -> HyperlinkList:
    try:
        return hyperlink_service.list_hyperlinks(db, sheet_id, page=page, page_size=page_size)
    except NotFoundError as exc:
        raise HTTPException(status_code=404, detail=str(exc))


@sheet_hyperlinks_router.post("/{sheet_id}/hyperlinks", response_model=Hyperlink, status_code=201)
def create_hyperlink(
    sheet_id: int,
    payload: HyperlinkCreate,
    db: Session = Depends(get_db),
) -> Hyperlink:
    try:
        return hyperlink_service.create_hyperlink(db, sheet_id, payload)
    except NotFoundError as exc:
        raise HTTPException(status_code=404, detail=str(exc))


# ── Direct hyperlink operations: update + delete ──────────────────────────────
hyperlinks_router = APIRouter(prefix="/sheets/hyperlinks", tags=["hyperlinks"])


@hyperlinks_router.patch("/{hyperlink_id}", response_model=Hyperlink)
def update_hyperlink(
    hyperlink_id: int,
    payload: HyperlinkUpdate,
    db: Session = Depends(get_db),
) -> Hyperlink:
    try:
        return hyperlink_service.update_hyperlink(db, hyperlink_id, payload)
    except NotFoundError as exc:
        raise HTTPException(status_code=404, detail=str(exc))


@hyperlinks_router.delete("/{hyperlink_id}", response_model=dict)
def delete_hyperlink(
    hyperlink_id: int,
    db: Session = Depends(get_db),
) -> dict:
    try:
        hyperlink_service.delete_hyperlink(db, hyperlink_id)
        return {"deleted": True}
    except NotFoundError as exc:
        raise HTTPException(status_code=404, detail=str(exc))

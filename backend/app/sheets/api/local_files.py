"""Thin router for LocalFileEmbed endpoints.

Spec paths:
  GET    /api/sheets/sheets/{sheet_id}/local-files
  POST   /api/sheets/sheets/{sheet_id}/local-files
  PATCH  /api/sheets/local-files/{id}
  DELETE /api/sheets/local-files/{id}

Two prefix groups: one nested under sheets for list/create, one flat for
direct local-file operations (update/delete). Both routers are exported for
registration in app.common.api.router.
"""

from __future__ import annotations

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.launcher.api.deps import get_db
from app.common.exceptions import NotFoundError
from app.sheets.schemas.local_file_embed import (
    LocalFileEmbed,
    LocalFileEmbedCreate,
    LocalFileEmbedList,
    LocalFileEmbedUpdate,
)
from app.sheets.services import local_file_embed_service

# ── Nested under sheets: list + create ───────────────────────────────────────
sheet_local_files_router = APIRouter(prefix="/sheets/sheets", tags=["local-files"])


@sheet_local_files_router.get(
    "/{sheet_id}/local-files", response_model=LocalFileEmbedList
)
def list_local_files(
    sheet_id: int,
    page: int = 1,
    page_size: int | None = None,
    db: Session = Depends(get_db),
) -> LocalFileEmbedList:
    try:
        return local_file_embed_service.list_local_file_embeds(
            db, sheet_id, page=page, page_size=page_size
        )
    except NotFoundError as exc:
        raise HTTPException(status_code=404, detail=str(exc))


@sheet_local_files_router.post(
    "/{sheet_id}/local-files", response_model=LocalFileEmbed, status_code=201
)
def create_local_file(
    sheet_id: int,
    payload: LocalFileEmbedCreate,
    db: Session = Depends(get_db),
) -> LocalFileEmbed:
    try:
        return local_file_embed_service.create_local_file_embed(db, sheet_id, payload)
    except NotFoundError as exc:
        raise HTTPException(status_code=404, detail=str(exc))


# ── Direct local-file operations: update + delete ─────────────────────────────
local_files_router = APIRouter(prefix="/sheets/local-files", tags=["local-files"])


@local_files_router.patch("/{local_file_id}", response_model=LocalFileEmbed)
def update_local_file(
    local_file_id: int,
    payload: LocalFileEmbedUpdate,
    db: Session = Depends(get_db),
) -> LocalFileEmbed:
    try:
        return local_file_embed_service.update_local_file_embed(db, local_file_id, payload)
    except NotFoundError as exc:
        raise HTTPException(status_code=404, detail=str(exc))


@local_files_router.delete("/{local_file_id}", response_model=dict)
def delete_local_file(
    local_file_id: int,
    db: Session = Depends(get_db),
) -> dict:
    try:
        local_file_embed_service.delete_local_file_embed(db, local_file_id)
        return {"deleted": True}
    except NotFoundError as exc:
        raise HTTPException(status_code=404, detail=str(exc))

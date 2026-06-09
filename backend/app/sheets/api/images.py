"""Thin router for Image endpoints.

Spec paths:
  GET    /api/sheets/sheets/{sheet_id}/images
  POST   /api/sheets/sheets/{sheet_id}/images
  PATCH  /api/sheets/images/{id}
  DELETE /api/sheets/images/{id}

Two prefix groups: one nested under sheets for list/create, one flat for
direct image operations (update/delete). Both routers are exported for
registration in app.common.api.router.
"""

from __future__ import annotations

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.launcher.api.deps import get_db
from app.common.exceptions import NotFoundError
from app.sheets.schemas.image import (
    Image,
    ImageCreate,
    ImageList,
    ImageUpdate,
)
from app.sheets.services import image_service

# ── Nested under sheets: list + create ───────────────────────────────────────
sheet_images_router = APIRouter(prefix="/sheets/sheets", tags=["images"])


@sheet_images_router.get("/{sheet_id}/images", response_model=ImageList)
def list_images(
    sheet_id: int,
    page: int = 1,
    page_size: int | None = None,
    db: Session = Depends(get_db),
) -> ImageList:
    try:
        return image_service.list_images(db, sheet_id, page=page, page_size=page_size)
    except NotFoundError as exc:
        raise HTTPException(status_code=404, detail=str(exc))


@sheet_images_router.post("/{sheet_id}/images", response_model=Image, status_code=201)
def create_image(
    sheet_id: int,
    payload: ImageCreate,
    db: Session = Depends(get_db),
) -> Image:
    try:
        return image_service.create_image(db, sheet_id, payload)
    except NotFoundError as exc:
        raise HTTPException(status_code=404, detail=str(exc))


# ── Direct image operations: update + delete ─────────────────────────────────
images_router = APIRouter(prefix="/sheets/images", tags=["images"])


@images_router.patch("/{image_id}", response_model=Image)
def update_image(
    image_id: int,
    payload: ImageUpdate,
    db: Session = Depends(get_db),
) -> Image:
    try:
        return image_service.update_image(db, image_id, payload)
    except NotFoundError as exc:
        raise HTTPException(status_code=404, detail=str(exc))


@images_router.delete("/{image_id}", response_model=dict)
def delete_image(
    image_id: int,
    db: Session = Depends(get_db),
) -> dict:
    try:
        image_service.delete_image(db, image_id)
        return {"deleted": True}
    except NotFoundError as exc:
        raise HTTPException(status_code=404, detail=str(exc))

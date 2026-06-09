"""Thin router for Shape endpoints.

Spec paths:
  GET    /api/sheets/sheets/{sheet_id}/shapes
  POST   /api/sheets/sheets/{sheet_id}/shapes
  PATCH  /api/sheets/shapes/{id}
  DELETE /api/sheets/shapes/{id}

Two prefix groups: one nested under sheets, one flat for direct shape operations.
Both routers are exported for inclusion in api/router.py.
"""

from __future__ import annotations

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.launcher.api.deps import get_db
from app.common.exceptions import NotFoundError
from app.sheets.schemas.shape import ShapeCreate, ShapeListOut, ShapeOut, ShapeUpdate
from app.sheets.services import shape_service

# ── Nested under sheets ───────────────────────────────────────────────────
sheet_shapes_router = APIRouter(prefix="/sheets/sheets", tags=["shapes"])


@sheet_shapes_router.get(
    "/{sheet_id}/shapes", response_model=ShapeListOut
)
def list_shapes(
    sheet_id: int,
    page: int = 1,
    page_size: int | None = None,
    db: Session = Depends(get_db),
) -> ShapeListOut:
    try:
        return shape_service.list_shapes(db, sheet_id, page=page, page_size=page_size)
    except NotFoundError as exc:
        raise HTTPException(status_code=404, detail=str(exc))


@sheet_shapes_router.post(
    "/{sheet_id}/shapes", response_model=ShapeOut, status_code=201
)
def create_shape(
    sheet_id: int,
    payload: ShapeCreate,
    db: Session = Depends(get_db),
) -> ShapeOut:
    try:
        return shape_service.create_shape(db, sheet_id, payload)
    except NotFoundError as exc:
        raise HTTPException(status_code=404, detail=str(exc))


# ── Direct shape operations ───────────────────────────────────────────────
shapes_router = APIRouter(prefix="/sheets/shapes", tags=["shapes"])


@shapes_router.patch("/{shape_id}", response_model=ShapeOut)
def update_shape(
    shape_id: int,
    payload: ShapeUpdate,
    db: Session = Depends(get_db),
) -> ShapeOut:
    try:
        return shape_service.update_shape(db, shape_id, payload)
    except NotFoundError as exc:
        raise HTTPException(status_code=404, detail=str(exc))


@shapes_router.delete("/{shape_id}", response_model=dict)
def delete_shape(
    shape_id: int,
    db: Session = Depends(get_db),
) -> dict:
    try:
        shape_service.delete_shape(db, shape_id)
        return {"deleted": True}
    except NotFoundError as exc:
        raise HTTPException(status_code=404, detail=str(exc))

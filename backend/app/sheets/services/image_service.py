"""Service layer for Image operations within a Sheet.

HTTP-agnostic: raises domain exceptions; never imports FastAPI.
All DB access lives here — routers are thin pass-throughs.

Each Image represents a picture inserted into a spreadsheet cell region
(Insert → Picture). The anchor cell, dimensions, source URL and alt text
are the mutable fields post-create.
"""

from __future__ import annotations

from sqlalchemy.orm import Session

from app.common.exceptions import NotFoundError
from app.sheets.models.image import Image as ImageModel
from app.sheets.models.sheet import Sheet as SheetModel
from app.sheets.schemas.image import (
    Image,
    ImageCreate,
    ImageList,
    ImageUpdate,
)


def _to_out(image: ImageModel) -> Image:
    return Image.model_validate(image)


def _assert_sheet(db: Session, sheet_id: int) -> SheetModel:
    sheet = db.query(SheetModel).filter(SheetModel.id == sheet_id).first()
    if sheet is None:
        raise NotFoundError("Sheet", sheet_id)
    return sheet


def _get_image_or_404(db: Session, image_id: int) -> ImageModel:
    image = db.query(ImageModel).filter(ImageModel.id == image_id).first()
    if image is None:
        raise NotFoundError("Image", image_id)
    return image


# ---------------------------------------------------------------------------
# Queries
# ---------------------------------------------------------------------------


def list_images(
    db: Session,
    sheet_id: int,
    page: int = 1,
    page_size: int | None = None,
) -> ImageList:
    """Return all images for a sheet, ordered by (anchor_row, anchor_col)."""
    _assert_sheet(db, sheet_id)
    q = (
        db.query(ImageModel)
        .filter(ImageModel.sheet_id == sheet_id)
        .order_by(ImageModel.anchor_row, ImageModel.anchor_col)
    )
    total: int = q.count()
    if page_size is not None:
        offset = (max(page, 1) - 1) * page_size
        items = q.offset(offset).limit(page_size).all()
    else:
        items = q.all()
    return ImageList(items=[_to_out(i) for i in items], total=total, page=page)


# ---------------------------------------------------------------------------
# Mutations
# ---------------------------------------------------------------------------


def create_image(
    db: Session, sheet_id: int, payload: ImageCreate
) -> Image:
    """Insert a new image record anchored to the given cell in the sheet."""
    _assert_sheet(db, sheet_id)
    image = ImageModel(
        sheet_id=sheet_id,
        anchor_row=payload.anchor_row,
        anchor_col=payload.anchor_col,
        offset_x_px=payload.offset_x_px,
        offset_y_px=payload.offset_y_px,
        width_px=payload.width_px,
        height_px=payload.height_px,
        src_url=payload.src_url,
        alt_text=payload.alt_text,
    )
    db.add(image)
    db.commit()
    db.refresh(image)
    return _to_out(image)


def update_image(
    db: Session, image_id: int, payload: ImageUpdate
) -> Image:
    """Partial-update an image record."""
    image = _get_image_or_404(db, image_id)

    update_fields = payload.model_dump(exclude_unset=True)
    for field, value in update_fields.items():
        setattr(image, field, value)

    db.commit()
    db.refresh(image)
    return _to_out(image)


def delete_image(db: Session, image_id: int) -> bool:
    """Delete an image record by id."""
    image = _get_image_or_404(db, image_id)
    db.delete(image)
    db.commit()
    return True

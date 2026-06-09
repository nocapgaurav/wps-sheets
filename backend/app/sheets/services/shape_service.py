"""Service layer for Shape operations within a Sheet.

HTTP-agnostic: raises domain exceptions; never imports FastAPI.
All DB access lives here — routers are thin pass-throughs.
"""

from __future__ import annotations

from datetime import datetime, timezone

from sqlalchemy.orm import Session

from app.common.exceptions import NotFoundError
from app.sheets.models.shape import Shape as ShapeModel
from app.sheets.models.sheet import Sheet as SheetModel
from app.sheets.schemas.shape import ShapeCreate, ShapeListOut, ShapeOut, ShapeUpdate


def _to_out(shape: ShapeModel) -> ShapeOut:
    return ShapeOut.model_validate(shape)


def _assert_sheet(db: Session, sheet_id: int) -> SheetModel:
    sheet = db.query(SheetModel).filter(SheetModel.id == sheet_id).first()
    if sheet is None:
        raise NotFoundError("Sheet", sheet_id)
    return sheet


def _get_shape_or_404(db: Session, shape_id: int) -> ShapeModel:
    shape = db.query(ShapeModel).filter(ShapeModel.id == shape_id).first()
    if shape is None:
        raise NotFoundError("Shape", shape_id)
    return shape


# ---------------------------------------------------------------------------
# Queries
# ---------------------------------------------------------------------------

def list_shapes(
    db: Session,
    sheet_id: int,
    page: int = 1,
    page_size: int | None = None,
) -> ShapeListOut:
    _assert_sheet(db, sheet_id)
    q = (
        db.query(ShapeModel)
        .filter(ShapeModel.sheet_id == sheet_id)
        .order_by(ShapeModel.z_index, ShapeModel.id)
    )
    total = q.count()
    if page_size is not None:
        offset = (page - 1) * page_size
        items = q.offset(offset).limit(page_size).all()
    else:
        items = q.all()
    return ShapeListOut(items=[_to_out(s) for s in items], total=total, page=page)


# ---------------------------------------------------------------------------
# Mutations
# ---------------------------------------------------------------------------

def create_shape(db: Session, sheet_id: int, payload: ShapeCreate) -> ShapeOut:
    _assert_sheet(db, sheet_id)
    shape = ShapeModel(
        sheet_id=sheet_id,
        anchor_row=payload.anchor_row,
        anchor_col=payload.anchor_col,
        offset_x_px=payload.offset_x_px,
        offset_y_px=payload.offset_y_px,
        width_px=payload.width_px,
        height_px=payload.height_px,
        kind=payload.kind,
        path_json=payload.path_json,
        fill_color=payload.fill_color,
        fill_opacity=payload.fill_opacity,
        stroke_color=payload.stroke_color,
        stroke_width_px=payload.stroke_width_px,
        stroke_style=payload.stroke_style,
        rotation_deg=payload.rotation_deg,
        z_index=payload.z_index,
        text=payload.text,
        text_color=payload.text_color,
        font_family=payload.font_family,
        font_size=payload.font_size,
        font_bold=payload.font_bold,
        font_italic=payload.font_italic,
        text_align=payload.text_align,
    )
    db.add(shape)
    db.commit()
    db.refresh(shape)
    return _to_out(shape)


def update_shape(db: Session, shape_id: int, payload: ShapeUpdate) -> ShapeOut:
    shape = _get_shape_or_404(db, shape_id)

    update_fields = payload.model_dump(exclude_unset=True)
    for field, value in update_fields.items():
        setattr(shape, field, value)

    shape.updated_at = datetime.now(timezone.utc).replace(tzinfo=None)

    db.commit()
    db.refresh(shape)
    return _to_out(shape)


def delete_shape(db: Session, shape_id: int) -> bool:
    shape = _get_shape_or_404(db, shape_id)
    db.delete(shape)
    db.commit()
    return True

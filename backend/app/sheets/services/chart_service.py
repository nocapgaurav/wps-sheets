"""Service layer for Chart operations within a Sheet.

HTTP-agnostic: raises domain exceptions; never imports FastAPI.
"""

from __future__ import annotations

from datetime import datetime, timezone

from sqlalchemy.orm import Session

from app.common.exceptions import NotFoundError
from app.sheets.models.chart import Chart as ChartModel
from app.sheets.models.sheet import Sheet as SheetModel
from app.sheets.schemas.chart import ChartCreate, ChartListOut, ChartOut, ChartUpdate


def _to_out(chart: ChartModel) -> ChartOut:
    return ChartOut.model_validate(chart)


def _assert_sheet(db: Session, sheet_id: int) -> SheetModel:
    sheet = db.query(SheetModel).filter(SheetModel.id == sheet_id).first()
    if sheet is None:
        raise NotFoundError("Sheet", sheet_id)
    return sheet


def _get_chart_or_404(db: Session, chart_id: int) -> ChartModel:
    chart = db.query(ChartModel).filter(ChartModel.id == chart_id).first()
    if chart is None:
        raise NotFoundError("Chart", chart_id)
    return chart


def list_charts(
    db: Session,
    sheet_id: int,
    page: int = 1,
    page_size: int | None = None,
) -> ChartListOut:
    _assert_sheet(db, sheet_id)
    q = (
        db.query(ChartModel)
        .filter(ChartModel.sheet_id == sheet_id)
        .order_by(ChartModel.z_index, ChartModel.id)
    )
    total = q.count()
    if page_size is not None:
        offset = (page - 1) * page_size
        items = q.offset(offset).limit(page_size).all()
    else:
        items = q.all()
    return ChartListOut(items=[_to_out(c) for c in items], total=total, page=page)


def create_chart(db: Session, sheet_id: int, payload: ChartCreate) -> ChartOut:
    _assert_sheet(db, sheet_id)
    chart = ChartModel(
        sheet_id=sheet_id,
        anchor_row=payload.anchor_row,
        anchor_col=payload.anchor_col,
        offset_x_px=payload.offset_x_px,
        offset_y_px=payload.offset_y_px,
        width_px=payload.width_px,
        height_px=payload.height_px,
        chart_type=payload.chart_type,
        chart_subtype=payload.chart_subtype,
        title=payload.title,
        data_range=payload.data_range,
        series_json=payload.series_json,
        z_index=payload.z_index,
    )
    db.add(chart)
    db.commit()
    db.refresh(chart)
    return _to_out(chart)


def update_chart(db: Session, chart_id: int, payload: ChartUpdate) -> ChartOut:
    chart = _get_chart_or_404(db, chart_id)
    for field, value in payload.model_dump(exclude_unset=True).items():
        setattr(chart, field, value)
    chart.updated_at = datetime.now(timezone.utc).replace(tzinfo=None)
    db.commit()
    db.refresh(chart)
    return _to_out(chart)


def delete_chart(db: Session, chart_id: int) -> bool:
    chart = _get_chart_or_404(db, chart_id)
    db.delete(chart)
    db.commit()
    return True

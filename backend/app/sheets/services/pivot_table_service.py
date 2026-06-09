"""Service layer for PivotTable operations within a Sheet.

HTTP-agnostic: raises domain exceptions; never imports FastAPI.
All DB access lives here — routers are thin pass-throughs.

Rules
-----
B1 - All db.add / db.commit / db.query calls live here (zero in routers).
B3 - No FastAPI symbols (APIRouter, HTTPException, Depends) anywhere in this file.
"""

from __future__ import annotations

from sqlalchemy.orm import Session

from app.common.exceptions import NotFoundError
from app.sheets.models.pivot_table import PivotTable as PivotTableModel
from app.sheets.models.sheet import Sheet as SheetModel
from app.sheets.schemas.pivot_table import (
    PivotTableCreate,
    PivotTableListOut,
    PivotTableOut,
    PivotTableUpdate,
)

# ---------------------------------------------------------------------------
# Private helpers
# ---------------------------------------------------------------------------

def _to_out(pt: PivotTableModel) -> PivotTableOut:
    return PivotTableOut.model_validate(pt)


def _assert_sheet(db: Session, sheet_id: int) -> SheetModel:
    sheet = db.query(SheetModel).filter(SheetModel.id == sheet_id).first()
    if sheet is None:
        raise NotFoundError("Sheet", sheet_id)
    return sheet


def _get_pivot_or_404(db: Session, pivot_id: int) -> PivotTableModel:
    pt = db.query(PivotTableModel).filter(PivotTableModel.id == pivot_id).first()
    if pt is None:
        raise NotFoundError("PivotTable", pivot_id)
    return pt


# ---------------------------------------------------------------------------
# Queries
# ---------------------------------------------------------------------------

def list_pivot_tables(
    db: Session,
    sheet_id: int,
    page: int = 1,
    page_size: int | None = None,
) -> PivotTableListOut:
    """Return all pivot tables for a given sheet (paginated or full)."""
    _assert_sheet(db, sheet_id)
    q = (
        db.query(PivotTableModel)
        .filter(PivotTableModel.sheet_id == sheet_id)
        .order_by(PivotTableModel.id)
    )
    total = q.count()
    if page_size is not None:
        offset = (max(page, 1) - 1) * page_size
        items = q.offset(offset).limit(page_size).all()
    else:
        items = q.all()
    return PivotTableListOut(
        items=[_to_out(pt) for pt in items],
        total=total,
        page=page,
    )


# ---------------------------------------------------------------------------
# Mutations
# ---------------------------------------------------------------------------

def create_pivot_table(
    db: Session,
    sheet_id: int,
    payload: PivotTableCreate,
) -> PivotTableOut:
    """Insert a new PivotTable row and return the full resource."""
    _assert_sheet(db, sheet_id)
    pt = PivotTableModel(
        sheet_id=sheet_id,
        anchor_row=payload.anchor_row,
        anchor_col=payload.anchor_col,
        source_range=payload.source_range,
        source_sheet_id=payload.source_sheet_id,
        rows_json=payload.rows_json,
        cols_json=payload.cols_json,
        values_json=payload.values_json,
        filters_json=payload.filters_json,
        layout=payload.layout,
        show_grand_total_rows=payload.show_grand_total_rows,
        show_grand_total_cols=payload.show_grand_total_cols,
        theme_color_index=payload.theme_color_index,
        show_subtotals=payload.show_subtotals,
        show_row_headers=payload.show_row_headers,
        show_column_headers=payload.show_column_headers,
        item_label_repeat=payload.item_label_repeat,
        show_expand_collapse=payload.show_expand_collapse,
        insert_blank_row=payload.insert_blank_row,
        empty_cell_enabled=payload.empty_cell_enabled,
        empty_cell_text=payload.empty_cell_text,
        error_value_enabled=payload.error_value_enabled,
        error_value_text=payload.error_value_text,
        autofit_column_width=payload.autofit_column_width,
        preserve_cell_formatting=payload.preserve_cell_formatting,
    )
    db.add(pt)
    db.commit()
    db.refresh(pt)
    return _to_out(pt)


def update_pivot_table(
    db: Session,
    pivot_id: int,
    payload: PivotTableUpdate,
) -> PivotTableOut:
    """Partial-update a PivotTable; only fields present in payload are written."""
    pt = _get_pivot_or_404(db, pivot_id)
    update_fields = payload.model_dump(exclude_unset=True)
    for field, value in update_fields.items():
        setattr(pt, field, value)
    db.commit()
    db.refresh(pt)
    return _to_out(pt)


def delete_pivot_table(db: Session, pivot_id: int) -> bool:
    """Delete a PivotTable by id; raises NotFoundError if absent."""
    pt = _get_pivot_or_404(db, pivot_id)
    db.delete(pt)
    db.commit()
    return True

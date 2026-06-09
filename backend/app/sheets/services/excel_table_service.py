"""Service layer for ExcelTable and ExcelTableColumn operations.

HTTP-agnostic: raises domain exceptions; never imports FastAPI.
All DB access lives here — routers are thin pass-throughs.
"""

from __future__ import annotations

from sqlalchemy.orm import Session

from app.common.exceptions import NotFoundError
from app.sheets.models.excel_table import ExcelTable as ExcelTableModel
from app.sheets.models.excel_table_column import ExcelTableColumn as ExcelTableColumnModel
from app.sheets.schemas.excel_table import (
    ExcelTableCreate,
    ExcelTableList,
    ExcelTableOut,
    ExcelTableUpdate,
)
from app.sheets.schemas.excel_table_column import (
    ExcelTableColumnList,
    ExcelTableColumnOut,
)


def _table_to_out(t: ExcelTableModel) -> ExcelTableOut:
    return ExcelTableOut.model_validate(t)


def _col_to_out(c: ExcelTableColumnModel) -> ExcelTableColumnOut:
    return ExcelTableColumnOut.model_validate(c)


# ---------------------------------------------------------------------------
# ExcelTable queries
# ---------------------------------------------------------------------------


def list_excel_tables(
    db: Session,
    sheet_id: int,
    page: int = 1,
    page_size: int = 50,
) -> ExcelTableList:
    q = db.query(ExcelTableModel).filter(ExcelTableModel.sheet_id == sheet_id)
    q = q.order_by(ExcelTableModel.id)
    total: int = q.count()
    offset = (max(page, 1) - 1) * page_size
    items = q.offset(offset).limit(page_size).all()
    return ExcelTableList(
        items=[_table_to_out(t) for t in items],
        total=total,
        page=page,
    )


def get_excel_table(db: Session, table_id: int) -> ExcelTableOut:
    t = (
        db.query(ExcelTableModel)
        .filter(ExcelTableModel.id == table_id)
        .first()
    )
    if t is None:
        raise NotFoundError("ExcelTable", table_id)
    return _table_to_out(t)


# ---------------------------------------------------------------------------
# ExcelTable mutations
# ---------------------------------------------------------------------------


def create_excel_table(
    db: Session, sheet_id: int, payload: ExcelTableCreate
) -> ExcelTableOut:
    t = ExcelTableModel(
        sheet_id=sheet_id,
        name=payload.name,
        range_a1=payload.range_a1,
        style_name=payload.style_name,
        show_header_row=payload.show_header_row,
        show_totals_row=payload.show_totals_row,
        show_first_column=payload.show_first_column,
        show_last_column=payload.show_last_column,
        show_row_stripes=payload.show_row_stripes,
        show_column_stripes=payload.show_column_stripes,
        header_row_count=payload.header_row_count,
        totals_row_count=payload.totals_row_count,
        auto_filter_enabled=payload.auto_filter_enabled,
    )
    db.add(t)
    db.commit()
    db.refresh(t)
    return _table_to_out(t)


def update_excel_table(
    db: Session, table_id: int, payload: ExcelTableUpdate
) -> ExcelTableOut:
    t = (
        db.query(ExcelTableModel)
        .filter(ExcelTableModel.id == table_id)
        .first()
    )
    if t is None:
        raise NotFoundError("ExcelTable", table_id)
    for field, value in payload.model_dump(exclude_unset=True).items():
        setattr(t, field, value)
    db.commit()
    db.refresh(t)
    return _table_to_out(t)


def delete_excel_table(db: Session, table_id: int) -> bool:
    t = (
        db.query(ExcelTableModel)
        .filter(ExcelTableModel.id == table_id)
        .first()
    )
    if t is None:
        raise NotFoundError("ExcelTable", table_id)
    db.delete(t)
    db.commit()
    return True


# ---------------------------------------------------------------------------
# ExcelTableColumn queries
# ---------------------------------------------------------------------------


def list_excel_table_columns(
    db: Session,
    table_id: int,
    page: int = 1,
    page_size: int = 200,
) -> ExcelTableColumnList:
    """Return all column definitions for an Excel table, ordered by col_index."""
    # Verify the parent table exists first.
    table_exists = (
        db.query(ExcelTableModel.id)
        .filter(ExcelTableModel.id == table_id)
        .scalar()
    )
    if table_exists is None:
        raise NotFoundError("ExcelTable", table_id)

    q = (
        db.query(ExcelTableColumnModel)
        .filter(ExcelTableColumnModel.table_id == table_id)
        .order_by(ExcelTableColumnModel.col_index)
    )
    total: int = q.count()
    offset = (max(page, 1) - 1) * page_size
    items = q.offset(offset).limit(page_size).all()
    return ExcelTableColumnList(
        items=[_col_to_out(c) for c in items],
        total=total,
        page=page,
    )

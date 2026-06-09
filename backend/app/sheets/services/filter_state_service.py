"""Service layer for the persisted AutoFilter state.

HTTP-agnostic — raises ``NotFoundError`` / ``ValueError`` for the router to
translate. All DB work is encapsulated here per LLD rule B1.
"""

from __future__ import annotations

import json
from datetime import datetime, timezone

from sqlalchemy import delete
from sqlalchemy.orm import Session

from app.common.exceptions import NotFoundError
from app.sheets.models.filter_state import SheetsColumnFilter, SheetsFilterRange
from app.sheets.models.sheet import Sheet
from app.sheets.schemas.filter_state import (
    ColumnCondition,
    ColumnFilterIn,
    ColumnFilterOut,
    FilterRangeIn,
    FilterRangeOut,
    FilterStateOut,
)


def _utcnow() -> datetime:
    return datetime.now(timezone.utc).replace(tzinfo=None)


def _assert_sheet(db: Session, sheet_id: int) -> None:
    if db.get(Sheet, sheet_id) is None:
        raise NotFoundError(f"Sheet {sheet_id} not found")


def _column_to_out(row: SheetsColumnFilter) -> ColumnFilterOut:
    try:
        values = json.loads(row.allowed_values_json or "[]")
        if not isinstance(values, list):
            values = []
    except json.JSONDecodeError:
        values = []
    condition: ColumnCondition | None = None
    if row.condition_json:
        try:
            condition = ColumnCondition.model_validate_json(row.condition_json)
        except ValueError:
            condition = None
    return ColumnFilterOut(
        id=row.id,
        sheet_id=row.sheet_id,
        col_idx=row.col_idx,
        allowed_values=[str(v) for v in values],
        condition=condition,
        created_at=row.created_at,
        updated_at=row.updated_at,
    )


# ── Aggregate read ───────────────────────────────────────────────────────────

def get_state(db: Session, sheet_id: int) -> FilterStateOut:
    _assert_sheet(db, sheet_id)
    rng = db.query(SheetsFilterRange).filter(SheetsFilterRange.sheet_id == sheet_id).one_or_none()
    cols = (
        db.query(SheetsColumnFilter)
        .filter(SheetsColumnFilter.sheet_id == sheet_id)
        .order_by(SheetsColumnFilter.col_idx.asc())
        .all()
    )
    return FilterStateOut(
        range=FilterRangeOut.model_validate(rng) if rng is not None else None,
        columns=[_column_to_out(c) for c in cols],
    )


# ── Range CRUD ───────────────────────────────────────────────────────────────

def upsert_range(
    db: Session, sheet_id: int, payload: FilterRangeIn
) -> FilterRangeOut:
    _assert_sheet(db, sheet_id)
    if payload.start_row > payload.end_row or payload.start_col > payload.end_col:
        raise ValueError("Invalid filter range — start must be <= end")
    existing = (
        db.query(SheetsFilterRange).filter(SheetsFilterRange.sheet_id == sheet_id).one_or_none()
    )
    if existing is None:
        existing = SheetsFilterRange(
            sheet_id=sheet_id,
            start_row=payload.start_row,
            end_row=payload.end_row,
            start_col=payload.start_col,
            end_col=payload.end_col,
            include_blank_rows=payload.include_blank_rows,
        )
        db.add(existing)
    else:
        existing.start_row = payload.start_row
        existing.end_row = payload.end_row
        existing.start_col = payload.start_col
        existing.end_col = payload.end_col
        existing.include_blank_rows = payload.include_blank_rows
        existing.updated_at = _utcnow()
    db.flush()
    db.commit()
    db.refresh(existing)
    return FilterRangeOut.model_validate(existing)


def clear_all(db: Session, sheet_id: int) -> None:
    """Drop the filter range AND every column filter for the sheet."""
    _assert_sheet(db, sheet_id)
    db.execute(delete(SheetsColumnFilter).where(SheetsColumnFilter.sheet_id == sheet_id))
    db.execute(delete(SheetsFilterRange).where(SheetsFilterRange.sheet_id == sheet_id))
    db.commit()


# ── Column filter CRUD ───────────────────────────────────────────────────────

def upsert_column(
    db: Session, sheet_id: int, col_idx: int, payload: ColumnFilterIn
) -> ColumnFilterOut:
    _assert_sheet(db, sheet_id)
    if col_idx < 1:
        raise ValueError("col_idx must be >= 1")
    # A condition filter ignores allowed_values (stored empty); the two are
    # mutually exclusive per column.
    has_condition = payload.condition is not None
    blob = json.dumps(
        [] if has_condition else [str(v) for v in payload.allowed_values]
    )
    cond_blob = payload.condition.model_dump_json() if has_condition else None
    existing = (
        db.query(SheetsColumnFilter)
        .filter(SheetsColumnFilter.sheet_id == sheet_id, SheetsColumnFilter.col_idx == col_idx)
        .one_or_none()
    )
    if existing is None:
        existing = SheetsColumnFilter(
            sheet_id=sheet_id,
            col_idx=col_idx,
            allowed_values_json=blob,
            condition_json=cond_blob,
        )
        db.add(existing)
    else:
        existing.allowed_values_json = blob
        existing.condition_json = cond_blob
        existing.updated_at = _utcnow()
    db.flush()
    db.commit()
    db.refresh(existing)
    return _column_to_out(existing)


def clear_column(db: Session, sheet_id: int, col_idx: int) -> None:
    _assert_sheet(db, sheet_id)
    db.execute(
        delete(SheetsColumnFilter).where(
            SheetsColumnFilter.sheet_id == sheet_id, SheetsColumnFilter.col_idx == col_idx
        )
    )
    db.commit()

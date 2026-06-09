"""Service layer for SheetsDataValidation (cell-level drop-down list rules).

HTTP-agnostic — raises NotFoundError; routers translate to 404s.

Upsert semantics: there is at most ONE rule per (sheet_id, row, col).
`upsert_validation` either inserts or updates the existing rule for that cell.
"""

from __future__ import annotations

from datetime import datetime, timezone

from sqlalchemy.orm import Session

from app.common.exceptions import NotFoundError
from app.sheets.models.data_validation import SheetsDataValidation as DVModel
from app.sheets.models.sheet import Sheet as SheetModel
from app.sheets.schemas.data_validation import (
    DataValidationCreate,
    DataValidationList,
    DataValidationResponse,
    DataValidationUpdate,
    options_from_json,
    options_to_json,
)


def _assert_sheet(db: Session, sheet_id: int) -> SheetModel:
    sheet = db.query(SheetModel).filter(SheetModel.id == sheet_id).first()
    if sheet is None:
        raise NotFoundError("Sheet", sheet_id)
    return sheet


def _to_out(rule: DVModel) -> DataValidationResponse:
    """Convert ORM record → wire schema (decodes options_json)."""
    return DataValidationResponse(
        id=rule.id,
        sheet_id=rule.sheet_id,
        row=rule.row,
        col=rule.col,
        rule_type=rule.rule_type,  # type: ignore[arg-type]
        allow_type=rule.allow_type,  # type: ignore[arg-type]
        operator=rule.operator,  # type: ignore[arg-type]
        formula1=rule.formula1,
        formula2=rule.formula2,
        options=options_from_json(rule.options_json),
        option_colors=options_from_json(rule.option_colors_json),
        multi_choice=rule.multi_choice,
        option_color=rule.option_color,
        source=rule.source,  # type: ignore[arg-type]
        ignore_blank=rule.ignore_blank,
        alert_style=rule.alert_style,  # type: ignore[arg-type]
        alert_title=rule.alert_title,
        alert_message=rule.alert_message,
        created_at=rule.created_at,
        updated_at=rule.updated_at,
    )


# ---------------------------------------------------------------------------
# Queries
# ---------------------------------------------------------------------------


def list_validations(db: Session, sheet_id: int) -> DataValidationList:
    """Every validation rule on a sheet, ordered by (row, col)."""
    _assert_sheet(db, sheet_id)
    rules = (
        db.query(DVModel)
        .filter(DVModel.sheet_id == sheet_id)
        .order_by(DVModel.row, DVModel.col)
        .all()
    )
    return DataValidationList(
        items=[_to_out(r) for r in rules],
        total=len(rules),
        page=1,
    )


def get_cell_validation(
    db: Session, sheet_id: int, row: int, col: int
) -> DataValidationResponse | None:
    """Return the rule on a specific cell, or None if no rule exists."""
    _assert_sheet(db, sheet_id)
    rule = (
        db.query(DVModel)
        .filter(
            DVModel.sheet_id == sheet_id,
            DVModel.row == row,
            DVModel.col == col,
        )
        .first()
    )
    return _to_out(rule) if rule else None


# ---------------------------------------------------------------------------
# Mutations
# ---------------------------------------------------------------------------


def upsert_validation(
    db: Session, payload: DataValidationCreate
) -> DataValidationResponse:
    """Insert a new rule or replace the existing one on the same cell."""
    _assert_sheet(db, payload.sheet_id)

    existing = (
        db.query(DVModel)
        .filter(
            DVModel.sheet_id == payload.sheet_id,
            DVModel.row == payload.row,
            DVModel.col == payload.col,
        )
        .first()
    )

    if existing is not None:
        existing.rule_type = payload.rule_type
        existing.allow_type = payload.allow_type
        existing.operator = payload.operator
        existing.formula1 = payload.formula1
        existing.formula2 = payload.formula2
        existing.options_json = options_to_json(payload.options)
        existing.option_colors_json = options_to_json(payload.option_colors)
        existing.multi_choice = payload.multi_choice
        existing.option_color = payload.option_color
        existing.source = payload.source
        existing.ignore_blank = payload.ignore_blank
        existing.alert_style = payload.alert_style
        existing.alert_title = payload.alert_title
        existing.alert_message = payload.alert_message
        existing.updated_at = datetime.now(timezone.utc).replace(tzinfo=None)
        db.commit()
        db.refresh(existing)
        return _to_out(existing)

    rule = DVModel(
        sheet_id=payload.sheet_id,
        row=payload.row,
        col=payload.col,
        rule_type=payload.rule_type,
        allow_type=payload.allow_type,
        operator=payload.operator,
        formula1=payload.formula1,
        formula2=payload.formula2,
        options_json=options_to_json(payload.options),
        option_colors_json=options_to_json(payload.option_colors),
        multi_choice=payload.multi_choice,
        option_color=payload.option_color,
        source=payload.source,
        ignore_blank=payload.ignore_blank,
        alert_style=payload.alert_style,
        alert_title=payload.alert_title,
        alert_message=payload.alert_message,
    )
    db.add(rule)
    db.commit()
    db.refresh(rule)
    return _to_out(rule)


def update_validation(
    db: Session, rule_id: int, payload: DataValidationUpdate
) -> DataValidationResponse:
    """Partial-update an existing rule (by id)."""
    rule = db.query(DVModel).filter(DVModel.id == rule_id).first()
    if rule is None:
        raise NotFoundError("DataValidation", rule_id)

    fields = payload.model_dump(exclude_unset=True)
    if "options" in fields:
        rule.options_json = options_to_json(fields.pop("options"))
    if "option_colors" in fields:
        rule.option_colors_json = options_to_json(fields.pop("option_colors"))
    for k, v in fields.items():
        setattr(rule, k, v)

    rule.updated_at = datetime.now(timezone.utc).replace(tzinfo=None)
    db.commit()
    db.refresh(rule)
    return _to_out(rule)


def delete_validation(db: Session, rule_id: int) -> bool:
    rule = db.query(DVModel).filter(DVModel.id == rule_id).first()
    if rule is None:
        raise NotFoundError("DataValidation", rule_id)
    db.delete(rule)
    db.commit()
    return True


def clear_cell_validation(db: Session, sheet_id: int, row: int, col: int) -> int | None:
    """Delete the rule on a specific cell if any. Returns the deleted rule's id
    (or None when the cell had no rule)."""
    _assert_sheet(db, sheet_id)
    rule = (
        db.query(DVModel)
        .filter(
            DVModel.sheet_id == sheet_id,
            DVModel.row == row,
            DVModel.col == col,
        )
        .first()
    )
    if rule is None:
        return None
    rule_id = rule.id
    db.delete(rule)
    db.commit()
    return rule_id

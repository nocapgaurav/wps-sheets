"""Service layer for ConditionalFormattingRule operations.

HTTP-agnostic: raises domain exceptions; never imports FastAPI.
All DB access lives here — routers are thin pass-throughs.

`values` and `format_style` are persisted as JSON text; this layer handles
(de)serialization so the rest of the app works with native list / dict shapes.
"""

from __future__ import annotations

import json

from sqlalchemy.orm import Session

from app.common.exceptions import NotFoundError
from app.sheets.models.conditional_formatting_rule import ConditionalFormattingRule
from app.sheets.schemas.conditional_formatting_rule import (
    ConditionalFormattingRuleCreate,
    ConditionalFormattingRuleList,
    ConditionalFormattingRuleOut,
    ConditionalFormattingRuleUpdate,
)


def _to_out(rule: ConditionalFormattingRule) -> ConditionalFormattingRuleOut:
    return ConditionalFormattingRuleOut.model_validate(rule)


# ---------------------------------------------------------------------------
# Queries
# ---------------------------------------------------------------------------


def list_rules(
    db: Session,
    sheet_id: int,
    page: int = 1,
    page_size: int = 500,
) -> ConditionalFormattingRuleList:
    """Return all rules for a sheet ordered by priority (highest first)."""
    q = (
        db.query(ConditionalFormattingRule)
        .filter(ConditionalFormattingRule.sheet_id == sheet_id)
        .order_by(ConditionalFormattingRule.priority, ConditionalFormattingRule.id)
    )
    total: int = q.count()
    offset = (max(page, 1) - 1) * page_size
    items = q.offset(offset).limit(page_size).all()
    return ConditionalFormattingRuleList(
        items=[_to_out(r) for r in items],
        total=total,
        page=page,
    )


def _get_or_404(db: Session, rule_id: int) -> ConditionalFormattingRule:
    rule = (
        db.query(ConditionalFormattingRule)
        .filter(ConditionalFormattingRule.id == rule_id)
        .first()
    )
    if rule is None:
        raise NotFoundError("ConditionalFormattingRule", rule_id)
    return rule


def _next_priority(db: Session, sheet_id: int) -> int:
    """Lowest unused priority value (new rules go to the bottom of the stack)."""
    existing = (
        db.query(ConditionalFormattingRule.priority)
        .filter(ConditionalFormattingRule.sheet_id == sheet_id)
        .all()
    )
    return (max((p for (p,) in existing), default=0)) + 1


# ---------------------------------------------------------------------------
# Mutations
# ---------------------------------------------------------------------------


def create_rule(
    db: Session, sheet_id: int, payload: ConditionalFormattingRuleCreate
) -> ConditionalFormattingRuleOut:
    rule = ConditionalFormattingRule(
        sheet_id=sheet_id,
        rule_type=payload.rule_type,
        operator=payload.operator,
        values=json.dumps(payload.values) if payload.values is not None else None,
        ranges=payload.ranges,
        format_style=payload.format_style.model_dump_json(exclude_none=True),
        priority=payload.priority
        if payload.priority is not None
        else _next_priority(db, sheet_id),
        stop_if_true=payload.stop_if_true,
        enabled=True,
    )
    db.add(rule)
    db.commit()
    db.refresh(rule)
    return _to_out(rule)


def update_rule(
    db: Session, rule_id: int, payload: ConditionalFormattingRuleUpdate
) -> ConditionalFormattingRuleOut:
    rule = _get_or_404(db, rule_id)
    data = payload.model_dump(exclude_unset=True)

    if "values" in data:
        v = data["values"]
        rule.values = json.dumps(v) if v is not None else None
    if "format_style" in data and data["format_style"] is not None:
        rule.format_style = payload.format_style.model_dump_json(exclude_none=True)  # type: ignore[union-attr]
    for field in ("rule_type", "operator", "ranges", "priority", "stop_if_true", "enabled"):
        if field in data:
            setattr(rule, field, data[field])

    db.commit()
    db.refresh(rule)
    return _to_out(rule)


def delete_rule(db: Session, rule_id: int) -> None:
    rule = _get_or_404(db, rule_id)
    db.delete(rule)
    db.commit()


def delete_all_rules_for_sheet(db: Session, sheet_id: int) -> int:
    """Clear every rule on a sheet; returns the number deleted."""
    deleted = (
        db.query(ConditionalFormattingRule)
        .filter(ConditionalFormattingRule.sheet_id == sheet_id)
        .delete(synchronize_session=False)
    )
    db.commit()
    return int(deleted)


def reorder_rules(
    db: Session, sheet_id: int, rule_ids: list[int]
) -> ConditionalFormattingRuleList:
    """Reassign priorities to match the given order (first = priority 1)."""
    rules = {
        r.id: r
        for r in db.query(ConditionalFormattingRule)
        .filter(ConditionalFormattingRule.sheet_id == sheet_id)
        .all()
    }
    for idx, rid in enumerate(rule_ids, start=1):
        rule = rules.get(rid)
        if rule is not None:
            rule.priority = idx
    db.commit()
    return list_rules(db, sheet_id)

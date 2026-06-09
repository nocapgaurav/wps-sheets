"""Thin router for ConditionalFormattingRule endpoints.

Rule B1: no db.add/commit/query here — all DB work delegates to the service.
Rule B2: imports app.sheets.schemas only (no app.sheets.models).
Rule B3: service raises NotFoundError; we translate to 404 here.
"""

from __future__ import annotations

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.launcher.api.deps import get_db
from app.common.exceptions import NotFoundError
from app.sheets.schemas.conditional_formatting_rule import (
    ConditionalFormattingRuleCreate,
    ConditionalFormattingRuleList,
    ConditionalFormattingRuleOut,
    ConditionalFormattingRuleUpdate,
    ReorderRequest,
)
from app.sheets.services import conditional_formatting_rule_service as svc

# Nested under a sheet: list / create / clear-all / reorder
sheet_cf_router = APIRouter(
    prefix="/sheets/sheets/{sheet_id}/conditional-formatting",
    tags=["conditional-formatting"],
)

# Flat resource access: update / delete a single rule
cf_router = APIRouter(
    prefix="/sheets/conditional-formatting",
    tags=["conditional-formatting"],
)


@sheet_cf_router.get("", response_model=ConditionalFormattingRuleList)
def list_rules(
    sheet_id: int,
    page: int = 1,
    page_size: int = 500,
    db: Session = Depends(get_db),
) -> ConditionalFormattingRuleList:
    return svc.list_rules(db, sheet_id=sheet_id, page=page, page_size=page_size)


@sheet_cf_router.post("", response_model=ConditionalFormattingRuleOut, status_code=201)
def create_rule(
    sheet_id: int,
    payload: ConditionalFormattingRuleCreate,
    db: Session = Depends(get_db),
) -> ConditionalFormattingRuleOut:
    return svc.create_rule(db, sheet_id=sheet_id, payload=payload)


@sheet_cf_router.put("/reorder", response_model=ConditionalFormattingRuleList)
def reorder_rules(
    sheet_id: int,
    payload: ReorderRequest,
    db: Session = Depends(get_db),
) -> ConditionalFormattingRuleList:
    return svc.reorder_rules(db, sheet_id=sheet_id, rule_ids=payload.rule_ids)


@sheet_cf_router.delete("", response_model=dict)
def delete_all_rules(
    sheet_id: int,
    db: Session = Depends(get_db),
) -> dict:
    deleted = svc.delete_all_rules_for_sheet(db, sheet_id=sheet_id)
    return {"deleted_count": deleted}


@cf_router.patch("/{rule_id}", response_model=ConditionalFormattingRuleOut)
def update_rule(
    rule_id: int,
    payload: ConditionalFormattingRuleUpdate,
    db: Session = Depends(get_db),
) -> ConditionalFormattingRuleOut:
    try:
        return svc.update_rule(db, rule_id, payload)
    except NotFoundError as exc:
        raise HTTPException(status_code=404, detail=str(exc))


@cf_router.delete("/{rule_id}", response_model=dict)
def delete_rule(
    rule_id: int,
    db: Session = Depends(get_db),
) -> dict:
    try:
        svc.delete_rule(db, rule_id)
        return {"deleted": True}
    except NotFoundError as exc:
        raise HTTPException(status_code=404, detail=str(exc))

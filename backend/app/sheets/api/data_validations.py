"""Thin router for SheetsDataValidation endpoints.

Spec paths:
  GET    /api/sheets/sheets/{sheet_id}/data-validations
  GET    /api/sheets/sheets/{sheet_id}/data-validations/cell?row=&col=
  POST   /api/sheets/sheets/{sheet_id}/data-validations    (upsert)
  PATCH  /api/sheets/data-validations/{id}
  DELETE /api/sheets/data-validations/{id}
  DELETE /api/sheets/sheets/{sheet_id}/data-validations/cell?row=&col=

Two prefix groups: nested for collection-level + cell lookup, flat for direct
record operations. Mirrors the checkbox / hyperlink / image router shape.
"""

from __future__ import annotations

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.launcher.api.deps import get_db
from app.common.exceptions import NotFoundError
from app.sheets.schemas.data_validation import (
    DataValidationCreate,
    DataValidationDeleteResponse,
    DataValidationList,
    DataValidationResponse,
    DataValidationUpdate,
)
from app.sheets.services import data_validation_service


# ── Nested under sheets: list + cell lookup + upsert ─────────────────────────
sheet_data_validations_router = APIRouter(
    prefix="/sheets/sheets", tags=["data-validations"]
)


@sheet_data_validations_router.get(
    "/{sheet_id}/data-validations", response_model=DataValidationList
)
def list_validations(
    sheet_id: int,
    db: Session = Depends(get_db),
) -> DataValidationList:
    try:
        return data_validation_service.list_validations(db, sheet_id)
    except NotFoundError as exc:
        raise HTTPException(status_code=404, detail=str(exc))


@sheet_data_validations_router.get(
    "/{sheet_id}/data-validations/cell",
    response_model=DataValidationResponse | None,
)
def get_cell_validation(
    sheet_id: int,
    row: int,
    col: int,
    db: Session = Depends(get_db),
) -> DataValidationResponse | None:
    try:
        return data_validation_service.get_cell_validation(db, sheet_id, row, col)
    except NotFoundError as exc:
        raise HTTPException(status_code=404, detail=str(exc))


@sheet_data_validations_router.post(
    "/{sheet_id}/data-validations",
    response_model=DataValidationResponse,
    status_code=201,
)
def upsert_validation(
    sheet_id: int,
    payload: DataValidationCreate,
    db: Session = Depends(get_db),
) -> DataValidationResponse:
    # path sheet_id wins over body sheet_id for safety
    if payload.sheet_id != sheet_id:
        payload = payload.model_copy(update={"sheet_id": sheet_id})
    try:
        return data_validation_service.upsert_validation(db, payload)
    except NotFoundError as exc:
        raise HTTPException(status_code=404, detail=str(exc))


@sheet_data_validations_router.delete(
    "/{sheet_id}/data-validations/cell",
    response_model=DataValidationDeleteResponse,
)
def clear_cell_validation(
    sheet_id: int,
    row: int,
    col: int,
    db: Session = Depends(get_db),
) -> DataValidationDeleteResponse:
    try:
        deleted_id = data_validation_service.clear_cell_validation(db, sheet_id, row, col)
        return DataValidationDeleteResponse(deleted=deleted_id is not None, id=deleted_id or 0)
    except NotFoundError as exc:
        raise HTTPException(status_code=404, detail=str(exc))


# ── Direct record operations ─────────────────────────────────────────────────
data_validations_router = APIRouter(
    prefix="/sheets/data-validations", tags=["data-validations"]
)


@data_validations_router.patch(
    "/{rule_id}", response_model=DataValidationResponse
)
def update_validation(
    rule_id: int,
    payload: DataValidationUpdate,
    db: Session = Depends(get_db),
) -> DataValidationResponse:
    try:
        return data_validation_service.update_validation(db, rule_id, payload)
    except NotFoundError as exc:
        raise HTTPException(status_code=404, detail=str(exc))


@data_validations_router.delete(
    "/{rule_id}", response_model=DataValidationDeleteResponse
)
def delete_validation(
    rule_id: int,
    db: Session = Depends(get_db),
) -> DataValidationDeleteResponse:
    try:
        data_validation_service.delete_validation(db, rule_id)
        return DataValidationDeleteResponse(deleted=True, id=rule_id)
    except NotFoundError as exc:
        raise HTTPException(status_code=404, detail=str(exc))

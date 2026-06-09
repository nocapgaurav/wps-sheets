"""Thin router for Cell, Row, and Column endpoints.

Spec paths (all under /api/sheets/sheets/{sheet_id}/):
  GET    cells?range=A1:Z100
  PATCH  cells                         — bulk update
  POST   cells/clear
  POST   cells/format
  POST   cells/merge
  POST   cells/unmerge
  POST   rows/insert
  POST   rows/delete
  PATCH  rows/resize
  POST   columns/insert
  POST   columns/delete
  PATCH  columns/resize
"""

from __future__ import annotations

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.launcher.api.deps import get_db
from app.common.exceptions import NotFoundError
from app.sheets.schemas.cell import (
    CellBatchOut,
    CellBatchUpdate,
    CellClearRequest,
    CellBorderRequest,
    CellFormatRequest,
    CellMergeRequest,
    CellRangeOut,
    CellShiftRequest,
    CellSplitFillRequest,
    CellUnmergeRequest,
)
from app.sheets.schemas.merged_range import MergedRangeOut
from app.sheets.schemas.find import FindRequest, FindResponse
from app.sheets.services import (
    cell_move_service,
    cell_service,
    cell_shift_service,
    find_service,
    merge_service,
)

router = APIRouter(prefix="/sheets/sheets", tags=["cells"])


# ── Find (search) ─────────────────────────────────────────────────────────

@router.post("/{sheet_id}/find", response_model=FindResponse)
def find_in_sheet(
    sheet_id: int,
    payload: FindRequest,
    db: Session = Depends(get_db),
) -> FindResponse:
    try:
        return find_service.find_in_sheet(db, sheet_id, payload)
    except NotFoundError as exc:
        raise HTTPException(status_code=404, detail=str(exc))


# ── Cell range / mutations ────────────────────────────────────────────────

@router.get("/{sheet_id}/cells", response_model=CellRangeOut)
def get_cells(
    sheet_id: int,
    range: str,
    db: Session = Depends(get_db),
) -> CellRangeOut:
    try:
        return cell_service.get_cell_range(db, sheet_id, range)
    except NotFoundError as exc:
        raise HTTPException(status_code=404, detail=str(exc))
    except ValueError as exc:
        raise HTTPException(status_code=422, detail=str(exc))


@router.patch("/{sheet_id}/cells", response_model=CellBatchOut)
def patch_cells(
    sheet_id: int,
    payload: CellBatchUpdate,
    db: Session = Depends(get_db),
) -> CellBatchOut:
    try:
        return cell_service.patch_cells(db, sheet_id, payload)
    except NotFoundError as exc:
        raise HTTPException(status_code=404, detail=str(exc))


@router.post("/{sheet_id}/cells/clear", response_model=dict)
def clear_cells(
    sheet_id: int,
    payload: CellClearRequest,
    db: Session = Depends(get_db),
) -> dict:
    try:
        return cell_service.clear_cells(db, sheet_id, payload)
    except NotFoundError as exc:
        raise HTTPException(status_code=404, detail=str(exc))
    except ValueError as exc:
        raise HTTPException(status_code=422, detail=str(exc))


@router.post("/{sheet_id}/cells/format", response_model=dict)
def format_cells(
    sheet_id: int,
    payload: CellFormatRequest,
    db: Session = Depends(get_db),
) -> dict:
    try:
        return cell_service.format_cells(db, sheet_id, payload)
    except NotFoundError as exc:
        raise HTTPException(status_code=404, detail=str(exc))
    except ValueError as exc:
        raise HTTPException(status_code=422, detail=str(exc))


@router.post("/{sheet_id}/cells/border", response_model=CellBatchOut)
def apply_border(
    sheet_id: int,
    payload: CellBorderRequest,
    db: Session = Depends(get_db),
) -> CellBatchOut:
    try:
        return cell_service.apply_border(db, sheet_id, payload)
    except NotFoundError as exc:
        raise HTTPException(status_code=404, detail=str(exc))
    except ValueError as exc:
        raise HTTPException(status_code=422, detail=str(exc))


@router.post(
    "/{sheet_id}/cells/merge", response_model=list[MergedRangeOut], status_code=201
)
def merge_cells(
    sheet_id: int,
    payload: CellMergeRequest,
    db: Session = Depends(get_db),
) -> list[MergedRangeOut]:
    try:
        return merge_service.merge_cells(db, sheet_id, payload)
    except NotFoundError as exc:
        raise HTTPException(status_code=404, detail=str(exc))
    except ValueError as exc:
        raise HTTPException(status_code=422, detail=str(exc))


@router.post("/{sheet_id}/cells/unmerge", response_model=dict)
def unmerge_cells(
    sheet_id: int,
    payload: CellUnmergeRequest,
    db: Session = Depends(get_db),
) -> dict:
    try:
        return merge_service.unmerge_cells(db, sheet_id, payload)
    except NotFoundError as exc:
        raise HTTPException(status_code=404, detail=str(exc))
    except ValueError as exc:
        raise HTTPException(status_code=422, detail=str(exc))


@router.post("/{sheet_id}/cells/split-fill", response_model=dict)
def split_and_fill(
    sheet_id: int,
    payload: CellSplitFillRequest,
    db: Session = Depends(get_db),
) -> dict:
    try:
        return merge_service.split_and_fill(db, sheet_id, payload)
    except NotFoundError as exc:
        raise HTTPException(status_code=404, detail=str(exc))
    except ValueError as exc:
        raise HTTPException(status_code=422, detail=str(exc))


# ── Row operations ────────────────────────────────────────────────────────

@router.post("/{sheet_id}/cells/shift", response_model=dict)
def shift_cells(
    sheet_id: int,
    payload: CellShiftRequest,
    db: Session = Depends(get_db),
) -> dict:
    """Insert/Delete cells over the SELECTED rectangle only (Shift Down/Right/
    Up/Left) — distinct from the whole-row / whole-column endpoints below.

    Body: {"r1","c1","r2","c2","operation"} where operation is one of
    insert-down | insert-right | delete-left | delete-up.
    """
    try:
        return cell_shift_service.shift_cells(
            db,
            sheet_id,
            r1=payload.r1,
            c1=payload.c1,
            r2=payload.r2,
            c2=payload.c2,
            operation=payload.operation,
        )
    except NotFoundError as exc:
        raise HTTPException(status_code=404, detail=str(exc))
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc))


@router.post("/{sheet_id}/rows/insert", response_model=dict)
def insert_rows(
    sheet_id: int,
    payload: dict,
    db: Session = Depends(get_db),
) -> dict:
    try:
        return cell_service.insert_rows(
            db,
            sheet_id,
            at=payload["at"],
            count=payload["count"],
            direction=payload.get("direction", "above"),
        )
    except NotFoundError as exc:
        raise HTTPException(status_code=404, detail=str(exc))


@router.post("/{sheet_id}/rows/delete", response_model=dict)
def delete_rows(
    sheet_id: int,
    payload: dict,
    db: Session = Depends(get_db),
) -> dict:
    try:
        return cell_service.delete_rows(
            db, sheet_id, start=payload["start"], count=payload["count"]
        )
    except NotFoundError as exc:
        raise HTTPException(status_code=404, detail=str(exc))


@router.patch("/{sheet_id}/rows/resize", response_model=dict)
def resize_rows(
    sheet_id: int,
    payload: dict,
    db: Session = Depends(get_db),
) -> dict:
    try:
        return cell_service.resize_rows(
            db,
            sheet_id,
            start=payload["start"],
            count=payload["count"],
            height_px=payload["height_px"],
        )
    except NotFoundError as exc:
        raise HTTPException(status_code=404, detail=str(exc))


# ── Column operations ─────────────────────────────────────────────────────

@router.post("/{sheet_id}/columns/insert", response_model=dict)
def insert_columns(
    sheet_id: int,
    payload: dict,
    db: Session = Depends(get_db),
) -> dict:
    try:
        return cell_service.insert_columns(
            db,
            sheet_id,
            at=payload["at"],
            count=payload["count"],
            direction=payload.get("direction", "above"),
        )
    except NotFoundError as exc:
        raise HTTPException(status_code=404, detail=str(exc))


@router.post("/{sheet_id}/columns/delete", response_model=dict)
def delete_columns(
    sheet_id: int,
    payload: dict,
    db: Session = Depends(get_db),
) -> dict:
    try:
        return cell_service.delete_columns(
            db, sheet_id, start=payload["start"], count=payload["count"]
        )
    except NotFoundError as exc:
        raise HTTPException(status_code=404, detail=str(exc))


@router.patch("/{sheet_id}/columns/resize", response_model=dict)
def resize_columns(
    sheet_id: int,
    payload: dict,
    db: Session = Depends(get_db),
) -> dict:
    try:
        return cell_service.resize_columns(
            db,
            sheet_id,
            start=payload["start"],
            count=payload["count"],
            width_px=payload["width_px"],
        )
    except NotFoundError as exc:
        raise HTTPException(status_code=404, detail=str(exc))


# ── Drag-reorder (move whole rows / columns) ──────────────────────────────
# Mirrors the raw-dict convention of the sibling row/col endpoints above.
# `src_start`/`src_end` are inclusive 1-based; `dest` is the index the block is
# re-inserted BEFORE (drop-indicator leading edge).

@router.post("/{sheet_id}/columns/move", response_model=dict)
def move_columns(
    sheet_id: int,
    payload: dict,
    db: Session = Depends(get_db),
) -> dict:
    try:
        return cell_move_service.move_columns(
            db,
            sheet_id,
            src_start=payload["src_start"],
            src_end=payload["src_end"],
            dest=payload["dest"],
        )
    except NotFoundError as exc:
        raise HTTPException(status_code=404, detail=str(exc))


@router.post("/{sheet_id}/rows/move", response_model=dict)
def move_rows(
    sheet_id: int,
    payload: dict,
    db: Session = Depends(get_db),
) -> dict:
    try:
        return cell_move_service.move_rows(
            db,
            sheet_id,
            src_start=payload["src_start"],
            src_end=payload["src_end"],
            dest=payload["dest"],
        )
    except NotFoundError as exc:
        raise HTTPException(status_code=404, detail=str(exc))

"""Service layer for Sheet (tab) operations within a Workbook.

HTTP-agnostic: raises domain exceptions; never imports FastAPI.
All DB access lives here — routers are thin pass-throughs.
"""

from __future__ import annotations

import re

from sqlalchemy import func
from sqlalchemy.orm import Session

from app.common.exceptions import ConflictError, NotFoundError
from app.sheets.models.sheet import Sheet as SheetModel
from app.sheets.models.workbook import Workbook as WorkbookModel
from app.sheets.schemas.sheet import SheetCreate, SheetList, SheetOut, SheetUpdate

# WPS forbids these characters in a sheet name (parity with the inline rename UI).
_FORBIDDEN_NAME_CHARS = re.compile(r"[\\/:?*\[\]]")


def _validate_sheet_name(db: Session, sheet: SheetModel, name: str) -> None:
    """Reject names with forbidden characters or that duplicate a sibling tab.

    Mirrors the front-end inline-rename validation so an invalid name can never
    be persisted, even by a caller that bypasses the UI.
    """
    if _FORBIDDEN_NAME_CHARS.search(name):
        raise ConflictError(
            "The following strings cannot be included in the name: \\ / : ? * [ ]"
        )
    trimmed = name.strip()
    if not trimmed:
        return
    dup = (
        db.query(SheetModel)
        .filter(
            SheetModel.workbook_id == sheet.workbook_id,
            SheetModel.id != sheet.id,
            func.lower(SheetModel.name) == trimmed.lower(),
        )
        .first()
    )
    if dup is not None:
        raise ConflictError("Duplicate name, please enter another name")


def _to_out(sheet: SheetModel) -> SheetOut:
    return SheetOut.model_validate(sheet)


def _assert_workbook(db: Session, workbook_id: int) -> WorkbookModel:
    wb = db.query(WorkbookModel).filter(WorkbookModel.id == workbook_id).first()
    if wb is None:
        raise NotFoundError("Workbook", workbook_id)
    return wb


def _get_sheet_or_404(db: Session, sheet_id: int) -> SheetModel:
    sheet = db.query(SheetModel).filter(SheetModel.id == sheet_id).first()
    if sheet is None:
        raise NotFoundError("Sheet", sheet_id)
    return sheet


# ---------------------------------------------------------------------------
# Queries
# ---------------------------------------------------------------------------

def list_sheets(db: Session, workbook_id: int) -> SheetList:
    _assert_workbook(db, workbook_id)
    items = (
        db.query(SheetModel)
        .filter(SheetModel.workbook_id == workbook_id)
        .order_by(SheetModel.index)
        .all()
    )
    return SheetList(items=[_to_out(s) for s in items], total=len(items), page=1)


# ---------------------------------------------------------------------------
# Mutations
# ---------------------------------------------------------------------------

def create_sheet(
    db: Session, workbook_id: int, payload: SheetCreate
) -> SheetOut:
    _assert_workbook(db, workbook_id)

    # Determine the next index if not specified.
    if payload.index is not None:
        idx = payload.index
    else:
        last = (
            db.query(SheetModel)
            .filter(SheetModel.workbook_id == workbook_id)
            .order_by(SheetModel.index.desc())
            .first()
        )
        idx = (last.index + 1) if last else 0

    sheet = SheetModel(
        workbook_id=workbook_id,
        name=payload.name,
        index=idx,
        tab_color=None,
        hidden=False,
        protected=False,
        view_zoom=100,
        view_grid_lines=True,
        view_headings=True,
        freeze_rows=0,
        freeze_cols=0,
    )
    db.add(sheet)
    db.commit()
    db.refresh(sheet)
    return _to_out(sheet)


def update_sheet(
    db: Session, sheet_id: int, payload: SheetUpdate
) -> SheetOut:
    sheet = _get_sheet_or_404(db, sheet_id)

    if payload.name is not None:
        _validate_sheet_name(db, sheet, payload.name)
        sheet.name = payload.name
    if payload.index is not None:
        sheet.index = payload.index
    if payload.tab_color is not None:
        sheet.tab_color = payload.tab_color
    if payload.hidden is not None:
        sheet.hidden = payload.hidden
    if payload.freeze_rows is not None:
        sheet.freeze_rows = payload.freeze_rows
    if payload.freeze_cols is not None:
        sheet.freeze_cols = payload.freeze_cols
    if payload.clipped_rows is not None:
        sheet.clipped_rows = payload.clipped_rows
    if payload.clipped_cols is not None:
        sheet.clipped_cols = payload.clipped_cols
    if payload.view_zoom is not None:
        sheet.view_zoom = payload.view_zoom
    if payload.view_grid_lines is not None:
        sheet.view_grid_lines = payload.view_grid_lines
    if payload.view_headings is not None:
        sheet.view_headings = payload.view_headings
    if payload.view_eye_protect is not None:
        sheet.view_eye_protect = payload.view_eye_protect
    if payload.view_interlaced_color is not None:
        sheet.view_interlaced_color = payload.view_interlaced_color
    if payload.view_highlight_color is not None:
        sheet.view_highlight_color = payload.view_highlight_color
    if payload.default_column_width_px is not None:
        sheet.default_column_width_px = payload.default_column_width_px

    db.commit()
    db.refresh(sheet)
    return _to_out(sheet)


def delete_sheet(db: Session, sheet_id: int) -> bool:
    sheet = _get_sheet_or_404(db, sheet_id)
    db.delete(sheet)
    db.commit()
    return True


def duplicate_sheet(db: Session, sheet_id: int) -> SheetOut:
    src = _get_sheet_or_404(db, sheet_id)

    # Find the next available index in the same workbook.
    last = (
        db.query(SheetModel)
        .filter(SheetModel.workbook_id == src.workbook_id)
        .order_by(SheetModel.index.desc())
        .first()
    )
    new_index = (last.index + 1) if last else 0

    copy = SheetModel(
        workbook_id=src.workbook_id,
        name=f"{src.name} (Copy)",
        index=new_index,
        tab_color=src.tab_color,
        hidden=src.hidden,
        protected=src.protected,
        view_zoom=src.view_zoom,
        view_grid_lines=src.view_grid_lines,
        view_headings=src.view_headings,
        freeze_rows=src.freeze_rows,
        freeze_cols=src.freeze_cols,
        default_column_width_px=src.default_column_width_px,
    )
    db.add(copy)
    db.commit()
    db.refresh(copy)
    return _to_out(copy)

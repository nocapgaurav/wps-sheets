"""Service layer for PageSetup operations.

HTTP-agnostic: raises domain exceptions; never imports FastAPI.
All DB access lives here — routers are thin pass-throughs.

GET auto-creates: if no PageSetup row exists for a sheet, one is created with
safe defaults so that every sheet conceptually always has a page setup.

PUT replaces: idempotent full-replacement semantics (upsert on sheet_id).
"""

from __future__ import annotations

from sqlalchemy.orm import Session

from app.common.exceptions import NotFoundError
from app.sheets.models.page_setup import PageSetup as PageSetupModel
from app.sheets.schemas.page_setup import PageSetupCreate, PageSetupOut, PageSetupUpdate


def _to_out(ps: PageSetupModel) -> PageSetupOut:
    return PageSetupOut.model_validate(ps)


def _default_setup(sheet_id: int) -> PageSetupModel:
    """Build a PageSetupModel with all defaults (mirrors server_default values)."""
    return PageSetupModel(
        sheet_id=sheet_id,
        paper_size="a4",
        paper_width_mm=None,
        paper_height_mm=None,
        orientation="portrait",
        margin_top_mm=15,
        margin_right_mm=15,
        margin_bottom_mm=15,
        margin_left_mm=15,
        margin_header_mm=13,
        margin_footer_mm=13,
        header_left=None,
        header_center=None,
        header_right=None,
        footer_left=None,
        footer_center=None,
        footer_right=None,
        print_area=None,
        print_titles_rows=None,
        print_titles_cols=None,
        scale_percent=100,
        fit_to_pages_wide=0,
        fit_to_pages_tall=0,
        black_and_white=False,
        draft_quality=False,
        print_gridlines=False,
        print_headings=False,
    )


# ---------------------------------------------------------------------------
# Queries
# ---------------------------------------------------------------------------


def get_page_setup(db: Session, sheet_id: int) -> PageSetupOut:
    """Return the page setup for the sheet, auto-creating defaults if absent."""
    ps = (
        db.query(PageSetupModel)
        .filter(PageSetupModel.sheet_id == sheet_id)
        .first()
    )
    if ps is None:
        ps = _default_setup(sheet_id)
        db.add(ps)
        db.commit()
        db.refresh(ps)
    return _to_out(ps)


# ---------------------------------------------------------------------------
# Mutations
# ---------------------------------------------------------------------------


def upsert_page_setup(
    db: Session, sheet_id: int, payload: PageSetupUpdate
) -> PageSetupOut:
    """Replace (or create) the page setup for a sheet (PUT semantics)."""
    ps = (
        db.query(PageSetupModel)
        .filter(PageSetupModel.sheet_id == sheet_id)
        .first()
    )
    if ps is None:
        ps = _default_setup(sheet_id)
        db.add(ps)
        db.flush()

    # Apply every field that was supplied; PUT replaces with defaults from the
    # payload object (which itself holds sensible defaults).
    for field, value in payload.model_dump(exclude_unset=False).items():
        setattr(ps, field, value)

    db.commit()
    db.refresh(ps)
    return _to_out(ps)

"""Pydantic schemas for the PageSetup entity.

Wire shape contract
-------------------
- PageSetupCreate : fields accepted at POST /api/sheets/{id}/page-setup
- PageSetupUpdate : fields accepted at PUT /api/page-setups/{id}
- PageSetupOut    : full resource returned by every write + GET endpoints

No ListOut: page_setup is a 1-to-1 relationship with a sheet (UNIQUE sheet_id).

Storage vs wire divergence
--------------------------
Storage and wire shapes are identical for this entity.  The six margin fields
and the two band-count fields are kept as separate integer columns rather than
nesting them in an object; a Pydantic computed_field can be added later if the
wire needs a nested Margins object without touching the model.
"""

from __future__ import annotations

from typing import Literal, Optional

from pydantic import BaseModel, ConfigDict, Field

PaperSize = Literal["a4", "letter", "legal", "a3", "a5", "custom"]
Orientation = Literal["portrait", "landscape"]


class PageSetupCreate(BaseModel):
    """Payload accepted when creating a page-setup record for a sheet."""

    paper_size: PaperSize = "a4"
    paper_width_mm: Optional[int] = Field(default=None, ge=1)
    paper_height_mm: Optional[int] = Field(default=None, ge=1)
    orientation: Orientation = "portrait"
    margin_top_mm: int = Field(default=15, ge=0)
    margin_right_mm: int = Field(default=15, ge=0)
    margin_bottom_mm: int = Field(default=15, ge=0)
    margin_left_mm: int = Field(default=15, ge=0)
    margin_header_mm: int = Field(default=13, ge=0)
    margin_footer_mm: int = Field(default=13, ge=0)
    header_left: Optional[str] = None
    header_center: Optional[str] = None
    header_right: Optional[str] = None
    footer_left: Optional[str] = None
    footer_center: Optional[str] = None
    footer_right: Optional[str] = None
    print_area: Optional[str] = None
    print_titles_rows: Optional[str] = None
    print_titles_cols: Optional[str] = None
    scale_percent: int = Field(default=100, ge=10, le=400)
    fit_to_pages_wide: int = Field(default=0, ge=0)
    fit_to_pages_tall: int = Field(default=0, ge=0)
    black_and_white: bool = False
    draft_quality: bool = False
    print_gridlines: bool = False
    print_headings: bool = False


class PageSetupUpdate(BaseModel):
    """Partial-update payload for a page-setup; all fields optional."""

    paper_size: Optional[PaperSize] = None
    paper_width_mm: Optional[int] = Field(default=None, ge=1)
    paper_height_mm: Optional[int] = Field(default=None, ge=1)
    orientation: Optional[Orientation] = None
    margin_top_mm: Optional[int] = Field(default=None, ge=0)
    margin_right_mm: Optional[int] = Field(default=None, ge=0)
    margin_bottom_mm: Optional[int] = Field(default=None, ge=0)
    margin_left_mm: Optional[int] = Field(default=None, ge=0)
    margin_header_mm: Optional[int] = Field(default=None, ge=0)
    margin_footer_mm: Optional[int] = Field(default=None, ge=0)
    header_left: Optional[str] = None
    header_center: Optional[str] = None
    header_right: Optional[str] = None
    footer_left: Optional[str] = None
    footer_center: Optional[str] = None
    footer_right: Optional[str] = None
    print_area: Optional[str] = None
    print_titles_rows: Optional[str] = None
    print_titles_cols: Optional[str] = None
    scale_percent: Optional[int] = Field(default=None, ge=10, le=400)
    fit_to_pages_wide: Optional[int] = Field(default=None, ge=0)
    fit_to_pages_tall: Optional[int] = Field(default=None, ge=0)
    black_and_white: Optional[bool] = None
    draft_quality: Optional[bool] = None
    print_gridlines: Optional[bool] = None
    print_headings: Optional[bool] = None


class PageSetupOut(BaseModel):
    """Full page-setup resource returned on every write and GET."""

    model_config = ConfigDict(from_attributes=True)

    id: int
    sheet_id: int
    paper_size: str
    paper_width_mm: Optional[int]
    paper_height_mm: Optional[int]
    orientation: str
    margin_top_mm: int
    margin_right_mm: int
    margin_bottom_mm: int
    margin_left_mm: int
    margin_header_mm: int
    margin_footer_mm: int
    header_left: Optional[str]
    header_center: Optional[str]
    header_right: Optional[str]
    footer_left: Optional[str]
    footer_center: Optional[str]
    footer_right: Optional[str]
    print_area: Optional[str]
    print_titles_rows: Optional[str]
    print_titles_cols: Optional[str]
    scale_percent: int
    fit_to_pages_wide: int
    fit_to_pages_tall: int
    black_and_white: bool
    draft_quality: bool
    print_gridlines: bool
    print_headings: bool

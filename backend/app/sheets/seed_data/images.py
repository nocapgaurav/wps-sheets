"""Seed data for Image — pictures inserted into spreadsheet cell regions.

Covers all UI states the Image screens need:
  - Populated: 4 images across three sheets
  - Mix of formats: PNG, SVG, JPG
  - Varied dimensions: small icon (64x64), medium (200x200, 320x240), large (480x300)
  - With and without alt text (empty alt = edge case)
  - Spread across sheet_slot 0 (Sales) and sheet_slot 2 (Sheet1) and
    sheet_slot 3 (Income) so list endpoints return multi-sheet results.

sheet_slot mapping (same as SEED_SHEETS in sheets_entities.py):
  0 = Sales     (Workbook 0 / Sales Q4 2025)   → task sheet_id=1
  1 = Forecast  (Workbook 0 / Sales Q4 2025)   → task sheet_id=2
  2 = Sheet1    (Workbook 1 / Untitled-1)       → task sheet_id=3
  3 = Income    (Workbook 2 / Budget 2026)      → task sheet_id=4
  4 = Expenses  (Workbook 2 / Budget 2026)      → task sheet_id=5

States covered:
  - Row 1: medium PNG, anchor B2 (row=2, col=2), with alt text
  - Row 2: large PNG, anchor A12 (row=12, col=1), with alt text
  - Row 3: medium JPG, anchor C5 (row=5, col=3), with alt text
  - Row 4: small icon PNG, anchor A1 (row=1, col=1), empty alt (edge case)
"""

from __future__ import annotations

# ---------------------------------------------------------------------------
# SEED_IMAGES — list[dict]
# Each dict carries:
#   sheet_slot  : int    — index into the live sheet_rows list (0-based)
#   anchor_row  : int    — 1-based row index of the top-left anchor cell
#   anchor_col  : int    — 1-based column index of the top-left anchor cell
#   width_px    : int    — rendered width in pixels
#   height_px   : int    — rendered height in pixels
#   src_url     : str    — URL to the image source
#   alt_text    : str    — accessibility alt text (empty string = no alt)
# ---------------------------------------------------------------------------
SEED_IMAGES: list[dict] = []  # cleared: referenced the removed Sales/Budget sheets
_UNUSED_IMAGES: list[dict] = [
    # Row 1 — medium PNG, sheet_slot=0 (Sales), anchor B2
    # Covers: PNG format, medium size, descriptive alt text
    {
        "sheet_slot": 0,
        "anchor_row": 2,
        "anchor_col": 2,
        "width_px": 320,
        "height_px": 240,
        "src_url": "/images/q1_chart_screenshot.png",
        "alt_text": "Q1 revenue chart",
    },

    # Row 2 — large SVG, sheet_slot=0 (Sales), anchor A12
    # Covers: SVG format, large size, deep row number
    {
        "sheet_slot": 0,
        "anchor_row": 12,
        "anchor_col": 1,
        "width_px": 480,
        "height_px": 300,
        "src_url": "/images/org_diagram.svg",
        "alt_text": "Org structure diagram",
    },

    # Row 3 — medium JPG, sheet_slot=2 (Sheet1), anchor C5
    # Covers: JPG format, square-ish medium size, different sheet
    {
        "sheet_slot": 2,
        "anchor_row": 5,
        "anchor_col": 3,
        "width_px": 200,
        "height_px": 200,
        "src_url": "/images/product_photo.jpg",
        "alt_text": "Product hero shot",
    },

    # Row 4 — small icon PNG, sheet_slot=3 (Income), anchor A1
    # Covers: small icon size (64x64), empty alt text edge case, top-left anchor
    {
        "sheet_slot": 3,
        "anchor_row": 1,
        "anchor_col": 1,
        "width_px": 64,
        "height_px": 64,
        "src_url": "/images/company_logo.png",
        "alt_text": "",
    },
]

"""Seed data for DocumentWatermark — one optional watermark per workbook.

Covers all UI states the WatermarkDialog and watermark-aware screens need:
  - Populated (text kind): workbook 1 — diagonal CONFIDENTIAL stamp, bold, grey,
    30 % opacity, -45 ° rotation.  Exercises the TextPanel + LayoutPanel states.
  - Populated (image kind): workbook 2 — tiled logo image at 20 % opacity,
    0 ° rotation, 75 % scale.  Exercises the ImagePanel + LayoutPanel states.
  - No watermark: workbook 3 deliberately has no row here, so the
    GET /api/sheets/workbooks/3/watermark endpoint returns 404 and the UI
    shows the "no watermark set" (empty) state.

workbook_id mapping (stable because seed_sheets_entities inserts workbooks in
insertion order and SQLite autoincrement gives 1, 2, 3):
  1 = Sales Q4 2025
  2 = Untitled-1
  3 = Budget 2026   ← no watermark (404 / empty-state)

Unique constraint: one row per workbook_id.
"""

from __future__ import annotations

# ---------------------------------------------------------------------------
# SEED_DOCUMENT_WATERMARKS — list[dict]
# Each dict maps directly to DocumentWatermark column names.
# workbook_slot : int — 0-based index into the live workbook_rows list built
#                       by seed.py (0 → workbook id 1, 1 → id 2, etc.)
# ---------------------------------------------------------------------------
SEED_DOCUMENT_WATERMARKS: list[dict] = []  # cleared: referenced the removed Sales/Budget sheets
_UNUSED_DOCUMENT_WATERMARKS: list[dict] = [
    # -----------------------------------------------------------------------
    # Row 1 — text watermark on workbook slot 0 (workbook_id=1, Sales Q4 2025)
    # Diagonal "CONFIDENTIAL" stamp; exercises TextPanel + diagonal layout.
    # -----------------------------------------------------------------------
    {
        "workbook_slot": 0,
        "kind": "text",
        "text": "CONFIDENTIAL",
        "font_family": "Arial",
        "font_size": 64,
        "font_color": "#CCCCCC",
        "font_bold": True,
        "font_italic": False,
        "opacity": 30,
        "rotation_deg": -45,
        "layout": "diagonal",
        "image_url": None,
        "image_scale_percent": 100,
    },

    # -----------------------------------------------------------------------
    # Row 2 — image watermark on workbook slot 1 (workbook_id=2, Untitled-1)
    # Tiled logo at 20 % opacity; exercises ImagePanel + tile layout.
    # -----------------------------------------------------------------------
    {
        "workbook_slot": 1,
        "kind": "image",
        "text": None,
        "font_family": "Arial",
        "font_size": 48,
        "font_color": "#CCCCCC",
        "font_bold": False,
        "font_italic": False,
        "opacity": 20,
        "rotation_deg": 0,
        "layout": "tile",
        "image_url": "/watermarks/logo.png",
        "image_scale_percent": 75,
    },

    # workbook slot 2 (workbook_id=3, Budget 2026) intentionally omitted
    # → no row = "no watermark" state for QA / 404 coverage.
]

"""Seed data for Hyperlink — cell-level hyperlink insert objects (Insert → Link).

Covers all UI states the Hyperlink screens need:
  - Populated: 5 hyperlinks spread across 3 sheets
  - External https URLs with display label (typical rows)
  - mailto edge: url scheme other than https
  - Empty-label edge: label="" — cell shows raw URL
  - Internal anchor edge: url starts with '#' (intra-workbook jump)

sheet_slot mapping (same as SEED_SHEETS in sheets_entities.py):
  0 = Sales     (Workbook 0 / Sales Q4 2025)   ← sheet_id=1 after reset
  1 = Forecast  (Workbook 0 / Sales Q4 2025)   ← sheet_id=2 after reset
  2 = Sheet1    (Workbook 1 / Untitled-1)       ← sheet_id=3 after reset
  3 = Income    (Workbook 2 / Budget 2026)      ← sheet_id=4 after reset
  4 = Expenses  (Workbook 2 / Budget 2026)      ← sheet_id=5 after reset

Unique constraint: (sheet_id, row, col) — no two rows share the same triple.
"""

from __future__ import annotations

# ---------------------------------------------------------------------------
# SEED_HYPERLINKS — list[dict]
# Each dict carries:
#   sheet_slot : int  — 0-based index into the live sheet_rows list built by seed.py
#   row        : int  — 1-based row index
#   col        : int  — 1-based column index
#   url        : str  — target URL (https, mailto, or internal anchor)
#   label      : str  — display label shown in the cell (may be empty string)
# ---------------------------------------------------------------------------
SEED_HYPERLINKS: list[dict] = []  # cleared: referenced the removed Sales/Budget sheets
_UNUSED_HYPERLINKS: list[dict] = [
    # --- Sheet slot 0 (Sales) -----------------------------------------------

    # Typical external https URL with label — row 2 col 5 (E2)
    {
        "sheet_slot": 0,
        "row": 2,
        "col": 5,
        "url": "https://example.com/q1-report",
        "label": "Q1 Report",
    },

    # External https to docs site — row 8 col 3 (C8)
    {
        "sheet_slot": 0,
        "row": 8,
        "col": 3,
        "url": "https://docs.wps.com/",
        "label": "Documentation",
    },

    # mailto edge: non-https scheme — row 15 col 2 (B15)
    {
        "sheet_slot": 0,
        "row": 15,
        "col": 2,
        "url": "mailto:team@example.com",
        "label": "Email team",
    },

    # --- Sheet slot 2 (Sheet1) ----------------------------------------------

    # Empty-label edge: label="" — cell displays the raw URL — row 4 col 4 (D4)
    {
        "sheet_slot": 2,
        "row": 4,
        "col": 4,
        "url": "https://github.com/scaler/repo",
        "label": "",
    },

    # --- Sheet slot 3 (Income) ----------------------------------------------

    # Internal anchor edge: intra-workbook jump — row 1 col 1 (A1)
    {
        "sheet_slot": 3,
        "row": 1,
        "col": 1,
        "url": "#sheet2!A1",
        "label": "Jump to Sheet2",
    },
]

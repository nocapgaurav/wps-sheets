"""Seed data for Checkbox — cell-level boolean insert objects (Insert → Checkbox).

Covers all UI states the Checkbox screens need:
  - Populated: 5 checkboxes across two sheets
  - Mix of value=True and value=False
  - All three style variants: 'default', 'square', 'circle'
  - Edge: top-left cell (row=1, col=1) and a deep cell (row=10, col=5)
  - Spread across sheet_slot 0 (Sales) and sheet_slot 3 (Income) so list
    endpoints return non-trivial multi-sheet results.

sheet_slot mapping (same as SEED_SHEETS in sheets_entities.py):
  0 = Sales     (Workbook 0 / Sales Q4 2025)
  1 = Forecast  (Workbook 0 / Sales Q4 2025)
  2 = Sheet1    (Workbook 1 / Untitled-1)
  3 = Income    (Workbook 2 / Budget 2026)
  4 = Expenses  (Workbook 2 / Budget 2026)

Unique constraint: (sheet_id, row, col) — no two rows share the same triple.
None of the (sheet_slot, row, col) tuples below collide with Cell rows or each
other.
"""

from __future__ import annotations

# ---------------------------------------------------------------------------
# SEED_CHECKBOXES — list[dict]
# Each dict carries:
#   sheet_slot : int  — index into the live sheet_rows list built by seed.py
#   row        : int  — 1-based row index
#   col        : int  — 1-based column index
#   value      : bool — checked state
#   style      : str  — 'default' | 'square' | 'circle'
# ---------------------------------------------------------------------------
SEED_CHECKBOXES: list[dict] = []  # cleared: referenced the removed Sales/Budget sheets
_UNUSED_CHECKBOXES: list[dict] = [
    # --- Sheet slot 0 (Sales) -----------------------------------------------

    # Edge case: top-left cell (row=1, col=1).
    # Note: A1 on Sales is the merged title cell, but the *checkbox* table is
    # separate from Cell — no collision in checkboxes table.
    {
        "sheet_slot": 0,
        "row": 1,
        "col": 1,
        "value": True,
        "style": "default",
    },

    # Typical checked checkbox, square style — row 5 col 5 (E5)
    {
        "sheet_slot": 0,
        "row": 5,
        "col": 5,
        "value": True,
        "style": "square",
    },

    # Unchecked, circle style — row 10 col 5 (E10, "deep" edge case)
    {
        "sheet_slot": 0,
        "row": 10,
        "col": 5,
        "value": False,
        "style": "circle",
    },

    # --- Sheet slot 3 (Income) ----------------------------------------------

    # Unchecked, default style — row 2 col 6 (F2)
    {
        "sheet_slot": 3,
        "row": 2,
        "col": 6,
        "value": False,
        "style": "default",
    },

    # Checked, square style — row 8 col 3 (C8)
    {
        "sheet_slot": 3,
        "row": 8,
        "col": 3,
        "value": True,
        "style": "square",
    },
]

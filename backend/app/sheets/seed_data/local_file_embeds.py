"""Seed data for LocalFileEmbed — file attachments anchored to cells.

Covers all UI states the LocalFileEmbed screens need:
  - Populated: 5 embeds across two sheets
  - Mix of MIME types: PDF, Word doc, Excel, image, plain text
  - Varied file sizes (bytes)
  - Spread across sheet_slot 0 (Sales) and sheet_slot 3 (Income) so list
    endpoints return non-trivial multi-sheet results.

sheet_slot mapping (same as SEED_SHEETS in sheets_entities.py):
  0 = Sales     (Workbook 0 / Sales Q4 2025)
  1 = Forecast  (Workbook 0 / Sales Q4 2025)
  2 = Sheet1    (Workbook 1 / Untitled-1)
  3 = Income    (Workbook 2 / Budget 2026)
  4 = Expenses  (Workbook 2 / Budget 2026)

Unique constraint: (sheet_id, anchor_row, anchor_col) — no two rows share
the same triple.  None of the (sheet_slot, anchor_row, anchor_col) tuples
below collide with Checkbox rows or each other.
"""

from __future__ import annotations

# ---------------------------------------------------------------------------
# SEED_LOCAL_FILE_EMBEDS — list[dict]
# Each dict carries:
#   sheet_slot         : int    — index into the live sheet_rows list
#   anchor_row         : int    — 1-based row index of the anchor cell
#   anchor_col         : int    — 1-based column index of the anchor cell
#   file_name          : str    — user-visible filename
#   file_url           : str    — relative path to the stored file
#   file_size          : int    — size in bytes
#   mime_type          : str    — MIME type string
#   icon_url           : str    — relative path to the icon chip image
#   created_by_user_id : int    — owner; matches seeded user (747887098)
# ---------------------------------------------------------------------------
SEED_LOCAL_FILE_EMBEDS: list[dict] = []  # cleared: referenced the removed Sales/Budget sheets
_UNUSED_LOCAL_FILE_EMBEDS: list[dict] = [
    # --- Sheet slot 0 (Sales) -----------------------------------------------

    # PDF report anchored at C3 (row=3, col=2)
    {
        "sheet_slot": 0,
        "anchor_row": 3,
        "anchor_col": 2,
        "file_name": "Q1_Report.pdf",
        "file_url": "/files/Q1_Report.pdf",
        "file_size": 2_457_600,
        "mime_type": "application/pdf",
        "icon_url": "/icons/pdf.png",
        "created_by_user_id": 747887098,
    },

    # Word document anchored at E8 (row=8, col=4)
    {
        "sheet_slot": 0,
        "anchor_row": 8,
        "anchor_col": 4,
        "file_name": "Meeting_Notes.docx",
        "file_url": "/files/Meeting_Notes.docx",
        "file_size": 184_320,
        "mime_type": "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
        "icon_url": "/icons/docx.png",
        "created_by_user_id": 747887098,
    },

    # Plain text file anchored at A20 (row=20, col=1) — edge: deep row
    {
        "sheet_slot": 0,
        "anchor_row": 20,
        "anchor_col": 1,
        "file_name": "readme.txt",
        "file_url": "/files/readme.txt",
        "file_size": 4_096,
        "mime_type": "text/plain",
        "icon_url": "/icons/txt.png",
        "created_by_user_id": 747887098,
    },

    # --- Sheet slot 3 (Income) ----------------------------------------------

    # Excel spreadsheet anchored at B2 (row=2, col=1) — note: col is 1-based
    # (spec says col=1 for what would be column A; the task uses col=1 as "col A")
    {
        "sheet_slot": 3,
        "anchor_row": 2,
        "anchor_col": 1,
        "file_name": "Inventory.xlsx",
        "file_url": "/files/Inventory.xlsx",
        "file_size": 512_000,
        "mime_type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        "icon_url": "/icons/xlsx.png",
        "created_by_user_id": 747887098,
    },

    # PNG diagram anchored at D15 (row=15, col=3) — edge: large row number
    {
        "sheet_slot": 3,
        "anchor_row": 15,
        "anchor_col": 3,
        "file_name": "diagram.png",
        "file_url": "/files/diagram.png",
        "file_size": 92_160,
        "mime_type": "image/png",
        "icon_url": "/icons/png.png",
        "created_by_user_id": 747887098,
    },
]

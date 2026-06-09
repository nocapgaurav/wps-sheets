"""Seed data for the `files` table — covers all 3 app types.

Mirrors the shape captured from docs.wps.com so a freshly-seeded DB renders
Quick Access identically to the reference, plus per-type pages have data.
"""

from __future__ import annotations

import time

_NOW = int(time.time())


# Fields the seeder converts directly into `File` rows.
# (fileid, name, app_type, ext, size, mtime_offset_seconds, roamingid)
SEED_FILES: list[dict] = [
    # Sheets — these two were on the reference home Quick Access
    {
        "fileid": 89318739991838,
        "name": "Workbook(3).xlsx",
        "app_type": "et",
        "ext": "xlsx",
        "size": 8201,
        "mtime": _NOW - 39 * 60,
        "roamingid": "11792392102",
    },
    {
        "fileid": 89318739990373,
        "name": "Workbook(2).xlsx",
        "app_type": "et",
        "ext": "xlsx",
        "size": 8201,
        "mtime": _NOW - 44 * 60,
        "roamingid": "11792392101",
    },
    # Docs (.docx) and Slides (.pptx) seed entries intentionally removed —
    # only Sheets files are surfaced in Quick Access now.
]

"""One-off import: copy the compact "WPS" workbook from rl_ms_excel into our
rl_wps workbook id=6, replacing its existing sheets.

Source (rl_ms_excel SQLite):
    WPS011    = c87bd76f-468d-5deb-8cb3-6de87715d106  (186 cells)
    WPS0111   = 95c07984-a942-5edc-9c5f-93227a3987e4  (330 cells)
    WPS011101 = 5ec36ac9-7bdf-57e9-8952-0125e3418954  (1158 cells)

Target: our workbook id=6 — its current Sheet1/Sheet2 are deleted and the three
WPS sheets are inserted in their place.

The sheets_cell / sheets_sheet audit triggers run `MAX(order_executed)` per row
(O(n^2) over dbchangelog), so we drop+recreate them around the bulk write.
Idempotent enough for a one-off: re-running replaces workbook 6's sheets again.
"""

from __future__ import annotations

import sqlite3

OUR_DB = "/Users/mayankvashisht/Desktop/Scaler_Labs/rl_wps/backend/data/data.db"
SRC_DB = "/Users/mayankvashisht/Desktop/Scaler_Labs/rl_ms_excel/backend/data/data.db"
TARGET_WORKBOOK_ID = 6

# (display name, source sheet_id, our 0-based tab index)
SOURCE_SHEETS = [
    ("WPS011", "c87bd76f-468d-5deb-8cb3-6de87715d106", 0),
    ("WPS0111", "95c07984-a942-5edc-9c5f-93227a3987e4", 1),
    ("WPS011101", "5ec36ac9-7bdf-57e9-8952-0125e3418954", 2),
]

# rl_ms_excel data_type -> our data_type vocabulary {text, number, blank}.
TYPE_MAP = {"string": "text", "number": "number", "boolean": "text"}


def map_cell(row: int, col: int, value, formula, display_value, data_type):
    """Map a source cell tuple to our sheets_cell insert tuple (sheet_id added later)."""
    has_value = value is not None and value != ""
    if formula:
        dt = "number" if data_type == "number" else "text"
    elif has_value:
        dt = TYPE_MAP.get(data_type, "text")
    else:
        dt = "blank"
    computed = display_value if formula else None
    # 0-based (source) -> 1-based (ours).
    return (row + 1, col + 1, value, formula or None, dt, computed)


def main() -> None:
    src = sqlite3.connect(f"file:{SRC_DB}?mode=ro", uri=True)
    db = sqlite3.connect(OUR_DB)
    db.execute("PRAGMA foreign_keys=ON")

    # 1. Capture + drop the audit triggers on the two tables we write.
    trig_rows = db.execute(
        "SELECT name, sql FROM sqlite_master WHERE type='trigger' "
        "AND tbl_name IN ('sheets_cell','sheets_sheet')"
    ).fetchall()
    print(f"Suppressing {len(trig_rows)} audit triggers during import")
    for name, _ in trig_rows:
        db.execute(f"DROP TRIGGER IF EXISTS {name}")

    try:
        # 2. Delete the target workbook's existing sheets (FK cascade clears
        #    their cells / column_widths / row_heights / etc.).
        old = db.execute(
            "SELECT id, name FROM sheets_sheet WHERE workbook_id=?",
            (TARGET_WORKBOOK_ID,),
        ).fetchall()
        print(f"Deleting {len(old)} existing sheets: {[n for _, n in old]}")
        db.execute("DELETE FROM sheets_sheet WHERE workbook_id=?", (TARGET_WORKBOOK_ID,))

        # 3. Create the three WPS sheets + their cells.
        total_cells = 0
        for name, src_sheet_id, idx in SOURCE_SHEETS:
            cur = db.execute(
                "INSERT INTO sheets_sheet (workbook_id, name, \"index\") VALUES (?,?,?)",
                (TARGET_WORKBOOK_ID, name, idx),
            )
            new_sheet_id = cur.lastrowid

            rows = src.execute(
                "SELECT row, col, value, formula, display_value, data_type "
                "FROM cells WHERE sheet_id=? ORDER BY row, col",
                (src_sheet_id,),
            ).fetchall()
            payload = [
                (new_sheet_id, *map_cell(*r)) for r in rows
            ]
            db.executemany(
                "INSERT INTO sheets_cell "
                "(sheet_id, row, col, value, formula, data_type, computed_value) "
                "VALUES (?,?,?,?,?,?,?)",
                payload,
            )
            total_cells += len(payload)
            print(f"  {name}: sheet_id={new_sheet_id}, {len(payload)} cells")

        print(f"Inserted {total_cells} cells across {len(SOURCE_SHEETS)} sheets")
    finally:
        # 4. Recreate the audit triggers exactly as they were.
        for name, sql in trig_rows:
            if sql:
                db.execute(sql)
        print(f"Restored {len(trig_rows)} audit triggers")

    db.commit()
    db.close()
    src.close()
    print("Done.")


if __name__ == "__main__":
    main()

"""Replace all Sheets workbooks with 6 well-populated demo workbooks.

Deletes every row in sheets_workbook (cascades to sheets + cells) and inserts
six realistic single-tab workbooks so the launcher dashboard + editor show
"good data". Direct SQLite with the 9 audit triggers (workbook/sheet/cell ×
ai/au/ad) suppressed during the bulk write — they run MAX(order_executed) per
row (O(n^2) over dbchangelog), the same hazard handled in import_msexcel_wps.py.
"""

from __future__ import annotations

import secrets
import sqlite3

OUR_DB = "/Users/mayankvashisht/Desktop/Scaler_Labs/rl_wps/backend/data/data.db"
OWNER_ID = 747887098  # the logged-in "Work" user shown in the dashboard
_SLUG_ALPHABET = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789"


def slug() -> str:
    return "".join(secrets.choice(_SLUG_ALPHABET) for _ in range(11))


# Each workbook: (name, tab_name, header_row, data_rows, totals_row|None)
# totals_row is an optional list of (text|None, formula|None, computed_value).
WB = []

WB.append((
    "Sales Performance 2025", "Q4 Sales",
    ["Region", "Product", "Units Sold", "Unit Price", "Revenue"],
    [
        ["North", "Laptop Pro 14", 120, 1299, 155880],
        ["North", "Wireless Mouse", 540, 30, 16200],
        ["South", "Laptop Pro 14", 95, 1299, 123405],
        ["South", "4K Monitor 27", 210, 399, 83790],
        ["East", "Mechanical Keyboard", 320, 90, 28800],
        ["East", "Webcam HD", 150, 60, 9000],
        ["West", "Laptop Pro 14", 140, 1299, 181860],
        ["West", "USB-C Hub", 410, 45, 18450],
        ["North", "4K Monitor 27", 180, 399, 71820],
        ["South", "Webcam HD", 260, 60, 15600],
        ["East", "USB-C Hub", 300, 45, 13500],
        ["West", "Mechanical Keyboard", 175, 90, 15750],
    ],
    "sum",  # add a SUM total row over Units Sold (C) and Revenue (E)
))

WB.append((
    "2026 Department Budget", "Budget",
    ["Department", "Category", "Planned ($)", "Actual ($)", "Variance ($)"],
    [
        ["Engineering", "Salaries", 1850000, 1792400, 57600],
        ["Engineering", "Cloud & Tools", 240000, 268900, -28900],
        ["Marketing", "Advertising", 520000, 547300, -27300],
        ["Marketing", "Events", 180000, 162500, 17500],
        ["Sales", "Salaries", 980000, 951200, 28800],
        ["Sales", "Travel", 140000, 158700, -18700],
        ["Operations", "Facilities", 420000, 410000, 10000],
        ["Operations", "Equipment", 95000, 112400, -17400],
        ["HR", "Recruiting", 130000, 121800, 8200],
        ["HR", "Training", 75000, 69300, 5700],
        ["Finance", "Audit & Legal", 160000, 154000, 6000],
        ["Customer Success", "Salaries", 610000, 598500, 11500],
    ],
    None,
))

WB.append((
    "Employee Directory", "Employees",
    ["ID", "Name", "Department", "Role", "Email", "Start Date", "Salary ($)"],
    [
        [1001, "Aisha Khan", "Engineering", "Staff Engineer", "aisha.khan@acme.io", "2021-03-15", 178000],
        [1002, "Marco Rossi", "Engineering", "Backend Engineer", "marco.rossi@acme.io", "2022-07-01", 142000],
        [1003, "Lena Müller", "Marketing", "Content Lead", "lena.muller@acme.io", "2020-11-09", 119000],
        [1004, "David Okafor", "Sales", "Account Executive", "david.okafor@acme.io", "2023-01-23", 98000],
        [1005, "Sophia Chen", "Sales", "Sales Manager", "sophia.chen@acme.io", "2019-05-30", 151000],
        [1006, "Tom Becker", "Operations", "Ops Analyst", "tom.becker@acme.io", "2022-09-12", 87000],
        [1007, "Priya Nair", "HR", "HR Business Partner", "priya.nair@acme.io", "2021-08-02", 104000],
        [1008, "Yuki Tanaka", "Engineering", "Frontend Engineer", "yuki.tanaka@acme.io", "2023-04-18", 138000],
        [1009, "Carlos Mendez", "Finance", "Financial Analyst", "carlos.mendez@acme.io", "2020-02-14", 112000],
        [1010, "Emma Wilson", "Customer Success", "CS Lead", "emma.wilson@acme.io", "2021-12-06", 121000],
        [1011, "Omar Haddad", "Marketing", "SEO Specialist", "omar.haddad@acme.io", "2022-10-25", 92000],
        [1012, "Grace Park", "Engineering", "Engineering Manager", "grace.park@acme.io", "2018-06-11", 196000],
    ],
    None,
))

WB.append((
    "Product Inventory", "Inventory",
    ["SKU", "Product", "Category", "In Stock", "Reorder Level", "Unit Cost ($)", "Status"],
    [
        ["LP14-256", "Laptop Pro 14 (256GB)", "Computers", 84, 30, 980, "In Stock"],
        ["LP14-512", "Laptop Pro 14 (512GB)", "Computers", 22, 30, 1120, "Reorder"],
        ["MON-27K", "4K Monitor 27\"", "Displays", 56, 25, 280, "In Stock"],
        ["KB-MECH", "Mechanical Keyboard", "Accessories", 18, 40, 52, "Reorder"],
        ["MS-WL", "Wireless Mouse", "Accessories", 240, 60, 14, "In Stock"],
        ["CAM-HD", "Webcam HD 1080p", "Accessories", 31, 35, 33, "Low"],
        ["HUB-USBC", "USB-C Hub 7-in-1", "Accessories", 145, 50, 21, "In Stock"],
        ["SSD-1TB", "Portable SSD 1TB", "Storage", 67, 40, 96, "In Stock"],
        ["DOCK-TB4", "Thunderbolt 4 Dock", "Accessories", 12, 20, 175, "Reorder"],
        ["HS-NC", "Noise-Cancel Headset", "Audio", 49, 30, 68, "In Stock"],
        ["CHG-65W", "65W USB-C Charger", "Power", 198, 80, 19, "In Stock"],
        ["STND-LAP", "Aluminum Laptop Stand", "Accessories", 27, 25, 24, "Low"],
    ],
    None,
))

WB.append((
    "Marketing Campaigns", "Campaigns",
    ["Campaign", "Channel", "Spend ($)", "Impressions", "Leads", "Conversions", "ROI %"],
    [
        ["Spring Launch", "Google Ads", 42000, 1850000, 3120, 412, 186],
        ["Spring Launch", "LinkedIn", 28000, 640000, 1480, 233, 154],
        ["Webinar Series", "Email", 9000, 210000, 2050, 318, 271],
        ["Brand Awareness", "Meta", 36000, 2900000, 1760, 121, 88],
        ["Retargeting Q2", "Google Ads", 15000, 520000, 980, 204, 219],
        ["Partner Co-Market", "LinkedIn", 22000, 410000, 870, 142, 131],
        ["Product Hunt", "Organic", 3000, 95000, 640, 96, 305],
        ["Holiday Promo", "Meta", 31000, 2100000, 1990, 287, 173],
        ["Newsletter", "Email", 6000, 180000, 1320, 188, 244],
        ["Search Always-On", "Google Ads", 48000, 1620000, 2740, 366, 161],
        ["Influencer", "Instagram", 19000, 880000, 730, 84, 97],
        ["Trade Show", "Events", 54000, 60000, 410, 73, 64],
    ],
    None,
))

WB.append((
    "Monthly Expenses", "Expenses",
    ["Date", "Category", "Vendor", "Amount ($)", "Payment Method", "Status"],
    [
        ["2026-01-04", "Software", "Figma", 540, "Credit Card", "Paid"],
        ["2026-01-09", "Travel", "Delta Airlines", 1280.5, "Credit Card", "Paid"],
        ["2026-01-15", "Office", "WeWork", 4200, "Bank Transfer", "Paid"],
        ["2026-01-22", "Marketing", "Google Ads", 8750, "Credit Card", "Paid"],
        ["2026-02-03", "Software", "AWS", 6310.8, "Bank Transfer", "Paid"],
        ["2026-02-11", "Meals", "Olive & Co", 312.4, "Credit Card", "Paid"],
        ["2026-02-18", "Equipment", "Apple Store", 2598, "Credit Card", "Pending"],
        ["2026-02-27", "Travel", "Marriott", 940, "Credit Card", "Paid"],
        ["2026-03-05", "Software", "Slack", 1080, "Credit Card", "Paid"],
        ["2026-03-12", "Contractors", "DesignWorks", 5600, "Bank Transfer", "Pending"],
        ["2026-03-19", "Office", "Staples", 187.25, "Credit Card", "Paid"],
        ["2026-03-28", "Marketing", "LinkedIn Ads", 3400, "Credit Card", "Overdue"],
    ],
    None,
))


def is_num(v) -> bool:
    return isinstance(v, (int, float)) and not isinstance(v, bool)


def cells_for(header, rows, totals):
    """Yield (row, col, value, formula, data_type, computed_value) — 1-based."""
    out = []
    for c, h in enumerate(header, start=1):
        out.append((1, c, str(h), None, "text", None))
    r = 2
    for row in rows:
        for c, v in enumerate(row, start=1):
            if is_num(v):
                out.append((r, c, str(v), None, "number", None))
            else:
                out.append((r, c, str(v), None, "text", None))
        r += 1
    if totals == "sum":
        last = r  # totals row
        # Column C (3) = Units Sold sum, Column E (5) = Revenue sum.
        units = sum(row[2] for row in rows)
        rev = round(sum(row[4] for row in rows), 2)
        out.append((last, 1, "Total", None, "text", None))
        out.append((last, 3, None, f"=SUM(C2:C{last - 1})", "number", str(units)))
        out.append((last, 5, None, f"=SUM(E2:E{last - 1})", "number", str(rev)))
    return out


def main() -> None:
    db = sqlite3.connect(OUR_DB)
    db.execute("PRAGMA foreign_keys=ON")

    trigs = db.execute(
        "SELECT name, sql FROM sqlite_master WHERE type='trigger' "
        "AND tbl_name IN ('sheets_workbook','sheets_sheet','sheets_cell')"
    ).fetchall()
    print(f"Suppressing {len(trigs)} audit triggers")
    for name, _ in trigs:
        db.execute(f"DROP TRIGGER IF EXISTS {name}")

    try:
        old = db.execute("SELECT COUNT(*) FROM sheets_workbook").fetchone()[0]
        print(f"Deleting {old} existing workbooks (cascade clears sheets + cells)")
        db.execute("DELETE FROM sheets_workbook")

        existing_slugs = set()
        total_cells = 0
        for name, tab, header, rows, totals in WB:
            s = slug()
            while s in existing_slugs:
                s = slug()
            existing_slugs.add(s)
            wb_id = db.execute(
                "INSERT INTO sheets_workbook (name, owner_user_id, app_type, starred, "
                "is_template, slug) VALUES (?,?,?,0,0,?)",
                (name, OWNER_ID, "et", s),
            ).lastrowid
            sheet_id = db.execute(
                "INSERT INTO sheets_sheet (workbook_id, name, \"index\") VALUES (?,?,0)",
                (wb_id, tab),
            ).lastrowid
            payload = [(sheet_id, *t) for t in cells_for(header, rows, totals)]
            db.executemany(
                "INSERT INTO sheets_cell "
                "(sheet_id, row, col, value, formula, data_type, computed_value) "
                "VALUES (?,?,?,?,?,?,?)",
                payload,
            )
            total_cells += len(payload)
            print(f"  {name!r} (/{s}) tab {tab!r}: {len(payload)} cells")
        print(f"Inserted {len(WB)} workbooks, {total_cells} cells")
    finally:
        for name, sql in trigs:
            if sql:
                db.execute(sql)
        print(f"Restored {len(trigs)} triggers")

    db.commit()
    db.close()
    print("Done.")


if __name__ == "__main__":
    main()

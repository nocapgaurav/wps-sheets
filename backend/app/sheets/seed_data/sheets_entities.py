"""Seed data for WPS Sheets entities: Workbook, Sheet, CellFormat, Cell, MergedRange.

Covers all UI states the editor needs:
  - Populated workbook (Sales Q4 2025) with fruit-sales data + formulas
  - Empty workbook (Untitled-1) — triggers the blank-sheet state
  - Second populated workbook (Budget 2026, starred) with income data
  - 6 cell formats (default, bold-header, currency, percentage, date, highlight)
  - 1 merged range (title row A1:D1 on Sales sheet)
"""

from __future__ import annotations

from datetime import datetime, timedelta

# ---------------------------------------------------------------------------
# Shared owner id — mirrors the value used in seed.py / workbook_service.py
# ---------------------------------------------------------------------------
OWNER_USER_ID = 747887098

# ---------------------------------------------------------------------------
# Boundary timestamps
# ---------------------------------------------------------------------------
_NOW = datetime.utcnow()
_YESTERDAY = _NOW - timedelta(days=1)
_ONE_YEAR_AGO = _NOW - timedelta(days=365)


# ---------------------------------------------------------------------------
# Workbooks  (3 rows)
# ---------------------------------------------------------------------------
SEED_WORKBOOKS: list[dict] = [
    {
        # Workbook slot 0 — clean tabular data (Employee Directory), no pivot /
        # chart / conditional formatting attached. Just headers + rows.
        "name": "Employee Directory",
        "owner_user_id": OWNER_USER_ID,
        "app_type": "et",
        "thumbnail_url": None,
        "starred": False,
        "is_template": False,
        "template_category": None,
        "created_at": _NOW - timedelta(days=5),
        "updated_at": _NOW - timedelta(hours=3),
        "last_opened_at": _NOW - timedelta(hours=3),
    },
]


# ---------------------------------------------------------------------------
# CellFormats  (6 rows — referenced by format_id in SEED_CELLS below)
# Insertion order == id order: 1=default, 2=bold-header, 3=currency,
#                              4=percentage, 5=date, 6=highlight
# ---------------------------------------------------------------------------
SEED_CELL_FORMATS: list[dict] = [
    {
        # id=1  default — plain text, no decoration
        "font_family": "Calibri",
        "font_size": 11,
        "bold": False,
        "italic": False,
        "underline": False,
        "strikethrough": False,
        "text_color": "#1F2329",
        "fill_color": "#FFFFFF",
        "h_align": "left",
        "v_align": "middle",
        "wrap": False,
        "number_format": "general",
        "number_format_pattern": None,
        "border_top": "none",
        "border_right": "none",
        "border_bottom": "none",
        "border_left": "none",
        "border_color": None,
    },
    {
        # id=2  bold-header — Calibri 12 bold, used for header rows
        "font_family": "Calibri",
        "font_size": 12,
        "bold": True,
        "italic": False,
        "underline": False,
        "strikethrough": False,
        "text_color": "#1F2329",
        "fill_color": "#FFFFFF",
        "h_align": "center",
        "v_align": "middle",
        "wrap": False,
        "number_format": "general",
        "number_format_pattern": None,
        "border_top": "thin",
        "border_right": "thin",
        "border_bottom": "thin",
        "border_left": "thin",
        "border_color": "#D0D0D0",
    },
    {
        # id=3  currency-2dp — Revenue column, e.g. $3,000.00
        "font_family": "Calibri",
        "font_size": 11,
        "bold": False,
        "italic": False,
        "underline": False,
        "strikethrough": False,
        "text_color": "#1F2329",
        "fill_color": "#FFFFFF",
        "h_align": "right",
        "v_align": "middle",
        "wrap": False,
        "number_format": "currency",
        "number_format_pattern": '"$"#,##0.00',
        "border_top": "none",
        "border_right": "none",
        "border_bottom": "none",
        "border_left": "none",
        "border_color": None,
    },
    {
        # id=4  percentage-1dp — e.g. 12.5%
        "font_family": "Calibri",
        "font_size": 11,
        "bold": False,
        "italic": False,
        "underline": False,
        "strikethrough": False,
        "text_color": "#1F2329",
        "fill_color": "#FFFFFF",
        "h_align": "right",
        "v_align": "middle",
        "wrap": False,
        "number_format": "percentage",
        "number_format_pattern": "0.0%",
        "border_top": "none",
        "border_right": "none",
        "border_bottom": "none",
        "border_left": "none",
        "border_color": None,
    },
    {
        # id=5  date-ymd — e.g. 2025-12-31
        "font_family": "Calibri",
        "font_size": 11,
        "bold": False,
        "italic": False,
        "underline": False,
        "strikethrough": False,
        "text_color": "#1F2329",
        "fill_color": "#FFFFFF",
        "h_align": "left",
        "v_align": "middle",
        "wrap": False,
        "number_format": "date",
        "number_format_pattern": "YYYY-MM-DD",
        "border_top": "none",
        "border_right": "none",
        "border_bottom": "none",
        "border_left": "none",
        "border_color": None,
    },
    {
        # id=6  highlight — yellow fill (#FFF2CC), used for totals row
        "font_family": "Calibri",
        "font_size": 11,
        "bold": True,
        "italic": False,
        "underline": False,
        "strikethrough": False,
        "text_color": "#1F2329",
        "fill_color": "#FFF2CC",
        "h_align": "left",
        "v_align": "middle",
        "wrap": False,
        "number_format": "general",
        "number_format_pattern": None,
        "border_top": "thin",
        "border_right": "none",
        "border_bottom": "none",
        "border_left": "none",
        "border_color": "#D0D0D0",
    },
]


# ---------------------------------------------------------------------------
# Helper: column letter → 1-based int
# ---------------------------------------------------------------------------
def _col(letter: str) -> int:
    result = 0
    for ch in letter.upper():
        result = result * 26 + (ord(ch) - ord("A") + 1)
    return result


# ---------------------------------------------------------------------------
# Sheet definitions. workbook_slot indexes into SEED_WORKBOOKS; sheet_slot
# (the position in THIS list) is referenced by SEED_CELLS and the other seed
# files. Only the two surviving workbooks have sheets now.
# ---------------------------------------------------------------------------
SEED_SHEETS: list[dict] = [
    # sheet_slot 0 — Workbook 0 (Employee Directory) → the clean data sheet
    {
        "workbook_slot": 0,
        "name": "Employees",
        "index": 0,
        "tab_color": None,
        "hidden": False,
        "protected": False,
        "view_zoom": 100,
        "view_grid_lines": True,
        "view_headings": True,
        "freeze_rows": 0,   # no frozen rows
        "freeze_cols": 0,
    },
]


# ---------------------------------------------------------------------------
# Cells
# Each dict carries "sheet_slot" (index into the 5-sheet list above).
# format_slot maps to 1-based CellFormat id (None = no format).
# "C" = currency (format_slot=3), "B" = bold-header (format_slot=2),
# "H" = highlight/total (format_slot=6).
# ---------------------------------------------------------------------------

def _c(sheet_slot: int, row: int, col_letter: str,
        value: str | None = None,
        formula: str | None = None,
        data_type: str = "text",
        computed_value: str | None = None,
        format_slot: int | None = None) -> dict:
    return {
        "sheet_slot": sheet_slot,
        "row": row,
        "col": _col(col_letter),
        "value": value,
        "formula": formula,
        "data_type": data_type,
        "computed_value": computed_value,
        "format_slot": format_slot,
    }


# Sheet slot 0 = Employees sheet (Workbook 0 / Employee Directory).
# Rich, realistic tabular data: 8 columns × 24 rows. No pivot / chart / CF.
# Columns: ID, Name, Department, Role, Location, Hire Date, Salary, Bonus
# (emp_id, name, department, role, location, hire_date, salary, bonus_fraction)
_EMP_ROWS: list[tuple[str, str, str, str, str, str, str, str]] = [
    ("E1001", "Alice Johnson",   "Engineering", "Senior Engineer",  "New York",      "2019-03-12", "145000", "0.12"),
    ("E1002", "Bob Smith",       "Sales",       "Account Executive","Chicago",       "2020-07-01", "98000",  "0.18"),
    ("E1003", "Carol White",     "Marketing",   "Brand Manager",    "Austin",        "2018-11-05", "112000", "0.10"),
    ("E1004", "David Lee",       "Engineering", "Software Engineer", "Seattle",       "2021-01-18", "121000", "0.10"),
    ("E1005", "Emma Davis",      "HR",          "Recruiter",        "Boston",        "2022-05-09", "87000",  "0.08"),
    ("E1006", "Frank Moore",     "Finance",     "Financial Analyst","New York",      "2020-09-23", "95000",  "0.09"),
    ("E1007", "Grace Kim",       "Sales",       "Sales Lead",       "Chicago",       "2017-02-14", "134000", "0.20"),
    ("E1008", "Henry Clark",     "Engineering", "Staff Engineer",   "Seattle",       "2016-08-30", "168000", "0.15"),
    ("E1009", "Ivy Chen",        "Marketing",   "Content Lead",     "Austin",        "2021-06-11", "102000", "0.10"),
    ("E1010", "Jack Wilson",     "Finance",     "Controller",       "Boston",        "2015-04-27", "156000", "0.14"),
    ("E1011", "Karen Patel",     "Engineering", "Engineering Mgr",  "New York",      "2014-10-02", "182000", "0.16"),
    ("E1012", "Liam Brown",      "Support",     "Support Engineer", "Denver",        "2022-12-01", "78000",  "0.07"),
    ("E1013", "Mia Garcia",      "Sales",       "Account Executive","Miami",         "2019-09-16", "101000", "0.18"),
    ("E1014", "Noah Martinez",   "Marketing",   "SEO Specialist",   "Austin",        "2023-02-20", "84000",  "0.08"),
    ("E1015", "Olivia Taylor",   "Engineering", "Software Engineer","Seattle",       "2020-03-03", "118000", "0.10"),
    ("E1016", "Paul Anderson",   "Finance",     "Accountant",       "Boston",        "2018-07-19", "92000",  "0.09"),
    ("E1017", "Quinn Roberts",   "HR",          "HR Manager",       "New York",      "2017-11-28", "126000", "0.11"),
    ("E1018", "Rachel Nguyen",   "Engineering", "Senior Engineer",  "Denver",        "2019-05-22", "149000", "0.12"),
    ("E1019", "Sam Walker",      "Sales",       "Sales Director",   "Chicago",       "2013-06-10", "205000", "0.25"),
    ("E1020", "Tina Lopez",      "Support",     "Support Lead",     "Miami",         "2018-01-15", "99000",  "0.10"),
    ("E1021", "Umar Hassan",     "Engineering", "Software Engineer","Seattle",       "2022-08-08", "116000", "0.10"),
    ("E1022", "Vera Petrova",    "Marketing",   "Marketing Mgr",    "Austin",        "2016-12-12", "138000", "0.14"),
    ("E1023", "Will Turner",     "Finance",     "Finance Manager",  "Boston",        "2015-10-05", "161000", "0.15"),
    ("E1024", "Xena Diaz",       "HR",          "Recruiter",        "Denver",        "2023-04-30", "85000",  "0.08"),
    ("E1025", "Yusuf Ali",       "Engineering", "Software Engineer","New York",      "2021-09-14", "119000", "0.10"),
    ("E1026", "Zoe Bennett",     "Sales",       "Account Executive","Miami",         "2020-02-26", "97000",  "0.18"),
    ("E1027", "Aaron Cole",      "Finance",     "Analyst",          "Chicago",       "2019-12-03", "96000",  "0.09"),
    ("E1028", "Bella Fox",       "Marketing",   "Designer",         "Austin",        "2022-07-18", "89000",  "0.08"),
    ("E1029", "Caleb Green",     "Engineering", "Senior Engineer",  "Seattle",       "2017-05-07", "151000", "0.12"),
    ("E1030", "Diana Hayes",     "Support",     "Support Engineer", "Denver",        "2023-01-09", "76000",  "0.07"),
    ("E1031", "Ethan Ito",       "Engineering", "Staff Engineer",   "New York",      "2015-11-22", "172000", "0.15"),
    ("E1032", "Fiona Jones",     "HR",          "HR Generalist",    "Boston",        "2021-03-30", "88000",  "0.08"),
    ("E1033", "George King",     "Sales",       "Sales Lead",       "Chicago",       "2018-08-12", "129000", "0.20"),
    ("E1034", "Hana Liu",        "Marketing",   "Content Lead",     "Miami",         "2020-10-19", "104000", "0.10"),
    ("E1035", "Ian Murphy",      "Finance",     "Controller",       "New York",      "2016-06-25", "158000", "0.14"),
    ("E1036", "Julia Novak",     "Engineering", "Engineering Mgr",  "Seattle",       "2014-04-11", "186000", "0.16"),
    ("E1037", "Kevin Ortiz",     "Support",     "Support Lead",     "Austin",        "2019-02-08", "98000",  "0.10"),
    ("E1038", "Lena Park",       "Engineering", "Software Engineer","Denver",        "2022-11-15", "117000", "0.10"),
    ("E1039", "Marco Rossi",     "Sales",       "Sales Director",   "Miami",         "2013-09-02", "208000", "0.25"),
    ("E1040", "Nadia Singh",     "Marketing",   "Marketing Mgr",    "Boston",        "2017-07-21", "141000", "0.14"),
    ("E1041", "Oscar Reyes",     "Finance",     "Accountant",       "Chicago",       "2021-05-17", "93000",  "0.09"),
    ("E1042", "Priya Shah",      "Engineering", "Senior Engineer",  "New York",      "2018-12-09", "148000", "0.12"),
    ("E1043", "Quentin Vance",   "HR",          "HR Manager",       "Seattle",       "2016-03-28", "127000", "0.11"),
    ("E1044", "Rita Costa",      "Sales",       "Account Executive","Austin",        "2022-01-24", "100000", "0.18"),
    ("E1045", "Steve Adams",     "Support",     "Support Engineer", "Boston",        "2023-06-05", "77000",  "0.07"),
    ("E1046", "Tara Bose",       "Engineering", "Software Engineer","Miami",         "2020-08-13", "120000", "0.10"),
    ("E1047", "Victor Hugo",     "Finance",     "Finance Manager",  "Denver",        "2015-02-19", "163000", "0.15"),
    ("E1048", "Wendy Zhao",      "Marketing",   "SEO Specialist",   "Chicago",       "2023-03-11", "86000",  "0.08"),
]

_EMP_HEADERS = ["Employee ID", "Name", "Department", "Role", "Location", "Hire Date", "Salary", "Bonus"]

_EMPLOYEE_CELLS: list[dict] = [
    # Row 1 — headers (bold-header format). sheet_slot 0 = Employees sheet.
    _c(0, 1, _col_letter, value=_h, data_type="text", format_slot=2)
    for _col_letter, _h in zip("ABCDEFGH", _EMP_HEADERS)
]
for _i, (_eid, _name, _dept, _role, _loc, _hire, _sal, _bonus) in enumerate(_EMP_ROWS):
    _r = _i + 2  # data starts at row 2
    _EMPLOYEE_CELLS.extend([
        _c(0, _r, "A", value=_eid,   data_type="text"),
        _c(0, _r, "B", value=_name,  data_type="text"),
        _c(0, _r, "C", value=_dept,  data_type="text"),
        _c(0, _r, "D", value=_role,  data_type="text"),
        _c(0, _r, "E", value=_loc,   data_type="text"),
        _c(0, _r, "F", value=_hire,  data_type="date",   computed_value=_hire, format_slot=5),
        _c(0, _r, "G", value=_sal,   data_type="number", computed_value=_sal,   format_slot=3),
        _c(0, _r, "H", value=_bonus, data_type="number", computed_value=_bonus, format_slot=4),
    ])

SEED_CELLS: list[dict] = _EMPLOYEE_CELLS


# ---------------------------------------------------------------------------
# Additional workbooks (slots 1-10) — 10 more "Employee Directory"-style
# clean tabular files so the dashboard Quick-access "Recent" list shows a
# realistic spread of documents. Each gets ONE sheet + a bold header row +
# data rows, and a DISTINCT updated_at offset from _NOW so the launcher's
# "Last Modified" column renders varied relative times (Today / Yesterday /
# Earlier) instead of one repeated timestamp.
#
# col_formats maps each column to a 1-based CellFormat id (see SEED_CELL_FORMATS):
#   None = plain text, 3 = currency, 4 = percentage, 5 = date.
# ---------------------------------------------------------------------------
_LETTERS = "ABCDEFGHIJ"

# Each dataset: name, sheet name, updated/created offsets from _NOW, starred,
# header labels, per-column format ids, and the data rows.
_EXTRA_DATASETS: list[dict] = [
    {
        "name": "Sales Pipeline Q1",
        "sheet": "Pipeline",
        "updated_off": timedelta(hours=1),
        "created_off": timedelta(days=12),
        "starred": True,
        "headers": ["Deal", "Account", "Stage", "Owner", "Value", "Close Date"],
        "col_formats": [None, None, None, None, 3, 5],
        "rows": [
            ("D-2101", "Acme Corp", "Negotiation", "Grace Kim", "84000", "2026-02-15"),
            ("D-2102", "Globex", "Proposal", "Sam Walker", "120000", "2026-02-28"),
            ("D-2103", "Initech", "Qualified", "Bob Smith", "45000", "2026-03-10"),
            ("D-2104", "Umbrella", "Closed Won", "Grace Kim", "210000", "2026-01-30"),
            ("D-2105", "Soylent", "Discovery", "Mia Garcia", "32000", "2026-03-22"),
            ("D-2106", "Stark Ind", "Negotiation", "Sam Walker", "175000", "2026-02-19"),
            ("D-2107", "Wayne Ent", "Proposal", "Bob Smith", "98000", "2026-03-05"),
            ("D-2108", "Hooli", "Qualified", "Mia Garcia", "67000", "2026-03-18"),
            ("D-2109", "Pied Piper", "Closed Lost", "Grace Kim", "54000", "2026-01-25"),
            ("D-2110", "Vandelay", "Discovery", "Sam Walker", "29000", "2026-03-30"),
        ],
    },
    {
        "name": "Product Inventory",
        "sheet": "Inventory",
        "updated_off": timedelta(hours=4),
        "created_off": timedelta(days=20),
        "starred": False,
        "headers": ["SKU", "Product", "Category", "In Stock", "Unit Price"],
        "col_formats": [None, None, None, None, 3],
        "rows": [
            ("SKU-001", "Wireless Mouse", "Accessories", "340", "24.99"),
            ("SKU-002", "Mechanical Keyboard", "Accessories", "120", "89.00"),
            ("SKU-003", "27\" Monitor", "Displays", "58", "279.00"),
            ("SKU-004", "USB-C Hub", "Accessories", "210", "39.99"),
            ("SKU-005", "Laptop Stand", "Office", "95", "45.50"),
            ("SKU-006", "Webcam 1080p", "Peripherals", "73", "59.00"),
            ("SKU-007", "Desk Lamp", "Office", "188", "32.00"),
            ("SKU-008", "Noise-Cancel Headset", "Audio", "64", "149.99"),
            ("SKU-009", "External SSD 1TB", "Storage", "142", "109.00"),
            ("SKU-010", "Docking Station", "Peripherals", "37", "189.00"),
        ],
    },
    {
        "name": "Marketing Budget 2026",
        "sheet": "Budget",
        "updated_off": timedelta(hours=7),
        "created_off": timedelta(days=30),
        "starred": False,
        "headers": ["Channel", "Owner", "Q1", "Q2", "% of Total"],
        "col_formats": [None, None, 3, 3, 4],
        "rows": [
            ("Paid Search", "Vera Petrova", "45000", "52000", "0.22"),
            ("Social Ads", "Ivy Chen", "38000", "41000", "0.18"),
            ("Content", "Carol White", "22000", "25000", "0.11"),
            ("Email", "Noah Martinez", "12000", "14000", "0.06"),
            ("Events", "Vera Petrova", "60000", "30000", "0.20"),
            ("SEO", "Wendy Zhao", "18000", "20000", "0.09"),
            ("Partnerships", "Hana Liu", "28000", "32000", "0.14"),
        ],
    },
    {
        "name": "Project Tracker",
        "sheet": "Tasks",
        "updated_off": timedelta(hours=26),
        "created_off": timedelta(days=18),
        "starred": False,
        "headers": ["Task", "Assignee", "Status", "Priority", "Due Date"],
        "col_formats": [None, None, None, None, 5],
        "rows": [
            ("Design review", "Bella Fox", "In Progress", "High", "2026-06-10"),
            ("API integration", "David Lee", "Blocked", "High", "2026-06-08"),
            ("Write docs", "Olivia Taylor", "Todo", "Medium", "2026-06-15"),
            ("QA pass", "Liam Brown", "In Progress", "High", "2026-06-12"),
            ("Deploy staging", "Umar Hassan", "Done", "Medium", "2026-06-05"),
            ("User testing", "Quinn Roberts", "Todo", "Low", "2026-06-20"),
            ("Perf tuning", "Caleb Green", "In Progress", "Medium", "2026-06-18"),
            ("Release notes", "Bella Fox", "Todo", "Low", "2026-06-22"),
        ],
    },
    {
        "name": "Customer Accounts",
        "sheet": "Accounts",
        "updated_off": timedelta(hours=31),
        "created_off": timedelta(days=45),
        "starred": False,
        "headers": ["Account ID", "Company", "Plan", "MRR", "Renewal Date"],
        "col_formats": [None, None, None, 3, 5],
        "rows": [
            ("ACC-501", "Northwind", "Enterprise", "4800", "2026-09-01"),
            ("ACC-502", "Contoso", "Business", "1200", "2026-07-15"),
            ("ACC-503", "Fabrikam", "Business", "1500", "2026-08-20"),
            ("ACC-504", "Tailspin", "Starter", "299", "2026-06-30"),
            ("ACC-505", "Adventure Works", "Enterprise", "6200", "2026-10-10"),
            ("ACC-506", "Proseware", "Business", "980", "2026-07-28"),
            ("ACC-507", "Lucerne", "Starter", "199", "2026-06-18"),
            ("ACC-508", "Wide World", "Enterprise", "5400", "2026-11-05"),
        ],
    },
    {
        "name": "Monthly Expenses",
        "sheet": "Expenses",
        "updated_off": timedelta(days=3),
        "created_off": timedelta(days=33),
        "starred": False,
        "headers": ["Date", "Category", "Vendor", "Amount"],
        "col_formats": [5, None, None, 3],
        "rows": [
            ("2026-05-02", "Travel", "Delta Airlines", "642.00"),
            ("2026-05-05", "Software", "Figma", "144.00"),
            ("2026-05-09", "Meals", "Blue Bottle", "38.50"),
            ("2026-05-14", "Hardware", "Apple", "1299.00"),
            ("2026-05-18", "Office", "Staples", "212.75"),
            ("2026-05-23", "Software", "Notion", "96.00"),
            ("2026-05-27", "Travel", "Uber", "54.20"),
            ("2026-05-30", "Meals", "Chipotle", "27.40"),
        ],
    },
    {
        "name": "Team Roster",
        "sheet": "Roster",
        "updated_off": timedelta(days=5),
        "created_off": timedelta(days=60),
        "starred": False,
        "headers": ["Name", "Team", "Role", "Start Date"],
        "col_formats": [None, None, None, 5],
        "rows": [
            ("Alice Johnson", "Platform", "Tech Lead", "2019-03-12"),
            ("David Lee", "Platform", "Engineer", "2021-01-18"),
            ("Ivy Chen", "Growth", "Designer", "2021-06-11"),
            ("Frank Moore", "Finance", "Analyst", "2020-09-23"),
            ("Grace Kim", "Sales", "Lead", "2017-02-14"),
            ("Liam Brown", "Support", "Engineer", "2022-12-01"),
            ("Olivia Taylor", "Platform", "Engineer", "2020-03-03"),
            ("Quinn Roberts", "People", "Manager", "2017-11-28"),
        ],
    },
    {
        "name": "Vendor Contacts",
        "sheet": "Vendors",
        "updated_off": timedelta(days=9),
        "created_off": timedelta(days=70),
        "starred": False,
        "headers": ["Vendor", "Contact", "Email", "Phone", "Category"],
        "col_formats": [None, None, None, None, None],
        "rows": [
            ("Figma", "Dana Reed", "dana@figma.com", "415-555-0182", "Software"),
            ("Apple", "Sales Desk", "biz@apple.com", "800-555-0100", "Hardware"),
            ("Staples", "Order Line", "orders@staples.com", "888-555-0144", "Office"),
            ("Delta", "Corp Travel", "corp@delta.com", "800-555-0177", "Travel"),
            ("Notion", "Support", "team@notion.so", "650-555-0123", "Software"),
            ("Uber", "Biz Team", "biz@uber.com", "415-555-0199", "Travel"),
            ("Blue Bottle", "Catering", "cater@bluebottle.com", "510-555-0166", "Meals"),
        ],
    },
    {
        "name": "Q1 Revenue Forecast",
        "sheet": "Forecast",
        "updated_off": timedelta(days=16),
        "created_off": timedelta(days=80),
        "starred": True,
        "headers": ["Region", "Product", "Forecast", "Actual", "Variance %"],
        "col_formats": [None, None, 3, 3, 4],
        "rows": [
            ("Americas", "Core", "520000", "548000", "0.054"),
            ("Americas", "Add-ons", "180000", "172000", "-0.044"),
            ("EMEA", "Core", "410000", "398000", "-0.029"),
            ("EMEA", "Add-ons", "120000", "131000", "0.092"),
            ("APAC", "Core", "295000", "310000", "0.051"),
            ("APAC", "Add-ons", "88000", "84000", "-0.045"),
            ("LATAM", "Core", "140000", "152000", "0.086"),
        ],
    },
    {
        "name": "Support Tickets",
        "sheet": "Tickets",
        "updated_off": timedelta(days=24),
        "created_off": timedelta(days=95),
        "starred": False,
        "headers": ["Ticket", "Customer", "Priority", "Status", "Opened"],
        "col_formats": [None, None, None, None, 5],
        "rows": [
            ("T-9001", "Northwind", "P1", "Open", "2026-05-10"),
            ("T-9002", "Contoso", "P2", "Pending", "2026-05-11"),
            ("T-9003", "Fabrikam", "P3", "Resolved", "2026-05-09"),
            ("T-9004", "Tailspin", "P1", "Open", "2026-05-12"),
            ("T-9005", "Proseware", "P2", "Resolved", "2026-05-08"),
            ("T-9006", "Lucerne", "P3", "Pending", "2026-05-13"),
            ("T-9007", "Wide World", "P1", "Resolved", "2026-05-07"),
            ("T-9008", "Adventure Works", "P2", "Open", "2026-05-14"),
        ],
    },
]


def _append_extra_dataset(ds: dict) -> None:
    """Append one dataset as a Workbook + Sheet + Cells, extending the seed
    lists in place. Workbook/sheet slots are taken from the current list
    lengths so existing slot-0 references stay stable."""
    wb_slot = len(SEED_WORKBOOKS)
    updated = _NOW - ds["updated_off"]
    SEED_WORKBOOKS.append(
        {
            "name": ds["name"],
            "owner_user_id": OWNER_USER_ID,
            "app_type": "et",
            "thumbnail_url": None,
            "starred": ds["starred"],
            "is_template": False,
            "template_category": None,
            "created_at": _NOW - ds["created_off"],
            "updated_at": updated,
            "last_opened_at": updated,
        }
    )
    sheet_slot = len(SEED_SHEETS)
    SEED_SHEETS.append(
        {
            "workbook_slot": wb_slot,
            "name": ds["sheet"],
            "index": 0,
            "tab_color": None,
            "hidden": False,
            "protected": False,
            "view_zoom": 100,
            "view_grid_lines": True,
            "view_headings": True,
            "freeze_rows": 1,  # freeze the header row
            "freeze_cols": 0,
        }
    )
    # Header row (bold-header format = slot 2).
    for ci, label in enumerate(ds["headers"]):
        SEED_CELLS.append(
            _c(sheet_slot, 1, _LETTERS[ci], value=label, data_type="text", format_slot=2)
        )
    # Data rows start at row 2.
    for ri, row in enumerate(ds["rows"]):
        for ci, val in enumerate(row):
            fmt = ds["col_formats"][ci]
            dtype = "number" if fmt in (3, 4) else ("date" if fmt == 5 else "text")
            SEED_CELLS.append(
                _c(
                    sheet_slot,
                    ri + 2,
                    _LETTERS[ci],
                    value=val,
                    data_type=dtype,
                    computed_value=val if dtype != "text" else None,
                    format_slot=fmt,
                )
            )


for _ds in _EXTRA_DATASETS:
    _append_extra_dataset(_ds)


# ---------------------------------------------------------------------------
# MergedRanges — none seeded (the only merge lived on the removed Sales sheet).
# ---------------------------------------------------------------------------
SEED_MERGED_RANGES: list[dict] = []


# ---------------------------------------------------------------------------
# PivotTables — none seeded. Users build pivots via the ribbon.
# ---------------------------------------------------------------------------
SEED_PIVOT_TABLES: list[dict] = []

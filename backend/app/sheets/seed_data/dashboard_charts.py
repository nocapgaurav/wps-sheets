"""Seed data for DashboardChart — positioned chart slots inside Dashboard canvases.

UI states covered
-----------------
- Populated slot with a chart reference (chart_id is not None):
    Dashboard 1 (Sales Overview) slot 0 — exercises the "chart assigned" state.
- Empty placeholder slot (chart_id is None):
    Dashboard 1 slots 1 & 2, Dashboard 2 slot 0, Dashboard 4 slot 0 — exercises
    the "add chart" placeholder state for both single-slot and multi-slot dashboards.
- Multi-slot dashboard (3 slots):
    Dashboard 1 (Sales Overview) has 3 DashboardChart rows — slot_index 0, 1, 2.
- Single-slot dashboard:
    Dashboard 2 (Quarterly KPIs) has 1 row; Dashboard 4 (Burn Down) has 1 row.
- Fully empty dashboard (zero DashboardChart rows):
    Dashboard 3 (Inventory Heatmap) gets NO rows — it is the "dashboard exists
    but no slots have ever been created" state.

dashboard_id mapping (stable after pnpm reset, SQLite autoincrement from 1):
  1 = Sales Overview    (workbook 1, 3 slots)
  2 = Quarterly KPIs   (workbook 1, 1 slot)
  3 = Inventory Heatmap (workbook 2, 0 slots — intentionally omitted)
  4 = Burn Down        (workbook 2, 1 slot)

chart_id notes
--------------
No `charts` table exists in the current seed baseline.  chart_id is nullable by
design (spec.yaml: "empty slots render an 'add chart' placeholder").  Slot 0 of
dashboard 1 sets chart_id=None as a stand-in until Chart seeds are available; it
will be updated when a Chart seeder is wired in.  All other slots also use None.
"""

from __future__ import annotations

# ---------------------------------------------------------------------------
# SEED_DASHBOARD_CHARTS — list[dict]
# Each dict maps directly to DashboardChart column names.
# dashboard_slot : int — 0-based index into the live dashboard_rows list built
#                        inside seed_dashboard_charts() in seed.py.
#                        (0 → dashboard id 1, 1 → id 2, 2 → id 3, 3 → id 4)
# ---------------------------------------------------------------------------
SEED_DASHBOARD_CHARTS: list[dict] = []  # cleared: dashboards removed (see dashboards.py)
_UNUSED_DASHBOARD_CHARTS: list[dict] = [
    # -----------------------------------------------------------------------
    # Dashboard 1 — Sales Overview (3 slots)
    # Slot 0: top-left tile, populated (chart_id=None until Chart seeds exist).
    # Covers: first slot in a multi-slot dashboard.
    # -----------------------------------------------------------------------
    {
        "dashboard_slot": 0,   # dashboard id 1 — Sales Overview
        "chart_id": None,      # placeholder until Chart seeds are wired in
        "slot_index": 0,
        "x_px": 0,
        "y_px": 0,
        "width_px": 400,
        "height_px": 300,
    },
    # -----------------------------------------------------------------------
    # Dashboard 1 — Sales Overview slot 1: top-right tile, EMPTY SLOT.
    # Covers: empty slot within a populated multi-slot dashboard.
    # -----------------------------------------------------------------------
    {
        "dashboard_slot": 0,   # dashboard id 1 — Sales Overview
        "chart_id": None,      # intentionally empty placeholder
        "slot_index": 1,
        "x_px": 400,
        "y_px": 0,
        "width_px": 400,
        "height_px": 300,
    },
    # -----------------------------------------------------------------------
    # Dashboard 1 — Sales Overview slot 2: full-width bottom row, EMPTY SLOT.
    # Covers: wide slot spanning both columns, no chart assigned.
    # -----------------------------------------------------------------------
    {
        "dashboard_slot": 0,   # dashboard id 1 — Sales Overview
        "chart_id": None,      # intentionally empty placeholder
        "slot_index": 2,
        "x_px": 0,
        "y_px": 300,
        "width_px": 800,
        "height_px": 300,
    },
    # -----------------------------------------------------------------------
    # Dashboard 2 — Quarterly KPIs (1 slot, full canvas).
    # Covers: single-slot dashboard, full-width layout.
    # -----------------------------------------------------------------------
    {
        "dashboard_slot": 1,   # dashboard id 2 — Quarterly KPIs
        "chart_id": None,      # empty placeholder
        "slot_index": 0,
        "x_px": 0,
        "y_px": 0,
        "width_px": 1200,
        "height_px": 600,
    },
    # -----------------------------------------------------------------------
    # Dashboard 4 — Burn Down (1 slot, partial-width).
    # Covers: single partial-width slot at non-standard canvas dimensions.
    # Dashboard 3 (Inventory Heatmap) intentionally receives ZERO rows — that
    # is the "empty dashboard" state (no slots created yet).
    # -----------------------------------------------------------------------
    {
        "dashboard_slot": 3,   # dashboard id 4 — Burn Down
        "chart_id": None,      # empty placeholder
        "slot_index": 0,
        "x_px": 0,
        "y_px": 0,
        "width_px": 600,
        "height_px": 400,
    },
]

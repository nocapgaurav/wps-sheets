"""Seed data for Dashboard — named layout canvases tied to workbooks.

Covers all UI states the DashboardLauncher and dashboard-aware screens need:

  - Multi-slot layout (workbook 1 "Sales Overview"): 3-slot grid covering the
    standard populated/multi-chart state (InsertPanel list is non-empty).
  - Single full-width layout (workbook 1 "Quarterly KPIs"): one full-width
    chart slot — exercises a workbook that owns >1 dashboard (list with 2 rows).
  - Empty-slot layout (workbook 2 "Inventory Heatmap"): dashboard exists but
    slots: [] — the "dashboard created, no charts placed yet" state that renders
    the add-chart placeholder in every slot.
  - Single-slot layout (workbook 2 "Burn Down"): one partial-width slot at a
    non-standard resolution (1024 × 768) — exercises width_px/height_px variance
    and the 'auto' theme.
  - No dashboards (workbook 3): deliberately no row here; the
    GET /api/sheets/workbooks/3/dashboards endpoint returns items=[] so the
    DashboardLauncher shows the empty ExistingDashboardList state.

workbook_id mapping (stable — SQLite autoincrement gives 1, 2, 3 after reset):
  1 = Sales Q4 2025    ← 2 dashboards (list + multi-slot tests)
  2 = Untitled-1       ← 2 dashboards (empty-slot + single-slot)
  3 = Budget 2026      ← 0 dashboards (empty-list state)

Themes covered: 'light' (rows 1, 4), 'dark' (row 2), 'auto' (row 3).
"""

from __future__ import annotations

# ---------------------------------------------------------------------------
# SEED_DASHBOARDS — list[dict]
# Each dict maps directly to Dashboard column names.
# workbook_slot : int — 0-based index into the live workbook_rows list built
#                       by seed.py (0 → workbook id 1, 1 → id 2, etc.)
# ---------------------------------------------------------------------------
SEED_DASHBOARDS: list[dict] = []  # cleared: referenced the removed Sales/Budget sheets
_UNUSED_DASHBOARDS: list[dict] = [
    # -----------------------------------------------------------------------
    # Row 1 — Sales Overview on workbook slot 0 (workbook_id=1)
    # 3-slot grid: two top tiles + one wide bottom tile.
    # Covers: multi-chart populated state, 'light' theme, 1280×720 canvas.
    # -----------------------------------------------------------------------
    {
        "workbook_slot": 0,
        "name": "Sales Overview",
        "layout": (
            '{"slots": ['
            '{"x":0,"y":0,"w":4,"h":3},'
            '{"x":4,"y":0,"w":4,"h":3},'
            '{"x":0,"y":3,"w":8,"h":3}'
            ']}'
        ),
        "theme": "light",
        "width_px": 1280,
        "height_px": 720,
        "created_by_user_id": 1,
    },

    # -----------------------------------------------------------------------
    # Row 2 — Quarterly KPIs on workbook slot 0 (workbook_id=1)
    # Single full-width chart slot; workbook 1 now owns 2 dashboards — exercises
    # the ExistingDashboardList rendering more than 1 item.
    # Covers: single-chart state, 'dark' theme, 1920×1080 canvas.
    # -----------------------------------------------------------------------
    {
        "workbook_slot": 0,
        "name": "Quarterly KPIs",
        "layout": '{"slots": [{"x":0,"y":0,"w":12,"h":6}]}',
        "theme": "dark",
        "width_px": 1920,
        "height_px": 1080,
        "created_by_user_id": 1,
    },

    # -----------------------------------------------------------------------
    # Row 3 — Inventory Heatmap on workbook slot 1 (workbook_id=2)
    # slots: [] — dashboard exists but no charts have been placed.
    # Covers: populated-dashboard-but-empty-slots state, 'auto' theme.
    # -----------------------------------------------------------------------
    {
        "workbook_slot": 1,
        "name": "Inventory Heatmap",
        "layout": '{"slots": []}',
        "theme": "auto",
        "width_px": 1280,
        "height_px": 720,
        "created_by_user_id": 1,
    },

    # -----------------------------------------------------------------------
    # Row 4 — Burn Down on workbook slot 1 (workbook_id=2)
    # One partial-width slot at a non-standard 1024×768 resolution.
    # Covers: width_px/height_px variance, 'light' theme, partial-slot layout.
    # workbook 2 now owns 2 dashboards — same multi-item list test as workbook 1.
    # -----------------------------------------------------------------------
    {
        "workbook_slot": 1,
        "name": "Burn Down",
        "layout": '{"slots": [{"x":0,"y":0,"w":6,"h":4}]}',
        "theme": "light",
        "width_px": 1024,
        "height_px": 768,
        "created_by_user_id": 1,
    },

    # workbook slot 2 (workbook_id=3, Budget 2026) intentionally omitted
    # → no rows = "no dashboards" empty-list state for DashboardLauncher QA.
]

# docs/reference — WPS 365 Sheets reference capture

Manual Playwright crawl following the `rl-discovery` contract (every state gets `screenshot.png` + `ax-tree.yaml` + `dom.html` + `ocr.txt` + `meta.json`).

## Layout

```
docs/reference/
├── README.md                ← this file
├── state-graph.json         ← navigation map (nodes + edges + deferred frontier)
├── capture-checklist.yaml   ← coverage tracking, what's captured vs deferred
├── flows.md                 ← narrated user journeys
├── .auth.json               ← Playwright storageState (gitignored)
├── .auth-cookies-user-provided.json ← user-shared cookies (gitignored)
│
├── screens/
│   ├── WPSHome/
│   ├── WPSHome_Starred/
│   ├── WPSHome_Shared/
│   ├── WPSHome_Received/
│   ├── WPSHome_CreateMenu/
│   └── SpreadsheetWithData/
│
├── components/
│   ├── Ribbon/
│   │   ├── Home/
│   │   ├── Insert/
│   │   ├── Data/
│   │   ├── Formulas/
│   │   ├── Collaboration/
│   │   ├── View/
│   │   ├── Efficiency/
│   │   └── Home/dropdowns/{Format,Merge,Wrap,NumberFormat}/
│   ├── ChartTypePicker/
│   │   └── flyouts/{Column,Line,Pie,Bar,Area,Scatter,Stock,Radar,Combo,Sparkline}/
│   ├── ContextMenus/{Cell,Range,ColumnHeader,RowHeader,SheetTab}/
│   └── AppChrome/{HamburgerMenu,EditModeMenu,ShareDialog}/
│
└── _raw/v1/                 ← previous capture pass (PNG-only, archived)
```

## Stats

- **State directories:** 36
- **Total artifacts:** ~144 (screenshot + ax-tree + dom + ocr + meta per state)
- **Total size:** 53 MB
- **Reference URL:** https://docs.wps.com/  → opens workbook at https://ap.wps.com/l/cbCaebBtGWJ06KhH
- **Viewport:** 1920×1080
- **Animations:** killed via injected CSS (`transition: none; animation: none`)
- **Driver:** Playwright MCP (manual click-and-capture)

## What's captured

| Branch | Coverage |
|---|---|
| WPSHome (incl. Starred/Shared/Received/CreateMenu) | ✅ 5/5 states |
| SpreadsheetWithData shell | ✅ |
| Ribbon tabs (all 7) | ✅ |
| Ribbon dropdowns | 🟡 4/40+ (Home: Format, Merge, Wrap, NumberFormat) |
| ChartTypePicker flyouts (10 families) | ✅ 10/10 |
| Chart subtype renders | 🟡 in `_raw/v1/` as PNGs only — recapture with full artifact set deferred |
| Chart edit panels (data/type/layout/format) | ⏳ deferred |
| Context menus (Cell/Range/ColumnHeader/RowHeader/SheetTab) | ✅ 5/6 (Chart context menu deferred) |
| AppChrome (Hamburger/EditMode/Share) | ✅ 3/5 (Title menu + profile avatar deferred) |
| Major dialogs (FormatCells, PivotTable, Conditional, Sort, Find) | ⏳ deferred |
| Status bar / zoom / view modes | ⏳ deferred |

See `capture-checklist.yaml` for the full coverage breakdown and `state-graph.json` for the navigation map.

## Resume the crawl

1. Open Playwright at https://docs.wps.com/ (sign in manually, or inject `.auth-cookies-user-provided.json`)
2. Pick a deferred branch from `capture-checklist.yaml`
3. For each new state: `screenshot.png` + `browser_snapshot(filename=ax-tree.yaml)` + `evaluate(filename=dom.html)` + `evaluate(filename=ocr.txt)` + write `meta.json`
4. Append nodes/edges to `state-graph.json`

## Conventions

- **State name format:** `Component.Variant` (e.g., `Ribbon.Home.Format`)
- **meta.json fields:** `{ name, kind, parent_state, depth_from_root, captured_at, via, ... }`
- **`via` field:** how the state was reached from `parent_state` (e.g., `"click Format chevron"`, `"right-click on column header A"`)
- **Ribbon tabs are component states**, not separate screens (per rl-discovery `reference-organizer.md`)
- **The 5-artifact set is the unit of completeness** — a state with only `screenshot.png` is incomplete and lives under `_raw/v*/`

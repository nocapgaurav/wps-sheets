# RL Reference Capture — Practical Guide

> **What this doc is:** the step-by-step playbook for capturing a reference (web or desktop) into `docs/reference/`. Designed for **today's reality** — the autonomous crawler in `rl-discovery` is partial for complex desktop apps, so this doc walks through the **manual capture workflow** that always works. Once `rl-discovery` v0.3 ships (reorganizer agent), most of this becomes automated.
>
> **Who it's for:** any RL engineer starting a capture pass.
>
> **Companion docs:**
> - `docs/RL_USAGE.md` — how to use the toolkit overall
> - `docs/RL_MASTER_PLAN.md` — the methodology
> - `docs/RL_PLUGINS.md` — what's inside each plugin

---

## Why manual today

The `rl-discovery` plugin's autonomous crawler (`autonomous_crawler.py`) works for web references via Playwright. For desktop refs (Mac apps like WPS Office), it captures the first ~20 states reliably, but **breaks down on deeply nested UI like ribbons, modals, charts, and pivot tables** because:

- Many sidebar/icon controls have no AX label → not auto-clickable
- Custom-rendered chart UIs aren't in the AX tree
- Multi-Space window handling is fragile (clicks land on the wrong Space if WPS isn't foreground)

**The plan:** ship `rl-discovery` v0.3 with a smarter reorganizer + better cross-Space click handling. Until then, **manual capture is the reliable path** for desktop refs.

Web refs: still use `/capture-web <url>` — that pipeline works well.

---

## The TARGET structure (what you're producing)

Whether captured manually or by the plugin, this is the final layout:

```
docs/reference/
│
├── screens/                                ← LEVEL 1: full-screen views
│   ├── <ScreenName>/
│   │   ├── states/
│   │   │   ├── idle.png                    ← required for every screen
│   │   │   ├── hover.png                   ← required if any hover-state exists
│   │   │   ├── selected.png                ← if selectable items exist
│   │   │   ├── loading.png                 ← required (force via slow network)
│   │   │   ├── empty.png                   ← required (force via no-data account)
│   │   │   ├── error.png                   ← required (force via kill wifi)
│   │   │   ├── focused.png                 ← keyboard focus visible
│   │   │   └── disabled.png                ← if applicable
│   │   ├── ax-tree.json                    ← (auto via plugin)
│   │   ├── ocr.json                        ← (auto via plugin)
│   │   ├── components.json                 ← list of components this screen contains
│   │   └── meta.json                       ← name, route, parent
│   └── ...
│
├── components/                             ← LEVEL 2: reusable UI pieces (cropped from screens)
│   ├── <ComponentName>/
│   │   ├── states/
│   │   │   ├── default.png
│   │   │   ├── hover.png
│   │   │   ├── active.png
│   │   │   ├── focused.png
│   │   │   ├── selected.png
│   │   │   ├── disabled.png
│   │   │   ├── loading.png  (skeleton)
│   │   │   └── error.png
│   │   ├── crop-region.json                ← {x, y, w, h} in the parent screen
│   │   ├── properties.json                 ← measured visual props (see below)
│   │   └── meta.json
│   └── ...
│
├── components/Charts/                      ← LEVEL 3: nested per chart type
│   ├── Line/
│   │   ├── states/
│   │   │   ├── 1-point.png
│   │   │   ├── 5-points.png
│   │   │   ├── 50-points.png
│   │   │   ├── all-zero.png
│   │   │   ├── negative-values.png
│   │   │   ├── very-large-values.png
│   │   │   ├── log-y-axis.png
│   │   │   ├── linear-y-axis.png
│   │   │   ├── dark-mode.png
│   │   │   ├── hover-data-point.png
│   │   │   ├── hover-axis-label.png
│   │   │   ├── click-legend-item.png
│   │   │   ├── drag-zoom.png  (if supported)
│   │   │   ├── mobile-360w.png
│   │   │   ├── tablet-768w.png
│   │   │   ├── desktop-1280w.png
│   │   │   ├── desktop-1920w.png
│   │   │   └── animation.mp4  (short screen recording)
│   │   └── properties.json                 ← chart-specific measurements
│   ├── Bar/   (same structure)
│   ├── Pie/
│   ├── Area/
│   ├── Scatter/
│   └── ... (every chart type the reference supports)
│
├── flows.md                                ← user journeys narrated
├── tokens.yaml                             ← colors, spacing, typography
├── state-graph.json                        ← (auto via plugin) navigation map
└── capture-checklist.yaml                  ← coverage tracking
```

---

## Manual capture workflow — STEP BY STEP

### Step 0 — Prereqs (one-time)

- macOS Cmd+Shift+4 (rectangular selection screenshot)
- macOS Cmd+Shift+5 (interactive — window OR screen OR recording)
- A color picker app (DigitalColor Meter built into macOS, or **macOS → System Settings → Accessibility → Display → Color Filters** for ad-hoc checks)
- Open the reference app, sign in, navigate to the home/start state
- Open this project (`rl_wps`) in your editor so you can drag screenshots into folders

### Step 1 — Identify the screens

Walk through the reference manually first. Make a list. For WPS Office (home + Excel scope):

| Screen | Where it lives |
|---|---|
| `WPSHome` | The launcher view (recents, templates) |
| `SpreadsheetEmpty` | Newly created blank workbook |
| `SpreadsheetWithData` | Workbook with cells filled |
| `RibbonHome` | Home ribbon tab active |
| `RibbonInsert` | Insert ribbon tab active |
| `RibbonPageLayout` | Page Layout ribbon tab active |
| `RibbonFormulas` | Formulas ribbon tab active |
| `RibbonData` | Data ribbon tab active |
| `RibbonReview` | Review ribbon tab active |
| `RibbonView` | View ribbon tab active |
| `ChartTypePicker` | Insert → Chart dialog |
| `ChartInserted` | A chart added to the sheet |
| `ChartContextMenu` | Right-click on inserted chart |
| `PivotTableConfig` | Insert → Pivot Table dialog |
| `PivotTableInserted` | Populated pivot table |
| `FormatCellsDialog` | Right-click cell → Format |

Write this list to `docs/capture-checklist.yaml` before you start — it's your driver.

### Step 2 — Create the folder skeleton

For each screen on your list, pre-create:
```bash
SCREEN="WPSHome"
mkdir -p docs/reference/screens/$SCREEN/states
```

Do this for all screens upfront so the structure exists.

### Step 3 — Per screen, capture every state

For each screen on the list:

#### A. Idle state (always required)
1. Navigate to the screen in WPS
2. Make sure NOTHING is hovered/selected/loading
3. Cmd+Shift+4 → Space → click the WPS window (captures full window only)
4. Save to clipboard, drag into `docs/reference/screens/<ScreenName>/states/idle.png`

#### B. Hover state (if hoverable items exist)
1. Hover over the primary interactive element (a button, a row, a tab)
2. Cmd+Shift+5 → "Capture Selected Portion" → drag a rectangle around the hovered element + a bit of context → "Capture"
3. Save as `<screen>/states/hover.png`

#### C. Active/selected state
1. Click to select (a row, a cell, a tab)
2. Screenshot the selected element + context
3. Save as `<screen>/states/selected.png`

#### D. Loading state (often the hardest)
Try one of:
- Throttle network in DevTools (web) or kill wifi temporarily (desktop)
- Open a large file that takes time to render
- For WPS specifically: open a big spreadsheet
- Screenshot the moment a spinner/skeleton appears
- Save as `<screen>/states/loading.png`

#### E. Empty state
1. Force "no data" — fresh account, deleted everything, no rows
2. Screenshot
3. Save as `<screen>/states/empty.png`

#### F. Error state
1. Kill wifi → trigger an action that needs network → see the error UI
2. OR: enter invalid input that the app rejects
3. Screenshot the error UI
4. Save as `<screen>/states/error.png`

#### G. Focused (keyboard nav)
1. Tab through with keyboard until the focus ring is visible
2. Screenshot
3. Save as `<screen>/states/focused.png`

### Step 4 — Identify components within each screen

For each screen, look at the screenshots. Identify the reusable pieces.

WPSHome example:
- `LeftSidebar` (the vertical icon bar Home/AI/Docs/Slides/Sheets/PDF)
- `Toolbar` (the New/Open buttons)
- `FileList` (the table of recents)
- `FileInformationPanel` (the right pane)

Write each as a folder:
```bash
mkdir -p docs/reference/components/LeftSidebar/states
mkdir -p docs/reference/components/FileList/states
# ... etc
```

### Step 5 — Crop component captures from screen captures

For each component:

1. Open the parent screen's `states/idle.png`
2. Use Preview.app or any image tool to crop the component region
3. Save as `components/<ComponentName>/states/default.png`
4. Repeat for hover, active, etc. — cropping from each state's screenshot

Record the crop region in `components/<Name>/crop-region.json`:
```json
{
  "parent_screen": "WPSHome",
  "x": 0,
  "y": 33,
  "w": 64,
  "h": 850,
  "source_state": "idle"
}
```

### Step 6 — Special handling for charts (25-state matrix)

For every chart type the reference supports (line, bar, pie, area, scatter, etc.):

1. Insert the chart with sample data
2. Capture every state from this matrix:

| Bucket | States |
|---|---|
| Data states | 1-point, 5-points, 50-points, all-zero, negative-values, very-large-values, missing-intermediate, single-outlier |
| Interaction states | hover-data-point, hover-axis-label, click-legend, drag-zoom, touch-long-press |
| Config variants | linear-y-axis, log-y-axis, dark-mode, print-view |
| Responsive | mobile-360w, tablet-768w, desktop-1280w, desktop-1920w |
| Animation | screen recording (.mp4) of data refresh |

Save each as `components/Charts/<Type>/states/<state>.png` (or .mp4 for animation).

### Step 7 — Measure properties (per component)

For each component (especially charts), record measured visual properties in `properties.json`:

```json
{
  "axis_tick_count_y": 5,
  "axis_tick_count_x": 7,
  "axis_label_format": "$1,234.56",
  "line_thickness_px": 2,
  "point_radius_px": 3,
  "point_hover_radius_px": 5,
  "grid_line_color_hex": "#E5E7EB",
  "grid_line_dash_pattern": "2,2",
  "tooltip_bg_hex": "#1A1A1A",
  "tooltip_text_hex": "#FFFFFF",
  "tooltip_arrow_direction": "bottom-up",
  "legend_position": "right",
  "animation_duration_ms": 300
}
```

How to measure:
- Use Preview.app's pixel ruler or any image tool
- Color picker on a sample pixel of the line/grid/tooltip
- For animation duration: count frames in the screen recording (60 fps = 16ms/frame)

### Step 8 — Extract design tokens (manual version)

Look across all captures. Build `docs/tokens.yaml`:

```yaml
color:
  primary: "#0066FF"          # the dominant blue used for actions
  primary-hover: "#0055DD"    # slightly darker on hover (sample from hover state)
  text-primary: "#1A1A1A"     # body text color
  text-secondary: "#666666"   # muted labels
  border-subtle: "#E5E7EB"    # row dividers
  surface: "#FFFFFF"          # main background
  surface-elevated: "#F5F5F5" # panel backgrounds
  danger: "#DC2626"           # error red
  success: "#10B981"          # success green
spacing:
  base: 4   # all spacing is a multiple of 4
  scale: [4, 8, 12, 16, 20, 24, 32, 40, 48, 64]
typography:
  family: "Inter, system-ui, sans-serif"
  sizes:
    xs:   { size: 12, line: 16 }
    sm:   { size: 14, line: 20 }
    base: { size: 16, line: 24 }
    lg:   { size: 18, line: 28 }
    xl:   { size: 20, line: 32 }
    h1:   { size: 32, line: 40, weight: 700 }
```

How to extract:
- For each color: sample multiple times across different screenshots to confirm it's the same value
- For spacing: measure the gap between elements; look for repeating values (4, 8, 16, 24)
- For fonts: identify the font family from the OS font picker on a representative text

### Step 9 — Write `flows.md`

For each common user journey, narrate it:

```markdown
# User Flows — WPS Office

## Flow: Create new spreadsheet
1. User on WPSHome
2. Click "+ New" → menu appears with [Document, Spreadsheet, Slide, ...]
3. Select "Spreadsheet" → SpreadsheetEmpty opens
4. User can now enter data in cells

## Flow: Insert a line chart
1. User on SpreadsheetWithData (already has data in A1:B10)
2. Select a range
3. Click Insert ribbon tab → RibbonInsert
4. Click "Chart" button → ChartTypePicker dialog opens
5. Click "Line" → ChartInserted state
6. Chart is rendered on the sheet, default config

## Flow: Configure pivot table
1. User on SpreadsheetWithData
2. Insert ribbon → "PivotTable" → PivotTableConfig dialog
3. Drag fields into Rows, Columns, Values
4. Click OK → PivotTableInserted on sheet
```

### Step 10 — Update `spec.yaml.screens` and `spec.yaml.components`

For each screen captured, add an entry to `docs/spec.yaml`:

```yaml
screens:
  WPSHome:
    route: "/"
    regions: [LeftSidebar, Toolbar, FileList, FileInformationPanel]
    states: [idle, hover, loading, empty]
    interactions:
      - on: click(NewButton)
        result: open(NewItemMenu)
      - on: click(file_row)
        result: navigate(/spreadsheet/:id)
  SpreadsheetEmpty:
    route: "/spreadsheet/new"
    regions: [Ribbon, FormulaBar, CellGrid, SheetTabs]
    states: [idle, focused-cell]
    interactions:
      - on: click(InsertTab)
        result: open(RibbonInsert)
  # ... etc
```

For each component:

```yaml
components:
  LeftSidebar:
    source: "rl_components/Sidebar/IconStrip.tsx [adapted: 7 icons, vertical layout]"
    props:
      activeIcon: string
      onIconClick: (icon: string) => void
    states: [default, hover, active]

  ChartLine:
    source: "rl_components/Charts/LineChart.tsx [adapted: log scale, dark mode]"
    props:
      data: { x: number, y: number }[]
      yAxisType: "linear" | "log"
      showLegend: boolean
    states: [empty, 1-point, populated, hover, log-scale, dark-mode]
    fidelity_targets:
      line_thickness_px: 2
      point_radius_px: 3
      tick_count_y: 5
```

### Step 11 — Validate capture is complete

For every screen on your checklist, all required states should exist:

```bash
cd docs/reference/screens
for screen in */; do
    name="${screen%/}"
    missing=()
    for state in idle hover loading empty error; do
        if [ ! -f "$name/states/$state.png" ]; then
            missing+=("$state")
        fi
    done
    if [ ${#missing[@]} -gt 0 ]; then
        echo "❌ $name missing: ${missing[*]}"
    else
        echo "✅ $name complete"
    fi
done
```

Any gaps → go back and capture them.

For charts:
```bash
cd docs/reference/components/Charts
for chart in */; do
    count=$(ls "$chart/states/" 2>/dev/null | wc -l | tr -d ' ')
    echo "$chart: $count states captured (target: 25)"
done
```

---

## What we DO with the captures after they're organized

Once `docs/reference/` is populated AND `docs/spec.yaml` is filled in:

### Phase A — Backend (1-2 hrs)
For every entity in `spec.yaml.entities`:
```
/new-resource <Entity>
```
Fan-out generates model + Pydantic + Alembic + router + service + FE hook + types + seed data. LLD rules enforced by hooks.

### Phase B — Frontend shell (1 hr)
- Lock `tokens.yaml` into `tailwind.config.ts`
- Build layout shell (sidebar + header) — `/scout` each piece for `rl_components` reuse

### Phase C — Screens (1-3 hrs each × N)
For every screen in `spec.yaml.screens`:
```
/new-screen <ScreenName>
```
The screen-builder reads:
- `docs/spec.yaml.screens.<X>` (regions, states, interactions)
- `docs/reference/screens/<X>/states/*.png` (visual goldens)
- `docs/reference/components/<Y>/` (component-level goldens to compose)
- `docs/reference/components/Charts/<Type>/properties.json` (numeric chart props)

Generates the screen folder. Then:
```
/diff-ref <ScreenName>
```
Renders the built screen, diffs against `docs/reference/screens/<X>/states/idle.png`. If >2% off → `visual-diff-fixer` patches.

### Phase D — Verify and ship (30 min - 2 hrs)
- `/preflight` — fast static checks + grader
- `/quality-gate` — comprehensive QA report including:
  - **For every screen**: visual diff vs reference golden
  - **For every chart**: cross-reference rendered chart properties vs `properties.json`
  - **LLD compliance** across the codebase
  - **Coverage**: every captured state has been used (no unused goldens)

---

## What rl-discovery v0.3 (planned) will automate

The future `reference-organizer` agent will do most of Steps 1, 4, 5, 7 automatically:

| Manual step today | Automated in v0.3 |
|---|---|
| List screens upfront | Inferred from state-graph nodes |
| Crop component regions | Auto-cropped from AX `position` + `size` |
| Measure chart properties | Computed from screenshots + AX |
| Build `tokens.yaml` | Auto-extracted via k-means on screenshot colors |
| Write `flows.md` | `flow-narrator` walks state-graph |

What stays manual even in v0.3:
- **Forcing rare states** (empty, error, loading) — these require account/data setup
- **Naming things meaningfully** — auto-naming would say `state-abc123/`; humans give them real names
- **Identifying chart types** — visual inspection still needed for some

So even after v0.3, expect ~20% manual touch on the capture phase. Don't fight it.

---

## Quick reference card (print this)

```
┌────────────────────────────────────────────────────────────┐
│ FOR EVERY SCREEN, CAPTURE THESE STATES:                    │
│   ✓ idle     (always)                                      │
│   ✓ hover    (if interactive)                              │
│   ✓ selected (if selectable)                               │
│   ✓ loading  (force via slow network)                      │
│   ✓ empty    (force via no data)                           │
│   ✓ error    (force via failure)                           │
│   ✓ focused  (Tab through with keyboard)                   │
│                                                            │
│ FOR EVERY COMPONENT IN EACH SCREEN:                        │
│   - Crop component region from screen capture              │
│   - Save to components/<Name>/states/                      │
│   - Note crop region in crop-region.json                   │
│   - Measure visual props → properties.json                 │
│                                                            │
│ FOR EVERY CHART:                                           │
│   - 25-state matrix (data/interaction/config/responsive)   │
│   - properties.json with numeric measurements              │
│                                                            │
│ FINALLY:                                                   │
│   - docs/tokens.yaml (sampled colors/spacing/fonts)        │
│   - docs/flows.md (user journeys narrated)                 │
│   - docs/spec.yaml screens/components updated              │
└────────────────────────────────────────────────────────────┘
```

---

## Common pitfalls (and how to avoid them)

| Pitfall | Fix |
|---|---|
| Captured idle but skipped hover/loading/empty | Use the checklist; don't move on until every required state is there |
| Forgot to crop component regions | Easy to retrofit later — just open screen states and crop |
| Token colors are slightly off between screens | Sample multiple times, look for the value that recurs most |
| Chart properties measured wrong (off by 1px) | Zoom in 4x in Preview before measuring |
| Skipped chart animation | Use Cmd+Shift+5 → Record Selected Portion for ~3s during data change |
| Out-of-scope captures (Writer/Slides for WPS) | Stick to the scope you locked in spec.yaml |

---

## TL;DR — what you do today

1. **Pre-create the folder skeleton** per the target structure
2. **Walk the reference manually**, screen by screen
3. **For each screen**: capture idle + 5-7 other states, save to `screens/<Name>/states/`
4. **For each component**: crop from screen captures, save to `components/<Name>/states/`
5. **For each chart**: do the 25-state matrix
6. **Sample tokens** into `tokens.yaml`
7. **Narrate flows** in `flows.md`
8. **Update `spec.yaml`** screens + components sections
9. **Validate** every required state exists
10. **Move on to Phase A (backend)** — `/new-resource` per entity

Once `rl-discovery` v0.3 ships, steps 1, 4, 5, 6 (partially), 7 become automatic. You'll still write flows.md and force rare states manually.

---

*End of doc. When the reorganizer ships, this doc will pin "the autonomous path" as primary and this manual walkthrough as fallback. For now, this IS the path.*

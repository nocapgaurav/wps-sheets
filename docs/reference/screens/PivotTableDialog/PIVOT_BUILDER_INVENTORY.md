# PivotTable Builder — Component Inventory

> Spec for building the PivotTable Builder (Create dialog + right-side Fields/Display panel) in the WPS Sheets clone.
> Source artifacts: `/Users/kushalscaler/Desktop/rl_wps/docs/reference/screens/PivotTableDialog/`
> Note: all `dom.html` snapshots are empty (0 bytes). All structural data below was extracted from `ax-tree.yaml` + `screenshot.png` + `meta.json`.

---

## 0. Capture-state map

| Capture | Kind | Parent state | What it shows |
|---|---|---|---|
| `create/` | dialog | `Ribbon.Insert` (`Insert > PivotTable` clicked) | Center-screen modal "Create PivotTable" with data range + location radios |
| `configured/` | screen | `create` → OK | New sheet `Sheet4` with placeholder pivot + right panel "PivotTable1" open on **Fields** tab, no fields checked yet (empty pivot) |
| `with-fields/` | screen | `configured` | Same panel, `Month` + `Revenue` checked → auto-dropped into `Row` and `Value` zones; pivot rendered (Month col, Sum of Revenue col, Grand Total row) |
| `display/` | dialog-tab | `configured` | Same panel, **Display** tab selected — Theme Colors, Totals, Layout, Item Labels, More Settings |
| `variations/{filter,column,row,value}-add-picker/` | dropdown | `configured` | The `+` button next to a zone header opens a 5-option list (Month, Revenue, Growth, Date, Status) |

All five non-create captures share the same right-panel host (`generic [ref=e6521]`) and `tablist [ref=e6540]` with `Fields` + `Display` tabs.

---

## 1. Top-level layout (right-side panel)

Viewport in all captures: **1920 × 1080**. From the screenshots (pixel-measured on 1920px wide captures):

- **Panel host:** right-docked, **width ≈ 360 px** (`x ≈ 1556 → 1916`, full viewport height under the formula bar / above the status bar).
- **Spreadsheet area reflows** to the left of the panel (column `T` is the last fully visible column at zoom 100%).
- The panel is **not a floating dialog** — it is a sibling rail alongside the grid, anchored from the top of the cell-grid area down to the status bar.

### Panel vertical structure (top → bottom)

| Region | ax-tree ref | Pixel band (1920×1080) | Content |
|---|---|---|---|
| **Panel header** | `e6522` | y ≈ 112–148 | "PivotTable1" title (editable, with edit-pencil icon), delete (trash) icon, close (×) icon |
| **Tabs** | `tablist e6540` | y ≈ 156–180 | `Fields` and `Display` tabs (underline indicates active; "Fields" green-underlined in configured/with-fields, "Display" green-underlined in display) |
| **Tab content** | `e6546` / `e6549` (Fields) or `e6779` (Display) | y ≈ 192–1040 | Two mutually-exclusive panes |

---

## 2. Create PivotTable dialog (`create/`)

A small **centered modal** (not docked) — appears over the spreadsheet when "PivotTable" in the Insert ribbon is clicked.

Approximate frame from screenshot: ≈ **340 × 320 px**, centered at viewport mid-point (≈ x 790 → 1130, y 380 → 700).

### Header
- `Create PivotTable` title text (`generic e6479`)
- close `×` icon button (`button e6480`)

### Body
1. Label "Choose the data you want to analyze:" (`e6487`)
2. **Data-range input row** (`e6492`):
   - `textbox [active] e6493` containing the auto-detected range (e.g. `Sheet1!$A$1:$E$7`)
   - Trailing **range-picker / check button** (`button e6496`) — picks a range from the sheet
3. Label "Choose the location of the PivotTable:" (`e6501`)
4. **Location radio group** (`e6502`):
   - `radio "New Worksheet" [checked] (e6507)` — default
   - `radio "Existing Worksheet" (e6513)`
5. **Existing-worksheet cell picker** (rendered but disabled/empty when "New Worksheet" is selected):
   - `textbox` + range-picker icon `button > img` (nested under the unlabeled generic block following the radios)

### Footer
- `button "Cancel" (e6517)` — secondary, white
- `button "OK" (e6519)` — primary, blue (`#1A66FF`-ish)

### Tooltip
While the dialog is open, a tooltip is anchored to the PivotTable ribbon button:
> "Use pivot tables to easily handle subtotals, multidimensional presentations, and complex data analysis"
(`paragraph e6474`)

---

## 3. Builder pane — **Fields** tab (`configured/`, `with-fields/`)

The Fields tab body (`generic e6549`) splits into 3 stacked sections inside a scroll container.

### 3.1 Data Source section (`e6550`)

| Element | ax-tree ref | Type | Notes |
|---|---|---|---|
| Section heading "Data Source" | `e6552` | label | bold |
| "Data refreshed" pill button | `button "Data refreshed" e6555` | button + img | Refresh icon + label; idle state |
| Data range textbox | `textbox e6567` | input | Value: `Sheet1!$A$1:$E$7`; read-only-looking but interactive |
| Range-picker icon button | `button e6570` | icon button | Inline trailing icon to repick range |

### 3.2 PivotTable Settings header (`e6579`)

| Element | ax-tree ref | Type | Notes |
|---|---|---|---|
| Section heading "PivotTable Settings" | `e6580` | label | bold |
| `+ Calculated Field` button | `button "Calculated Field" e6582` | text button + plus-icon | Right-aligned in section row |
| Helper text "Drag and drop or select fields to the areas" | `e6588` | helper text | small grey caption below heading |

### 3.3 Field list (`e6589`)

Wrapper holds two children:

**Search box** (`e6594`):
- Leading search-glass icon `img e6597`
- `textbox "Search fields" e6601`

**Field rows container** (`e6603`):
Five identical rows, one per source column. Schema for each row (example, `Month`):
```
generic [e6607]              ← row container (the drag SOURCE)
  img [e6609]                ← drag-handle (6-dot grip) on the LEFT
  generic [e6613]            ← label+checkbox wrapper
    checkbox [e6615]         ← state-toggle (unchecked / checked)
    generic [e6619] : Month  ← field label text
```

Field rows in source order: **Month, Revenue, Growth, Date, Status** (5 fields — these correspond to columns A–E of `Sheet1`).

State diff between `configured/` and `with-fields/`:
- `with-fields` has `checkbox [checked]` on Month (`e6615`) and Revenue (`e6631`).
- The Revenue row has `cursor=pointer` and visually-emphasized background (selected highlight).

### 3.4 Drop-zone grid (`e6685`)

**2-row × 2-column grid** of zones (CSS Grid-style). Top row (`e6686`) holds Filter + Column; bottom row (`e6725`) holds Row + Value. Each cell has the same internal structure:

```
generic [e6687]                        ← zone card
  generic [e6688]                      ← zone header row
    generic [e6689]                    ← title block
      img [e6691]                      ← zone icon (funnel/columns/rows/Σ)
      text  "Filter"                   ← zone name
    button [e6695]                     ← "+" add-field picker trigger
      img [e6697]                      ← plus icon
  generic [e6701] / [e6925] / [e6945]  ← zone BODY (the drop target)
    img    [e6702]                     ← placeholder graphic
    generic[e6703] : "Filter data..."  ← placeholder helper text
    -- OR when a field is dropped --
    img    [e6927]                     ← field-row drag-handle (6-dot)
    generic[e6930]:
      generic[e6932] : "Month"         ← assigned field label
      button [e6934]                   ← per-field options "..." button (kebab/triangle for ValueFieldSettings)
        img  [e6936]
```

#### The 4 zones (refs from `configured/`)
| Zone | Header ref | Body / drop-target ref | Helper placeholder text | Icon |
|---|---|---|---|---|
| Filter  | `e6688` | `e6701` | "Filter data according to fields" | funnel  |
| Column  | `e6705` | `e6722` | "Fill fields in as columns" | columns |
| Row     | `e6727` | `e6744` (empty) / `e6925` (filled) | "Fill fields in as rows" | rows    |
| Value   | `e6748` | `e6761` (empty) / `e6945` (filled) | "Values corresponding to the rows and columns" | Σ       |

#### Filled-zone evidence (`with-fields/`)
- `Row` body (`e6925`): contains `img e6927` (drag handle) + label `Month` (`e6932`) + options button `e6934`.
- `Value` body (`e6945`): label `Sum of Revenue` (`e6952`) + options button `e6954`. **Note:** the auto-generated value label is `Sum of <FieldName>` — the aggregation prefix is rendered into the label string itself.

---

## 4. Add-field picker dropdown (variations/*-add-picker)

Triggered by the `+` button in any zone header (`e6695` Filter, `e6716` Column, `e6738` Row, `e6755` Value). All four pickers produce an **identical** list — the only difference is the `[active]` attribute being on the corresponding `+` button.

From the screenshot, the dropdown is anchored to the bottom-right of the `+` button it was opened from and renders as a small floating menu (≈ 140 × 200 px) **outside the main panel tree** (appears at the very end of the ax-tree, after the bottom toolbar).

Structure (all 4 variations identical):
```
generic [e7771 / e7794 / ...]          ← floating dropdown
  option "Month"   [cursor=pointer]
  option "Revenue" [cursor=pointer]
  option "Growth"  [cursor=pointer]
  option "Date"    [cursor=pointer]
  option "Status"  [cursor=pointer]
```

- It does **not** filter out fields already assigned (Month is shown even in the value-add-picker capture, suggesting a field can appear in multiple zones).
- meta.json for `value-add-picker` explicitly records `options: ["Month","Revenue","Growth","Date","Status"]`.

---

## 5. Builder pane — **Display** tab (`display/`)

Same panel host + tabs; tab body is `generic e6779` and consists of 5 sections.

### 5.1 Theme Colors (`e6781`)
- 6 color swatches in a row (`e6790` → image buttons): light-blue, orange, grey, yellow, blue, green.
- (The swatches are rendered as `img`s — no explicit ax-tree labels for each; visible in screenshot.)

### 5.2 Totals (`e6790`)
3 horizontal "card" toggles, each a `cursor=pointer` block with an illustration + checkbox:

| Toggle | ref | Default |
|---|---|---|
| `Subtotals` | checkbox `e6798` | checked |
| `Rows`      | checkbox `e6807` | checked |
| `Columns`   | checkbox `e6816` | checked |

Each card pairs an `img` preview (`e6795 / e6804 / e6813`) with the checkbox + label.

### 5.3 Layout (`e6820`)
3 horizontal **radio** cards (mutually exclusive):

| Option | ref | Default |
|---|---|---|
| `Tabular` | radio `e6831` | **checked** |
| `Outline` | radio `e6841` | – |
| `Compact` | radio `e6851` | – |

### 5.4 Item Labels (`e6853`)
2 radio cards (mutually exclusive):

| Option | ref | Default |
|---|---|---|
| `Do not repeat` | radio `e6864` | **checked** |
| `Repeat`        | radio `e6874` | – |

### 5.5 More Settings (`e6877`)
Mixed list of standalone checkboxes and checkbox+input rows:

| Control | ref | Type | Default |
|---|---|---|---|
| Show expand/collapse buttons | `e6880` | checkbox | checked |
| Insert a blank row below each item | `e6885` | checkbox | unchecked in `with-fields`, **checked** in `display` |
| For empty cells show | `e6891` + `textbox e6899` | checkbox + text input | checkbox checked; input enabled |
| For error values show | `e6902` + `textbox [disabled] e6910` | checkbox + text input | checkbox unchecked; input disabled while checkbox off |
| Autofit column width on update | `e6912` | checkbox | unchecked |
| Preserve cell formatting on update | `e6917` | checkbox | checked |

Two dependent inputs (`e6899`, `e6910`) are gated by their preceding checkbox.

---

## 6. All interactive elements — flat inventory

> Refs are from the `configured/` capture unless otherwise noted.

### Create dialog
| Element | Type | ax-tree ref | Label / value |
|---|---|---|---|
| Close × | icon button | `e6480` | – |
| Data-range input | textbox | `e6493` | `Sheet1!$A$1:$E$7` |
| Range picker | icon button | `e6496` | – |
| New Worksheet | radio | `e6507` | "New Worksheet" (default ✓) |
| Existing Worksheet | radio | `e6513` | "Existing Worksheet" |
| Cell picker for "Existing" | textbox + icon button | unlabeled children of post-radio generic | empty when New is selected |
| Cancel | button | `e6517` | "Cancel" |
| OK | button | `e6519` | "OK" (primary) |

### Panel header
| Element | Type | ref | Label |
|---|---|---|---|
| Pivot name | editable label | `e6526` | "PivotTable1" |
| Edit pencil | icon button | `e6528` | – |
| Delete (trash) | icon button | `e1837` (in screenshot, ref n/a in tree) / from panel close-row | – |
| Close × | icon button | `e6534` | – |

### Tabs
| Element | Type | ref | Label |
|---|---|---|---|
| Fields | tab | `e6543` | "Fields" |
| Display | tab | `e6544` | "Display" |

### Fields tab
| Element | Type | ref | Label |
|---|---|---|---|
| Data Source heading | text | `e6552` | "Data Source" |
| Data refreshed | button | `e6555` | "Data refreshed" |
| Source range | textbox | `e6567` | `Sheet1!$A$1:$E$7` |
| Range repicker | icon button | `e6570` | – |
| Settings heading | text | `e6580` | "PivotTable Settings" |
| + Calculated Field | button | `e6582` | "Calculated Field" |
| Helper text | text | `e6588` | "Drag and drop or select fields to the areas" |
| Search fields | textbox | `e6601` | placeholder "Search fields" |
| Field row × 5 (drag-source) | generic + img-drag-handle + checkbox + label | `e6607, e6623, e6639, e6655, e6671` | Month, Revenue, Growth, Date, Status |
| Filter zone "+" | button | `e6695` | – |
| Column zone "+" | button | `e6716` | – |
| Row zone "+" | button | `e6738` | – |
| Value zone "+" | button | `e6755` | – |
| Filter drop-target | generic (zone body) | `e6701` | – |
| Column drop-target | generic (zone body) | `e6722` | – |
| Row drop-target | generic (zone body) | `e6744` (empty) / `e6925` (filled) | – |
| Value drop-target | generic (zone body) | `e6761` (empty) / `e6945` (filled) | – |
| Assigned-field options "..." | button | `e6934` (Row/Month), `e6954` (Value/Sum of Revenue) | – |

### Picker dropdown (all 4 variations)
| Element | Type | ref (value-add) | Label |
|---|---|---|---|
| Option | option | `e7773` | "Month" |
| Option | option | `e7777` | "Revenue" |
| Option | option | `e7781` | "Growth" |
| Option | option | `e7785` | "Date" |
| Option | option | `e7789` | "Status" |

### Display tab
| Element | Type | ref | Label |
|---|---|---|---|
| Theme color swatch × 6 | image button | (inside `e6790`) | (no labels) |
| Subtotals | checkbox | `e6798` | "Subtotals" (default ✓) |
| Rows | checkbox | `e6807` | "Rows" (default ✓) |
| Columns | checkbox | `e6816` | "Columns" (default ✓) |
| Tabular | radio | `e6831` | "Tabular" (default ✓) |
| Outline | radio | `e6841` | "Outline" |
| Compact | radio | `e6851` | "Compact" |
| Do not repeat | radio | `e6864` | "Do not repeat" (default ✓) |
| Repeat | radio | `e6874` | "Repeat" |
| Show expand/collapse buttons | checkbox | `e6880` | (default ✓) |
| Insert a blank row below each item | checkbox | `e6885` | (default ✗) |
| For empty cells show | checkbox + textbox | `e6891` + `e6899` | (default ✓ + empty text) |
| For error values show | checkbox + textbox [disabled] | `e6902` + `e6910` | (default ✗) |
| Autofit column width on update | checkbox | `e6912` | (default ✗) |
| Preserve cell formatting on update | checkbox | `e6917` | (default ✓) |

---

## 7. States summary

| State | How to reach | Notable behaviours |
|---|---|---|
| **Dialog idle** | Insert → PivotTable | All defaults; OK is enabled because a range was auto-detected. |
| **Empty pivot** (`configured/`) | After OK | Panel open, zones all show placeholder graphic + helper text; field rows all unchecked; pivot in sheet shows "PivotTable1" placeholder + "To build a report, choose fields from the PivotTable Field List". |
| **With-fields** | Check `Month` → auto-routes to **Row**; check `Revenue` (numeric) → auto-routes to **Value** as `Sum of Revenue`. | Auto-routing heuristic: text/date → Row; numeric → Value (Sum). |
| **Add-picker open** | Click `+` on any zone | Floating list with all 5 source fields (no de-dupe). |
| **Display tab** | Click `Display` tab | Settings/colors/totals/layout/labels controls; sheet still shows empty pivot placeholder. |

---

## 8. Drag-and-drop targets

### Drop targets (where items can be dropped)
The **zone body** generics are the drop targets. From the ax-tree:

| Zone | Empty drop-target ref | Filled drop-target ref |
|---|---|---|
| Filter | `e6701` | (would be a sibling structurally identical to `e6925`) |
| Column | `e6722` | – |
| Row    | `e6744` | `e6925` |
| Value  | `e6761` | `e6945` |

Empty state shows: `img placeholder + generic "helper text"`.
Filled state shows: `img drag-handle + generic { generic label, button options }`.

### Drag sources (what can be dragged)
1. **Field rows** in the source list — refs `e6607, e6623, e6639, e6655, e6671`. Each has an `img` drag handle on the left + checkbox + label. The whole row is the drag source.
2. **Assigned-field chips** inside zones — e.g. `e6925` (Row/Month), `e6945` (Value/Sum of Revenue). Same `img` drag handle on the left; supports **reorder within a zone** and **move across zones**.

### CSS class names that identify them
The ax-tree dump strips class names. `dom.html` was captured empty (0 bytes for all 7 captures), so **we cannot extract live class names directly**. Use semantic class names in the clone — recommended convention:

| DOM region | Suggested class |
|---|---|
| Right panel host | `.pivot-fields-panel` |
| Tab strip | `.pivot-panel-tabs` |
| Data source section | `.pivot-data-source` |
| Settings header | `.pivot-settings-header` |
| Search input | `.pivot-field-search` |
| Field list scroll | `.pivot-field-list` |
| Field row (draggable) | `.pivot-field-row` (+ `.is-checked`) |
| Field-row drag handle | `.pivot-field-row__handle` |
| Drop-zone grid | `.pivot-zones-grid` |
| Zone card | `.pivot-zone` (+ modifier `--filter / --column / --row / --value`) |
| Zone header | `.pivot-zone__header` |
| Zone "+" button | `.pivot-zone__add-btn` |
| Zone body (drop target) | `.pivot-zone__body` (toggle `.is-empty`, `.is-drag-over`) |
| Assigned chip | `.pivot-zone-chip` |
| Add-picker dropdown | `.pivot-add-picker` |

The rl_components reference (`PivotTableFieldsPanel`) already implements this same vocabulary via HTML5 native drag-and-drop (`onDragStart`, `dataTransfer.setData('application/json', ...)`, `effectAllowed: 'move'`) — confirmed by reading `excel/components/PivotTableFieldsPanel/PivotTableFieldsPanel.tsx` (~37 KB).

---

## 9. Recommendations for the clone

### React patterns to use

1. **Two top-level components, mounted as siblings:**
   - `<CreatePivotTableDialog />` — modal, opened by Insert ribbon.
   - `<PivotTableFieldsPanel />` — right-docked rail, mounted while a pivot is selected. Contains `<PivotFieldsTab />` and `<PivotDisplayTab />` (1 tab visible at a time).

2. **State shape** (mirror the upstream `rl_components` types):
   ```ts
   type PivotSumType = 'SUM' | 'COUNT' | 'COUNTA' | 'AVERAGE' | 'MAX' | 'MIN' | 'PRODUCT' | 'COUNTUNIQUE' | 'MEDIAN' | 'STDEV' | 'VAR'

   interface PivotField {
     index: number
     name: string
     customName?: string
     sumtype?: PivotSumType
     instanceId?: string      // unique per Values-zone occurrence
     isNumeric?: boolean
   }
   interface PivotTableConfig {
     filters: PivotField[]
     rows: PivotField[]
     columns: PivotField[]
     values: PivotField[]
   }
   interface PivotTableSettings { /* see §5 */ }
   interface PivotTableDefinition { name; sourceRange; location; config; settings; ... }
   ```

3. **Hooks:**
   - `usePivotConfig(pivotId)` — SWR-backed loader of config + mutator (`PATCH /api/pivots/:id/config`). Wraps both Fields and Display tabs.
   - `usePivotFields(sourceRange)` — derives the 5 source columns (name + isNumeric) from the referenced range.
   - `usePivotDragAndDrop()` — local hook around HTML5 `dragstart/dragover/drop`; tracks `draggingZoneItem`, `dragOverZone`, `dropTargetIndex`. (Don't pull `react-dnd` — upstream uses native API and it's lighter.)
   - `useDraggableDialog()` — re-used from rl_components for the Create dialog (drag-by-header behavior).

4. **Drag-and-drop wiring** (native HTML5, no library):
   - On field row: `draggable`, `onDragStart` writes `{ field, source: 'fieldList' }`.
   - On zone chip: `draggable`, `onDragStart` writes `{ field, source: 'zone', sourceZone, sourceIndex }` for reorder.
   - On zone body: `onDragOver` (preventDefault + set `dragOverZone`), `onDrop` (parse payload → add/move/reorder).
   - On checkbox toggle in field list: auto-route by `isNumeric` → numeric to `values` (default `sumtype: 'SUM'`), else to `rows`.

5. **Auto-label format:** value-zone label is **`"Sum of " + fieldName`** (confirmed by `Sum of Revenue` in `with-fields`). Format string lives in a `formatValueFieldLabel(field)` util.

6. **Add-picker dropdown** = a portal-rendered floating menu anchored to the `+` button. Use `createPortal` + simple `useFloatingPosition` (or rl_components' menu pattern). Lists **all** source fields (no dedupe — fields are reusable).

7. **Conditional inputs** in More Settings: For each checkbox-with-input pair, the input is `disabled` while the checkbox is unchecked (see `e6910` disabled when `e6902` unchecked).

8. **File-size budget (CLAUDE.md 800-line rule):** upstream `PivotTableFieldsPanel.tsx` is ~37 KB and almost certainly >800 lines. Split when copying:
   - `PivotTableFieldsPanel.tsx` (orchestrator)
   - `PivotFieldList.tsx` (search + row list)
   - `PivotFieldRow.tsx` (single draggable row)
   - `PivotZoneGrid.tsx` (2×2 grid)
   - `PivotZone.tsx` (single zone w/ + button + drop target)
   - `PivotZoneChip.tsx` (assigned field chip + kebab)
   - `PivotAddFieldMenu.tsx` (portal dropdown for `+`)
   - `pivot-panel-styles.ts` (shared)

---

## 10. rl_components reuse audit

**Three direct matches exist in `github.com/superover-googly/rl_components/tree/main/excel/components`. Copy and adapt — do NOT re-implement from scratch.**

| rl_components path | Maps to | Size | Notes |
|---|---|---|---|
| `excel/components/CreatePivotTableDialog/CreatePivotTableDialog.tsx` | §2 Create dialog | 8.4 KB | Already implements source-range textbox, New/Existing radios, OK/Cancel. Deps: `@/hooks/useDraggableDialog`. |
| `excel/components/PivotTableFieldsPanel/PivotTableFieldsPanel.tsx` | §3 Fields tab + §4 picker + §8 drag-and-drop | 36.7 KB | Implements: search, field list with checkboxes + drag handles, 4 drop zones with `+` add buttons, HTML5 drag-and-drop with cross-zone move + within-zone reorder, value-field settings hook-out, panel resize (280–600 px, default 480 px). **Will need splitting to satisfy 800-line cap.** |
| `excel/components/PivotTableSettingsPanel/PivotTableSettingsPanel.tsx` | §5 Display tab | 17.8 KB | Implements totals/layout/blank-row/error-display etc. via a reusable `ToggleSection` (`@/components/ChartSidebarPanel/shared/ToggleSection`). |

Supporting items also in rl_components:
- `excel/types/spreadsheet.ts` — full `PivotField`, `PivotTableConfig`, `PivotSumType`, `PivotTableSettings`, `PivotTableDefinition` types. **Copy these directly into our `frontend/types/spreadsheet.ts`** — they match this panel 1:1.
- `excel/hooks/useDraggableDialog.ts` — drag-by-header for the Create dialog.
- `excel/components/PivotTablePlaceholder/` — the "To build a report, choose fields..." graphic seen in the empty-state worksheet cell.
- `excel/components/MovePivotTableModal/`, `excel/components/ChangeDataSourceModal/`, `excel/components/PivotHeaderFilterMenu/`, `excel/components/PivotTableFilterDropdown/`, `excel/components/PivotSortByValueModal/`, `excel/components/ValueFieldSettings/`, `excel/components/PivotTableWarningDialog/`, `excel/components/PivotTableRenderer/` — adjacent flows that will hang off the kebab-menu options on assigned chips (`e6934`, `e6954`).

**No need to reach for a 3rd-party drag-and-drop primitive** — upstream uses native HTML5 DnD; replicate that.

### Action items
1. Copy `excel/types/spreadsheet.ts` (filter to the Pivot/Chart slice we need) → `frontend/types/spreadsheet.ts`.
2. Copy `excel/hooks/useDraggableDialog.ts` → `frontend/lib/hooks/useDraggableDialog.ts` (matches our LLD: hooks live in `lib/hooks/`).
3. Copy `excel/components/CreatePivotTableDialog/` → `frontend/components/CreatePivotTableDialog/`.
4. Copy `excel/components/PivotTableFieldsPanel/` → `frontend/components/PivotTableFieldsPanel/`, **split into 7 sub-files** per §9 step 8 to stay under 800 lines each.
5. Copy `excel/components/PivotTableSettingsPanel/` → `frontend/components/PivotTableSettingsPanel/` and reuse it as the "Display" tab content (or rename to `PivotDisplayTab`).
6. Wire the panel data through SWR hooks (`usePivotConfig`, `usePivotFields`) per CLAUDE.md "No raw SWR in components."

### Mention to upstream
Nothing fresh to upstream — every component in this inventory already exists upstream. If we add tab-switching logic for "Fields/Display" inside a single side panel, that wrapper is a candidate to upstream as `PivotTablePanel` (a thin component composing `PivotTableFieldsPanel` + `PivotTableSettingsPanel` behind a `SidePanelTabs` tabstrip — note `SidePanelTabs` is also already in `excel/components`).

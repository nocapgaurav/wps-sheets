# WPS Sheets Reference Capture — Coverage Audit

> **Question:** Have all WPS Sheets features been captured?
> **Scope:** Web build of WPS 365 Sheets at `https://ap.wps.com/l/...` (India / personal plan account).
> **Source:** `/Users/kushalscaler/Desktop/rl_wps/docs/reference/`
> **Audit date:** 2026-05-25
> **Method:** Read-only walk of all `meta.json`, `ax-tree.yaml`, `ocr.txt` artifacts in `screens/` and `components/`. No re-capture run.

---

## TL;DR

| Layer | State |
|---|---|
| **Shell (TopBar, Ribbon tabs, FormulaBar, NameBox, SheetTabs, StatusBar)** | **Solid.** All 7 ribbon tabs captured with `ax-tree.yaml`, names + buttons enumerable. |
| **Spreadsheet body (CellGrid)** | **Skeletal.** Only the populated worksheet shell + drag-affordance placeholders. Almost no cell-state captures (idle/hover/edit/error). |
| **Ribbon dropdowns** | **Highly uneven.** Home (4/11 full), Insert (3/8 partial-only, `*_dropdown_*` non-standard), Formulas (12/12 full but non-standard artifact set), Data/Collaboration/View/Efficiency (0). |
| **Context menus** | **5/6 captured** (Cell, Range, ColumnHeader, RowHeader, SheetTab). Chart context menu deferred. No submenu captures. |
| **Dialogs** | **Partial.** FormatCells (Number / Cell / Text = WPS' actual tab set, fully captured). PivotTable (deep: 14 sub-states captured). Sort / Filter / Find&Replace / ConditionalFormatting / DataValidation / Print dialogs **all missing.** |
| **Chart editor (Dashboard-scoped)** | **Partial.** Type-and-data + Chart-style captured; 6 dropdown placeholders (AddSeriesAction, ChartTitleDropdown, DataSourceDropdown, HorizontalAxisDropdown, ModifyRangeDialog, SortByDropdown, VerticalAxisDropdown) are **empty dirs**. |
| **Chart subtype renders** | **0 in v2** (10 family flyouts captured; 38 inserted-chart renders deferred — `_raw/v1/` has PNG-only). |
| **Home-page family** | **6/6 captured** (WPSHome + Starred/Shared/Received/CreateMenu/Upload; Upload dir empty). DocsHome ✓, SlidesHome ✓, SheetsHome → **N/A** (confirmed not implemented on this account). AppsHome/DriveHome dirs empty. |
| **Cell entry / formula bar states** | **Missing in v2.** Only legacy PNG-only captures in `_raw/v1/components/FormulaBar/`. |
| **Print, version history, file menu, account/settings** | **Missing.** Not yet crawled — these branch off the hamburger menu / file menu / profile avatar. |

**Headline gap:** the captures get us to a high-fidelity *shell-and-ribbon* clone but cannot yet drive a full editing/formatting/printing/sharing/data-analysis clone without 30+ more state captures.

---

## P0 Must-Recapture List (Critical for clone)

These are features routinely visible/usable in the reference that we do not have artifact-complete captures for. They block the clone from looking real beyond first impression.

| Rank | Feature | Why it's P0 | Where to capture |
|---|---|---|---|
| 1 | **Cell editing states** (idle / hover / selected / editing / formula entry / error) | Every cell ever rendered needs these; no clone is convincing without them | Click in a cell, type a value, type `=`, type `=A1/0` → 4 states. Add hover state. |
| 2 | **FormulaBar states** (empty / value-shown / formula-shown / formula-editing / Name-Box dropdown) | The bar is the single most-looked-at chrome element; v1 has only PNGs | Select cells of each type; click Name Box dropdown |
| 3 | **Ribbon.Home critical dropdowns** (FontFamily, FontSize, FillColor, TextColor, Border, Alignment, Freeze, ConditionalFormat, Sort&Filter, Find) | These are the everyday formatting verbs. Currently *empty placeholder dirs* exist; misleading | Click each chevron on the Home ribbon |
| 4 | **Sort dialog** (Data > Sort, multi-column) | Core data operation; entirely missing | Data > Sort with multi-column expanded |
| 5 | **Filter / AutoFilter dropdown** (Data > Filter, column filter chooser) | Core data operation; entirely missing | Data > Filter, then click column filter arrow |
| 6 | **Find & Replace dialog** (Ctrl+H) | Universal expectation, entirely missing | Ctrl+F → Replace tab |
| 7 | **Conditional Formatting rules manager** (Data > Conditional Formatting → New Rule, types: data bar, color scale, icon set, top/bottom, duplicate, custom formula) | Highly visible feature; whole branch missing | Data > Conditional Formatting > each type + rules manager |
| 8 | **Data Validation dialog** (Data > Data Validation, list/number/date/custom) | Common business use; missing | Data > Data Validation, each criterion |
| 9 | **ChartEditor dropdowns** (DataSource, HorizontalAxis, VerticalAxis, SortBy, ChartTitle, AddSeries, ModifyRangeDialog) | Directory shells exist but are **empty** — same misleading state as Home dropdowns | Open chart editor, click each control |
| 10 | **Chart subtype inserted renders** (38 total across 10 families) | Pixel-perfect chart rendering is downstream of these; v1 has PNG-only | Pick each subtype → screenshot inserted chart with full artifact set |
| 11 | **Status bar view-mode toggles + zoom slider** | Visible in every screenshot; dir exists but only zoom-dropdown captured | Click each view-mode icon; drag zoom slider |
| 12 | **Hamburger / File menu deep crawl** (New, Open, Save as, Print, Version history, Export, Share submenu, Templates) | Captured the menu-open state only; the items it leads to are uncrawled | Step through each File / hamburger menu item |
| 13 | **Chart context menu** (right-click on inserted chart) | Last missing context menu | Insert chart, right-click |
| 14 | **Insert ribbon dropdowns** (PivotTable, Cell, Row & Column, Checkbox, Drop-Down List, Picture, Symbol, Document watermark) | Insert/Cell, Insert/Checkbox, Insert/RowColumn have **`*_dropdown_*` non-standard artifact triples** (no `ax-tree.yaml`, no full meta.json). Others are empty. Re-capture to the standard 5-artifact set. |
| 15 | **Insert > Function dialog (fx)** | The function-picker is the gateway to most formula work; not captured | Click `fx` in formula bar |

---

## Inventory of what IS captured

Counts derived from filesystem walk: **55 second-level state dirs**, **82 `meta.json` files** (the deeper count is from sub-states like `PivotTableDialog/variations/*/`).

### Screens (15 dirs)

| Screen | States captured | Artifact-complete? |
|---|---|---|
| `WPSHome` | populated | ✓ |
| `WPSHome_Starred` | empty | ✓ |
| `WPSHome_Shared` | empty | ✓ |
| `WPSHome_Received` | empty | ✓ |
| `WPSHome_CreateMenu` | open | ✓ |
| `WPSHome_Upload` | — | ✗ empty dir |
| `DocsHome` | default | ✓ |
| `SlidesHome` | default | ✓ |
| `SheetsHome` | empty | **N/A — does not exist on this account** (confirmed via meta.json) |
| `DriveHome` | — | ✗ empty dir |
| `AppsHome` | — | ✗ empty dir |
| `SpreadsheetWithData` | populated (Home tab) | ✓, seed data documented |
| `Dashboard` | empty / populated / BarChart config | ✓ (out-of-scope but captured) |
| `ChartEditor` | TypeAndData, ChartStyle (+ 2 sub-expansions), ChartTypeDropdown | ✓ (3 nodes); **7 sibling dirs empty** |
| `FormatCellsDialog` | Number (+ inner dropdown), Cell, Text | ✓ (all 3 WPS tabs present); **5 sibling dirs empty** (correspond to Excel tabs that don't exist in WPS) |
| `PivotTableDialog` | create, configured, display, with-fields + 14 variations (calculated-field-dialog, calculated-field-form, column-add-picker, filter-add-picker, right-click-menu, row-add-picker, row-col-value, row-filter-dropdown, row-only, show-as-submenu, summarize-by-submenu, value-add-picker, value-options-menu, plus partial: collapse-expand, data-source-picker, filter-status, row-col, sort-row) + drag/field-to-filter sub-states | ✓ deepest single feature in the capture |

### Components

**Ribbon tabs (7/7):** Home, Insert, Data, Formulas, Collaboration, View, Efficiency — all artifact-complete with `meta.json` + `ax-tree.yaml` + `ocr.txt`.

**Ribbon dropdowns:**

| Tab | Captured (full artifact set) | Captured (non-standard) | Empty placeholder dirs |
|---|---|---|---|
| Home | Format, Merge, Wrap, NumberFormat (4) | — | Border, FontFamily, FontSize, FillColor, TextColor, Alignment, Freeze (7) |
| Insert | — | Cell, Checkbox, RowColumn (3, with `*_dropdown_*.{html,json,png}` triples — missing ax-tree, ocr) | DropDownList (partial: only PNG), Picture, Symbol, Dashboard, DocumentWatermark (5 empty) |
| Data | — | — | **0 dropdowns captured — entire tab's flyouts deferred** |
| Formulas | RecentlyUsed, Financial, Logical, Text, DateAndTime, LookupAndReference, MathAndTrig, Statistical, Engineering, Information, Database, CrossTableReference (12) | — | — |
| Collaboration | — | — | **0** |
| View | — | — | **0** |
| Efficiency | — | — | **0** |

> Note: Formulas dropdowns use a non-standard but coherent set (`data.json`, `outerHTML.html`, `screenshot.png`, `snapshot.yml`, `meta.json`) — not the `dom.html` + `ax-tree.yaml` convention used elsewhere. Functional for reproducing function lists.

**ChartTypePicker flyouts (10/10):** Column, Line, Pie, Bar, Area, Scatter, Stock, Radar, Combo, Sparkline. All have `meta.json` + screenshots. **Subtype-inserted renders (~38) NOT captured in v2**; PNG-only in `_raw/v1/components/Charts/`.

**ContextMenus (5/6):** Cell, Range, ColumnHeader, RowHeader, SheetTab — all artifact-complete. Chart context menu **deferred**.

**AppChrome (3/?):** HamburgerMenu, EditModeMenu, ShareDialog captured. The `AppChrome/WorkbookTitleMenu` dir exists in the tree (visible in component dir list) but is **empty**. Profile avatar menu, notifications bell, cloud-sync indicator: not captured.

**StatusBar (3/4):** range-selected ✓, sheet-list-menu ✓, zoom-dropdown ✓. `view-modes/`, `idle/` dirs exist but are **empty**.

**CellGrid:** 18 leaf dirs under `drag/{column-resize,row-resize,fill-handle,range-move}/*`. Only **1** has artifacts (`range-move/drag-cursor/`). The other 17 are empty placeholders. Plus `range-move/during-drag/` and `range-move/after-drop/` partial (no meta.json visible at those paths).

---

## Canonical feature inventory vs. captures

Legend: ✓ full | 🟡 partial / shell-only / non-standard artifacts | ✗ not captured | N/A confirmed absent in reference

### 1. File management

| Feature | Captured | Reference | Severity |
|---|---|---|---|
| New (blank workbook) | 🟡 | `screens/WPSHome_CreateMenu/` shows the menu; opens new doc in new tab (uncrawled) | P0 |
| Open existing file | ✓ | flow documented in `flows.md`; WPSHome Recent list | P1 |
| Save | ✗ | autosave indicator visible in shell but no state captured | P0 |
| Save As / Rename | ✗ | reachable from hamburger; uncrawled | P0 |
| Print preview | ✗ | mentioned as deferred in `capture-checklist.yaml` | P0 |
| Print dialog (page setup, margins, orientation, scaling, headers/footers, print area, repeat rows) | ✗ | — | P0 |
| Share | ✓ | `components/AppChrome/ShareDialog/` | P0 |
| Version history | ✗ | Collaboration ribbon has "History Record" (per `ocr.txt`) but dropdown not crawled | P1 |
| Export (PDF, Picture, DBSheet) | 🟡 | Efficiency tab shows the labels in ribbon capture; dropdowns not crawled | P1 |
| Templates | ✗ | Create-File menu hints at it; not followed | P2 |

### 2. Editing (clipboard, undo, search)

| Feature | Captured | Reference | Severity |
|---|---|---|---|
| Cut / Copy / Paste | 🟡 | items present in `ContextMenus/Cell` and `ContextMenus/Range` ax-trees | P0 |
| Paste Special | ✗ | submenu deferred per checklist | P1 |
| Undo / Redo | 🟡 | toolbar icons visible in `Ribbon.Home/ax-tree.yaml`; no isolated state | P1 |
| Find | ✗ | "Find" exists on Home ribbon per deferred list; dialog not captured | P0 |
| Replace | ✗ | — | P0 |
| Find next / nav | ✗ | — | P1 |
| Spell check | ✗ | not surfaced in any capture | P2 |
| Clear / Clear Formats | 🟡 | likely in cell context menu (need to verify by re-reading menu items) | P1 |

### 3. Cell formatting (direct ribbon controls)

| Feature | Captured | Reference | Severity |
|---|---|---|---|
| Font family chevron | ✗ | `components/Ribbon/Home/dropdowns/FontFamily/` **empty placeholder** | P0 |
| Font size chevron | ✗ | `…/FontSize/` **empty placeholder** | P0 |
| Bold / Italic / Underline / Strikethrough | 🟡 | buttons visible in Home ribbon ax-tree, no per-button state | P1 |
| Font color picker | ✗ | `…/TextColor/` **empty placeholder** | P0 |
| Fill color picker | ✗ | `…/FillColor/` **empty placeholder** | P0 |
| Borders picker | ✗ | `…/Border/` **empty placeholder** | P0 |
| Alignment (H/V) | ✗ | `…/Alignment/` **empty placeholder** | P0 |
| Wrap text | ✓ | `components/Ribbon/Home/dropdowns/Wrap/` | P1 |
| Merge cells | ✓ | `…/Merge/` | P1 |
| Format Cells dialog — Number tab | ✓ | `screens/FormatCellsDialog/Number/` + inner `dropdown/` | P0 |
| Format Cells dialog — Cell tab (Fill+Border, WPS-specific) | ✓ | `screens/FormatCellsDialog/Cell/` | P0 |
| Format Cells dialog — Text tab (WPS-specific) | ✓ | `screens/FormatCellsDialog/Text/` | P0 |
| Format Cells dialog — Alignment / Font / Border / Fill / Protection tabs | **N/A** | WPS' Format Cells has only 3 tabs (Number / Cell / Text). The empty dirs `screens/FormatCellsDialog/{Alignment,Border,Fill,Font,Protection}/` reflect Excel convention, **NOT** WPS reality. **Delete these placeholder dirs.** | — |
| Conditional Formatting rules manager | ✗ | Data ribbon has "Conditional Formatting" per `Data/ocr.txt`; dropdown + dialog not captured | P0 |
| CF — Data Bars / Color Scales / Icon Sets / Top-Bottom / Duplicate / Custom Formula | ✗ | — | P0 |

### 4. Number formats (FormatCellsDialog.Number tab — covered)

| Format | Captured | Reference |
|---|---|---|
| General / Number / Currency / Accounting / Date / Time / Percentage / Fraction / Scientific / Text / Special / Custom | ✓ | Listed explicitly in `state-graph.json` for `FormatCellsDialog.Number.dropdown.options[]`. Visible in dropdown screenshot. |

P0 dropdown-state captured. Per-format detail panes (e.g., decimals / currency symbol pickers) **not captured per-format** — only the dropdown listing.

### 5. Cell entry behaviour

| Feature | Captured | Reference | Severity |
|---|---|---|---|
| Typing text value (idle → editing → committed) | ✗ | only PNG in `_raw/v1/`; no v2 capture | P0 |
| Typing formula (with `=` in formula bar) | ✗ | same | P0 |
| Multi-line entry (Alt+Enter) | ✗ | — | P1 |
| In-cell autocomplete | ✗ | — | P2 |
| Formula tooltip / signature popover | ✗ | — | P1 |
| Error values (#REF!, #DIV/0!, #N/A) | ✗ | listed as deferred in `capture-checklist.yaml` | P1 |

### 6. Rows & columns

| Feature | Captured | Reference | Severity |
|---|---|---|---|
| Insert row / column | 🟡 | items live in ColumnHeader/RowHeader context menus (captured) + Insert ribbon RowColumn dropdown (non-standard capture) | P0 |
| Delete row / column | 🟡 | in ColumnHeader/RowHeader context menus | P0 |
| Hide / Unhide row, column | 🟡 | in same context menus | P1 |
| Resize manual (drag) | ✗ | `CellGrid/drag/column-resize/*` 3 dirs **all empty**, same for row-resize | P0 |
| Auto-fit | 🟡 | typically double-click boundary; not isolated | P1 |
| Group / Ungroup | ✗ | Data ribbon has "Group" per OCR; dropdown not crawled | P1 |
| Freeze panes | ✗ | `Ribbon/Home/dropdowns/Freeze/` **empty placeholder**; View has "Freeze Panes" too | P0 |

### 7. Sheet management

| Feature | Captured | Reference | Severity |
|---|---|---|---|
| Add sheet (+) | 🟡 | sheet tabs visible in `SpreadsheetWithData`; `StatusBar.sheet-list-menu` ✓ | P0 |
| Rename / Delete / Move-Copy / Color tab / Hide / Protect sheet | 🟡 | all present as items in `ContextMenu.SheetTab` (captured) — but individual sub-dialogs not crawled | P1 |
| Protect sheet dialog | ✗ | Collaboration ribbon has "Protect Ranges" per OCR; dialog not captured | P1 |

### 8. Data (Data ribbon)

The Data ribbon's full label list (per ribbon OCR): *Data Import, PivotTable, Filter, Sort, Text to Number, Conditional Formatting, Data Validation, Duplicates, Text to Columns, Smart Fill, Group, Split Sheet, Merge Sheets*.

| Feature | Captured | Severity |
|---|---|---|
| Sort dialog | ✗ | P0 |
| Filter / AutoFilter dropdowns | ✗ | P0 |
| Advanced Filter | ✗ | P1 |
| Remove Duplicates dialog | ✗ | P0 |
| Data Validation dialog (list / number / date / custom) | ✗ | P0 |
| Text to Columns | ✗ | P1 |
| Text to Number | ✗ | P1 |
| Smart Fill | ✗ | P2 (WPS-specific) |
| Group / Outline | ✗ | P1 |
| Split Sheet / Merge Sheets | ✗ | P2 |
| Data Import | ✗ | P1 |
| Conditional Formatting | ✗ | P0 (also called out above) |

**Severity for this whole section is high — the entire ribbon's dropdowns are zero-captured.**

### 9. Formulas (Formulas ribbon)

Per ribbon OCR: *Recently Used, Financial, Logical, Text, Date & Time, Lookup & Reference, Math & Trig, Statistical, Engineering, Information, Database, Name Manager, Recalculate, Calculation Options, Cross-Table Reference, Locate Referenced Cell.*

| Feature | Captured | Severity |
|---|---|---|
| Function library — 11 category dropdowns (Recently Used + 9 categories + Database + CrossTableReference) | ✓ all 12 (non-standard artifact format, but full list visible in screenshots/snapshot.yml) | — |
| `fx` Insert Function dialog | ✗ | P0 |
| AutoSum dropdown | ✗ | P1 |
| Name Manager | ✗ | P1 |
| Define Name dialog | ✗ | P1 |
| Trace Precedents / Dependents | ✗ | P2 |
| Show Formulas toggle | ✗ | P2 |
| Error Checking | ✗ | P2 |
| Iterative calc / Calculation Options | ✗ | P2 (button visible) |
| Locate Referenced Cell | ✗ | P2 |
| Recalculate | ✗ | P2 |

### 10. PivotTable

**Deepest captured area in the reference.** PivotTable has a dedicated builder spec at `screens/PivotTableDialog/PIVOT_BUILDER_INVENTORY.md`.

| Feature | Captured |
|---|---|
| Create PivotTable dialog | ✓ `PivotTableDialog/create/` |
| Configured (empty) pivot + Fields panel | ✓ `…/configured/` |
| With fields checked | ✓ `…/with-fields/` |
| Display tab (Theme, Totals, Layout, Item Labels, More Settings) | ✓ `…/display/` |
| Row-add / Column-add / Value-add / Filter-add pickers | ✓ all 4 in `…/variations/` |
| Calculated field dialog + form | ✓ both states |
| Summarize-by / Show-as submenus | ✓ both |
| Value options menu | ✓ |
| Row filter dropdown | ✓ |
| Right-click pivot menu | ✓ |
| Drag field to filter zone (idle, during, after) | ✓ 3 sub-states |
| Slicers, PivotChart | ✗ — not present or not yet explored | P2 |
| Refresh / data-source change | 🟡 `data-source-picker/` dir exists, status unclear | P2 |

### 11. Charts

| Feature | Captured | Severity |
|---|---|---|
| 10 chart-family flyouts | ✓ all 10 (`components/ChartTypePicker/flyouts/`) | — |
| 38 chart-subtype renders (Column×3, Line×6, Pie×4, Bar×3, Area×3, Scatter×6, Stock×4, Radar×3, Combo×3, Sparkline×3) | ✗ in v2; PNG-only in `_raw/v1/components/Charts/` | P1 |
| ChartEditor (Dashboard-scoped) Type-and-data tab | ✓ | — |
| ChartEditor Chart-style tab | ✓ | — |
| ChartEditor ChartTypeDropdown | ✓ | — |
| ChartEditor ThemeColor / ChartElements_expanded / SeriesColor_expanded | ✓ (3 sub-states) | — |
| ChartEditor — DataSourceDropdown, HorizontalAxisDropdown, VerticalAxisDropdown, SortByDropdown, ChartTitleDropdown, AddSeriesAction, ModifyRangeDialog | ✗ **all 7 are empty placeholder dirs** | P0 |
| Chart context menu (right-click chart) | ✗ | P1 |
| Chart elements toggle (data labels, legend, axis titles, gridlines, trendlines) | 🟡 listed in `ChartStyle.ChartElements_expanded` ax-tree | P1 |
| In-worksheet chart side-toolbar (data/edit/paint/settings 4-icon strip) | ✗ deferred per `state-graph.json` | P1 |

### 12. Drawing & objects (Insert)

| Feature | Captured | Severity |
|---|---|---|
| Picture | 🟡 `Insert/dropdowns/Picture/` empty | P1 |
| Shape | ✗ not in the Insert OCR — verify if available | P2 |
| Icon / SmartArt | ✗ likely absent | P2 |
| Symbol | 🟡 `Insert/dropdowns/Symbol/` empty | P2 |
| Equation | ✗ likely absent | P2 |
| Checkbox | 🟡 `Insert/dropdowns/Checkbox/` non-standard artifacts | P1 |
| Drop-Down List | 🟡 `Insert/dropdowns/DropDownList/` PNG-only | P1 |
| Comment | 🟡 visible label in Insert ribbon; not isolated | P1 |
| Note | ✗ | P2 |
| Hyperlink | ✗ "Link" present per Insert OCR | P1 |
| Local Files | ✗ Insert OCR label; dropdown not crawled | P2 |
| Document watermark | 🟡 `Insert/dropdowns/DocumentWatermark/` empty | P2 |

### 13. View ribbon

Per OCR: *Eye Protection Mode, Highlight Row & Column, Freeze Panes, Full Screen, Zoom, Gridlines, Headings, Interlaced Mark.*

| Feature | Captured | Severity |
|---|---|---|
| Page Layout / Page Break preview / Normal | ✗ not exposed as named items in this WPS build — verify | P1 |
| Gridlines toggle | 🟡 button visible in `Ribbon.View/ax-tree.yaml`; state not isolated | P1 |
| Headings toggle | 🟡 same | P1 |
| Formula bar toggle | ✗ not visible — verify | P2 |
| Zoom slider + dropdown | ✓ `components/StatusBar/zoom-dropdown/` | — |
| Eye Protection / Highlight Row & Column / Interlaced Mark | 🟡 buttons in ribbon capture; per-toggle state not captured | P2 |
| Full Screen | 🟡 button visible | P2 |
| New Window / Switch Windows / Arrangement | ✗ — verify presence | P2 |

### 14. Collaboration ribbon

Per OCR: *Comment, Protect Ranges, History Record, Connect Collection Form.*

| Feature | Captured | Severity |
|---|---|---|
| Share dialog | ✓ `components/AppChrome/ShareDialog/` | — |
| Comments / Replies / Mentions | 🟡 button visible; comment-thread UI not captured | P0 |
| Protect Ranges dialog | ✗ | P1 |
| History Record / Version history | ✗ | P1 |
| Connect Collection Form | ✗ (WPS-specific) | P2 |
| Co-authoring presence indicators | ✗ likely absent (single-user account) | P2 |
| Track changes | ✗ — verify | P2 |

### 15. Print

| Feature | Captured | Severity |
|---|---|---|
| Print preview screen | ✗ | P0 |
| Page setup (margins, orientation, paper size, scaling) | ✗ | P0 |
| Headers / footers editor | ✗ | P1 |
| Print area definition | ✗ | P1 |
| Repeat rows / columns | ✗ | P1 |

### 16. Protection

| Feature | Captured | Severity |
|---|---|---|
| Protect sheet | ✗ | P1 |
| Protect workbook | ✗ | P2 |
| Allow ranges (Collaboration ribbon "Protect Ranges") | ✗ | P1 |
| Lock cells / Hide formulas | ✗ no Protection tab in WPS Format Cells dialog (confirmed N/A) | N/A |

### 17. WPS-specific Efficiency ribbon

Per OCR: *Optimize File Size, Export as PDF, Export as Picture, Export as DBSheet, Automated process, Advanced Development, Shortcuts.*

| Feature | Captured | Severity |
|---|---|---|
| Export as PDF / Picture / DBSheet | 🟡 buttons visible; per-dropdown state not captured | P1 |
| Optimize File Size | ✗ | P2 |
| Automated process (RPA) | ✗ (WPS-specific) | P2 |
| Advanced Development | ✗ (WPS-specific) | P2 |
| Shortcuts cheat sheet | ✗ | P2 |
| AI features | ✗ — verify presence (was mentioned in canonical inventory but not in this account's OCR) | P2 |

### 18. Macros & developer

| Feature | Captured | Severity |
|---|---|---|
| VBA editor | ✗ likely absent in web | N/A |
| Macros recorder | ✗ likely absent in web | N/A |
| Add-ins | ✗ likely absent | N/A |

> The "Advanced Development" Efficiency button may map to this conceptually, but no capture exists.

### 19. Settings / Account

| Feature | Captured | Severity |
|---|---|---|
| Account / Profile menu (avatar top-right) | ✗ deferred per checklist | P1 |
| Preferences / Settings dialog | ✗ | P1 |
| Language switch | ✗ | P2 |
| Theme | ✗ | P2 |
| Keyboard shortcuts panel | ✗ (`Shortcuts` button visible in Efficiency) | P2 |
| Notifications bell | ✗ deferred per checklist | P2 |
| Cloud-sync indicator | ✗ deferred per checklist | P1 |

---

## Confirmed N/A (do NOT mark as missing)

The reference is the source of truth. The following are explicitly **not present in this WPS account / build** — no recapture possible:

| Item | Evidence |
|---|---|
| `SheetsHome` filtered launch page (symmetric to `/launch/docs`) | `screens/SheetsHome/meta.json` — left-nav lacks a "Sheets" item; `/launch/sheet` renders empty. India / personal-plan build. |
| Format Cells tabs: Alignment / Font / Border / Fill / Protection | WPS consolidates Fill + Border into a single "Cell" tab (captured), and has no Protection tab. Confirmed via `screens/FormatCellsDialog/Cell/ax-tree.yaml`. **The empty placeholder dirs for these are misleading — recommend deleting.** |
| VBA / Macro recorder | Web build doesn't expose them; replaced by "Automated process" + "Advanced Development" in Efficiency. |
| AppsHome / DriveHome as Sheets concerns | Out of Sheets scope; placeholder dirs are empty by design. |

---

## Misleading placeholder dirs (housekeeping)

These directories exist but contain no artifacts, creating a false impression of coverage. Either capture them or delete to keep the inventory honest:

```
components/Ribbon/Home/dropdowns/{Alignment,Border,FillColor,FontFamily,FontSize,Freeze,TextColor}/
components/Ribbon/Insert/dropdowns/{Dashboard,DocumentWatermark,Picture,Symbol}/
components/Ribbon/Insert/dropdowns/DropDownList/      ← has only one PNG, no meta/dom/ax
components/AppChrome/WorkbookTitleMenu/
components/StatusBar/{idle,view-modes}/
components/CellGrid/drag/column-resize/{after-resize,boundary-hover,during-resize}/
components/CellGrid/drag/row-resize/{after-resize,boundary-hover,during-resize}/
components/CellGrid/drag/fill-handle/{after-fill,during-fill,fill-handle-visible}/
components/CellGrid/drag/range-move/{after-drop,during-drag}/   ← exist on disk, no meta.json
screens/AppsHome/   screens/DriveHome/   screens/WPSHome_Upload/
screens/ChartEditor/{AddSeriesAction,ChartTitleDropdown,DataSourceDropdown,HorizontalAxisDropdown,ModifyRangeDialog,SortByDropdown,VerticalAxisDropdown}/
screens/FormatCellsDialog/{Alignment,Border,Fill,Font,Protection}/   ← N/A in WPS, delete
screens/PivotTableDialog/variations/{collapse-expand,data-source-picker,filter-status,row-col,sort-row}/   ← verify partial vs empty
```

---

## Non-standard artifact sets (works but doesn't match contract)

The discovery contract specifies a 5-artifact set per state: `screenshot.png`, `ax-tree.yaml`, `dom.html`, `ocr.txt`, `meta.json`.

| Location | Actual artifact set | Note |
|---|---|---|
| `components/Ribbon/Formulas/dropdowns/*/` (12 dirs) | `meta.json` + `data.json` + `outerHTML.html` + `screenshot.png` + `snapshot.yml` | All 12 function-category dropdowns. Coherent and complete in their own format; consider re-emitting in the contract format for consistency. |
| `components/Ribbon/Insert/dropdowns/{Cell,Checkbox,RowColumn}/` | `<name>_dropdown_meta.json` + `<name>_dropdown_dom.html` + `<name>_dropdown_open.png` | Missing `ax-tree.yaml` and `ocr.txt`. Rename to convention + add missing artifacts. |
| `components/Ribbon/Insert/dropdowns/DropDownList/` | only `dropdownlist_dropdown_open.png` | Single screenshot, no other artifacts. Re-capture. |
| Most ribbon-tab captures | missing `ocr.txt` in some sub-states | Spot-check and fill where useful. |

---

## P1 / P2 recap (after P0 list above)

**P1 — important for a polished clone:**

- Chart subtype-inserted renders (38)
- Print preview screen + Page Setup
- AppChrome `WorkbookTitleMenu` + profile avatar menu
- Insert > Comment, Hyperlink, Picture, Symbol full dropdowns
- View ribbon: Gridlines/Headings toggle isolated states
- Collaboration: Protect Ranges dialog, History Record panel
- Formulas: `fx` Insert Function dialog, Name Manager, AutoSum
- Group / Ungroup (Data ribbon)
- Text to Columns / Text to Number dialogs
- ChartEditor → chart-on-canvas side-toolbar (data/edit/paint/settings 4-icon strip)
- Cell error-value rendering

**P2 — nice-to-have / edge:**

- AI features (verify presence)
- "Smart Fill" / "Split Sheet" / "Merge Sheets" / "Connect Collection Form" (WPS-specific)
- Optimize File Size
- Language switch / Theme / Notifications / Cloud-sync indicator
- New Window / Switch Windows
- Spell check
- Calculation options, iterative calc, error checking, show formulas
- Slicers / PivotChart
- Templates panel deep crawl

---

## Re-capture batch plan (suggested order)

To convert the current shell-and-ribbon coverage into a full-clone reference with the minimum number of focused sessions:

1. **Home ribbon dropdowns sweep** (~10 states): click every chevron on the Home tab.
2. **Data ribbon dropdowns sweep** (~10 states): every chevron on Data + Sort dialog + Filter dropdown + Data Validation + Conditional Formatting rules.
3. **Cell editing state matrix** (~12 states): for one text cell, one number cell, one date cell, one formula cell, one error cell: capture idle, hover, selected, editing, formula-entry.
4. **Find/Replace + fx Function dialog** (~3 states).
5. **Print preview + Page Setup tabs** (~6 states).
6. **ChartEditor empty-dir sweep** (~7 states): each dropdown that has a placeholder dir.
7. **Hamburger / File menu deep crawl** (~10 states): every item the menu opens.
8. **Insert ribbon dropdowns + Comment / Hyperlink dialogs** (~10 states).
9. **View / Collaboration / Efficiency dropdown sweeps** (~15 states combined).
10. **Chart subtype-inserted renders** (~38 states): each chart subtype, inserted with the seed data, captured with the side-toolbar visible.

Estimated total: **~120 additional states** to reach full coverage. The existing **~82 states** therefore represent roughly **40%** of the surface area of WPS Sheets needed for a high-fidelity clone, with the captured portion heavily weighted toward shell + Pivot + Format Cells.

---

## How to read the existing artifacts

- Per-state directories follow `kind: {screen,ribbon-tab,dropdown,dialog,dialog-tab,menu,context-menu,flyout,status,expanded-section}` (see meta.json `kind` field).
- For state DOM, prefer `ax-tree.yaml` (clean roles + labels). Many `dom.html` files are 0 bytes by design — only `ax-tree.yaml` is authoritative for structure.
- `ocr.txt` is the fastest way to enumerate ribbon labels.
- `state-graph.json` is the canonical nav map and lists `deferred.*` keys per-area.
- `flows.md` narrates 5 + flows through the captured graph.
- `_raw/v1/` is a previous PNG-only pass — useful for visual reference but not for structure.

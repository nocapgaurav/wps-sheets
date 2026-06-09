# WPS Sheets — Ribbon Inventory

Blueprint for building the Ribbon component in the clone.

> **Note on sources**: All `dom.html` files in the capture set are empty (0 bytes). Inventory below is derived from `ax-tree.yaml` (Playwright accessibility tree) cross-checked against `ocr.txt` for each tab. Refs (e.g. `ref=e8`) are Playwright accessibility-tree handles, useful for re-discovery / dropdown capture targeting. Positional ordering in tables = top-to-bottom order in the ax-tree, which mirrors visual left-to-right ribbon order. Tab-bar refs `e51` through `e63` confirm the 7 tabs are stable across all captures.

---

## 1. Global chrome (identical on every tab)

These elements live **outside** the tab-switched content area but inside the ribbon header. They appear in every capture and must be implemented once.

### Top app-bar (above tab strip)

| Slot | Role | Ref | Notes |
|---|---|---|---|
| Left icon 1 | button (icon-only) | e8 | WPS logo / app menu |
| Left icon 2 | button (icon-only) | e15 | likely Save / Menu |
| Left icon 3 | button (icon-only) | e23 | likely File menu |
| Workbook title | text | e30 | "Workbook(3)" |
| Title chevron | button (icon-only) | e32 | title-menu dropdown |
| Title action | button (icon-only) | e40 | recent-files / nav |
| Center-disabled | button [disabled] (icon-only) | e65 | likely Back/Forward arrow |
| Center action | button (icon-only) | e70 | secondary nav arrow |
| Right icon | button (icon-only) | e77 | sidebar / panel toggle |
| **Share** | button (icon + label) | e83 | green Share CTA |
| **Edit Mode** | split-button (icon + label + chevron) | e94 / e103 | mode switcher — has dropdown |
| Avatar slot | generic with img | e107 | user avatar |

### Tab strip (the 7 ribbon tabs)

| Tab | Ref | Label |
|---|---|---|
| Home | e51 | "Home" |
| Insert | e53 | "Insert" |
| Data | e55 | "Data" |
| Formulas | e57 | "Formulas" |
| Collaboration | e59 | "Collaboration" |
| View | e61 | "View" |
| Efficiency | e63 | "Efficiency" |

### Below-ribbon strip (formula bar + status bar — also constant)

- Name-box textbox (`E11`) at `e527`
- Formula bar buttons `e532`/`e539` (fx / cancel-confirm)
- Sheet tabs strip (`e616`, `e630` "Sheet1", `e638`, `e646`)
- Status-bar zoom controls: `e677` (−), `e682` ("100%"), `e686` (+), plus `e708`/`e717`/`e728` (view-mode switchers)

These should be built as **separate components** (`AppBar`, `TabStrip`, `FormulaBar`, `SheetTabs`, `StatusBar`) — *not* re-rendered per tab.

---

## 2. Per-tab inventory

Legend: **Label** = visible text (blank if icon-only). **Drop** = ✓ if the control has a trailing chevron / is a `combobox` (split button or pure dropdown). **Ref** = ax-tree handle (lookup in capture). **Pos** = left-to-right index within the tab content area.

### 2.1 Home tab

Source: `Home/ax-tree.yaml`. Buttons grouped into 16 `group` containers (visual section dividers).

| Pos | Section | Label | Drop | Type | Ref | Notes |
|---|---|---|---|---|---|---|
| 1 | Undo group | — | | button [disabled] icon | e118 | Undo (greyed when stack empty) |
| 2 | Undo group | — | | button [disabled] icon | e125 | Redo (greyed) |
| 3 | Paint group | — | | button icon | e133 | Format painter |
| 4 | Paint group | — | | button icon | e140 | Clear formatting (?) |
| 5 | Font family | 宋体 | ✓ | combobox display | e148/e151 | **FontFamily dropdown** (currently 宋体 / SimSun) |
| 6 | Font size | 11 | ✓ | button + chevron | e156/e160 | **FontSize dropdown** |
| 7 | Font-size step | — | | button icon | e165 | Increase font size |
| 8 | Font-size step | — | | button icon | e172 | Decrease font size |
| 9 | Format group | — | | button icon | e180 | **Bold** |
| 10 | Format group | — | | button icon | e186 | **Italic** |
| 11 | Format group | — | | button icon | e192 | **Underline** |
| 12 | Format group | — | | button icon | e198 | **Strikethrough** |
| 13 | Color group | — | ✓ | combobox (split) | e209 / e219 | **TextColor** (primary + chevron) |
| 14 | Color group | — | ✓ | combobox (split) | e227 / e233 | **FillColor** (primary + chevron) |
| 15 | Border/Format | — | ✓ | combobox (split) | e242 / e256 | **Border** picker |
| 16 | Border/Format | Format | ✓ | button | e262 / e273 | **Format** menu (cell format) |
| 17 | Align-H | — | | button icon | e279 | Align Left |
| 18 | Align-H | — | | button icon | e284 | Align Center |
| 19 | Align-H | — | | button icon | e289 | Align Right |
| 20 | Align-V | — | ✓ | button icon + chevron | e294 / e301 | Vertical align (split) |
| 21 | Merge | Merge | ✓ | combobox (split) | e308 / e318 | **Merge** dropdown |
| 22 | Wrap | Wrap | ✓ | combobox (split) | e327 / e336 | **Wrap** dropdown |
| 23 | Number format | General | ✓ | button + chevron | e344 / e348 | **NumberFormat** (currently "General") |
| 24 | Number format | — | | button icon | e352 | Currency / accounting |
| 25 | Number format | — | | button icon | e360 | Percent |
| 26 | Number format | — | | button icon | e372 | Comma / thousands |
| 27 | Decimal | — | ✓ | combobox (split) | e387 / e393 | Increase decimal (split) |
| 28 | Decimal | — | ✓ | combobox (split) | e402 / e408 | Decrease decimal (split) |
| 29 | Cond-fmt | — | ✓ | combobox (split) | e417 / e427 | Conditional formatting |
| 30 | Insert/Delete | — | ✓ | button icon + chevron | e435 / e441 | Insert rows/cols (split) |
| 31 | Insert/Delete | — | ✓ | button icon + chevron | e445 / e454 | Delete rows/cols (split) |
| 32 | Freeze | Freeze | ✓ | button + chevron | e459 / e469 | **Freeze** panes |
| 33 | Filter/Sort | — | ✓ | combobox (split) | e476 / e483 | Sort/Filter (split) |
| 34 | Find/Replace | — | ✓ | combobox (split) | e492 / e500 | Find & Replace (split) |
| — | Overflow | — | | scroll-arrow | e516 | Ribbon scroll arrow (overflow) |

**Section dividers (Home):** 16 explicit `group` containers → ~15 visible vertical separator bars.

**Total Home click-targets: ~34** (excludes the scroll arrow).

---

### 2.2 Insert tab

Source: `Insert/ax-tree.yaml`.

| Pos | Label | Drop | Type | Ref | Notes |
|---|---|---|---|---|---|
| 1 | PivotTable | ✓ | combobox (split) | e744 / e757 | Pivot dropdown |
| 2 | Cell | ✓ | button + chevron | e764 / e773 | Insert cell |
| 3 | Row & Column | ✓ | button + chevron | e778 / e789 | Row/col insert |
| 4 | Checkbox | ✓ | combobox (split) | e796 / e804 | Form control |
| 5 | Drop-Down List | ✓ | button + chevron | e811 / e821 | Data validation list |
| 6 | Picture | ✓ | button + chevron | e826 / e836 | Insert image |
| 7 | Link | | button | e841 | Hyperlink |
| 8 | Symbol | ✓ | button + chevron | e849 / e856 | Special chars |
| 9 | Local Files | | button | e862 | (nested in wrapper e860) |
| 10 | Comment | | button | e871 | Insert comment |
| 11 | Document watermark | | button | e879 | Watermark |
| 12 | Dashboard | | button | e889 | Dashboard insert |
| 13 | — | ✓ | button icon + chevron | e899 / e905 | Chart-1 (likely **Column chart**) |
| 14 | — | ✓ | button icon + chevron | e909 / e917 | Chart-2 (likely **Line chart**) |
| 15 | — | ✓ | button icon + chevron | e922 / e929 | Chart-3 (likely **Pie chart**) |
| 16 | — | ✓ | button icon + chevron | e933 / e942 | Chart-4 (likely **Bar chart**) |
| 17 | — | ✓ | button icon + chevron | e947 / e954 | Chart-5 (likely **Area chart**) |
| 18 | — | ✓ | button icon + chevron | e958 / e967 | Chart-6 (likely **Scatter chart**) |
| 19 | — | ✓ | button icon + chevron | e972 / e981 | Chart-7 (likely **Combo / Other**) |
| 20 | — | ✓ | button icon + chevron | e985 / e992 | Chart-8 |
| 21 | — | ✓ | button icon + chevron | e997 / e1005 | Chart-9 (additional chart-style picker) |
| 22 | — | ✓ | button icon + chevron | e1010 / e1017 | Chart-10 |
| — | Overflow | | scroll-arrow | e1021 | |

**Section dividers (Insert):** unlike Home, all controls live in a single `generic` (e1031) with implicit separators between logical groups (PivotTable | Cell/Row/Col | Form controls | Media | Comment/Watermark | Dashboard | Charts).

**Total Insert click-targets: ~22** (the 10 trailing icon+chevron pairs are the chart/illustration gallery).

---

### 2.3 Data tab

Source: `Data/ax-tree.yaml`.

| Pos | Label | Drop | Type | Ref | Notes |
|---|---|---|---|---|---|
| 1 | Data Import | ✓ | button + chevron | e1034 / e1044 | Import wizard |
| 2 | PivotTable | ✓ | combobox (split) | e1052 / e1065 | (also appears in Insert) |
| 3 | Filter | ✓ | combobox (split) | e1075 / e1082 | |
| 4 | Sort | ✓ | combobox (split) | e1091 / e1102 | |
| 5 | Text to Number | | button | e1109 | |
| 6 | Conditional Formatting | ✓ | button + chevron | e1121 / e1133 | (also appears in Home as icon) |
| 7 | Data Validation | | button | e1138 | |
| 8 | Duplicates | ✓ | button + chevron | e1152 / e1164 | |
| 9 | Text to Columns | | button | e1170 | |
| 10 | Smart Fill | | button | e1180 | |
| 11 | Group | ✓ | button + chevron | e1190 / e1198 | |
| 12 | Split Sheet | | button | e1203 | |
| 13 | Merge Sheets | ✓ | combobox (split) | e1217 / e1227 | |
| — | Overflow | | scroll-arrow | e1233 | |

**Section dividers (Data):** one `generic` (e1031) — implicit grouping: Import/Pivot | Filter/Sort | Cleanup tools | Validation/Duplicates | Text-to-Columns/Smart-Fill | Group/Split/Merge.

**Total Data click-targets: 13.**

---

### 2.4 Formulas tab

Source: `Formulas/ax-tree.yaml`.

| Pos | Label | Drop | Type | Ref | Notes |
|---|---|---|---|---|---|
| 1 | Recently Used | ✓ | button + chevron | e1245 / e1254 | Recent functions menu |
| 2 | Financial | ✓ | button + chevron | e1259 / e1268 | Function category |
| 3 | Logical | ✓ | button + chevron | e1273 / e1283 | |
| 4 | Text | ✓ | button + chevron | e1288 / e1295 | |
| 5 | Date & Time | ✓ | button + chevron | e1300 / e1308 | |
| 6 | Lookup & Reference | ✓ | button + chevron | e1313 / e1321 | |
| 7 | Math & Trig | ✓ | button + chevron | e1326 / e1333 | |
| 8 | Statistical | ✓ | button + chevron | e1338 / e1347 | |
| 9 | Engineering | ✓ | button + chevron | e1352 / e1362 | |
| 10 | Information | ✓ | button + chevron | e1367 / e1378 | |
| 11 | Database | ✓ | button + chevron | e1383 / e1390 | |
| 12 | Name Manager | | button | e1395 | |
| 13 | Recalculate | | button | e1406 | |
| 14 | Calculation Options | | button | e1417 | (no chevron in ax-tree — likely toggle) |
| 15 | Cross-Table Reference | ✓ | button + chevron | e1427 / e1435 | |
| 16 | Locate Referenced Cell | | button | e1440 | |
| — | Trailing icon | | button [disabled] icon | e1448 | (greyed) |
| — | Trailing icon | | button icon | e1453 | |
| — | Trailing icon | | button icon | e1459 | |

**Section dividers (Formulas):** one `generic` (e1242). Logical sections: function categories (11) | Name Manager | Recalculate/Calc Options | Reference tracing.

**Total Formulas click-targets: 16 named + 3 trailing icons = 19.**

---

### 2.5 Collaboration tab

Source: `Collaboration/ax-tree.yaml` — smallest tab.

| Pos | Label | Drop | Type | Ref | Notes |
|---|---|---|---|---|---|
| 1 | Comment | ✓ | button + chevron | e1471 / e1478 | (also appears in Insert as no-chevron) |
| 2 | Protect Ranges | ✓ | button + chevron | e1483 / e1493 | |
| 3 | History Record | ✓ | button + chevron | e1498 / e1508 | |
| 4 | Connect Collection Form | | button (text-only, no img) | e1514 | unusual — no leading icon |
| — | Overflow | | scroll-arrow | e1518 | |

**Total Collaboration click-targets: 4.**

---

### 2.6 View tab

Source: `View/ax-tree.yaml`.

| Pos | Label | Drop | Type | Ref | Notes |
|---|---|---|---|---|---|
| 1 | Eye Protection Mode | | button | e1530 | toggle (no chevron) |
| 2 | Highlight Row & Column | ✓ | combobox (split) | e1542 / e1550 | |
| 3 | Freeze Panes | ✓ | button + chevron | e1557 / e1567 | (related to Home/Freeze) |
| 4 | Full Screen | | button | e1572 | |
| 5 | Zoom | ✓ | button + chevron | e1586 / e1597 | |
| 6 | Gridlines | | **checkbox** [checked] | e1602 | role=checkbox (not button!) |
| 7 | Headings | | **checkbox** [checked] | e1608 | role=checkbox |
| 8 | Interlaced Mark | ✓ | combobox (split) | e1616 / e1626 | |
| — | Overflow | | scroll-arrow | e1632 | |

**Total View click-targets: 8** (note: 2 of them are `checkbox` not `button` — implement with `<input type="checkbox">` or `role="checkbox"`).

---

### 2.7 Efficiency tab

Source: `Efficiency/ax-tree.yaml`.

| Pos | Label | Drop | Type | Ref | Notes |
|---|---|---|---|---|---|
| 1 | Optimize File Size | | button | e1644 | |
| 2 | Export as PDF | | button | e1655 | |
| 3 | Export as Picture | | button | e1666 | |
| 4 | Export as DBSheet | ✓ | button + chevron | e1677 / e1692 | |
| 5 | Automated process | | button | e1697 | |
| 6 | Advanced Development | ✓ | button + chevron | e1707 / e1717 | |
| 7 | Shortcuts | | button | e1722 | |
| — | Overflow | | scroll-arrow | e1729 | |

**Total Efficiency click-targets: 7.**

---

## 3. Cross-tab patterns

### 3.1 Always-visible chrome (NOT tab-content)

| Control | Where | Implementation note |
|---|---|---|
| **Tab strip** (Home, Insert, Data, Formulas, Collaboration, View, Efficiency) | Top of ribbon | `<TabStrip>` — 7 buttons, active state, click switches `activeTab` state. |
| Workbook title | Top-left | Static text + dropdown chevron + secondary button |
| Undo/Redo arrows (top app-bar) | refs e65 (disabled) + e70 — actually live in the **app-bar** above the tab strip, NOT the Home ribbon | Move from `HomeRibbon` mental model to `AppBar` |
| Share | Top-right | Always rendered, green CTA |
| Edit Mode | Top-right | Always rendered split button |
| Avatar | Top-right | Always rendered |
| Formula bar | Below ribbon | Stable across tabs |
| Sheet tabs | Bottom | Stable across tabs |
| Zoom + status bar | Bottom | Stable across tabs |

> Note the **Home tab also has** disabled Undo/Redo buttons (e118/e125) at the very start of its content area. These mirror — but are NOT the same as — the app-bar Undo/Redo (refs e65/e70). The Home-ribbon pair has labels via the parent group; the app-bar pair sits to the right of "Workbook(3)". Verify visually before merging.

### 3.2 Controls that repeat across tabs

| Control | Tabs | Notes |
|---|---|---|
| **PivotTable** | Insert (pos 1), Data (pos 2) | Same primary action; share dropdown component |
| **Comment** | Insert (pos 10, no chevron), Collaboration (pos 1, ✓ chevron) | Different UX — Insert is a quick "add", Collaboration is a menu (resolve/manage). |
| **Freeze** vs **Freeze Panes** | Home (pos 32, ✓), View (pos 3, ✓) | Same feature; share dropdown content. |
| **Filter / Sort** | Home (combined pos 33, ✓), Data (separate pos 3 + 4, ✓) | Home compresses both into one split button; Data exposes them separately. |
| **Conditional Formatting** | Home (pos 29, icon-only ✓), Data (pos 6, labeled ✓) | Same menu, different presentation density. |
| **Picture / Insert Picture** | Insert (pos 6) only | Singleton |
| **Zoom** | View tab (pos 5) AND status bar (e682) | Independent surfaces hitting the same action |
| **Recalculate / Calculation Options** | Formulas only | — |

### 3.3 Component-type frequency (use to drive primitives)

| Primitive | Count across all 7 tabs | Implementation |
|---|---|---|
| Plain icon button (no label, no chevron) | ~30 (mostly Home) | `<RibbonIconButton>` |
| Labeled button (icon + text, no chevron) | ~20 | `<RibbonButton>` |
| Labeled button + chevron (menu button) | ~35 | `<RibbonMenuButton>` |
| Split button (combobox: primary + chevron) | ~20 | `<RibbonSplitButton>` — both halves clickable, chevron opens menu |
| Checkbox-style toggle | 2 (View: Gridlines, Headings) | `<RibbonCheckbox>` |
| Display dropdown (font/size combobox) | 2 | `<RibbonComboInput>` |
| Vertical group separator | ~25 | CSS `border-r` (see `ribbon-shared.ts` `separator` class) |
| Overflow scroll-arrow | 1 per tab | `RibbonScrollArrow` (already in `rl_components`) |

### 3.4 Click-target totals per tab (crawl-completeness baseline)

| Tab | Click-targets in content area | + Global chrome (~13 stable) | Total per page |
|---|---:|---:|---:|
| Home | 34 | 13 | **47** |
| Insert | 22 | 13 | **35** |
| Data | 13 | 13 | **26** |
| Formulas | 19 | 13 | **32** |
| Collaboration | 4 | 13 | **17** |
| View | 8 | 13 | **21** |
| Efficiency | 7 | 13 | **20** |
| **Total unique tab-content targets** | **107** | — | — |
| **Total unique targets across all tabs** | — | — | **120** (107 tab + 13 chrome) |

Use 107 as the denominator for "how many ribbon controls must be wireable" and 120 as the per-page max for crawl-completeness.

---

## 4. Highest-value dropdowns to capture first (per tab)

Priority criteria: (a) richest menu surface, (b) blocks the most downstream UI work, (c) appears in multiple tabs, (d) state-coupled to cell selection. Already-captured ones (in `Home/dropdowns/`) are noted.

### Home (top 5)
1. **Format** — `e262` — meta `e262/e273`. Likely full Format Cells submenu. *(already partly captured)*
2. **NumberFormat** ("General") — `e344` — General/Number/Currency/Date/Time/Percent/Fraction/Scientific/Text. *(already captured)*
3. **Border** picker — `e242/e256` — grid of border styles + colors.
4. **TextColor** / **FillColor** — `e209` & `e227` — color-picker modal pattern reused everywhere.
5. **Conditional Formatting** — `e417/e427` — large multi-pane menu (data bars, color scales, icon sets, rules).

### Insert (top 5)
1. **PivotTable** — `e744` — opens "Create PivotTable" dialog.
2. **Chart galleries** (the 10 chart split-buttons e899…e1010) — capture at least **Column**, **Line**, **Pie** dropdowns; they share a sub-chart-style grid.
3. **Picture** — `e826` — local/online/stock submenu.
4. **Symbol** — `e849` — character map.
5. **Drop-Down List** — `e811` — opens Data Validation list dialog (overlaps with Data tab Validation).

### Data (top 5)
1. **Data Import** — `e1034` — connects to file/db sources.
2. **Filter** — `e1075` — toggle + condition builder menu.
3. **Sort** — `e1091` — A→Z, Z→A, Custom Sort dialog.
4. **Conditional Formatting** — `e1121` (same component as Home's #5 — capture once, reuse).
5. **Group** — `e1190` — Group/Ungroup/Auto-outline.

### Formulas (top 5)
1. **Recently Used** — `e1245` — short list, easy to mock.
2. **Financial / Logical / Math & Trig** function-category menus (`e1259`, `e1273`, `e1326`) — they share **one** layout (scrollable list of functions); capturing 2 of them is enough to design the primitive.
3. **Lookup & Reference** — `e1313` — VLOOKUP / INDEX / MATCH etc.
4. **Name Manager** — `e1395` — opens dialog (not a popover menu).
5. **Cross-Table Reference** — `e1427` — only category-style dropdown beyond the function set; tests the "non-function" menu pattern.

### Collaboration (top 5 — only 4 controls exist, so all of them + nested menus)
1. **Comment** — `e1471` — show/hide/resolve/new submenu.
2. **Protect Ranges** — `e1483` — opens "Protect" dialog.
3. **History Record** — `e1498` — version-history panel.
4. **Connect Collection Form** — `e1514` — opens external-form connector (no chevron in ax-tree but likely opens modal).
5. *(none — tab is exhausted)*

### View (top 5)
1. **Highlight Row & Column** — `e1542` — color/style options.
2. **Freeze Panes** — `e1557` — same dropdown as Home's "Freeze"; capture once and share.
3. **Zoom** — `e1586` — preset percentages + custom dialog.
4. **Interlaced Mark** — `e1616` — color/pattern picker.
5. *(Gridlines/Headings are checkboxes, not dropdowns — capture state only.)*

### Efficiency (top 5)
1. **Export as DBSheet** — `e1677` — export-format chooser.
2. **Advanced Development** — `e1707` — macros / VBA-like submenu.
3. **Export as PDF** — `e1655` (no chevron, but opens dialog).
4. **Export as Picture** — `e1666` (dialog).
5. **Automated process** — `e1697` (dialog/wizard).

**Cross-tab dedupe note**: capturing Home's Conditional Formatting, Home's Freeze, and Insert's PivotTable simultaneously satisfies the equivalent entries in Data, View, and Data respectively. **Total unique dropdowns to capture across all tabs: ~30** (not 35).

---

## 5. Reusable components in `rl_components`

> **DO NOT clone the whole repo.** Cherry-pick the files below into `frontend/components/` and adapt. The local clone is at `/Users/kushalscaler/Desktop/rl_components/` and is current with `github.com/superover-googly/rl_components` `main`.

### 5.1 Direct hits (Excel ribbon — closest match)

| File | Lines | Why it matters |
|---|---:|---|
| `excel/components/ribbons/ribbon-shared.ts` | 148 | **Highest-value reuse.** All Tailwind class strings (ribbonWrapper, ribbonContainer, section, separator, buttonIcon, buttonMenu, splitButton, splitButtonPrimary, splitButtonMenu, buttonUndoRedoIcon, undoText, buttonLarge, dropdownFont, dropdownSize, colorButton, …). Drop in unchanged; gives correct 120px ribbon height, exact #d1d1d1 borders, #f4f4f4 hover, #d2d0ce active, Segoe UI font stack, and 1050px/768px responsive breakpoints. |
| `excel/components/ribbons/RibbonScrollArrow/RibbonScrollArrow.tsx` | 80 | **Self-contained.** Matches the overflow scroll-arrow visible at the end of every tab (refs e516, e1021, e1233, e1518, e1632, e1729). Copy as-is. |
| `excel/components/ribbons/home/HomeRibbon.tsx` | 1526 | **Over 800-line cap** — use as **reference only**, do NOT copy whole. Break apart per group (FontGroup, ClipboardGroup, FormatGroup, NumberGroup, etc.) when porting. |
| `excel/components/ribbons/insert/InsertRibbon.tsx` | 788 | Just under the cap; can be copied + adapted. |
| `excel/components/ribbons/DataRibbon/DataRibbon.tsx` | 613 | Copy + adapt. |
| `excel/components/ribbons/ViewRibbon/ViewRibbon.tsx` | 1285 | **Over 800-line cap** — split when porting. |
| `excel/components/ribbons/formulas/FormulasRibbon.tsx` | 558 | Copy + adapt — function-category dropdown shape is reusable. |
| `excel/components/ribbons/review/ReviewRibbon.tsx` | 258 | Closest cousin of our "Collaboration" tab; start here for Collaboration. |
| `excel/components/Toolbar/Toolbar.tsx` | — | Generic floating/contextual toolbar — *probably not* needed for the main ribbon, but useful for selection toolbars later. |

### 5.2 Supporting primitives

| File | Why |
|---|---|
| `ms_powerpoint/components/ui-primitive/RibbonButton.tsx` | 62-line typed `RibbonButton` with `hasDropdown`, `active`, `disabled`, `Tooltip` — **excellent starting point** for `<RibbonButton>`. |
| `ms_powerpoint/components/ui-primitive/RibbonSplitButton.tsx` | Pairs with above for split buttons. |
| `ms_powerpoint/components/ui-primitive/RibbonSeparator.tsx` | The vertical divider primitive. |
| `ms_powerpoint/components/ui-primitive/RibbonTab.tsx` | Tab-strip primitive (perfect for the 7-tab strip). |

### 5.3 Specific dropdowns already built in `excel/`

`excel/components/ribbons/insert/` already ships:
`BarChartDropdown`, `ChartsDropdown`, `ColumnChartDropdown`, `ComboChartDropdown`, `IllustrationsDropdown`, `LineChartDropdown`, `OtherChartsDropdown`, `PicturesDropdown`, `PieChartDropdown`, `PivotTableDropdown`, `ScatterChartDropdown`, `ShapesDropdown`, `StatisticalChartDropdown`, `StockImagesDialog`, `TablesDropdown`.

`excel/components/ribbons/formulas/` already ships:
`AutoSumDropdown`, `FunctionCategoryDropdown`, `MoreFunctionsDropdown`, `formulaFunctions.ts`, `functionInsertionBehavior.ts`.

→ Adopt these wholesale for the Insert and Formulas tabs respectively; they cover all 5 priority dropdowns per tab listed in §4.

### 5.4 What's NOT in `rl_components` (build fresh)

- A **WPS-specific** `EditMode` split button (the green Share + Edit Mode group is WPS-styled, not in the Microsoft-Excel-flavored library).
- The "Eye Protection Mode" view filter and "Interlaced Mark" — WPS-specific, no match in the library.
- "Connect Collection Form" — WPS-specific (Chinese WPS feature).
- "Export as DBSheet" / "Automated process" / "Advanced Development" — Efficiency tab is essentially WPS-only.

These should be built locally and tagged as candidates to upstream to `rl_components`.

---

## 6. Recommended build order

1. **Primitives first** — copy `ribbon-shared.ts` (drop the constants into a local `lib/ribbon-classes.ts`); copy `RibbonButton.tsx`, `RibbonSplitButton.tsx`, `RibbonSeparator.tsx`, `RibbonTab.tsx` from `ms_powerpoint/components/ui-primitive/`; copy `RibbonScrollArrow` from `excel/components/ribbons/`.
2. **Shell** — build `<AppBar>` (top row), `<TabStrip>` (7 tabs), `<RibbonShell>` (the 120px container) wired to `activeTab` state.
3. **Tab content stubs** — render `<HomeRibbon>`/`<InsertRibbon>`/etc. with the section structure but unwired buttons; verify the click-target counts match §3.4.
4. **Adopt Excel ribbon files** — bring in `InsertRibbon.tsx`, `DataRibbon.tsx`, `FormulasRibbon.tsx`, `ReviewRibbon.tsx` (as `CollaborationRibbon`), `ViewRibbon.tsx`. Split anything ≥ 800 lines per CLAUDE.md.
5. **Dropdowns** — capture the 30 unique high-value dropdowns (§4) via `/discover`, then port the matching `*Dropdown` files from `rl_components/excel/components/ribbons/`.
6. **WPS-specific gaps** — build Efficiency tab + EditMode split button + Eye Protection / Interlaced Mark locally.

---

## 7. Open questions for next discovery pass

- Capture the **disabled** Undo/Redo at e65/e70 with state varied (after typing a cell value) to confirm enabled appearance.
- Capture the **Edit Mode** dropdown content (`e103` chevron) — likely Edit / View / Reading-mode options.
- Capture all 10 chart split-button dropdowns under Insert (e899…e1010) to determine actual chart families.
- Capture **Calculation Options** (e1417) — ax-tree shows no chevron but it's likely a menu.
- Confirm whether "Connect Collection Form" (e1514) is a button or actually opens a panel — it has no leading icon, unusual for the WPS ribbon.

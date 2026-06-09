# COMPONENTS — WPS 365 Sheets Clone

![Status](https://img.shields.io/badge/status-active-success)
![Version](https://img.shields.io/badge/version-1.0.0-blue)
![Stack](https://img.shields.io/badge/stack-Next.js%20%2B%20FastAPI%20%2B%20SQLite-purple)

> **Executive summary** — Component hierarchy, props contracts, state coverage, and `rl_components` reuse notes for all 58 UI components in `rl-wps`. All components are new builds (no rl_components match for spreadsheet-specific UI); each section notes why and whether it is a candidate for upstream contribution. Audience: frontend engineers. Estimated read time: 14 minutes.

---

## Table of Contents
- [Component Hierarchy Tree](#component-hierarchy-tree)
- [Launcher Components](#launcher-components)
- [Editor Chrome Components](#editor-chrome-components)
- [Ribbon Components](#ribbon-components)
- [Formula Bar Components](#formula-bar-components)
- [Cell Grid Components](#cell-grid-components)
- [Status and Sheet Tab Components](#status-and-sheet-tab-components)
- [Shape Components](#shape-components)
- [Dialog and Context Menu Components](#dialog-and-context-menu-components)

---

## Component Hierarchy Tree

```mermaid
graph TD
    Home --> Sidebar
    Home --> TopBar
    Home --> HeroSection
    Home --> CreateFileSection
    Home --> QuickAccessSection
    QuickAccessSection --> FileTable

    SpreadsheetEditor --> AppChromeSheets
    AppChromeSheets --> HamburgerMenu
    SpreadsheetEditor --> RibbonTabs
    SpreadsheetEditor --> RibbonBody
    RibbonBody --> HomeRibbon & InsertRibbon & DataRibbon
    RibbonBody --> FormulasRibbon & CollaborationRibbon & ViewRibbon & EfficiencyRibbon
    HomeRibbon --> RibbonButton & RibbonDropdown & FontFamilyDropdown
    HomeRibbon --> FontSizeDropdown & FillColorPicker & TextColorPicker
    HomeRibbon --> BorderPicker & AlignmentPicker
    InsertRibbon --> ChartTypePicker --> ChartFamilyFlyout
    InsertRibbon --> ShapePicker
    SpreadsheetEditor --> ShapeRenderer
    ShapeRenderer --> ShapeResizeHandles

    SpreadsheetEditor --> FormulaBar
    FormulaBar --> NameBox & FxButton & FormulaEntry

    SpreadsheetEditor --> CellGrid
    CellGrid --> ColumnHeader & RowHeader & Cell
    CellGrid --> CellSelectionOverlay & FillHandle

    SpreadsheetEditor --> StatusBar
    StatusBar --> ViewModeToggle & ZoomSlider
    SpreadsheetEditor --> SheetTabBar
    SheetTabBar --> SheetTabItem & AddSheetButton

    SpreadsheetEditor --> ContextMenu
    SpreadsheetEditor --> FormatCellsDialogContent
    FormatCellsDialogContent --> NumberFormatPanel & CellFormatPanel & TextFormatPanel
    SpreadsheetEditor --> SortDialogContent & FilterDropdownChooser
    SpreadsheetEditor --> FindReplaceDialogContent & ConditionalFormatRulesManager
    SpreadsheetEditor --> DataValidationDialogContent & InsertFunctionDialogContent
    SpreadsheetEditor --> PivotBuilderPanel & ShareDialogContent
    SpreadsheetEditor --> VersionHistoryPanel & CommentThreadPanel

    PrintPreview --> PrintPreviewPanel & PageSetupTabs
```

---

## Launcher Components

### Sidebar

![source](https://img.shields.io/badge/source-new_build-orange) ![upstream](https://img.shields.io/badge/candidate_upstream-true-green)

Vertical 60px icon rail with 7 nav items. `width: sidebar-width (60px)`.

```typescript
interface SidebarProps {
  menus: Menu[];
  activeKey: string;
  onSelect: (key: string) => void;
}
```

**States:** `default` · `hover` (item highlight) · `selected` (active route)
**Used in:** Home, DocsHome, SlidesHome (launcher layout)

---

### TopBar

![source](https://img.shields.io/badge/source-new_build-orange) ![upstream](https://img.shields.io/badge/candidate_upstream-true-green)

Launcher top bar: WPS logo, central search, user avatar. `height: topbar-height (56px)`.

```typescript
interface TopBarProps { user: UserInfo; onSearch?: (query: string) => void; }
```

**States:** `default` · `hover` (avatar trigger) **· Used in:** Home, DocsHome, SlidesHome

---

### HeroSection

![source](https://img.shields.io/badge/source-new_build-orange)

Welcome hero with gradient blob. **Props:** `{ userName: string }` **States:** `default`

---

### CreateFileSection

![source](https://img.shields.io/badge/source-new_build-orange)

3 brand-colored create-file cards (Docs `#2C7AFF`, Sheets `#1AB17C`, Slides `#F76B1C`).

```typescript
interface CreateFileSectionProps {
  onCreateDoc: () => void; onCreateSheet: () => void; onCreateSlide: () => void;
}
```

**States:** `default` · `hover` (card elevation)

---

### QuickAccessSection

![source](https://img.shields.io/badge/source-new_build-orange)

Header + filter tabs (Recent / Shared / Starred / Received) + FileTable.

```typescript
interface QuickAccessSectionProps {
  files: RoamingFile[]; isLoading: boolean;
  activeTab: "recent" | "shared" | "starred" | "received";
  onTabChange: (tab: string) => void; onFileClick: (file: RoamingFile) => void;
}
```

**States:** `loading` · `populated` · `empty`

---

### FileTable

![source](https://img.shields.io/badge/source-new_build-orange)

Tabular file list: icon, name, owner, modified date, size, action menu.

```typescript
interface FileTableProps {
  files: RoamingFile[]; isLoading: boolean; onRowClick: (file: RoamingFile) => void;
}
```

**States:** `loading` (skeleton rows) · `populated` · `empty` (illustration)
**Used in:** QuickAccessSection, DocsHome, SlidesHome

---

## Editor Chrome Components

### AppChromeSheets

![source](https://img.shields.io/badge/source-new_build-orange)

In-doc top bar: WPS icon + hamburger, workbook title (editable), save status indicator, Share button, avatar. `height: topbar-height (56px)`.

```typescript
interface AppChromeSheetsProps {
  workbook: Workbook; user: UserInfo;
  onRenameWorkbook: (name: string) => void; onShare: () => void;
}
```

**States:** `default`

---

### HamburgerMenu

![source](https://img.shields.io/badge/source-new_build-orange)

File menu: New, Open, Save, Print, Export, Version History.

```typescript
interface HamburgerMenuProps {
  onNew: () => void; onPrint: () => void;
  onExport: (format: string) => void; onHistory: () => void;
}
```

**States:** `default` · `hover`

---

## Ribbon Components

### RibbonTabs

![source](https://img.shields.io/badge/source-new_build-orange)

7-tab strip: Home, Insert, Data, Formulas, Collaboration, View, Efficiency. Height is part of `ribbon-height (92px)`.

```typescript
type RibbonTab = "Home"|"Insert"|"Data"|"Formulas"|"Collaboration"|"View"|"Efficiency";
interface RibbonTabsProps { activeTab: RibbonTab; onTabChange: (tab: RibbonTab) => void; }
```

**States:** `default` · `selected` (underline) · `hover`

---

### RibbonBody

![source](https://img.shields.io/badge/source-new_build-orange)

Dynamic panel that switches between 7 tab-specific ribbon components. Acts as a router.

```typescript
interface RibbonBodyProps { activeTab: RibbonTab; selection: CellSelection; activeFormat: CellFormat|null; }
```

---

### HomeRibbon / InsertRibbon / DataRibbon / FormulasRibbon / CollaborationRibbon / ViewRibbon / EfficiencyRibbon

![source](https://img.shields.io/badge/source-new_build-orange)

Tab-specific ribbon content panels; each renders labeled groups of `RibbonButton` and `RibbonDropdown` elements.

```typescript
interface RibbonPanelProps { selection: CellSelection; onAction: (action: RibbonAction) => void; }
```

**States:** `default`

> **Note:** `FormulasRibbon` includes 12 function category buttons. `EfficiencyRibbon` contains WPS-specific Export/RPA features.

---

### RibbonButton

![source](https://img.shields.io/badge/source-new_build-orange)

Single ribbon action item: 24px icon + 12px label. Min width 40px.

```typescript
interface RibbonButtonProps {
  icon: React.ReactNode; label: string;
  disabled?: boolean; selected?: boolean; onClick: () => void;
}
```

**States:** `default` · `hover` (`active-bg` #E8F0FE) · `selected` · `disabled`

---

### RibbonDropdown

![source](https://img.shields.io/badge/source-new_build-orange)

Ribbon item with chevron that opens a dropdown. Used for merge cells, wrap text, borders, etc.

```typescript
interface RibbonDropdownProps {
  icon: React.ReactNode; label: string;
  items: { label: string; value: string }[];
  onSelect: (value: string) => void;
}
```

**States:** `default` · `hover` · `selected` (open state)

---

### FontFamilyDropdown · FontSizeDropdown · FillColorPicker · TextColorPicker · BorderPicker · AlignmentPicker

![source](https://img.shields.io/badge/source-new_build-orange)

Specialized controls in the HomeRibbon.

| Component | Props summary | States |
|---|---|---|
| FontFamilyDropdown | `value: str, onChange: (family)=>void` | `default`, `populated` |
| FontSizeDropdown | `value: number, onChange: (size)=>void` | `default`, `populated` |
| FillColorPicker | `value: str, onChange: (hex)=>void` | `default` |
| TextColorPicker | `value: str, onChange: (hex)=>void` | `default` |
| BorderPicker | `onApply: (BorderSpec)=>void` | `default` |
| AlignmentPicker | `hAlign, vAlign, onChangeH, onChangeV` | `default`, `selected` |

---

### ChartTypePicker

![source](https://img.shields.io/badge/source-new_build-orange)

Strip of 10 chart family icons in InsertRibbon. Clicking opens `ChartFamilyFlyout`.

```typescript
interface ChartTypePickerProps { onSelectChart: (type: ChartType, subtype: string) => void; }
```

**States:** `default` · `hover`

### ChartFamilyFlyout

![source](https://img.shields.io/badge/source-new_build-orange)

Subtype thumbnail grid for a given chart family; appears as popover below the icon.

```typescript
interface ChartFamilyFlyoutProps {
  family: ChartType;
  subtypes: { key: string; label: string; thumbnail: string }[];
  onSelect: (subtype: string) => void;
}
```

**States:** `default` · `hover` · `selected`

---

## Shape Components

### ShapePicker

![source](https://img.shields.io/badge/source-new_build-orange)

Insert > Shape gallery overlay; groups shape kinds into five categories: Rectangles, Arrows, Flowchart, Callouts, and Freeform.

**Source:** New build per spec — no rl_components match for a spreadsheet shape gallery.

```typescript
type ShapeKind =
  | "rectangle" | "rounded_rectangle" | "ellipse" | "triangle"
  | "line" | "arrow" | "double_arrow" | "diamond"
  | "pentagon" | "hexagon" | "star" | "callout"
  | "speech_bubble" | "flowchart_process" | "flowchart_decision"
  | "flowchart_terminator" | "freeform";

interface ShapePickerProps {
  onSelectKind: (kind: ShapeKind) => void;
  onClose: () => void;
}
```

**States:** `default` (gallery visible) · `hover` (thumbnail highlight)

**Fidelity targets:**

| Property | Target |
|---|---|
| Thumbnail size | 32 × 32 px |
| Group label font | 11px, text-secondary `#646A73` |
| Hover background | `active-bg` `#E8F0FE` |
| Columns per row | 8 |

**Used in:** InsertRibbon (opens as popover on "Shape" ribbon button click) · See [API_SHEETS.md — Shapes](./API_SHEETS.md#shapes) for the backend endpoint called after selection.

---

### ShapeRenderer

![source](https://img.shields.io/badge/source-new_build-orange)

SVG-backed renderer for all 17 shape kinds plus freeform path data. Renders as an absolute overlay layer above CellGrid; one SVG element per shape, z-ordered by `z_index`.

**Source:** New build per spec — spreadsheet SVG overlay has no rl_components equivalent.

```typescript
interface ShapeRendererProps {
  shapes: Shape[];
  selectedShapeId: number | null;
  onShapeClick: (id: number) => void;
  onShapeDoubleClick: (id: number) => void;
  onShapeDragEnd: (id: number, anchor_row: number, anchor_col: number, offset_x_px: number, offset_y_px: number) => void;
}
```

**States:** `default` (shape drawn, not selected) · `selected` (shape outlined, ShapeResizeHandles visible) · `hover` (cursor: move, light outline)

**Rendering rules:**
- `kind="freeform"`: renders `<path d={path_json} />` directly.
- All other kinds: renders a pre-defined SVG primitive (rect, ellipse, polygon, line, etc.) with fill/stroke/rotation applied.
- `z_index` drives `z-index` on the absolute SVG container; shapes are sorted ascending before render.
- In-shape `text` renders as a `<foreignObject>` centered within the shape bounds.

**Used in:** SpreadsheetEditor (grid overlay layer) · Paired with ShapeResizeHandles when `selectedShapeId` is set. See [ENTITIES_SHEETS.md — Shape](./ENTITIES_SHEETS.md#shape) for field definitions.

---

### ShapeResizeHandles

![source](https://img.shields.io/badge/source-new_build-orange)

Eight resize handles (corner + mid-edge) and one rotation handle rendered around a selected shape. Drag events call PATCH to update `width_px`, `height_px`, `anchor_row`, `anchor_col`, `offset_x_px`, `offset_y_px`, and `rotation_deg`.

**Source:** New build per spec — no rl_components resize-handle primitive.

```typescript
interface ShapeResizeHandlesProps {
  shape: Shape;
  onResizeEnd: (update: Partial<Shape>) => void;
  onRotateEnd: (rotation_deg: number) => void;
}
```

**States:** `default` (handles visible, not dragging) · `dragging` (active handle highlighted, ghost outline shown)

**Fidelity targets:**

| Property | Target |
|---|---|
| Handle size | 8 × 8 px |
| Handle fill | `#FFFFFF` |
| Handle border | `2px solid #1AB17C` |
| Rotation handle offset | 20 px above top-center handle |
| Selection outline color | `selection-outline` `#1AB17C` |

**Used in:** SpreadsheetEditor (rendered by ShapeRenderer when a shape is selected) · Mutation calls `PATCH /api/sheets/shapes/{id}` — see [API_SHEETS.md — Shapes](./API_SHEETS.md#shapes).

---

## Formula Bar Components

### FormulaBar

![source](https://img.shields.io/badge/source-new_build-orange)

Composite: `NameBox` | `FxButton` | `FormulaEntry`. `height: formula-bar-height (28px)`.

```typescript
interface FormulaBarProps {
  selection: CellSelection; formulaValue: string;
  onRangeNavigate: (range: string) => void; onFormulaChange: (v: string) => void;
  onCommit: () => void; onOpenFxDialog: () => void;
}
```

**States:** `default` · `populated` (formula edit mode active)

### NameBox · FxButton · FormulaEntry

| Component | Description | States |
|---|---|---|
| NameBox | Editable cell reference; Enter → navigate | `default`, `populated` |
| FxButton | Opens InsertFunctionDialog | `default`, `hover` |
| FormulaEntry | Formula input with syntax highlight + autocomplete tooltip | `default`, `populated` |

---

## Cell Grid Components

### CellGrid

![source](https://img.shields.io/badge/source-new_build-orange)

Virtualized spreadsheet grid (canvas/windowed DOM). Manages viewport scrolling, cell rendering, selection overlay, merged ranges.

```typescript
interface CellGridProps {
  cells: Cell[]; merges: MergedRange[]; selection: CellSelection;
  editCell: { row: number; col: number } | null;
  onCellClick: (row: number, col: number) => void;
  onCellDoubleClick: (row: number, col: number) => void;
  onSelectionChange: (sel: CellSelection) => void;
  onContextMenu: (e: React.MouseEvent, ctx: ContextMenuContext) => void;
}
```

**States:** `loading` (skeleton) · `populated` · `empty` (blank sheet)

**Fidelity targets:**

| Token | Value |
|---|---|
| cell-default-width | 80px |
| cell-default-height | 20px |
| row-header-width | 32px |
| col-header-height | 20px |
| border-grid | #D8DBE0 |
| border-grid-active | #1AB17C |
| selected-cell | #E8F2EC |

---

### ColumnHeader · RowHeader · Cell · CellSelectionOverlay · FillHandle

| Component | Description | States |
|---|---|---|
| ColumnHeader | A/B/C labels + drag-to-resize | `default`, `hover`, `selected`, `dragging` |
| RowHeader | 1/2/3 labels + drag-to-resize | `default`, `hover`, `selected`, `dragging` |
| Cell | Leaf render unit; applies CellFormat styles | `default`, `hover`, `selected` |
| CellSelectionOverlay | Absolute overlay; draws selection box + active cell marker | `default` |
| FillHandle | Bottom-right square; drag to fill range | `default`, `dragging` |

**Cell fidelity targets:** `font-size-cell: 11px` · `font-family: Manrope` · `padding: 2px 4px`

---

## Status and Sheet Tab Components

### StatusBar

![source](https://img.shields.io/badge/source-new_build-orange)

Bottom bar: view mode toggle (left), quick stats SUM/COUNT/AVG (center), zoom slider (right). `height: status-bar-height (26px)`.

```typescript
interface StatusBarProps {
  selection: CellSelection; selectedCells: Cell[];
  viewMode: ViewMode; zoom: number;
  onViewModeChange: (mode: ViewMode) => void; onZoomChange: (zoom: number) => void;
}
```

### ViewModeToggle · ZoomSlider

| Component | Props | States |
|---|---|---|
| ViewModeToggle | `value: "normal"/"page_layout"/"page_break", onChange` | `default`, `selected` |
| ZoomSlider | `value: number, min?, max?, onChange` | `default` |

---

### SheetTabBar

![source](https://img.shields.io/badge/source-new_build-orange)

Horizontally scrolling tab strip + AddSheetButton at the end.

```typescript
interface SheetTabBarProps {
  sheets: Sheet[]; activeSheetId: number;
  onSheetSelect: (id: number) => void; onAddSheet: () => void;
  onContextMenu: (e: React.MouseEvent, sheet: Sheet) => void;
}
```

**States:** `default` · `dragging` (tab reorder)

### SheetTabItem · AddSheetButton

| Component | Description | States |
|---|---|---|
| SheetTabItem | Tab chip: color marker, name, right-click trigger. `height: sheet-tab-height (32px)`. Active: 2px `#1AB17C` bottom border. | `default`, `hover`, `selected` |
| AddSheetButton | `+` icon at trailing end | `default`, `hover` |

---

## Dialog and Context Menu Components

### ContextMenu

![source](https://img.shields.io/badge/source-new_build-orange)

Generic right-click menu; 6 variants: Cell, RowHeader, ColumnHeader, SheetTab, Chart, PivotTable.

```typescript
interface ContextMenuProps {
  variant: "cell"|"row_header"|"col_header"|"sheet_tab"|"chart"|"pivot";
  position: { x: number; y: number };
  onAction: (action: string) => void; onClose: () => void;
}
```

**States:** `default` · `hover`

---

### FormatCellsDialogContent

![source](https://img.shields.io/badge/source-new_build-orange)

3-tab dialog: Number, Cell (Fill + Border), Text (Font + Alignment + Wrap).

```typescript
interface FormatCellsDialogContentProps {
  initialFormat: CellFormat; onApply: (format: CellFormat) => void; onClose: () => void;
}
```

**States:** `default` · `error`
**Child components:** NumberFormatPanel · CellFormatPanel · TextFormatPanel

| Panel | Description |
|---|---|
| NumberFormatPanel | Category list, preview row, per-category args (decimal places, negative style) |
| CellFormatPanel | Fill color well, background pattern, border picker with canvas preview |
| TextFormatPanel | Font family/size, decoration toggles, color pickers, H/V alignment, wrap |

---

### Remaining Dialog Components

| Component | Source | Description | States |
|---|---|---|---|
| SortDialogContent | new build | Multi-column sort builder: column selector, direction, data type, Add/Remove level | `default`, `error` |
| FilterDropdownChooser | new build | Per-column filter: Values (checkboxes) / Conditions / Text sub-modes | `default`, `populated`, `empty` |
| FindReplaceDialogContent | new build | 2-tab (Find/Replace): match options, results list | `default`, `populated`, `empty` |
| ConditionalFormatRulesManager | new build | Split-pane: rules list (drag to reorder) + rule editor | `default`, `populated`, `empty`, `error` |
| DataValidationDialogContent | new build | 2-tab: Criteria (type selector, value, dropdown) + Error Message | `default`, `error` |
| InsertFunctionDialogContent | new build | 12-category sidebar + function list + signature + arg builder | `default`, `populated` |
| PivotBuilderPanel | new build | 4-zone drag-drop field organizer (Filters/Columns/Rows/Values) + layout picker | `default`, `populated`, `error` |
| ShareDialogContent | new build | Invite-by-email + grantee list + link settings | `default`, `populated`, `error` |
| VersionHistoryPanel | new build | Chronological snapshot list + restore preview pane | `loading`, `populated`, `empty` |
| PrintPreviewPanel | new build | Paginated workbook preview + zoom | `loading`, `populated` |
| PageSetupTabs | new build | Margins / Orientation / Scale / Headers tabs | `default` |
| CommentThreadPanel | new build | Cell-anchored thread: root + replies + reply input + resolve button | `default`, `populated` |

---

> **Note:** All 58 components are new builds. No rl_components match exists for spreadsheet-specific UI (grid, ribbon, formula bar). Sidebar and TopBar are the only candidates flagged for upstream contribution to `rl_components`.

---

**Related docs:** [ROUTING_SHEETS.md](./ROUTING_SHEETS.md) · [DESIGN_SHEETS.md](./DESIGN_SHEETS.md) · [API_SHEETS.md](./API_SHEETS.md) · [LLD_SHEETS.md](./LLD_SHEETS.md)

---

*Last updated: 2026-05-25 · Source: docs/spec.yaml · Generated by rl-discovery /generate-docs · Updated: ShapePicker, ShapeRenderer, ShapeResizeHandles added*

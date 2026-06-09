# ROUTING — WPS 365 Sheets Clone

![Status](https://img.shields.io/badge/status-active-success)
![Version](https://img.shields.io/badge/version-1.0.0-blue)
![Stack](https://img.shields.io/badge/stack-Next.js%20%2B%20FastAPI%20%2B%20SQLite-purple)

> **Executive summary** — This document defines the Next.js App Router frontend route hierarchy for `rl-wps`, covering 16 screens (6 full-page, 10 dialog/overlay). It documents dynamic segments, hash-based modal routes, shared layouts, and navigation patterns. Audience: frontend engineers. Estimated read time: 7 minutes.

---

## Table of Contents
- [Route Tree](#route-tree)
- [Route Table](#route-table)
- [Dynamic Segments](#dynamic-segments)
- [Dialog Hash Routes](#dialog-hash-routes)
- [Layouts](#layouts)
- [Navigation Patterns](#navigation-patterns)
- [Navigation Graph](#navigation-graph)
- [404 and Error Boundaries](#404-and-error-boundaries)

---

## Route Tree

```mermaid
graph LR
    root["/"]
    docs["/docs"]
    slides["/slides"]
    sheets["/sheets/[workbookId]"]
    chart["/sheets/[workbookId]/chart/[chartId]"]
    print["/sheets/[workbookId]/print"]

    root -->|Sidebar nav| docs
    root -->|Sidebar nav| slides
    root -->|click Recent file| sheets
    sheets -->|click chart object| chart
    sheets -->|File → Print| print

    root -.->|hash| hShare["#share"]
    sheets -.->|hash| hFmt["#format-cells"]
    sheets -.->|hash| hSort["#sort"]
    sheets -.->|hash| hFilter["#filter"]
    sheets -.->|hash| hFR["#find-replace"]
    sheets -.->|hash| hCF["#conditional-format"]
    sheets -.->|hash| hDV["#data-validation"]
    sheets -.->|hash| hFx["#fx"]
    sheets -.->|hash| hPivot["#pivot"]
    sheets -.->|hash| hVer["#versions"]
    sheets -.->|hash| hShareS["#share"]
```

> **Note:** Dashed lines represent hash routes (modal overlays). The underlying page route remains the same; the hash signals the dialog to open. Dialog state is not part of the Next.js segment tree.

---

## Route Table

| Path | Screen Name | Auth | Data Hooks Used | Key Components |
|---|---|---|---|---|
| `/` | Home | Required | `useUserInfo()`, `useMenus()`, `useRoaming({ count: 20 })` | Sidebar, TopBar, HeroSection, CreateFileSection, QuickAccessSection |
| `/docs` | DocsHome | Required | `useUserInfo()`, `useMenus()`, `useWorkbooks({ type: "docs" })` | Sidebar, TopBar, FileTable |
| `/slides` | SlidesHome | Required | `useUserInfo()`, `useMenus()`, `useWorkbooks({ type: "slides" })` | Sidebar, TopBar, FileTable |
| `/sheets/[workbookId]` | SpreadsheetEditor | Required | `useWorkbook(id)`, `useSheets(id)`, `useCells(sheetId, range)`, `useCharts(sheetId)`, `usePivotTables(sheetId)`, `useNamedRanges(id)`, `useComments(sheetId)` | AppChromeSheets, RibbonTabs, RibbonBody, FormulaBar, CellGrid, StatusBar, SheetTabBar |
| `/sheets/[workbookId]/chart/[chartId]` | ChartEditor | Required | `useWorkbook(id)`, `useChart(chartId)` | ChartEditorTabs, TypeAndDataPanel, ChartStylePanel, ChartPreview |
| `/sheets/[workbookId]/print` | PrintPreview | Required | `useWorkbook(id)`, `useSheets(id)` | PrintPreviewPanel, PageSetupTabs |
| `/sheets/[workbookId]#format-cells` | FormatCellsDialog | Required | (parent page data) | FormatCellsDialogContent, NumberFormatPanel, CellFormatPanel, TextFormatPanel |
| `/sheets/[workbookId]#sort` | SortDialog | Required | (parent page data) | SortDialogContent |
| `/sheets/[workbookId]#filter` | FilterDialog | Required | (parent page data) | FilterDropdownChooser |
| `/sheets/[workbookId]#find-replace` | FindReplaceDialog | Required | (parent page data) | FindReplaceDialogContent |
| `/sheets/[workbookId]#conditional-format` | ConditionalFormatDialog | Required | `useConditionalFormats(sheetId)` | ConditionalFormatRulesManager |
| `/sheets/[workbookId]#data-validation` | DataValidationDialog | Required | `useDataValidations(sheetId)` | DataValidationDialogContent |
| `/sheets/[workbookId]#fx` | InsertFunctionDialog | Required | `useFunctions(category?)` | InsertFunctionDialogContent |
| `/sheets/[workbookId]#pivot` | PivotTableBuilder | Required | `usePivotTables(sheetId)` | PivotBuilderPanel |
| `/sheets/[workbookId]#share` | ShareDialog | Required | `useShares(workbookId)` | ShareDialogContent |
| `/sheets/[workbookId]#versions` | VersionHistory | Required | `useVersions(workbookId)` | VersionHistoryPanel |

---

## Dynamic Segments

| Segment | Parameter | Source | Usage |
|---|---|---|---|
| `[workbookId]` | `params.workbookId` | URL path | Passed to `useWorkbook(workbookId)` and all sheet/cell hooks |
| `[chartId]` | `params.chartId` | URL path | Passed to `useChart(chartId)` in ChartEditor |
| `#format-cells` | `window.location.hash` | URL hash | Triggers `<FormatCellsDialog>` to mount/open |
| `#sort` | `window.location.hash` | URL hash | Triggers `<SortDialog>` |
| `#filter` | `window.location.hash` | URL hash | Triggers `<FilterDialog>` |
| `#find-replace` | `window.location.hash` | URL hash | Triggers `<FindReplaceDialog>` |
| `#conditional-format` | `window.location.hash` | URL hash | Triggers `<ConditionalFormatDialog>` |
| `#data-validation` | `window.location.hash` | URL hash | Triggers `<DataValidationDialog>` |
| `#fx` | `window.location.hash` | URL hash | Triggers `<InsertFunctionDialog>` |
| `#pivot` | `window.location.hash` | URL hash | Triggers `<PivotTableBuilder>` dialog |
| `#share` | `window.location.hash` | URL hash | Triggers `<ShareDialog>` |
| `#versions` | `window.location.hash` | URL hash | Triggers `<VersionHistory>` panel |

> **Note:** Hash parameters (`#...`) are not Next.js route segments — they are managed by the SpreadsheetEditor page's `hooks.ts` using a `useHashParam()` helper that reads `window.location.hash` and calls `router.replace()` to open/close dialogs without triggering a full navigation.

---

## Dialog Hash Routes

Dialog screens are overlays mounted on top of the SpreadsheetEditor. They use hash routes so that:

1. The workbook route params (`workbookId`) are preserved throughout the dialog lifecycle.
2. The browser Back button closes the dialog (router replaces `#` with no hash).
3. Deep links to a specific dialog state are possible (e.g. sharing a URL that opens the share dialog).

**Opening a dialog:**
```typescript
router.replace(`/sheets/${workbookId}#format-cells`)
```

**Closing a dialog:**
```typescript
router.replace(`/sheets/${workbookId}`)
```

The SpreadsheetEditor `page.tsx` renders dialog components conditionally based on the current hash:

```typescript
const hash = useHashParam() // custom hook in lib/hooks/useHashParam.ts
{hash === "format-cells" && <FormatCellsDialog />}
{hash === "sort" && <SortDialog />}
// ...etc
```

---

## Layouts

Next.js App Router layouts are shared across nested routes via `layout.tsx` files.

| Layout File | Path | Shared By | Provides |
|---|---|---|---|
| `app/layout.tsx` | Root | All routes | Global fonts (Manrope/Poppins), global CSS reset, `<html>` + `<body>` |
| `app/(launcher)/layout.tsx` | Launcher group | `/`, `/docs`, `/slides` | Sidebar + TopBar chrome; `60px` left offset for content area |
| `app/sheets/[workbookId]/layout.tsx` | Editor | `/sheets/[workbookId]` + all sub-routes | AppChromeSheets (title bar + share button); no launcher Sidebar |

> **Note:** The launcher layout and editor layout are mutually exclusive. `/sheets/*` routes hide the launcher chrome and show the editor chrome instead.

---

## Navigation Patterns

| Action | Trigger | Navigation Method | Notes |
|---|---|---|---|
| Open a recent file | Click row in QuickAccessSection | `router.push("/sheets/{workbookId}")` | Opens editor in same tab |
| Switch launcher section | Click Sidebar item | `router.push("/docs")` or `router.push("/slides")` | Soft navigation, layout preserved |
| Navigate to Home | Click WPS logo | `router.push("/")` | Always available in launcher layout |
| Open Format Cells dialog | Ribbon button or Ctrl+1 | `router.replace("#format-cells")` | Hash replace (no history entry) |
| Close any dialog | Click X / Esc / click outside | `router.replace("")` (clear hash) | Returns focus to grid |
| Open Chart Editor | Double-click chart object | `router.push("/sheets/{id}/chart/{chartId}")` | Full navigation to editor |
| Back from Chart Editor | Browser back / editor close button | `router.back()` | Returns to SpreadsheetEditor |
| Open Print Preview | File menu → Print | `router.push("/sheets/{id}/print")` | Full navigation |
| New workbook | Click Create in Home | POST `/api/sheets/workbooks` → `router.push("/sheets/{newId}")` | Server creates, then navigate |
| Create from template | Click template card | POST `/api/sheets/workbooks/from-template` → navigate | Template id sent in request |

---

## Navigation Graph

```mermaid
graph TD
    Home["/\nHome"]
    Docs["/docs\nDocsHome"]
    Slides["/slides\nSlidesHome"]
    Editor["/sheets/[id]\nSpreadsheetEditor"]
    ChartEd["/sheets/[id]/chart/[cid]\nChartEditor"]
    Print["/sheets/[id]/print\nPrintPreview"]

    Home -->|"click recent file"| Editor
    Home -->|"sidebar: Docs"| Docs
    Home -->|"sidebar: Slides"| Slides
    Docs -->|"click file"| Editor
    Slides -->|"click file"| Editor
    Editor -->|"dbl-click chart"| ChartEd
    Editor -->|"File → Print"| Print
    ChartEd -->|"close / back"| Editor
    Print -->|"close / back"| Editor
    Docs -->|"sidebar: Home"| Home
    Slides -->|"sidebar: Home"| Home
```

---

## 404 and Error Boundaries

| Scenario | File | Behavior |
|---|---|---|
| Workbook not found (`404` from API) | `app/sheets/[workbookId]/error.tsx` | Renders "Workbook not found" with a "Go to Home" link |
| Chart not found | `app/sheets/[workbookId]/chart/[chartId]/error.tsx` | Renders "Chart not found" with a "Back to workbook" link |
| Unknown route | `app/not-found.tsx` | Global 404 page with navigation back to `/` |
| API fetch error in any hook | Handled by component `error` prop from SWR | Each screen renders its `error` state (e.g. CellGrid shows "Failed to load cells" with retry button) |
| Loading state | `app/sheets/[workbookId]/loading.tsx` | Skeleton loader for the editor chrome (Ribbon + grid placeholder) |

> **Warning:** The SpreadsheetEditor must handle the `loading` state via a CellGrid skeleton, not a full-page spinner, to avoid layout shift when data arrives.

---

**Related docs:** [DESIGN_SHEETS.md](./DESIGN_SHEETS.md) · [COMPONENTS_SHEETS.md](./COMPONENTS_SHEETS.md) · [API_SHEETS.md](./API_SHEETS.md) · [LLD_SHEETS.md](./LLD_SHEETS.md)

---

*Last updated: 2026-05-25 · Source: docs/spec.yaml · Generated by rl-discovery /generate-docs*

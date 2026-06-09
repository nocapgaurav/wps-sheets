# SEQUENCE DIAGRAMS — WPS 365 Sheets Clone

![Status](https://img.shields.io/badge/status-active-success)
![Version](https://img.shields.io/badge/version-1.0.0-blue)
![Stack](https://img.shields.io/badge/stack-Next.js%20%2B%20FastAPI%20%2B%20SQLite-purple)

> **Executive summary** — Mermaid sequence diagrams for all major user flows in `rl-wps`. Covers 8 flows: app open, create workbook from template, edit cell with formula, insert chart, build pivot table, apply conditional format, share workbook, and restore a previous version. Audience: frontend engineers, backend engineers, QA. Estimated read time: 12 minutes.

---

## Table of Contents
- [Flow 1: Open App and Land in Existing Workbook](#flow-1-open-app-and-land-in-existing-workbook)
- [Flow 2: Create Workbook from Template](#flow-2-create-workbook-from-template)
- [Flow 3: Edit Cell with Formula](#flow-3-edit-cell-with-formula)
- [Flow 4: Insert Chart from Range](#flow-4-insert-chart-from-range)
- [Flow 5: Build Pivot Table](#flow-5-build-pivot-table)
- [Flow 6: Apply Conditional Format](#flow-6-apply-conditional-format)
- [Flow 7: Share Workbook with Grantee](#flow-7-share-workbook-with-grantee)
- [Flow 8: Restore a Previous Version](#flow-8-restore-a-previous-version)

---

## Flow 1: Open App and Land in Existing Workbook

> User opens WPS Home, sees recent files, clicks a workbook, and lands in the SpreadsheetEditor.

```mermaid
sequenceDiagram
    autonumber
    actor U as User
    participant FE as Next.js Home "/"
    participant HookU as useUserInfo
    participant HookM as useMenus
    participant HookR as useRoaming
    participant API as FastAPI
    participant Svc as users/menus/roaming_service
    participant DB as SQLite

    U->>FE: navigate to /
    FE->>HookU: mount useUserInfo()
    HookU->>+API: GET /api/v3/userinfo
    API->>+Svc: get_current_user()
    Svc->>+DB: SELECT * FROM users WHERE id = current_user_id
    DB-->>-Svc: User row
    Svc-->>-API: UserInfo schema
    API-->>-HookU: 200 + UserInfo
    HookU-->>FE: { user }

    FE->>HookM: mount useMenus()
    HookM->>+API: GET /api/docssvr/api/v1/user/menus
    API->>+Svc: list_menus()
    Svc->>+DB: SELECT * FROM menus ORDER BY weight
    DB-->>-Svc: Menu rows
    Svc-->>-API: { menus: [...] }
    API-->>-HookM: 200 + { menus }
    HookM-->>FE: { menus } → renders Sidebar

    FE->>HookR: mount useRoaming({ count: 20 })
    HookR->>+API: GET /api/v5/roaming?count=20&offset=0
    API->>+Svc: list_roaming(owner_id, count, offset)
    Svc->>+DB: SELECT * FROM roaming_files WHERE owner_user_id=? ORDER BY mtime DESC LIMIT 20
    DB-->>-Svc: RoamingFile rows
    Svc-->>-API: { list: [...] }
    API-->>-HookR: 200 + { list }
    HookR-->>FE: { files } → renders QuickAccessSection

    U->>FE: click row "Workbook(3)" in QuickAccessSection
    FE->>FE: router.push("/sheets/3")
    Note over FE: Browser navigates; SpreadsheetEditor mounts
```

**States traversed:** Home (loading → populated) → SpreadsheetEditor (loading)

**Endpoints called:** `GET /api/v3/userinfo`, `GET /api/docssvr/api/v1/user/menus`, `GET /api/v5/roaming`

**Components involved:** Home, Sidebar, TopBar, QuickAccessSection, FileTable

---

## Flow 2: Create Workbook from Template

> User selects a template from the gallery on the Home screen and lands in a new editor with pre-populated data.

```mermaid
sequenceDiagram
    autonumber
    actor U as User
    participant FE as Next.js Home "/"
    participant HookT as useTemplates
    participant API as FastAPI
    participant Svc as templates_service / workbooks_service
    participant DB as SQLite

    U->>FE: click "New from Template" or template card
    FE->>HookT: mount useTemplates()
    HookT->>+API: GET /api/sheets/templates?category=finance
    API->>+Svc: templates_service.list(category)
    Svc->>+DB: SELECT * FROM templates WHERE app_type='et' AND category=?
    DB-->>-Svc: Template rows
    Svc-->>-API: { items: [...], total, page }
    API-->>-HookT: 200 + template list
    HookT-->>FE: renders template gallery

    U->>FE: click template card "Budget Tracker"
    FE->>+API: POST /api/sheets/workbooks/from-template
    Note right of FE: { template_id: 7, name: "Budget Tracker" }
    API->>+Svc: workbooks_service.create_from_template(template_id, name, owner_id)
    Svc->>+DB: SELECT * FROM workbooks WHERE id = template.source_workbook_id
    DB-->>-Svc: source Workbook + Sheets + Cells
    Svc->>DB: INSERT INTO workbooks (...) — new workbook
    Svc->>DB: INSERT INTO sheets (...) — copy all sheets
    Svc->>DB: INSERT INTO cells (...) — copy all cells
    DB-->>Svc: new workbook id = 44
    Svc-->>-API: Workbook schema (id=44)
    API-->>-FE: 201 + Workbook
    FE->>FE: router.push("/sheets/44")
    Note over FE: SpreadsheetEditor mounts with pre-populated data
```

**States traversed:** Home → Template gallery (populated) → SpreadsheetEditor (loading → populated)

**Endpoints called:** `GET /api/sheets/templates`, `POST /api/sheets/workbooks/from-template`

**Components involved:** CreateFileSection, (template gallery modal — TODO: spec screen TBD), SpreadsheetEditor

---

## Flow 3: Edit Cell with Formula

> User navigates to a cell via the Name Box, enters edit mode, types a formula, and commits it.

```mermaid
sequenceDiagram
    autonumber
    actor U as User
    participant FE as SpreadsheetEditor "/sheets/42"
    participant Hook as useCells
    participant API as FastAPI
    participant Svc as cells_service
    participant DB as SQLite

    Note over FE: SpreadsheetEditor is loaded; Sheet1 active
    U->>FE: click NameBox, type "B7", press Enter
    FE->>FE: setSelection({ row: 7, col: 2 })
    FE->>FE: FormulaBar shows current value of B7

    U->>FE: press F2 (enter edit mode)
    FE->>FE: enterEditMode({ row: 7, col: 2 })
    Note over FE: FormulaEntry becomes editable; caret visible

    U->>FE: type "=SUM(B2:B6)" in FormulaEntry
    FE->>FE: updateBuffer("=SUM(B2:B6)")

    U->>FE: press Enter (commit)
    FE->>+Hook: mutate — PATCH cells
    Hook->>+API: PATCH /api/sheets/sheets/1/cells
    Note right of Hook: { updates: [{ row: 7, col: 2, formula: "=SUM(B2:B6)" }] }
    API->>+Svc: cells_service.batch_update(sheet_id=1, updates=[...])
    Svc->>+DB: INSERT OR REPLACE INTO cells (sheet_id, row, col, formula, data_type, value) VALUES (...)
    DB-->>-Svc: updated Cell row
    Svc-->>-API: { cells: [Cell] }
    API-->>-Hook: 200 + { cells }
    Hook->>Hook: mutate(cache_key) — refresh cell range
    Hook-->>FE: re-render B7 with updated value

    FE->>FE: exitEditMode()
    FE-->>U: B7 shows computed_value (or formula string if no engine)
```

**States traversed:** populated → cell selected → edit mode → committed

**Endpoints called:** `PATCH /api/sheets/sheets/{sheet_id}/cells`

**Components involved:** FormulaBar, NameBox, FormulaEntry, CellGrid, Cell, CellSelectionOverlay

---

## Flow 4: Insert Chart from Range

> User selects a data range, opens the Insert ribbon, picks a chart family and subtype, and the chart appears on the sheet.

```mermaid
sequenceDiagram
    autonumber
    actor U as User
    participant FE as SpreadsheetEditor "/sheets/42"
    participant Hook as useCharts
    participant API as FastAPI
    participant Svc as charts_service
    participant DB as SQLite

    U->>FE: type "A1:B6" in NameBox + Enter
    FE->>FE: setSelection range A1:B6

    U->>FE: click "Insert" tab in RibbonTabs
    FE->>FE: setActiveTab("Insert") → RibbonBody renders InsertRibbon

    U->>FE: click Column chart icon (ChartTypePicker)
    FE->>FE: ChartFamilyFlyout opens for "column" family
    Note over FE: Shows 3 subtypes: clustered, stacked, 100-stacked

    U->>FE: click "Clustered Column" subtype
    FE->>FE: ChartFamilyFlyout closes
    FE->>+Hook: mutate — POST chart
    Hook->>+API: POST /api/sheets/sheets/1/charts
    Note right of Hook: { type: "column", subtype: "clustered", data_range: "Sheet1!A1:B6", anchor_row: 1, anchor_col: 5, width_px: 480, height_px: 300, show_legend: true, ... }
    API->>+Svc: charts_service.create(sheet_id=1, payload)
    Svc->>+DB: INSERT INTO charts (...) VALUES (...)
    DB-->>-Svc: Chart row (id=12)
    Svc-->>-API: Chart schema
    API-->>-Hook: 201 + Chart
    Hook->>Hook: mutate("/api/sheets/sheets/1/charts")
    Hook-->>FE: charts list updated — Chart object #12 added
    FE-->>U: Chart renders on CellGrid (selected, with resize handles)

    U->>FE: click outside chart
    FE->>FE: deselect chart object
```

**States traversed:** range selected → Insert tab → flyout open → chart inserted (selected) → chart placed

**Endpoints called:** `POST /api/sheets/sheets/{sheet_id}/charts`

**Components involved:** RibbonTabs, InsertRibbon, ChartTypePicker, ChartFamilyFlyout, CellGrid, NameBox

---

## Flow 5: Build Pivot Table

> User opens the Pivot Table Builder from the Insert ribbon, configures fields, and a pivot table appears on the sheet.

```mermaid
sequenceDiagram
    autonumber
    actor U as User
    participant FE as SpreadsheetEditor "/sheets/42"
    participant Dialog as PivotTableBuilder "#pivot"
    participant Hook as usePivotTables
    participant API as FastAPI
    participant Svc as pivot_tables_service
    participant DB as SQLite

    U->>FE: click "Insert" tab → click "Pivot Table" button
    FE->>FE: router.replace("/sheets/42#pivot")
    FE->>Dialog: mount PivotBuilderPanel

    Dialog->>U: renders SourcePanel (source range input) + empty field zones

    U->>Dialog: set source range "Sheet1!A1:D100"
    U->>Dialog: drag "Region" field → Rows zone
    U->>Dialog: drag "Product" field → Columns zone
    U->>Dialog: drag "Revenue" field → Values zone (SUM)
    U->>Dialog: click "OK"

    Dialog->>+Hook: mutate — POST pivot table
    Hook->>+API: POST /api/sheets/sheets/1/pivot-tables
    Note right of Hook: { source_range: "Sheet1!A1:D100", rows_json: "[{field:'Region'}]", cols_json: "[{field:'Product'}]", values_json: "[{field:'Revenue',summarize_by:'SUM'}]", layout: "compact", show_grand_total_rows: true, show_grand_total_cols: true, anchor_row: 1, anchor_col: 6 }
    API->>+Svc: pivot_tables_service.create(sheet_id=1, payload)
    Svc->>+DB: INSERT INTO pivot_tables (...) VALUES (...)
    DB-->>-Svc: PivotTable row (id=3)
    Svc-->>-API: PivotTable schema
    API-->>-Hook: 201 + PivotTable
    Hook->>Hook: mutate pivot-tables cache key
    Hook-->>FE: pivot tables list updated

    FE->>FE: router.replace("/sheets/42") — close dialog
    FE-->>U: PivotTable renders on CellGrid at anchor position
```

**States traversed:** default → fields configured → submitted → dialog closed → pivot rendered

**Endpoints called:** `POST /api/sheets/sheets/{sheet_id}/pivot-tables`

**Components involved:** InsertRibbon, PivotBuilderPanel, CellGrid

---

## Flow 6: Apply Conditional Format

> User selects a range, opens the Conditional Format dialog, creates a new rule, and the grid updates immediately.

```mermaid
sequenceDiagram
    autonumber
    actor U as User
    participant FE as SpreadsheetEditor "/sheets/42"
    participant Dialog as ConditionalFormatDialog "#conditional-format"
    participant Hook as useConditionalFormats
    participant API as FastAPI
    participant Svc as conditional_formats_service
    participant DB as SQLite

    U->>FE: select range C2:C50 (e.g. sales column)
    U->>FE: click "Home" tab → click "Conditional Formatting" dropdown → "New Rule"
    FE->>FE: router.replace("/sheets/42#conditional-format")
    FE->>Dialog: mount ConditionalFormatRulesManager

    Dialog->>+Hook: GET conditional format rules
    Hook->>+API: GET /api/sheets/sheets/1/conditional-formats
    API->>+Svc: conditional_formats_service.list(sheet_id=1)
    Svc->>+DB: SELECT * FROM conditional_format_rules WHERE sheet_id=1 ORDER BY priority
    DB-->>-Svc: rules list
    Svc-->>-API: { items: [...], total, page }
    API-->>-Hook: 200 + rules list
    Hook-->>Dialog: renders existing rules + empty editor

    U->>Dialog: select rule type "Cell Value"
    U->>Dialog: set criteria "> 10000"
    U->>Dialog: set format fill_color="#C6EFCE" (green)
    U->>Dialog: click "Add Rule"

    Dialog->>+Hook: mutate — POST rule
    Hook->>+API: POST /api/sheets/sheets/1/conditional-formats
    Note right of Hook: { range_a1: "C2:C50", rule_type: "cell_value", criteria_json: "{op:'>',value:10000}", format_json: "{fill_color:'#C6EFCE'}", priority: 1, stop_if_true: false }
    API->>+Svc: conditional_formats_service.create(sheet_id=1, payload)
    Svc->>+DB: INSERT INTO conditional_format_rules (...) VALUES (...)
    DB-->>-Svc: ConditionalFormatRule row
    Svc-->>-API: ConditionalFormatRule schema
    API-->>-Hook: 201 + rule
    Hook->>Hook: mutate conditional-formats cache key
    Hook-->>Dialog: rules list updated (new rule appears)

    U->>Dialog: click "Close"
    FE->>FE: router.replace("/sheets/42")
    FE-->>U: CellGrid re-renders C2:C50 with green fill on values > 10000
```

**States traversed:** range selected → dialog open (loading → populated) → rule created → dialog closed → grid updated

**Endpoints called:** `GET /api/sheets/sheets/{sheet_id}/conditional-formats`, `POST /api/sheets/sheets/{sheet_id}/conditional-formats`

**Components involved:** HomeRibbon (RibbonDropdown), ConditionalFormatRulesManager, CellGrid

---

## Flow 7: Share Workbook with Grantee

> Workbook owner opens the Share dialog, invites a collaborator by email with edit permission, and the grantee is added to the list.

```mermaid
sequenceDiagram
    autonumber
    actor Owner as Owner (User)
    participant FE as SpreadsheetEditor "/sheets/42"
    participant Dialog as ShareDialog "#share"
    participant Hook as useShares
    participant API as FastAPI
    participant Svc as shares_service
    participant DB as SQLite

    Owner->>FE: click green "Share" button (AppChromeSheets)
    FE->>FE: router.replace("/sheets/42#share")
    FE->>Dialog: mount ShareDialogContent

    Dialog->>+Hook: GET current share grants
    Hook->>+API: GET /api/sheets/workbooks/42/shares
    API->>+Svc: shares_service.list(workbook_id=42)
    Svc->>+DB: SELECT * FROM share_grants WHERE workbook_id=42
    DB-->>-Svc: ShareGrant rows
    Svc-->>-API: { items: [...], total, page }
    API-->>-Hook: 200 + share grants
    Hook-->>Dialog: renders invite form + grantee list

    Owner->>Dialog: type "alice@example.com" in InviteField
    Owner->>Dialog: select permission "Can edit"
    Owner->>Dialog: click "Invite"

    Dialog->>+Hook: mutate — POST share grant
    Hook->>+API: POST /api/sheets/workbooks/42/shares
    Note right of Hook: { grantee_email: "alice@example.com", permission: "edit" }
    API->>+Svc: shares_service.create(workbook_id=42, grantee_email, permission, creator_id)
    Svc->>+DB: SELECT id FROM users WHERE email = "alice@example.com"
    DB-->>Svc: grantee_user_id (or null if not registered)
    Svc->>DB: INSERT INTO share_grants (workbook_id, grantee_user_id, grantee_email, permission, created_by_user_id, created_at) VALUES (...)
    DB-->>-Svc: ShareGrant row
    Svc-->>-API: ShareGrant schema
    API-->>-Hook: 201 + ShareGrant
    Hook->>Hook: mutate shares cache key
    Hook-->>Dialog: grantee list updated — alice@example.com appears with "Edit" badge

    Owner->>Dialog: click X to close
    FE->>FE: router.replace("/sheets/42")
```

**States traversed:** default → populated (existing grantees) → invite submitted → grantee added → closed

**Endpoints called:** `GET /api/sheets/workbooks/{workbook_id}/shares`, `POST /api/sheets/workbooks/{workbook_id}/shares`

**Components involved:** AppChromeSheets, ShareDialogContent

---

## Flow 8: Restore a Previous Version

> User opens Version History, previews an older snapshot, and restores the workbook to that state.

```mermaid
sequenceDiagram
    autonumber
    actor U as User
    participant FE as SpreadsheetEditor "/sheets/42"
    participant Dialog as VersionHistory "#versions"
    participant Hook as useVersions
    participant HookW as useWorkbook
    participant API as FastAPI
    participant Svc as versions_service
    participant DB as SQLite

    U->>FE: click HamburgerMenu → "Version History"
    FE->>FE: router.replace("/sheets/42#versions")
    FE->>Dialog: mount VersionHistoryPanel

    Dialog->>+Hook: GET version list
    Hook->>+API: GET /api/sheets/workbooks/42/versions
    API->>+Svc: versions_service.list(workbook_id=42)
    Svc->>+DB: SELECT * FROM version_snapshots WHERE workbook_id=42 ORDER BY snapshot_at DESC
    DB-->>-Svc: VersionSnapshot rows
    Svc-->>-API: { items: [...], total, page }
    API-->>-Hook: 200 + version list
    Hook-->>Dialog: renders timeline list

    U->>Dialog: click snapshot "Before Q3 edits" (id=7)
    Dialog->>Dialog: RestorePreview pane shows snapshot metadata

    U->>Dialog: click "Restore this version"
    Dialog->>+Hook: mutate — POST restore
    Hook->>+API: POST /api/sheets/versions/7/restore
    API->>+Svc: versions_service.restore(snapshot_id=7, current_user_id)
    Svc->>+DB: SELECT snapshot_blob_url FROM version_snapshots WHERE id=7
    DB-->>Svc: blob URL
    Svc->>Svc: deserialize blob → overwrite workbook cells, sheets state
    Svc->>DB: UPDATE cells, sheets WHERE workbook_id=42 (from snapshot data)
    Svc->>DB: INSERT INTO version_snapshots (...) — auto-saves current state before restore
    DB-->>-Svc: Workbook schema (restored state)
    Svc-->>-API: Workbook schema
    API-->>-Hook: 200 + Workbook

    Hook-->>Dialog: restore succeeded
    FE->>FE: router.replace("/sheets/42")
    FE->>HookW: mutate useWorkbook("42")
    FE->>FE: mutate useCells — reload viewport
    FE-->>U: CellGrid refreshes with restored data; toast "Restored to: Before Q3 edits"
```

**States traversed:** loading → populated (history list) → snapshot selected → restoring → restored → editor reloaded

**Endpoints called:** `GET /api/sheets/workbooks/{workbook_id}/versions`, `POST /api/sheets/versions/{id}/restore`

**Components involved:** HamburgerMenu, VersionHistoryPanel, CellGrid, AppChromeSheets

---

**Related docs:** [API_SHEETS.md](./API_SHEETS.md) · [ROUTING_SHEETS.md](./ROUTING_SHEETS.md) · [COMPONENTS_SHEETS.md](./COMPONENTS_SHEETS.md) · [ENTITIES_SHEETS.md](./ENTITIES_SHEETS.md) · [DESIGN_SHEETS.md](./DESIGN_SHEETS.md)

---

*Last updated: 2026-05-25 · Source: docs/reference/flows.md + docs/spec.yaml · Generated by rl-discovery /generate-docs*

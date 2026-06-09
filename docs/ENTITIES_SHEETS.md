# ENTITIES — WPS 365 Sheets Clone

![Status](https://img.shields.io/badge/status-active-success)
![Version](https://img.shields.io/badge/version-1.0.0-blue)
![Stack](https://img.shields.io/badge/stack-Next.js%20%2B%20FastAPI%20%2B%20SQLite-purple)

> **Executive summary** — Per-entity deep dive for all 23 data entities in `rl-wps`. Each section covers field definitions, relationships, indexes, lifecycle states, business rules, and cross-references to API endpoints and screens. See [SCHEMA_SHEETS.md](./SCHEMA_SHEETS.md) for the ER diagram and summary table. Audience: backend engineers. Estimated read time: 18 minutes.

---

## Table of Contents
- [User](#user) · [RoamingFile](#roamingfile) · [Menu](#menu) · [Workbook](#workbook) · [Sheet](#sheet) · [Cell](#cell) · [CellFormat](#cellformat) · [MergedRange](#mergedrange) · [NamedRange](#namedrange) · [Comment](#comment) · [Chart](#chart) · [PivotTable](#pivottable) · [ConditionalFormatRule](#conditionalformatrule) · [DataValidationRule](#datavalidationrule) · [FilterView](#filterview) · [SortSpec](#sortspec) · [Image](#image) · [Shape](#shape) · [Hyperlink](#hyperlink) · [ShareGrant](#sharegrant) · [ProtectedRange](#protectedrange) · [VersionSnapshot](#versionsnapshot) · [Template](#template) · [ExportJob](#exportjob)

---

## User

> Authenticated WPS account; drives avatar, plan status, and all "me" semantics.

### Fields

| Field | Type | Nullable | Description |
|---|---|---|---|
| id | int | No | Primary key (auto-increment) |
| name | str | No | Display name |
| email | str | No | Unique login email |
| avatar_url | str | Yes | CDN URL for profile picture |
| country | str | Yes | ISO country code |
| is_plus | bool | No | WPS Plus subscription status |

### Indexes

| Index | Columns | Purpose |
|---|---|---|
| idx_user_email | (email) | Login lookup and share-invite validation |

### Business Rules

- `current_user_id` from `config.py` is the active user; no multi-user auth in the clone.
- `is_plus` gates premium features (templates, export formats, version history depth).
- `email` must be globally unique.

**Used by:** `GET /api/v3/userinfo` · `useUserInfo()` · Screens: Home, SpreadsheetEditor (AppChromeSheets)

---

## RoamingFile

> A cloud-synced file record; drives the Quick Access / Recent list on the Home screen.

### Fields

| Field | Type | Nullable | Description |
|---|---|---|---|
| fileid | str | No | PK — WPS cloud file ID (string, not int) |
| name | str | No | Display file name |
| app_type | str | No | `"et"` / `"wpp"` / `"wps"` / `"otl"` |
| size | int | Yes | File size in bytes |
| mtime | int | No | Last modified Unix timestamp (seconds) |
| file_src | str | Yes | `"MyCloudDocuments"` or similar |
| group_type | str | Yes | Cloud group type |
| groupid | int | Yes | Cloud group identifier |
| operation | str | Yes | `"open"` / `"create"` / `"modify"` |
| owner_user_id | int | No | FK → User |
| workbook_id | int | Yes | FK → Workbook; set for Sheets files |

### Relationships

| Direction | Target | FK | Cascade |
|---|---|---|---|
| belongs_to | User | owner_user_id | — |
| has_one | Workbook | workbook_id | nullable |

### Indexes

| Index | Columns | Purpose |
|---|---|---|
| idx_roaming_owner_mtime | (owner_user_id, mtime) | Recent files sorted by modified time |
| idx_roaming_app_type | (app_type) | Filter Quick Access by file type |

**Used by:** `GET /api/v5/roaming` · `useRoaming()` · Screen: Home (QuickAccessSection)

---

## Menu

> Left sidebar navigation item; 7 entries (Home, Drive, Apps, Docs, Slides, Sheets, AirPage).

### Fields

| Field | Type | Nullable | Description |
|---|---|---|---|
| id | int | No | Primary key |
| key | str | No | `"Home"` / `"Drive"` / `"Apps"` / `"Docs"` / `"Slides"` / `"Sheets"` / `"AirPage"` |
| pin_state | str | Yes | Pin status for sidebar rail |
| type | str | No | `"permanent"` / `"docs"` |
| weight | int | No | Display order (ascending) |

**Business rules:** Seeded at startup; read-only via the clone API. `weight` determines render order.

**Used by:** `GET /api/docssvr/api/v1/user/menus` · `useMenus()` · Component: Sidebar

---

## Workbook

> Top-level container for a WPS Sheets file; owns sheets, shares, and version history.

### Fields

| Field | Type | Nullable | Description |
|---|---|---|---|
| id | int | No | Primary key |
| name | str | No | Display name |
| owner_user_id | int | No | FK → User |
| app_type | str | No | Always `"et"` for Sheets |
| thumbnail_url | str | Yes | Preview image CDN URL |
| created_at | str | No | ISO 8601 timestamp |
| updated_at | str | No | ISO 8601; updated on any write |
| last_opened_at | str | Yes | ISO 8601; updated on workbook open |
| starred | bool | No | User has starred this file |
| is_template | bool | No | True for template workbooks |
| template_category | str | Yes | Template gallery category |

### Relationships

| Direction | Target | FK | Cascade |
|---|---|---|---|
| belongs_to | User | owner_user_id | — |
| has_many | Sheet | sheet.workbook_id | cascade delete |
| has_many | ShareGrant | share_grant.workbook_id | cascade delete |
| has_many | VersionSnapshot | version_snapshot.workbook_id | cascade delete |
| has_many | NamedRange | named_range.workbook_id | cascade delete |

### Indexes

| Index | Columns | Purpose |
|---|---|---|
| idx_workbook_owner_updated | (owner_user_id, updated_at) | Sorted "My workbooks" list |
| idx_workbook_starred | (starred) | Starred filter |

### Lifecycle

`created` → `active` → `deleted` (soft-delete; `DELETE` returns `{deleted: bool}`)

### Business Rules

- Only `owner_user_id = current_user_id` can DELETE a workbook.
- `name` defaults to `"Untitled Spreadsheet"` if omitted.
- Creating from a template copies all sheets + cells; result has `is_template=false`.

**Used by:** `GET/POST/PATCH/DELETE /api/sheets/workbooks` · `useWorkbook()` · Screens: SpreadsheetEditor, VersionHistory, ShareDialog

---

## Sheet

> A single tab/worksheet within a Workbook; owns cells, charts, and formatting rules.

### Fields

| Field | Type | Nullable | Description |
|---|---|---|---|
| id | int | No | Primary key |
| workbook_id | int | No | FK → Workbook |
| name | str | No | Tab label |
| index | int | No | 0-based position within workbook |
| tab_color | str | Yes | Hex color for tab indicator |
| hidden | bool | No | Tab hidden from SheetTabBar |
| protected | bool | No | Sheet protected from edits |
| view_zoom | int | No | Zoom percent (100 = 100%) |
| view_grid_lines | bool | No | Show grid lines |
| view_headings | bool | No | Show row/col headers |
| freeze_rows | int | No | Rows frozen at top |
| freeze_cols | int | No | Columns frozen at left |

### Indexes

| Index | Columns | Purpose |
|---|---|---|
| idx_sheet_workbook_index | (workbook_id, index) | Ordered tab list |

### Business Rules

- A Workbook must always have at least one Sheet; deleting the last sheet is rejected (400).
- `index` values are kept contiguous; the service reorders on insert/delete.
- Sheet names must be unique within a Workbook.

**Used by:** `GET/POST /api/sheets/workbooks/{id}/sheets`, `PATCH/DELETE /api/sheets/sheets/{id}`, `POST /api/sheets/sheets/{id}/duplicate` · `useSheets()` · Screen: SpreadsheetEditor (SheetTabBar)

---

## Cell

> Atomic data unit at (row, col) intersection; stores raw value, optional formula, and a format reference.

### Fields

| Field | Type | Nullable | Description |
|---|---|---|---|
| id | int | No | Primary key |
| sheet_id | int | No | FK → Sheet |
| row | int | No | 1-based row number |
| col | int | No | 1-based column number (A=1) |
| value | str | Yes | Stringified cell content; cast on read using data_type |
| formula | str | Yes | Formula string e.g. `=SUM(A1:A10)` |
| data_type | str | No | `"text"` / `"number"` / `"date"` / `"boolean"` / `"error"` / `"blank"` |
| computed_value | str | Yes | Cached formula evaluation result |
| format_id | int | Yes | FK → CellFormat; null = sheet default |

### Indexes

| Index | Columns | Purpose |
|---|---|---|
| idx_cell_sheet_row_col | (sheet_id, row, col) UNIQUE | Range reads + single-cell writes |

### Business Rules

- Composite `(sheet_id, row, col)` is unique — upsert on write.
- Range reads: `WHERE sheet_id=? AND row BETWEEN ? AND ? AND col BETWEEN ? AND ?`
- Clearing a cell: sets `value=null`, `formula=null`, `data_type="blank"`.
- Empty cells have no DB row (sparse storage).

**Used by:** `GET/PATCH /api/sheets/sheets/{id}/cells`, `POST /cells/clear`, `POST /cells/format`, `POST /cells/merge` · `useCells()` · Screen: SpreadsheetEditor (CellGrid, FormulaBar)

---

## CellFormat

> Reusable formatting record shared across many cells; deduped via format_id FK.

### Fields

| Field | Type | Nullable | Description |
|---|---|---|---|
| id | int | No | Primary key |
| font_family | str | Yes | Font name |
| font_size | int | Yes | Size in points |
| bold / italic / underline / strikethrough | bool | No | Text decoration flags |
| text_color / fill_color | str | Yes | Hex `#RRGGBB` |
| h_align | str | No | `"left"` / `"center"` / `"right"` |
| v_align | str | No | `"top"` / `"middle"` / `"bottom"` |
| wrap | bool | No | Text wrap within cell |
| number_format | str | No | `"general"` / `"number"` / `"currency"` / `"date"` / `"percentage"` / `"custom"` / … |
| number_format_pattern | str | Yes | Custom pattern e.g. `"#,##0.00"` |
| border_top/right/bottom/left | str | No | `"none"` / `"thin"` / `"medium"` / `"thick"` / `"dashed"` / `"dotted"` |
| border_color | str | Yes | Hex border color |

**Business rules:** Service checks for existing identical record before creating a new one (dedup). Applying to a range creates/reuses one CellFormat row and bulk-updates `format_id` on all cells.

**Used by:** `POST /api/sheets/sheets/{id}/cells/format` · Components: FormatCellsDialogContent, NumberFormatPanel, CellFormatPanel, TextFormatPanel

---

## MergedRange

> A rectangular merge spanning multiple cells; rendered as one merged cell in the grid.

### Fields

| Field | Type | Description |
|---|---|---|
| id | int | Primary key |
| sheet_id | int | FK → Sheet |
| top_row / left_col / bottom_row / right_col | int | 1-based bounds of the merge |

**Indexes:** `idx_merge_sheet` on `(sheet_id)` — merge lookup on viewport render.

**Business rules:** Overlapping merge rejected with 409. Canonical value stored at `(top_row, left_col)`. Unmerge returns `{ unmerged: int }`.

**Used by:** `GET /cells` (response includes `merges`), `POST /cells/merge`, `POST /cells/unmerge` · Component: CellGrid

---

## NamedRange

> Human-readable label for an A1-notation range; usable in formulas and the Name Box.

### Fields

| Field | Type | Nullable | Description |
|---|---|---|---|
| id | int | No | Primary key |
| workbook_id | int | No | FK → Workbook |
| name | str | No | Label e.g. `"SalesData"` |
| sheet_id | int | Yes | FK → Sheet; null = workbook-scoped |
| range_a1 | str | No | e.g. `"Sheet1!A1:B10"` |
| comment | str | Yes | Description |

**Indexes:** `idx_named_workbook_name` on `(workbook_id, name)` — name resolution in formula bar.

**Business rules:** Name must be unique within workbook. Sheet-scoped names override workbook-scoped within that sheet.

**Used by:** `GET/POST /api/sheets/workbooks/{id}/named-ranges`, `PATCH/DELETE /api/sheets/named-ranges/{id}` · Component: NameBox

---

## Comment

> Threaded comment anchored to a cell, with support for nested replies.

### Fields

| Field | Type | Nullable | Description |
|---|---|---|---|
| id | int | No | Primary key |
| sheet_id | int | No | FK → Sheet |
| row / col | int | No | 1-based anchor cell |
| author_user_id | int | No | FK → User |
| body | str | No | Comment text |
| resolved | bool | No | Thread resolved flag |
| created_at / updated_at | str | No | ISO 8601 timestamps |
| thread_root_id | int | Yes | Self-FK for replies; null on root |

**Indexes:** `idx_comment_sheet_pos` on `(sheet_id, row, col)` — comment indicator dots per cell.

**Business rules:** Root comments have `thread_root_id=null`. Deleting root cascades to replies. Only author can edit/delete.

**Used by:** `GET/POST /api/sheets/sheets/{id}/comments`, `PATCH/DELETE /api/sheets/comments/{id}` · `useComments()` · Component: CommentThreadPanel

---

## Chart

> Embedded chart object anchored to a sheet; supports 10 chart families.

### Fields

| Field | Type | Nullable | Description |
|---|---|---|---|
| id | int | No | Primary key |
| sheet_id | int | No | FK → Sheet |
| anchor_row / anchor_col | int | No | 1-based top-left anchor |
| width_px / height_px | int | No | Dimensions in pixels |
| type | str | No | `"column"` / `"line"` / `"pie"` / `"bar"` / `"area"` / `"scatter"` / `"stock"` / `"radar"` / `"combo"` / `"sparkline"` |
| subtype | str | Yes | `"stacked"` / `"clustered"` / `"100-stacked"` |
| title / x_axis_title / y_axis_title | str | Yes | Chart labels |
| data_range | str | No | A1-notation source range |
| theme_color | str | Yes | Hex chart theme color |
| series_json | str | Yes | `[{ name, range, color }]` |
| show_legend / show_data_labels / show_grid_lines | bool | No | Display toggles |

**Business rules:** `type="sparkline"` opens SparklineDialog instead of direct insert. Charts are selected on click; show resize handles + side toolbar.

**Used by:** `GET/POST /api/sheets/sheets/{id}/charts`, `PATCH/DELETE /api/sheets/charts/{id}` · `useCharts()` · Screen: SpreadsheetEditor, ChartEditor

---

## PivotTable

> Embedded pivot table sourced from a data range; supports row/column/value/filter field configuration.

### Fields

| Field | Type | Nullable | Description |
|---|---|---|---|
| id | int | No | Primary key |
| sheet_id | int | No | FK → Sheet |
| anchor_row / anchor_col | int | No | 1-based anchor position |
| source_range | str | No | A1-notation source range |
| rows_json | str | Yes | `[{ field, sort, show_subtotals }]` |
| cols_json | str | Yes | Column field configuration JSON |
| values_json | str | Yes | `[{ field, summarize_by: "SUM"/"AVG"/"COUNT"/…, show_as }]` |
| filters_json | str | Yes | Filter configuration JSON |
| layout | str | No | `"compact"` / `"outline"` / `"tabular"` |
| show_grand_total_rows / show_grand_total_cols | bool | No | Grand total toggles |

**Used by:** `GET/POST /api/sheets/sheets/{id}/pivot-tables`, `PATCH/DELETE /api/sheets/pivot-tables/{id}` · `usePivotTables()` · Screen: PivotTableBuilder · Component: PivotBuilderPanel

---

## ConditionalFormatRule

> Applies formatting to a range when a condition is met; 7 rule types.

### Fields

| Field | Type | Description |
|---|---|---|
| id | int | Primary key |
| sheet_id | int | FK → Sheet |
| range_a1 | str | Target range |
| rule_type | str | `"data_bar"` / `"color_scale"` / `"icon_set"` / `"top_bottom"` / `"duplicate"` / `"custom_formula"` / `"cell_value"` |
| criteria_json | str | JSON-encoded criteria |
| format_json | str | JSON subset of CellFormat fields to apply |
| priority | int | Evaluation order (lower = higher priority) |
| stop_if_true | bool | Stop evaluating subsequent rules on match |

**Business rules:** Rules evaluated in ascending `priority`. `format_json` contains only overridden CellFormat fields.

**Used by:** `GET/POST /api/sheets/sheets/{id}/conditional-formats`, `PATCH/DELETE /api/sheets/conditional-formats/{id}` · Screen: ConditionalFormatDialog

---

## DataValidationRule

> Input validation rule applied to a range; 6 criteria types.

### Fields

| Field | Type | Nullable | Description |
|---|---|---|---|
| id | int | No | Primary key |
| sheet_id | int | No | FK → Sheet |
| range_a1 | str | No | Target range |
| criteria_type | str | No | `"list"` / `"number"` / `"date"` / `"text_length"` / `"custom_formula"` / `"checkbox"` |
| criteria_value | str | Yes | e.g. `"A,B,C"` for list; `">10"` for number |
| input_message | str | Yes | Tooltip on cell focus |
| error_style | str | No | `"stop"` / `"warning"` / `"info"` |
| error_title / error_message | str | Yes | Error dialog content |
| show_dropdown | bool | No | Render dropdown arrow on list rules |

**Used by:** `GET/POST /api/sheets/sheets/{id}/data-validations`, `PATCH/DELETE /api/sheets/data-validations/{id}` · Screen: DataValidationDialog

---

## FilterView

> Saved filter configuration for a named range; toggleable without losing criteria.

### Fields

| Field | Type | Nullable | Description |
|---|---|---|---|
| id | int | No | Primary key |
| sheet_id | int | No | FK → Sheet |
| name | str | No | Display name |
| range_a1 | str | No | Target range |
| criteria_json | str | Yes | Per-column filter criteria JSON |
| hidden_values_json | str | Yes | Values to hide per column JSON |
| enabled | bool | No | Filter currently active |

**Used by:** `GET/POST /api/sheets/sheets/{id}/filter-views`, `DELETE /api/sheets/filter-views/{id}` · Component: FilterDropdownChooser

---

## SortSpec

> Persisted sort specification; supports multi-column sort with direction and data type.

### Fields

| Field | Type | Description |
|---|---|---|
| id | int | Primary key |
| sheet_id | int | FK → Sheet |
| range_a1 | str | Target range |
| columns_json | str | `[{ col, direction: "asc"/"desc", data_type }]` |

**Used by:** `POST /api/sheets/sheets/{id}/sort` · Screen: SortDialog

---

## Image

> Embedded image anchored to a cell position on a Sheet.

### Fields

| Field | Type | Description |
|---|---|---|
| id | int | Primary key |
| sheet_id | int | FK → Sheet |
| anchor_row / anchor_col | int | 1-based anchor |
| width_px / height_px | int | Dimensions |
| src_url | str | Image CDN or data URL |
| alt_text | str (nullable) | Accessibility alt text |

**Used by:** Screen: SpreadsheetEditor · Component: CellGrid (rendered as overlay)

---

## Shape

> Drawing object placed on a sheet via Insert > Shape gallery — covers rectangles, arrows, flowchart symbols, callouts, and freeform paths.

### Fields

| Field | Type | Nullable | Description |
|---|---|---|---|
| id | int | No | Primary key (auto-increment) |
| sheet_id | int | No | FK → Sheet |
| anchor_row | int | No | 1-based cell row the shape is anchored to |
| anchor_col | int | No | 1-based cell column the shape is anchored to |
| offset_x_px | int | No | Sub-pixel X offset inside the anchor cell |
| offset_y_px | int | No | Sub-pixel Y offset inside the anchor cell |
| width_px | int | No | Width in pixels |
| height_px | int | No | Height in pixels |
| kind | str | No | `"rectangle"` / `"rounded_rectangle"` / `"ellipse"` / `"triangle"` / `"line"` / `"arrow"` / `"double_arrow"` / `"diamond"` / `"pentagon"` / `"hexagon"` / `"star"` / `"callout"` / `"speech_bubble"` / `"flowchart_process"` / `"flowchart_decision"` / `"flowchart_terminator"` / `"freeform"` |
| path_json | str | Yes | SVG-style path data; present only when `kind="freeform"` |
| fill_color | str | Yes | Hex fill color; null for stroke-only shapes |
| fill_opacity | int | No | Fill opacity 0–100 |
| stroke_color | str | No | Hex stroke color |
| stroke_width_px | int | No | Stroke width in pixels |
| stroke_style | str | No | `"solid"` / `"dashed"` / `"dotted"` |
| rotation_deg | int | No | Rotation 0–359 degrees |
| z_index | int | No | Stacking order within the sheet (higher = on top) |
| text | str | Yes | Optional in-shape label text |
| text_color | str | Yes | Hex text color |
| font_family | str | Yes | Font name for in-shape text |
| font_size | int | Yes | Font size in pt |
| font_bold | bool | No | Bold flag for in-shape text |
| font_italic | bool | No | Italic flag for in-shape text |
| text_align | str | No | `"left"` / `"center"` / `"right"` |
| created_at | str | No | ISO 8601 timestamp |
| updated_at | str | No | ISO 8601 timestamp; updated on every PATCH |

### Relationships

| Direction | Target | Cardinality | FK column | Cascade |
|---|---|---|---|---|
| belongs_to | Sheet | Many-to-one | sheet_id | cascade delete on Sheet delete |

### Indexes

| Index | Columns | Purpose |
|---|---|---|
| idx_shape_sheet_zindex | (sheet_id, z_index) | Fast "shapes on this sheet" query with stacking order; drives z-order rendering |

### Lifecycle

Shape has no lifecycle states. It is created, updated in-place, and hard-deleted. Deletion returns `{ deleted: bool }`.

### Business Rules

- `z_index` determines stacking when shapes overlap; higher value renders on top. The service assigns the next available `z_index` (MAX + 1) on create.
- `path_json` is only populated and meaningful when `kind="freeform"`. All other shape kinds ignore this field.
- A shape belongs to exactly one sheet and is deleted when its sheet is deleted (cascade).
- `width_px` and `height_px` must be greater than zero; the service rejects non-positive dimensions with 400.
- `rotation_deg` is clamped to 0–359 by the service; clients may send any integer.

### Used by

- **API endpoints:** `GET /api/sheets/sheets/{sheet_id}/shapes` · `POST /api/sheets/sheets/{sheet_id}/shapes` · `PATCH /api/sheets/shapes/{id}` · `DELETE /api/sheets/shapes/{id}`
- **Components:** [ShapeRenderer](./COMPONENTS_SHEETS.md#shaperenderer) (SVG render layer over CellGrid) · [ShapePicker](./COMPONENTS_SHEETS.md#shapepicker) (Insert ribbon gallery overlay) · [ShapeResizeHandles](./COMPONENTS_SHEETS.md#shaperesizehandles) (selection handles)
- **Screen:** SpreadsheetEditor (InsertRibbon → ShapePicker; CellGrid overlay → ShapeRenderer + ShapeResizeHandles)

---

## Hyperlink

> Hyperlink attached to a specific cell; displayed as a clickable link.

### Fields

| Field | Type | Description |
|---|---|---|
| id | int | Primary key |
| sheet_id | int | FK → Sheet |
| row / col | int | 1-based cell position |
| url | str | Link target URL |
| label | str (nullable) | Display text (falls back to URL) |

**Used by:** Component: Cell (renders `<a>` inside cell)

---

## ShareGrant

> Permission record granting view, comment, or edit access to a Workbook.

### Fields

| Field | Type | Nullable | Description |
|---|---|---|---|
| id | int | No | Primary key |
| workbook_id | int | No | FK → Workbook |
| grantee_user_id | int | Yes | FK → User; null when email-only |
| grantee_email | str | No | Grantee's email address |
| permission | str | No | `"view"` / `"comment"` / `"edit"` |
| created_at | str | No | ISO 8601 timestamp |
| created_by_user_id | int | No | FK → User (sharer) |

### Indexes

| Index | Columns | Purpose |
|---|---|---|
| idx_share_workbook_grantee | (workbook_id, grantee_user_id) | Permission check on document open |

### Lifecycle

`pending` (email-only, user not registered) → `active` (`grantee_user_id` populated on registration)

**Business rules:** Only workbook owner can create or delete ShareGrants. `PATCH /shares/{id}` changes permission level.

**Used by:** `GET/POST /api/sheets/workbooks/{id}/shares`, `PATCH/DELETE /api/sheets/shares/{id}` · Screen: ShareDialog

---

## ProtectedRange

> Range with restricted edit access; only listed user IDs may modify cells within it.

### Fields

| Field | Type | Nullable | Description |
|---|---|---|---|
| id | int | No | Primary key |
| sheet_id | int | No | FK → Sheet |
| range_a1 | str | No | Protected range |
| description | str | Yes | Human-readable description |
| allowed_user_ids_json | str | No | JSON array of user IDs |
| created_by_user_id | int | No | FK → User |

**Business rules:** Service checks `allowed_user_ids_json` before processing cell PATCH requests inside this range.

**Used by:** `GET/POST /api/sheets/sheets/{id}/protected-ranges`, `DELETE /api/sheets/protected-ranges/{id}` · Screen: SpreadsheetEditor (ViewRibbon)

---

## VersionSnapshot

> Point-in-time serialized copy of a Workbook; restorable via the History panel.

### Fields

| Field | Type | Nullable | Description |
|---|---|---|---|
| id | int | No | Primary key |
| workbook_id | int | No | FK → Workbook |
| author_user_id | int | No | FK → User who triggered snapshot |
| snapshot_at | str | No | ISO 8601 timestamp |
| label | str | Yes | e.g. `"Before Q3 edits"` |
| snapshot_blob_url | str | No | URL/path to serialized workbook blob |
| size_bytes | int | Yes | Blob size in bytes |

### Indexes

| Index | Columns | Purpose |
|---|---|---|
| idx_version_workbook_at | (workbook_id, snapshot_at) | Chronological history list |

### Lifecycle

`stored` → `restored` (workbook reverted; prior state auto-saved as new snapshot)

**Business rules:** `POST /versions/{id}/restore` returns the restored Workbook. Blob URL storage format is TBD (see DESIGN_SHEETS.md Open Questions).

**Used by:** `GET/POST /api/sheets/workbooks/{id}/versions`, `POST /api/sheets/versions/{id}/restore` · Screen: VersionHistory

---

## Template

> Template workbook in the gallery; users clone it to create new workbooks.

### Fields

| Field | Type | Nullable | Description |
|---|---|---|---|
| id | int | No | Primary key |
| name | str | No | Display name |
| category | str | No | Gallery category (e.g. `"finance"`) |
| thumbnail_url | str | Yes | Preview image CDN URL |
| preview_url | str | Yes | Full-size preview |
| app_type | str | No | `"et"` for Sheets |
| source_workbook_id | int | No | FK → Workbook (template source) |

**Business rules:** Creating from template copies all sheets and cells; result has `is_template=false`. Templates are read-only via the clone API.

**Used by:** `GET /api/sheets/templates`, `POST /api/sheets/workbooks/from-template` · Screen: Home (CreateFileSection)

---

## ExportJob

> Async export task that serializes a Workbook to PDF, PNG, XLSX, or dbsheet.

### Fields

| Field | Type | Nullable | Description |
|---|---|---|---|
| id | int | No | Primary key |
| workbook_id | int | No | FK → Workbook |
| requested_by_user_id | int | No | FK → User |
| format | str | No | `"pdf"` / `"png"` / `"xlsx"` / `"dbsheet"` |
| status | str | No | `"pending"` / `"running"` / `"done"` / `"failed"` |
| result_url | str | Yes | Download URL; populated when `status="done"` |
| created_at | str | No | ISO 8601 |
| finished_at | str | Yes | ISO 8601; populated on completion |

### Lifecycle

`pending` → `running` → `done` (result_url set) · `pending` → `running` → `failed`

**Business rules:** Job created synchronously; caller polls `GET /api/sheets/exports/{id}` until `status="done"`. `result_url` must be non-null before initiating download.

**Used by:** `POST /api/sheets/workbooks/{id}/export`, `GET /api/sheets/exports/{id}` · Screen: SpreadsheetEditor (EfficiencyRibbon, HamburgerMenu)

---

**Related docs:** [SCHEMA_SHEETS.md](./SCHEMA_SHEETS.md) · [API_SHEETS.md](./API_SHEETS.md) · [LLD_SHEETS.md](./LLD_SHEETS.md) · [DESIGN_SHEETS.md](./DESIGN_SHEETS.md)

---

*Last updated: 2026-05-25 · Source: docs/spec.yaml · Generated by rl-discovery /generate-docs · Updated: Shape entity added*

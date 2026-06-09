# API — WPS 365 Sheets Clone

![Status](https://img.shields.io/badge/status-active-success)
![Version](https://img.shields.io/badge/version-1.0.0-blue)
![Stack](https://img.shields.io/badge/stack-Next.js%20%2B%20FastAPI%20%2B%20SQLite-purple)

> **Executive summary** — Complete endpoint reference for the `rl-wps` FastAPI backend (~54 endpoints). Documents method, path, auth, request/response shapes, status codes, and curl examples. Audience: frontend engineers, QA, integration teams. Estimated read time: 12 minutes.

---

## Table of Contents
- [Conventions](#conventions)
- [Endpoint Summary](#endpoint-summary)
- [Auth and Launcher](#auth-and-launcher)
- [Workbooks](#workbooks)
- [Sheets](#sheets)
- [Cells](#cells)
- [Rows and Columns](#rows-and-columns)
- [Named Ranges and Comments](#named-ranges-and-comments)
- [Charts and Pivot Tables](#charts-and-pivot-tables)
- [Shapes](#shapes)
- [Rules: Conditional Format and Data Validation](#rules-conditional-format-and-data-validation)
- [Filter Sort Find Replace](#filter-sort-find-replace)
- [Function Library and Shares](#function-library-and-shares)
- [Versions and Protected Ranges](#versions-and-protected-ranges)
- [Export and Templates](#export-and-templates)

---

## Conventions

| Convention | Value |
|---|---|
| Base URL (dev) | `http://localhost:8000` |
| Route prefix | `/api/` on all backend routes |
| Auth | Session cookie `wps_sid` forwarded by Next.js rewrite |
| List response | `{ items: T[], total: int, page: int }` — always, even without visible pagination |
| Write response | Full resource object (never just `{ id }`) |
| Error shape | `{ detail: string }` (FastAPI default) |
| Timestamps | ISO 8601: `"2026-05-25T10:00:00Z"` |

**HTTP status codes used:**

| Code | Meaning |
|---|---|
| 200 | Successful read or update |
| 201 | Successful create |
| 400 | Validation failure / bad request |
| 401 | Unauthenticated |
| 403 | Forbidden (not authorized) |
| 404 | Resource not found |
| 409 | Conflict (duplicate name, overlapping merge) |

---

## Endpoint Summary

| Method | Path | Description |
|---|---|---|
| GET | /api/v3/userinfo | Current user info |
| GET | /api/docssvr/api/v1/user/menus | Sidebar nav menus |
| GET | /api/v5/roaming | Recent / roaming files |
| GET | /api/sheets/workbooks | List workbooks |
| POST | /api/sheets/workbooks | Create workbook |
| GET | /api/sheets/workbooks/{id} | Get workbook |
| PATCH | /api/sheets/workbooks/{id} | Update workbook |
| DELETE | /api/sheets/workbooks/{id} | Delete workbook |
| GET | /api/sheets/workbooks/{wid}/sheets | List sheets |
| POST | /api/sheets/workbooks/{wid}/sheets | Create sheet |
| PATCH | /api/sheets/sheets/{id} | Update sheet |
| DELETE | /api/sheets/sheets/{id} | Delete sheet |
| POST | /api/sheets/sheets/{id}/duplicate | Duplicate sheet |
| GET | /api/sheets/sheets/{sid}/cells | Get cell range |
| PATCH | /api/sheets/sheets/{sid}/cells | Batch update cells |
| POST | /api/sheets/sheets/{sid}/cells/clear | Clear cell range |
| POST | /api/sheets/sheets/{sid}/cells/format | Apply format to range |
| POST | /api/sheets/sheets/{sid}/cells/merge | Merge range |
| POST | /api/sheets/sheets/{sid}/cells/unmerge | Unmerge range |
| POST | /api/sheets/sheets/{sid}/rows/insert | Insert rows |
| POST | /api/sheets/sheets/{sid}/rows/delete | Delete rows |
| PATCH | /api/sheets/sheets/{sid}/rows/resize | Resize row height |
| POST | /api/sheets/sheets/{sid}/columns/insert | Insert columns |
| POST | /api/sheets/sheets/{sid}/columns/delete | Delete columns |
| PATCH | /api/sheets/sheets/{sid}/columns/resize | Resize column width |
| GET | /api/sheets/workbooks/{wid}/named-ranges | List named ranges |
| POST | /api/sheets/workbooks/{wid}/named-ranges | Create named range |
| PATCH | /api/sheets/named-ranges/{id} | Update named range |
| DELETE | /api/sheets/named-ranges/{id} | Delete named range |
| GET | /api/sheets/sheets/{sid}/comments | List comments |
| POST | /api/sheets/sheets/{sid}/comments | Create comment |
| PATCH | /api/sheets/comments/{id} | Update comment |
| DELETE | /api/sheets/comments/{id} | Delete comment |
| GET | /api/sheets/sheets/{sid}/charts | List charts |
| POST | /api/sheets/sheets/{sid}/charts | Create chart |
| PATCH | /api/sheets/charts/{id} | Update chart |
| DELETE | /api/sheets/charts/{id} | Delete chart |
| GET | /api/sheets/sheets/{sid}/pivot-tables | List pivot tables |
| POST | /api/sheets/sheets/{sid}/pivot-tables | Create pivot table |
| PATCH | /api/sheets/pivot-tables/{id} | Update pivot table |
| DELETE | /api/sheets/pivot-tables/{id} | Delete pivot table |
| GET | /api/sheets/sheets/{sid}/shapes | List shapes |
| POST | /api/sheets/sheets/{sid}/shapes | Create shape |
| PATCH | /api/sheets/shapes/{id} | Update shape |
| DELETE | /api/sheets/shapes/{id} | Delete shape |
| GET | /api/sheets/sheets/{sid}/conditional-formats | List CF rules |
| POST | /api/sheets/sheets/{sid}/conditional-formats | Create CF rule |
| PATCH | /api/sheets/conditional-formats/{id} | Update CF rule |
| DELETE | /api/sheets/conditional-formats/{id} | Delete CF rule |
| GET | /api/sheets/sheets/{sid}/data-validations | List validation rules |
| POST | /api/sheets/sheets/{sid}/data-validations | Create validation rule |
| PATCH | /api/sheets/data-validations/{id} | Update validation rule |
| DELETE | /api/sheets/data-validations/{id} | Delete validation rule |
| GET | /api/sheets/sheets/{sid}/filter-views | List filter views |
| POST | /api/sheets/sheets/{sid}/filter-views | Create filter view |
| DELETE | /api/sheets/filter-views/{id} | Delete filter view |
| POST | /api/sheets/sheets/{sid}/sort | Sort range |
| POST | /api/sheets/sheets/{sid}/find | Find in sheet |
| POST | /api/sheets/sheets/{sid}/replace | Find and replace |
| GET | /api/sheets/functions | Function library |
| GET | /api/sheets/workbooks/{wid}/shares | List share grants |
| POST | /api/sheets/workbooks/{wid}/shares | Create share grant |
| PATCH | /api/sheets/shares/{id} | Update share permission |
| DELETE | /api/sheets/shares/{id} | Revoke share grant |
| GET | /api/sheets/workbooks/{wid}/versions | List version snapshots |
| POST | /api/sheets/workbooks/{wid}/versions | Create version snapshot |
| POST | /api/sheets/versions/{id}/restore | Restore snapshot |
| GET | /api/sheets/sheets/{sid}/protected-ranges | List protected ranges |
| POST | /api/sheets/sheets/{sid}/protected-ranges | Create protected range |
| DELETE | /api/sheets/protected-ranges/{id} | Delete protected range |
| POST | /api/sheets/workbooks/{wid}/export | Create export job |
| GET | /api/sheets/exports/{id} | Get export job status |
| GET | /api/sheets/templates | List templates |
| POST | /api/sheets/workbooks/from-template | Create workbook from template |

---

## Auth and Launcher

### GET /api/v3/userinfo

| | |
|---|---|
| **Auth** | Required |
| **Response** | `200 OK` → UserInfo |

```bash
curl -b "wps_sid=$SESSION" http://localhost:8000/api/v3/userinfo
```

```json
{
  "id": 1, "name": "Kushal Talati", "avatar": "https://cdn.wps.com/avatars/1.png",
  "curtime": 1748131200, "first_login": 0, "is_company_account": false, "is_plus": true,
  "privilege": { "create_group": true, "remain_group_num": 3 },
  "regtime": 1700000000, "roamingswitch": 1, "status": "active",
  "vipinfo": { "enabled": null, "expire_time": 1780000000, "has_ad": 0, "memberid": 101, "name": "WPS Plus" },
  "web_guide_versions": []
}
```

### GET /api/docssvr/api/v1/user/menus

| | |
|---|---|
| **Auth** | Required |
| **Response** | `200 OK` → `{ menus: Menu[] }` |

### GET /api/v5/roaming

| | |
|---|---|
| **Auth** | Required |
| **Query** | `count: int?`, `offset: int?`, `include: str?`, `exts: str?`, `max_mtime: int?`, `intl_include_exts: str?` |
| **Response** | `200 OK` → `{ list: [{ file: RoamingFile, roaming: object }] }` |

---

## Workbooks

### GET /api/sheets/workbooks

| | |
|---|---|
| **Query** | `owner: str?`, `starred: bool?`, `page: int?`, `page_size: int?` |
| **Response** | `200` → `{ items: Workbook[], total: int, page: int }` |

### POST /api/sheets/workbooks

| | |
|---|---|
| **Body** | `{ name: string, template_id?: int }` |
| **Response** | `201` → Workbook |

```bash
curl -b "wps_sid=$SESSION" -X POST http://localhost:8000/api/sheets/workbooks \
     -H "Content-Type: application/json" -d '{ "name": "Q3 Budget" }'
```

```json
{ "id": 42, "name": "Q3 Budget", "owner_user_id": 1, "app_type": "et",
  "thumbnail_url": null, "created_at": "2026-05-25T10:00:00Z",
  "updated_at": "2026-05-25T10:00:00Z", "last_opened_at": null,
  "starred": false, "is_template": false, "template_category": null }
```

### GET /api/sheets/workbooks/{id}

`200` → Workbook · Errors: `401`, `403`, `404`

### PATCH /api/sheets/workbooks/{id}

Body: `{ name?: string, starred?: bool }` · `200` → Workbook · Errors: `400`, `401`, `403`, `404`

### DELETE /api/sheets/workbooks/{id}

`200` → `{ deleted: bool }` · Errors: `401`, `403`, `404`

---

## Sheets

### GET /api/sheets/workbooks/{wid}/sheets

`200` → `{ items: Sheet[], total: int, page: int }`

### POST /api/sheets/workbooks/{wid}/sheets

Body: `{ name: string, index?: int }` · `201` → Sheet · Errors: `409` (duplicate name)

### PATCH /api/sheets/sheets/{id}

Body: `{ name?: str, index?: int, tab_color?: str, hidden?: bool, freeze_rows?: int, freeze_cols?: int, view_zoom?: int, view_grid_lines?: bool, view_headings?: bool }`
`200` → Sheet

### DELETE /api/sheets/sheets/{id}

`200` → `{ deleted: bool }` · Errors: `400` (last sheet)

### POST /api/sheets/sheets/{id}/duplicate

`201` → Sheet (the duplicate)

---

## Cells

### GET /api/sheets/sheets/{sid}/cells

| | |
|---|---|
| **Query** | `range: str` — A1 notation e.g. `"A1:Z100"` |
| **Response** | `200` → `{ cells: Cell[], merges: MergedRange[] }` |

```bash
curl -b "wps_sid=$SESSION" "http://localhost:8000/api/sheets/sheets/1/cells?range=A1%3AZ100"
```

### PATCH /api/sheets/sheets/{sid}/cells

Body: `{ updates: [{ row: int, col: int, value?: str, formula?: str, format_id?: int }] }`
`200` → `{ cells: Cell[] }` (updated cells only)

```bash
curl -b "wps_sid=$SESSION" -X PATCH http://localhost:8000/api/sheets/sheets/1/cells \
     -H "Content-Type: application/json" \
     -d '{ "updates": [{ "row": 1, "col": 1, "value": "Revenue" }] }'
```

### POST /api/sheets/sheets/{sid}/cells/clear

Body: `{ range: str, scope: "values" | "formats" | "all" }` · `200` → `{ cleared: int }`

### POST /api/sheets/sheets/{sid}/cells/format

Body: `{ range: str, format: CellFormat }` · `200` → `{ format_id: int, cells: Cell[] }`

### POST /api/sheets/sheets/{sid}/cells/merge

Body: `{ range: str, kind: "merge_all" | "merge_horizontal" | "merge_vertical" }` · `201` → MergedRange · Errors: `409` (overlap)

### POST /api/sheets/sheets/{sid}/cells/unmerge

Body: `{ range: str }` · `200` → `{ unmerged: int }`

---

## Rows and Columns

All row/column operations require auth and return counts.

| Endpoint | Body | Response |
|---|---|---|
| POST `/rows/insert` | `{ at, count, direction: "above"/"below" }` | `{ inserted: int }` |
| POST `/rows/delete` | `{ start, count }` | `{ deleted: int }` |
| PATCH `/rows/resize` | `{ start, count, height_px }` | `{ resized: int }` |
| POST `/columns/insert` | `{ at, count, direction: "above"/"below" }` | `{ inserted: int }` |
| POST `/columns/delete` | `{ start, count }` | `{ deleted: int }` |
| PATCH `/columns/resize` | `{ start, count, width_px }` | `{ resized: int }` |

All paths are prefixed with `/api/sheets/sheets/{sheet_id}/`.

---

## Named Ranges and Comments

### Named Ranges — `/api/sheets/workbooks/{wid}/named-ranges`

| Method | Body | Response |
|---|---|---|
| GET | — | `{ items: NamedRange[], total, page }` |
| POST | `{ name, range_a1, sheet_id?, comment? }` | `201` → NamedRange · `409` (dup name) |

`PATCH /api/sheets/named-ranges/{id}`: `{ name?, range_a1?, comment? }` → NamedRange

`DELETE /api/sheets/named-ranges/{id}` → `{ deleted: bool }`

### Comments — `/api/sheets/sheets/{sid}/comments`

| Method | Body | Response |
|---|---|---|
| GET | — | `{ items: Comment[], total, page }` |
| POST | `{ row, col, body, thread_root_id? }` | `201` → Comment |

`PATCH /api/sheets/comments/{id}`: `{ body?, resolved? }` → Comment

`DELETE /api/sheets/comments/{id}` → `{ deleted: bool }`

---

## Charts and Pivot Tables

### Charts — `/api/sheets/sheets/{sid}/charts`

| Method | Body | Response |
|---|---|---|
| GET | — | `{ items: Chart[], total, page }` |
| POST | Full Chart object | `201` → Chart |

```bash
curl -b "wps_sid=$SESSION" -X POST http://localhost:8000/api/sheets/sheets/1/charts \
     -H "Content-Type: application/json" \
     -d '{ "anchor_row": 1, "anchor_col": 5, "width_px": 480, "height_px": 300,
           "type": "column", "subtype": "clustered", "title": "Monthly Revenue",
           "data_range": "Sheet1!A1:B6", "show_legend": true, "show_data_labels": false,
           "show_grid_lines": true }'
```

`PATCH /api/sheets/charts/{id}`: partial Chart → Chart

`DELETE /api/sheets/charts/{id}` → `{ deleted: bool }`

### Pivot Tables — `/api/sheets/sheets/{sid}/pivot-tables`

| Method | Body | Response |
|---|---|---|
| GET | — | `{ items: PivotTable[], total, page }` |
| POST | Full PivotTable | `201` → PivotTable |

`PATCH /api/sheets/pivot-tables/{id}`: partial PivotTable → PivotTable

`DELETE /api/sheets/pivot-tables/{id}` → `{ deleted: bool }`

---

## Shapes

Shapes are drawing objects placed on a sheet via Insert > Shape. See [ENTITIES_SHEETS.md — Shape](./ENTITIES_SHEETS.md#shape) for the full field reference.

### GET /api/sheets/sheets/{sheet_id}/shapes

| | |
|---|---|
| **Auth** | Required |
| **Service** | `shapes_service.list_by_sheet()` |
| **Response** | `200 OK` → `{ items: Shape[], total: int, page: int }` |
| **Errors** | `401 Unauthorized`, `404 Sheet not found` |

```bash
curl -b "wps_sid=$SESSION" \
     "http://localhost:8000/api/sheets/sheets/1/shapes"
```

```json
{
  "items": [
    {
      "id": 3, "sheet_id": 1, "anchor_row": 2, "anchor_col": 3,
      "offset_x_px": 0, "offset_y_px": 0, "width_px": 120, "height_px": 80,
      "kind": "rectangle", "path_json": null,
      "fill_color": "#4A90D9", "fill_opacity": 100,
      "stroke_color": "#2C5F8A", "stroke_width_px": 1, "stroke_style": "solid",
      "rotation_deg": 0, "z_index": 1,
      "text": "Q3 Revenue", "text_color": "#FFFFFF",
      "font_family": "Manrope", "font_size": 11,
      "font_bold": true, "font_italic": false, "text_align": "center",
      "created_at": "2026-05-25T10:00:00Z", "updated_at": "2026-05-25T10:00:00Z"
    }
  ],
  "total": 1,
  "page": 1
}
```

### POST /api/sheets/sheets/{sheet_id}/shapes

| | |
|---|---|
| **Auth** | Required |
| **Service** | `shapes_service.create()` |
| **Body** | Full Shape object (id, created_at, updated_at omitted; assigned by server) |
| **Response** | `201 Created` → Shape |
| **Errors** | `400 Bad Request` (invalid dimensions or rotation), `401`, `404` |

```bash
curl -b "wps_sid=$SESSION" -X POST \
     http://localhost:8000/api/sheets/sheets/1/shapes \
     -H "Content-Type: application/json" \
     -d '{
       "anchor_row": 5, "anchor_col": 2,
       "offset_x_px": 4, "offset_y_px": 2,
       "width_px": 200, "height_px": 100,
       "kind": "arrow",
       "fill_color": "#1AB17C", "fill_opacity": 80,
       "stroke_color": "#0E7A56", "stroke_width_px": 2, "stroke_style": "solid",
       "rotation_deg": 0,
       "text": null, "text_color": null,
       "font_family": null, "font_size": 11,
       "font_bold": false, "font_italic": false, "text_align": "center"
     }'
```

```json
{
  "id": 4, "sheet_id": 1, "anchor_row": 5, "anchor_col": 2,
  "offset_x_px": 4, "offset_y_px": 2, "width_px": 200, "height_px": 100,
  "kind": "arrow", "path_json": null,
  "fill_color": "#1AB17C", "fill_opacity": 80,
  "stroke_color": "#0E7A56", "stroke_width_px": 2, "stroke_style": "solid",
  "rotation_deg": 0, "z_index": 2,
  "text": null, "text_color": null,
  "font_family": null, "font_size": 11,
  "font_bold": false, "font_italic": false, "text_align": "center",
  "created_at": "2026-05-25T10:05:00Z", "updated_at": "2026-05-25T10:05:00Z"
}
```

### PATCH /api/sheets/shapes/{id}

| | |
|---|---|
| **Auth** | Required |
| **Service** | `shapes_service.update()` |
| **Body** | Partial Shape — any subset of mutable fields |
| **Response** | `200 OK` → Shape (full object) |
| **Errors** | `400`, `401`, `404` |

```bash
curl -b "wps_sid=$SESSION" -X PATCH \
     http://localhost:8000/api/sheets/shapes/4 \
     -H "Content-Type: application/json" \
     -d '{ "fill_color": "#EE352F", "rotation_deg": 45, "text": "Revised" }'
```

> **Note:** `z_index` may be updated via PATCH to reorder shapes. The service does not auto-compact z_index values — clients manage explicit stacking order.

### DELETE /api/sheets/shapes/{id}

| | |
|---|---|
| **Auth** | Required |
| **Service** | `shapes_service.delete()` |
| **Response** | `200 OK` → `{ deleted: bool }` |
| **Errors** | `401`, `404` |

```bash
curl -b "wps_sid=$SESSION" -X DELETE \
     http://localhost:8000/api/sheets/shapes/4
```

```json
{ "deleted": true }
```

---

## Rules: Conditional Format and Data Validation

### Conditional Formats — `/api/sheets/sheets/{sid}/conditional-formats`

| Method | Body | Response |
|---|---|---|
| GET | — | `{ items: ConditionalFormatRule[], total, page }` |
| POST | Full ConditionalFormatRule | `201` → ConditionalFormatRule |

`PATCH /api/sheets/conditional-formats/{id}` · `DELETE /api/sheets/conditional-formats/{id}`

### Data Validations — `/api/sheets/sheets/{sid}/data-validations`

| Method | Body | Response |
|---|---|---|
| GET | — | `{ items: DataValidationRule[], total, page }` |
| POST | Full DataValidationRule | `201` → DataValidationRule |

`PATCH /api/sheets/data-validations/{id}` · `DELETE /api/sheets/data-validations/{id}`

---

## Filter Sort Find Replace

### Filter Views — `/api/sheets/sheets/{sid}/filter-views`

| Method | Body | Response |
|---|---|---|
| GET | — | `{ items: FilterView[], total, page }` |
| POST | Full FilterView | `201` → FilterView |
| DELETE `/filter-views/{id}` | — | `{ deleted: bool }` |

### Sort

`POST /api/sheets/sheets/{sid}/sort`
Body: `{ range_a1: str, columns_json: str }` → `{ sorted: int }`

### Find

`POST /api/sheets/sheets/{sid}/find`
Body: `{ query, match_case, whole_cell, in_formulas }` → `{ matches: [{ row, col, snippet }] }`

### Replace

`POST /api/sheets/sheets/{sid}/replace`
Body: `{ find, replace, match_case, whole_cell, scope }` → `{ replaced: int }`

---

## Function Library and Shares

### Function Library

`GET /api/sheets/functions?category=<key>`

Categories: `"recently_used"` / `"financial"` / `"logical"` / `"text"` / `"date_time"` / `"lookup_reference"` / `"math_trig"` / `"statistical"` / `"engineering"` / `"information"` / `"database"` / `"cross_table"`

Response: `{ categories: [{ key, label, functions: [{ name, signature, description }] }] }`

### Shares — `/api/sheets/workbooks/{wid}/shares`

| Method | Body | Response |
|---|---|---|
| GET | — | `{ items: ShareGrant[], total, page }` |
| POST | `{ grantee_email, permission: "view"/"comment"/"edit" }` | `201` → ShareGrant · `409` (already shared) |

```bash
curl -b "wps_sid=$SESSION" -X POST http://localhost:8000/api/sheets/workbooks/42/shares \
     -H "Content-Type: application/json" \
     -d '{ "grantee_email": "alice@example.com", "permission": "edit" }'
```

`PATCH /api/sheets/shares/{id}`: `{ permission }` → ShareGrant

`DELETE /api/sheets/shares/{id}` → `{ deleted: bool }`

---

## Versions and Protected Ranges

### Versions — `/api/sheets/workbooks/{wid}/versions`

| Method | Body | Response |
|---|---|---|
| GET | — | `{ items: VersionSnapshot[], total, page }` |
| POST | `{ label?: str }` | `201` → VersionSnapshot |

`POST /api/sheets/versions/{id}/restore` → `200` → Workbook (restored state)

```bash
curl -b "wps_sid=$SESSION" -X POST http://localhost:8000/api/sheets/versions/7/restore
```

### Protected Ranges — `/api/sheets/sheets/{sid}/protected-ranges`

| Method | Body | Response |
|---|---|---|
| GET | — | `{ items: ProtectedRange[], total, page }` |
| POST | Full ProtectedRange | `201` → ProtectedRange |
| DELETE `/protected-ranges/{id}` | — | `{ deleted: bool }` |

---

## Export and Templates

### POST /api/sheets/workbooks/{wid}/export

Body: `{ format: "pdf" | "png" | "xlsx" | "dbsheet" }` · `201` → ExportJob (status=`"pending"`)

### GET /api/sheets/exports/{id}

Poll for status. `200` → ExportJob

```json
{ "id": 5, "workbook_id": 42, "requested_by_user_id": 1, "format": "xlsx",
  "status": "done", "result_url": "https://storage.wps.com/exports/abc123.xlsx",
  "created_at": "2026-05-25T10:00:00Z", "finished_at": "2026-05-25T10:00:05Z" }
```

### GET /api/sheets/templates

Query: `category: str?`, `page: int?`, `page_size: int?` · `200` → `{ items: Template[], total, page }`

### POST /api/sheets/workbooks/from-template

Body: `{ template_id: int, name: str }` · `201` → Workbook · Errors: `404` (template not found)

---

**Related docs:** [SCHEMA_SHEETS.md](./SCHEMA_SHEETS.md) · [ENTITIES_SHEETS.md](./ENTITIES_SHEETS.md) · [ROUTING_SHEETS.md](./ROUTING_SHEETS.md) · [SEQUENCE_DIAGRAMS_SHEETS.md](./SEQUENCE_DIAGRAMS_SHEETS.md)

---

*Last updated: 2026-05-25 · Source: docs/spec.yaml · Generated by rl-discovery /generate-docs · Updated: Shapes section added (4 endpoints)*

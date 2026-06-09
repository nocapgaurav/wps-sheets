# SCHEMA — WPS 365 Sheets Clone

![Status](https://img.shields.io/badge/status-active-success)
![Version](https://img.shields.io/badge/version-1.0.0-blue)
![Stack](https://img.shields.io/badge/stack-Next.js%20%2B%20FastAPI%20%2B%20SQLite-purple)

> **Executive summary** — This document provides a high-level view of the 23-entity data model for `rl-wps`, including an ER diagram, an entity summary table, and indexing overview. It is the entry point for engineers who need to understand data relationships before writing queries or migrations. For per-entity field-level detail, see [ENTITIES_SHEETS.md](./ENTITIES_SHEETS.md). Estimated read time: 6 minutes.

---

## Table of Contents
- [ER Diagram](#er-diagram)
- [Entity Summary Table](#entity-summary-table)
- [Index Overview](#index-overview)
- [Naming Conventions](#naming-conventions)
- [Migration History](#migration-history)

---

## ER Diagram

```mermaid
erDiagram
    USER {
        int id PK
        str email
        str name
        bool is_plus
    }
    ROAMING_FILE {
        str fileid PK
        int owner_user_id FK
        int workbook_id FK
        str app_type
        int mtime
    }
    MENU {
        int id PK
        str key
        int weight
    }
    WORKBOOK {
        int id PK
        int owner_user_id FK
        str name
        bool starred
        bool is_template
    }
    SHEET {
        int id PK
        int workbook_id FK
        str name
        int index
        bool hidden
    }
    CELL {
        int id PK
        int sheet_id FK
        int format_id FK
        int row
        int col
        str value
        str formula
    }
    CELL_FORMAT {
        int id PK
        str font_family
        int font_size
        bool bold
        str fill_color
        str number_format
    }
    MERGED_RANGE {
        int id PK
        int sheet_id FK
        int top_row
        int left_col
        int bottom_row
        int right_col
    }
    NAMED_RANGE {
        int id PK
        int workbook_id FK
        int sheet_id FK
        str name
        str range_a1
    }
    COMMENT {
        int id PK
        int sheet_id FK
        int author_user_id FK
        int thread_root_id FK
        int row
        int col
        bool resolved
    }
    CHART {
        int id PK
        int sheet_id FK
        str type
        str data_range
    }
    PIVOT_TABLE {
        int id PK
        int sheet_id FK
        str source_range
        str layout
    }
    CONDITIONAL_FORMAT_RULE {
        int id PK
        int sheet_id FK
        str rule_type
        int priority
    }
    DATA_VALIDATION_RULE {
        int id PK
        int sheet_id FK
        str criteria_type
    }
    FILTER_VIEW {
        int id PK
        int sheet_id FK
        bool enabled
    }
    SORT_SPEC {
        int id PK
        int sheet_id FK
        str range_a1
    }
    IMAGE {
        int id PK
        int sheet_id FK
        str src_url
    }
    SHAPE {
        int id PK
        int sheet_id FK
        str kind
        int z_index
        str fill_color
        str stroke_color
    }
    HYPERLINK {
        int id PK
        int sheet_id FK
        int row
        int col
        str url
    }
    SHARE_GRANT {
        int id PK
        int workbook_id FK
        int grantee_user_id FK
        str permission
    }
    PROTECTED_RANGE {
        int id PK
        int sheet_id FK
        str range_a1
    }
    VERSION_SNAPSHOT {
        int id PK
        int workbook_id FK
        int author_user_id FK
        str snapshot_at
    }
    TEMPLATE {
        int id PK
        int source_workbook_id FK
        str category
    }
    EXPORT_JOB {
        int id PK
        int workbook_id FK
        int requested_by_user_id FK
        str status
        str format
    }

    USER ||--o{ ROAMING_FILE : "owns"
    USER ||--o{ WORKBOOK : "owns"
    USER ||--o{ COMMENT : "authors"
    USER ||--o{ SHARE_GRANT : "receives"
    USER ||--o{ VERSION_SNAPSHOT : "authors"
    USER ||--o{ EXPORT_JOB : "requests"

    WORKBOOK ||--o{ SHEET : "contains"
    WORKBOOK ||--o{ SHARE_GRANT : "has"
    WORKBOOK ||--o{ NAMED_RANGE : "has"
    WORKBOOK ||--o{ VERSION_SNAPSHOT : "has"
    WORKBOOK ||--o{ EXPORT_JOB : "has"
    WORKBOOK ||--o| TEMPLATE : "sourced from"
    ROAMING_FILE }o--|| WORKBOOK : "links to"

    SHEET ||--o{ CELL : "contains"
    SHEET ||--o{ MERGED_RANGE : "has"
    SHEET ||--o{ CHART : "has"
    SHEET ||--o{ PIVOT_TABLE : "has"
    SHEET ||--o{ CONDITIONAL_FORMAT_RULE : "has"
    SHEET ||--o{ DATA_VALIDATION_RULE : "has"
    SHEET ||--o{ FILTER_VIEW : "has"
    SHEET ||--o{ SORT_SPEC : "has"
    SHEET ||--o{ IMAGE : "has"
    SHEET ||--o{ SHAPE : "has"
    SHEET ||--o{ HYPERLINK : "has"
    SHEET ||--o{ COMMENT : "has"
    SHEET ||--o{ PROTECTED_RANGE : "has"

    CELL }o--|| CELL_FORMAT : "uses"
    COMMENT }o--o| COMMENT : "replies to"
    TEMPLATE }o--|| WORKBOOK : "source"
```

---

## Entity Summary Table

| Entity | Description | Est. Row Count | Foreign Keys | Index Count |
|---|---|---|---|---|
| User | Authenticated WPS user (avatar, plan status) | 1–10 (single-tenant clone) | — | 1 (email) |
| RoamingFile | Recent / cloud-synced file entry; drives Quick Access list | 10–500 per user | owner_user_id, workbook_id | 2 |
| Menu | Sidebar navigation item (Home, Drive, Docs, etc.) | 7 (static) | — | 0 |
| Workbook | A WPS Sheets file; top-level container | 10–1000 | owner_user_id | 2 |
| Sheet | A tab within a Workbook | 1–50 per workbook | workbook_id | 1 |
| Cell | Atomic data unit at (row, col) | 100–1M per sheet | sheet_id, format_id | 1 (composite unique) |
| CellFormat | Reusable formatting record; shared across cells | 1–5000 (deduped) | — | 0 |
| MergedRange | A merge spanning a rectangular block of cells | 0–200 per sheet | sheet_id | 1 |
| NamedRange | Named A1-notation range scoped to workbook or sheet | 0–100 per workbook | workbook_id | 1 |
| Comment | Threaded comment anchored to a cell | 0–1000 per sheet | sheet_id, author_user_id, thread_root_id | 1 |
| Chart | An embedded chart object on a sheet | 0–20 per sheet | sheet_id | 0 |
| PivotTable | An embedded pivot table anchored to a range | 0–10 per sheet | sheet_id | 0 |
| ConditionalFormatRule | A conditional formatting rule applied to a range | 0–50 per sheet | sheet_id | 0 |
| DataValidationRule | Input validation rule applied to a range | 0–50 per sheet | sheet_id | 0 |
| FilterView | A saved filter configuration for a range | 0–20 per sheet | sheet_id | 0 |
| SortSpec | A persisted sort order for a range | 0–10 per sheet | sheet_id | 0 |
| Image | An embedded image anchored to a cell | 0–20 per sheet | sheet_id | 0 |
| Shape | Drawing object placed on a sheet (Insert > Shape gallery) | 0–50 per sheet | sheet_id | 1 |
| Hyperlink | A hyperlink attached to a specific cell | 0–100 per sheet | sheet_id | 0 |
| ShareGrant | A permission grant (view/comment/edit) for a Workbook | 0–50 per workbook | workbook_id, grantee_user_id | 1 |
| ProtectedRange | A range with restricted edit access | 0–20 per sheet | sheet_id | 0 |
| VersionSnapshot | A point-in-time save of a Workbook | 0–100 per workbook | workbook_id, author_user_id | 1 |
| Template | A template workbook available in the gallery | 10–200 | source_workbook_id | 0 |
| ExportJob | An async export task (PDF, XLSX, PNG, dbsheet) | 0–500 | workbook_id, requested_by_user_id | 0 |

> **Note:** Row count estimates assume a single-tenant development clone. Production multi-tenant scale is out of scope.

---

## Index Overview

| Table | Index Name | Columns | Purpose |
|---|---|---|---|
| user | idx_user_email | (email) | Lookup by email on login / share invite |
| roaming_file | idx_roaming_owner_mtime | (owner_user_id, mtime) | Paginated recent files, sorted by modified time |
| roaming_file | idx_roaming_app_type | (app_type) | Filter Quick Access by file type |
| workbook | idx_workbook_owner_updated | (owner_user_id, updated_at) | "My workbooks" sorted by last edit |
| workbook | idx_workbook_starred | (starred) | Starred files filter |
| sheet | idx_sheet_workbook_index | (workbook_id, index) | Ordered tab list within a workbook |
| cell | idx_cell_sheet_row_col | (sheet_id, row, col) | Unique composite — range reads, cell writes |
| merged_range | idx_merge_sheet | (sheet_id) | Merge lookup on viewport render |
| named_range | idx_named_workbook_name | (workbook_id, name) | Name resolution in formula bar |
| comment | idx_comment_sheet_pos | (sheet_id, row, col) | Comment indicators per cell |
| share_grant | idx_share_workbook_grantee | (workbook_id, grantee_user_id) | Permission check on document open |
| shape | idx_shape_sheet_zindex | (sheet_id, z_index) | Ordered z-stack rendering; fast "shapes on this sheet" with stacking order |
| version_snapshot | idx_version_workbook_at | (workbook_id, snapshot_at) | Chronological history list |

---

## Naming Conventions

| Convention | Rule | Example |
|---|---|---|
| Table names | Snake_case, plural | `workbooks`, `cell_formats`, `version_snapshots` |
| Column names | Snake_case | `owner_user_id`, `tab_color`, `freeze_rows` |
| Primary keys | `id` (integer, auto-increment) | `id` |
| Foreign keys | `{referenced_entity}_id` | `workbook_id`, `author_user_id` |
| Boolean columns | Prefix with `is_` or use affirmative adjective | `is_plus`, `starred`, `hidden`, `bold` |
| JSON columns | Suffix with `_json` | `series_json`, `rows_json`, `criteria_json` |
| Timestamp columns | Suffix with `_at` | `created_at`, `updated_at`, `snapshot_at` |
| URL columns | Suffix with `_url` | `avatar_url`, `thumbnail_url`, `src_url` |

---

## Migration History

<!-- TODO: Migration history will be populated once Alembic versions are generated. Run `alembic history` inside backend/ to list applied revisions. -->

Migrations are managed with Alembic. Run `pnpm migrate` from the project root to apply all pending migrations. Run `pnpm reset` to drop and re-create the database with seed data.

---

**Related docs:** [ENTITIES_SHEETS.md](./ENTITIES_SHEETS.md) · [API_SHEETS.md](./API_SHEETS.md) · [LLD_SHEETS.md](./LLD_SHEETS.md) · [DESIGN_SHEETS.md](./DESIGN_SHEETS.md)

---

*Last updated: 2026-05-25 · Source: docs/spec.yaml · Generated by rl-discovery /generate-docs · Updated: Shape entity added*

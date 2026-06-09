# DECISIONS — WPS 365 Sheets Clone

![Status](https://img.shields.io/badge/status-active-success)
![Version](https://img.shields.io/badge/version-1.0.0-blue)
![Stack](https://img.shields.io/badge/stack-Next.js%20%2B%20FastAPI%20%2B%20SQLite-purple)

> **Executive summary** — Architectural Decision Records (ADRs) for `rl-wps`. Captures the rationale behind major structural choices so that future engineers understand not just what was decided, but why, and what alternatives were rejected. Audience: all engineers, tech leads, and engineering managers. Estimated read time: 10 minutes.

---

## Table of Contents
- [ADR-001: Stack Choice](#adr-001-stack-choice)
- [ADR-002: All Endpoints API-Prefixed](#adr-002-all-endpoints-api-prefixed)
- [ADR-003: Storage Shape Separate from Wire Shape](#adr-003-storage-shape-separate-from-wire-shape)
- [ADR-004: Cells as Individual SQL Rows](#adr-004-cells-as-individual-sql-rows)
- [ADR-005: CellFormat as a Separate Deduped Table](#adr-005-cellformat-as-a-separate-deduped-table)
- [ADR-006: Lists Always Return items-total-page](#adr-006-lists-always-return-items-total-page)
- [ADR-007: Dialog Screens as Hash Routes](#adr-007-dialog-screens-as-hash-routes)
- [ADR-008: SWR as Mandatory Data-Fetching Library](#adr-008-swr-as-mandatory-data-fetching-library)
- [ADR-009: spec.yaml as Single Source of Truth](#adr-009-specyaml-as-single-source-of-truth)
- [ADR-010: LLD Enforcement via Git Hooks](#adr-010-lld-enforcement-via-git-hooks)

---

## ADR-001: Stack Choice

| | |
|---|---|
| **Status** | Accepted |
| **Date** | 2026-05-25 |
| **Deciders** | Scaler RL team |

### Context

The project requires a full-stack web clone of WPS 365 Sheets — a complex spreadsheet editor. The stack must support fast iteration, typed APIs, and a developer-friendly local setup.

### Decision

Next.js 14 (App Router) for the frontend; FastAPI + SQLAlchemy for the backend; SQLite as the database; pnpm and uv as package managers.

### Consequences

**Positive:**
- Next.js App Router provides nested layouts that map cleanly to the launcher/editor chrome split.
- FastAPI + Pydantic enforces typed API contracts at the framework level.
- SQLite is zero-config and portable — a single `data.db` file captures the entire state.
- pnpm and uv are fast and deterministic.

**Negative:**
- SQLite does not support concurrent writes from multiple processes — irrelevant for a single-developer RL project but would need replacing for production multi-user scale.
- App Router is newer than Pages Router; some ecosystem libraries lag behind.

### Alternatives Considered

- Django + React (Pages Router): Slower API iteration; no async ORM out of the box.
- Express + Prisma: JavaScript-only stack; weaker typing discipline than Python + Pydantic.
- PostgreSQL instead of SQLite: Over-engineered for a single-tenant clone; adds infra complexity.

---

## ADR-002: All Endpoints API-Prefixed

| | |
|---|---|
| **Status** | Accepted |
| **Date** | 2026-05-25 |
| **Deciders** | Scaler RL team |

### Context

The reference WPS API uses paths like `/v3/userinfo` and `/docssvr/api/v1/...`. The Next.js rewrite config must distinguish frontend routes from backend API calls cleanly.

### Decision

Every backend FastAPI route is prefixed with `/api/`. The Next.js `next.config.mjs` rewrites `/api/*` to `http://localhost:8000/api/*` in development and to the production backend URL in staging.

### Consequences

**Positive:**
- Frontend can call `/api/v3/userinfo` without hardcoding `localhost:8000`.
- Single rewrite rule handles all backend traffic — no per-route proxy config.
- Reference API paths are preserved exactly after the `/api/` prefix is stripped on the wire.

**Negative:**
- Engineers must remember to add the `/api/` prefix manually when writing new routes — easy to forget.

### Alternatives Considered

- Per-route Next.js API routes (BFF pattern): More complex; duplicates schema validation.
- Direct frontend-to-backend calls with `localhost:8000`: Breaks in production and CORS-blocks in development.

---

## ADR-003: Storage Shape Separate from Wire Shape

| | |
|---|---|
| **Status** | Accepted |
| **Date** | 2026-05-25 |
| **Deciders** | Scaler RL team |

### Context

SQLAlchemy models often contain internal fields (e.g. `deleted_at`, raw FK integers) that should not be exposed on the API. Conversely, response shapes sometimes include computed fields that don't exist in the DB (e.g. `share_count`).

### Decision

Storage shape (SQLAlchemy models in `models/`) and wire shape (Pydantic schemas in `schemas/`) are kept in separate files and never directly imported across the boundary. Routers only import schemas; repositories only import models.

### Consequences

**Positive:**
- Wire shape can evolve independently of the DB schema.
- Accidental exposure of internal fields is prevented at the import boundary.
- Pydantic `model_validate(orm_object, from_attributes=True)` is the only translation point.

**Negative:**
- Requires maintaining two parallel type definitions per entity.
- Adds boilerplate for simple CRUD resources.

### Alternatives Considered

- Single Pydantic model used for both storage and wire: Tight coupling; breaks when the DB schema needs an internal field.
- SQLModel (merged SQLAlchemy + Pydantic): Reduces boilerplate but loses the explicit boundary enforcement.

---

## ADR-004: Cells as Individual SQL Rows

| | |
|---|---|
| **Status** | Accepted |
| **Date** | 2026-05-25 |
| **Deciders** | Scaler RL team |

### Context

A spreadsheet sheet can have up to 1,048,576 rows × 16,384 columns. Storing every cell is impractical. The question is how to model non-empty cells.

### Decision

Each non-empty cell is stored as an individual row in the `cells` table with a composite unique index on `(sheet_id, row, col)`. Empty cells have no DB row (sparse storage). Range reads use `WHERE row BETWEEN ? AND ? AND col BETWEEN ? AND ?`.

### Consequences

**Positive:**
- Range queries are indexed and fast — no need to deserialize a blob.
- Partial cell updates (`PATCH /cells`) write exactly the changed cells; no read-modify-write of a full sheet blob.
- Filtering by formula (`in_formulas`) or value is a simple SQL predicate.
- Composite index enforces uniqueness at the DB level.

**Negative:**
- High row count for dense sheets — a 1000-row × 26-column fully-populated sheet has 26,000 rows.
- Upsert semantics (`INSERT OR REPLACE`) must be used carefully to avoid row ID churn.

### Alternatives Considered

- JSON blob per sheet: Simple writes; impossible to query by range without loading the whole sheet.
- Row-per-row JSON (one DB row per spreadsheet row, cells as JSON within): Still requires deserialization for partial updates; range-across-rows is expensive.

---

## ADR-005: CellFormat as a Separate Deduped Table

| | |
|---|---|
| **Status** | Accepted |
| **Date** | 2026-05-25 |
| **Deciders** | Scaler RL team |

### Context

A typical spreadsheet has many cells sharing the same format (e.g., a header style applied to 50 column headers, or a currency format across 200 cells). Repeating 20 format fields per cell would bloat the `cells` table significantly.

### Decision

CellFormat is stored in its own table. Cells reference a `format_id` FK. Before creating a new CellFormat, the service checks for an existing identical record and reuses its `id` (deduplication).

### Consequences

**Positive:**
- Storage reduction ~10× for typical workbooks (a single CellFormat row shared by hundreds of cells).
- Format changes propagate instantly — updating the CellFormat record affects all cells that reference it.
- Clean separation: the format contract (19 fields) is independently versioned.

**Negative:**
- Deduplication logic adds complexity to the `cells_service.apply_format()` method.
- Batch format application (`POST /cells/format`) requires finding or creating one CellFormat and then bulk-updating `format_id` on many Cell rows — two queries instead of one.

### Alternatives Considered

- Inline format columns on Cell: Simpler reads; massive row width; no deduplication.
- Inline JSON format field on Cell: Flexible; impossible to query format properties; no deduplication.

---

## ADR-006: Lists Always Return items-total-page

| | |
|---|---|
| **Status** | Accepted |
| **Date** | 2026-05-25 |
| **Deciders** | Scaler RL team |

### Context

The reference WPS API uses various list response shapes. The clone must reproduce these 1:1, but also needs a consistent contract for frontend hooks to rely on.

### Decision

All list endpoints return `{ items: T[], total: int, page: int }` — even when pagination is not visible in the UI. The `total` field enables frontend hooks to know whether there are more pages without an additional count query. `page` is 1-based.

### Consequences

**Positive:**
- Frontend hooks can generically handle any list response with the same `{ items, total, page }` destructuring.
- Adding visible pagination later requires no API changes — the data is already there.
- Consistent shape reduces cognitive overhead across 20+ list endpoints.

**Negative:**
- `COUNT(*)` is an extra query per list endpoint. For SQLite at small scale, this is negligible.
- Slight over-engineering for resources like `Menu` that will always have 7 items.

### Alternatives Considered

- Return a plain array: Simpler; breaks when pagination is needed later; inconsistent with the reference shape for some endpoints.
- Return `{ data: T[], meta: { total, page } }`: Inconsistent with WPS reference shape.

---

## ADR-007: Dialog Screens as Hash Routes

| | |
|---|---|
| **Status** | Accepted |
| **Date** | 2026-05-25 |
| **Deciders** | Scaler RL team |

### Context

The spreadsheet editor has 10 dialogs (Format Cells, Sort, Filter, Find/Replace, Conditional Format, Data Validation, Insert Function, Pivot Builder, Share, Version History). Each needs a navigable URL so that:
- Deep links work (e.g., a URL that opens the Share dialog directly).
- The browser Back button closes the dialog.
- The workbook route params (`workbookId`) are not lost when opening a dialog.

### Decision

Dialogs are mounted on the SpreadsheetEditor page and triggered by URL hash (e.g., `/sheets/42#format-cells`). A `useHashParam()` hook reads `window.location.hash` and the page conditionally renders the appropriate dialog component.

### Consequences

**Positive:**
- Workbook route params are preserved across dialog open/close.
- Browser Back closes dialog naturally (hash change registers as navigation).
- Hash-based deep links are shareable.

**Negative:**
- Hash routing is not a first-class Next.js App Router primitive — requires a custom `useHashParam()` hook.
- Server-side rendering cannot read the hash (it's client-only) — dialog must hydrate on the client.

### Alternatives Considered

- Separate routes (`/sheets/42/format-cells`): Cleaner URL; forces re-fetch of workbook data on each dialog navigation.
- React state only (no URL): Dialogs are not linkable; Back button doesn't close them.
- Next.js parallel routes + intercepting routes: Possible but complex; adds nested `layout.tsx` files for each dialog.

---

## ADR-008: SWR as Mandatory Data-Fetching Library

| | |
|---|---|
| **Status** | Accepted |
| **Date** | 2026-05-25 |
| **Deciders** | Scaler RL team |

### Context

The frontend needs a consistent, cached, type-safe way to fetch and mutate data. The project CLAUDE.md explicitly mandates SWR.

### Decision

All frontend data fetching uses SWR (`useSWR`) and SWR mutations (`useSWRMutation`). Raw `fetch()` calls in components are prohibited. Every resource is wrapped in a typed hook in `lib/hooks/`.

### Consequences

**Positive:**
- SWR cache invalidation via `mutate(key)` is simple and consistent.
- Stale-while-revalidate provides optimistic UX (data appears immediately on re-visit).
- Typed hooks encapsulate endpoint URLs — changing an endpoint path requires one change.

**Negative:**
- SWR's global cache can behave unexpectedly when the same resource is fetched with different params across tabs.
- Complex mutations (e.g., batch cell PATCH) require careful key design to invalidate the right cache entries.

### Alternatives Considered

- React Query: Similar capability; not mandated by project conventions; would create inconsistency if both were used.
- Raw `fetch()` in components: Violates F2 rule; no caching; no deduplication.

---

## ADR-009: spec.yaml as Single Source of Truth

| | |
|---|---|
| **Status** | Accepted |
| **Date** | 2026-05-25 |
| **Deciders** | Scaler RL team |

### Context

The project has many interdependent artifacts: API schemas, DB models, frontend types, UI components, and documentation. Keeping these in sync manually is error-prone.

### Decision

`docs/spec.yaml` is the single source of truth. All code generation, documentation, and scaffolding (`/new-resource`, `/new-screen`, `/generate-docs`) reads from it. Code follows spec, not the other way around.

### Consequences

**Positive:**
- Any change to an entity or endpoint is made once (in spec.yaml) and propagates to generated files.
- Documentation is always in sync with the spec.
- New engineers have one place to understand the full system.

**Negative:**
- spec.yaml must be kept up to date when reverse-engineering new API calls from the reference.
- YAML syntax errors in spec.yaml block all downstream generation.

### Alternatives Considered

- OpenAPI JSON as source of truth: Only covers the API layer; no entity or screen metadata.
- Code-first (generate spec from code): Harder to enforce when multiple engineers modify code independently.

---

## ADR-010: LLD Enforcement via Git Hooks

| | |
|---|---|
| **Status** | Accepted |
| **Date** | 2026-05-25 |
| **Deciders** | Scaler RL team |

### Context

The 5 LLD rules (B1–B3 backend, F1–F2 frontend) are critical for maintaining the layered architecture. Convention-only enforcement is unreliable — violations accumulate under deadline pressure.

### Decision

The `rl-foundation` plugin installs `lld-check.sh` and `post-edit-check.sh` as git hooks that run on file save/commit. They grep for violations (e.g., `db.add` in routers, `useSWR` in components) and block the operation with an error message if found.

### Consequences

**Positive:**
- Violations are caught at the earliest possible moment (file save), not in code review.
- The rules are self-documenting — the hook error message explains the violation and the correct pattern.
- No engineer can accidentally merge an LLD violation.

**Negative:**
- Hook installation is per-machine — engineers cloning the repo must run the plugin setup script.
- False positives are possible (e.g., a comment mentioning `db.add` in a router file).

### Alternatives Considered

- ESLint rules (frontend) + Ruff custom rules (backend): More precise but require writing custom lint plugins.
- Code review only: Too slow; violations accumulate before review.

---

**Related docs:** [DESIGN_SHEETS.md](./DESIGN_SHEETS.md) · [LLD_SHEETS.md](./LLD_SHEETS.md) · [SCHEMA_SHEETS.md](./SCHEMA_SHEETS.md) · [API_SHEETS.md](./API_SHEETS.md)

---

*Last updated: 2026-05-25 · Source: docs/spec.yaml · Generated by rl-discovery /generate-docs*

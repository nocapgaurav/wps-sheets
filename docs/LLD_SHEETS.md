
# LLD — WPS 365 Sheets Clone

![Status](https://img.shields.io/badge/status-active-success)
![Version](https://img.shields.io/badge/version-1.0.0-blue)
![Stack](https://img.shields.io/badge/stack-Next.js%20%2B%20FastAPI%20%2B%20SQLite-purple)

> **Executive summary** — This document defines the low-level design rules that every engineer on `rl-wps` must follow. It covers the 5 non-negotiable LLD constraints (enforced by git hooks), the backend layered architecture, the frontend screen pattern, and the trade-offs behind key structural decisions. Audience: backend and frontend engineers. Estimated read time: 10 minutes.

---

## Table of Contents
- [LLD Rules](#lld-rules)
- [File Structure](#file-structure)
- [Layer Responsibilities](#layer-responsibilities)
- [Canonical Resource Example](#canonical-resource-example)
- [Frontend Screen Pattern](#frontend-screen-pattern)
- [Cross-Cutting Concerns](#cross-cutting-concerns)
- [Trade-offs](#trade-offs)

---

## LLD Rules

These 5 rules are non-negotiable and enforced by the `lld-check.sh` hook that runs on every file save.

| ID | Rule | Example (correct) | How Enforced |
|---|---|---|---|
| **B1** | **Routers stay thin.** Route handlers in `backend/app/routers/*.py` MUST NOT call `db.add` / `db.commit` / `db.query` / `db.delete` / `session.*`. All DB work goes through a service. | `return await workbooks_service.get(id, db)` | `lld-check.sh` greps for `db.add\|db.commit\|db.query` in `routers/` |
| **B2** | **Routers use schemas, not models.** Route handlers MUST NOT import from `app.models`. Use Pydantic schemas for all wire shapes. | `from app.schemas.workbooks import WorkbookOut` | `lld-check.sh` greps for `from app.models` in `routers/` |
| **B3** | **Services are HTTP-agnostic.** Service files in `backend/app/services/*.py` MUST NOT import `APIRouter`, `HTTPException`, or `Depends` from FastAPI. Raise domain exceptions; routers translate to HTTP. | `raise WorkbookNotFound(id)` in service; `except WorkbookNotFound: raise HTTPException(404)` in router | `lld-check.sh` greps for `HTTPException\|APIRouter\|Depends` in `services/` |
| **F1** | **Hooks live in `lib/hooks/`.** Any `function useXxx(` definition belongs in `frontend/lib/hooks/`, not inline in components or pages. | `export function useWorkbook(id: string)` in `lib/hooks/useWorkbook.ts` | `post-edit-check.sh` greps for `function use[A-Z]` outside `lib/hooks/` |
| **F2** | **No raw SWR in components.** Components MUST NOT call `useSWR` / `useSWRMutation` directly. Wrap each resource in a typed hook. | `const { workbook } = useWorkbook(id)` in component | `post-edit-check.sh` greps for `useSWR\b` outside `lib/hooks/` |

> **Warning:** Violations of B1–B3 block backend saves. Violations of F1–F2 block frontend saves. Fix before committing — `--no-verify` is explicitly forbidden.

---

## File Structure

```
rl_wps/
├── frontend/
│   ├── app/                          # Next.js App Router
│   │   ├── layout.tsx                # Root layout (fonts, global styles)
│   │   ├── page.tsx                  # Home screen (/)
│   │   ├── docs/
│   │   │   └── page.tsx              # DocsHome (/docs)
│   │   ├── slides/
│   │   │   └── page.tsx              # SlidesHome (/slides)
│   │   └── sheets/
│   │       └── [workbookId]/
│   │           ├── page.tsx          # SpreadsheetEditor (/sheets/:id)
│   │           ├── chart/
│   │           │   └── [chartId]/
│   │           │       └── page.tsx  # ChartEditor
│   │           └── print/
│   │               └── page.tsx      # PrintPreview
│   ├── components/                   # Shared React components (PascalCase folders)
│   │   ├── Sidebar/
│   │   │   ├── Sidebar.tsx
│   │   │   └── index.ts
│   │   ├── Ribbon/
│   │   │   ├── RibbonTabs.tsx
│   │   │   ├── RibbonBody.tsx
│   │   │   ├── HomeRibbon.tsx
│   │   │   └── index.ts
│   │   ├── CellGrid/
│   │   │   ├── CellGrid.tsx
│   │   │   ├── Cell.tsx
│   │   │   ├── ColumnHeader.tsx
│   │   │   ├── RowHeader.tsx
│   │   │   └── index.ts
│   │   └── ...                       # One folder per component
│   ├── lib/
│   │   ├── hooks/                    # All SWR hooks (F1 zone)
│   │   │   ├── useWorkbook.ts
│   │   │   ├── useSheets.ts
│   │   │   ├── useCells.ts
│   │   │   ├── useCharts.ts
│   │   │   └── ...
│   │   ├── fetcher.ts                # SWR fetcher + mutationFetcher
│   │   └── types/                    # Shared TypeScript interfaces
│   │       ├── Workbook.ts
│   │       ├── Sheet.ts
│   │       └── ...
│   ├── tailwind.config.ts            # Design tokens (colors, spacing, typography)
│   └── next.config.mjs               # DO NOT MODIFY — contains /api rewrite
│
└── backend/
    └── app/
        ├── main.py                   # FastAPI app factory, middleware, router mounting
        ├── config.py                 # Settings, current_user_id
        ├── database.py               # SQLAlchemy async engine + session factory
        ├── models/                   # SQLAlchemy ORM models (storage shape)
        │   ├── workbook.py
        │   ├── sheet.py
        │   ├── cell.py
        │   ├── cell_format.py
        │   └── ...
        ├── schemas/                  # Pydantic request/response schemas (wire shape)
        │   ├── workbook.py           # WorkbookIn, WorkbookOut, WorkbookPatch
        │   ├── sheet.py
        │   ├── cell.py
        │   └── ...
        ├── services/                 # HTTP-agnostic business logic (B3 zone)
        │   ├── workbooks_service.py
        │   ├── sheets_service.py
        │   ├── cells_service.py
        │   └── ...
        ├── repositories/             # SQLAlchemy data access (pure DB ops)
        │   ├── workbooks_repository.py
        │   └── ...
        └── routers/                  # Thin FastAPI routers (B1+B2 zone)
            ├── workbooks.py
            ├── sheets.py
            ├── cells.py
            └── ...
```

> **Note:** Every `backend/app/models/*.py` file has a 1:1 counterpart in `schemas/`, `services/`, and `routers/`. This "one concern per file" rule is enforced by code review.

---

## Layer Responsibilities

| Layer | What it Does | What it Does NOT Do |
|---|---|---|
| **Router** (`routers/*.py`) | Declares HTTP methods and paths; validates request schema via Pydantic; calls one service method; maps domain exceptions to HTTP status codes; returns response schema | Touches the DB session; imports SQLAlchemy models; contains business logic |
| **Service** (`services/*.py`) | Implements business rules; orchestrates repository calls; raises typed domain exceptions (`WorkbookNotFound`, `PermissionDenied`, etc.); performs authorization checks | Imports FastAPI/HTTP concerns; knows about HTTP status codes; accesses DB directly |
| **Repository** (`repositories/*.py`) | Constructs and executes SQLAlchemy queries; handles pagination (`offset`/`limit`); returns ORM model instances | Implements business logic; raises HTTP exceptions; knows about Pydantic schemas |
| **Model** (`models/*.py`) | Declares `Table` columns, relationships, and indexes via SQLAlchemy declarative base | Contains logic; is imported by routers or schemas |
| **Schema** (`schemas/*.py`) | Declares Pydantic `BaseModel` subclasses for `In` (request), `Out` (response), and `Patch` (partial update) shapes | Maps to DB columns directly; is imported by models |
| **Hook** (`lib/hooks/use*.ts`) | Wraps SWR `useSWR` / `useSWRMutation`; returns typed data + loading/error states; manages cache keys and mutations | Contains UI logic; renders JSX; manages local component state |
| **Component** (`components/**/*.tsx`) | Renders UI; manages local interaction state (hover, focus, modal open); calls typed hooks for data | Calls `useSWR` directly; calls `fetch()` directly; implements data fetching logic |
| **Page** (`app/**/page.tsx`) | Composes screen layout from components; passes route params to hooks; sets page-level metadata | Contains inline business logic; re-fetches data directly; duplicates hook logic |

---

## Canonical Resource Example

The **Workbook** resource is the reference implementation for all backend resources.

| File | Path | Key patterns |
|---|---|---|
| Model | `backend/app/models/workbook.py` | `WorkbookModel`, relationships to `SheetModel`, `ShareGrantModel` |
| Schema | `backend/app/schemas/workbook.py` | `WorkbookIn`, `WorkbookOut`, `WorkbookPatch`, `WorkbookListOut` |
| Service | `backend/app/services/workbooks_service.py` | `create()`, `get()`, `list()`, `update()`, `delete()` — all take `db: AsyncSession` |
| Repository | `backend/app/repositories/workbooks_repository.py` | `find_by_id()`, `find_many()`, `insert()`, `update_fields()`, `delete()` |
| Router | `backend/app/routers/workbooks.py` | Thin: `@router.get("/workbooks")` → `await service.list(...)` → `WorkbookListOut` |
| Hook | `frontend/lib/hooks/useWorkbook.ts` | `useSWR("/api/sheets/workbooks/{id}", fetcher)` |

---

## Frontend Screen Pattern

Each screen folder follows the same layout (using SpreadsheetEditor as the reference):

```
app/sheets/[workbookId]/
├── page.tsx          # Composes: <RibbonTabs> <CellGrid> <FormulaBar> <StatusBar>
├── hooks.ts          # Screen-level UI state only (activeTab, selection, editMode)
└── types.ts          # Screen-local TypeScript types (not data types — those live in lib/types/)
```

- `page.tsx` calls hooks from `lib/hooks/` for data, and `hooks.ts` for local UI state.
- `hooks.ts` does NOT use SWR — it manages ephemeral state (which ribbon tab is active, which cell is selected).
- Data hooks (`useWorkbook`, `useSheets`, `useCells`) live in `lib/hooks/` and are consumed by the page or its child components.

---

## Cross-Cutting Concerns

### Authentication

The current user is identified by `current_user_id` from `backend/app/config.py`. All `auth: required` endpoints read this value. In the reference, session auth is cookie-based (`wps_sid`); the clone uses the same cookie name in the rewrite proxy.

### Error Handling

| Layer | Mechanism |
|---|---|
| Service | Raises typed domain exceptions (e.g., `class WorkbookNotFound(Exception)`) |
| Router | Catches domain exceptions, maps to `HTTPException(status_code=...)` |
| Frontend hook | SWR surface errors as `{ data: undefined, error: SWRError }` |
| Frontend component | Renders error state UI when `error` is truthy |

### Logging

All FastAPI routers emit structured JSON logs via Python's `logging` module at `INFO` level on request entry and `ERROR` on unhandled exceptions. No third-party log aggregator in scope.

### Caching

SWR provides in-memory cache keyed by URL. Mutations call `mutate(key)` to invalidate. No server-side cache layer — SQLite reads are fast enough at single-user scale.

---

## Trade-offs

| Decision | Alternative Considered | Why We Chose This |
|---|---|---|
| Cells as individual SQL rows | Single JSON blob per sheet | Row-per-cell enables range queries (`WHERE row BETWEEN ? AND ?`), composite indexes on `(sheet_id, row, col)`, and partial updates without deserializing the whole sheet |
| CellFormat as a separate table | Inline format fields on each Cell row | CellFormat is shared across many cells (e.g., header style applied to 50 cells); deduplication via `format_id` FK reduces storage by ~10x in typical sheets |
| SQLite over PostgreSQL | PostgreSQL for production-grade joins | Single-developer RL project; SQLite is zero-config, file-portable, and sufficient for the expected data volume (< 1M cells per workbook) |
| SWR over React Query | React Query or manual fetch | Project-wide convention (CLAUDE.md mandates SWR); simpler API for read-heavy spreadsheet data; `mutate` invalidation pattern fits cell PATCH workflow |
| App Router (Next.js 14) over Pages Router | Pages Router (more mature) | App Router enables nested layouts for the editor chrome; `loading.tsx` / `error.tsx` per segment maps cleanly to the spreadsheet editor's loading states |
| Dialog screens as hash routes | Separate `/dialog/...` routes | Dialogs are contextual overlays on the editor; hash routes (`#format-cells`) preserve the workbook route params while signalling dialog open state |
| Alembic for migrations | Raw `CREATE TABLE` scripts | Alembic provides incremental, reversible migrations with `pnpm migrate` and `pnpm reset` scripts that enforce deterministic schema state |

---

**Related docs:** [DESIGN_SHEETS.md](./DESIGN_SHEETS.md) · [SCHEMA_SHEETS.md](./SCHEMA_SHEETS.md) · [API_SHEETS.md](./API_SHEETS.md) · [ROUTING_SHEETS.md](./ROUTING_SHEETS.md) · [DECISIONS_SHEETS.md](./DECISIONS_SHEETS.md)

---

*Last updated: 2026-05-25 · Source: docs/spec.yaml · Generated by rl-discovery /generate-docs*

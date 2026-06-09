# DESIGN — WPS 365 Sheets Clone

![Status](https://img.shields.io/badge/status-active-success)
![Version](https://img.shields.io/badge/version-1.0.0-blue)
![Stack](https://img.shields.io/badge/stack-Next.js%20%2B%20FastAPI%20%2B%20SQLite-purple)

> **Executive summary** — This document describes the system architecture of `rl-wps`, a pixel-perfect 1:1 clone of WPS 365 Sheets (web). It targets senior engineers and enterprise stakeholders who need to understand the technical scope, stack rationale, and system boundaries before contributing or evaluating the project. Estimated read time: 8 minutes.

---

## Table of Contents
- [Executive Summary](#executive-summary)
- [Tech Stack](#tech-stack)
- [System Diagram](#system-diagram)
- [Layered Breakdown](#layered-breakdown)
- [Scope](#scope)
- [Non-Goals](#non-goals)
- [Open Questions](#open-questions)
- [Glossary](#glossary)

---

## Executive Summary

`rl-wps` replicates the WPS 365 web experience — launcher (Home / Docs / Slides), the Sheets spreadsheet editor (ribbon, grid, formula bar, charts, pivot tables, dialogs), and collaboration features (sharing, version history, print preview). The clone reproduces all reference network calls 1:1, with the single allowed deviation being the `/api/` prefix on every backend route. Success criteria: UI diff below 2% per screen vs. the reference at 1920×1080, and all captured API calls passing spec validation.

---

## Tech Stack

| Layer | Technology | Version | Role |
|---|---|---|---|
| Frontend framework | Next.js (App Router) | 14+ | Pages, routing, SSR/CSR |
| Styling | Tailwind CSS | 3.x | Utility-first design tokens |
| Language (FE) | TypeScript | 5.x | Type safety end-to-end |
| Package manager (FE) | pnpm | 8+ | Fast, disk-efficient installs |
| Backend framework | FastAPI | 0.110+ | REST API, async, Pydantic schemas |
| Language (BE) | Python | 3.12+ | Backend logic |
| ORM | SQLAlchemy | 2.x | Async ORM, model definitions |
| Migrations | Alembic | 1.x | Schema versioning |
| Database | SQLite | 3.x | Single-file relational store |
| Package manager (BE) | uv | 0.x | Fast Python environment manager |
| Data fetching (FE) | SWR | 2.x | Stale-while-revalidate hooks |
| Component library | rl_components (GitHub) | main | Reuse-first component bank |

---

## System Diagram

```mermaid
graph TB
    User(["👤 User\n(browser)"])

    subgraph Frontend ["Next.js Frontend — :3000"]
        Pages["App Router Pages\n/sheets/[workbookId]\n/ | /docs | /slides"]
        Hooks["SWR Hooks\nlib/hooks/use*.ts"]
        Components["React Components\nRibbon · CellGrid · Dialogs"]
    end

    subgraph Backend ["FastAPI Backend — :8000"]
        Routers["APIRouter modules\n/api/sheets/* · /api/v3/*"]
        Services["Service layer\n*_service.py"]
        Repos["Repository layer\n*_repository.py"]
        Models["SQLAlchemy Models\nmodels/*.py"]
    end

    DB[("SQLite\ndata.db")]
    CDN["Vercel / Static CDN\n(assets + thumbnails)"]

    User --> Pages
    Pages --> Components
    Components --> Hooks
    Hooks -->|"HTTP /api/*\n(rewrite proxy)"| Routers
    Routers --> Services
    Services --> Repos
    Repos --> Models
    Models --> DB
    Pages -.->|static assets| CDN
```

> **Note:** The Next.js rewrite config forwards all `/api/*` requests to the FastAPI backend at `:8000`. Components never call `fetch()` directly — they consume typed SWR hooks from `lib/hooks/`.

---

## Layered Breakdown

| Layer | Location | Owns | Does NOT own |
|---|---|---|---|
| Pages | `frontend/app/**/page.tsx` | Route rendering, layout composition | Data fetching logic, business rules |
| Hooks | `frontend/lib/hooks/use*.ts` | SWR data fetching, mutation, optimistic updates | UI state, event handlers |
| Components | `frontend/components/**` | UI render, local interaction state | API calls, route decisions |
| Routers | `backend/app/routers/*.py` | HTTP method binding, request/response mapping | DB access, business logic |
| Services | `backend/app/services/*.py` | Business rules, domain exceptions | HTTP concerns (status codes, HTTPException) |
| Repositories | `backend/app/repositories/*.py` | SQLAlchemy queries, inserts, updates | Business logic, schema transformation |
| Models | `backend/app/models/*.py` | SQLAlchemy ORM table definitions | Wire shapes (Pydantic schemas live separately) |
| Schemas | `backend/app/schemas/*.py` | Pydantic request/response shapes | DB access |

---

## Scope

| Area | In Scope | Out of Scope |
|---|---|---|
| Launcher | Home (`/`), DocsHome (`/docs`), SlidesHome (`/slides`) | Mobile app launcher, WPS PDF, WPS Mail |
| Spreadsheet editor | Ribbon (7 tabs), CellGrid, FormulaBar, SheetTabBar, StatusBar | Real-time collaboration (WebSockets / CRDT) |
| Charts | 10 chart families, ChartEditor, ChartTypePicker flyout | 3D chart rendering |
| Pivot tables | PivotTableBuilder dialog, pivot CRUD | OLAP external data sources |
| Dialogs | FormatCells, Sort, Filter, FindReplace, ConditionalFormat, DataValidation, InsertFunction, Share, VersionHistory | Print dialog OS integration |
| Collaboration | ShareGrant CRUD, VersionSnapshot CRUD, restore | Simultaneous co-editing / presence cursors |
| Export | ExportJob (PDF, PNG, XLSX, dbsheet) | Server-side rendering of complex charts to PDF |
| Templates | Template browsing, create workbook from template | Template authoring / publishing flow |
| Auth | User info endpoint, session via cookie | OAuth, SSO, multi-factor authentication |

---

## Non-Goals

- Real-time multi-user co-editing (no WebSocket or CRDT layer in this sprint).
- Mobile or native app builds — web-only, viewport 1280px minimum.
- Formula evaluation engine — the backend stores `formula` strings and caches `computed_value`; no server-side formula parser.
- Accessibility (a11y) compliance beyond semantic HTML — keyboard nav is scoped to cell editing only.
- Internationalization (i18n) — UI strings are English; CJK font fallback applies to cell content only.
- Production deployment infrastructure — CI/CD, load balancing, and S3 for blob storage are out of scope.

---

## Open Questions

<!-- TODO: humans to resolve these before sprint start -->

1. **Auth mechanism** — What session token format does the reference use? Cookie-based or Bearer token? Confirm from network captures before implementing auth middleware.
2. **Formula evaluation** — Should `computed_value` be server-computed (needs a formula engine) or client-computed (needs a JS engine like HyperFormula)? Decision affects Cell PATCH contract.
3. **Export blob storage** — Where does `snapshot_blob_url` point in staging? Local filesystem, S3-compatible, or Vercel blob?
4. **WebSocket scope** — Is autosave expected to use polling (GET + PATCH) or a WebSocket push? The reference uses continuous cloud save; implementation strategy TBD.
5. **Seed data volume** — How many workbooks / rows of cells should the seed script create to exercise pagination and virtualization?

---

## Glossary

| Term | Definition |
|---|---|
| Workbook | A WPS Sheets file; contains one or more Sheets (tabs) |
| Sheet | A single tab/worksheet within a Workbook |
| Cell | The atomic data unit at (row, col) intersection of a Sheet |
| CellFormat | A reusable formatting record shared across Cells (deduped) |
| RoamingFile | A recent-file record synced from the WPS cloud; drives the Quick Access list |
| NamedRange | A human-readable label for an A1-notation range, scoped to workbook or sheet |
| ShareGrant | A permission record granting a user (or email) view/comment/edit access to a Workbook |
| VersionSnapshot | A point-in-time serialized copy of a Workbook, restorable via the History panel |
| ExportJob | An async job that serializes a Workbook to PDF, PNG, XLSX, or dbsheet |
| Ribbon | The top toolbar strip in the Sheets editor, organized into 7 contextual tabs |
| A1 notation | Standard spreadsheet range syntax: column letter + row number (e.g., `A1:C10`) |
| rl_components | The shared Scaler RL component library (GitHub: superover-googly/rl_components) |
| SWR | stale-while-revalidate — React data-fetching library mandated by project conventions |
| LLD | Low-Level Design — per-layer architecture rules enforced by hooks |

---

**Related docs:** [LLD_SHEETS.md](./LLD_SHEETS.md) · [SCHEMA_SHEETS.md](./SCHEMA_SHEETS.md) · [API_SHEETS.md](./API_SHEETS.md) · [ROUTING_SHEETS.md](./ROUTING_SHEETS.md) · [COMPONENTS_SHEETS.md](./COMPONENTS_SHEETS.md) · [DECISIONS_SHEETS.md](./DECISIONS_SHEETS.md) · [SEQUENCE_DIAGRAMS_SHEETS.md](./SEQUENCE_DIAGRAMS_SHEETS.md) · [ENTITIES_SHEETS.md](./ENTITIES_SHEETS.md)

---

*Last updated: 2026-05-25 · Source: docs/spec.yaml · Generated by rl-discovery /generate-docs*

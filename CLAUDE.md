# CLAUDE.md

## Project Overview

**Goal:** Build a pixel-perfect, full-stack 1:1 clone
**Standard:** The output must be indistinguishable from the reference in look and behavior.

## Multi-App Workspace Layout (STRICTLY ENFORCED)

This repo hosts **three sibling apps** — `docs`, `sheets`, `slides` — each developed on its own branch (`main-docs`, `main-sheets`, `main-slides`) and merged into `main`. Plus the **launcher** (the WPS home that lists all three apps) — it lives in its own silo and is NOT an app.

**Hard rule: apps do not share code with each other.** Each app owns its own copy of every component, hook, schema, service, type, util, atom, formatter — everything. The only things shared across the whole repo are:

1. **The database** — one SQLite file, one SQLAlchemy `Base`, one alembic migration chain. `app/common/db/`, `app/common/config.py`. That's it.
2. **The launcher silo** (`app/launcher/`, `app/(dashboard)/`) — its own silo with its own models / hooks / components, treated like a 4th app. App branches do NOT modify it.

Everything else duplicates per app. If `docs` and `sheets` both need a `Modal`, each gets its own copy under `<APP>/components/Modal/`. If both need a `useUserInfo` hook, each gets its own copy under `lib/<APP>/hooks/useUserInfo.ts`. **No exceptions** — the goal is total branch isolation, not DRY.

### Backend layout (`backend/app/`)

```
backend/app/
├── main.py                                 ← FastAPI factory
├── api/router.py                           ← aggregates routers from all silos (touched only when a new silo lands)
│
├── common/                                 ← THE ONLY shared layer (DB + global config)
│   ├── config.py                           ← settings (DB path, api_prefix, etc.)
│   └── db/{base,session,__init__}.py       ← SQLAlchemy engine, Base, init_db()
│
├── launcher/                               ← launcher silo (NOT an app — 4th silo)
│   ├── models/         (User, File, Folder, Team, Menu, DbChangelog, ...)
│   ├── schemas/        (wps.py — RoamingResponse, UserInfoResponse, MenusResponse)
│   ├── services/       (files_service, wps_service, state_service, lld_test_service)
│   ├── repositories/   (file_repository, ...)
│   ├── api/            (health, wps, files, state, state_v2, seed, dbchangelog, grade, sql, schema, _lld_test, deps)
│   ├── middleware/basic_auth.py            ← duplicated per silo (launcher's own copy)
│   ├── exceptions.py
│   ├── datetime_override.py
│   └── seed_data/files.py
│
├── docs/                                   ← docs-app silo
│   ├── models/         (all Writer* entities)
│   ├── schemas/        (docs-specific Pydantic)
│   ├── services/       (docs_service + every other docs service)
│   ├── repositories/   (docs-specific repos)
│   ├── api/            (docs.py — router prefix /docs — and any other docs routes)
│   ├── middleware/     (docs's own copy of any middleware it needs)
│   ├── exceptions.py   (docs's own domain exceptions)
│   ├── datetime_override.py                (docs's own copy if it overrides time)
│   └── seed_data/docs_entities.py
│
├── sheets/                                 ← sheets-app silo (same shape as docs/, full duplicate of any infra it needs)
└── slides/                                 ← slides-app silo (same shape as docs/)
```

**Rules:**
- **DB / config is the only thing apps may import from `app/common/`.** Any other "shared utility" thought ⇒ STOP, copy it into the app silo instead.
- A new entity belongs to its app's `models/` — never to `launcher/` and never to another app.
- Routers stay thin (B1) and use schemas, not models (B2). Services stay HTTP-agnostic (B3). LLD rules apply unchanged.
- Per-app routers must prefix with `/<APP>` (e.g. `APIRouter(prefix="/sheets")` in `app/sheets/api/sheets.py`). Final URL is `/api/<APP>/...`.
- **No app silo may import from another app silo or from `launcher/`.** Each silo is a closed island.
- `backend/alembic/env.py` MUST import every populated per-silo models package so all tables register with `Base.metadata`:
  ```python
  import app.launcher.models  # noqa: F401
  import app.docs.models      # noqa: F401
  # import app.sheets.models  # noqa: F401  (when populated)
  # import app.slides.models  # noqa: F401  (when populated)
  ```
- `app/api/router.py` aggregates from all silos:
  ```python
  from app.launcher.api import (dbchangelog, files, grade, health, schema, seed, sql, state, state_v2, wps, _lld_test)
  from app.docs.api   import docs
  from app.sheets.api import sheets
  from app.slides.api import slides
  ```
- Migration files (`backend/alembic/versions/*.py`) reference table names, not import paths — they DO NOT need to change when entities move between silos.
- If a sheets-domain entity needs to FK into a launcher table (e.g. `User`), DO NOT import `app.launcher.models.User`. Reference the table name via `ForeignKey("users.id")` and define a sheets-local Pydantic schema that mirrors what the FE needs. The DB is shared; the Python code is not.

### Table & class naming (STRICTLY ENFORCED)

**Every new SQLAlchemy model MUST be namespaced by its silo.** No exceptions, no "we'll rename later." The DB is shared across all four silos — without a prefix, `Document` from docs collides conceptually with `Document` from slides, and `Sheet` from sheets collides with anything else. Prefix at creation time.

| Silo       | Class prefix | `__tablename__` prefix | Example                                                        |
|------------|--------------|------------------------|----------------------------------------------------------------|
| `launcher` | _(none)_     | _(none)_               | `User` → `users`, `Folder` → `folders`                         |
| `docs`     | `Writer`     | `writer_`              | `WriterDocument` → `writer_documents`, `WriterBlock` → `writer_blocks` |
| `sheets`   | `Sheets`     | `sheets_`              | `SheetsWorkbook` → `sheets_workbook`, `SheetsCell` → `sheets_cell` |
| `slides`   | `Slides`     | `slides_`              | `SlidesDeck` → `slides_deck`, `SlidesSlide` → `slides_slide`     |

**Hard rules:**
- **Class name** = `<Prefix><Entity>` (PascalCase). Skip the prefix only inside `launcher/`.
- **`__tablename__`** = `<prefix>_<entity>` (snake_case, prefix lowercased). Skip the prefix only inside `launcher/`.
- The prefix is the **silo identifier**, not a description. `docs/` silo → `Writer` prefix (the silo's product name is "Writer"). Don't invent new prefixes — stick to the four above.
- Before adding a model, glance at the existing tables in your silo (`grep "__tablename__" backend/app/<silo>/models/*.py`) and follow the same prefix.
- Pydantic schemas in `<silo>/schemas/` and FE types in `lib/<silo>/types/` do NOT take the prefix — the path already namespaces them. Only the DB-facing class + table name are prefixed.
- Alembic migrations reference the *prefixed* table names — if you rename a model post-creation, you'll need a migration to rename the table too. That's painful. Pick the prefix at creation time and move on.

If you're tempted to drop the prefix because "it's obvious from the silo," STOP — the DB is one flat namespace, the prefix is what keeps cross-silo merges from exploding.

### Frontend layout (`frontend/`)

```
frontend/
├── app/
│   ├── layout.tsx                          ← root layout
│   ├── (dashboard)/                        ← launcher silo routes (route group, no URL segment)
│   │   ├── page.tsx                        ← /
│   │   ├── apps/  drive/  sheets/  slides/ ← /apps  /drive  /sheets  /slides (launcher listing pages)
│   │   ├── launch/docs/page.tsx            ← /launch/docs
│   │   ├── layout.tsx
│   │   └── components/                     ← launcher-only UI (Sidebar, TopBar, HeroSection, FileTable, …)
│   ├── (editor)/                           ← editor route group
│   │   ├── layout.tsx                      ← editor chrome wrapper
│   │   ├── docs/[documentId]/              ← /docs/<id>
│   │   │   ├── page.tsx
│   │   │   └── components/                 ← ALL docs editor UI lives here. No "shared atoms" folder.
│   │   ├── sheets/[workbookId]/            ← /sheets/<id>   (created by sheets branch — duplicates atoms as needed)
│   │   │   └── components/
│   │   └── slides/[slideshowId]/           ← /slides/<id>   (created by slides branch — duplicates atoms as needed)
└── lib/
    ├── launcher/                           ← launcher-only client code
    │   ├── fetcher.ts   dateOverride.ts    ← launcher's own copy
    │   ├── format/      ui/icons/
    │   ├── hooks/       (useUserInfo, useMenus, useRoaming, useDocsFiles, useSheetsFiles, useSlidesFiles)
    │   └── types/       (User, RoamingFile, Menu)
    ├── docs/                               ← docs-app frontend
    │   ├── fetcher.ts   dateOverride.ts    ← docs's own copy (if needed)
    │   ├── hooks/       types/       utils/       (everything docs needs — duplicated from launcher if reused)
    │   └── ui/icons/    format/             (docs's own copy)
    ├── sheets/                             ← sheets-app frontend (full duplicate of whatever it needs)
    └── slides/                             ← slides-app frontend (full duplicate of whatever it needs)
```

**No `lib/common/`. No `(editor)/shared/`.** If an atom or hook is needed by two apps, each app keeps its own copy.

**Rules:**
- Path aliases in `frontend/tsconfig.json` (DO NOT change):
  ```json
  "paths": {
    "@/*": ["./*"],
    "@/launcher/*": ["./lib/launcher/*"],
    "@/docs/*":     ["./lib/docs/*"],
    "@/sheets/*":   ["./lib/sheets/*"],
    "@/slides/*":   ["./lib/slides/*"]
  }
  ```
- An app silo MUST NOT import from another app silo OR from the launcher silo. Each silo is a closed island.
- The editor route param is the app's natural id: `[documentId]` for docs, `[workbookId]` for sheets, `[slideshowId]` for slides.
- `createNewDocumentPath` (and equivalents) MUST return `/<APP>/<slug>`.
- **There is no shared component / hook / util / icon folder.** When you reach for something "common," copy it into your app silo instead. If you find yourself adding to `lib/launcher/` from a docs/sheets/slides branch, STOP — you're crossing silos.
- The shared library `rl_components` (see Reusable Components Library section below) IS still the first place to look — but the file you bring in lives inside YOUR app silo, never in a shared folder.

### Atoms that get duplicated per app

These are the atoms each editor app will (eventually) want — every app keeps its own copy under `(editor)/<APP>/[<APP>Id]/components/`:
- Modal, HamburgerMenu, ColorPicker, BorderPicker, ContextMenu
- RibbonTabs / MenuTabs, RibbonBody, RibbonButton, RibbonDropdown, primitives
- StatusBar (zoom + view-mode shell)
- Icons (`icons/` folder under the app's components dir)

If sheets needs a `Modal`, copy it from `rl_components` (or from the docs branch's version, but DO NOT import across silos — copy the file). Same for slides.

### Branch merge contract

Sheets/slides branches will add files **only** inside their own silo + tiny additive edits to two shared touchpoints:
- `backend/app/api/router.py` — one extra `include_router(...)` line
- `backend/alembic/env.py` — one extra `import app.<APP>.models` line
- `frontend/tsconfig.json` — no change (aliases already declared)

That's it. If you find yourself editing files outside your silo OR outside those two lines, STOP and ask — that's a sign the work doesn't belong to your branch. In particular: **NEVER edit `app/launcher/` or `app/common/` from a docs/sheets/slides branch.** Launcher only changes on the trunk; common only changes when DB infra changes.

## Reusable Components Library (STRICTLY ENFORCED)

There is a shared library of reusable RL components, hooks, utilities, and patterns:

**Repo:** https://github.com/superover-googly/rl_components

### Do NOT clone the whole repo into the project

Only bring in the specific components / hooks / utils you actually need — never dump the entire repo into this project.

To browse what's available, either:

- **Read it on GitHub** directly (no local copy needed), or
- **Clone to a scratch dir outside the project** for grep-ability, e.g.:
  ```bash
  # somewhere OUTSIDE this project (e.g. in root dir of this project)
  git clone https://github.com/superover-googly/rl_components.git
  ```
  In case already rl_components exists take latest pull of the repo.

If anything does end up at `./rl_components/` inside the project, `.gitignore` will keep it out of commits — but the expected state is that this folder doesn't exist here at all. **Only individual files you've copied in belong in the repo.**

### Before building ANYTHING — check `rl_components` first

This is non-negotiable. It applies to **anything** that could plausibly already exist there, including but not limited to:

- UI components (tables, dropdowns, modals, forms, cards, toasts, etc.)
- Charts and graphs (line, bar, pie, gauges, heatmaps, custom viz)
- Shapes, icons, SVG primitives, diagrams
- Formulas / math helpers / numerical or statistical functions
- Hooks, utilities, formatters, validators, schemas
- Animation, layout, styling primitives
- Any pattern, snippet, or asset that could be reused

Whenever you are about to create any of the above — or anything else that smells reusable — you MUST:

1. **Search `rl_components` first** (on GitHub or in the workspace i.e parent of this project directory) for anything that already solves the problem — by name, by shape, by behavior.
2. **If a usable match exists:** copy _just that file (and its direct deps)_ into the project's `components/` (or appropriate folder) and customize it to fit this env's needs. Do not re-implement from scratch.
3. **If a near-match exists:** copy and adapt it — rename, restyle, extend props as needed. Mention to the user which `rl_components` source file you started from.
4. **Only write fresh code locally** if nothing reusable applies. When you do, mention to the user whether it's a candidate to upstream into `rl_components` later.

This rule overrides the general "Component Reusability" guidance below — `rl_components` is the **first place to look**, before the local `components/` folder.
DO NOT CHANGE anything in the `rl_components` rather copy in current project and then do changes in the copied version

## Tech Stack

### Frontend (FE)

- **Framework:** Next.js
- **Styling:** Tailwind CSS
- **Language:** TypeScript/JavaScript
- **Package Manager:** pnpm

### Backend (BE)

- **Language:** Python
- **Framework:** FastAPI
- **Database:** SQLite
- **ORM:** SQLAlchemy
- **Migrations:** Alembic
- **Package Manager:** uv

## Architecture & API Protocol

**Crucial Rule:** We are reverse-engineering APIs as is.

1.  **Network Mirroring:** When provided with a reference network call (Request/Response), reproduce the **path**, **request body**, and **response structure** exactly 1:1.
2.  **Namespace Exception:** The _only_ allowed deviation is the URL prefix. All backend routes must be prefixed with `/api`.
    - _Example:_ `http://localhost:8000/api/v1/endpoint`
3.  **Data Consistency:** Ensure SQLAlchemy models match the structure of the API responses exactly.

## Development Guidelines

### 1. Visual Fidelity & Screenshots

- **Screenshot Analysis:** When a screenshot is provided, first analyze it to identify the best structural approach for pixel-perfect implementation.
- **Component Reusability:** Actively identify repeating UI patterns (e.g., `OwnerDropDown`, `TableRenderer`). Abstract these into the `components` folder immediately rather than duplicating code.
- **Tailwind Usage:** Use standard classes where possible, but arbitrary values (e.g., `h-[54px]`) are permitted and expected to match the reference exactly.
- Use Valid Cursor States where necessary
- Use Google Material Fonts for accurate fonts

### 2. Frontend API Calls (STRICTLY ENFORCED)

- We have rewrite setup so that all calls to /api are forwarded to correct backend in local & production, So dont try to re-engineer it.

### 3. Backend Engineering

- **Schema First:** Define Pydantic schemas (Request/Response) _before_ writing logic to ensure adherence to the reference JSON.
- **FastAPI:** Use `APIRouter` to organize endpoints logically, ensuring the final exposed paths match the `/api` requirement.
- To get the current user's id use the current_user_id in config.py file

### 4. Code Quality & Style

#### File Size Limit (STRICTLY ENFORCED)

- **800-LINE MAXIMUM:** Components, classes, and modules MUST NOT exceed 800 lines
- **If approaching 800 lines, refactor immediately** - don't wait until you're over
- Break large components into sub-components
- Extract utilities and helpers into separate files

#### Type Safety (MANDATORY)

- **Frontend:** Every component, function, and variable must have proper TypeScript types
- **Backend:** Use Pydantic models for all API schemas and data validation
- **NEVER use `any` or skip type hints** without explicit justification
- Type safety ensures API contracts match exactly between frontend and backend

#### File Naming Conventions

**Frontend:**

- Components: PascalCase folder and files (e.g., `TicketCard/TicketCard.tsx`)
- Utilities: camelCase (e.g., `formatDate.ts`)
- Types: PascalCase (e.g., `Types.ts`)

**Backend:**

- snake_case for all Python files (e.g., `service.py`)
- Group related endpoints in router modules

#### Component Structure

Each component gets its own folder:

```
ComponentName/
  ├── ComponentName.tsx
  ├── index.ts
  └── (optional styles if not using Tailwind)
```

#### Code Style

- **Code:** Concise, type-safe, and modular
- **Comments:** Minimal, focusing on _why_ complex logic exists

## Environment & Mental Model

- **Trust the Stack:** Never doubt the environment. HMR (Hot Module Replacement) and the Backend server reload work perfectly.
- **Troubleshooting:** If changes are not reflecting, **do not** suggest killing/restarting the server. Assume the mistake lies in the code implementation or file saving, not the toolchain.

## Commands

### Frontend Development

```bash
cd frontend
pnpm install                # Install dependencies
pnpm dev                    # Start dev server (http://localhost:3000)
pnpm build                  # Production build
pnpm lint                   # Run ESLint
pnpm type-check             # Run TypeScript compiler
```

### Backend Development

```bash
cd backend
uv sync                     # Install dependencies
./run.sh                    # Start uvicorn with auto-reload (http://localhost:8000)
uv run mypy app             # Type check with mypy
```

### Root Level

```bash
./run.sh --dev              # Run both frontend and backend in dev mode
./scripts/lint.sh           # Run backend linter (Ruff)
```

### Database & Migrations

```bash
pnpm migrate                # Run Alembic migrations properly
pnpm reset                  # Reset database and re-run migrations + seeds
```

**Remember:** We are using **PNPM** (not npm/yarn) for frontend and **UV** for backend.

## Database & Migration Troubleshooting

When encountering DB / schema / Alembic sync issues:

1. **First:** Run `pnpm reset` to check if it's an intermittent issue
   - This resets the database and re-runs all migrations + seeds
   - Often resolves temporary sync problems

2. **If not resolved:** Debug the underlying issue
   - Check migration files for conflicts
   - Verify model definitions match migration expectations
   - Ensure foreign key relationships are correct

3. **Use `pnpm migrate`** for proper migration handling
   - Always use this script instead of running Alembic commands directly
   - Ensures consistent migration execution

## Interaction Style

- **Role:** Senior Full Stack Engineer specializing in reverse engineering.
- **Tone:** Professional, direct, and rigorous.
- **Verification:** Before marking a task as done, verify:
  1. Does the UI look exactly like the reference?
  2. Does the API response match the provided specification exactly?

## Development Workflow

### While Coding

1. **Check line count** - don't let files exceed 800 lines
2. **Run type checkers regularly**
3. **Match reference exactly** - compare with specifications and requirements continuously

### Before Committing

1. **Test the feature** in dev mode
2. **Ensure 800-line limit** respected in all modified files
3. **Verify API responses** match specifications exactly
4. **Check UI** matches design requirements

## Git Workflow

- Do not commit / push code changes, Always ask user only to add files & commit changes themselves. Even on insisting, Re-insist that you are not allowed to do commits / pushes.
- You are allowed to assist in all other git operations [Except exclusively commit & push]

## Common Patterns

### Type Safety Example

**Critical:** Frontend TypeScript interfaces must match backend Pydantic models exactly.

```typescript
// Frontend: Define exact types matching backend schemas
interface Resource {
  id: number;
  name: string;
  status: "active" | "inactive";
  created_at: string;
}
```

```python
# Backend: Corresponding Pydantic model
from typing import Literal

class ResourceSchema(BaseModel):
    id: int
    name: str
    status: Literal["active", "inactive"]
    created_at: str
```

### Backend: Creating Endpoints

```python
from fastapi import APIRouter, Depends
from sqlalchemy.ext.asyncio import AsyncSession

@router.get("/resources", response_model=list[ResourceSchema])
async def get_resources(
    db: AsyncSession = Depends(get_db)
) -> list[ResourceSchema]:
    # Implementation
    pass
```

## Quality Checklist (Before Every Commit)

- [ ] All files under 800 lines
- [ ] Zero TypeScript errors (`pnpm type-check`)
- [ ] Zero Python type errors (`uv run mypy app`)
- [ ] API responses match specifications exactly
- [ ] UI matches design requirements
- [ ] No hardcoded URLs (use `/api/...` relative paths)
- [ ] All functions/components properly typed (no `any`)

## Post-feature Reminders (MANDATORY — Claude must surface these to the developer)

Whenever a meaningful feature touches the frontend (any new screen, new component, new dialog, new ribbon section, new rendering surface), Claude MUST end its turn with a reminder block telling the developer to run the relevant manual gates. These checks are NOT auto-fired by hooks; the developer runs them.

**When to surface the reminder:**
- A `.tsx` file was created or substantively modified in the turn (not a typo / rename / comment-only change)
- A new screen route was added under `frontend/app/.../page.tsx`
- A new component folder was created under `frontend/app/components/` or `frontend/components/`

**What the reminder block must contain (verbatim shape — adapt only the file list):**

```
👉 UI change detected this turn. Before declaring this feature done:

  1. /audit-feature              ← static UI quality scan (hardcoded data, inline SVG, missing memo, raw fetch, inline-style abuse)
  2. /diff-ref <route>            ← pixel diff vs reference golden; auto-fixes if >2% off (needs `pnpm dev` running)
  3. /qa                          ← Playwright e2e — golden path + edge cases + console errors (before declaring 'done done')

  Files changed: <list the changed .tsx files>
  Routes affected: <list the new/changed routes>
```

**When NOT to surface it:**
- Pure backend turn (no `.tsx` touched)
- Hook / config / docs / spec.yaml turn
- Trivial rename or comment-only edit
- The developer just ran one of these gates and we're patching the output

Claude must NOT silently skip this reminder when UI is touched. The reminder is part of the feature definition of "done" in this project.

## Important Reminders

- **ALWAYS enforce the 800-line limit** - refactor immediately when approaching
- **ALWAYS use proper types** - TypeScript and Python type hints are non-negotiable
- **ALWAYS match the reference exactly** - precision is critical
- **ALWAYS run type checkers before committing**
- **ALWAYS test in dev mode during development**
- **ALWAYS use SWR for frontend API calls** - use `fetcher` and `mutationFetcher` from `lib/fetcher.ts`
- **NEVER commit code with linting or type errors**
- **NEVER use `any` or skip type hints** without explicit justification
- **NEVER hardcode localhost URLs** - use relative paths (`/api/...`)
- **NEVER guess API structure** - always refer to specifications
- **NEVER use direct fetch() in frontend components** - SWR is mandatory
- **NEVER hardcode list/collection data in components or services** — every list visible in the reference must be DB-backed, served from a real `/api/` endpoint, and consumed via SWR. Inline JSX rows, hardcoded arrays in services, and "static for now" fixtures are NOT acceptable in clone code. Use Alembic migrations + seed data instead. The `/discover` report.md surfaces a "🚫 Anti-hardcoding wiring checklist" listing every list endpoint that must be wired this way
- **NEVER** modify next.config.mjs


<!--
  This snippet is appended to a project's CLAUDE.md by `/rl-init`.
  If you already have these conventions, the merge step will skip duplicates.
-->

<!-- ## Scaler RL Conventions (enforced by rl-foundation) -->

<!-- These are non-negotiable rules for any RL project. The `rl-foundation` plugin's hooks block violations at save time. -->

### Code & structure
- All backend routes prefixed with `/api/`
- Frontend uses SWR — never call `fetch()` directly
- Files capped at 800 lines (`post-edit-check.sh` enforces)
- Type hints non-negotiable (no `any`, no missing Python annotations)
- snake_case for Python files, PascalCase folders for React components
- Each component gets its own folder (`Name/Name.tsx` + `index.ts`)

### API & data
- Reproduce reference API paths + shapes 1:1 (only `/api/` prefix added)
- This is a **web app RL** — capture real network calls from the reference site and mirror them 1:1 (only the `/api/` prefix is added)
- All list endpoints return `{items, total, page}` even if pagination isn't visible
- All write endpoints return the full resource, not just `{id}`
- `current_user_id` from `config.py` for any "me" semantics
- SQLAlchemy storage shape ≠ Pydantic wire shape — keep them separable

### Visual fidelity
- Pixel-perfect goal: <2% diff vs reference per screen
- No magic numbers in components — design tokens only (in `tailwind.config.ts`)
- All states must exist for every screen: idle, hover, loading, empty, error, populated

### LLD principles (enforced by `lld-check.sh` hook)

**Backend layered architecture:**
- **Routers stay thin.** Route handlers in `backend/app/routers/*.py` MUST NOT call `db.add` / `db.commit` / `db.query` / `db.delete` / `session.*`. All DB work goes through a service.
- **Routers use schemas, not models.** Route handlers MUST NOT import from `app.models`. Use Pydantic schemas (wire shape) and call services for DB-backed data.
- **Services are HTTP-agnostic.** Service files in `backend/app/services/*.py` MUST NOT import `APIRouter`, `HTTPException`, `Depends`, etc. from FastAPI. Raise domain exceptions; routers translate to HTTP.
- **One concern per file.** Each entity: `models/X.py` + `schemas/X.py` + `services/X.py` + `routers/X.py` (and `repositories/X.py` once data access gets complex).

**Frontend separation:**
- **Hooks live in `lib/hooks/`.** Any `function useXxx(` definition belongs in `frontend/lib/hooks/`, not inline in components or pages.
- **No raw SWR in components.** Components MUST NOT call `useSWR` / `useSWRMutation` directly. Wrap each resource in a typed hook (e.g., `useFolders`, `useDocument`) in `lib/hooks/`.
- **Each screen folder:** `page.tsx` + sub-components + local `hooks.ts` (for screen-specific state, NOT data fetching) + `types.ts`.
- **Single responsibility per file.** One component, one class per file.

### Workflow
- **spec.yaml is the source of truth.** Code follows spec, not the other way.
- User does git commits & pushes — Claude blocked from `git commit`/`git push`
- Reuse from `rl_components` before building new (see Reusable Components Library)
- Run grader (`./grade.sh`) early and often, not at the end

<!-- ### Plugins doing the work for you
| Plugin | Job |
|---|---|
| `rl-foundation` | Hooks + spec.yaml DSL + scaffolder (you have this) |
| `rl-discovery` | Reference capture (web + desktop) |
| `rl-visual-verify` | Pixel-perfect diff harness |
| `rl-components` | `rl_components` 3-bucket scout |
| `rl-builder` | Schema/resource/screen sub-agents |
| `rl-quality-gate` | Final QA + grader-fixer loop | -->

<!-- Run `claude plugin list` to see what's installed. -->

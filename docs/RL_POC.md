# RL Project POC — SDLC for Claude-Assisted Reverse-Engineering

> **POC goal:** prove that running an RL clone through a disciplined SDLC, with Claude Code as the primary builder and a custom plugin toolkit as the harness, delivers **faster than ad-hoc prompting** and produces **fewer bugs at grader time**.
>
> **Pilot project:** WPS Office clone (desktop reference, web-app build).
>
> **Audience:** RL engineers, eng leadership.

---

## 0. TL;DR

We're flipping the typical "open Claude, start coding" workflow into a six-phase pipeline where each phase produces a **machine-readable artifact** that the next phase's specialist agent consumes. Quality is enforced by **hooks** (auto-typecheck, auto-review, auto-visual-diff), not by human discipline. The entire toolkit ships as one Claude Code plugin so every future RL inherits it on day one.

| What | Detail |
|---|---|
| Methodology | SDLC adapted for AI builders: Requirements → API → Schema → Components → Build → Verify |
| Spec format | `docs/spec.yaml` — machine-readable, JSON-schema-validated |
| Primary tool | Claude Code with custom sub-agents, slash commands, hooks |
| Reference capture (web) | Playwright recursive crawler |
| Reference capture (desktop, e.g. WPS) | macOS Accessibility API + Anthropic Computer Use + OCR + screen recording |
| Verification (our build) | Playwright (Next.js runs in browser regardless of reference type) |
| Quality enforcement | `.claude/settings.json` hooks: PostToolUse, Stop, PreToolUse |
| Packaging | `rl-toolkit` Claude Code plugin |
| Build effort | ~5 focused days for permanent team-wide leverage |

---

## 1. The thesis

Traditional SDLC has a bad reputation because design docs decay — they're written once, read by humans, then ignored. When the builder is an LLM, that calculus inverts:

- LLMs work dramatically better with **structured input** than ambiguous prompts.
- A `spec.yaml` is read by every sub-agent every session — it doesn't decay, it's actively consumed.
- Front-loaded design is the *only* way to safely parallelize sub-agents (independent specs → independent agents → no coordination overhead).
- Quality gates can be encoded as machine-checkable artifacts (JSON-schema, OpenAPI, visual goldens) — not "PR reviewer eyeballs it."

> **One-line thesis:** SDLC isn't bureaucracy when the builder is an LLM — it's the input format the LLM needs to work at full speed.

---

## 2. The six phases

```
┌─────────────────────────────────────────────────────────────────────┐
│ 1. REQUIREMENTS    Reference → screenshots, recordings, flows       │
│      ↓                                                              │
│ 2. API DESIGN      Endpoints + request/response shapes (spec.yaml)  │
│      ↓                                                              │
│ 3. SCHEMA DESIGN   Entities + ER diagram + migrations               │
│      ↓                                                              │
│ 4. COMPONENT DESIGN Atoms/molecules/screens + state matrix          │
│      ↓                                                              │
│ 5. BUILD           Sub-agents consume spec → code (parallelized)    │
│      ↓                                                              │
│ 6. VERIFY          Playwright + pixel-diff + grader (auto-looped)   │
└─────────────────────────────────────────────────────────────────────┘
```

Each phase has: **owner agent, input, output artifact, quality gate, time budget**.

### Phase 1 — Requirements & Reference Capture

**Owner agent:** `rl-discovery`
**Input:** the live reference product (web URL or desktop app)
**Output:** `docs/reference/` populated with screenshots, recordings, AX dumps, and `docs/flows.md` describing user journeys
**Quality gate:** every screen in the reference has at least: 1 idle screenshot, 1 hover/active state, 1 loading state, 1 empty/error state where applicable
**Time budget:** ½ day (web ref) / 1 day (desktop ref — more capture work)

#### Sub-step 1a: Inventory the reference

Walk the reference end-to-end and write `flows.md` enumerating user journeys:

```markdown
## Flow: Create new document from folder
1. User opens Folder view at /folders/:id
2. Clicks "+ New" → dropdown appears with [Document, Sheet, Slide, Folder]
3. Selects "Document" → modal "Name your document"
4. Types name, presses Enter → POST /documents → redirected to /documents/:id
```

Every flow becomes a Playwright test target in Phase 6.

#### Sub-step 1b: Capture artifacts

For web references → see §6 (Playwright crawler).
For desktop references → see §7 (macOS AX + Computer Use pipeline). **This is the WPS case.**

#### Sub-step 1c: Extract design tokens

Color picker + OCR over screenshots → `docs/tokens.yaml`:

```yaml
color:
  primary: "#0066FF"
  text-primary: "#1A1A1A"
  border-subtle: "#E5E7EB"
spacing:
  page-padding: 24
  card-gap: 16
typography:
  h1: { family: "Inter", size: 32, weight: 700, line-height: 40 }
```

These feed `tailwind.config.ts` later. **No magic numbers in components ever.**

---

### Phase 2 — API Design

**Owner agent:** `rl-discovery` (continued) + you (review)
**Input:** `docs/reference/`, `docs/flows.md`
**Output:** `docs/spec.yaml` — `endpoints:` section
**Quality gate:** every user-visible mutation in `flows.md` maps to exactly one endpoint; every list endpoint includes pagination fields
**Time budget:** ½ day

For a **web reference**: capture HAR, mirror the paths 1:1 (only `/api` prefix differs per CLAUDE.md).

For a **desktop reference like WPS**: we *invent* the API because no real one exists. Use REST conventions + Scaler patterns:

```yaml
endpoints:
  - method: GET
    path: /api/v1/folders
    query: { parent_id: uuid? }
    response: { items: List[Folder], total: int, page: int }

  - method: POST
    path: /api/v1/documents
    request: { folder_id: uuid, title: str, type: "doc"|"sheet"|"slide" }
    response: Document
```

Locked conventions:
- All list endpoints return `{items, total, page}` even if pagination isn't visible (adding later breaks all consumers)
- All write endpoints return the full resource (not just `{id}`) so SWR can repopulate cache
- `current_user_id` from `config.py` for any "me" semantics

---

### Phase 3 — Schema Design

**Owner agent:** `rl-schema-designer`
**Input:** `spec.yaml` (endpoints section)
**Output:** `docs/spec.yaml` — `entities:` section, plus generated SQLAlchemy models, Pydantic schemas, Alembic migration
**Quality gate:** ER diagram reviewed (Excalidraw embed in spec.yaml); every endpoint response field is sourceable from the schema
**Time budget:** ½ day

```yaml
entities:
  Folder:
    fields:
      id: uuid
      name: str
      parent_id: uuid?
      owner_id: uuid
      created_at: datetime
      updated_at: datetime
    relationships:
      parent: { kind: belongs_to, entity: Folder, fk: parent_id }
      children: { kind: has_many, entity: Folder }
      documents: { kind: has_many, entity: Document }
    indexes:
      - [parent_id]
      - [owner_id]
```

**Why YAML, not Pydantic directly:** YAML is the *single source* the schema sub-agent reads. It generates Pydantic from YAML, not the other way around. This means: change YAML → regenerate → migration drafted → review → apply. The whole stack stays consistent.

---

### Phase 4 — Component Design

**Owner agent:** `rl-discovery` (component pass) + `rl-component-scout`
**Input:** `docs/reference/` screenshots, `docs/tokens.yaml`
**Output:** `docs/spec.yaml` — `screens:` and `components:` sections
**Quality gate:** every reference screenshot is decomposed; every component lists every state it can be in; every "candidate" reusable maps to an `rl_components` source file (or is justified as new)
**Time budget:** ½ day

```yaml
components:
  DocumentRow:
    source: "copied from rl_components/Tables/RowWithMeta"
    props:
      title: str
      thumbnail: str
      owner_avatar: str
      modified_at: datetime
      menu_actions: List[Action]
    states: [default, hover, selected, dragging, loading]

screens:
  DocumentList:
    route: "/folders/:folder_id"
    regions: [Sidebar, Header, Breadcrumbs, Toolbar, GridOrTable, EmptyState]
    states: [loading, empty, populated, error]
    data:
      hook: useFolderContents(folder_id)
      response: List[Document]
    interactions:
      - on: click(NewButton)
        result: opens NewItemMenu
      - on: select(menu_item="Document")
        result: opens NewDocumentModal → POST /documents → navigate to /documents/:id
```

**The component scout rule:** before any component lands in `spec.yaml` as "new build," the `rl-component-scout` agent has searched the `rl_components` GitHub repo and reported either (a) an exact match to copy, (b) a near-match to adapt, or (c) genuine gap that justifies a fresh build. This is the gate that prevents reinvention.

---

### Phase 5 — Build

**Owner agents:** `rl-resource-builder`, `rl-screen-builder` (run in parallel)
**Input:** `spec.yaml` (complete)
**Output:** backend + frontend code matching spec
**Quality gate:** post-edit hook (typecheck, line count, no-direct-fetch) on every file; spec.yaml unchanged unless explicitly re-versioned
**Time budget:** depends on app scope — typically 60% of total project time

Build order (breadth-first, not depth-first):
1. **All migrations + models** ship together (one Alembic revision)
2. **All endpoint stubs** return valid empty/404 responses before any is fully implemented
3. **Layout shell + routing** with placeholders for every screen
4. **Design tokens** locked into `tailwind.config.ts`
5. **SWR hooks** per resource (`useFolders`, `useFolder`, `useDocuments`)
6. **Screens, one at a time, fully done** (all states) before moving on

**Parallelism pattern** — for a new resource:

```
ONE message → FOUR Agent calls in parallel:
  ├── rl-resource-builder (backend model+schema+router)
  ├── rl-resource-builder --frontend (SWR hook + TS types)
  ├── seed-author (add demo rows to seed.py)
  └── fixture-author (component fixtures for storybook/showcase)
```

Then a single fan-in turn integrates the outputs.

---

### Phase 6 — Verify

**Owner agents:** `rl-grader-fixer` + Playwright + pixel-diff
**Input:** running app + `docs/reference/` goldens + grader binary
**Output:** green grader, <2% pixel diff per screen, zero type errors
**Quality gate:** `/preflight` passes cleanly
**Time budget:** 10–20% of total project time

Verification stack:
1. **Type-check + mypy** — already enforced by post-edit hook
2. **Playwright walks the state graph** built in Phase 1 — at each node: visual diff against the captured golden, behavior assert
3. **Grader** (`./grade.sh`) — Scaler-provided
4. **`/loop ./grade.sh`** — `rl-grader-fixer` reads failures, patches, re-runs until green
5. **`/security-review`** once before claim "done"

---

## 3. The artifact pipeline (visual)

```
                      ┌─────────────────┐
       Reference ───→ │  rl-discovery   │ ───→ docs/reference/, flows.md, tokens.yaml
                      └─────────────────┘
                              │
                              ▼
                      ┌─────────────────┐
                      │  spec.yaml      │ (THE source of truth — JSON-schema-validated)
                      └────────┬────────┘
                               │
        ┌──────────────────────┼────────────────────┐
        ▼                      ▼                    ▼
┌───────────────────┐ ┌─────────────────┐ ┌────────────────────┐
│ rl-schema-designer│ │rl-resource-build│ │ rl-screen-builder  │
│ → models, migra-  │ │→ FE hooks +     │ │→ Next.js screens   │
│   tions, schemas  │ │  BE routers     │ │  + states          │
└───────────────────┘ └─────────────────┘ └────────────────────┘
        │                      │                    │
        └──────────────────────┼────────────────────┘
                               ▼
                      ┌─────────────────┐
                      │   POST-EDIT     │ typecheck, line-count, no-fetch grep
                      │     HOOK        │
                      └────────┬────────┘
                               ▼
                      ┌─────────────────┐
                      │   STOP HOOK     │ code-review + visual-diff + grader
                      └────────┬────────┘
                               ▼
                      ┌─────────────────┐
                      │ rl-grader-fixer │ loop until green
                      └─────────────────┘
```

---

## 4. The tooling stack (USE vs MAKE)

### 4A. USE — built-in Claude Code

| Category | What |
|---|---|
| **Skills** | `/init`, `/run`, `/verify`, `/code-review`, `/security-review`, `/loop`, `/schedule`, `update-config`, `fewer-permission-prompts` |
| **Sub-agents** | `Explore`, `Plan`, `general-purpose` |
| **Features** | Plan mode, hooks, memory system, parallel sub-agents, background agents, TaskCreate, `/loop`, MCP integration, plugin system |
| **MCP servers** | IDE (`getDiagnostics`, `executeCode`), Playwright, SQLite, Excalidraw, Google Drive, GitHub, Slack |

### 4B. MAKE — the `rl-toolkit` plugin

| Category | Items |
|---|---|
| **Custom sub-agents** (7) | `rl-discovery`, `rl-schema-designer`, `rl-resource-builder`, `rl-screen-builder`, `rl-grader-fixer`, `rl-token-auditor`, `rl-component-scout` |
| **Custom slash commands** (8) | `/new-resource`, `/new-screen`, `/diff-ref`, `/audit-tokens`, `/preflight`, `/capture-ref`, `/sync-spec`, `/showcase` |
| **Custom hooks** (4) | `post-edit-check`, `stop-review`, `pre-bash-guard`, `spec-changed` (auto-regen OpenAPI+TS) |
| **Custom MCP servers** (4) | `rl-capture` (AX+Computer Use), `rl-pixeldiff`, `rl-ocr`, `rl-token-extract` |
| **DSL** | `docs/spec.yaml` schema (JSON-schema validated) |
| **Templates** | CLAUDE.md template, scaffolder (`rl-toolkit init`) |

---

## 5. Quality enforcement — the hooks in detail

The single most leveraged piece of the system. Hooks turn quality from human discipline into harness property.

### 5A. `.claude/settings.json`

```json
{
  "hooks": {
    "PostToolUse": [
      {
        "matcher": "Edit|Write",
        "hooks": [{
          "type": "command",
          "command": "bash .claude/hooks/post-edit-check.sh \"$CLAUDE_TOOL_INPUT_file_path\""
        }]
      },
      {
        "matcher": "Edit|Write",
        "hooks": [{
          "type": "command",
          "command": "bash .claude/hooks/spec-changed.sh \"$CLAUDE_TOOL_INPUT_file_path\""
        }]
      }
    ],
    "Stop": [
      {
        "hooks": [{
          "type": "command",
          "command": "bash .claude/hooks/stop-review.sh"
        }]
      }
    ],
    "PreToolUse": [
      {
        "matcher": "Bash",
        "hooks": [{
          "type": "command",
          "command": "bash .claude/hooks/pre-bash-guard.sh \"$CLAUDE_TOOL_INPUT_command\""
        }]
      }
    ]
  }
}
```

### 5B. What each hook does

**`post-edit-check.sh`** — runs after every Edit/Write on a code file:
- If `*.ts*` → `pnpm tsc --noEmit` on the file
- If `*.py` → `uv run mypy <file>`
- If file >800 lines → exit 1 (CLAUDE.md hard rule)
- If `frontend/` file contains `fetch(` directly → exit 1 (SWR rule)
- If contains hardcoded hex color → warn (token violation)

**`stop-review.sh`** — runs at end of every Claude turn:
- `git diff` to identify the turn's changes
- If non-trivial: invoke `claude -p "/code-review"` on the diff
- Run visual diff on changed screens
- Surface findings into next turn as system message

**`pre-bash-guard.sh`** — runs before Bash:
- Block `rm -rf`, `git push --force`, `--no-verify` unless explicit confirmation
- Block `git commit` and `git push` entirely (CLAUDE.md: user does commits)

**`spec-changed.sh`** — runs after any Edit to `docs/spec.yaml`:
- Validate against JSON-schema; exit 1 if invalid
- Regenerate `openapi.json` from FastAPI
- Regenerate `frontend/lib/api/schema.d.ts` via `openapi-typescript`
- Now FE-BE contract drift is a TypeScript compile error

---

## 6. Reference capture — WEB targets (Playwright)

For web references (not WPS, but most future RLs), Playwright is the answer:

```python
# scripts/capture/web_crawler.py
async def crawl(url, visited=set()):
    if url in visited: return
    visited.add(url)
    page = await browser.new_page()
    await page.goto(url)

    # Capture
    save_screenshot(page, f"capture/{slug(url)}.png")
    save_dom(page, f"capture/{slug(url)}.html")
    save_har(page, f"capture/{slug(url)}.har")

    # Recurse on every clickable
    for el in await page.query_selector_all("a, button, [role=button]"):
        href = await el.get_attribute("href")
        if href: await crawl(urljoin(url, href), visited)
        else:
            await el.click()
            new_url = page.url
            if new_url != url: await crawl(new_url, visited)
```

This is fully autonomous. Output: every reachable URL has a screenshot, DOM snapshot, and HAR.

---

## 7. Reference capture — DESKTOP targets (the WPS case)

**This is what you asked about: Playwright drives browsers, so it cannot drive WPS desktop.** Here's the real toolkit.

### 7A. Why not Playwright

Playwright communicates over Chrome DevTools Protocol or WebDriver — both browser-only. A desktop app like WPS has no such surface. You need a tool that talks to the OS-level UI framework (AppKit on macOS, Win32/UIA on Windows).

### 7B. The desktop-capture stack

| Layer | Tool | Role |
|---|---|---|
| **UI tree** | macOS Accessibility API via `atomacos` (Python) | Dump every button, label, role, position as structured JSON. Equivalent of "DOM snapshot" for desktop. |
| **Pixels** | `screencapture` (macOS built-in) or `mss` (Python) | Per-state screenshots, full screen and element-cropped. |
| **Text** | Tesseract OCR (`pytesseract`) | Pull any text AX missed (often custom-rendered text in canvases). |
| **Behavior** | Anthropic Computer Use API | The "brain" — autonomously decides what to click next based on screenshot + goal. |
| **Motion** | QuickTime / `ffmpeg` | Screen recording for animations and transitions; sampled at 1 fps for frame analysis. |
| **Network** (if any) | mitmproxy or Charles | If WPS makes any HTTP calls, capture them — usually does for cloud sync. |

### 7C. The crawler architecture

```
┌─────────────────────────────────────────────────────────────────┐
│  Computer Use loop (the "brain")                                │
│                                                                 │
│   while frontier not empty:                                     │
│     state = pop(frontier)                                       │
│     restore_state(state)                                        │
│                                                                 │
│     ┌─ ax_tree = atomacos.dump(WPS)                             │
│     ├─ screenshot = mss.capture()                               │
│     ├─ ocr_text = tesseract(screenshot)                         │
│     │                                                           │
│     ├─ hash = content_hash(ax_tree, ocr_text)                   │
│     ├─ if hash in seen: continue   (dedupe)                     │
│     ├─ seen.add(hash)                                           │
│     │                                                           │
│     ├─ save capture/<hash>.json (ax+ocr+meta)                   │
│     ├─ save capture/<hash>.png                                  │
│     │                                                           │
│     ├─ ask Computer Use: "given this screen and visited list,   │
│     │   what unexplored interactive element should I click?"    │
│     ├─ click(suggested_coords)                                  │
│     ├─ wait_for_settle(500ms)                                   │
│     └─ frontier.push(new_state)                                 │
│                                                                 │
│   output: capture/ directory + state_graph.json                 │
└─────────────────────────────────────────────────────────────────┘
```

**Key properties:**
- **Recursive** — handles nesting to arbitrary depth (your "20 levels" requirement)
- **Content-hashed** — same screen reached two ways merges into one node, no infinite loops
- **Autonomous** — you start it, walk away; come back to a populated `capture/`
- **Verifiable** — output is a state graph (`nodes=screens, edges=interactions`), which Playwright re-walks on our clone in Phase 6

### 7D. What about Windows / Linux desktop references?

- **Windows:** swap `atomacos` for `pywinauto` or `uiautomation` (UIA framework). Everything else stays.
- **Linux:** `AT-SPI` via `pyatspi`. Less polished than macOS/Windows.
- **Cross-platform fallback:** if AX coverage is poor (apps that render in canvases — Figma, Photoshop), fall back to **pure vision** — Computer Use makes decisions from screenshots alone, with OCR as the text source. Slower but works on anything visible.

### 7E. What about Electron apps?

Electron apps are Chromium under the hood — you *can* attach Playwright via Chrome DevTools Protocol if you launch the app with `--remote-debugging-port`. So:

- **Pure desktop (Cocoa/Win32/UIA):** the stack above
- **Electron / Tauri / CEF-based:** Playwright works if you can enable remote debugging

For WPS specifically, parts of it are Electron-ish — worth checking first whether `--remote-debugging-port` is exposed. If yes, you get Playwright for free on the capture side too.

### 7F. What about the verification side?

Our build is **always** a Next.js webapp regardless of the reference type. So Playwright handles verification universally. Capture is the only place we need desktop-specific tooling.

---

## 8. Specific instantiation for WPS — week by week

### Week 0 (this week): Foundation
- Install IDE MCP, Playwright MCP, SQLite MCP, Excalidraw MCP
- Write the 4 hooks (`.claude/hooks/*.sh`) and `settings.json`
- Run `fewer-permission-prompts`
- Refresh CLAUDE.md with toolkit pointers
- **Deliverable:** every Edit/Write on this repo is auto-checked from now on.

### Week 1: Capture + spec
- Build the `atomacos`-based crawler in `scripts/capture/`
- Run it on WPS desktop → populate `capture/`
- Write `docs/spec.yaml` skeleton + JSON-schema
- Phase 1+2+3+4 — populate spec.yaml with WPS entities, endpoints, screens, components
- **Deliverable:** complete `spec.yaml` reviewed and locked.

### Week 2: Build (breadth-first)
- `rl-schema-designer` → migration + models + schemas
- `rl-resource-builder` in parallel for each entity
- Layout shell + routing + token-locked Tailwind
- All endpoint stubs returning valid responses
- **Deliverable:** every route renders *something*, every endpoint returns *something*.

### Week 3: Build (screen by screen)
- `rl-screen-builder` one screen at a time, all states
- Each screen ends with `/diff-ref <screen>` < 2%
- `/showcase` route built for component QA
- **Deliverable:** every screen done, visual-diff green.

### Week 4: Verify
- `/loop ./grade.sh` until green
- `/security-review` pass
- Final `/preflight` clean
- Package the toolkit as `rl-toolkit` plugin
- **Deliverable:** shipped + plugin published.

---

## 9. Success metrics (the POC scoreboard)

Without measurable targets, the POC is vibes. With these, we know if SDLC-for-Claude actually compounds:

| Metric | Typical RL baseline | POC target | Why it matters |
|---|---|---|---|
| Time to first working screen | 1–2 days | < 4 hours | Tests whether front-loaded spec accelerates first delivery |
| Schema rewrites mid-project | 1–3 | 0 | Tests whether Phase 3 prevents downstream churn |
| Pixel diff at "done" | "looks close" | <2% per screen, automated | Tests visual-diff harness |
| Grader pass rate on first run | typically <50% | >80% | Tests whether spec.yaml-driven build matches expectations |
| Lines of code per screen | high (re-built atoms) | low (rl_components reuse) | Tests `rl-component-scout` discipline |
| Time per *additional* screen after first | shrinks slowly | shrinks fast | Tests sub-agent reuse |
| Cross-RL reuse | 0% | 60%+ via plugin | Tests team-scale leverage |

Report metrics in `docs/POC_RESULTS.md` at week 4.

---

## 10. Risks & mitigations

| Risk | Likelihood | Impact | Mitigation |
|---|---|---|---|
| spec.yaml becomes stale (reality drifts) | Medium | High | `spec-changed` hook auto-regenerates types; treat spec.yaml as authoritative — code drift fails CI |
| Desktop capture misses key flows | Medium | High | Combine AX tree + Computer Use + screen recording; manual walkthrough as backup |
| Sub-agent output inconsistent across resources | Medium | Medium | Tight system prompts + JSON-schema-validated spec input + post-edit hooks |
| Plugin breaks on future Claude Code versions | Low | Medium | Keep plugin minimal, depend on stable APIs; integration test on each Claude Code release |
| Team resists SDLC overhead | High | High | The POC's job: show that overhead pays for itself in week 1. If not, it's a real signal. |
| WPS reference too large to fully capture | Medium | Medium | Scope the POC to 1–2 surfaces (e.g., Documents list + editor shell), not the whole suite |
| Computer Use cost balloons | Medium | Low | Cache state hashes aggressively; use Computer Use only when AX is insufficient |

---

## 11. Build sequence (the 8 waves, in order)

| Wave | Build | Effort | Unlocks |
|---|---|---|---|
| 1 | Hooks + `update-config` + permissions | ½ day | Auto-quality on this repo today |
| 2 | `spec.yaml` DSL + JSON-schema validator | ½ day | All sub-agents have a real input |
| 3 | Sub-agents: schema-designer, resource-builder, screen-builder | 1 day | Build phase parallelizes |
| 4 | Slash commands: `/new-resource`, `/new-screen`, `/preflight`, `/diff-ref` | ½ day | One-keystroke flows |
| 5 | Playwright + pixel-diff verification harness | ½ day | Visual regression auto |
| 6 | Capture engine (atomacos + Computer Use + OCR) | 1 day | Exhaustive WPS reference dump |
| 7 | Package as `rl-toolkit` plugin | ½ day | Team-scale; future RLs free |
| 8 | CLAUDE.md template + `rl-toolkit init` scaffolder | ½ day | New RL = one command |

**Total: ~5 focused days for permanent, team-wide productivity uplift.**

---

## 12. Glossary

| Term | Meaning |
|---|---|
| **RL** | Reverse Learning — Scaler's term for a 1:1 product clone exercise |
| **spec.yaml** | Machine-readable specification, single source of truth for the project |
| **AX tree** | macOS Accessibility hierarchy — structured UI tree of any app |
| **Computer Use** | Anthropic's model capability for driving GUIs via screenshots + clicks |
| **Golden** | Reference image committed to git; pixel-diff target |
| **State graph** | Nodes = unique screens; edges = interactions that transition between them |
| **`rl-toolkit`** | The Claude Code plugin packaging this entire methodology |
| **Hook** | Shell command run by Claude Code on lifecycle events (PostToolUse, Stop, etc.) |
| **Sub-agent** | Specialist Claude agent invoked via the `Agent` tool, with isolated context |
| **Showcase route** | Internal `/showcase` page rendering every component × every state for QA |

---

## 13. What to read before the call

| Resource | Why |
|---|---|
| [Design Docs at Google](https://www.industrialempathy.com/posts/design-docs-at-google/) | Practical "what goes in a design doc and why" — short, opinionated |
| [C4 Model](https://c4model.com) | Top-down decomposition framework — informs the Component Design phase |
| OpenAPI-first design (any intro) | The "API spec before any endpoint" discipline — same principle for our spec.yaml |
| Anthropic [Computer Use docs](https://docs.anthropic.com) | What the desktop-capture brain can and can't do |
| [Playwright crawler patterns](https://playwright.dev) | The verification-side walker |

The one mental shift to bring: in traditional SDLC, design is *for humans to read*. In Claude-assisted SDLC, design is *for the LLM to consume*. Different output format (YAML, JSON-schema, structured), same intent.

---

## 14. Open questions for the call

1. POC scope: full WPS surface or 1–2 sub-surfaces?
2. Success-metric baselines: do we have *any* historical data on prior RL delivery times?
3. Plugin distribution: internal git or proper Claude Code plugin registry?
4. Capture-engine investment level: full Computer Use + AX, or start with AX-only and add Computer Use if coverage gaps appear?
5. Who else on the team co-builds the toolkit vs. just consumes it?
6. Is there a "second POC" candidate (smaller, web-based) as a methodology shakedown before WPS?

---

*Document owner: this POC working group. Update via PR — `spec-changed` hook does not apply here, this is the methodology itself.*

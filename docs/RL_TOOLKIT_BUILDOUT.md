# RL Project Execution — How We'll Actually Build This

> **What this doc is:** the execution plan for building the WPS RL (and any future RL). How the team moves from "we have a reference" to "we shipped a 1:1 clone." Plugins, hooks, and tools are supporting infrastructure — the focus here is the *project work*.
>
> **Who it's for:** anyone building an RL.
>
> **Companion docs:**
> - `docs/RL_POC.md` — formal POC plan
> - `docs/RL_POC_EXPLAINED.md` — methodology in plain English
> - `docs/RL_PLUGINS.md` — plugin strategy (read if you're authoring tools, not building the RL)

---

## TL;DR

| Question | Answer |
|---|---|
| What are we building? | A 1:1 pixel-perfect clone of WPS Office as a Next.js webapp |
| What's the approach? | 6-phase SDLC: capture → API → schema → components → build → verify |
| What's the urgency? | **As fast as possible.** No calendar deadlines. Move to the next chunk the moment the current one's exit criteria are met |
| How do we ensure quality? | Hooks auto-check every edit, sub-agents specialize each phase, automatic visual diff against reference, grader chase loop until green |
| What about the plugins? | Built alongside the project as supporting infrastructure — each plugin solves a friction we hit *while building WPS*. See `docs/RL_PLUGINS.md` for the toolkit side |
| How does this scale to future RLs? | Every learning from WPS becomes a reusable tool or convention; next RL inherits via `rl-toolkit init` |

---

# Part 1 — What "done" looks like

Before talking about how to build, lock what "done" means.

**WPS RL is done when:**

| Criterion | How we know |
|---|---|
| Every reference screen is recreated | `docs/reference/` matches `docs/spec.yaml` screens; every screen renders in our app |
| Every screen is <2% pixel diff vs reference | Automated visual diff harness reports per-screen |
| Every captured flow works in our app | Playwright walks the state graph; all flows pass |
| Grader is green | `./grade.sh` returns 0 |
| Code quality clean | type-check, mypy, lint, 800-line rule, no direct fetch, no hardcoded colors — all pass |
| Security review clean | `/security-review` reports no findings |
| Spec is the source of truth | `docs/spec.yaml` exists, validates, and matches both BE and FE |

If any of these is false, we're not done. If all are true, we ship.

---

# Part 2 — The execution sequence (project chunks, in order)

Each chunk has: **what we do**, **what we use**, **exit criteria**. Next chunk starts the moment the previous one exits. No calendar — just sequence and velocity.

---

## Chunk 1 — Foundation setup

**What we do:**
- Refresh CLAUDE.md to point at spec.yaml, conventions, toolkit
- Install hooks for auto-quality enforcement
- Set up MCP servers we'll need (IDE, Playwright, SQLite, Excalidraw)
- Allowlist common safe commands (`fewer-permission-prompts`)
- Skeleton `docs/spec.yaml` written

**What we use:**
- Built-in Claude: `update-config`, `fewer-permission-prompts`, `/init`
- Hooks: post-edit-check, stop-review, pre-bash-guard, spec-changed
- MCPs: IDE, Playwright, SQLite, Excalidraw

**Exit criteria:**
- Editing any file triggers the post-edit hook
- Finishing a turn triggers the stop hook
- spec.yaml skeleton in repo
- All MCPs respond

---

## Chunk 2 — Capture the reference

**What we do:**
- Manual walk-through of WPS: record videos of every flow
- Autonomous desktop crawl: atomacos + Computer Use + OCR
- For each screen, capture all 6 states (idle, hover, active, loading, empty, error)
- For each chart, generate state matrix and capture each
- Extract design tokens (colors, spacing, fonts) into `docs/tokens.yaml`
- Audit pass: agent compares captured assets vs checklist, reports gaps
- Fill gaps until checklist 100% green

**What we use:**
- Tools: atomacos, Anthropic Computer Use API, Tesseract OCR, QuickTime
- Custom MCPs we build: `rl-capture`, `rl-ocr`, `rl-token-extract`
- Sub-agents we use: `rl-discovery`, `chart-auditor`, `capture-auditor`

**Exit criteria:**
- `docs/reference/<screen>/` populated for every WPS screen
- `docs/flows.md` lists every user journey
- `docs/tokens.yaml` populated
- `docs/capture-checklist.yaml` 100% checked off

---

## Chunk 3 — Lock the spec

**What we do:**
- Write `endpoints:` section in spec.yaml — every API endpoint with request/response shapes
- Write `entities:` section — every DB entity with fields, relationships, indexes
- Write `screens:` section — every screen with regions, states, interactions, data hooks
- Write `components:` section — for every component, mark as exact / foundation / new from `rl_components` scout
- Validate spec.yaml against its JSON-schema
- Spec is locked: from now, code follows spec, not vice versa

**What we use:**
- Plan mode (`EnterPlanMode`) for schema discussions
- Built-in sub-agent: `Plan` for complex decisions
- Custom sub-agents: `rl-component-foundation` (3-bucket scout)
- Excalidraw MCP for ER diagrams

**Exit criteria:**
- spec.yaml passes JSON-schema validation
- Every endpoint listed; every entity listed; every screen listed with all states; every component has source field
- Spec reviewed by humans
- Spec-changed hook installed and live

---

## Chunk 4 — Backend breadth-first

**What we do:**
- One Alembic migration covering all entities
- All SQLAlchemy models + Pydantic schemas generated from spec
- All routers stubbed — every endpoint returns valid empty data or 404 with right shape
- Seed data covering every UI state (empty, populated, edge values)
- `pnpm reset` runs cleanly

**What we use:**
- Custom sub-agents: `rl-schema-designer`, `rl-resource-builder` (in parallel per entity)
- `Agent` tool fan-out: 4-6 entities built simultaneously
- IDE MCP for live type-check feedback

**Exit criteria:**
- All entities have models, schemas, migration applied
- Every endpoint hit-able and returns valid shape
- `uv run mypy app` clean
- Seed produces enough data to exercise every UI state

---

## Chunk 5 — Frontend scaffolding

**What we do:**
- Layout shell first: sidebar + header + main pane stubs
- Routing for every screen, even if showing placeholders
- Design tokens locked into `tailwind.config.ts` from `tokens.yaml`
- SWR hooks per resource (`useDocuments`, `useFolders`, etc.)
- Component scout pass: copy/adapt all foundation-match components from `rl_components`

**What we use:**
- Custom sub-agents: `rl-resource-builder --frontend`, `rl-component-foundation`
- Built-in agent: `Explore` for "find similar in rl_components"
- Custom slash commands: `/scout <description>`, `/adapt <foundation>`

**Exit criteria:**
- Every route navigates to a page (placeholder OK)
- No magic numbers in any component (tokens only)
- All SWR hooks defined and typed
- `pnpm type-check` clean

---

## Chunk 6 — Screens, one at a time

**What we do:** for each screen in spec.yaml:
1. Open reference screenshots
2. Use `/new-screen <name>` to scaffold the folder
3. Build outer-in: layout → typography → spacing → colors → states (hover/loading/empty/error)
4. Run `/diff-ref <screen>` — should be <2% off
5. Run `/verify` — interactions match flows.md
6. Move on; don't half-finish screens

**What we use:**
- Custom slash commands: `/new-screen`, `/diff-ref`, `/showcase-compare`
- Custom sub-agent: `rl-screen-builder`, `visual-diff-fixer`
- Side-by-side compare route: `/showcase/compare/<screen>`
- Built-in: `/verify` after each screen done

**Exit criteria:** for each screen:
- All states implemented
- `/diff-ref <screen>` returns <2% off
- All interactions in flows.md for that screen work
- Showcase route renders every state

When every screen meets these, chunk is done.

---

## Chunk 7 — Verify and ship

**What we do:**
- Run `/preflight` — full QA: type-check + mypy + lint + 800-line + no-fetch + visual-diff + grader
- Fix any reports
- `/loop ./grade.sh` — grader-fixer agent chases failures until green
- Run `/security-review`
- Document POC outcomes in `docs/POC_RESULTS.md` with metrics

**What we use:**
- Custom slash command: `/preflight`, `/quality-gate`
- Custom sub-agent: `rl-grader-fixer`
- Built-in: `/loop`, `/security-review`

**Exit criteria:**
- Grader green
- Preflight clean
- POC_RESULTS.md written

---

## Chunk 8 — Handoff to next RL

**What we do:**
- All plugins built during this RL are at v1.0 and published
- Identify next RL project
- Run `rl-toolkit init` in that repo — it inherits everything we learned
- Capture any remaining friction as plugin issues

**Exit criteria:**
- Next RL project picked
- Onboarded with toolkit
- Friction list closed or filed

---

# Part 3 — How quality is enforced (without anyone remembering)

The core idea: turn quality from "remember to check" into "harness checks for you" — and in v0.2+, **"harness auto-fixes for you."**

| Layer | What enforces it | What it catches | Self-heals via |
|---|---|---|---|
| **Per file** | `post-edit-check.sh` hook | Type errors, 800-line cap, direct `fetch()` in FE, hardcoded colors | `/auto-fix` → `auto-fixer` agent patches + verifies |
| **Per turn** | `stop-review.sh` hook | Cross-file bugs (runs `/code-review` on diff) | `/auto-fix issue_type=REVIEW` → `review-fixer` patches clear bugs, escalates subjective |
| **Per spec change** *(v0.3)* | `spec-changed.sh` hook | Invalid spec, regen OpenAPI + TS types so drift = compile error | Deterministic regen (no agent needed) |
| **Per destructive op** | `pre-bash-guard.sh` hook | `rm -rf`, force-push, git commits Claude shouldn't make | None — destructive ops require human decision |
| **Per screen** | `/diff-ref` + `visual-diff-fixer` (ships in `rl-visual-verify`) | Pixel drift > 2% | Auto-fixer patches the screen until <2% off |
| **Per feature** | `/code-review` | Correctness bugs in the diff | Used by stop-review hook automatically |
| **Per delivery** | `/quality-gate` + `/preflight` | Anything any of the above missed | `rl-grader-fixer` chases grader-green |

## The self-healing loop

Old design (just-detect):
```
Edit → hook detects → reports → HUMAN reads → HUMAN fixes
```

New design (v0.2+, self-heal):
```
Edit → hook detects → tells Claude to /auto-fix → fixer agent patches → re-verify
  ↓ if clean: done (human barely noticed)
  ↓ if still broken after 2 attempts: escalate to human with diagnosis
```

Every check runs automatically, and most issues get fixed before you see them. You only see what truly needs your judgment — architectural choices, subjective review findings, anything the auto-fixer flagged as needing-human.

---

# Part 4 — Working in parallel (multi-person workflow)

A real RL has multiple people. Parallelism comes from the spec — if everyone reads the same `spec.yaml`, work splits cleanly.

## Division of labor

| Role | What they own |
|---|---|
| **Capture lead** | Chunk 2 (reference capture) end-to-end |
| **Schema/backend lead** | Chunk 4 (backend breadth-first) |
| **Frontend lead** | Chunks 5–6 (scaffolding + screens) |
| **QA / verify lead** | Chunk 7 (preflight + grader chase) |
| **Toolkit owner** | Maintains the plugins as friction surfaces during build |

Same person can wear multiple hats — but each hat has one owner at a time.

## Parallel execution

Once spec is locked (end of Chunk 3), the following can run simultaneously:

| Track A (backend) | Track B (frontend) | Track C (QA) |
|---|---|---|
| Resource builders fan out | Layout shell + tokens | Set up visual-diff harness |
| Migrations applied | Component scout pass | Generate golden images from `docs/reference/` |
| Endpoints return valid data | Screens built one at a time | Pre-flight Playwright walks |

When all three tracks meet up, we're at Chunk 7.

## Per-track sub-agent pattern

Each lead spawns parallel `Agent` calls for independent work:

```
Backend lead — one message:
  Agent(rl-resource-builder, "build Folder")
  Agent(rl-resource-builder, "build Document")
  Agent(rl-resource-builder, "build Comment")

→ 3 parallel sub-agents, no coordination needed (they all read spec.yaml)
```

This is the *real* speedup. Single-threaded RL takes weeks; spec-driven parallel RL is much faster.

---

# Part 5 — Supporting infrastructure (toolkit, briefly)

We build the toolkit *while* we build WPS — dogfooding. Plugins solve real friction as it appears.

| Plugin | What it solves in this project |
|---|---|
| `rl-foundation` | Spec.yaml DSL + hooks + scaffolder + CLAUDE.md template |
| `rl-discovery` | Capture engine for WPS (desktop refs) |
| `rl-components` | The `rl_components` 3-bucket scout |
| `rl-builder` | Schema-designer + resource-builder + screen-builder |
| `rl-visual-verify` | Pixel-diff + side-by-side compare route |
| `rl-quality-gate` | `/preflight` + `/quality-gate` + grader-fixer |

**Order we build them:** `rl-foundation` first (base layer that ships hooks + spec.yaml DSL + scaffolder, so quality enforcement is live on day one). Then `rl-discovery` (capture engine for WPS reference), then `rl-visual-verify` (now that we have references AND built screens to diff), then `rl-components`, `rl-builder`, `rl-quality-gate` in that order.

Full toolkit detail: `docs/RL_PLUGINS.md` and the buildout sequence within. The point here is: plugins exist to **make the project work faster**, not as a separate goal.

---

# Part 6 — Existing Claude functionality we use

We don't reinvent what Claude already gives us. Quick reference:

| Built-in | Used where |
|---|---|
| **Hooks** (settings.json) | All quality enforcement |
| **Plan mode** | Schema design + any non-trivial feature |
| **Memory** | Scaler conventions, spec decisions across sessions |
| **Parallel sub-agents** | Fan-out per resource and per screen |
| **Background agents** | Long capture runs |
| **MCPs**: IDE, Playwright, SQLite, Excalidraw, GitHub, Slack | Tool integration |
| **Skills**: `/run`, `/verify`, `/code-review`, `/loop`, `/security-review`, `update-config` | Daily workflow |
| **Sub-agents**: `Explore`, `Plan`, `general-purpose` | Search, planning, research |

Full list and explanation: `docs/RL_POC_EXPLAINED.md` Part 4.

---

# Part 7 — Risks and how we handle them

| Risk | How we handle it |
|---|---|
| Spec.yaml goes stale | spec-changed hook re-validates + regen types; cultural rule "fix spec first" |
| Capture misses screens | 3-pass triangulation (manual + auto + auditor); checklist must be 100% before Chunk 3 |
| Screens drift visually | Auto-diff on every Stop; <2% target per screen, blocking |
| Schema problems found late | Front-load in Chunk 3 with Plan mode and review |
| WPS scope creeps | Grader defines real scope; ignore non-grader-targeted features in v1 |
| Parallel team conflicts | Spec is single source of truth; merges resolve at spec level, not code |
| Computer Use cost balloons | Cache state hashes; use AX-first, Computer Use only on gaps |
| Plugin work distracts from project | Plugins ship when WPS needs them, not on a side schedule |

---

# Part 8 — How learnings scale to the next RL

Every RL improves the next one. Concretely:

1. **Plugins built during WPS** stay at v1.0 in the registry. Next RL: `rl-toolkit init`.
2. **Patterns that worked** (component foundations, hook configurations, conventions) saved to Claude memory.
3. **`rl_components`** library grows: any new-build component we genuinely needed gets upstreamed.
4. **CLAUDE.md template** in `rl-foundation` absorbs any new convention we discovered.
5. **POC_RESULTS.md** has the metric data so future projects benchmark against ours.

The first RL pays the toolkit-build cost. Every RL after that gets the toolkit for free.

---

# Part 9 — The whole thing in one paragraph

**We build the WPS RL through 8 sequential chunks — foundation setup, capture, spec lock, backend breadth-first, frontend scaffolding, screens one-at-a-time, verify-and-ship, handoff. Each chunk has explicit exit criteria; the next starts when the current one's exit is met. No calendar deadlines — velocity is exit-criteria-driven. Quality is enforced by hooks that auto-check every edit, sub-agents that specialize each phase, automatic visual diff against the reference, and a grader-fixer that loops until green. We work in parallel once the spec is locked: backend resources fan out simultaneously, frontend builds screens independently, QA verifies in real-time. The supporting toolkit (plugins, hooks, agents) is built alongside the project as dogfooding — each plugin solves a real friction we hit. The first RL pays the toolkit cost; every RL after gets the toolkit for free.**

---

# Part 10 — Immediate next steps (start now)

| # | Action | Done when |
|---|---|---|
| 1 | Align on this plan in the call; lock owners per chunk | Each chunk has a named lead |
| 2 | Chunk 1: install hooks, MCPs, allowlist | Edit-a-file triggers post-edit hook; Stop triggers stop-review hook |
| 3 | Chunk 2 kickoff: start desktop capture of WPS | `docs/reference/` starts populating; capture-checklist exists |
| 4 | Parallel: scaffold the first plugin (`rl-foundation`) | Plugin installs in WPS; `/rl-init` scaffolds; post-edit hook fires on edit |
| 5 | Continue Chunk 2 until capture-checklist 100% green | All WPS screens captured with all states |

After step 5, we move directly to Chunk 3 (lock the spec) — no pause.

---

*End of doc. Companions: `docs/RL_POC.md` (formal plan), `docs/RL_POC_EXPLAINED.md` (methodology), `docs/RL_PLUGINS.md` (toolkit details). Update via PR.*

# RL Build — A Narrative Walkthrough

> **What this doc is:** the build, told as a story. Plain English, beginner-friendly. At every step, you see which plugins, skills, sub-agents, MCPs, and hooks fire — both the ones we built (**ours**) and the ones already in Claude or installed from elsewhere (**others**).
>
> **Read it like:** a play-by-play of someone building an RL with the toolkit.
>
> **Companion docs:**
> - `docs/RL_TOOLKIT_BUILDOUT.md` — the formal execution plan (chunks 1–8)
> - `docs/RL_POC_EXPLAINED.md` — methodology in plain English
> - `docs/RL_PLUGINS.md` — what's in each plugin

---

## Legend

| Badge | Meaning |
|---|---|
| 🔵 **Ours** | A custom plugin or piece we built |
| ⚪ **Others** | Built into Claude Code or an external MCP we install |
| 🪝 **Hook** | Fires automatically — no one calls it |
| ✨ **Slash command** | Someone types `/something` to trigger it |
| 🤖 **Sub-agent** | A specialist Claude with a focused job |
| 🔌 **MCP** | External tool wired into Claude |

---

# Chunk 1 — Foundation setup (you sit down with a fresh repo)

You open the WPS repo in Claude Code. The repo has the scaffofor wld (`backend/`, `frontend/`, `docs/`) but no toolkit yet.

### What you type
```
/rl-init
```

### What fires

| | Component | What it does |
|---|---|---|
| 🔵 ✨ | **`/rl-init`** (from `rl-foundation`) | Reads the repo, asks 2-3 setup questions, writes `.claude/settings.json` with all four hooks wired up |
| 🔵 | `rl-foundation` plugin scaffolder | Drops `docs/spec.yaml` skeleton, writes the JSON-schema for the spec format, refreshes CLAUDE.md |
| ⚪ ✨ | **`fewer-permission-prompts`** | Scans your last few transcripts, proposes safe commands to allowlist |

Behind the scenes, three hook scripts get installed in `.claude/hooks/`:

| | Component | Will fire on | Self-heals via |
|---|---|---|---|
| 🔵 🪝 | `post-edit-check.sh` | Every Edit/Write tool call | `/auto-fix` (auto-invoked on issue) → `auto-fixer` sub-agent patches |
| 🔵 🪝 | `stop-review.sh` | End of every Claude turn | `/auto-fix issue_type=REVIEW` → `review-fixer` sub-agent patches |
| 🔵 🪝 | `pre-bash-guard.sh` | Before any Bash command | No auto-fix (destructive ops require human decision) |

A fourth hook — 🔵 🪝 `spec-changed.sh` — ships in v0.3 once spec.yaml has real content.

You install the MCPs you'll need:

| | Component | What it gives Claude |
|---|---|---|
| ⚪ 🔌 | **IDE MCP** (Anthropic) | Live TS/Python errors without running CLI |
| ⚪ 🔌 | **Playwright MCP** (Anthropic) | Browser automation tools |
| ⚪ 🔌 | **SQLite MCP** (community) | Inline DB queries |
| ⚪ 🔌 | **Excalidraw MCP** (community) | Draw diagrams |

**Exit:** edit any file → post-edit hook prints "✅ type-check passed." You're ready.

---

# Chunk 2 — Capture WPS

You open WPS Office on your Mac. You also want Claude to look at it.

### What you type
```
/capture-ref
```

### What fires

| | Component | What it does |
|---|---|---|
| 🔵 ✨ | **`/capture-ref`** (from `rl-discovery`) | Kicks off the desktop capture engine |
| 🔵 🤖 | **`rl-discovery`** sub-agent | Coordinator. Decides what to capture and in what order |
| 🔵 🔌 | **`rl-capture`** MCP | Wraps three tools: `atomacos.dump()` (UI tree), `screenshot()`, `pyautogui.click()` |
| ⚪ | **Anthropic Computer Use API** | The "brain" — looks at a screenshot, decides what to click next |
| 🔵 🔌 | **`rl-ocr`** MCP | Pulls text from screenshots that AX missed |
| 🔵 🔌 | **`rl-token-extract`** MCP | Samples colors + measures spacing from reference images |

For the next couple of hours, the engine runs autonomously: takes screenshot → asks Computer Use what to click next → clicks → records new state → repeats. Recursive, dedupes via content hash.

Meanwhile, you might also record some flows manually with QuickTime — the engine will read those frames later.

### After capture, you run
```
/audit-capture
```

### What fires

| | Component | What it does |
|---|---|---|
| 🔵 ✨ | **`/audit-capture`** (from `rl-discovery`) | Triggers the audit pass |
| 🔵 🤖 | **`capture-auditor`** sub-agent | Compares `docs/reference/` against `capture-checklist.yaml`, reports missing states |
| 🔵 🤖 | **`chart-auditor`** sub-agent | For every chart-shaped region, generates 25-item state matrix and checks coverage |

If gaps: re-run capture with targeted prompts. Loop until 100% green.

🪝 **Hook firing throughout:** `stop-review.sh` fires at end of each turn but doesn't do much yet — no code changes to review.

**Exit:** `docs/reference/` populated, checklist 100% checked, `tokens.yaml` populated.

---

# Chunk 3 — Lock the spec

Now you turn the captured assets into a structured spec.

### What you type
```
EnterPlanMode
```

Then you have a conversation: "Let's design the entities for WPS. Documents have folders, comments, versions..."

### What fires

| | Component | What it does |
|---|---|---|
| ⚪ | **Plan mode** | Claude works in read-only design mode. No code edits until you exit. |
| ⚪ 🤖 | **`Plan` sub-agent** | Generates an ER diagram, lists trade-offs (denormalize comments? soft-delete docs?) |
| ⚪ 🔌 | **Excalidraw MCP** | You/Claude sketch the ER diagram visually |

You exit plan mode, accept the design. Claude writes the `entities:`, `endpoints:`, `screens:` sections to `docs/spec.yaml`.

The moment that file is saved:

| | Component | What it does |
|---|---|---|
| 🔵 🪝 | **`spec-changed.sh`** hook fires | Validates spec.yaml against JSON-schema (blocks if invalid), runs FastAPI to dump OpenAPI, runs `openapi-typescript` to regenerate `frontend/lib/api/schema.d.ts` |

Now you do the component pass. For each component you'll need (DocumentRow, FolderTree, OwnerDropdown...):

### What you type
```
/scout "dropdown for selecting document owner with avatars"
```

### What fires

| | Component | What it does |
|---|---|---|
| 🔵 ✨ | **`/scout`** (from `rl-components`) | Triggers component foundation search |
| 🔵 🤖 | **`rl-component-foundation`** sub-agent | Searches `rl_components` GitHub repo, returns 3-bucket verdict: exact / foundation / no match |
| ⚪ 🤖 | **`Explore`** (sometimes) | If a local copy of `rl_components` exists, uses Explore for fast grep |

For each component, the scout writes the verdict into spec.yaml's `components:` section with the `source:` field filled in.

**Exit:** `docs/spec.yaml` complete, JSON-schema valid, reviewed.

---

# Chunk 4 — Backend breadth-first

Now the build starts. You go wide first — every entity, every endpoint stubbed simultaneously.

### What you type
```
/new-resource Folder
```

### What fires (in PARALLEL)

| | Component | What it does |
|---|---|---|
| 🔵 ✨ | **`/new-resource`** (from `rl-builder`) | Orchestrator — fans out 4 sub-agent calls in one message |
| 🔵 🤖 | **`rl-schema-designer`** | Generates Folder SQLAlchemy model, Pydantic schema, Alembic migration entry |
| 🔵 🤖 | **`rl-resource-builder`** (backend) | Generates `backend/app/routers/folders.py` with all CRUD endpoints |
| 🔵 🤖 | **`rl-resource-builder`** (frontend) | Generates `frontend/lib/hooks/useFolders.ts` SWR hook + TS types |
| 🔵 🤖 | **`seed-author`** | Adds 5 demo folders to `seed.py` |

All 4 run at the same time using Claude's parallel `Agent` tool. They never coordinate — they all just read `docs/spec.yaml`.

After each sub-agent writes its file:

| | Component | What it does |
|---|---|---|
| 🔵 🪝 | **`post-edit-check.sh`** fires per file | Runs `tsc --noEmit` on .tsx, `mypy` on .py, checks 800-line cap, greps for `fetch(` and hex colors |
| ⚪ 🔌 | **IDE MCP** (`getDiagnostics`) | Returns live errors so Claude can fix immediately |

You repeat `/new-resource` for every entity (Document, Comment, User, Version, etc.). Within minutes you have:
- All migrations applied
- All endpoints returning valid (empty or seeded) data
- All FE hooks defined

At the end of each turn:

| | Component | What it does |
|---|---|---|
| 🔵 🪝 | **`stop-review.sh`** fires | `git diff`, runs `/code-review` on the diff via headless Claude, reports findings |

**Exit:** every endpoint reachable, every route returns valid shape, `mypy` and `tsc` clean.

---

# Chunk 5 — Frontend scaffolding

Layout shell first. Tokens second. Screens... later (Chunk 6).

You write `tailwind.config.ts` using values from `docs/tokens.yaml`. Then build the app-frame.

### What fires implicitly

| | Component | What it does |
|---|---|---|
| ⚪ 🤖 | **`Explore`** | "Find every layout component in `rl_components`" — fast grep, returns matches |
| 🔵 🤖 | **`rl-component-foundation`** | For each layout piece (sidebar, header), confirms source from rl_components or marks "new build" |
| 🔵 🪝 | **`post-edit-check.sh`** | Fires on every edit — enforces tokens, no hardcoded colors |

You also run a token audit:

### What you type
```
/audit-tokens
```

### What fires

| | Component | What it does |
|---|---|---|
| 🔵 ✨ | **`/audit-tokens`** (from `rl-components`) | Triggers full FE scan |
| 🔵 🤖 | **`rl-token-auditor`** | Greps for hex codes, hardcoded sizes, magic numbers; proposes token replacements |

**Exit:** every route navigates to something; all FE hooks defined; no hardcoded styles anywhere.

---

# Chunk 6 — Screens, one at a time (the bulk of the work)

For each screen in spec.yaml, you do this loop. Let's say you're building `DocumentList`.

### What you type
```
/new-screen DocumentList
```

### What fires

| | Component | What it does |
|---|---|---|
| 🔵 ✨ | **`/new-screen`** | Reads `screens.DocumentList` from spec.yaml |
| 🔵 🤖 | **`rl-screen-builder`** | Creates `frontend/app/folders/[folder_id]/`, generates page.tsx + state components (loading, empty, error, populated), wires the route |
| 🔵 🤖 | **`fixture-author`** | Creates `DocumentList.fixtures.ts` for the showcase route |

Hooks fire as files get written:

| | Component | What it does |
|---|---|---|
| 🔵 🪝 | **`post-edit-check.sh`** | Per file: type-check, line cap, etc. |

Now you check visual fidelity:

### What you type
```
/diff-ref DocumentList
```

### What fires

| | Component | What it does |
|---|---|---|
| 🔵 ✨ | **`/diff-ref`** (from `rl-visual-verify`) | Triggers the visual diff harness |
| 🔵 | `visual_diff.py` script | Starts dev server if not running, navigates Playwright to `/folders/abc`, screenshots at 1280x800 |
| ⚪ 🔌 | **Playwright MCP** | Drives the browser to take the screenshot |
| 🔵 🔌 | **`rl-pixeldiff`** MCP | Diffs screenshot vs `docs/reference/DocumentList/idle.png`, returns "8% off, diff at `scripts/diffs/DocumentList.png`" |

8% is too much. So:

### What fires automatically (or you trigger)

| | Component | What it does |
|---|---|---|
| 🔵 🤖 | **`visual-diff-fixer`** | Reads the diff image, locates red areas, traces them to component source, patches |
| 🔵 🪝 | **`post-edit-check.sh`** | Fires on the patch |
| 🔵 ✨ | **`/diff-ref`** again | Re-runs diff. If <2%, done. If not, loop. |

When you finish the turn:

| | Component | What it does |
|---|---|---|
| 🔵 🪝 | **`stop-review.sh`** | `git diff`, runs `/code-review`, runs **auto-`/diff-ref`** on every touched screen, surfaces any regression |

You verify the behavior:

### What you type
```
/verify
```

### What fires

| | Component | What it does |
|---|---|---|
| ⚪ ✨ | **`/verify`** (built-in) | Drives the live app, confirms interactions work |
| ⚪ 🔌 | **Playwright MCP** | Backs `/verify` — clicks, asserts, navigates |

If you want a side-by-side review:

### What you type
```
/showcase-compare DocumentList
```

| | Component | What it does |
|---|---|---|
| 🔵 ✨ | **`/showcase-compare`** | Opens `localhost:3000/showcase/compare/DocumentList` — reference left, your build right, diff overlay middle, slider to wipe |

Repeat for every screen. Don't half-finish.

**Exit:** every screen <2% off, all interactions pass, showcase route renders every state.

---

# Chunk 7 — Verify and ship

Everything's built. Now you run the full quality gate.

### What you type
```
/preflight
```

### What fires

| | Component | What it does |
|---|---|---|
| 🔵 ✨ | **`/preflight`** (from `rl-quality-gate`) | Runs the whole battery in order |
| ⚪ | `pnpm tsc --noEmit` | TS compile check |
| ⚪ | `uv run mypy app` | Python type check |
| ⚪ | `pnpm lint`, `ruff` | Linting |
| 🔵 | 800-line + no-fetch + token grep | The same checks as post-edit, repo-wide |
| 🔵 | All-screen visual diff | Every screen vs its golden |
| ⚪ 🔌 | **Playwright MCP** | Walks the state graph, verifies all flows |
| ⚪ | `./grade.sh` | Scaler grader |

If grader fails:

### What you type
```
/loop ./grade.sh
```

### What fires

| | Component | What it does |
|---|---|---|
| ⚪ ✨ | **`/loop`** (built-in) | Runs the command repeatedly |
| 🔵 🤖 | **`rl-grader-fixer`** | Reads grader output, locates the bug, patches, re-runs grader, repeats until green |
| 🔵 🪝 | **`post-edit-check.sh`** | Fires on every patch |

Then the final security pass:

### What you type
```
/security-review
```

### What fires

| | Component | What it does |
|---|---|---|
| ⚪ ✨ | **`/security-review`** (built-in) | Reviews auth, input validation, secrets exposure |

Then the report:

### What you type
```
/quality-gate
```

### What fires

| | Component | What it does |
|---|---|---|
| 🔵 ✨ | **`/quality-gate`** | Same as preflight + aggregates everything into `QA_REPORT.md` |
| 🔵 🤖 | **`qa-reporter`** | Writes the structured report (per-check status, regressions, metrics) |

**Exit:** grader green, preflight clean, security review clean, report written.

---

# Chunk 8 — Handoff to the next RL

Your WPS is shipped. The plugins you built during it are mature.

### What happens

| | Component | What it does |
|---|---|---|
| 🔵 | Tag v1.0 on each plugin | `git tag v1.0.0 && git push --tags` per plugin repo |
| ⚪ | `claude plugin publish` (or push to internal registry) | Makes plugins installable by anyone |

Next RL kickoff:

### What you type (in the next RL's repo)
```
claude plugin install rl-toolkit-all
/rl-init
```

### What fires

| | Component | What it does |
|---|---|---|
| ⚪ | `claude plugin install` | Pulls all 6 plugins from the registry, registers them |
| 🔵 ✨ | **`/rl-init`** | Same scaffolder as Chunk 1 — but now in a brand-new repo. Spec skeleton, hooks, CLAUDE.md, MCPs configured |

The next RL starts with everything live from minute one. They go straight to Chunk 2 (capture).

---

# A quick "who fires when" cheat sheet

If you forget what runs when, this table is the answer.

| Moment | Auto-fires | You-trigger |
|---|---|---|
| You edit any file | 🔵 🪝 `post-edit-check.sh` | — |
| You edit `spec.yaml` | 🔵 🪝 `spec-changed.sh` | — |
| You run Bash | 🔵 🪝 `pre-bash-guard.sh` | — |
| You finish a turn | 🔵 🪝 `stop-review.sh` (+ auto visual diff) | — |
| Starting a new RL | — | 🔵 ✨ `/rl-init` |
| Capturing a desktop ref | — | 🔵 ✨ `/capture-ref` |
| Capturing a web ref | — | 🔵 ✨ `/capture-web` |
| Checking capture completeness | — | 🔵 ✨ `/audit-capture` |
| Designing schema | — | ⚪ `EnterPlanMode` |
| Finding a reusable component | — | 🔵 ✨ `/scout "description"` |
| Building a new entity | — | 🔵 ✨ `/new-resource <name>` |
| Building a new screen | — | 🔵 ✨ `/new-screen <name>` |
| Checking visual fidelity | — | 🔵 ✨ `/diff-ref <screen>` |
| Side-by-side comparison | — | 🔵 ✨ `/showcase-compare <screen>` |
| Auditing hardcoded styles | — | 🔵 ✨ `/audit-tokens` |
| Verifying interactions work | — | ⚪ ✨ `/verify` |
| Full quality check | — | 🔵 ✨ `/preflight` |
| Final quality + report | — | 🔵 ✨ `/quality-gate` |
| Chasing grader green | — | ⚪ ✨ `/loop ./grade.sh` |
| Security pass | — | ⚪ ✨ `/security-review` |

🔵 = ours · ⚪ = built-in or external

---

# What's "ours" vs "others" in one summary

## Ours (the 6 plugins, ~25 components total)
| Bucket | Examples |
|---|---|
| Sub-agents | `rl-discovery`, `rl-schema-designer`, `rl-resource-builder`, `rl-screen-builder`, `rl-grader-fixer`, `rl-component-foundation`, `chart-auditor`, `capture-auditor`, `visual-diff-fixer`, `rl-token-auditor`, `seed-author`, `fixture-author`, `qa-reporter` |
| Slash commands | `/rl-init`, `/capture-ref`, `/capture-web`, `/audit-capture`, `/scout`, `/new-resource`, `/new-screen`, `/diff-ref`, `/showcase-compare`, `/audit-tokens`, `/preflight`, `/quality-gate` |
| Hooks | `post-edit-check.sh`, `stop-review.sh`, `pre-bash-guard.sh`, `spec-changed.sh` |
| MCPs | `rl-capture`, `rl-pixeldiff`, `rl-ocr`, `rl-token-extract` |
| DSL | `docs/spec.yaml` schema + JSON-schema validator |

## Others (we install or use as-is)
| Bucket | Examples |
|---|---|
| Built-in Claude skills | `/init`, `/run`, `/verify`, `/code-review`, `/security-review`, `/loop`, `/schedule`, `update-config`, `fewer-permission-prompts` |
| Built-in Claude sub-agents | `Explore`, `Plan`, `general-purpose` |
| Built-in Claude features | Plan mode (`EnterPlanMode`), memory (`/memory`), parallel sub-agents (`Agent` tool), background agents, TaskCreate, MCP integration, plugin system itself |
| MCPs installed | IDE MCP, Playwright MCP, SQLite MCP, Excalidraw MCP, GitHub MCP, Slack MCP, Google Drive MCP |
| External services | Anthropic Computer Use API |
| CLI tools we wrap | Playwright, atomacos, Tesseract, pyautogui, pixelmatch, openapi-typescript, Alembic, pnpm, uv |

---

# The whole build as one paragraph

**You sit down with a fresh repo and type `/rl-init`. Hooks install, spec skeleton drops, MCPs come online. You type `/capture-ref` — for hours, the desktop capture engine drives WPS autonomously (Computer Use + atomacos + OCR) and populates `docs/reference/`. `/audit-capture` confirms 100% coverage. You enter plan mode, design the schema visually, write entity/endpoint/screen/component sections into `spec.yaml` — the `spec-changed` hook auto-regenerates types. For each entity, `/new-resource <name>` fans out 4 sub-agents in parallel; backend stubs ship breadth-first. You build layout, design tokens, SWR hooks, then `/new-screen <name>` for each screen. Every edit auto-typechecks; every turn auto-reviews + auto-visual-diffs. When a screen drifts visually, `visual-diff-fixer` patches it. `/preflight` runs the full quality gate; `/loop ./grade.sh` chases grader-green; `/security-review` is the final pass. Tag plugins v1.0, publish, and the next RL starts with one command. Throughout, the hooks fire automatically — quality is a property of the environment, not anyone's discipline.**

---

*End of doc. Companions: `docs/RL_TOOLKIT_BUILDOUT.md` (formal execution plan), `docs/RL_POC_EXPLAINED.md` (methodology), `docs/RL_PLUGINS.md` (toolkit details). Update via PR.*

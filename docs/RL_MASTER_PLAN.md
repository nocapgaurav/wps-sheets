# RL Master Plan — Before We Start

> **What this doc is:** the single source of truth before we kick off. What we're doing, what already exists, what we'll build, what we'll build *first*, and the green-light checklist.
>
> **Read this first.** Everything else is detail in the companion docs.
>
> **Companion docs (deep-dives):**
> - `docs/RL_POC_EXPLAINED.md` — the methodology in plain English
> - `docs/RL_TOOLKIT_BUILDOUT.md` — full project execution (8 chunks, exit criteria)
> - `docs/RL_PLUGINS.md` — plugin strategy + anatomy
> - `docs/RL_BUILD_WALKTHROUGH.md` — narrative walkthrough with every plugin call shown
> - `docs/RL_POC.md` — formal POC plan

---

# 1. What we're doing (in o

ne paragraph)

We're building a 1:1 pixel-perfect clone of WPS Office as a Next.js webapp. The bigger goal: prove that a disciplined SDLC + a Claude Code plugin toolkit makes RL projects faster, cheaper, and higher quality than ad-hoc prompting — so every future RL inherits the win. WPS is the proving ground. We dogfood: build one plugin → use it on WPS immediately → improve it → build the next. No calendar deadlines; move as fast as exit criteria allow.

### Scope (tightened)

To keep the POC focused: **home screen + Excel-equivalent (Spreadsheets) surface only.** Writer, Slides, PDF, and other WPS suite components are explicitly out of scope for v1.

| Target | Status |
|---|---|
| WPS launch / home / recents / templates | ✅ In scope |
| Spreadsheets (Excel) — workbook, cells, formulas, charts, ribbon | ✅ In scope |
| Writer (text docs) | ❌ Out of scope |
| Slides (presentations) | ❌ Out of scope |
| PDF tools, AI tools, cloud sync UI | ❌ Out of scope |

If the methodology + toolkit work cleanly on these two surfaces, they'll scale to the rest. Better to prove on 2 surfaces than miss on 5.

---

# 2. What already exists (use as-is, don't rebuild)

Before listing what we'll build, here's everything we **adopt**. The toolkit is a thin layer on top of this.

## 2A. Built into Claude Code (always-on)

| Feature | What it gives us |
|---|---|
| **Hooks** (settings.json) | Auto-run scripts on PostToolUse/Stop/PreToolUse — backbone of quality enforcement |
| **Plan mode** (`EnterPlanMode`) | Read-only design before any code |
| **Memory** (`~/.claude/memory/`) | Persistent notes across sessions |
| **Parallel sub-agents** (`Agent` tool) | Multiple specialist Claudes in one message |
| **Background agents** (`run_in_background`) | Long jobs run async |
| **TaskCreate/Update** | Multi-step task tracking |
| **MCP integration** | Wire external tools as Claude-callable |
| **Plugin system** | The whole reason this plan exists |

## 2B. Built-in slash commands

| Skill | When we use it |
|---|---|
| `/init` | Day 1, generate CLAUDE.md |
| `/run` | Boot dev servers |
| `/verify` | Drive the live app, confirm a change works |
| `/code-review` | Diff-level correctness review |
| `/security-review` | Pre-ship security pass |
| `/loop` | Repeat-until-green (grader chase) |
| `update-config` | Edit settings.json |
| `fewer-permission-prompts` | Allowlist safe commands |

## 2C. Built-in sub-agents

| Agent | When |
|---|---|
| `Explore` | Fast read-only repo search |
| `Plan` | Implementation plans before coding |
| `general-purpose` | Open-ended research |

## 2D. MCP servers (install, don't build)

| MCP | Source | Use |
|---|---|---|
| **IDE** (`getDiagnostics`, `executeCode`) | Anthropic | Live TS/Py errors |
| **Playwright** | Anthropic | Browser automation |
| **Filesystem** | Anthropic | Extended file ops |
| **GitHub** | Anthropic | PR/issue ops |
| **SQLite** | Community | Inline DB queries |
| **Excalidraw** | Community | ER diagrams |
| **Google Drive** | Community | Pull reference assets |
| **Slack** | Community | Notifications |

## 2E. CLI tools and libraries we wrap (never rewrite)

| Tool | Used for |
|---|---|
| Playwright | Browser automation |
| Tesseract OCR | Text extraction from images |
| `atomacos` (PyPI) | macOS Accessibility tree |
| `pyautogui` | OS-level mouse/keyboard |
| `pixelmatch` / `odiff` | Image diff |
| `openapi-typescript` | OpenAPI → TS type codegen |
| Alembic | DB migrations |
| Anthropic Computer Use API | Autonomous desktop driving |
| pnpm, uv | Package managers |

**Of every capability the toolkit needs, ~13 already exist and we wrap them. ~6 things are genuinely new. That's the build scope.**

---

# 3. What we build (the 6 plugins)

These are **the gaps** — RL-specific tooling no one has shipped publicly. Each is a thin wrapper + Scaler-specific glue around the existing stack above.

| # | Plugin | What it covers | Mostly wraps |
|---|---|---|---|
| 1 | **`rl-foundation`** | spec.yaml DSL + hooks + scaffolder + CLAUDE.md template | settings.json hooks system, `openapi-typescript` |
| 2 | **`rl-discovery`** | Capture engine (web + desktop), audit | atomacos, Computer Use, Playwright, Tesseract |
| 3 | **`rl-components`** | 3-bucket scout against `rl_components`, token auditor | grep + Claude vision |
| 4 | **`rl-builder`** | yrce-builder + screen-builder sub-agents | spec.yaml + Alembic + SWR pattern |
| 5 | **`rl-visual-verify`** | Pixel-diff harness + side-by-side viewer | Playwright + pixelmatch |
| 6 | **`rl-quality-gate`** | Full preflight + QA report + grader-fixer | aggregates everything |

Plus a meta-plugin `rl-toolkit-all` that installs all six.

---

# 4. The first plugin (and why)

## We build `rl-foundation` FIRST.

### Why it's first
| Reason | Detail |
|---|---|
| Unblocks WPS day one | Auto-quality on every edit, spec.yaml DSL, project scaffolder — useful the moment it's installed |
| Everything else depends on it | The other 5 plugins assume hooks + spec.yaml exist; build the base before the layers |
| Real value, not just plumbing | Type-check on every save + 800-line guard + no-fetch grep + spec validation, all from day one |
| Still small | ~7 files, ~250 lines, ~1 day for v0.1 |

It's the base everything else stands on. Without it, every later plugin has to either install its own hooks or skip quality enforcement.

## What goes into `rl-foundation` v0.2 (self-healing)

```
rl-foundation/
├── plugin.json                  # manifest (v0.2.0)
├── README.md
├── CHANGELOG.md
├── commands/
│   ├── rl-init.md               # /rl-init scaffolder
│   └── auto-fix.md              # /auto-fix dispatches to fixer agents
├── agents/
│   ├── auto-fixer.md            # patches TYPE_ERROR / LINE_CAP / FETCH_USAGE / HEX_COLOR
│   └── review-fixer.md          # patches /code-review findings
├── hooks/
│   ├── post-edit-check.sh       # type-check + 800-line + no-fetch + hex; auto-invokes /auto-fix
│   ├── pre-bash-guard.sh        # block destructive ops + Claude git commits
│   └── stop-review.sh           # auto-/code-review on every turn end; auto-invokes /auto-fix
├── schema/
│   └── spec.schema.json         # JSON-schema for spec.yaml
├── templates/
│   ├── spec.yaml.skeleton       # starter spec.yaml structure
│   └── CLAUDE.md.template       # project CLAUDE.md template
└── claude-snippets/
    └── conventions.md           # Scaler rules to append to CLAUDE.md
```

Total: 14 files. The plugin is **self-healing** — hooks don't just detect, they tell Claude to auto-fix.

### `/rl-init` — what it does
1. Asks 2-3 setup questions (project name, is reference web/desktop)
2. Writes `.claude/settings.json` wiring all three hooks
3. Copies hook scripts into `.claude/hooks/` and chmods them executable
4. Drops `docs/spec.yaml` skeleton if not present
5. Drops the JSON-schema next to it
6. Refreshes `CLAUDE.md` from the template + appends Scaler conventions
7. Prompts to install required MCPs (IDE, Playwright, SQLite, Excalidraw)
8. Reports: "✅ rl-foundation installed. Edit any file to test the post-edit hook."

### The self-healing loop (the key idea in v0.2)

Hooks don't just detect — they tell Claude to auto-fix.

```
1. You edit a file
2. post-edit-check.sh runs → finds a type error
3. Hook exits 1 with: "🔧 To auto-repair, invoke /auto-fix file=... issue_type=TYPE_ERROR ..."
4. Claude sees the failure, calls /auto-fix automatically
5. /auto-fix dispatches to auto-fixer sub-agent
6. Agent patches the file minimally + re-verifies
7. If clean → done (you barely noticed)
8. If still broken after 2 attempts → escalates to you with diagnosis
```

Same loop fires at end of every turn via `stop-review.sh` for cross-file bugs.

### `post-edit-check.sh` — what it does
Fires on every Edit/Write. For the file just touched:
- TS/TSX → `pnpm tsc --noEmit`; on error → tell Claude to `/auto-fix TYPE_ERROR`
- Python → `uv run mypy <file>`; on error → tell Claude to `/auto-fix TYPE_ERROR`
- >800 lines → tell Claude to `/auto-fix LINE_CAP` (which proposes a split, asks before applying)
- Frontend file with `fetch(` → tell Claude to `/auto-fix FETCH_USAGE` (converts to SWR)
- Hardcoded hex color → tell Claude to `/auto-fix HEX_COLOR` (swaps to Tailwind token)

### `stop-review.sh` — what it does
Fires when Claude finishes a turn:
- Gets `git diff HEAD`; if trivial (<20 lines, no code files), skip
- Runs headless `/code-review` on the diff
- If findings → tell Claude to `/auto-fix issue_type=REVIEW`, which dispatches to `review-fixer` sub-agent (patches clear bugs, escalates subjective findings)

### `pre-bash-guard.sh` — what it does
Fires before any Bash call:
- Block `rm -rf`, `git push --force`, `--no-verify`, `git reset --hard`
- Block `git commit`/`git push` entirely (CLAUDE.md: user does commits)
- No auto-fix here — destructive ops require human decisions

### What's NOT in v0.2 (comes in later versions)
- `spec-changed.sh` hook (v0.3) — auto regen OpenAPI + TS types when spec.yaml saves; comes once spec.yaml has real content
- Escalation log file (`.claude/rl-foundation/escalations.log`) for tracking what the auto-fixer couldn't handle
- `/preflight` shortcut (lives in `rl-quality-gate`, plugin #6)

Each shipped as we hit the need in WPS.

---

# 5. Where existing things slot in (the integration map)

Every step of the build calls a mix of existing + ours. Here's the map:

| Build phase | Existing tools used | Our plugins used |
|---|---|---|
| **Setup the repo** | `update-config`, `fewer-permission-prompts`, `/init`, MCP installs | (none yet — first plugin gets built here) |
| **Capture reference** | atomacos, Anthropic Computer Use, Tesseract, Playwright (web case) | `rl-discovery` (orchestration only — wraps the above) |
| **Design spec** | `EnterPlanMode`, `Plan` agent, Excalidraw MCP | `rl-foundation` (spec.yaml DSL + spec-changed hook) |
| **Schema** | Alembic, mypy | `rl-builder` (`rl-schema-designer` sub-agent) |
| **Backend** | Pydantic, FastAPI, IDE MCP for live errors | `rl-builder` (`rl-resource-builder` sub-agent) |
| **Frontend scaffold** | SWR, openapi-typescript, `Explore` agent | `rl-components` (scout), `rl-foundation` (tokens) |
| **Screens** | Playwright (via MCP), Tailwind | `rl-builder` (`rl-screen-builder`), `rl-visual-verify` (diff) |
| **Verify** | `/code-review`, `/verify`, `/security-review`, `/loop` | `rl-quality-gate` (preflight + report) |

The toolkit's job is to **specialize and orchestrate** existing pieces for the RL workflow — not replace them.

---

# 6. Build order (the journey)

Each plugin ships when WPS needs it. Move to the next only when exit criteria are met.

| Order | Plugin | WPS step it unblocks | Exit criteria |
|---|---|---|---|
| 1 | `rl-foundation` v0.3.1 ✅ **DONE** | Spec.yaml + auto-quality + LLD enforcement + self-heal on every edit | `/rl-init` scaffolds; post-edit + lld-check hooks fire; auto-fix repairs |
| 2 | `rl-discovery` v0.1 ✅ **DONE** | Exhaustive WPS reference capture | `docs/reference/` populated; checklist 100% |
| 3 | `rl-visual-verify` v0.1 | Visual diff on captured + built screens | `/diff-ref` runs and returns % off |
| 4 | `rl-components` v0.1 | Component reuse from `rl_components` | `/scout` returns 3-bucket verdicts |
| 5 | `rl-builder` v0.1 | Build entities and screens fast | `/new-resource` and `/new-screen` work |
| 6 | `rl-quality-gate` v0.1 | Final QA + grader chase | `/preflight` and `/quality-gate` work |

Each plugin matures through real WPS use after v0.1. Tag v1.0 when friction reports stop.

---

# 7. The hooks that run silently throughout (with auto-fix)

These ship in `rl-foundation` and apply to every step. **Self-healing in v0.2:** when a hook finds an issue, it tells Claude to invoke `/auto-fix`, which dispatches to a specialist fixer agent that patches the issue + verifies.

| Hook | Fires when | Catches | Auto-fix path |
|---|---|---|---|
| `post-edit-check.sh` | Every Edit/Write | Type errors, >800 lines, direct `fetch()`, hardcoded hex colors | `/auto-fix` → `auto-fixer` agent patches + verifies |
| `stop-review.sh` | End of every Claude turn | Cross-file bugs (runs `/code-review` on the diff) | `/auto-fix issue_type=REVIEW` → `review-fixer` agent patches clear bugs, escalates subjective ones |
| `pre-bash-guard.sh` | Before any Bash | Destructive ops, Claude git commits | No auto-fix (human decides) |
| `spec-changed.sh` *(v0.3 — planned)* | spec.yaml saved | Invalid spec; auto-regen OpenAPI + TS types | N/A (deterministic regen) |

Quality is a property of the environment, not anyone's discipline — and now the *fix* is automatic too, not just the *detection*.

---

# 8. The "check before build" discipline

Before any plugin or sub-agent we author, do the 15-min check:

| Source | Search |
|---|---|
| Claude Code marketplace / docs | The capability by name |
| GitHub topic `claude-code-plugin` | Same |
| GitHub topic `mcp-server` | Same |
| Anthropic's MCP registry | Same |
| `rl_components` repo (for any UI/util) | By name, by shape, by behavior |

If close enough exists → adopt + customize. If genuine gap → build the smallest version that works.

---

# 9. The first move (right now)

**Already built:** `rl-foundation` v0.2.0 is scaffolded at `/Users/mayankvashisht/Desktop/Scaler_Labs/rl-plugins/rl-foundation/` — 14 files including 2 fixer sub-agents, 3 hooks (post-edit, pre-bash, stop-review), and the `/auto-fix` dispatcher.

To install and test:

| # | Action | Outcome |
|---|---|---|
| 1 | `cd /Users/mayankvashisht/Desktop/Scaler_Labs/rl_wps` | In the WPS project |
| 2 | `claude plugin install /Users/mayankvashisht/Desktop/Scaler_Labs/rl-plugins/rl-foundation` | Plugin registered |
| 3 | `/rl-init` | Scaffolds spec.yaml + wires hooks + refreshes CLAUDE.md |
| 4 | Edit any file (e.g., add a deliberate type error to a `.py` file in `backend/`) | Post-edit hook fires; mypy catches the error; hook tells Claude to `/auto-fix` |
| 5 | Claude auto-invokes `/auto-fix` → auto-fixer agent patches the error → hook re-runs clean | Self-healing loop closed |

When step 5 completes without your intervention, the plugin is proven. Iterate to v0.3 based on what friction surfaces — likely adding `spec-changed.sh` once spec.yaml has real content.

---

# 10. The green-light checklist

Before we start coding plugins, confirm these are agreed:

| Question | Status |
|---|---|
| Do we agree this is the right approach (dogfooded SDLC + 6 plugins)? | ✋ Awaiting confirm |
| Do we agree `rl-foundation` is the first plugin to build (base layer, unblocks WPS day one)? | ✋ Awaiting confirm |
| Do we agree no calendar deadlines — just exit criteria? | ✋ Awaiting confirm |
| Do we agree single owner per plugin? | ✋ Awaiting confirm |
| Is there a second person to co-build with, or solo for now? | ✋ Awaiting confirm |
| Is WPS scope = full app or 1-2 surfaces? | ✋ Awaiting confirm |
| Where do plugin repos live (internal git / GitHub org / other)? | ✋ Awaiting confirm |

If all greens: build `rl-foundation` v0.1 today.

---

# 11. The whole plan in one paragraph

**We build a 1:1 WPS Office clone as a Next.js webapp using a 6-plugin toolkit we author in parallel with the project. Of every capability the toolkit needs, ~13 are already in the Claude/MCP/CLI ecosystem (Playwright, IDE MCP, atomacos, Computer Use, Tesseract, openapi-typescript, etc.) and we adopt them as-is; ~6 are RL-specific gaps we build as thin orchestrators on top. The first plugin — `rl-foundation` v0.2 — is **done**: it ships quality hooks, the spec.yaml DSL, the scaffolder, and a self-healing auto-fixer that patches issues automatically rather than just reporting them. Each subsequent plugin ships when WPS needs it, with v1.0 tagged when friction reports stop. No calendar deadlines — every chunk ships when exit criteria are met. After WPS, every future RL inherits the toolkit via `claude plugin install rl-toolkit-all` and starts with one command.**

---

*End of doc. When the green-light checklist is confirmed, we move to building `rl-foundation` v0.1.*

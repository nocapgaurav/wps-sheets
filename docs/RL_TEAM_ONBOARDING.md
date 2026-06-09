# RL Toolkit — Team Onboarding Guide

> **What this doc is:** the single page a new RL engineer reads to get the toolkit running on their machine. Assumes the plugins have been published to GitHub.
>
> **Companion docs:**
> - `docs/RL_USAGE.md` — full command reference
> - `docs/RL_CAPTURE_GUIDE.md` — how to do reference capture
> - `docs/RL_MASTER_PLAN.md` — the methodology
> - `docs/RL_PLUGINS.md` — what's inside each plugin

---

## The big picture (read this first)

### The 6-plugin ecosystem

```
                  ┌─────────────────────────────────────────┐
                  │       rl-foundation (base layer)         │
                  │  hooks + LLD + auto-fixer + spec.yaml    │
                  │   FIRES SILENTLY ON EVERY FILE EDIT      │
                  └────────────────┬────────────────────────┘
                                   │ everything depends on it
              ┌────────────────────┼────────────────────────┐
              │                    │                        │
              ▼                    ▼                        ▼
   ┌──────────────────┐  ┌──────────────────┐   ┌──────────────────────┐
   │   rl-discovery   │  │   rl-components  │   │   rl-visual-verify   │
   │ ───────────────  │  │ ───────────────  │   │  ──────────────────  │
   │ capture reference│  │ scout rl_compo-  │   │ pixel-diff your     │
   │  /capture-desktop│  │ nents library    │   │  build vs golden     │
   │  /capture-web    │  │  /scout          │   │  /diff-ref           │
   │  /audit-capture  │  │  /audit-tokens   │   │  /showcase-compare   │
   │  /organize-capt. │  │                  │   │                      │
   │  /extract-tokens │  │                  │   │                      │
   └────────┬─────────┘  └─────────▲────────┘   └─────────▲────────────┘
            │                      │ called by             │ called after
            │ produces             │ rl-builder            │ each /new-screen
            ▼                      │                       │
        docs/reference/            │                       │
        docs/spec.yaml             │                       │
            │                      │                       │
            ▼                      │                       │
            ┌──────────────────────┴───────────────────────┘
            │     ┌──────────────────────────────────┐
            └────▶│         rl-builder               │
                  │  ──────────────────              │
                  │  /new-resource (BE + FE + seed)  │
                  │  /new-screen (page + components) │
                  │  5 sub-agents: schema-designer,  │
                  │  resource-builder, screen-       │
                  │  builder, seed-author, fixture-  │
                  │  author                          │
                  └─────────────┬─w───────────────────┘
                                │
                                ▼
                  ┌──────────────────────────────────┐
                  │      rl-quality-gate             │
                  │  ──────────────────              │
                  │  /preflight (fast checks)        │
                  │  /quality-gate (full QA report)  │
                  │  /fix-grader (loop til green)    │
                  └──────────────────────────────────┘
```

### Cross-plugin calls (the glue)

```
You type:                    Internal sub-agent calls:
─────────                    ─────────────────────────

/new-resource Folder    ──▶  schema-designer  (rl-builder)
                             resource-builder (rl-builder)
                             seed-author      (rl-builder)
                                     │
                                     │ each sub-agent triggers hooks:
                                     ▼
                             post-edit-check  (rl-foundation)
                             lld-check        (rl-foundation)
                                     │
                                     │ on violation:
                                     ▼
                             /auto-fix → auto-fixer or lld-fixer  (rl-foundation)


/new-screen DocumentList ──▶ screen-builder    (rl-builder)
                                     │
                                     │ for each new sub-component:
                                     ▼
                             component-foundation (rl-components)
                                     │
                                     │ returns: exact / foundation / no-match
                                     ▼
                             screen-builder copies/adapts the component
                                     │
                                     ▼
                             fixture-author (rl-builder) → .fixtures.ts


After /new-screen:
/diff-ref DocumentList  ──▶  visual_diff.py (rl-visual-verify)
                                     │
                                     │ if >2% off:
                                     ▼
                             visual-diff-fixer (rl-visual-verify)
                                     │
                                     │ may need token swap:
                                     ▼
                             token-auditor (rl-components)


Final ship:
/quality-gate           ──▶  qa-reporter (rl-quality-gate)
                                     │
                                     │ runs every check:
                                     ▼
                             tsc + mypy + lint + 800-line + no-fetch
                             grep for LLD violations (rl-foundation rules)
                             /diff-ref per screen (rl-visual-verify)
                             ./grade.sh
                             /security-review (built-in skill)
                                     │
                                     ▼
                             writes docs/QA_REPORT.md
```

### Hook fire sequence (silent, every edit)

```
You / Claude edits any file
         │
         ▼
   ┌───────────────────────────────────────────┐
   │  PostToolUse: 3 hooks run in sequence     │
   │                                           │
   │  1. post-edit-check.sh                    │
   │     • tsc errors? mypy errors?            │
   │     • file >800 lines?                    │
   │     • fetch( in frontend?                 │
   │     • hex color anywhere?                 │
   │                                           │
   │  2. lld-check.sh                          │
   │     • db.add/commit in router? (B1)       │
   │     • from app.models in router? (B2)     │
   │     • HTTPException in service? (B3)      │
   │     • function useXxx outside lib/hooks?  │
   │       (F1)                                │
   │     • useSWR in component? (F2)           │
   │                                           │
   │  3. spec-changed.sh (only if spec.yaml)   │
   │     • validate JSON-schema                │
   │     • regen OpenAPI                       │
   │     • regen frontend/lib/api/schema.d.ts  │
   └────────────┬──────────────────────────────┘
                │
        any violation?
                │
        ┌───────┴────────┐
        │                │
        ▼ NO             ▼ YES
   ✅ Continue      ❌ Hook exits 1
                      with message:
                      "🔧 Invoke /auto-fix ..."
                            │
                            ▼
                      Claude reads the failure
                      → calls /auto-fix
                            │
                            ▼
                      Right fixer agent runs:
                      • auto-fixer (TYPE/LINE/FETCH/HEX)
                      • lld-fixer (LLD_VIOLATION)
                      • review-fixer (REVIEW findings)
                            │
                            ▼
                      Restructures file minimally
                            │
                            ▼
                      Re-saves → hooks re-fire → loops until clean

You barely notice. Bad code never makes it to disk.
```

### Stop hook (end of every Claude turn)

```
Claude finishes a turn
         │
         ▼
   ┌─────────────────────────────────────┐
   │  Stop: stop-review.sh runs          │
   │                                     │
   │  • git diff HEAD                    │
   │  • if non-trivial diff:             │
   │      claude -p "/code-review"       │
   │                                     │
   │  • if findings:                     │
   │      → /auto-fix issue_type=REVIEW  │
   │      → review-fixer agent patches   │
   └─────────────────────────────────────┘

Cross-file bugs that per-file hooks can't see get caught here.
```

### The nested capture structure (what `docs/reference/` looks like)

```
docs/reference/
│
├── screens/                            ← Level 1: each captured screen
│   ├── SpreadsheetHome/
│   │   ├── states/
│   │   │   ├── idle.png
│   │   │   ├── hover.png
│   │   │   ├── loading.png
│   │   │   ├── empty.png
│   │   │   └── error.png
│   │   ├── ax-tree.json
│   │   ├── components.json        ← which components compose this screen
│   │   └── meta.json
│   ├── ChartEditor/
│   └── PivotTableConfig/
│
├── components/                         ← Level 2: components (cropped from screens)
│   ├── Ribbon/
│   │   ├── states/
│   │   │   ├── home-tab.png
│   │   │   ├── insert-tab.png
│   │   │   └── formulas-tab.png
│   │   ├── crop-region.json       ← {x,y,w,h} in parent screen
│   │   └── properties.json        ← tab height, padding, colors
│   │
│   ├── FormulaBar/
│   ├── CellGrid/
│   │   ├── states/
│   │   │   ├── empty.png
│   │   │   ├── one-selected.png
│   │   │   ├── range-selected.png
│   │   │   └── editing.png
│   │   └── cells/                 ← Level 3: nested sub-types
│   │       ├── number/
│   │       ├── text/
│   │       ├── date/
│   │       └── formula/
│   │
│   └── Charts/
│       ├── Line/                  ← Level 3: chart types
│       │   ├── states/
│       │   │   ├── 1-point.png    ← data state variants
│       │   │   ├── 5-points.png
│       │   │   ├── 50-points.png
│       │   │   ├── all-zero.png
│       │   │   ├── log-y.png      ← config variants
│       │   │   ├── dark-mode.png
│       │   │   ├── hover.png      ← interaction states
│       │   │   ├── legend-toggled.png
│       │   │   └── animation.mp4  ← short recording
│       │   └── properties.json    ← line thickness, tick count, colors
│       ├── Bar/  (same shape)
│       ├── Pie/
│       └── Scatter/
│
├── state-graph.json                    ← navigation map (nodes + edges)
├── flows.md                            ← user journeys narrated
├── tokens.yaml                         ← extracted colors/spacing/fonts
└── capture-checklist.yaml              ← coverage tracking
```

Every PNG here is a **golden** — what your build must visually match.
Every JSON sits next to it with measurable properties.
This is what `rl-builder` reads to know what to build, and what `rl-visual-verify` diffs against.

---

## Day 1 — Install (10 minutes, once per Mac)

### Step 1 — Install Claude Code (if you haven't)

Follow https://claude.com/claude-code installation guide. Make sure `claude` is on your PATH:

```bash
which claude
# /usr/local/bin/claude or similar
```

### Step 2 — Add the marketplace

```bash
claude plugin marketplace add https://github.com/scaler-labs/rl-plugins.git
```

(Replace `scaler-labs/rl-plugins` with whatever URL the team published the plugin repo to.)

### Step 3 — Install the plugins you need

**Minimum for any RL work:**
```bash
claude plugin install rl-foundation@rl-toolkit
claude plugin install rl-quality-gate@rl-toolkit
```

**If you'll do reference capture or FE work, add:**
```bash
claude plugin install rl-discovery@rl-toolkit
claude plugin install rl-components@rl-toolkit
claude plugin install rl-visual-verify@rl-toolkit
claude plugin install rl-builder@rl-toolkit
```

**Or install all 6 at once (lazy path):**
```bash
for p in rl-foundation rl-quality-gate rl-discovery rl-components rl-visual-verify rl-builder; do
    claude plugin install "$p@rl-toolkit"
done
```

### Step 4 — Verify install

```bash
claude plugin list
```

Should show the plugins you installed, each with `✔ enabled`.

### Step 5 — Install Python deps (for desktop capture / scripts)

```bash
pip3 install atomacos pytesseract pyautogui mss Pillow imagehash pyobjc playwright jsonschema
brew install tesseract ffmpeg
```

If you'll use Playwright (web capture, visual diff):
```bash
playwright install chromium
```

### Step 6 — Grant macOS Accessibility permission

System Settings → Privacy & Security → Accessibility → enable for **your terminal** (or VS Code / iTerm — whichever you launch Claude Code from).

Required for `atomacos` to read other apps' UI trees and `pyautogui` to drive the mouse.

### Step 7 — Important: do NOT set `ANTHROPIC_API_KEY`

Claude Code uses your subscription. If you set `ANTHROPIC_API_KEY`, Claude Code will try to use it as auth and fail with "Invalid API key." Just leave it unset.

---

## Day 1 — Starting an RL project (5 minutes)

### Clone the project (or create a new one)

```bash
git clone https://github.com/scaler-labs/<rl-project>.git
cd <rl-project>
```

### Run the scaffolder (only on brand-new RLs — existing ones already have `.claude/`)

```
/rl-foundation:rl-init
```

It asks 3 questions:
1. Project name (kebab-case — e.g., `rl-figma`)
2. Reference type (`web` or `desktop`)
3. CLAUDE.md handling (`yes` / `merge` / `skip` — pick `merge` if CLAUDE.md exists)

Then drops everything into place: hooks, settings, spec.yaml skeleton.

### Test that the hooks fire

Edit any code file in the project (add a deliberate type error to a Python file). On save, you should see the `post-edit-check` hook flag it with a message like:

```
❌ rl-foundation: TYPE_ERROR in ...
🔧 To auto-repair, invoke: /auto-fix file=... issue_type=TYPE_ERROR
```

Then Claude auto-invokes `/auto-fix` and patches it. If you see this, you're set up correctly.

---

## Day 2+ — Daily commands

### Available slash commands (after install)

| Command | Plugin | When you use it |
|---|---|---|
| `/rl-foundation:rl-init` | rl-foundation | Once per new project |
| `/rl-foundation:auto-fix` | rl-foundation | Usually auto-fired by hooks |
| `/capture-desktop "<app>"` | rl-discovery | Reference capture (desktop) |
| `/capture-web <url>` | rl-discovery | Reference capture (web) |
| `/audit-capture` | rl-discovery | Verify capture coverage |
| `/organize-capture` | rl-discovery | Reorganize flat → nested |
| `/extract-tokens` | rl-discovery | Sample colors/spacing from refs |
| `/scout "<description>"` | rl-components | Search rl_components for matches |
| `/audit-tokens` | rl-components | Find hardcoded styles |
| `/diff-ref <screen>` | rl-visual-verify | Pixel-diff a screen vs reference |
| `/showcase-compare <screen>` | rl-visual-verify | Side-by-side viewer |
| `/new-resource <Entity>` | rl-builder | Scaffold an entity (BE + FE + seed) |
| `/new-screen <Screen>` | rl-builder | Scaffold a screen |
| `/preflight` | rl-quality-gate | Fast pre-ship check |
| `/quality-gate` | rl-quality-gate | Comprehensive QA report |
| `/fix-grader` | rl-quality-gate | Loop grader-fixer until green |

### Full project lifecycle diagram

```
┌─────────────────────────────────────────────────────────────────┐
│  PHASE 0: Machine setup (10 min, once ever)                     │
│    • claude plugin marketplace add <url>                        │
│    • claude plugin install rl-foundation @rl-toolkit            │
│    • ... (other plugins per role)                               │
│    • pip3 install python deps                                   │
│    • brew install tesseract ffmpeg                              │
│    • Grant Accessibility permission                             │
└─────────────────┬───────────────────────────────────────────────┘
                  ▼
┌─────────────────────────────────────────────────────────────────┐
│  PHASE 1: New RL kickoff (5 min, once per project)              │
│    • git clone the project repo                                 │
│    • /rl-foundation:rl-init                                     │
│    • Hooks now fire on every edit                               │
└─────────────────┬───────────────────────────────────────────────┘
                  ▼
┌─────────────────────────────────────────────────────────────────┐
│  PHASE 2: Capture reference (~30 min - 3 hrs)                   │
│    • Open reference app                                         │
│    • /capture-desktop "<app>"  OR  /capture-web <url>           │
│    • /audit-capture (verify coverage)                           │
│    • /organize-capture (flatten → nested)                       │
│    • /extract-tokens (sample design tokens)                     │
│  ─────────────────────────────────────────                      │
│  Output: docs/reference/ + docs/tokens.yaml + docs/flows.md     │
└─────────────────┬───────────────────────────────────────────────┘
                  ▼
┌─────────────────────────────────────────────────────────────────┐
│  PHASE 3: Lock spec.yaml (1-3 hrs, mostly thinking)             │
│    • EnterPlanMode → design entities + endpoints                │
│    • For each component: /scout "<desc>"                        │
│    • Fill spec.yaml.entities + endpoints + components           │
│    • spec-changed hook auto-regens types as you save            │
└─────────────────┬───────────────────────────────────────────────┘
                  ▼
┌─────────────────────────────────────────────────────────────────┐
│  PHASE 4: Backend breadth-first (30 min - 2 hrs)                │
│    • For each entity: /new-resource <Entity>                    │
│    •   → schema-designer + resource-builder + seed (parallel)   │
│    • pnpm migrate && pnpm reset                                 │
│  ─────────────────────────────────────────                      │
│  Output: all endpoints return valid data                        │
└─────────────────┬───────────────────────────────────────────────┘
                  ▼
┌─────────────────────────────────────────────────────────────────┐
│  PHASE 5: Frontend (per-screen, 1-3 hrs × N screens)            │
│    • Lock tokens into tailwind.config.ts                        │
│    • Build layout shell (sidebar/header)                        │
│    • For each screen:                                           │
│        /new-screen <ScreenName>                                 │
│        /diff-ref <ScreenName>                                   │
│        (visual-diff-fixer auto-runs if >2% off)                 │
│        /verify (confirm interactions)                           │
│  ─────────────────────────────────────────                      │
│  Output: every screen <2% pixel diff vs reference               │
└─────────────────┬───────────────────────────────────────────────┘
                  ▼
┌─────────────────────────────────────────────────────────────────┐
│  PHASE 6: Verify and ship (30 min - 2 hrs)                      │
│    • /preflight (fast static checks + grader)                   │
│    • /fix-grader (loop grader-fixer until green)                │
│    • /quality-gate (comprehensive QA report)                    │
│    • Read docs/QA_REPORT.md → READY?                            │
│    • YOU: git commit && git push                                │
│       (Claude is blocked from these)                            │
└─────────────────────────────────────────────────────────────────┘
```

### A typical RL project flow

```
Day 1:
  /rl-foundation:rl-init       (scaffold project, once)
  /capture-desktop "<app>"     (or /capture-web)
  /audit-capture
  /organize-capture            (nest the captures)
  /extract-tokens
  → Manual: design spec.yaml entities + endpoints (Plan mode)
  → Manual: /scout per component, fill spec.yaml.components

Days 2-N (build phase):
  /new-resource <Entity>       (for each entity in spec.yaml)
  ... (parallel sub-agents generate code; hooks enforce quality)

  /new-screen <ScreenName>     (for each screen)
  /diff-ref <ScreenName>       (verify pixel match)
  ... (loop until <2% per screen)

Final day:
  /preflight                   (fast check)
  /fix-grader                  (loop until grader green)
  /quality-gate                (comprehensive QA report → docs/QA_REPORT.md)
  YOU: git commit && git push  (the plugin blocks Claude from doing this)
```

### What runs silently in the background

Even when you're not invoking commands, hooks fire on every action:

| Hook | Fires when | What it does |
|---|---|---|
| `post-edit-check` | After every Edit/Write | Type-check, 800-line cap, no-fetch, no-hex |
| `lld-check` | After every Edit/Write | DB-in-router, hook-outside-lib/hooks, services-import-HTTP |
| `spec-changed` | After spec.yaml save | Validates schema, regen OpenAPI + TS types |
| `pre-bash-guard` | Before every Bash | Block rm -rf, force-push, Claude git commits |
| `stop-review` | End of every turn | Runs /code-review on the diff |

If a hook blocks something, Claude reads the failure message and auto-invokes `/auto-fix` — which dispatches to the right fixer agent and restructures the code automatically.

---

## Updating plugins (when the team ships a new version)

When the team pushes a new plugin version (e.g., `rl-foundation` v0.5.0):

```bash
claude plugin update rl-foundation@rl-toolkit
```

Or update everything:

```bash
for p in rl-foundation rl-discovery rl-components rl-visual-verify rl-builder rl-quality-gate; do
    claude plugin update "$p@rl-toolkit"
done
```

**After any update, you MUST restart Claude Code** (Cmd+Q in the app, then reopen). Plugins load at session start — running sessions don't pick up updates.

---

## Troubleshooting

### Hooks aren't firing

| Likely cause | Fix |
|---|---|
| Session started before plugin install | Quit Claude Code fully (`pkill -9 -f Claude`), reopen |
| Plugin not enabled | `claude plugin list` — should show `✔ enabled`. If not: `claude plugin enable <name>@rl-toolkit` |
| `.claude/settings.json` missing hooks config | Run `/rl-foundation:rl-init` (idempotent — won't overwrite existing user content) |
| Hook scripts not executable | `chmod +x .claude/hooks/*.sh` |

### "Invalid API key" error

You probably set `ANTHROPIC_API_KEY`. Unset it:

```bash
unset ANTHROPIC_API_KEY
# Also remove from ~/.zshrc, ~/.bash_profile, etc. if you added it there
```

Restart Claude Code.

### `/capture-desktop` doesn't see the app

| Cause | Fix |
|---|---|
| Accessibility permission not granted | System Settings → Privacy & Security → Accessibility → enable your terminal |
| App not running | Launch it |
| App is on a different macOS Space | Cmd+Tab to it, make sure it's visible |
| App's process name differs from display name | Use exact bundle ID via `/capture-desktop "com.<vendor>.<app>"` |

### Plugin commands not showing up

Restart Claude Code fully (Cmd+Q + reopen). Verify with `/help` — should list the plugin commands.

### Type-check / mypy errors block every save

That's the post-edit-check hook working as intended. Either:
- Let Claude auto-fix (it'll invoke `/auto-fix` automatically)
- Or fix manually and re-save

### Visual diff shows >2% off even though it looks right

| Cause | Fix |
|---|---|
| Animations not disabled | The diff script injects `transition: none` but some custom CSS overrides — check the rendered HTML |
| Different viewport size | Reference captured at 1280×800; if your screen is different, scale doesn't match |
| Font rendering differs slightly | Acceptable up to ~3-4%; tune the threshold in your spec.yaml fidelity_targets |

### I need to roll back a plugin update

```bash
claude plugin install rl-foundation@rl-toolkit@0.3.1   # specific version
```

---

## What each plugin does — one-line summaries

| Plugin | One-liner |
|---|---|
| `rl-foundation` | Quality + LLD + auto-fix on every save; spec.yaml DSL; project scaffolder |
| `rl-discovery` | Capture the reference (web Playwright / desktop atomacos + screenshots) |
| `rl-components` | Scout the rl_components library before building anything; token auditor |
| `rl-visual-verify` | Pixel-diff your build vs captured reference; auto-patch when >2% off |
| `rl-builder` | Generate code from spec.yaml — schema + backend + frontend + seed |
| `rl-quality-gate` | Final QA suite + grader chase + comprehensive report |

## The 5 LLD rules (enforced by all plugins)

| ID | Rule | What gets blocked |
|---|---|---|
| **B1** | Routers stay thin | `db.add/commit/query/delete` in `backend/app/routers/` |
| **B2** | Routers use schemas, not models | `from app.models` import in routers |
| **B3** | Services are HTTP-agnostic | `APIRouter` / `HTTPException` import in services |
| **F1** | Hooks live in `lib/hooks/` | `function useXxx` defined outside `frontend/lib/hooks/` |
| **F2** | No raw SWR in components | `useSWR()` / `useSWRMutation()` called outside `lib/hooks/` |

When any of these is violated, the lld-check hook blocks the save and the lld-fixer agent restructures the code.

---

## The 6 conventions (Scaler RL standard)

| # | Convention | Enforced by |
|---|---|---|
| 1 | All backend routes prefixed with `/api/` | spec.yaml schema validation |
| 2 | Frontend uses SWR — never `fetch()` directly | post-edit-check hook (FETCH_USAGE block) |
| 3 | Files capped at 800 lines | post-edit-check hook (LINE_CAP block) |
| 4 | Type hints non-negotiable (no `any`, no missing Python annotations) | tsc + mypy via post-edit-check |
| 5 | spec.yaml is the source of truth — code follows spec, never vice versa | spec-changed hook regens types on every spec edit |
| 6 | User does git commits — Claude is blocked | pre-bash-guard hook |

---

## Quick reference card

```
┌──────────────────────────────────────────────────────────────┐
│ FIRST TIME (per Mac)                                         │
│   claude plugin marketplace add <plugin-repo-url>            │
│   claude plugin install rl-foundation@rl-toolkit             │
│   ... (other plugins per role)                               │
│   pip3 install atomacos pytesseract pyautogui ...            │
│   Grant Accessibility permission                             │
│   unset ANTHROPIC_API_KEY  (do NOT set it)                   │
│                                                              │
│ EACH NEW RL PROJECT                                          │
│   /rl-foundation:rl-init                                     │
│                                                              │
│ EACH NEW PLUGIN VERSION                                      │
│   claude plugin update <name>@rl-toolkit                     │
│   Quit Claude Code, reopen                                   │
│                                                              │
│ DAILY                                                        │
│   Edit code → hooks fire → auto-fix runs                     │
│   /scout before building any component                       │
│   /new-resource per entity                                   │
│   /new-screen per screen                                     │
│   /diff-ref to verify pixel match                            │
│   /preflight + /quality-gate before ship                     │
│   YOU git commit + push (Claude can't)                       │
└──────────────────────────────────────────────────────────────┘
```

---

## Need help?

- **Plugin bugs:** open an issue at `https://github.com/scaler-labs/rl-plugins/issues`
- **Conventions/methodology questions:** read `docs/RL_MASTER_PLAN.md`
- **How to capture a reference:** read `docs/RL_CAPTURE_GUIDE.md`
- **Slack:** #rl-tooling

---

*End of doc. When new plugins or new versions ship, this doc gets updated with the changelog.*

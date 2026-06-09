# RL Toolkit — Usage Guide

> **What this doc is:** the single how-to-use reference. Every plugin we've built, every command, with concrete step-by-step usage.
>
> **For:** any RL engineer using the toolkit. Read sections in order, or jump to the command you need.
>
> **Companion docs:**
> - `docs/RL_MASTER_PLAN.md` — the strategy and current status
> - `docs/RL_POC_EXPLAINED.md` — the methodology in plain English
> - `docs/RL_PLUGINS.md` — plugin anatomy & contribution guide
> - `docs/RL_BUILD_WALKTHROUGH.md` — narrative with every plugin call shown

---

## What's installed right now

| Plugin | Version | Status |
|---|---|---|
| `rl-foundation` | 0.3.1 | ✅ Live — quality hooks + LLD enforcement + auto-fix |
| `rl-discovery` | 0.1.0 | ✅ Live — exhaustive reference capture |

Still to build: `rl-visual-verify`, `rl-components`, `rl-builder`, `rl-quality-gate`.

---

# Part 1 — One-time setup (per developer machine)

You do this **once per Mac**. Skip if already done.

## 1A. Install Claude Code plugins

In a terminal:
```bash
# Add the rl-toolkit marketplace (local development path)
claude plugin marketplace add /Users/mayankvashisht/Desktop/Scaler_Labs/rl-plugins

# Install both plugins
claude plugin install rl-foundation@rl-toolkit
claude plugin install rl-discovery@rl-toolkit

# Verify
claude plugin list
```

Expected output:
```
Installed plugins:
  ❯ rl-foundation@rl-toolkit   v0.3.1   ✔ enabled
  ❯ rl-discovery@rl-toolkit    v0.1.0   ✔ enabled
```

## 1B. Install Python dependencies (for desktop capture)

```bash
pip3 install atomacos pytesseract pyautogui mss Pillow imagehash
```

## 1C. Install CLI tools

```bash
brew install tesseract ffmpeg
```

## 1D. Grant macOS Accessibility permission

- **System Settings** → **Privacy & Security** → **Accessibility**
- Add and enable the app you launch Claude Code from (Terminal / iTerm / VS Code)
- Without this, `atomacos` can't read WPS's UI tree

## 1E. No API key needed (v0.2.0+)

⚠️ **Do NOT set `ANTHROPIC_API_KEY`.** The desktop crawler (rl-discovery v0.2.0+) uses Claude Code's own subscription via the `discovery` sub-agent as the brain. Setting `ANTHROPIC_API_KEY` will cause Claude Code itself to fail with "Invalid API key" because it overrides the subscription auth.

If you previously set it, remove it:
```bash
unset ANTHROPIC_API_KEY
# Also remove from ~/.zshrc if you added it there
```

---

# Part 2 — Setup per RL project (run once per project)

You do this **once per RL project**, when you start it.

## 2A. Restart Claude Code fully

```bash
pkill -9 -f Claude
ps aux | grep -i claude | grep -v grep   # verify nothing's running
```

Reopen Claude Code, open the project directory.

## 2B. Run the scaffolder

```
/rl-foundation:rl-init
```

It will:
1. Ask 3 questions (project name, web/desktop ref, CLAUDE.md merge strategy)
2. Copy hook scripts to `<project>/.claude/hooks/`
3. Write hook config to `<project>/.claude/settings.json`
4. Drop `docs/spec.yaml` skeleton + `docs/spec.schema.json`
5. Append Scaler conventions to `CLAUDE.md`

After this, every Edit/Write/Bash in the project triggers the relevant hooks automatically.

---

# Part 3 — `rl-foundation` — what it does, how to use it

## 3A. What it enforces (automatically, on every edit)

| Rule | Trigger | What auto-fix does |
|---|---|---|
| File >800 lines | Any code file | Proposes split into sibling files; asks before applying |
| TypeScript type errors | Any `.ts` / `.tsx` save | Adds missing annotations, fixes type misuse |
| Python `mypy` errors | Any `.py` save | Same, for Python |
| Direct `fetch()` in `frontend/` | Any frontend save | Converts to SWR + `lib/fetcher` |
| Hardcoded hex colors | Any code save | Swaps to Tailwind token (looks up nearest match) |
| Router with `db.add` / `db.query` / etc. | Any `backend/app/{api,routers,router}/*.py` save | Extracts to a service file |
| Router imports `app.models` | Same | Switches to using schemas + services |
| Service imports FastAPI types | Any `backend/app/services/*.py` save | Replaces `HTTPException` with domain exceptions |
| Custom hook defined in component | Any frontend file outside `lib/hooks/` | Moves the hook to `lib/hooks/` |
| `useSWR()` called in component | Same | Wraps in a typed hook in `lib/hooks/` |
| `rm -rf` / `git push --force` / `--no-verify` | Any Bash | **Blocked** — no auto-fix; you decide |
| `git commit` / `git push` by Claude | Any Bash | **Blocked** — user does commits |

## 3B. Slash commands

| Command | What it does |
|---|---|
| `/rl-foundation:rl-init` | Scaffold a new RL project (run once per project) |
| `/rl-foundation:auto-fix file=<path> issue_type=<X> details=<Y>` | Manually invoke the auto-fixer for a specific issue (usually called automatically by hooks) |

## 3C. The self-healing loop in action

You write code → hook detects an issue → hook tells Claude to `/auto-fix` → fixer agent patches it minimally → re-verify → green or escalate. You barely notice unless it can't auto-fix.

Example output you'll see:
```
❌ rl-foundation: TYPE_ERROR in backend/app/services/folder_service.py

Details:
folder_service.py:23: error: Argument 1 to "create" has incompatible type "str"

🔧 To auto-repair, invoke:
    /auto-fix file=backend/app/services/folder_service.py issue_type=TYPE_ERROR ...

[Claude reads this, calls /auto-fix automatically]
[auto-fixer agent patches the file]
✅ Fixed
```

---

# Part 4 — `rl-discovery` — what it does, how to use it

## 4A. What it does

Captures the reference app **exhaustively** — every screen, every state, every nesting level. Outputs to `docs/reference/`.

## 4B. Slash commands

| Command | What it does |
|---|---|
| `/capture-desktop "<app name>"` | Recursive macOS desktop crawler (atomacos + Computer Use) |
| `/capture-web <url>` | Recursive web crawler (Playwright) |
| `/audit-capture` | Reports gaps — missing states, unexplored clickables, dangling edges |
| `/extract-tokens` | Samples colors/spacing/fonts from screenshots → `docs/tokens.yaml` |

## 4C. Sub-agents (invoked automatically by the commands above)

| Agent | Job |
|---|---|
| `discovery` | Coordinator — enforces no-state-missed contract |
| `capture-auditor` | Reports every gap |
| `chart-auditor` | For every chart, generates 25-state matrix (data variants, hover, log scale, breakpoints, animation) |
| `flow-narrator` | Writes `docs/flows.md` from the state graph |

## 4D. The exhaustive-capture contract

For ANY reference, `rl-discovery` guarantees:
1. Every clickable element is explored
2. Every nesting depth is traversed — Layer 1 to Layer N, no cap
3. Every state per screen is captured (idle/hover/active/loading/empty/error/populated/disabled)
4. Charts get a 25-state matrix
5. Every transition is recorded in the state graph

The auditor blocks "done" until every clickable has an outgoing edge AND every required state is captured.

## 4E. Capture flow (step-by-step for WPS)

### Step 1 — Open the reference app
Launch WPS Office on your Mac, sign in, navigate to the surface you want to capture.

### Step 2 — Start the capture
```
/capture-desktop "WPS Office"
```

The crawler begins. Walk away. Comes back when frontier empty + auditor green.

### Step 3 — Check coverage
```
/audit-capture
```

Output: ✅ complete, or ❌ a structured gap list with the next command to address each.

### Step 4 — Address gaps
For each gap:
```
/capture-desktop "WPS Office" --target=<state-hash-from-audit>
```

Or navigate manually in WPS to the missing state, then re-run capture from there.

### Step 5 — Extract design tokens
```
/extract-tokens
```

Produces `docs/tokens.yaml` with a candidate palette + spacing scale + typography sampled from screenshots.

## 4F. Output structure

```
docs/reference/
├── <state-hash-1>/
│   ├── screenshot.png
│   ├── ax-tree.json     (desktop) OR dom.html + network.har (web)
│   ├── ocr-text.txt
│   └── meta.json        # name, parent_state, depth, last_seen
├── <state-hash-2>/
├── state-graph.json     # nodes + edges = the state machine
├── flows.md             # human-readable user journeys
├── tokens.yaml          # extracted design tokens
└── capture-checklist.yaml
```

After `rl-discovery` completes, the `screens:` section of `docs/spec.yaml` gets populated automatically from the state graph.

---

# Part 5 — Cheat sheet: every command you have right now

## Built-in Claude commands (always available)
| Command | When to use |
|---|---|
| `/init` | Generate CLAUDE.md (one-time) |
| `/run` | Boot dev servers |
| `/verify` | Drive the live app, confirm a change works |
| `/code-review` | Diff review for correctness |
| `/security-review` | Pre-ship security pass |
| `/loop` | Repeat a command until done (e.g., `/loop ./grade.sh`) |
| `update-config` | Edit settings.json |
| `fewer-permission-prompts` | Allowlist common safe commands |

## Plugin commands (rl-foundation + rl-discovery)
| Command | When to use |
|---|---|
| `/rl-foundation:rl-init` | Scaffold an RL project (one-time per project) |
| `/rl-foundation:auto-fix` | Manually trigger a fixer agent (usually auto) |
| `/capture-desktop "<app>"` | Crawl a macOS desktop reference |
| `/capture-web <url>` | Crawl a web reference |
| `/audit-capture` | Check capture coverage |
| `/extract-tokens` | Sample design tokens from screenshots |

## Built-in sub-agents (always available)
| Agent | When |
|---|---|
| `Explore` | Fast read-only repo search ("where is X used") |
| `Plan` | Generate an implementation plan before coding |
| `general-purpose` | Open-ended research / cross-cutting audits |

## Plugin sub-agents (rl-foundation + rl-discovery)
| Agent | Invoked by |
|---|---|
| `auto-fixer` | `/auto-fix` command (usually called by hooks) |
| `lld-fixer` | `/auto-fix issue_type=LLD_VIOLATION` |
| `review-fixer` | Stop hook automatically |
| `discovery` | `/capture-*` commands |
| `capture-auditor` | `/audit-capture` |
| `chart-auditor` | Automatically when a chart-region is detected |
| `flow-narrator` | After capture; produces flows.md |

---

# Part 6 — Troubleshooting

## "Hooks don't fire when I edit a file"

| Cause | Fix |
|---|---|
| Session started before plugin was installed | Force-quit Claude Code (`pkill -9 -f Claude`), reopen |
| Plugin not enabled | `claude plugin list` → should show `✔ enabled`; if not: `claude plugin enable rl-foundation@rl-toolkit` |
| Hook script not executable | `chmod +x .claude/hooks/*.sh` |
| Wrong path in `.claude/settings.json` | Re-run `/rl-foundation:rl-init` |

## "Auto-fix doesn't run after a hook block"

| Cause | Fix |
|---|---|
| Hook fired in current session — Claude needs to see the failure | This works automatically — Claude reads the hook's stderr and invokes `/auto-fix`. If it doesn't, manually run `/rl-foundation:auto-fix` with the issue details. |
| Auto-fixer can't resolve the issue | It will escalate to you with a clear diagnosis — manually fix or update the spec. |

## "`/capture-desktop` doesn't see WPS"

| Cause | Fix |
|---|---|
| Accessibility permission not granted | System Settings → Privacy & Security → Accessibility → enable for terminal/Claude Code |
| WPS not launched | Launch it first |
| App name mismatch | Use exact localized name; check via `osascript -e 'tell application "System Events" to get name of every process'` |

## "Computer Use API errors"

| Cause | Fix |
|---|---|
| `ANTHROPIC_API_KEY` not set | `export ANTHROPIC_API_KEY="sk-ant-..."` then re-source ~/.zshrc |
| Rate-limited | Wait and re-run `/capture-desktop --resume=<last-state>` |
| Out of credits | Add credits at console.anthropic.com |

## "I want to test a hook manually"

```bash
# Test post-edit-check on a file
echo '{"tool_input":{"file_path":"/abs/path/to/file.py"}}' | bash .claude/hooks/post-edit-check.sh
echo "exit: $?"

# Test lld-check
echo '{"tool_input":{"file_path":"/abs/path/to/file.py"}}' | bash .claude/hooks/lld-check.sh
echo "exit: $?"
```

---

# Part 7 — Coming soon (plugins not built yet)

| Plugin | Will provide |
|---|---|
| `rl-visual-verify` | `/diff-ref <screen>` → pixel-diff your build vs reference golden; `visual-diff-fixer` auto-patches when >2% off |
| `rl-components` | `/scout "<description>"` → 3-bucket match against `rl_components` repo (exact / foundation / no-match) |
| `rl-builder` | `/new-resource <name>` and `/new-screen <name>` → fan-out 4 parallel sub-agents per entity/screen |
| `rl-quality-gate` | `/preflight` and `/quality-gate` → full QA + grader chase |

Each will be added to the marketplace and installable via `claude plugin install <name>@rl-toolkit`.

---

# Part 8 — The current WPS POC scope

To keep the proving ground tight: **home screen + Excel surface only.** Not Writer, Slides, or other suite parts.

## What that means concretely

| Target | Capture |
|---|---|
| WPS Office **launch / home screen** | Sign-in state, recents, templates, all menus visible from here |
| **Excel-equivalent (Spreadsheets)** | Workbook creation, cell editing, formula bar, tabs, ribbon, charts within sheets |
| Writer (text doc) | ❌ skip for v1 |
| Slides (presentation) | ❌ skip for v1 |
| PDF tools / others | ❌ skip for v1 |

## How to scope the capture

When running `/capture-desktop`, you can explicitly tell the discovery agent to only explore certain entry points:

```
/capture-desktop "WPS Office"
> When prompted, instruct: "scope = home screen + Excel only;
  do not enter Writer / Slides / PDF flows."
```

The `discovery` agent will skip clicks into out-of-scope surfaces.

---

# Part 9 — Quick start (TL;DR)

If you've done Part 1 setup already and just want to run the WPS capture today:

```bash
# Terminal:
pkill -9 -f Claude
```

Reopen Claude Code → open `rl_wps` project.

```
# In Claude Code:
/capture-desktop "WPS Office"
# (when prompted, say: "scope = home screen + Excel only")
```

Walk away. Come back.

```
/audit-capture
/extract-tokens
```

Done with Phase 1.

---

*End of doc. Update via PR. Refresh this when new plugins ship.*

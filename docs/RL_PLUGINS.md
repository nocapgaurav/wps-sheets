# RL Plugins — How We Build, Distribute, and Use Them

> **What this doc is:** the plugin strategy for the RL toolkit. Which plugins exist, what's inside each, how to build one, how teammates install them, how versions work.
>
> **Who it's for:** anyone who'll author or consume an RL plugin.
>
> **Companion docs:**
> - `docs/RL_POC.md` — the methodology plan
> - `docs/RL_POC_EXPLAINED.md` — the methodology explained in plain English

---

## TL;DR

| Question | Answer |
|---|---|
| How many plugins? | **6 focused plugins**, not one mega-plugin |
| Why split? | Independent versioning, install only what you need, team owns each plugin |
| Where do they live? | One internal git repo per plugin (e.g., `org/rl-foundation`) |
| How does a teammate install? | One command per plugin: `claude plugin install <name>` |
| What's inside a plugin? | Sub-agents, slash commands, hooks, MCP configs, CLAUDE.md snippet, scripts |
| How long to build all 6? | ~5 focused days for v1.0 across all six |
| Who maintains? | One owner per plugin; PRs welcome |

---

# Part 1 — What a Claude Code plugin actually is

## In one sentence
A **plugin** is a folder that bundles together: sub-agents, slash commands, hooks, MCP server configs, and a CLAUDE.md snippet — so a teammate can install all of them with one command instead of copying files by hand.

## Why this exists
Before plugins, sharing Claude workflows across a team meant:
- "Copy this prompt"
- "Add this script to your .claude/"
- "Update your settings.json with these hooks"
- "Install this MCP server"

Five steps, five places, everyone diverges. Plugins package all five into one installable unit.

## What a plugin contains

```
rl-visual-verify/
├── plugin.json              # manifest: name, version, deps
├── agents/                  # sub-agent definitions
│   └── visual-diff-fixer.md
├── commands/                # slash commands
│   ├── diff-ref.md
│   └── showcase-compare.md
├── hooks/                   # shell scripts
│   └── stop-visual-diff.sh
├── mcp/                     # MCP server configs (if any)
│   └── pixeldiff.json
├── claude-snippets/         # CLAUDE.md fragment to append
│   └── visual-rules.md
├── scripts/                 # supporting code (runners, generators)
│   └── visual_diff.py
└── README.md                # what this plugin does, how to use
```

When you install a plugin, Claude Code reads this folder and registers everything in it.

---

# Part 2 — Why six plugins instead of one mega-plugin

## The case for splitting
| Reason | Plain English |
|---|---|
| **Independent versioning** | If we improve the visual-diff harness, we don't have to ship a whole new toolkit version |
| **Install only what you need** | A team doing only web RLs doesn't need the desktop capture stuff |
| **Single owner per plugin** | Each plugin has one person responsible for quality — no shared blame |
| **Smaller surface area to break** | Bug in one plugin doesn't take down the others |
| **Easier to test** | Each plugin tested independently in CI |
| **Composable** | Other teams (not just RL) might want only `rl-visual-verify` for their work |

## The case against (and why we still split)
Critics will say: "more plugins = more install steps." True, but:
- Plugins can declare dependencies, so installing one auto-pulls its deps
- A meta-plugin `rl-toolkit-all` can install all six at once for the lazy path
- The cost of one extra install command is far less than the cost of a 4000-line monolith

## How they compose

```
                    rl-foundation
                    (spec.yaml DSL, scaffolder, base hooks)
                          ↓
        ┌────────────┬────────────┬────────────┐
        ↓            ↓            ↓            ↓
  rl-discovery   rl-builder   rl-components  rl-visual-verify
  (capture)      (build agents)  (reuse)     (pixel diff)
                                                    ↓
                                              rl-quality-gate
                                              (final QA)
```

Every plugin depends on `rl-foundation`. The rest is roughly linear: discovery → build → components → verify → quality.

---

# Part 3 — The six plugins (full inventory)

## Plugin 1: `rl-foundation` — the self-healing base layer

**What it does:** sets up the spec.yaml format, the quality hooks, the CLAUDE.md template, the scaffolder, and a **self-healing auto-fixer**. Every RL repo installs this first. Hooks detect issues and tell Claude to auto-fix them — you stop seeing routine errors entirely.

**What's inside (v0.2.0):**

| Component | Name | Purpose |
|---|---|---|
| Slash command | `/rl-init` | Scaffolds a new RL project: spec.yaml skeleton, CLAUDE.md, hooks, settings.json |
| Slash command | `/auto-fix` | Dispatches to fixer agents based on issue type — auto-invoked by hooks |
| Sub-agent | `auto-fixer` | Patches TYPE_ERROR / LINE_CAP / FETCH_USAGE / HEX_COLOR minimally + verifies |
| Sub-agent | `review-fixer` | Patches clear bugs from `/code-review` findings; escalates subjective ones |
| Hook | `post-edit-check.sh` | Type-check + 800-line + no-fetch + hex; **auto-invokes `/auto-fix` on failure** |
| Hook | `pre-bash-guard.sh` | Block destructive ops + git commit/push (no auto-fix — human decides) |
| Hook | `stop-review.sh` | At every turn end: runs `/code-review` on diff, **auto-invokes `/auto-fix REVIEW`** on findings |
| Schema | `spec.schema.json` | The spec.yaml format definition |
| Template | `spec.yaml.skeleton` | Starter spec.yaml structure |
| Template | `CLAUDE.md.template` | Project CLAUDE.md with Scaler conventions baked in |
| Snippet | `conventions.md` | Scaler rules appended to CLAUDE.md by `/rl-init` |

**Planned for v0.3:**
- `spec-changed.sh` hook — validate spec.yaml on save, regen OpenAPI + TS types
- Escalation log file for tracking what auto-fixer couldn't handle

**Who installs:** every RL repo, day zero.

---

## Plugin 2: `rl-discovery` — reference capture

**What it does:** captures the reference, whether it's a web app or desktop app, and outputs `docs/reference/` + initial `spec.yaml`.

**What's inside:**

| Component | Name | Purpose |
|---|---|---|
| Sub-agent | `rl-discovery` | Vision-based screen/entity/interaction inventory from screenshots |
| Sub-agent | `chart-auditor` | Generates chart-specific state matrices |
| Sub-agent | `capture-auditor` | Compares captured assets vs checklist, reports gaps |
| Slash command | `/capture-ref` | Triggers the desktop capture engine |
| Slash command | `/capture-web` | Triggers the Playwright web crawler |
| Slash command | `/audit-capture` | Runs the auditor against capture-checklist.yaml |
| MCP server | `rl-capture` | Wraps atomacos + Computer Use + OCR as Claude tools |
| Script | `web_crawler.py` | Playwright recursive crawler |
| Script | `desktop_crawler.py` | atomacos + Computer Use loop |
| Schema | `capture-checklist.schema.json` | Format for capture checklists |

**Who installs:** every RL repo before Phase 1.

---

## Plugin 3: `rl-builder` — build phase agents

**What it does:** reads the locked spec.yaml and generates code: schemas, migrations, routers, FE hooks, screens.

**What's inside:**

| Component | Name | Purpose |
|---|---|---|
| Sub-agent | `rl-schema-designer` | spec.yaml entities → Pydantic + SQLAlchemy + Alembic |
| Sub-agent | `rl-resource-builder` | Entity → BE model+schema+router + FE hook+types |
| Sub-agent | `rl-screen-builder` | Screen → Next.js folder + state components |
| Sub-agent | `seed-author` | Generates seed.py rows from spec |
| Sub-agent | `fixture-author` | Component fixtures for showcase |
| Slash command | `/new-resource <name>` | Fan-out 4 parallel sub-agents for a new entity |
| Slash command | `/new-screen <name>` | Scaffold screen folder from spec.yaml |
| Script | `parallel_resource.sh` | Coordinates the fan-out |

**Who installs:** every RL repo before Phase 5.

---

## Plugin 4: `rl-components` — reuse and adaptation

**What it does:** enforces the rl_components library rule. Finds matches and foundations, generates adaptation plans.

**What's inside:**

| Component | Name | Purpose |
|---|---|---|
| Sub-agent | `rl-component-foundation` | Three-bucket scout: exact / foundation / no match |
| Sub-agent | `rl-token-auditor` | Find hardcoded colors/spacing, propose token swaps |
| Slash command | `/scout <description>` | Search rl_components for a component matching X |
| Slash command | `/adapt <foundation>` | Generate adaptation plan from a foundation match |
| Slash command | `/audit-tokens` | Run the token auditor |
| Script | `rl_components_search.py` | Searches the rl_components repo (GitHub or local) |

**Who installs:** every RL repo before Phase 4.

---

## Plugin 5: `rl-visual-verify` — pixel-perfect verification

**What it does:** side-by-side reference vs built comparison, automated pixel diff, blocking on regression.

**What's inside:**

| Component | Name | Purpose |
|---|---|---|
| Sub-agent | `visual-diff-fixer` | Reads pixel-diff output, patches FE to match reference |
| Slash command | `/diff-ref <screen>` | Render screen, diff vs golden, return % off |
| Slash command | `/showcase-compare <screen>` | Open side-by-side route with overlay slider |
| Hook | `stop-visual-diff.sh` | Auto-diff any touched screens on Stop |
| MCP server | `rl-pixeldiff` | `diff(ref_path, built_path) → {pct, diff_image}` |
| Script | `visual_diff.py` | Headless Playwright + pixelmatch runner |
| Route | `app/showcase/compare/[screen]/page.tsx` | Side-by-side viewer with wipe slider |

**Who installs:** every RL repo before Phase 6.

---

## Plugin 6: `rl-quality-gate` — final QA suite

**What it does:** the full pre-ship check. Single command, single report.

**What's inside:**

| Component | Name | Purpose |
|---|---|---|
| Sub-agent | `rl-grader-fixer` | Reads grader output, patches, loops until green |
| Sub-agent | `qa-reporter` | Aggregates all quality signals into QA_REPORT.md |
| Slash command | `/preflight` | Type-check + mypy + lint + 800-line + no-fetch + visual-diff + grader |
| Slash command | `/quality-gate` | Full QA suite + produces QA_REPORT.md |
| Slash command | `/fix-grader` | Invokes rl-grader-fixer in loop |
| Hook | `stop-quality-check.sh` | Light quality check on every Stop (full suite is manual) |
| Script | `qa_aggregate.py` | Combines outputs into QA_REPORT.md |
| Template | `QA_REPORT.md` | The report format |

**Who installs:** every RL repo before delivery.

---

# Part 4 — Anatomy of a plugin (file by file)

Take `rl-visual-verify` as the example. Here's what each file in the plugin folder contains.

## `plugin.json` — the manifest

```json
{
  "name": "rl-visual-verify",
  "version": "1.0.0",
  "description": "Pixel-perfect visual verification for RL clones",
  "author": "Scaler Labs",
  "depends_on": ["rl-foundation>=1.0.0"],
  "claude_code_version": ">=2.0.0",
  "agents": ["agents/visual-diff-fixer.md"],
  "commands": ["commands/diff-ref.md", "commands/showcase-compare.md"],
  "hooks": {
    "Stop": [{"script": "hooks/stop-visual-diff.sh"}]
  },
  "mcp_servers": ["mcp/pixeldiff.json"],
  "claude_md_snippet": "claude-snippets/visual-rules.md",
  "scripts": ["scripts/visual_diff.py"]
}
```

## `agents/visual-diff-fixer.md` — sub-agent definition

```markdown
---
name: visual-diff-fixer
description: Reads pixel-diff output and patches frontend to match reference golden
tools: Read, Edit, Bash, Grep
model: sonnet
---

You are a visual-diff fixer. Given a screen name and a pixel-diff report
showing X% off, your job is:

1. Read the diff image at scripts/diffs/<screen>.png — red pixels show divergence
2. Read the reference golden at docs/reference/<screen>/idle.png
3. Read the current screen at frontend/app/<screen>/page.tsx (and components)
4. Identify the cause: wrong color, wrong spacing, wrong size, missing element
5. Patch the source. Use design tokens from tailwind.config.ts, never hardcoded values.
6. Re-run /diff-ref <screen>. If still off, iterate. If <2%, exit.

Constraints:
- Never edit the reference golden
- Never disable pixel diff
- If unable to reach <2% after 5 iterations, ask user with specific diagnosis
```

## `commands/diff-ref.md` — slash command

```markdown
---
name: diff-ref
description: Render a screen and diff it against its reference golden
args:
  - name: screen
    required: true
    description: Screen name (e.g., DocumentList)
---

Run the visual diff harness for screen "$1":

1. Start the dev server if not running
2. Use Playwright to navigate to the screen's route (looked up from spec.yaml)
3. Take screenshot at viewport 1280x800
4. Diff against docs/reference/$1/idle.png using rl-pixeldiff MCP
5. Report % off + path to diff image
6. If >2%, suggest invoking visual-diff-fixer agent
```

## `hooks/stop-visual-diff.sh` — auto-diff on turn end

```bash
#!/usr/bin/env bash
# Runs on Stop. Diffs any screens touched this turn.

CHANGED=$(git diff --name-only HEAD | grep "frontend/app/.*/page.tsx" || true)

for f in $CHANGED; do
  screen=$(basename "$(dirname "$f")")
  if [ -f "docs/reference/$screen/idle.png" ]; then
    result=$(python scripts/visual_diff.py "$screen")
    pct=$(echo "$result" | grep -oE '[0-9.]+%' | head -1)
    if [ -n "$pct" ]; then
      echo "📐 $screen: $pct off"
    fi
  fi
done
```

## `mcp/pixeldiff.json` — MCP server config

```json
{
  "name": "rl-pixeldiff",
  "command": "node",
  "args": ["scripts/pixeldiff_server.js"],
  "tools": [
    {
      "name": "diff",
      "description": "Pixel-diff two images, return % off and diff image path",
      "schema": {
        "ref_path": "string",
        "built_path": "string"
      }
    }
  ]
}
```

## `claude-snippets/visual-rules.md` — gets appended to CLAUDE.md

```markdown
## Visual fidelity (enforced by rl-visual-verify)

- Every screen must be <2% pixel diff vs its reference golden
- Stop hook auto-runs /diff-ref on touched screens
- Use /showcase-compare <screen> for side-by-side review
- Never disable or skip pixel diff
```

## `scripts/visual_diff.py` — supporting runner

The actual Playwright + pixelmatch implementation (skipped here for brevity — ~50 lines).

## `README.md` — for humans

```markdown
# rl-visual-verify

Pixel-perfect visual verification for RL clones.

## Install

claude plugin install rl-visual-verify

## Use

/diff-ref DocumentList         # one-shot diff
/showcase-compare DocumentList # side-by-side viewer

The Stop hook will auto-diff any screens you touched.

## Requires

- rl-foundation >= 1.0.0
- Playwright installed in the host project
```

---

# Part 5 — How to MAKE a plugin (step by step)

## Phase A: design (½ day)

1. **Name it.** Single purpose, kebab-case. `rl-visual-verify`, not `rl-stuff`.
2. **List what's inside.** Sub-agents, commands, hooks, MCPs, scripts. Write the table from Part 3 for your plugin.
3. **Identify dependencies.** Almost always `rl-foundation`.
4. **Sketch the manifest.** What's the version, what does it depend on.

## Phase B: build (1–2 days)

1. **Create the folder structure** matching Part 4.
2. **Write `plugin.json`** with all metadata.
3. **Write each agent's `.md`** file with frontmatter + system prompt.
4. **Write each command's `.md`** file with frontmatter + instructions.
5. **Write each hook script.** Make them small, focused, exit 1 on failure.
6. **Write each MCP server config** (if needed).
7. **Write the CLAUDE.md snippet** that documents the rules this plugin enforces.
8. **Write the README** for humans.

## Phase C: test (½ day)

1. **Install locally** in a test repo: `claude plugin install /path/to/your/plugin`.
2. **Run each command** manually, verify output.
3. **Trigger each hook** (e.g., edit a file to trigger PostToolUse), verify it fires.
4. **Test agent invocations** with realistic inputs.
5. **Edge cases**: empty inputs, missing files, dependency not installed.

## Phase D: distribute (½ day)

1. **Push to git repo** (one repo per plugin).
2. **Tag a release** (`v1.0.0`).
3. **Publish to the team's plugin registry** (internal git or proper Claude Code marketplace).
4. **Announce** in Slack with a one-line install command + link to README.

---

# Part 6 — How to USE/install a plugin (for teammates)

## One-time setup (per developer)

```bash
# Optionally configure the team's plugin registry once
claude plugin add-source https://git.internal/scaler/plugins
```

## Per project

```bash
cd my-rl-project

# Install the foundation first
claude plugin install rl-foundation

# Then any others you need
claude plugin install rl-discovery
claude plugin install rl-builder
claude plugin install rl-components
claude plugin install rl-visual-verify
claude plugin install rl-quality-gate

# OR install everything at once
claude plugin install rl-toolkit-all
```

After install, the plugin's contents live in `.claude/plugins/<name>/` and are auto-registered. The agents/commands/hooks become available as if you'd written them in the repo.

## Verify install

```bash
claude plugin list           # show installed plugins
claude plugin info rl-visual-verify  # show what it contains
```

## Disable a plugin temporarily

```bash
claude plugin disable rl-visual-verify
claude plugin enable rl-visual-verify
```

> **Note on install commands:** the exact CLI syntax depends on the Claude Code version. Treat the above as conceptual; check `claude plugin --help` in your installed version for the canonical form.

---

# Part 7 — Versioning and updates

## Semver
Plugins follow semantic versioning:
- **Major (`2.0.0`)** — breaking change (renamed command, changed hook contract)
- **Minor (`1.1.0`)** — new feature, backwards-compatible
- **Patch (`1.0.1`)** — bug fix only

## Updating
```bash
claude plugin update rl-visual-verify          # latest matching deps
claude plugin update rl-visual-verify@1.2.0    # specific version
claude plugin update --all                     # update everything
```

## Changelog
Every plugin maintains a `CHANGELOG.md` in its repo:

```markdown
## [1.2.0] - 2026-06-15
### Added
- /diff-ref now supports --threshold flag

## [1.1.0] - 2026-06-01
### Added
- visual-diff-fixer agent

## [1.0.0] - 2026-05-25
- Initial release
```

## Dependency pinning
A project's `.claude/plugins.lock` records the exact versions installed:

```json
{
  "rl-foundation": "1.3.2",
  "rl-visual-verify": "1.1.0",
  "rl-quality-gate": "1.0.4"
}
```

Like `package-lock.json` or `uv.lock` — reproducible across the team.

---

# Part 8 — Concrete walkthrough: building `rl-visual-verify` end-to-end

Let's actually build one, step by step, to make the process concrete.

## Step 1 — Create the repo

```bash
mkdir rl-visual-verify && cd rl-visual-verify
git init
```

## Step 2 — Folder structure

```bash
mkdir -p agents commands hooks mcp claude-snippets scripts
touch plugin.json README.md CHANGELOG.md
```

## Step 3 — Write the manifest

Paste the `plugin.json` from Part 4.

## Step 4 — Write the agent

`agents/visual-diff-fixer.md` — paste from Part 4.

## Step 5 — Write the commands

`commands/diff-ref.md` and `commands/showcase-compare.md` — paste from Part 4 + a sibling for showcase-compare.

## Step 6 — Write the hook

`hooks/stop-visual-diff.sh` — paste from Part 4, `chmod +x`.

## Step 7 — Write the script

`scripts/visual_diff.py`:

```python
import sys
import subprocess
from playwright.sync_api import sync_playwright
from PIL import Image, ImageChops
import yaml

screen = sys.argv[1]

# Look up route from spec.yaml
with open("docs/spec.yaml") as f:
    spec = yaml.safe_load(f)
route = spec["screens"][screen]["route"]

# Render
with sync_playwright() as p:
    browser = p.chromium.launch()
    page = browser.new_page(viewport={"width": 1280, "height": 800})
    page.goto(f"http://localhost:3000{route}")
    page.wait_for_load_state("networkidle")
    page.screenshot(path=f"scripts/diffs/{screen}-built.png")
    browser.close()

# Diff
ref = Image.open(f"docs/reference/{screen}/idle.png")
built = Image.open(f"scripts/diffs/{screen}-built.png")
diff = ImageChops.difference(ref, built)
diff.save(f"scripts/diffs/{screen}-diff.png")

# % off
bbox = diff.getbbox()
total = ref.size[0] * ref.size[1]
differing = sum(1 for p in diff.getdata() if any(p))
pct = (differing / total) * 100
print(f"{pct:.2f}% off — diff at scripts/diffs/{screen}-diff.png")
```

## Step 8 — Write the CLAUDE.md snippet

Paste from Part 4.

## Step 9 — Write the README

Paste from Part 4.

## Step 10 — Test locally

```bash
cd ~/my-rl-project
claude plugin install ~/code/rl-visual-verify
```

Edit a screen file → check that `stop-visual-diff.sh` fires.
Run `/diff-ref DocumentList` → should print a % off.

## Step 11 — Push and release

```bash
cd ~/code/rl-visual-verify
git add . && git commit -m "v1.0.0"
git tag v1.0.0
git push origin main --tags
```

## Step 12 — Announce

Slack: "📐 `rl-visual-verify` 1.0.0 is out. Install: `claude plugin install rl-visual-verify`. Side-by-side pixel diff + auto-verify on Stop. README: <link>."

Done. Other teammates pull it in one command and inherit your work.

---

# Part 9 — Distribution strategy

## Three distribution paths, in order of preference

### Option A: Internal git registry (recommended for v1)
- Each plugin lives in its own repo under `git.internal/scaler/rl-plugins/`
- Teammates configure their Claude Code with this source once
- `claude plugin install <name>` resolves from there
- Pro: full control, internal-only, easy to iterate
- Con: requires Claude Code to support custom plugin sources (verify with current version)

### Option B: Claude Code official marketplace
- If/when Anthropic ships a public registry
- Wider reach (community can use it too)
- Pro: discoverability, official distribution
- Con: review process, public exposure, less suitable for internal-only

### Option C: Direct git URL
- `claude plugin install https://github.com/scaler/rl-visual-verify`
- Works without any registry
- Pro: zero infrastructure
- Con: every teammate needs to remember URLs; no auto-update without registry

**Recommendation:** start with C for the POC, move to A once stable, evaluate B later.

---

# Part 10 — Testing plugins

Plugins are code. They need tests like any code.

## Smoke tests
Each plugin ships a `tests/` folder with:

```bash
tests/
  install.sh        # fresh install in a temp dir, verify all files present
  agents.sh         # invoke each agent with sample input, check output shape
  commands.sh       # invoke each command, check exit code + output
  hooks.sh          # trigger conditions, verify hook fires
```

## CI
GitHub Actions on every push:

```yaml
- name: Install plugin in fresh project
  run: ./tests/install.sh
- name: Test agents
  run: ./tests/agents.sh
- name: Test commands
  run: ./tests/commands.sh
- name: Test hooks
  run: ./tests/hooks.sh
```

## Integration test
A `rl-plugin-integration-test` repo that installs all 6 plugins, runs a tiny POC RL (a 3-screen toy app), verifies the whole pipeline produces green output.

This catches "they work alone but break together" bugs.

---

# Part 11 — Build order and ownership

## v1.0 build sequence (no timeline — order only)

Each plugin ships when WPS needs it. Move to the next when the current one's v0.1 is installed and proven in WPS.

| Order | Plugin | Output | WPS step unblocked |
|---|---|---|---|
| 1st ✅ DONE | `rl-foundation` v0.3.1 | Hooks (post-edit + lld-check + pre-bash + stop-review), scaffolder, spec.yaml DSL, LLD enforcement, self-healing auto-fixer | Auto-quality + LLD + spec discipline from day one |
| 2nd ✅ DONE | `rl-discovery` v0.1 | Recursive web + desktop crawler, capture-auditor, chart-auditor, flow-narrator | Exhaustive reference capture (Phase 1) |
| 3rd | `rl-visual-verify` | Pixel diff + side-by-side route | Visual fidelity check once we have refs + built screens |
| 4th | `rl-components` | Foundation scout + token auditor | Component reuse from `rl_components` |
| 5th | `rl-builder` | Schema/resource/screen sub-agents | Fast resource/screen scaffolding |
| 6th | `rl-quality-gate` | Final QA + report aggregator | Ship-readiness check |

`rl-foundation` first because everything depends on it and it delivers immediate value (auto-quality on every edit). `rl-discovery` next because Phase 1 of any RL is capture. `rl-visual-verify` only matters once we have both references AND built screens to compare.

## Ownership model

| Plugin | Suggested owner |
|---|---|
| `rl-foundation` | Tech lead (most critical, slowest-changing) |
| `rl-discovery` | Person who knows capture best |
| `rl-builder` | Backend lead (since most output is BE) |
| `rl-components` | Frontend lead |
| `rl-visual-verify` | Frontend lead or QA lead |
| `rl-quality-gate` | QA lead |

Single owner = clear accountability. Owner is the merge-gatekeeper for that plugin.

---

# Part 12 — How users will know what's available

## Discoverability
1. **`claude plugin search rl`** — lists plugins matching "rl"
2. **Internal docs page** — `docs.internal/rl-plugins/` with one row per plugin
3. **CLAUDE.md template** (shipped by `rl-foundation`) auto-mentions all 6 plugins
4. **Slack #rl-tooling channel** — release announcements

## Onboarding flow for a new RL engineer

```
Day 1:
  1. clone the rl repo template
  2. claude plugin install rl-toolkit-all      (installs all 6)
  3. rl-foundation runs `rl-init` automatically
  4. /capture-ref starts the discovery loop
  5. ...follow the docs.

Day 1 ends with: spec.yaml populated, layout shell rendering, hooks live.
```

Compare to the without-plugins onboarding: clone repo, read CLAUDE.md, manually copy hook scripts, manually install MCP servers, manually write sub-agent definitions. Hours vs minutes.

---

# Part 13 — Common pitfalls when building plugins

| Pitfall | What goes wrong | How to avoid |
|---|---|---|
| Putting too much in one plugin | Becomes a monolith no one wants to update | Split aggressively; aim for "one job per plugin" |
| Hardcoding paths to your laptop | Plugin breaks on teammate's machine | Use `$CLAUDE_PROJECT_ROOT` and relative paths |
| Skipping tests | "It worked on mine" → breaks for everyone | Smoke tests minimum, integration test ideally |
| Vague agent system prompts | Inconsistent output | Be ruthlessly specific; show output format inline |
| Ignoring dependency declarations | Plugin installs but errors at runtime | Declare every dep in `plugin.json` |
| No versioning discipline | Teammates pin to "latest", break on your changes | Semver strictly; document breaking changes |
| Forgetting the README | Nobody knows how to use it | README is the install command + 3 example uses, minimum |

---

# Part 14 — Roadmap beyond v1

## v1.1 — quality of life
- `claude plugin upgrade --all` polished
- Better error messages when a hook fails
- Per-plugin telemetry (opt-in) so we know what's used

## v1.2 — composition
- Plugin presets: `rl-toolkit-web`, `rl-toolkit-desktop` — install only what's relevant
- `rl-toolkit-all` meta-plugin

## v2.0 — community
- Open-source `rl-foundation` so others can build on top
- Public Claude Code marketplace listing (if applicable)
- Plugin contributor guide

---

# Part 15 — The single paragraph summary

**We're building six focused Claude Code plugins (`rl-foundation`, `rl-discovery`, `rl-visual-verify`, `rl-components`, `rl-builder`, `rl-quality-gate`) instead of one monolith. Each plugin is a folder with a manifest, sub-agents, slash commands, hooks, MCP configs, and scripts that together solve one phase of the RL pipeline. Teammates install with `claude plugin install <name>`, the plugin auto-registers everything, and quality is enforced from then on with zero manual setup. We use an internal git registry, semver, integration tests, and one owner per plugin so quality stays high as the toolkit grows. Build order is exit-criteria-driven, not calendar-driven: `rl-foundation` first (base layer), then the rest in the order WPS needs them. Onboarding a new RL engineer drops from hours to minutes once the plugins exist.**

---

# Part 16 — What to do next

| Option | What happens |
|---|---|
| **Build `rl-foundation` first** | Lays the base; auto-quality + spec.yaml + scaffolder live on day one; everything else depends on it |
| **Write the integration test harness first** | Makes every future plugin testable from day 1 |
| **Discuss ownership in the call** | Lock who owns what before building |

**Recommendation: `rl-foundation` first.** It's the base layer all other plugins depend on, and it delivers immediate value to WPS (auto-quality on every edit + spec.yaml DSL + project scaffolder). Plumbing-first arguments (e.g., "build the smallest plugin first to prove the pipeline") miss the bigger lever: WPS work itself benefits the moment `rl-foundation` lands. After that, `rl-discovery` (for capture), then `rl-visual-verify` (now that there's something to diff), then the rest.

---

*End of doc. Companion: `docs/RL_POC.md` (formal plan), `docs/RL_POC_EXPLAINED.md` (methodology in plain English). Update via PR.*

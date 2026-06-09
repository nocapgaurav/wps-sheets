# RL POC — Explained in Simple English

> **What this doc is:** the full SDLC-for-Claude playbook, written so anyone can read it. Every part has a plain-English explanation, what it really means, an example, and what to watch out for.
>
> **Who it's for:** any RL engineer or lead who wants to understand the methodology from scratch.
>
> **How to read:** top to bottom. Or jump to any section — each one stands alone.
>
> **Companion doc:** `docs/RL_POC.md` (the formal POC plan). This doc is the *explanation*; that one is the *plan*.

---

## TL;DR in five sentences

1. We're building RL clones using Claude, but with a real engineering process — not "open Claude and start typing."
2. The process: capture the reference → write a spec file → let specialist Claude agents build from the spec → auto-check every change.
3. The spec file (`spec.yaml`) is the **single source of truth** that every Claude session reads.
4. Quality is enforced by **hooks** — shell scripts that run automatically when Claude edits a file or finishes a turn. No remembering to check stuff.
5. We bundle the whole thing into a **plugin** so every future RL gets the same setup with one command.

---

# Part 1 — Why we need SDLC for Claude work

## The simple version
When humans build software, they often skip design and start coding. It mostly works because humans can hold the whole project in their head.

Claude can't do that. Every new Claude session starts fresh — it doesn't remember last week's decisions. So if you give it vague instructions, it makes up the missing details. Different sessions make up *different* details. You get inconsistent code.

The fix: write down all the decisions in a file Claude reads every session. That's what SDLC is — just decisions on paper, in order.

## What it really means
Old way:
```
You: "Build the documents list"
Claude: invents pagination shape, sort order, empty state, column widths
Next session, you: "Add comments to documents"
Claude: invents API shape that disagrees with the documents list
```

New way:
```
You: write spec.yaml once with all those decisions
Claude session 1: reads spec, builds documents list matching spec
Claude session 2: reads spec, builds comments matching spec
Both agree. No drift.
```

## Why this matters more for Claude than for humans
Three reasons:

1. **Claude needs structured input.** Vague prompts produce vague code. Structured specs produce consistent code.

2. **Parallel Claude agents can't talk to each other.** If you spawn 4 sub-agents at once, they all need to agree on the API shape. The only way they agree is by reading the same spec.

3. **Each Claude session is amnesiac.** A spec file in the repo *is* the memory. Without it, you re-explain everything every time.

## In one line
> **A design doc is for humans. A spec.yaml is for Claude. Both serve the same purpose: lock decisions early so building is mechanical.**

---

# Part 2 — The six phases (the heart of the method)

Think of it like a factory line. Raw reference goes in one end. Working code comes out the other. Each stage has one job.

```
1. CAPTURE      What does the reference look like and do?
2. API DESIGN   What endpoints will we have?
3. SCHEMA       What data will we store?
4. COMPONENTS   What UI pieces will we build?
5. BUILD        Now generate the code.
6. VERIFY       Did we actually match the reference?
```

The first four are **thinking**. The last two are **doing**. Most teams do all six at once and get tangled. We separate them.

---

## Phase 1 — Capture the reference

### Simple version
Take screenshots. Record videos. Write down every screen and every button click. Save it all in one folder.

### Why this matters
If you don't capture properly, you'll be opening the reference app 50 times during build. Each time costs focus. Capture once well, refer to your folder forever.

### What to capture, for every screen
1. **Idle** — the screen just sitting there
2. **Hover** — mouse over an interactive thing
3. **Active** — element being clicked
4. **Loading** — mid-fetch (slow your network down to catch it)
5. **Empty** — no data
6. **Error** — request failed (kill wifi briefly)

People forget 4, 5, 6. Those are exactly what graders check.

### How to capture flows (multi-step interactions)
For each user journey ("create a new document"), record a video. Then list the steps in `docs/flows.md`:

```
Flow: Create document
1. User on /folders/abc
2. Click "+ New" → menu appears with [Doc, Sheet, Slide]
3. Click "Doc" → modal "Name your document"
4. Type name, press Enter → POST /documents → redirected to /documents/xyz
```

Each step becomes a verification target later.

### Watch out for
- **Only capturing happy path.** Empty/error states get you docked points.
- **Static screenshots, no videos.** You miss animations and transitions.
- **Forgetting to extract design tokens.** Colors and spacing need to be measured and saved, not eyeballed later.

---

## Phase 2 — API design

### Simple version
Write down every API endpoint before you write any code. Method, path, request shape, response shape.

### Why upfront
If you make up endpoints one by one as you build, they end up inconsistent. One returns a list, another returns `{items, total}`. Frontend has to handle both. Mess.

### What to write
For each endpoint, six fields in `spec.yaml`:

```yaml
endpoints:
  - method: POST
    path: /api/v1/documents
    request:
      folder_id: uuid
      title: str
      type: { enum: [doc, sheet, slide] }
    response: Document
    auth: required
```

### Rules you lock once and follow always
- All list endpoints return `{items, total, page}` — even if pagination isn't visible yet
- All write endpoints return the full resource — not just `{id}`
- All URLs start with `/api` (Scaler convention)
- "Me" semantics use `current_user_id` from config.py

### Web vs desktop reference
- **Web reference:** capture the network calls (HAR file), copy them 1:1. The reference *is* the API spec.
- **Desktop reference (like WPS):** there is no API to copy. You invent one. Follow REST conventions and the rules above.

### Watch out for
- **Inventing endpoints lazily as FE needs them.** You'll get inconsistent shapes. Decide them all in Phase 2, even ones you won't use for weeks.

---

## Phase 3 — Schema design

### Simple version
Decide all the database tables and their columns before you write any code.

### Why this is the most important phase
Changing a schema late is the most expensive bug. If you discover a missing foreign key in week 3, you have to:
- Rewrite the migration
- Rewrite the model
- Rewrite every endpoint that touches it
- Rewrite every FE hook
- Rewrite every type
- Rewrite every fixture
- Re-seed the database

Doing it right in Phase 3 takes 5 minutes.

### What to write
For each entity:

```yaml
entities:
  Document:
    fields:
      id: uuid
      folder_id: uuid?           # nullable means top-level docs
      owner_id: uuid
      title: str
      type: { enum: [doc, sheet, slide] }
      body_blob_id: uuid
      created_at: datetime
      updated_at: datetime
    relationships:
      folder: { kind: belongs_to, entity: Folder, fk: folder_id }
      owner: { kind: belongs_to, entity: User, fk: owner_id }
    indexes:
      - [folder_id]
      - [owner_id, updated_at]
```

### One subtle but critical rule
**Storage shape ≠ wire shape.** The database stores `body_blob_id` (a FK to a blob table). The API returns `body_url` (a signed URL computed on the fly). They are different. Mixing them is the most common backend bug.

### Watch out for
- **Denormalizing too early.** Adding `owner_name` to `Document` to avoid a join — then the user renames themselves and 10,000 rows are stale.
- **Forgetting indexes.** Lists become 2-second queries at scale and the grader times out.

---

## Phase 4 — Component design

### Simple version
For each screen, list the regions (sidebar, header, table). For each region, list the components. For each component, list its states. Search the `rl_components` library and write down which components you're copying from there.

### Why this catches reuse problems
Without this phase, three different Claude sessions build the same dropdown three different ways. Now you have three dropdowns in your project and the design is inconsistent.

The `rl-component-scout` agent searches `rl_components` for every component you plan to build. It reports:
- **Exact match** — copy this file
- **Near match** — copy and adapt
- **No match** — okay, build new (justified)

This pass is mandatory. No component gets built without going through it.

### What to write

```yaml
components:
  DocumentRow:
    source: rl_components/Tables/RowWithMeta.tsx (adapted: added star icon)
    props:
      doc: Document
      onClick: () => void
      onStar: () => void
    states: [default, hover, selected, dragging, loading-skeleton]

screens:
  DocumentList:
    route: /folders/:folder_id
    regions: [Sidebar, Header, Breadcrumbs, Toolbar, Grid, EmptyState]
    states: [loading, empty, populated, error]
    data:
      - hook: useFolder(folder_id)
      - hook: useFolderContents(folder_id)
    interactions:
      - on: click(NewButton)
        result: open(NewItemMenu)
      - on: click(DocumentRow)
        result: navigate(/documents/:id)
```

### Watch out for
- **Skipping the scout.** You re-build something that exists. Library wasted.
- **Only listing the populated state.** Empty/loading/error states are where graders fail RLs.

---

## Phase 5 — Build (the doing part)

### Simple version
Now generate the code. Use specialist Claude agents that read the spec file. Run multiple agents in parallel for independent work.

### The big rule: breadth-first, not depth-first
Don't finish screen 1 before scaffolding screens 2-10. Instead:
1. All migrations + models ship together (one Alembic revision)
2. All endpoint stubs return valid data (even just empty lists)
3. Layout shell + routing work for every screen (with placeholders)
4. Design tokens locked in `tailwind.config.ts`
5. SWR hooks for every resource
6. *Then* screens, one at a time, fully done (all states) before moving on

### Why breadth-first
Two reasons:
- **Frontend can start as soon as endpoints return stubs.** Real parallelism. If backend goes deep-first, FE waits.
- **You discover schema problems by walking the whole app**, not by perfecting one screen.

### The parallelism pattern
For a new resource like "Comments":

```
ONE Claude message → FOUR agent calls in parallel:
  Agent A: backend Comment model + schema + router
  Agent B: frontend useComments hook + types
  Agent C: seed data (5 comments per document)
  Agent D: showcase fixtures for CommentRow
```

All four run at the same time. Then one fan-in turn wires the imports.

### Watch out for
- **Going deep on screen 1.** Discovering at screen 5 that the sidebar needs different props means refactoring 4 done screens.
- **Sub-agents without spec.yaml.** If you prompt "build the Comments endpoint" without spec, you're back to ad-hoc and the method dies.

---

## Phase 6 — Verify

### Simple version
Three checks: does the code compile, does it look right, does it work right. All three are automatic.

### The three layers

| Layer | Tool | Catches |
|---|---|---|
| Static | tsc, mypy, lint | type bugs, syntax errors |
| Visual | pixel-diff vs reference golden | "looks close but not pixel perfect" |
| Behavioral | Playwright + grader | "looks right but does wrong thing" |

Each catches what the others miss.

### The auto-loop
```
Edit file → post-edit hook runs (static checks)
Finish turn → stop hook runs (visual diff + code review)
/loop ./grade.sh → grader runs, rl-grader-fixer patches, repeats until green
```

You walk away. You come back to a green branch. Or a clear failure to fix.

### Concrete example of the loop
```
Grader output: "Documents screen: row count mismatch — expected 10, got 0"

rl-grader-fixer:
  1. Greps "documents" in frontend → finds DocumentList.tsx
  2. Reads useFolderContents → sees it calls /api/v1/folder/:id (wrong, singular)
  3. spec.yaml says /api/v1/folders/:id (plural)
  4. Edits the hook
  5. Re-runs grader → passes → exits loop
```

### Watch out for
- **Skipping visual diff because "it looks fine."** The grader doesn't care about your eyes; it cares about pixel match.
- **Not running grader until the end.** Discover three days of work were on a wrong assumption.

---

# Part 3 — The artifact pipeline (how data flows)

## The simple version
Each phase writes to one file or folder. The next phase reads from it. Data flows one direction only.

```
Reference  →  rl-discovery  →  docs/reference/, flows.md, tokens.yaml
                  ↓
              spec.yaml  ←  the single source of truth
                  ↓
   ┌──────────────┼─────────────────┐
   ↓              ↓                 ↓
schema agent  resource agent  screen agent
   ↓              ↓                 ↓
   └──────────────┼─────────────────┘
                  ↓
               post-edit hook (static checks)
                  ↓
               stop hook (review + visual diff)
                  ↓
               grader-fixer (loop until green)
```

## Why one-way data flow matters
You can debug it. If the output is wrong, it's either the spec or the agent. Nothing else.

You can change it. Edit spec → regenerate types → affected code shows TS errors → fix forwards.

## The rule that holds the whole thing up
**Never edit code to match wrong spec.** Always fix the spec first, then let the code be regenerated. The moment you violate this, the spec becomes documentation (decays) instead of contract (stays true).

---

# Part 4 — What we use vs what we build

## What we use (already in Claude Code, install once)

### Skills (slash commands that come with Claude)
| Skill | Plain English | When to use |
|---|---|---|
| `/init` | Generate CLAUDE.md | Day 1 of a new RL |
| `/run` | Boot the app | Daily |
| `/verify` | Drive the app, confirm change works | Before claiming done |
| `/code-review` | Review the diff for bugs | After every feature |
| `/security-review` | Check for auth/input/secrets issues | Once before delivery |
| `/loop` | Repeat a command until done | Grading, polling |
| `update-config` | Edit settings.json | Setup |
| `fewer-permission-prompts` | Auto-allow safe commands | Setup |

### Sub-agents (specialist Claudes)
| Agent | What it does |
|---|---|
| `Explore` | Read-only search across the repo. Fast. |
| `Plan` | Make a plan before coding |
| `general-purpose` | Open-ended research |

### Core features
| Feature | What it gives you |
|---|---|
| Plan mode | Lock the plan before any edits |
| Hooks | Auto-run shell commands on events |
| Memory | Persistent notes across sessions |
| Parallel agents | Multiple agents in one message run together |
| Background agents | Long jobs run in background, notify on done |
| MCP servers | External tools Claude can call |
| Plugins | Bundle agents+commands+hooks for distribution |

### MCP servers (external tools)
| MCP | What it does |
|---|---|
| IDE | Get TS/Python errors live; run code snippets |
| Playwright | Drive a browser |
| SQLite | Query the dev database inline |
| Excalidraw | Draw diagrams |
| Google Drive | Pull files from Drive |
| GitHub | PR/issue operations |
| Slack | Notifications |

## What we build (the `rl-toolkit` plugin)

### Custom sub-agents (7)
| Agent | Reads | Writes |
|---|---|---|
| `rl-discovery` | Screenshots, recordings | spec.yaml (initial) |
| `rl-schema-designer` | spec.yaml entities | Models, schemas, migration |
| `rl-resource-builder` | spec.yaml entity name | Router + FE hook + types |
| `rl-screen-builder` | spec.yaml screen + screenshot | Screen folder + states |
| `rl-grader-fixer` | Grader output | Patches in loop |
| `rl-token-auditor` | FE source | Hardcoded-style patch |
| `rl-component-scout` | Component description | Match report from rl_components |

### Custom slash commands (8)
| Command | What it does |
|---|---|
| `/new-resource <name>` | Fan-out 4 agents for new entity |
| `/new-screen <name>` | Scaffold screen folder from spec |
| `/diff-ref <screen>` | Pixel-diff current vs golden |
| `/audit-tokens` | Find hardcoded styles, propose fixes |
| `/preflight` | Full pre-ship check |
| `/capture-ref` | Run desktop capture engine |
| `/sync-spec` | Re-validate spec, regen types |
| `/showcase` | Build component showcase route |

### Custom hooks (4)
| Hook | When it fires | What it does |
|---|---|---|
| `post-edit-check` | After Edit/Write | Type-check + 800-line + no-fetch grep |
| `stop-review` | End of every Claude turn | Visual diff + code review on diff |
| `pre-bash-guard` | Before any Bash | Block destructive ops |
| `spec-changed` | After edit to spec.yaml | Validate + regen OpenAPI + TS types |

### Custom MCP servers (4, if existing ones don't cover)
| MCP | What it gives Claude |
|---|---|
| `rl-capture` | macOS Accessibility + Computer Use as tools |
| `rl-pixeldiff` | Image diff returning % off |
| `rl-ocr` | Text extraction from screenshots |
| `rl-token-extract` | Color/spacing sampling from images |

### The spec.yaml DSL
The format we invent. JSON-schema validated. The single source of truth.

### The CLAUDE.md template and scaffolder
`rl-toolkit init` in a fresh repo gives you:
- spec.yaml skeleton
- All agents/commands/hooks installed
- CLAUDE.md written
- Playwright + pixel-diff harness
- OpenAPI → TS codegen wired

Day-zero of any future RL is now one command.

---

# Part 5 — Hooks explained line by line

## What hooks are (plain English)
Shell scripts that Claude Code runs automatically when stuff happens. Like: "after Claude edits any file, run X." You define them in `.claude/settings.json`.

## Why hooks are the killer feature
Three reasons:
1. They run even when you forget. Automation > discipline.
2. They can fail (exit non-zero) and Claude sees the failure. So bad code blocks itself.
3. They're checked into git. Every teammate gets the same checks.

## The settings file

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
      }
    ],
    "Stop": [
      {
        "hooks": [{
          "type": "command",
          "command": "bash .claude/hooks/stop-review.sh"
        }]
      }
    ]
  }
}
```

## Hook 1: post-edit-check.sh
**Fires when:** Claude edits or writes a file.
**Catches:**
- File over 800 lines → block (CLAUDE.md rule)
- TypeScript errors on that file → block
- Python type errors → block
- Direct `fetch(` in frontend → block (we use SWR)
- Hardcoded hex colors → warn

```bash
#!/usr/bin/env bash
FILE="$1"

# Skip non-code
case "$FILE" in
  *.md|*.json|*.yaml) exit 0 ;;
esac

# 800-line rule
lines=$(wc -l < "$FILE")
if [ "$lines" -gt 800 ]; then
  echo "❌ $FILE is $lines lines (max 800)" >&2
  exit 1
fi

# Type checks
if [[ "$FILE" == *.tsx || "$FILE" == *.ts ]]; then
  cd frontend && pnpm tsc --noEmit "$FILE" 2>&1 | grep "error TS" && exit 1
fi

if [[ "$FILE" == *.py ]]; then
  cd backend && uv run mypy "$FILE" 2>&1 | grep "error:" && exit 1
fi

# No fetch() in frontend
if [[ "$FILE" == frontend/* ]] && grep -E "\bfetch\s*\(" "$FILE" > /dev/null; then
  echo "❌ Use SWR + lib/fetcher.ts, not fetch()" >&2
  exit 1
fi

exit 0
```

## Hook 2: stop-review.sh
**Fires when:** Claude finishes a turn (you ran out of things to ask, or it's done).
**Catches:**
- Cross-file correctness bugs (single-file checks miss these)
- Visual regression on any touched screen

```bash
#!/usr/bin/env bash
DIFF=$(git diff --stat HEAD)
[ -z "$DIFF" ] && exit 0

# Run code-review via headless Claude
git diff HEAD | claude -p "Review for correctness bugs. Say 'clean' if okay." > /tmp/review.out
grep -q "clean" /tmp/review.out || cat /tmp/review.out

# Visual diff touched screens
for f in $(git diff --name-only HEAD | grep "frontend/app/.*/page.tsx"); do
  screen=$(dirname "$f" | xargs basename)
  [ -f "docs/reference/$screen/idle.png" ] && bash scripts/visual_diff.sh "$screen"
done
```

## Hook 3: pre-bash-guard.sh
**Fires when:** Claude is about to run a Bash command.
**Catches:**
- Destructive commands (rm -rf, git push --force, --no-verify)
- Git commits/pushes (CLAUDE.md: user does these, not Claude)

```bash
#!/usr/bin/env bash
CMD="$1"

case "$CMD" in
  *"rm -rf"*|*"--force"*|*"--no-verify"*|*"reset --hard"*)
    echo "❌ Destructive command blocked: $CMD" >&2
    exit 1
    ;;
  "git commit"*|"git push"*)
    echo "❌ User does commits, not Claude" >&2
    exit 1
    ;;
esac

exit 0
```

## Hook 4: spec-changed.sh
**Fires when:** Claude edits spec.yaml.
**Catches:**
- Invalid spec (schema violation)
- Drift between spec and types

```bash
#!/usr/bin/env bash
[[ "$1" != *"spec.yaml" ]] && exit 0

# Validate
uv run python scripts/validate_spec.py docs/spec.yaml || exit 1

# Regen OpenAPI from FastAPI
cd backend && uv run python scripts/dump_openapi.py > ../docs/openapi.json

# Regen FE types
cd ../frontend && pnpm openapi-typescript ../docs/openapi.json -o lib/api/schema.d.ts

echo "✅ spec validated, types regenerated"
```

## Compounding effect
Each hook alone catches one class of bug. Together:
- You **cannot** edit without type-check
- You **cannot** finish a turn without diff review
- You **cannot** break the spec without notice
- You **cannot** accidentally destroy work

The mental load drops from "remember to check N things" to "the harness will tell me if I broke something."

## Self-healing (v0.2 upgrade)

In `rl-foundation` v0.2, hooks don't just **detect** — they tell Claude to **auto-fix**. When `post-edit-check.sh` finds a type error, it exits with a structured message that tells Claude to invoke `/auto-fix file=... issue_type=TYPE_ERROR ...`. Claude reads the message, dispatches to the `auto-fixer` sub-agent, the agent patches the file minimally, re-verifies. If clean → done. If still broken after a couple of attempts → escalates to you with a clear diagnosis.

Same loop fires on every Claude turn end via `stop-review.sh`:
- Runs `/code-review` on the turn's diff
- Findings get dispatched to the `review-fixer` agent
- Clear bugs get patched automatically; subjective findings (naming, architecture) escalate to you

You stop seeing routine errors. You only see what truly needs your judgment.

---

# Part 6 — Capturing the reference (when it's a web app)

For web references (most future RLs, not WPS), use **Playwright**.

## Simple version
A robot opens a browser and clicks every button on the reference site. At each click, it takes a screenshot and saves the page's structure.

## The crawler in pseudo-code
```python
async def crawl(url, visited=set()):
    if url in visited: return
    visited.add(url)
    page = await browser.new_page()
    await page.goto(url, wait_until="networkidle")

    # Save everything
    await page.screenshot(path=f"capture/{slug(url)}.png", full_page=True)
    write(f"capture/{slug(url)}.html", await page.content())
    write(f"capture/{slug(url)}.har", await page.context.har_export())

    # Click every interactive thing
    for el in await page.query_selector_all("a, button, [role=button]"):
        href = await el.get_attribute("href")
        if href:
            await crawl(urljoin(url, href), visited)
        else:
            await el.click()
            if page.url != url:
                await crawl(page.url, visited)
```

## State dedup
Hash (URL + DOM + screenshot). Two paths reaching the same state collapse into one node. No infinite loops.

## Watch out for
- **Animations** make screenshots flaky. Inject `transition: none !important` before screenshotting.
- **Dates/random IDs** in the DOM make every state look unique. Redact before hashing.
- **Auth.** Authenticate once at the start; reuse session.

---

# Part 7 — Capturing the reference (when it's a desktop app, like WPS)

## The honest framing
**Playwright drives browsers only.** WPS is a desktop app. There is no DevTools Protocol to attach to. So Playwright cannot crawl WPS.

We need different tools.

## The desktop-capture stack

| Layer | Tool | What it does |
|---|---|---|
| UI tree | `atomacos` (macOS Accessibility) | Dumps every button/label/role/position as JSON |
| Pixels | `screencapture` or `mss` | Screenshots per state |
| Text | Tesseract OCR | Text that AX doesn't expose |
| Brain | Anthropic Computer Use | Decides what to click next |
| Motion | QuickTime / ffmpeg | Records and frame-samples animations |
| Network | mitmproxy (if app has cloud sync) | HTTP capture |

## How macOS Accessibility works
Every Mac app exposes its UI tree through an OS API (AXUIElement). `atomacos` is a Python wrapper. You can read every button, every label, every position.

```python
import atomacos

wps = atomacos.getAppRefByLocalizedName("WPS Office")
window = wps.windows()[0]

def dump(el, depth=0):
    role = el.AXRole
    label = el.AXTitle or el.AXLabel or ""
    pos = (el.AXPosition.x, el.AXPosition.y)
    print(f"{'  '*depth}{role}: '{label}' @ {pos}")
    for child in el.AXChildren or []:
        dump(child, depth + 1)

dump(window)
```

This is the equivalent of `page.content()` for a webapp — the structured "what's on screen" data.

## The Computer Use loop (the brain)
Claude with Computer Use can take a screenshot, look at it, and return click coordinates. The crawler:

```python
state_graph = {}
frontier = [initial_state]

while frontier:
    state = frontier.pop()
    restore(state)

    # Capture
    ax = atomacos_dump(wps)
    img = screenshot(wps_window)
    ocr = tesseract(img)
    state_id = hash(ax, ocr)

    if state_id in state_graph: continue   # already visited
    state_graph[state_id] = {ax, img, ocr}

    # Ask Computer Use what's unexplored
    suggestion = claude.computer_use(
        prompt=f"Screenshot attached. Visited: {list(state_graph.keys())}. "
               f"What unexplored thing should I click?",
        image=img
    )

    # Execute
    pyautogui.click(*suggestion.coords)
    wait_for_settle()

    frontier.append(capture_current_state())
```

## What you get out
A state graph:
```json
{
  "nodes": {
    "abc123": {"name": "WPS main", "screenshot": "...", "ax": {...}},
    "def456": {"name": "New menu open", "screenshot": "...", "ax": {...}}
  },
  "edges": [
    {"from": "abc123", "to": "def456", "action": "click '+' button at (240, 88)"}
  ]
}
```

This **is** the spec for verification: Playwright on our Next.js clone walks the same graph.

## Edge cases

### When AX returns nothing useful
Apps like Figma or parts of Adobe render with OpenGL/Metal canvases. AX tree is empty. Fallback: pure vision — Computer Use makes decisions from screenshots alone, OCR for text. Slower but works.

### Animations and transitions
Wait 500–1000ms after each click before capturing. If a state has animation, save the screen recording too.

### Modal stacking
If a click opens a modal, the underlying screen is still visible. The crawler treats this as a "push state" (modal on top), not a navigation.

### Auth
Run the crawler against a logged-in account; checkpoint the auth state at start so re-runs skip login.

### Performance
For something the size of WPS, a full crawl is 2–6 hours autonomous. Run overnight in background with Slack notification on completion.

## Cross-platform

| OS | Tool |
|---|---|
| macOS | `atomacos` |
| Windows | `pywinauto` or `uiautomation` |
| Linux | `pyatspi` (varies by toolkit) |
| Electron apps | Playwright IF launched with `--remote-debugging-port` |
| Canvas-only apps | Vision-only via Computer Use |

For WPS specifically: check whether it launches with remote debugging exposed (it's Electron-ish). If yes, you get Playwright for free even on the capture side.

## What about verification?
**Our build is always a Next.js webapp regardless of reference type.** So Playwright always works on the verification side. Capture is the only place desktop-specific tooling is needed.

---

# Part 8 — WPS week-by-week plan

## Week 0 — Foundation (2 days part-time)

| Step | What |
|---|---|
| Install MCPs | IDE, Playwright, SQLite, Excalidraw |
| Write hooks | 4 shell scripts in .claude/hooks/ |
| Wire settings.json | .claude/settings.json |
| Run fewer-permission-prompts | Allowlist common safe commands |
| Refresh CLAUDE.md | Point to spec.yaml + toolkit |

**Done when:** edit a file → post-edit hook fires; finish turn → stop-review hook fires.

## Week 1 — Capture and spec (5 days)

| Day | What |
|---|---|
| 1 | Build atomacos crawler, test coverage on WPS |
| 2 | Layer Computer Use on top, run 2-hour capture, validate |
| 3 | Populate spec.yaml entities + endpoints |
| 4 | Populate spec.yaml screens + components; scout each component |
| 5 | Write JSON-schema for spec.yaml; install spec-changed hook; lock spec |

**Done when:** spec.yaml passes its own schema; every screen has all states; every component has a source.

## Week 2 — Breadth-first build (5 days)

| Day | What |
|---|---|
| 1 | rl-schema-designer → migration + models + schemas. Apply. |
| 2 | Parallel resource-builder calls for every entity |
| 3 | Layout shell + routing + design tokens |
| 4 | All endpoint stubs returning valid data |
| 5 | Every route navigable |

**Done when:** clicking through every route works; no 404s; no type errors.

## Week 3 — Screens one by one (5–10 days)

For each screen: build all states, run `/diff-ref` to confirm <2% pixel diff, run `/verify` for interactions, move on.

**Done when:** every screen diffs <2%; every flow in flows.md works.

## Week 4 — Verify and ship (3–5 days)

| Day | What |
|---|---|
| 1 | `/loop ./grade.sh`; rl-grader-fixer chases green |
| 2 | `/security-review`; address |
| 3 | `/preflight` clean |
| 4 | Package toolkit as plugin |
| 5 | Write POC_RESULTS.md with actual numbers |

---

# Part 9 — Success metrics (how we know if it worked)

We need numbers, not vibes. The POC scoreboard:

| Metric | Typical RL baseline | POC target | What good means |
|---|---|---|---|
| Time to first working screen | 1–2 days | <4 hours | Spec accelerates delivery |
| Schema rewrites mid-project | 1–3 | 0 | Phase 3 caught everything |
| Pixel diff per screen at "done" | "looks close" | <2% | Visual harness works |
| Grader pass rate on first run | <50% | >80% | Spec matched expectations |
| Lines of code per screen | high | low | rl_components reuse worked |
| Time per Nth screen | shrinks slowly | shrinks fast | Sub-agents getting efficient |
| Cross-RL reuse from toolkit | 0% | 60%+ | Toolkit is portable |

Report in `docs/POC_RESULTS.md` at end of Week 4.

## What if metrics regress?
That's real signal — the methodology isn't paying off. Better to learn in 4 weeks than after 3 RLs. Document why and either iterate or abandon.

---

# Part 10 — Risks and how we handle them

| Risk | Plain English | Mitigation |
|---|---|---|
| Spec goes stale | Code changes, spec doesn't, agents read wrong spec | spec-changed hook + cultural rule: "fix spec first" |
| Capture misses flows | Some WPS features are in canvas, AX can't see them | Hybrid AX + vision-only fallback; manual flows.md fills gaps |
| Agents output inconsistent code | Different sub-agents produce different patterns | Tight system prompts + JSON-schema on outputs |
| Plugin breaks on Claude update | Claude Code APIs evolve | Pin versions; integration test on upgrade |
| Team resists SDLC overhead | "Too slow, let me just code" | Show before/after metrics; don't force until POC ships |
| WPS too large to fully clone | Scope creep | Pick ONE surface (Docs list + editor shell). Grader defines real scope. |
| Computer Use cost balloons | Each click is an API call | Aggressive state hashing; AX-first, Computer Use only on gaps |

---

# Part 11 — Build order (which wave first and why)

| Wave | What we build | Why this order |
|---|---|---|
| 1 | Hooks | Everything else benefits from auto-checking. Install first. |
| 2 | spec.yaml DSL | Sub-agents need an input. Define it before building them. |
| 3 | Sub-agents | They consume spec (wave 2). Build after spec exists. |
| 4 | Slash commands | They compose sub-agents (wave 3). |
| 5 | Verification harness | Verifies build outputs. Build first, verify after. |
| 6 | Capture engine | Could be earlier, but practically needs hooks and spec to target. |
| 7 | Plugin packaging | Mechanical once parts exist. |
| 8 | CLAUDE.md template + scaffolder | Final polish. Makes new RLs one command. |

Skipping waves breaks the chain: skipping wave 1 means later waves are built without quality enforcement; skipping wave 2 means later waves are mis-designed.

---

# Part 12 — Glossary (plain English)

| Term | Meaning |
|---|---|
| RL | "Reverse Learning" — Scaler's name for a 1:1 product clone exercise |
| spec.yaml | The big file with all the decisions about entities, endpoints, screens, components, tokens |
| Sub-agent | A specialized Claude with a focused job, called via the `Agent` tool |
| Hook | A shell script Claude Code runs automatically on events |
| Plan mode | Claude makes a plan and you approve before any code is written |
| Memory | Persistent notes Claude reads across sessions |
| MCP | "Model Context Protocol" — a way to give Claude external tools |
| Plugin | Bundle of agents + commands + hooks + MCPs that installs together |
| Skill | A slash command Claude can invoke |
| AX tree | macOS Accessibility hierarchy — the structured "what's on screen" data for any Mac app |
| Computer Use | Anthropic's ability for Claude to control a computer screen |
| Golden | Reference image saved to git; what pixel-diff compares against |
| State graph | A map of every unique screen and the interactions that transition between them |
| Showcase route | Internal `/showcase` page that renders every component in every state for QA |

---

# Part 13 — The whole thing in one paragraph

**We build RL clones using a six-phase SDLC where each phase produces a machine-readable artifact (mostly spec.yaml). Specialist Claude sub-agents consume the spec and emit code. Quality is enforced by hooks that auto-typecheck on every edit, auto-review on every turn, and block destructive commands. Reference capture uses Playwright for web targets and a Computer Use + macOS Accessibility + OCR stack for desktop targets like WPS. The whole methodology — sub-agents, slash commands, hooks, MCPs, spec DSL, scaffolder — ships as one `rl-toolkit` Claude Code plugin so every future RL inherits it with one command. Five days of build for permanent team-wide leverage.**

---

# Part 14 — What to do next

Pick one. Tell me which and I'll start.

1. **Build Wave 1 (hooks) now** — install the 4 hook scripts + settings.json. Takes ~2 hours. Immediate auto-quality on this repo.
2. **Build Wave 2 (spec.yaml DSL)** — define the YAML shape + JSON-schema + spec-changed hook. Takes ~half day. Unblocks sub-agent work.
3. **Start the WPS capture engine** — atomacos crawler + Computer Use loop. Takes ~1 day. Output is the populated `docs/reference/`.
4. **Schedule the call** — discuss POC scope, success metrics, team buy-in. Decide before building.

My recommendation: **option 4, then option 1**. Get alignment on POC scope first (otherwise scope creeps mid-build), then install the foundation.

---

*End of doc. Companion: `docs/RL_POC.md` for the formal plan. Update via PR or in conversation with the team.*

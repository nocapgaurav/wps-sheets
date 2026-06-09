#!/usr/bin/env bash
# rl-foundation: Stop hook — code-review + LLD audit on EVERY prompt's turn
# Fires when Claude finishes a turn (= after every user prompt's response completes).
#
# Behavior (always — no skip):
#   1. Get the git diff for this turn (vs HEAD).
#   2. If no diff at all: log + exit 0 (truly nothing to review).
#   3. Otherwise:
#      a. Run lld-check.sh on every changed code file (LLD sweep across diff).
#      b. Run headless /code-review on the diff.
#      c. If either reports issues, exit 1 with structured failure → Claude /auto-fix.
#
# Exit codes:
#   0 = clean (or no diff)
#   1 = LLD violations OR code-review findings (Claude should invoke /auto-fix)

set -u

PROJECT_DIR="${CLAUDE_PROJECT_DIR:-$(pwd)}"
LOG_DIR="$PROJECT_DIR/.claude/.stop-review-log"
mkdir -p "$LOG_DIR" 2>/dev/null
LOG_FILE="$LOG_DIR/$(date +%Y-%m-%d).log"

log() {
  echo "[$(date '+%H:%M:%S')] $*" >> "$LOG_FILE" 2>/dev/null
}

# ── Step 1: Get diff ────────────────────────────────────────────────────────
if ! git rev-parse --git-dir > /dev/null 2>&1; then
  log "skipped: not a git repo"
  exit 0
fi

DIFF=$(git diff HEAD 2>/dev/null)
if [ -z "$DIFF" ]; then
  log "no diff this turn"
  exit 0
fi

LINE_COUNT=$(echo "$DIFF" | wc -l | tr -d ' ')
CHANGED_FILES=$(git diff --name-only HEAD 2>/dev/null)
CODE_FILES=$(echo "$CHANGED_FILES" | grep -E '\.(ts|tsx|py|js|jsx)$' || true)

log "turn diff: $LINE_COUNT lines, code files: $(echo "$CODE_FILES" | grep -c . || true)"

# ── Step 2: LLD sweep on every changed code file ─────────────────────────────
LLD_HOOK="$PROJECT_DIR/.claude/hooks/lld-check.sh"
if [ -f "$LLD_HOOK" ] && [ -n "$CODE_FILES" ]; then
  LLD_FAILURES=""
  while IFS= read -r f; do
    [ -z "$f" ] && continue
    abs="$PROJECT_DIR/$f"
    [ ! -f "$abs" ] && continue
    out=$(echo "{\"tool_input\":{\"file_path\":\"$abs\"}}" | bash "$LLD_HOOK" 2>&1)
    if [ $? -ne 0 ]; then
      LLD_FAILURES+="$out"$'\n\n'
    fi
  done <<< "$CODE_FILES"

  if [ -n "$LLD_FAILURES" ]; then
    log "LLD violations found in turn diff"
    cat >&2 <<EOF
❌ rl-foundation stop-review: LLD violations in this turn's diff.

$LLD_FAILURES

🔧 To auto-repair, invoke:
    /auto-fix issue_type=LLD_VIOLATION details="<see above>"
EOF
    exit 1
  fi
fi

# ── Step 3: Run /code-review on every diff (no triviality filter) ───────────
if ! command -v claude > /dev/null 2>&1; then
  log "skipped code-review: claude CLI not on PATH"
  echo "ℹ️  rl-foundation stop-review: claude CLI not on PATH; LLD swept but code-review skipped" >&2
  exit 0
fi

log "running /code-review on diff ($LINE_COUNT lines)"
REVIEW_OUT=$(echo "$DIFF" | claude -p "/code-review" 2>&1 || true)

# Pass if review output starts with "clean" / "no issues" / "looks good" / "lgtm"
if echo "$REVIEW_OUT" | grep -iqE "^(clean|no issues|looks good|lgtm)"; then
  log "code-review clean"
  echo "✅ rl-foundation stop-review: code-review + LLD clean ($LINE_COUNT lines reviewed)"
  exit 0
fi

log "code-review found issues"
cat >&2 <<EOF
🔍 rl-foundation stop-review: /code-review found issues in this turn's diff.

Findings:
$REVIEW_OUT

🔧 To auto-repair, invoke:
    /auto-fix issue_type=REVIEW details="<see above findings>"
EOF
exit 1

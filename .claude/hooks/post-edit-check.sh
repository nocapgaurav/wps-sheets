#!/usr/bin/env bash
# rl-foundation: post-edit quality check (self-healing)
# Receives JSON on stdin from Claude Code.
# Expected: { "tool_name": "Edit|Write|MultiEdit", "tool_input": { "file_path": "..." }, ... }
#
# On detection of an issue, exits non-zero with a structured message that
# tells Claude to invoke /auto-fix to repair it.
#
# Exit codes:
#   0 = OK (file passes all checks)
#   1 = BLOCK (issue found; /auto-fix should be invoked)

set -u

# Read JSON from stdin and extract file_path
HOOK_INPUT=$(cat)
FILE=$(echo "$HOOK_INPUT" | python3 -c "import sys, json; d = json.load(sys.stdin); print(d.get('tool_input', {}).get('file_path', ''))" 2>/dev/null)

[ -z "$FILE" ] && exit 0
[ ! -f "$FILE" ] && exit 0

# Skip non-code files
case "$FILE" in
  *.md|*.json|*.yaml|*.yml|*.txt|*.lock|*.toml|*.ini|*.cfg|*.png|*.jpg|*.svg|*.gif)
    exit 0 ;;
esac

# Skip generated / vendor / build dirs
case "$FILE" in
  *node_modules*|*.next*|*__pycache__*|*.venv*|*dist*|*build*|*coverage*)
    exit 0 ;;
esac

# Helper: emit a structured failure that nudges Claude to invoke /auto-fix
fail_with_autofix() {
  local issue_type="$1"
  local details="$2"
  cat >&2 <<EOF
❌ rl-foundation: $issue_type in $FILE

Details:
$details

🔧 To auto-repair, invoke:
    /auto-fix file=$FILE issue_type=$issue_type details="<see above>"
EOF
  exit 1
}

# ── Check 1: 800-line cap (CLAUDE.md hard rule) ──────────────────────────────
lines=$(wc -l < "$FILE" | tr -d ' ')
if [ "$lines" -gt 800 ]; then
  fail_with_autofix "LINE_CAP" "$FILE has $lines lines (max 800)."
fi

# ── Check 2: TypeScript / TSX type-check ─────────────────────────────────────
if [[ "$FILE" == *.ts || "$FILE" == *.tsx ]]; then
  if [ -d frontend ] && [ -f frontend/package.json ]; then
    out=$(cd frontend && pnpm tsc --noEmit --pretty false 2>&1 | grep "error TS" | grep "$(basename "$FILE")" || true)
    if [ -n "$out" ]; then
      fail_with_autofix "TYPE_ERROR" "$out"
    fi
  fi
fi

# ── Check 3: Python type-check ───────────────────────────────────────────────
if [[ "$FILE" == *.py ]]; then
  if [ -d backend ] && [ -f backend/pyproject.toml ]; then
    out=$(cd backend && uv run mypy "$FILE" 2>&1 | grep "error:" || true)
    if [ -n "$out" ]; then
      fail_with_autofix "TYPE_ERROR" "$out"
    fi
  fi
fi

# ── Check 4: No direct fetch() in frontend ───────────────────────────────────
case "$FILE" in
  */frontend/*|frontend/*)
    if grep -nE "\bfetch\s*\(" "$FILE" >/dev/null 2>&1; then
      hits=$(grep -nE "\bfetch\s*\(" "$FILE")
      fail_with_autofix "FETCH_USAGE" "Direct fetch() calls (use SWR + lib/fetcher.ts):
$hits"
    fi
    ;;
esac

# ── Check 5: Hardcoded hex colors → blocking (auto-swap to tokens) ──────────
if grep -qE "#[0-9a-fA-F]{6}\b" "$FILE" 2>/dev/null; then
  # Skip if file is tailwind.config.* (tokens themselves are defined there)
  case "$(basename "$FILE")" in
    tailwind.config.*) exit 0 ;;
  esac
  hits=$(grep -nE "#[0-9a-fA-F]{6}\b" "$FILE")
  fail_with_autofix "HEX_COLOR" "Hardcoded hex colors (swap to Tailwind tokens):
$hits"
fi

exit 0

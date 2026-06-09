#!/usr/bin/env bash
# rl-foundation: pre-bash command guard
# Receives JSON on stdin from Claude Code.
# Expected: { "tool_name": "Bash", "tool_input": { "command": "..." }, ... }
#
# Exit codes:
#   0 = OK (command is allowed)
#   1 = BLOCK (command is forbidden; Claude sees the message)

set -u

HOOK_INPUT=$(cat)
CMD=$(echo "$HOOK_INPUT" | python3 -c "import sys, json; d = json.load(sys.stdin); print(d.get('tool_input', {}).get('command', ''))" 2>/dev/null)

[ -z "$CMD" ] && exit 0

# ── Rule 1: Block destructive operations ─────────────────────────────────────
case "$CMD" in
  *"rm -rf"*|*"rm -fr"*)
    echo "❌ rl-foundation: 'rm -rf' blocked. If intended, the user runs it manually." >&2
    exit 1 ;;
  *"git push --force"*|*"git push -f"*)
    echo "❌ rl-foundation: force-push blocked. The user does pushes." >&2
    exit 1 ;;
  *"--no-verify"*)
    echo "❌ rl-foundation: --no-verify blocked. Hooks exist for a reason." >&2
    exit 1 ;;
  *"git reset --hard"*)
    echo "❌ rl-foundation: 'git reset --hard' blocked. If needed, the user runs it manually." >&2
    exit 1 ;;
  *"git clean -fd"*|*"git clean -fdx"*)
    echo "❌ rl-foundation: 'git clean -f' blocked. If needed, the user runs it manually." >&2
    exit 1 ;;
esac

# ── Rule 2: Block Claude from doing git commits/pushes (CLAUDE.md rule) ──────
case "$CMD" in
  "git commit"*|*" git commit"*|"git push"*|*" git push"*)
    echo "❌ rl-foundation: Claude is not allowed to commit/push." >&2
    echo "   Scaler RL rule: the user does git commits & pushes themselves." >&2
    exit 1 ;;
esac

exit 0

#!/usr/bin/env bash
# rl-foundation: LLD (Low-Level Design) check
# Fires on PostToolUse(Edit|Write).
# Detects architectural violations: business logic in route handlers, hooks
# defined outside lib/hooks/, SWR called inside components, etc.
#
# On detection, exits non-zero with /auto-fix invocation hint.
#
# Exit codes:
#   0 = OK (file passes LLD checks or not applicable)
#   1 = BLOCK (LLD violation found)

set -u

HOOK_INPUT=$(cat)
FILE=$(echo "$HOOK_INPUT" | python3 -c "import sys, json; d = json.load(sys.stdin); print(d.get('tool_input', {}).get('file_path', ''))" 2>/dev/null)

[ -z "$FILE" ] && exit 0
[ ! -f "$FILE" ] && exit 0

# Skip non-code
case "$FILE" in
  *.md|*.json|*.yaml|*.yml|*.txt|*.lock|*.toml|*.ini|*.cfg) exit 0 ;;
  *node_modules*|*.next*|*__pycache__*|*.venv*|*dist*|*build*|*coverage*|*alembic/versions*) exit 0 ;;
esac

fail_with_autofix() {
  local details="$1"
  cat >&2 <<EOF
❌ rl-foundation: LLD_VIOLATION in $FILE

$details

🔧 To auto-repair, invoke:
    /auto-fix file=$FILE issue_type=LLD_VIOLATION details="<see above>"
EOF
  exit 1
}

# ── BACKEND RULES (Python) ──────────────────────────────────────────────────
if [[ "$FILE" == *.py ]]; then

  # Rule B1: routers/ must not touch the DB directly (no SQLAlchemy session ops)
  # Matches the three conventions teams use: routers/, router/, or api/
  if [[ "$FILE" == *backend/app/routers/* || "$FILE" == *backend/app/router/* || "$FILE" == *backend/app/api/* ]]; then
    db_hits=$(grep -nE "\b(db|session)\.(add|commit|delete|refresh|query|merge|flush|rollback)\(" "$FILE" || true)
    if [ -n "$db_hits" ]; then
      fail_with_autofix "Rule B1: Router has direct DB session calls. Move to a service.

Violations:
$db_hits"
    fi

    # Rule B2: routers/ must not import from app.models (use schemas/services)
    model_imports=$(grep -nE "^from app\.models|^from \.\.models|^import app\.models" "$FILE" || true)
    if [ -n "$model_imports" ]; then
      fail_with_autofix "Rule B2: Router imports SQLAlchemy models directly. Route handlers should use Pydantic schemas (wire) + service-layer calls.

Violations:
$model_imports"
    fi
  fi

  # Rule B3: services/ should not import FastAPI's APIRouter or HTTPException
  # (services are framework-agnostic; raising domain errors, routers translate to HTTP)
  if [[ "$FILE" == *backend/app/services/* ]]; then
    fastapi_leak=$(grep -nE "^from fastapi import.*(APIRouter|Depends|Request|Response|HTTPException)|^from fastapi\.responses" "$FILE" || true)
    if [ -n "$fastapi_leak" ]; then
      fail_with_autofix "Rule B3: Service imports FastAPI HTTP types. Services should be HTTP-agnostic — raise domain exceptions; let routers translate to HTTP.

Violations:
$fastapi_leak"
    fi
  fi
fi

# ── FRONTEND RULES (TypeScript / React) ─────────────────────────────────────
if [[ "$FILE" == *.tsx || "$FILE" == *.ts ]]; then

  # Skip dedicated hooks/api dirs (legacy monolithic and domain-scoped) + config files.
  # Domain-scoped layout: lib/<domain>/hooks/ (e.g. lib/sheets/hooks, lib/docs/hooks).
  case "$FILE" in
    *frontend/lib/hooks/*|*frontend/lib/api/*|*frontend/lib/*/hooks/*|*frontend/lib/*/api/*|*tailwind.config.*|*next.config.*) exit 0 ;;
  esac

  # Rule F1: custom hooks must be defined under a lib/.../hooks/ silo, not
  # in component files. Allowed locations: frontend/lib/hooks/ (legacy),
  # frontend/lib/common/hooks/, frontend/lib/<APP>/hooks/.
  # Match: `function useX(`, `const useX = (`, `export function useX(`, `export const useX = (`
  if [[ "$FILE" == *frontend/* ]]; then
    custom_hooks=$(grep -nE "^[[:space:]]*(export[[:space:]]+)?(function|const)[[:space:]]+use[A-Z][a-zA-Z0-9]*[[:space:]]*[(=]" "$FILE" || true)
    if [ -n "$custom_hooks" ]; then
      fail_with_autofix "Rule F1: Custom hook defined outside an allowed hooks/ dir. Move it to frontend/lib/common/hooks/ (cross-app) or frontend/lib/<APP>/hooks/ (app-specific) so it's reusable + testable.

Violations:
$custom_hooks"
    fi

    # Rule F2: components must not call useSWR / useSWRMutation directly — use a typed hook
    swr_inline=$(grep -nE "\b(useSWR|useSWRMutation|useSWRImmutable)[[:space:]]*\(" "$FILE" || true)
    if [ -n "$swr_inline" ]; then
      fail_with_autofix "Rule F2: Component calls SWR directly. Wrap it in a typed hook under frontend/lib/common/hooks/ or frontend/lib/<APP>/hooks/.

Violations:
$swr_inline"
    fi
  fi
fi

exit 0

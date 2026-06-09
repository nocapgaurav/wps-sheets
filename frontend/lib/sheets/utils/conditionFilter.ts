/**
 * Pure "By Condition" filter evaluation — lives in the lib layer so BOTH the
 * row-hiding pipeline (`computeHiddenRows`) and the popover UI
 * (`HeaderFilterPopover/filterPredicates.ts`, which re-exports these) can use it
 * without a lib→component import. Mirrors rl_excel's per-row evaluation: numeric
 * vs string is auto-detected at match time; comparisons are case-insensitive.
 */

import type { ColumnConditionWire, ConditionOp } from "@/sheets/types/FilterState";

const BLANK = "(Blanks)";

/** Evaluate one value (display string) against a single operator clause. */
export function evalCondition(value: string, op: ConditionOp, v1: string, v2: string): boolean {
  const isBlank = value === BLANK || value === "";
  const num = Number(value);
  const valueIsNum = !isBlank && value.trim() !== "" && !Number.isNaN(num);
  const n1 = Number(v1);
  const n2 = Number(v2);
  const lc = value.toLowerCase();
  const q1 = v1.toLowerCase();

  switch (op) {
    case "eq":
      return valueIsNum && !Number.isNaN(n1) ? num === n1 : value === v1;
    case "neq":
      return valueIsNum && !Number.isNaN(n1) ? num !== n1 : value !== v1;
    case "gt":
      return valueIsNum && num > n1;
    case "gte":
      return valueIsNum && num >= n1;
    case "lt":
      return valueIsNum && num < n1;
    case "lte":
      return valueIsNum && num <= n1;
    case "between":
      return valueIsNum && num >= Math.min(n1, n2) && num <= Math.max(n1, n2);
    case "contains":
      return lc.includes(q1);
    case "not_contains":
      return !lc.includes(q1);
    case "begins":
      return lc.startsWith(q1);
    case "ends":
      return lc.endsWith(q1);
    default:
      return false;
  }
}

/** True when a clause is fully specified — an operator AND a value (both values
 *  for `between`). A blank value makes the clause a no-op (NOT a filter against
 *  0/""), which also drives the "no filter" / reopen-shows-None behavior. */
function clauseActive(op: ConditionOp | null, va: string, vb: string): boolean {
  if (op == null || va.trim() === "") return false;
  if (op === "between" && vb.trim() === "") return false;
  return true;
}

/** True when the column condition actually constrains anything. */
export function conditionIsActive(cond: ColumnConditionWire): boolean {
  return (
    clauseActive(cond.op1, cond.v1a, cond.v1b) ||
    clauseActive(cond.op2 ?? null, cond.v2a, cond.v2b)
  );
}

/** Evaluate a row's display value against a persisted two-clause condition.
 *  Inactive clauses are skipped; And/Or joins the active ones. */
export function evalColumnCondition(value: string, cond: ColumnConditionWire): boolean {
  const a1 = clauseActive(cond.op1, cond.v1a, cond.v1b);
  const a2 = clauseActive(cond.op2 ?? null, cond.v2a, cond.v2b);
  if (!a1 && !a2) return true; // nothing specified → matches everything
  const r1 = a1 ? evalCondition(value, cond.op1, cond.v1a, cond.v1b) : null;
  const r2 = a2 ? evalCondition(value, cond.op2 as ConditionOp, cond.v2a, cond.v2b) : null;
  if (r1 != null && r2 != null) return cond.joiner === "or" ? r1 || r2 : r1 && r2;
  return (r1 ?? r2) as boolean;
}

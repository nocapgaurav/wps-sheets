/**
 * Predicate helpers for the Data → Filter popover's "By Condition" and
 * "By Color" tabs. Both tabs ultimately produce an `allowedValues: string[]`
 * list that plugs straight into the existing value-based filter model
 * (`columnFilters: Map<col, allowedValues[]>` + computeHiddenRows) — no change
 * to the row-hiding pipeline is needed.
 */

import type { Cell } from "@/sheets/types/Cell";
import type { ConditionOp } from "@/sheets/types/FilterState";

export type { ConditionOp, CondJoiner } from "@/sheets/types/FilterState";
// Pure evaluation lives in the lib layer (shared with computeHiddenRows);
// re-exported here so existing popover imports keep working.
export {
  evalCondition,
  conditionIsActive,
  evalColumnCondition,
} from "@/sheets/utils/conditionFilter";

const BLANK = "(Blanks)";
export const NO_FILL = "__nofill__";

// ── By Condition ────────────────────────────────────────────────────────────

/**
 * WPS "By Condition" operator menu — grouped under Text / Number flyouts. The
 * operator's category only gates WHICH operators are offered; `evalCondition`
 * auto-detects numeric vs string at match time (rl_excel parity). Labels match
 * the reference screenshots verbatim (with the trailing "..." WPS shows).
 */
export const TEXT_CONDITION_OPS: { op: ConditionOp; label: string }[] = [
  { op: "eq", label: "Equals..." },
  { op: "neq", label: "Does Not Equal..." },
  { op: "begins", label: "Begins With..." },
  { op: "ends", label: "Ends With..." },
  { op: "contains", label: "Contains..." },
  { op: "not_contains", label: "Does Not Contain..." },
];

export const NUMBER_CONDITION_OPS: { op: ConditionOp; label: string }[] = [
  { op: "eq", label: "Equals..." },
  { op: "neq", label: "Does Not Equal..." },
  { op: "gt", label: "Greater Than..." },
  { op: "gte", label: "Equals Or Greater Than..." },
  { op: "lt", label: "Less Than..." },
  { op: "lte", label: "Equals Or Less Than..." },
  { op: "between", label: "Between..." },
];

/** Trigger label for a chosen operator (drops the trailing "..."). "None" when
 *  no operator is selected yet. */
export function conditionOpLabel(op: ConditionOp | null): string {
  if (op == null) return "None";
  const found =
    TEXT_CONDITION_OPS.find((o) => o.op === op) ??
    NUMBER_CONDITION_OPS.find((o) => o.op === op);
  return found ? found.label.replace(/\.\.\.$/, "") : "None";
}

export function opNeedsSecond(op: ConditionOp): boolean {
  return op === "between";
}

// ── By Color ──────────────────────────────────────────────────────────────

export interface ColorOption {
  /** Canonical key — a hex string, or NO_FILL for cells with no fill. */
  key: string;
  /** CSS color to render the swatch (transparent for no-fill). */
  swatch: string;
  count: number;
}

export interface ColumnColorInfo {
  fill: ColorOption[];
  font: ColorOption[];
  /** value → set of fill keys it appears with. */
  valuesByFill: Map<string, Set<string>>;
  /** value → set of font keys it appears with. */
  valuesByFont: Map<string, Set<string>>;
}

function colorKey(raw: string | null | undefined, noFillSentinel: string): { key: string; swatch: string } {
  if (!raw || raw.trim() === "") return { key: noFillSentinel, swatch: "transparent" };
  return { key: raw.toLowerCase(), swatch: raw };
}

/** Scan a column's data cells and bucket the fill / font colors present. */
export function extractColumnColors(
  cells: Cell[],
  columnIdx: number,
  rowRange: { startRow: number; endRow: number } | undefined,
  headerRow: number,
): ColumnColorInfo {
  const fillCounts = new Map<string, ColorOption>();
  const fontCounts = new Map<string, ColorOption>();
  const valuesByFill = new Map<string, Set<string>>();
  const valuesByFont = new Map<string, Set<string>>();

  for (const c of cells) {
    if (c.col !== columnIdx) continue;
    if (c.row === headerRow) continue;
    if (rowRange && (c.row < rowRange.startRow || c.row > rowRange.endRow)) continue;
    const raw = c.computed_value ?? c.value;
    const value = raw == null || raw === "" ? BLANK : String(raw);

    const fill = colorKey(c.format?.fill_color, NO_FILL);
    const font = colorKey(c.format?.text_color, NO_FILL);

    const bump = (m: Map<string, ColorOption>, ck: { key: string; swatch: string }) => {
      const existing = m.get(ck.key);
      if (existing) existing.count += 1;
      else m.set(ck.key, { key: ck.key, swatch: ck.swatch, count: 1 });
    };
    bump(fillCounts, fill);
    bump(fontCounts, font);
    if (!valuesByFill.has(value)) valuesByFill.set(value, new Set());
    valuesByFill.get(value)!.add(fill.key);
    if (!valuesByFont.has(value)) valuesByFont.set(value, new Set());
    valuesByFont.get(value)!.add(font.key);
  }

  // Sort: real colors first, no-fill last.
  const order = (arr: ColorOption[]) =>
    arr.sort((a, b) => (a.key === NO_FILL ? 1 : b.key === NO_FILL ? -1 : a.key.localeCompare(b.key)));

  return {
    fill: order([...fillCounts.values()]),
    font: order([...fontCounts.values()]),
    valuesByFill,
    valuesByFont,
  };
}

/** Filter a value list down to the values that satisfy a single "By Condition"
 *  clause. Kept as a thin wrapper around `evalCondition` for test parity —
 *  the live code path now evaluates conditions per-row at hide-time
 *  (`computeHiddenRows` + `evalColumnCondition`), but this helper preserves
 *  the older value-list shape that `filterPipeline.test.ts` exercises. */
export function conditionAllowedValues(
  values: string[],
  op: ConditionOp,
  v1: string,
  v2: string,
): string[] {
  // Local import to avoid pulling the heavier conditionFilter util into
  // every consumer of filterPredicates.
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const { evalCondition } = require("@/sheets/utils/conditionFilter") as {
    evalCondition: (v: string, op: ConditionOp, a: string, b: string) => boolean;
  };
  return values.filter((v) => evalCondition(v, op, v1, v2));
}

/** Values whose cell uses one of the selected fill/font color keys. */
export function colorAllowedValues(
  valuesByColor: Map<string, Set<string>>,
  selectedKeys: Set<string>,
): string[] {
  const out: string[] = [];
  for (const [value, keys] of valuesByColor) {
    for (const k of keys) {
      if (selectedKeys.has(k)) {
        out.push(value);
        break;
      }
    }
  }
  return out;
}

// ── Search-box keyword matching ──────────────────────────────────────────────

/**
 * Keyword-matching strategy for the By-Item search box. Mirrors the WPS
 * "search methods" dropdown:
 *  - "all"    → value must contain every space-separated keyword
 *  - "any"    → value must contain at least one keyword (WPS default)
 *  - "entire" → value must contain the full query string verbatim
 */
export type SearchMode = "all" | "any" | "entire";

export const SEARCH_MODE_OPTIONS: { mode: SearchMode; label: string }[] = [
  { mode: "all", label: "Search for Content Containing All Keywords" },
  { mode: "any", label: "Search for Content Containing Any Keyword" },
  { mode: "entire", label: "Search for Content Containing the Entire String" },
];

export function matchesSearch(value: string, query: string, mode: SearchMode): boolean {
  const q = query.trim().toLowerCase();
  if (q === "") return true;
  const v = value.toLowerCase();
  if (mode === "entire") return v.includes(q);
  const terms = q.split(/\s+/).filter(Boolean);
  if (terms.length === 0) return true;
  return mode === "all" ? terms.every((t) => v.includes(t)) : terms.some((t) => v.includes(t));
}

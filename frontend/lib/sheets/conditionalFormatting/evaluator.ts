/**
 * Client-side conditional formatting evaluation engine.
 *
 * `evaluateRules(rules, cells)` returns a `${row}:${col}` → overlay map that
 * the grid layers onto each cell's base format. Rules apply in priority order
 * (lower number wins); `stop_if_true` halts lower-priority rules for a cell.
 *
 * Adapted from rl_ms_excel_scratch/lib/conditionalFormatting/evaluator.ts,
 * re-shaped for rl_wps's 1-based `Cell` wire type. Visual rule types
 * (colorScale/dataBar/iconSet) live in ./visualEvaluators.
 */

import type { Cell } from "@/sheets/types/Cell";
import type { CellData, RangeBounds } from "./cellAccess";
import {
  buildCellData,
  collectNumeric,
  displayValue,
  isBlank,
  isError,
  iterateRange,
  numericValue,
  parseA1Range,
  resolveNumericOperand,
} from "./cellAccess";
import {
  evaluateColorScale,
  evaluateDataBar,
  evaluateIconSet,
} from "./visualEvaluators";
import { evaluateFormulaForCell, type CellValueGetter } from "./formulaEval";
import type {
  CFOverlayMap,
  ConditionalFormatStyle,
  ConditionalFormattingRule,
} from "./types";
import { cfCellKey } from "./types";

/** Evaluate all enabled rules against the viewport cells. */
export function evaluateRules(
  rules: ConditionalFormattingRule[],
  cells: Cell[],
): CFOverlayMap {
  const data = buildCellData(cells);
  const result: CFOverlayMap = new Map();
  const stopped = new Set<string>();

  const sorted = rules
    .filter((r) => r.enabled)
    .sort((a, b) => a.priority - b.priority);

  for (const rule of sorted) {
    const segments = rule.ranges.split(",").map((s) => s.trim()).filter(Boolean);
    const bounds: RangeBounds[] = [];
    for (const seg of segments) {
      const r = parseA1Range(seg);
      if (r) bounds.push(r);
    }
    if (bounds.length === 0) continue;

    const matched: string[] = [];
    for (const b of bounds) {
      matched.push(...evaluateRule(rule, b, data, stopped, result));
    }

    for (const key of matched) {
      if (stopped.has(key)) continue;
      mergeStyle(result, key, rule.format_style);
      if (rule.stop_if_true) stopped.add(key);
    }
  }

  return result;
}

/** First-write-wins merge for the flat format keys (visual keys set directly). */
function mergeStyle(result: CFOverlayMap, key: string, style: ConditionalFormatStyle): void {
  const existing = result.get(key);
  if (!existing) {
    result.set(key, { ...style });
    return;
  }
  if (style.bg && !existing.bg) existing.bg = style.bg;
  if (style.fc && !existing.fc) existing.fc = style.fc;
  if (style.bl != null && existing.bl == null) existing.bl = style.bl;
  if (style.it != null && existing.it == null) existing.it = style.it;
  if (style.ul != null && existing.ul == null) existing.ul = style.ul;
  if (style.cl != null && existing.cl == null) existing.cl = style.cl;
}

/** Dispatch one rule; returns matched keys for fill/text rules. */
function evaluateRule(
  rule: ConditionalFormattingRule,
  bounds: RangeBounds,
  data: CellData,
  stopped: Set<string>,
  result: CFOverlayMap,
): string[] {
  switch (rule.rule_type) {
    case "cellIs":
      return evaluateCellIs(rule, bounds, data, stopped);
    case "top10":
      return evaluateTop10(bounds, data, stopped, rule.operator, rule.values);
    case "aboveAverage":
      return evaluateAboveAverage(bounds, data, stopped, rule.operator);
    case "colorScale":
      evaluateColorScale(bounds, data, stopped, rule.values, result);
      return cellsTouchedByVisualRule(bounds, data, stopped);
    case "dataBar":
      evaluateDataBar(bounds, data, stopped, rule.values, result);
      return cellsTouchedByVisualRule(bounds, data, stopped);
    case "iconSet":
      evaluateIconSet(bounds, data, stopped, rule.values, result);
      return cellsTouchedByVisualRule(bounds, data, stopped);
    case "formula":
      return evaluateFormulaRule(bounds, data, stopped, rule.values);
    default:
      return [];
  }
}

/** Visual rules (colorScale/dataBar/iconSet) style every numeric, non-blank,
 *  non-stopped cell in the range. Return those keys so the caller can honor
 *  stop_if_true (visual evaluators themselves return void). */
function cellsTouchedByVisualRule(
  bounds: RangeBounds,
  data: CellData,
  stopped: Set<string>,
): string[] {
  const touched: string[] = [];
  for (const [key, cell] of iterateRange(bounds, data, stopped)) {
    if (isBlank(cell) || isError(cell)) continue;
    if (numericValue(cell) === null) continue;
    touched.push(key);
  }
  return touched;
}

/** Typed cell-value getter for the formula evaluator (prefers computed_value). */
function makeGetter(data: CellData): CellValueGetter {
  return (row, col) => {
    const cell = data.get(cfCellKey(row, col));
    if (!cell) return null;
    const v = cell.computed_value ?? cell.value;
    if (v === null || v === undefined) return null;
    if (typeof v === "number" || typeof v === "boolean") return v;
    const n = Number(v);
    return !Number.isNaN(n) && String(v).trim() !== "" ? n : String(v);
  };
}

/** Custom Formula: format each cell where the per-cell formula is truthy. */
function evaluateFormulaRule(
  bounds: RangeBounds, data: CellData, stopped: Set<string>, values: string[] | null,
): string[] {
  const formula = values?.[0];
  if (!formula || !formula.startsWith("=")) return [];
  const get = makeGetter(data);
  const out: string[] = [];
  for (const [key] of iterateRange(bounds, data, stopped)) {
    const [r, c] = key.split(":").map(Number);
    if (evaluateFormulaForCell(formula, bounds.r1, bounds.c1, r, c, get)) out.push(key);
  }
  return out;
}

// ── cellIs (Highlight Cell Rules) ────────────────────────────────────────────

function evaluateCellIs(
  rule: ConditionalFormattingRule,
  bounds: RangeBounds,
  data: CellData,
  stopped: Set<string>,
): string[] {
  const v = rule.values;
  switch (rule.operator) {
    case "greaterThan": return compare(bounds, data, stopped, v, "gt");
    case "lessThan": return compare(bounds, data, stopped, v, "lt");
    case "greaterThanOrEqual": return compare(bounds, data, stopped, v, "gte");
    case "lessThanOrEqual": return compare(bounds, data, stopped, v, "lte");
    case "between": return between(bounds, data, stopped, v, false);
    case "notBetween": return between(bounds, data, stopped, v, true);
    case "equalTo": return equalTo(bounds, data, stopped, v, false);
    case "notEqualTo": return equalTo(bounds, data, stopped, v, true);
    case "textContains": return textMatch(bounds, data, stopped, v, "contains");
    case "textNotContains": return textMatch(bounds, data, stopped, v, "notContains");
    case "textBeginsWith": return textMatch(bounds, data, stopped, v, "beginsWith");
    case "textEndsWith": return textMatch(bounds, data, stopped, v, "endsWith");
    case "duplicateValues": return duplicates(bounds, data, stopped, "duplicate");
    case "uniqueValues": return duplicates(bounds, data, stopped, "unique");
    case "blanks": return blanksErrors(bounds, data, stopped, "blanks");
    case "noBlanks": return blanksErrors(bounds, data, stopped, "noBlanks");
    case "errors": return blanksErrors(bounds, data, stopped, "errors");
    case "noErrors": return blanksErrors(bounds, data, stopped, "noErrors");
    case "dateOccurring": return dateOccurring(bounds, data, stopped, v);
    default: return [];
  }
}

type Cmp = "gt" | "lt" | "gte" | "lte";

function compare(
  bounds: RangeBounds, data: CellData, stopped: Set<string>, values: string[] | null, op: Cmp,
): string[] {
  if (!values || values.length < 1) return [];
  const t = resolveNumericOperand(values[0]);
  if (t === null) return [];
  const out: string[] = [];
  for (const [key, cell] of iterateRange(bounds, data, stopped)) {
    const n = numericValue(cell);
    if (n === null) continue;
    if ((op === "gt" && n > t) || (op === "lt" && n < t) || (op === "gte" && n >= t) || (op === "lte" && n <= t)) {
      out.push(key);
    }
  }
  return out;
}

function between(
  bounds: RangeBounds, data: CellData, stopped: Set<string>, values: string[] | null, negate: boolean,
): string[] {
  if (!values || values.length < 2) return [];
  const lo = resolveNumericOperand(values[0]);
  const hi = resolveNumericOperand(values[1]);
  if (lo === null || hi === null) return [];
  const min = Math.min(lo, hi);
  const max = Math.max(lo, hi);
  const out: string[] = [];
  for (const [key, cell] of iterateRange(bounds, data, stopped)) {
    const n = numericValue(cell);
    if (n === null) continue;
    const inside = n >= min && n <= max;
    if (negate ? !inside : inside) out.push(key);
  }
  return out;
}

function equalTo(
  bounds: RangeBounds, data: CellData, stopped: Set<string>, values: string[] | null, negate: boolean,
): string[] {
  if (!values || values.length < 1 || !values[0]) return [];
  const target = values[0];
  const targetNum = resolveNumericOperand(target);
  const out: string[] = [];
  for (const [key, cell] of iterateRange(bounds, data, stopped)) {
    if (isBlank(cell)) continue;
    let eq: boolean;
    if (targetNum !== null) {
      const n = numericValue(cell);
      eq = n !== null && n === targetNum;
    } else {
      eq = displayValue(cell).toLowerCase() === target.toLowerCase();
    }
    if (negate ? !eq : eq) out.push(key);
  }
  return out;
}

type TextMode = "contains" | "notContains" | "beginsWith" | "endsWith";

function textMatch(
  bounds: RangeBounds, data: CellData, stopped: Set<string>, values: string[] | null, mode: TextMode,
): string[] {
  if (!values || values.length < 1 || !values[0]) return [];
  const needle = values[0].toLowerCase();
  const out: string[] = [];
  for (const [key, cell] of iterateRange(bounds, data, stopped)) {
    const display = displayValue(cell);
    if (!display && mode !== "notContains") continue;
    const lower = display.toLowerCase();
    let match = false;
    if (mode === "contains") match = lower.includes(needle);
    else if (mode === "notContains") match = !lower.includes(needle);
    else if (mode === "beginsWith") match = lower.startsWith(needle);
    else if (mode === "endsWith") match = lower.endsWith(needle);
    if (match) out.push(key);
  }
  return out;
}

function duplicates(
  bounds: RangeBounds, data: CellData, stopped: Set<string>, mode: "duplicate" | "unique",
): string[] {
  const counts = new Map<string, number>();
  const keyVal = new Map<string, string>();
  for (const [key, cell] of iterateRange(bounds, data, stopped)) {
    const raw = displayValue(cell);
    if (!raw) continue;
    const norm = raw.toLowerCase();
    keyVal.set(key, norm);
    counts.set(norm, (counts.get(norm) ?? 0) + 1);
  }
  const out: string[] = [];
  for (const [key, norm] of keyVal) {
    const c = counts.get(norm) ?? 0;
    if ((mode === "duplicate" && c > 1) || (mode === "unique" && c === 1)) out.push(key);
  }
  return out;
}

function blanksErrors(
  bounds: RangeBounds, data: CellData, stopped: Set<string>,
  mode: "blanks" | "noBlanks" | "errors" | "noErrors",
): string[] {
  const out: string[] = [];
  for (const [key, cell] of iterateRange(bounds, data, stopped)) {
    const blank = isBlank(cell);
    const err = isError(cell);
    let match = false;
    if (mode === "blanks") match = blank;
    else if (mode === "noBlanks") match = !blank;
    else if (mode === "errors") match = err;
    else if (mode === "noErrors") match = !err;
    if (match) out.push(key);
  }
  return out;
}

// ── Top/Bottom + Average ─────────────────────────────────────────────────────

function evaluateTop10(
  bounds: RangeBounds, data: CellData, stopped: Set<string>,
  operator: string | null, values: string[] | null,
): string[] {
  if (!values || values.length < 2) return [];
  const n = parseInt(values[0], 10);
  if (Number.isNaN(n) || n <= 0) return [];
  const isTop = operator === "top";
  const { cells } = collectNumeric(bounds, data, stopped);
  if (cells.length === 0) return [];

  cells.sort((a, b) => (isTop ? b.value - a.value : a.value - b.value));
  const count = values[1] === "percent"
    ? Math.max(1, Math.floor((cells.length * n) / 100))
    : Math.min(n, cells.length);
  const threshold = cells[Math.min(count - 1, cells.length - 1)].value;

  return cells
    .filter(({ value }) => (isTop ? value >= threshold : value <= threshold))
    .map(({ key }) => key);
}

function evaluateAboveAverage(
  bounds: RangeBounds, data: CellData, stopped: Set<string>, operator: string | null,
): string[] {
  const { cells } = collectNumeric(bounds, data, stopped);
  if (cells.length === 0) return [];
  const avg = cells.reduce((s, c) => s + c.value, 0) / cells.length;
  return cells
    .filter(({ value }) => {
      switch (operator) {
        case "below": return value < avg;
        case "equalOrAbove": return value >= avg;
        case "equalOrBelow": return value <= avg;
        case "above":
        default: return value > avg;
      }
    })
    .map(({ key }) => key);
}

// ── Date occurring ───────────────────────────────────────────────────────────

function dateOccurring(
  bounds: RangeBounds, data: CellData, stopped: Set<string>, values: string[] | null,
): string[] {
  if (!values || values.length < 1) return [];
  const range = dateBounds(values[0]);
  if (!range) return [];
  const out: string[] = [];
  for (const [key, cell] of iterateRange(bounds, data, stopped)) {
    if (isBlank(cell)) continue;
    const d = parseCellDate(cell);
    if (d && d >= range.start && d <= range.end) out.push(key);
  }
  return out;
}

/** Parse a cell into a midnight-normalized Date (string dates + Excel serials). */
function parseCellDate(cell: Cell | undefined): Date | null {
  if (!cell) return null;
  const v = cell.computed_value ?? cell.value;
  if (typeof v === "number") {
    if (v < 1 || v >= 2958466) return null;
    // Excel serial → JS date (epoch 1899-12-30, accounts for the 1900 leap bug).
    const ms = (v - 25569) * 86400000;
    const d = new Date(ms);
    return new Date(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate());
  }
  if (typeof v === "string") {
    const d = new Date(v);
    if (Number.isNaN(d.getTime())) return null;
    return new Date(d.getFullYear(), d.getMonth(), d.getDate());
  }
  return null;
}

function addDays(date: Date, days: number): Date {
  const d = new Date(date);
  d.setDate(d.getDate() + days);
  return d;
}
function endOfDay(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate(), 23, 59, 59, 999);
}
function startOfWeek(date: Date): Date {
  const d = new Date(date);
  d.setDate(d.getDate() - d.getDay());
  return d;
}

function dateBounds(period: string): { start: Date; end: Date } | null {
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  switch (period) {
    case "today": return { start: today, end: endOfDay(today) };
    case "yesterday": return { start: addDays(today, -1), end: endOfDay(addDays(today, -1)) };
    case "tomorrow": return { start: addDays(today, 1), end: endOfDay(addDays(today, 1)) };
    case "last7Days": return { start: addDays(today, -6), end: endOfDay(today) };
    case "lastWeek": {
      const ws = startOfWeek(addDays(today, -7));
      return { start: ws, end: endOfDay(addDays(ws, 6)) };
    }
    case "thisWeek": {
      const ws = startOfWeek(today);
      return { start: ws, end: endOfDay(addDays(ws, 6)) };
    }
    case "nextWeek": {
      const ws = startOfWeek(addDays(today, 7));
      return { start: ws, end: endOfDay(addDays(ws, 6)) };
    }
    case "lastMonth":
      return {
        start: new Date(today.getFullYear(), today.getMonth() - 1, 1),
        end: endOfDay(new Date(today.getFullYear(), today.getMonth(), 0)),
      };
    case "thisMonth":
      return {
        start: new Date(today.getFullYear(), today.getMonth(), 1),
        end: endOfDay(new Date(today.getFullYear(), today.getMonth() + 1, 0)),
      };
    case "nextMonth":
      return {
        start: new Date(today.getFullYear(), today.getMonth() + 1, 1),
        end: endOfDay(new Date(today.getFullYear(), today.getMonth() + 2, 0)),
      };
    default: return null;
  }
}

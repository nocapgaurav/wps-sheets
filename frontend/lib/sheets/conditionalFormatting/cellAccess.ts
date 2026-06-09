/**
 * Cell-access helpers bridging rl_wps's `Cell` wire shape to the conditional
 * formatting engine. rl_wps cells are 1-based {row,col} with a `computed_value`
 * (server-evaluated) that we prefer over the raw `value`.
 */

import type { Cell } from "@/sheets/types/Cell";
import { cfCellKey } from "./types";

/** Range bounds (1-based, inclusive) — matches a1ToRange's {r1,c1,r2,c2}. */
export interface RangeBounds {
  r1: number;
  c1: number;
  r2: number;
  c2: number;
}

export type CellData = Map<string, Cell>;

/** "A" → 1, "B" → 2, … "AA" → 27. */
function letterToColIndex(letters: string): number {
  let n = 0;
  for (const ch of letters) n = n * 26 + (ch.charCodeAt(0) - 64);
  return n;
}

// Grid bounds for whole-column / whole-row ranges (match CellGrid's workspace).
const GRID_MAX_ROW = 1000;
const GRID_MAX_COL = 52;

/**
 * Parse an A1 range into 1-based inclusive bounds, or null if malformed.
 * Supports cell refs ("A1", "A1:B10", "$A$1:$B$10"), whole-column ("E:E",
 * "B:D"), whole-row ("2:31") and sheet-qualified ("Sheet1!E2:E31",
 * "'My Sheet'!A1:B2") ranges. Rejects row 0 (rows are 1-based).
 */
export function parseA1Range(a1: string): RangeBounds | null {
  let clean = a1.replace(/\$/g, "").trim();
  if (!clean) return null;
  // Strip a leading sheet qualifier ("Sheet1!" / "'My Sheet'!"). A CF
  // "Applies To" reference is always within the rule's own sheet, so we
  // resolve the range and ignore the sheet name (matches WPS/Excel).
  const bang = clean.lastIndexOf("!");
  if (bang >= 0) clean = clean.slice(bang + 1).trim();
  clean = clean.toUpperCase();
  if (!clean) return null;
  const cell = (s: string): { row: number; col: number } | null => {
    const m = /^([A-Z]+)(\d+)$/.exec(s.trim());
    if (!m) return null;
    const row = parseInt(m[2], 10);
    if (row < 1) return null; // CF-006/030: rows are 1-based
    return { col: letterToColIndex(m[1]), row };
  };
  const parts = clean.split(":");

  // Whole-column range: "E:E" / "B:D" (letters only on both sides).
  if (parts.length === 2 && /^[A-Z]+$/.test(parts[0].trim()) && /^[A-Z]+$/.test(parts[1].trim())) {
    const c1 = letterToColIndex(parts[0].trim());
    const c2 = letterToColIndex(parts[1].trim());
    return { r1: 1, r2: GRID_MAX_ROW, c1: Math.min(c1, c2), c2: Math.max(c1, c2) };
  }
  // Whole-row range: "2:31" (digits only on both sides).
  if (parts.length === 2 && /^\d+$/.test(parts[0].trim()) && /^\d+$/.test(parts[1].trim())) {
    const r1 = parseInt(parts[0].trim(), 10);
    const r2 = parseInt(parts[1].trim(), 10);
    if (r1 < 1 || r2 < 1) return null;
    return { r1: Math.min(r1, r2), r2: Math.max(r1, r2), c1: 1, c2: GRID_MAX_COL };
  }

  const a = cell(parts[0]);
  if (!a) return null;
  const b = parts[1] ? cell(parts[1]) : a;
  if (!b) return null;
  return {
    r1: Math.min(a.row, b.row),
    c1: Math.min(a.col, b.col),
    r2: Math.max(a.row, b.row),
    c2: Math.max(a.col, b.col),
  };
}

/** Build a `${row}:${col}` → Cell lookup from the viewport cell array. */
export function buildCellData(cells: Cell[]): CellData {
  const map: CellData = new Map();
  for (const c of cells) map.set(cfCellKey(c.row, c.col), c);
  return map;
}

/** Best display value: server `computed_value` falls back to raw `value`. */
export function displayValue(cell: Cell | undefined): string {
  if (!cell) return "";
  const v = cell.computed_value ?? cell.value;
  return v === null || v === undefined ? "" : String(v);
}

/**
 * ONE numeric-coercion policy shared by cell values and rule operands (so the
 * report's competing cases stay consistent — CF-036/037/038 vs CF-041/042):
 *   • Strips a leading currency symbol ($ € £ ¥) and thousands commas, and a
 *     single trailing % (÷100) — so "$999"→999, "1,000"→1000, "32%"→0.32.
 *   • Rejects scientific notation text ("1e3") and leading-zero integers
 *     ("001") so they stay TEXT, matching spreadsheet "stored as text" intent.
 * Returns null when the string is not a clean formatted number.
 */
export function parseNumericLike(raw: string): number | null {
  let s = raw.trim();
  if (s === "") return null;
  let percent = false;
  if (s.endsWith("%")) {
    percent = true;
    s = s.slice(0, -1).trim();
  }
  // Strip a single leading currency symbol + thousands commas.
  s = s.replace(/^[$€£¥]\s?/, "").replace(/,/g, "");
  // Plain decimal only — no exponent, no leading-zero integer (e.g. "001").
  if (!/^-?(0|[1-9]\d*)(\.\d+)?$/.test(s)) return null;
  const n = Number(s);
  if (Number.isNaN(n)) return null;
  return percent ? n / 100 : n;
}

/** Numeric value of a cell, or null if non-numeric. */
export function numericValue(cell: Cell | undefined): number | null {
  if (!cell) return null;
  const v = cell.computed_value ?? cell.value;
  if (typeof v === "number") return v;
  if (typeof v === "boolean") return null;
  if (typeof v === "string") return parseNumericLike(v);
  return null;
}

export function isBlank(cell: Cell | undefined): boolean {
  if (!cell) return true;
  const v = cell.computed_value ?? cell.value;
  return v === null || v === undefined || v === "";
}

export function isError(cell: Cell | undefined): boolean {
  if (!cell) return false;
  if (cell.data_type === "error") return true;
  const v = cell.computed_value ?? cell.value;
  return typeof v === "string" && v.startsWith("#");
}

/**
 * Iterate cells within range bounds, skipping already-stopped keys.
 * Yields [key, cell|undefined] for every coordinate (empty cells included).
 */
export function* iterateRange(
  bounds: RangeBounds,
  data: CellData,
  stopped: Set<string>,
): Generator<[string, Cell | undefined]> {
  for (let row = bounds.r1; row <= bounds.r2; row++) {
    for (let col = bounds.c1; col <= bounds.c2; col++) {
      const key = cfCellKey(row, col);
      if (stopped.has(key)) continue;
      yield [key, data.get(key)];
    }
  }
}

/** Collect numeric cells in a range with their keys + value range. */
export function collectNumeric(
  bounds: RangeBounds,
  data: CellData,
  stopped: Set<string>,
): { cells: Array<{ key: string; value: number }>; min: number; max: number } {
  const out: Array<{ key: string; value: number }> = [];
  let min = Infinity;
  let max = -Infinity;
  for (const [key, cell] of iterateRange(bounds, data, stopped)) {
    const n = numericValue(cell);
    if (n !== null) {
      out.push({ key, value: n });
      if (n < min) min = n;
      if (n > max) max = n;
    }
  }
  return { cells: out, min, max };
}

/**
 * Resolve a user-entered comparison value to a number, using the SAME policy as
 * cell values (so "$500"/"1,000"/"32%" operands compare consistently). `=…`
 * formula operands remain unsupported (return null).
 */
export function resolveNumericOperand(value: string): number | null {
  return parseNumericLike(value);
}

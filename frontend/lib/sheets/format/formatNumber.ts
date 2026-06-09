// Number-format renderer for the cell canvas.
//
// Mirrors how rl_excel "acts in the canvas": a value + a number format →
// the displayed string. Percentage multiplies by 100 and appends "%";
// decimal places are inserted BEFORE the "%" suffix. Increase/Decrease
// Decimal bump a single integer count (suffix-aware), exactly like
// rl_excel's adjustDecimalPlaces — never naive string surgery on the suffix.
//
// We keep rl_wps's storage shape (number_format name + number_format_pattern
// string); the decimal count lives encoded in the pattern ("0.00", "0.00%").
// Only number / percentage are rendered here — currency / date / accounting
// keep their existing raw rendering (out of scope).

import { formatCellDisplay } from "@/sheets/utils/formatCellDisplay";
import { formatCellValue } from "@/sheets/utils/formatCellValue";

// WPS allows many decimal places (the reference shows 12+); cap generously.
export const MAX_DECIMALS = 20;

// Excel/WPS "General" format switches to scientific notation once the integer
// part exceeds 11 digits (e.g. 12345678901234500000 → 1.23457E+19).
const SCIENTIFIC_INT_DIGITS = 12;

/** Count digits in the integer part of a numeric value or numeric string. */
function integerDigitCount(value: unknown): number {
  if (typeof value === "number") {
    if (!Number.isFinite(value)) return 0;
    return Math.floor(Math.abs(value)).toString().length;
  }
  if (typeof value === "string") {
    const trimmed = value.trim();
    if (!/^-?\d+(?:\.\d+)?(?:[eE][+-]?\d+)?$/.test(trimmed)) return 0;
    const intPart = trimmed.replace(/^-/, "").split(".")[0].split(/[eE]/)[0];
    return intPart.length;
  }
  return 0;
}

/** Render a numeric value in Excel-style scientific notation (e.g. "1.23457E+19"). */
function toScientificDisplay(value: unknown): string | null {
  const n =
    typeof value === "number" ? value : Number(String(value).trim());
  if (!Number.isFinite(n)) return null;
  return n
    .toExponential(5)
    .replace("e", "E")
    .replace(/E\+(\d)$/, "E+0$1")
    .replace(/E-(\d)$/, "E-0$1");
}

/** Minimal structural format shape (works for CellFormat and CF overlays). */
export interface NumberFormatLike {
  number_format?: string | null;
  number_format_pattern?: string | null;
}

export interface ParsedNumberPattern {
  percent: boolean;
  grouping: boolean;
  decimals: number;
}

/** Read style flags + decimal count out of an Excel-style pattern string. */
export function parseNumberPattern(pattern: string): ParsedNumberPattern {
  const percent = pattern.includes("%");
  const grouping = pattern.includes(",");
  let decimals = 0;
  const dot = pattern.indexOf(".");
  if (dot >= 0) {
    for (let i = dot + 1; i < pattern.length; i++) {
      const ch = pattern[i];
      if (ch === "0" || ch === "#") decimals++;
      else break;
    }
  }
  return { percent, grouping, decimals };
}

function toNumber(value: unknown): number | null {
  if (typeof value === "number") return Number.isFinite(value) ? value : null;
  if (typeof value === "string" && value.trim() !== "") {
    const n = Number(value);
    return Number.isFinite(n) ? n : null;
  }
  return null;
}

/** Decimal places present in a raw numeric value — used when adjusting from
 *  a General cell (rl_excel infers the starting count from the value). */
export function decimalsOfValue(value: unknown): number {
  const n = toNumber(value);
  if (n === null) return 0;
  const s = Math.abs(n).toString();
  const dot = s.indexOf(".");
  return dot === -1 ? 0 : s.length - dot - 1;
}

/** Build an Excel-style pattern from style flags + decimal count. */
export function buildNumberPattern(opts: {
  percent: boolean;
  grouping: boolean;
  decimals: number;
}): string {
  const intPart = opts.grouping ? "#,##0" : "0";
  const decPart = opts.decimals > 0 ? `.${"0".repeat(opts.decimals)}` : "";
  return `${intPart}${decPart}${opts.percent ? "%" : ""}`;
}

/** Map style flags → the named number_format key the backend stores.
 *  Grouping is carried by the pattern ("#,##0"), so grouped numbers are still
 *  the "number" key (there is no separate "comma" key in this schema). */
export function numberFormatKeyFor(opts: {
  percent: boolean;
}): "percentage" | "number" {
  return opts.percent ? "percentage" : "number";
}

/** value + format → display string for the canvas. */
export function formatNumberDisplay(
  value: unknown,
  format: NumberFormatLike | null | undefined,
): string {
  const nf = format?.number_format ?? null;
  const pattern = format?.number_format_pattern ?? "";

  // Date / time are not numeric — delegate to the date-aware formatter so the
  // pattern (e.g. "yyyy/m/d") is applied instead of leaking the raw ISO value
  // ("2011-02-26") with dashes onto the canvas.
  if (nf === "date" || nf === "time") {
    return formatCellValue(value as string | number | boolean | null, nf, pattern);
  }

  const num = toNumber(value);
  if (num === null) return formatCellDisplay(value);

  const isPercent = nf === "percentage" || pattern.includes("%");
  const isPlainNumber = nf === "number" || (!nf && pattern !== "" && !isPercent);

  // number / percentage are handled by the Intl branch below; the rest are
  // handled here.
  if (!isPercent && !isPlainNumber) {
    // Currency / Accounting / Scientific / Fraction have dedicated Excel-style
    // rendering — delegate to the shared formatter so the grid shows
    // "$2,345,678.00", "$ (1,234.00)", "2.35e+6", "1 1/2", etc. instead of the
    // raw value. (The column auto-fit measures via this SAME function, so the
    // column now grows to fit the formatted string.)
    if (
      nf === "currency" ||
      nf === "accounting" ||
      nf === "scientific" ||
      nf === "fraction" ||
      nf === "custom" ||
      nf === "special"
    ) {
      return formatCellValue(value as string | number | boolean | null, nf, pattern || null);
    }
    // Excel parity: long integers in **General** format auto-switch to
    // scientific notation. Gated to unset-or-"general" formats only.
    const isGeneral = !nf || nf === "general";
    if (isGeneral && integerDigitCount(value) >= SCIENTIFIC_INT_DIGITS) {
      const sci = toScientificDisplay(value);
      if (sci !== null) return sci;
    }
    return formatCellDisplay(value);
  }

  let decimals: number;
  let grouping: boolean;
  if (pattern) {
    const p = parseNumberPattern(pattern);
    decimals = p.decimals;
    grouping = p.grouping;
  } else {
    decimals = isPercent ? 2 : 0;
    grouping = false;
  }
  decimals = Math.max(0, Math.min(MAX_DECIMALS, decimals));

  return new Intl.NumberFormat("en-US", {
    style: isPercent ? "percent" : "decimal",
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
    useGrouping: grouping,
  }).format(num);
}

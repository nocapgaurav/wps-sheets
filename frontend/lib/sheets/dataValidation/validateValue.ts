/**
 * validateValue.ts — cell-value enforcement for Data Validation rules.
 *
 * Behaviour ported from rl_ms_excel
 * (frontend/hooks/workbook/validationOperations.ts → validateCellValue) and
 * adapted to this app's wire types + snake_case operator names. Supports every
 * WPS/Excel "Allow" condition: any, whole, decimal, list, date, time,
 * text_length, and custom (formula — see note below).
 *
 * Pure + headless-testable: the only outside dependency is an optional
 * `resolveRef` that turns a single-cell A1 reference ("A1", "$B$2") in a
 * formula1/formula2 operand into that cell's display string. Pass it from the
 * grid so operands like formula1="A1" compare against live cell values.
 */

import type {
  DataValidation,
  DataValidationAllowType,
  DataValidationOperator,
} from "@/sheets/types/DataValidation";

/** Resolve a single-cell A1 ref to its display value, or null if not a ref. */
export type DVRefResolver = (ref: string) => string | null;

const CELL_REF_RE = /^\$?[A-Za-z]{1,3}\$?\d+$/;

// ── numeric / date / time parsers (mirrors ms_excel) ────────────────────────

function parseNum(v: string): number | null {
  const t = v.trim();
  if (t === "" || !/^-?(\d+\.?\d*|\.\d+)$/.test(t)) return null;
  const n = Number(t);
  return Number.isNaN(n) ? null : n;
}

/**
 * Date string → epoch ms (null if invalid). Accepts the forms that flow through
 * this app, with `/` or `-` separators:
 *   • year-first  "YYYY/M/D" / "YYYY-M-D"  ← this app's normalised cell form
 *                                            (normalizeDateInput emits yyyy/m/d)
 *   • month-first "M/D/YYYY" / "M-D-YYYY"
 * A 4-digit segment disambiguates year position; otherwise we reject (ambiguous
 * 2-digit years are normalised to 4 digits before they reach validation).
 */
export function parseDateValue(input: string): number | null {
  const m = input.trim().match(/^(\d{1,4})[/-](\d{1,2})[/-](\d{1,4})$/);
  if (!m) return null;
  let y: number, mo: number, d: number;
  if (m[1].length === 4) {
    y = +m[1]; mo = +m[2]; d = +m[3]; // year-first
  } else if (m[3].length === 4) {
    mo = +m[1]; d = +m[2]; y = +m[3]; // month-first
  } else {
    return null;
  }
  const date = new Date(y, mo - 1, d);
  if (date.getFullYear() === y && date.getMonth() === mo - 1 && date.getDate() === d) {
    return date.getTime();
  }
  return null;
}

/** Time string → seconds from midnight. 24h ("14:30") + 12h ("2:30 PM"). */
export function parseTimeToSeconds(input: string): number | null {
  const t = input.trim();
  const ampm = t.match(/^(\d{1,2}):(\d{1,2})(?::(\d{1,2}))?\s*(AM|PM|am|pm|a\.?m\.?|p\.?m\.?)$/i);
  if (ampm) {
    const h = +ampm[1], m = +ampm[2], s = ampm[3] ? +ampm[3] : 0;
    const isPM = /^p/i.test(ampm[4]);
    if (h < 1 || h > 12 || m > 59 || s > 59) return null;
    let h24 = h;
    if (h24 === 12) h24 = isPM ? 12 : 0;
    else if (isPM) h24 += 12;
    return h24 * 3600 + m * 60 + s;
  }
  const m24 = t.match(/^(\d{1,2}):(\d{1,2})(?::(\d{1,2}))?$/);
  if (m24) {
    let h = +m24[1], m = +m24[2], s = m24[3] ? +m24[3] : 0;
    m += Math.floor(s / 60); s %= 60;
    h += Math.floor(m / 60); m %= 60; h %= 24;
    return h * 3600 + m * 60 + s;
  }
  return null;
}

// ── operator comparison over a parsed number scale ──────────────────────────

function compare(num: number, v1: number | null, v2: number | null, op: DataValidationOperator): boolean {
  if (v1 === null) return false;
  switch (op) {
    case "between": return v2 !== null && num >= v1 && num <= v2;
    case "not_between": return v2 !== null && (num < v1 || num > v2);
    case "equal": return num === v1;
    case "not_equal": return num !== v1;
    case "greater": return num > v1;
    case "less": return num < v1;
    case "greater_equal": return num >= v1;
    case "less_equal": return num <= v1;
    default: return true;
  }
}

// ── main ────────────────────────────────────────────────────────────────────

export interface DVRule {
  allow_type: DataValidationAllowType;
  operator: DataValidationOperator;
  formula1: string;
  formula2: string;
  options: string[];
  multi_choice: boolean;
  ignore_blank: boolean;
}

/**
 * Returns true when `value` satisfies the validation rule. `custom` is treated
 * as always-valid for now (formula-engine port is a follow-up); all other
 * conditions are fully enforced.
 */
export function validateDataValidationValue(
  rule: Pick<DataValidation, "allow_type" | "operator" | "formula1" | "formula2" | "options" | "multi_choice" | "ignore_blank">,
  value: string,
  resolveRef?: DVRefResolver,
): boolean {
  const allow = rule.allow_type ?? "list";
  if (allow === "any") return true;

  const raw = value;
  const trimmed = value.trim();

  // Blank handling — ignore_blank short-circuits to valid (except custom).
  if (trimmed === "" && allow !== "custom") return rule.ignore_blank;

  // Resolve an operand: cell ref → its display value, else the literal.
  const resolve = (operand: string): string => {
    const t = operand.trim();
    if (resolveRef && CELL_REF_RE.test(t)) {
      const r = resolveRef(t);
      if (r != null) return r;
    }
    return t;
  };
  const f1 = resolve(rule.formula1);
  const f2 = resolve(rule.formula2);
  const op = rule.operator;

  switch (allow) {
    case "list": {
      // List path uses the options[] picker (multi-choice = comma-joined).
      if (rule.multi_choice) {
        const parts = trimmed.split(",").map((s) => s.trim()).filter(Boolean);
        return parts.length > 0 && parts.every((p) => rule.options.includes(p));
      }
      return rule.options.includes(trimmed);
    }
    case "whole": {
      const n = parseNum(raw);
      if (n === null || !Number.isInteger(n)) return false;
      return compare(n, parseNum(f1), parseNum(f2), op);
    }
    case "decimal": {
      const n = parseNum(raw);
      if (n === null) return false;
      return compare(n, parseNum(f1), parseNum(f2), op);
    }
    case "text_length": {
      return compare(trimmed.length, parseNum(f1), parseNum(f2), op);
    }
    case "date": {
      const ts = parseDateValue(raw);
      if (ts === null) return false;
      return compare(ts, parseDateValue(f1), parseDateValue(f2), op);
    }
    case "time": {
      const s = parseTimeToSeconds(raw);
      if (s === null) return false;
      return compare(s, parseTimeToSeconds(f1), parseTimeToSeconds(f2), op);
    }
    case "custom":
      // Formula-engine enforcement is a follow-up; accept for now.
      return true;
    default:
      return true;
  }
}

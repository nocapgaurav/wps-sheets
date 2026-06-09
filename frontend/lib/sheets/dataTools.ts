/**
 * Pure data-transformation helpers for the Data-ribbon "More" tools
 * (Smart Fill / Split Sheet / Merge Sheets / Text to Columns).
 *
 * No React, no I/O — unit-testable logic only. Orchestration (API calls,
 * sheet creation) lives in useDataTools. The Smart-Fill token/series idioms
 * follow rl_ms_excel's autoFill rules (tokenize + case/positional inference).
 */

/**
 * Coerce a text-stored number into a numeric value ("Text to Number").
 * Ported from rl_ms_excel's VALUE() cleaning so realistic text-numbers convert:
 *   - trims surrounding whitespace            " 5 "      → 5
 *   - percentage suffix                        "50%"      → 0.5
 *   - leading/trailing currency symbols        "$10", "₹9"→ 10, 9
 *   - thousands separators (commas)            "1,234"    → 1234
 * Returns null when the text isn't a recognizable number (cell left untouched).
 */
export function parseTextToNumber(raw: string): number | null {
  // Strip a leading text-marker apostrophe ('344 → 344) — the spreadsheet
  // "force as text" convention; the apostrophe isn't part of the number.
  const trimmed = raw.trim().replace(/^'/, "").trim();
  if (trimmed === "") return null;

  // Percentage strings like "50%" → 0.5.
  if (trimmed.endsWith("%")) {
    const pct = Number(trimmed.slice(0, -1).trim());
    if (Number.isFinite(pct)) return pct / 100;
  }

  // Strip leading/trailing currency symbols and thousands commas.
  const stripped = trimmed
    .replace(/^[₹$€£¥₩₪₫₱₿]+\s*/, "")
    .replace(/\s*[₹$€£¥₩₪₫₱₿]+$/, "")
    .replace(/,/g, "");
  if (stripped === "") return null;

  const n = Number(stripped);
  return Number.isFinite(n) ? n : null;
}

/** Delimiters Smart Fill & Text-to-Columns tokenize on (space, comma, ; / - @ . |). */
export const TOKEN_DELIMS = /[\s,;/\-@.|]+/;

export function tokenize(s: string): string[] {
  return s.split(TOKEN_DELIMS).filter((t) => t.length > 0);
}

export type CaseMode = "none" | "upper" | "lower" | "title";

function applyCase(s: string, mode: CaseMode): string {
  switch (mode) {
    case "upper":
      return s.toUpperCase();
    case "lower":
      return s.toLowerCase();
    case "title":
      return s.replace(/\w\S*/g, (w) => w[0].toUpperCase() + w.slice(1).toLowerCase());
    default:
      return s;
  }
}

/** The case transform (if any) that turns `from` into `to`. null if none match. */
function caseModeFor(from: string, to: string): CaseMode | null {
  const modes: CaseMode[] = ["none", "upper", "lower", "title"];
  return modes.find((m) => applyCase(from, m) === to) ?? null;
}

/** A learned Smart-Fill transform inferred from example pairs. */
export type SmartRule =
  | { type: "token"; index: number; caseMode: CaseMode }
  | { type: "prefix"; len: number; caseMode: CaseMode }
  | { type: "whole"; caseMode: CaseMode };

/**
 * Infer a single transform that maps every example's source → example output.
 * Tries, in order: token extraction (split source, pick a consistent token
 * index), fixed-length prefix, then whole-string case transform. Returns null
 * when no single rule explains all examples (Excel shows nothing then).
 */
export function inferSmartRule(
  pairs: { source: string; example: string }[],
): SmartRule | null {
  const valid = pairs.filter((p) => p.source.trim() !== "" && p.example.trim() !== "");
  if (valid.length === 0) return null;

  // 1. Token extraction — find an index k that works (same case) for all pairs.
  const firstTokens = tokenize(valid[0].source);
  for (let k = 0; k < firstTokens.length; k++) {
    let caseMode: CaseMode | null = null;
    let ok = true;
    for (const p of valid) {
      const tok = tokenize(p.source)[k];
      if (tok == null) { ok = false; break; }
      const cm = caseModeFor(tok, p.example);
      if (cm == null) { ok = false; break; }
      if (caseMode == null) caseMode = cm;
      else if (caseMode !== cm) { ok = false; break; }
    }
    if (ok && caseMode != null) return { type: "token", index: k, caseMode };
  }

  // 2. Fixed-length prefix.
  {
    const len = valid[0].example.length;
    let caseMode: CaseMode | null = null;
    let ok = len > 0;
    for (const p of valid) {
      const pre = p.source.slice(0, len);
      const cm = caseModeFor(pre, p.example);
      if (cm == null) { ok = false; break; }
      if (caseMode == null) caseMode = cm;
      else if (caseMode !== cm) { ok = false; break; }
    }
    if (ok && caseMode != null) return { type: "prefix", len, caseMode };
  }

  // 3. Whole-string case transform.
  {
    const cm0 = caseModeFor(valid[0].source, valid[0].example);
    if (cm0 != null && valid.every((p) => applyCase(p.source, cm0) === p.example)) {
      return { type: "whole", caseMode: cm0 };
    }
  }

  return null;
}

export function applySmartRule(rule: SmartRule, source: string): string {
  switch (rule.type) {
    case "token": {
      const tok = tokenize(source)[rule.index] ?? "";
      return applyCase(tok, rule.caseMode);
    }
    case "prefix":
      return applyCase(source.slice(0, rule.len), rule.caseMode);
    case "whole":
      return applyCase(source, rule.caseMode);
  }
}

/** Build a regex that splits on any of the chosen delimiters (Text to Columns). */
export function buildSplitRegex(delims: string[]): RegExp | null {
  const escaped = delims
    .filter((d) => d.length > 0)
    .map((d) => d.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));
  if (escaped.length === 0) return null;
  return new RegExp(escaped.join("|"));
}

/** A1 column letters for a 1-indexed column (1→A, 27→AA). */
export function colLetters(col: number): string {
  let n = col;
  let s = "";
  while (n > 0) {
    n--;
    s = String.fromCharCode(65 + (n % 26)) + s;
    n = Math.floor(n / 26);
  }
  return s;
}

/**
 * Display-formatter for cell values — turns a raw value + its number_format
 * (category key) + number_format_pattern (Excel-style pattern) into the string
 * shown in the grid. Built fresh for rl_wps (rl_components only ships apply-
 * actions, not a renderer-side formatter); candidate to upstream.
 *
 * Numeric formats are pattern-driven (the pattern is the source of truth for
 * decimals / thousands / %); date & time parse the value as a date.
 */

const MONTHS = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];
const DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

export function formatCellValue(
  raw: string | number | boolean | null | undefined,
  numberFormat?: string | null,
  pattern?: string | null,
): string {
  if (raw === null || raw === undefined || raw === "") return "";
  if (typeof raw === "boolean") return raw ? "TRUE" : "FALSE";
  const key = numberFormat ?? "general";
  if (key === "text" || key === "general" && !pattern) {
    // General with no pattern → render as-is (Excel "General").
    if (key === "text") return String(raw);
  }

  if (key === "date" || key === "time") {
    const d = parseDate(raw);
    if (d) return formatDateTime(d, pattern, key);
    return String(raw);
  }

  const num = toNumber(raw);
  if (num === null) return String(raw);

  switch (key) {
    case "currency":
      return "$" + formatNumberPattern(num, pattern ?? "#,##0.00");
    case "accounting": {
      const body = formatNumberPattern(Math.abs(num), pattern ?? "#,##0.00");
      return num < 0 ? `$ (${body})` : `$ ${body}`;
    }
    case "percentage":
      return formatNumberPattern(num * 100, stripTrailingPercent(pattern) ?? "0.00") + "%";
    case "scientific":
      return num.toExponential(decimalsOf(pattern, 2));
    case "fraction":
      return toFraction(num);
    case "number":
      return formatNumberPattern(num, pattern ?? "0.00");
    case "general":
      return pattern ? formatNumberPattern(num, pattern) : generalNumber(num);
    case "custom":
    case "special":
    default:
      return pattern ? formatNumberPattern(num, pattern) : generalNumber(num);
  }
}

function toNumber(raw: string | number): number | null {
  if (typeof raw === "number") return Number.isFinite(raw) ? raw : null;
  const n = Number(String(raw).replace(/,/g, "").trim());
  return Number.isFinite(n) && String(raw).trim() !== "" ? n : null;
}

/** Excel "General": integers as-is, otherwise trimmed to ~10 significant digits. */
function generalNumber(num: number): string {
  if (Number.isInteger(num)) return String(num);
  return String(parseFloat(num.toPrecision(10)));
}

/** Decimal-place count from the part of the pattern after the dot. */
function decimalsOf(pattern: string | null | undefined, fallback: number): number {
  if (!pattern) return fallback;
  const dot = pattern.indexOf(".");
  if (dot === -1) return 0;
  const after = pattern.slice(dot + 1).match(/[0#]/g);
  return after ? after.length : 0;
}

function stripTrailingPercent(pattern: string | null | undefined): string | null {
  if (!pattern) return null;
  return pattern.replace(/%$/, "") || "0";
}

/**
 * Format `num` per an Excel numeric pattern. Supported tokens:
 *   `,` (thousands grouping anywhere in the integer part), `.` + `0`/`#`
 *   (decimal places), leading `$`. Returns grouped/fixed-decimal output.
 */
function formatNumberPattern(num: number, pattern: string): string {
  const hasThousands = /,/.test(pattern.split(".")[0] ?? "");
  const decimals = decimalsOf(pattern, 0);
  const negative = num < 0;
  const abs = Math.abs(num);
  let body = abs.toFixed(decimals);
  if (hasThousands) {
    const [intPart, decPart] = body.split(".");
    const grouped = intPart.replace(/\B(?=(\d{3})+(?!\d))/g, ",");
    body = decPart !== undefined ? `${grouped}.${decPart}` : grouped;
  }
  return negative ? `-${body}` : body;
}

function toFraction(num: number): string {
  const whole = Math.trunc(num);
  const frac = Math.abs(num - whole);
  if (frac < 1e-9) return String(whole);
  // Best denominator up to 99 (Excel "# ?/?").
  let bestN = 1, bestD = 1, bestErr = Infinity;
  for (let d = 1; d <= 99; d++) {
    const n = Math.round(frac * d);
    const err = Math.abs(frac - n / d);
    if (err < bestErr) { bestErr = err; bestN = n; bestD = d; }
  }
  const sign = num < 0 ? "-" : "";
  return whole !== 0 ? `${whole} ${bestN}/${bestD}` : `${sign}${bestN}/${bestD}`;
}

/** Parse a stored value into a Date — accepts ISO, "YYYY/M/D", and Date-parseable strings. */
function parseDate(raw: string | number): Date | null {
  if (typeof raw === "number") {
    const d = new Date(raw);
    return isNaN(d.getTime()) ? null : d;
  }
  const s = raw.trim();
  // Normalise "YYYY/M/D" → explicit y/m/d. Reject impossible dates (e.g.
  // "2011/2/31") instead of letting JS roll them over to Mar 3 — an invalid
  // date must fall back to its raw text, never display as a real date.
  const m = /^(\d{4})[/-](\d{1,2})[/-](\d{1,2})/.exec(s);
  if (m) {
    const y = Number(m[1]);
    const mo = Number(m[2]);
    const day = Number(m[3]);
    const d = new Date(y, mo - 1, day);
    const valid =
      !isNaN(d.getTime()) &&
      d.getFullYear() === y &&
      d.getMonth() === mo - 1 &&
      d.getDate() === day;
    return valid ? d : null;
  }
  const d = new Date(s);
  return isNaN(d.getTime()) ? null : d;
}

function pad(n: number): string {
  return n < 10 ? `0${n}` : String(n);
}

/** Format a Date per a small subset of Excel date/time tokens. */
function formatDateTime(d: Date, pattern: string | null | undefined, key: string): string {
  const pat = pattern ?? (key === "time" ? "h:mm AM/PM" : "m/d/yyyy");
  // Longest-token-first replacement to avoid partial clobbering.
  const repl: [RegExp, string][] = [
    [/yyyy/g, String(d.getFullYear())],
    [/yy/g, pad(d.getFullYear() % 100)],
    [/mmmm/g, MONTHS[d.getMonth()]],
    [/mmm/g, MONTHS[d.getMonth()].slice(0, 3)],
    [/dddd/g, DAYS[d.getDay()]],
    [/ddd/g, DAYS[d.getDay()].slice(0, 3)],
    [/dd/g, pad(d.getDate())],
    [/d/g, String(d.getDate())],
    [/hh/g, pad(((d.getHours() % 12) || 12))],
    [/h/g, String((d.getHours() % 12) || 12)],
    [/AM\/PM/g, d.getHours() < 12 ? "AM" : "PM"],
    // `mm` = minutes when next to time, but month elsewhere — approximate:
    // treat standalone "mm"/"m" between date separators as month.
    [/mm/g, pad(d.getMonth() + 1)],
    [/m/g, String(d.getMonth() + 1)],
    [/ss/g, pad(d.getSeconds())],
  ];
  // Substitute in a SINGLE pass (longest-token-first alternation) so emitted
  // values like "December" / "Monday" are never re-scanned by later token
  // rules (e.g. /m/g rewriting the 'm' in "December").
  const combined = new RegExp(repl.map(([re]) => re.source).join("|"), "g");
  return pat.replace(combined, (match) => {
    for (const [re, val] of repl) {
      if (new RegExp(`^(?:${re.source})$`).test(match)) return val;
    }
    return match;
  });
}

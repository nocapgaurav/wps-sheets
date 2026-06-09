// Auto-expand 2-digit years on date-like cell input so e.g. "11/2/26" displays
// as "2011/2/26" (full 4-digit year). The expanded "yyyy/m/d" value is detected
// as a real date by the backend (cell_service._DATE_INPUT_YMD_RE), stored with a
// date format, and right-aligned by the canvas — matching Excel/WPS.
//
// Year window follows the common Excel/WPS pivot: yy ∈ [0, 29] → 20yy,
// yy ∈ [30, 99] → 19yy. Single-digit values stay as-is (treated as part of a
// non-year segment we don't want to mangle).

const DATE_PATTERN = /^(\d{1,4})([/\-.])(\d{1,2})\2(\d{1,4})$/;

function expandTwoDigitYear(yy: number): number {
  return yy < 30 ? 2000 + yy : 1900 + yy;
}

/** True only for a real calendar date (rejects e.g. 2011/2/31, which JS would
 *  otherwise roll over to Mar 3). */
function isValidYMD(y: number, m: number, d: number): boolean {
  if (m < 1 || m > 12 || d < 1) return false;
  const dt = new Date(y, m - 1, d);
  return dt.getFullYear() === y && dt.getMonth() === m - 1 && dt.getDate() === d;
}

/** Normalize a typed date-like value so the year is shown in full.
 *
 *  Triggers only when the input is exactly three numeric segments separated by
 *  the same `/`, `-`, or `.` delimiter (whitespace trimmed). For any other
 *  shape (formulas, numbers, free text, partial dates) the original value is
 *  returned untouched.
 *
 *  WPS reads a slash/dash/dot date as YEAR-first (matching the "yyyy/m/d"
 *  display order), so the leading segment is the year.
 *
 *  Rules:
 *   - 4-digit LEADING year (yyyy/m/d) → kept, separators normalised to "/".
 *     "2011-2-26" → "2011/2/26".
 *   - 4-digit TRAILING year (m/d/yyyy) → left EXACTLY as typed; the user gave a
 *     complete date and the backend tags it with an "m/d/yyyy" display pattern
 *     so it renders unchanged + right-aligned. "11/2/2026" → "11/2/2026".
 *   - No 4-digit field → the FIRST segment is the year and is expanded to 4
 *     digits (yy<30 → 20yy, else 19yy); output is "yyyy/m/d" with "/".
 *     "1/2/26" → "2001/2/26", "11/2/26" → "2011/2/26".
 *   - Anything that isn't a valid calendar date is returned untouched.
 */
export function normalizeDateInput(raw: string): string {
  const trimmed = raw.trim();
  const match = DATE_PATTERN.exec(trimmed);
  if (!match) return raw;
  const [, a, , b, c] = match;
  const an = Number(a);
  const bn = Number(b);
  const cn = Number(c);
  if (!Number.isFinite(an) || !Number.isFinite(bn) || !Number.isFinite(cn)) return raw;

  // An invalid date is left EXACTLY as typed (e.g. "11/02/31" stays
  // "11/02/31") — never expanded or reformatted.

  // yyyy/m/d already has a full leading year — just normalize the separator to
  // "/" so a dash/dot date (e.g. "2011-2-26") still renders as "2011/2/26".
  if (a.length === 4) {
    return isValidYMD(an, bn, cn) ? `${an}/${bn}/${cn}` : raw;
  }
  // m/d/yyyy — a full TRAILING 4-digit year. The user typed a complete date;
  // leave it EXACTLY as typed (the backend tags it with an "m/d/yyyy" display
  // pattern so it renders unchanged + right-aligned). "11/2/2026" → "11/2/2026".
  if (c.length === 4) {
    return raw;
  }
  // No 4-digit field → WPS reads the FIRST segment as the YEAR (yyyy/m/d order)
  // and expands a 1–2 digit leading year to 4 digits. So "1/2/26" → "2001/2/26"
  // and "11/2/26" → "2011/2/26". Always emit slash separators.
  if (a.length <= 2 && c.length <= 2) {
    const y = expandTwoDigitYear(an);
    return isValidYMD(y, bn, cn) ? `${y}/${bn}/${cn}` : raw;
  }
  return raw;
}

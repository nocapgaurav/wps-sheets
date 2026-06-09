// Autofill series helpers for the fill handle. Handles:
//   • dates   → advance by one day per cell
//   • numbers → increase by 1 per cell (floats keep their fraction: 1.5→2.5→…)
// Everything else copies the source verbatim. Dragging up/left uses a negative
// step, so the series counts down.

import type { Cell } from "@/sheets/types/Cell";

/** Parse a stored date value (ISO "YYYY-MM-DD" or "YYYY/M/D") into a local Date.
 *  Strict: rejects rollover dates (e.g. 2011/2/31 → Mar 3) and trailing junk
 *  ("2011/2/26foo") so a malformed cell never silently advances a fill series. */
function parseStoredDate(raw: unknown): Date | null {
  if (raw == null) return null;
  const m = /^(\d{4})[/\-.](\d{1,2})[/\-.](\d{1,2})$/.exec(String(raw).trim());
  if (!m) return null;
  const y = Number(m[1]);
  const mo = Number(m[2]);
  const day = Number(m[3]);
  if (mo < 1 || mo > 12 || day < 1 || day > 31) return null;
  const d = new Date(y, mo - 1, day);
  // Date silently rolls over invalid components (Feb 31 → Mar 3); verify the
  // resulting components match the input before accepting.
  if (
    Number.isNaN(d.getTime()) ||
    d.getFullYear() !== y ||
    d.getMonth() !== mo - 1 ||
    d.getDate() !== day
  ) {
    return null;
  }
  return d;
}

/** Serialize a Date back to ISO "YYYY-MM-DD" (the backend re-detects it as a date). */
function isoDate(d: Date): string {
  const y = String(d.getFullYear()).padStart(4, "0");
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

/** Whether a cell holds a date (so a fill should advance it day-by-day). */
export function isDateCell(cell: Cell | undefined): boolean {
  if (!cell) return false;
  return cell.data_type === "date" || cell.format?.number_format === "date";
}

/**
 * Value for a filled cell `step` cells away from the source along the drag axis
 * (step is negative when dragging up/left). Dates advance by `step` days;
 * anything else copies the source value.
 */
export function fillValueAt(
  srcCell: Cell | undefined,
  srcValue: unknown,
  step: number,
): string {
  if (isDateCell(srcCell)) {
    const base = parseStoredDate(srcValue);
    if (base) {
      return isoDate(
        new Date(base.getFullYear(), base.getMonth(), base.getDate() + step),
      );
    }
  }
  // Number cells (incl. floats) increment by `step`. Gate on data_type so text
  // that looks numeric (e.g. a "00501" zip) is copied, not mangled. Round to
  // kill binary float drift (0.1 + 1 → 1.1, not 1.1000000000000001).
  if (srcCell?.data_type === "number") {
    const num = typeof srcValue === "number" ? srcValue : Number(String(srcValue ?? "").trim());
    if (Number.isFinite(num)) return String(Math.round((num + step) * 1e9) / 1e9);
  }
  return String(srcValue ?? "");
}

// Display-time formatting for cell values. Centralizes the wire-value → string
// conversion so the canvas, formula bar, and re-entry edit value all agree.
//
// Booleans are uppercased ("TRUE" / "FALSE") to match Excel / WPS, where typing
// `true` or `false` in any case displays as upper-case and aligns center.

export function formatCellDisplay(value: unknown): string {
  if (value === null || value === undefined) return "";
  if (typeof value === "boolean") return value ? "TRUE" : "FALSE";
  return String(value);
}

/** Does this value render as a centered boolean (when no explicit h_align)? */
export function isBooleanCellValue(value: unknown): boolean {
  return typeof value === "boolean";
}

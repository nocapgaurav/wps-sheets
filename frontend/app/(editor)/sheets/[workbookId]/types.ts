/**
 * Screen-local types for the SpreadsheetEditor screen.
 * These are UI-only types — not persisted, not sent to the API.
 */

export type RibbonTabKey =
  | "home"
  | "insert"
  | "data"
  | "formulas"
  | "collaboration"
  | "view"
  | "efficiency";

export type ViewMode = "normal" | "page-layout" | "page-break";

export interface CellRef {
  row: number; // 1-based
  col: number; // 1-based (A=1)
}

export interface SelectionRange {
  anchor: CellRef;
  focus: CellRef;
}

export type EditMode = "idle" | "editing";

export interface EditorState {
  editMode: EditMode;
  editValue: string; // live text in the formula bar / cell while editing
}

/** The A1 notation representation of a single cell reference. */
export function cellRefToA1(ref: CellRef): string {
  const col = colIndexToLetter(ref.col);
  return `${col}${ref.row}`;
}

/** The A1 range notation for a selection range. */
export function selectionToA1(sel: SelectionRange): string {
  if (sel.anchor.row === sel.focus.row && sel.anchor.col === sel.focus.col) {
    return cellRefToA1(sel.anchor);
  }
  const r1 = Math.min(sel.anchor.row, sel.focus.row);
  const c1 = Math.min(sel.anchor.col, sel.focus.col);
  const r2 = Math.max(sel.anchor.row, sel.focus.row);
  const c2 = Math.max(sel.anchor.col, sel.focus.col);
  return `${colIndexToLetter(c1)}${r1}:${colIndexToLetter(c2)}${r2}`;
}

export function colIndexToLetter(col: number): string {
  let result = "";
  let n = col;
  while (n > 0) {
    const rem = (n - 1) % 26;
    result = String.fromCharCode(65 + rem) + result;
    n = Math.floor((n - 1) / 26);
  }
  return result;
}

/** Column letter (A, B, …, AA) → 1-based index. */
export function letterToColIndex(letters: string): number {
  let n = 0;
  for (const ch of letters.toUpperCase()) {
    if (ch < "A" || ch > "Z") break;
    n = n * 26 + (ch.charCodeAt(0) - 64);
  }
  return n;
}

/** Parse an A1 cell reference (e.g. "D5", "aa12") → {row, col}; null if invalid. */
export function a1ToCellRef(a1: string): CellRef | null {
  // Accept optional `$` absolute markers ("$A$1"), matching a1ToRange.
  const m = /^\s*\$?([A-Za-z]+)\s*\$?(\d+)\s*$/.exec(a1);
  if (!m) return null;
  const col = letterToColIndex(m[1]);
  const row = parseInt(m[2], 10);
  if (col < 1 || row < 1) return null;
  return { row, col };
}

/** Parse an A1 range like "A1", "A1:B10", "$T$9" → {r1,c1,r2,c2} (1-based,
 *  normalised so r1≤r2, c1≤c2). Returns null if it can't be parsed. */
export function a1ToRange(
  a1: string,
): { r1: number; c1: number; r2: number; c2: number } | null {
  const clean = a1.replace(/\$/g, "").trim().toUpperCase();
  const parts = clean.split(":");
  const cell = (s: string) => {
    const m = /^([A-Z]+)(\d+)$/.exec(s.trim());
    if (!m) return null;
    return { col: letterToColIndex(m[1]), row: parseInt(m[2], 10) };
  };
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

/** Viewport range string: the rectangle of cells the grid fetches.
 * 500 rows × 52 cols (A–AZ) = 26,000 cells — safely under the
 * MAX_CELLS_PER_RANGE=50k backend guard. Grid renders 1000 rows × 52 cols;
 * rows 501–1000 are empty shells until virtualization lands.
 */
export const VIEWPORT_RANGE = "A1:AZ500";

/** Full grid range (1000 rows × 52 cols). Used where an operation must scan the
 *  whole sheet — e.g. AutoFit row/column sizing, which would otherwise miss
 *  content in rows 501–1000 if it only fetched VIEWPORT_RANGE. */
export const FULL_SHEET_RANGE = "A1:AZ1000";

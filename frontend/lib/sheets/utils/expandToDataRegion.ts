/**
 * Expand a seed cell (or small range) to the surrounding contiguous data
 * region — mirrors Excel's "Current Region" (Ctrl+A) and WPS's auto-detect
 * behaviour when creating a PivotTable from a single selected cell.
 *
 * Logic (ported from rl_ms_excel/frontend/app/workbook/[id]/page.tsx
 * `expandToDataRegion` + `expandRangeToTable` patterns):
 *   1. If the seed cell itself is empty, find the NEAREST non-empty cell on
 *      the same sheet (Manhattan distance — Excel matches the cell with the
 *      smallest row+col distance from the seed). Use that as the new seed.
 *   2. From the seed, scan outward one row/column at a time and keep
 *      including a row/column as long as it contains at least one non-empty
 *      cell inside the current bounding box's column/row range.
 *   3. Return the resulting bounding rectangle as 1-based row/col indices.
 *
 * If no non-empty cells exist on the sheet at all, return null — the caller
 * should fall back to the user-typed range.
 */

import type { Cell } from "@/sheets/types/Cell";

export interface DataRegion {
  startRow: number;
  startCol: number;
  endRow: number;
  endCol: number;
}

/** Cell counts as non-empty when ANY of (value, computed_value, formula) is non-empty. */
function isFilled(c: Cell): boolean {
  if (c.formula && c.formula.trim() !== "") return true;
  const v = c.computed_value ?? c.value;
  if (v == null) return false;
  if (typeof v === "string") return v.trim() !== "";
  return true; // numbers, booleans
}

export function expandToDataRegion(
  cells: Cell[],
  seedRow: number,
  seedCol: number,
): DataRegion | null {
  if (cells.length === 0) return null;

  // Build a (row,col) → Cell lookup limited to non-empty cells.
  const filled = new Map<string, Cell>();
  for (const c of cells) {
    if (isFilled(c)) filled.set(`${c.row}:${c.col}`, c);
  }
  if (filled.size === 0) return null;

  // ── 1. If the seed is empty, find the nearest filled cell ────────────────
  let curRow = seedRow;
  let curCol = seedCol;
  if (!filled.has(`${curRow}:${curCol}`)) {
    let bestDist = Infinity;
    let bestRow = curRow;
    let bestCol = curCol;
    for (const c of filled.values()) {
      const d = Math.abs(c.row - seedRow) + Math.abs(c.col - seedCol);
      if (d < bestDist) {
        bestDist = d;
        bestRow = c.row;
        bestCol = c.col;
      }
    }
    curRow = bestRow;
    curCol = bestCol;
  }

  // ── 2. Outward sweep — expand rows/cols while the neighbour contains data ─
  let startRow = curRow;
  let endRow = curRow;
  let startCol = curCol;
  let endCol = curCol;

  const rowHasDataInColRange = (row: number, c0: number, c1: number) => {
    for (let c = c0; c <= c1; c++) {
      if (filled.has(`${row}:${c}`)) return true;
    }
    return false;
  };
  const colHasDataInRowRange = (col: number, r0: number, r1: number) => {
    for (let r = r0; r <= r1; r++) {
      if (filled.has(`${r}:${col}`)) return true;
    }
    return false;
  };

  // Iterate until none of the four edges grow.
  for (let guard = 0; guard < 1000; guard++) {
    let grew = false;
    // Up
    if (startRow > 1 && rowHasDataInColRange(startRow - 1, startCol, endCol)) {
      startRow -= 1;
      grew = true;
    }
    // Down
    if (rowHasDataInColRange(endRow + 1, startCol, endCol)) {
      endRow += 1;
      grew = true;
    }
    // Left
    if (startCol > 1 && colHasDataInRowRange(startCol - 1, startRow, endRow)) {
      startCol -= 1;
      grew = true;
    }
    // Right
    if (colHasDataInRowRange(endCol + 1, startRow, endRow)) {
      endCol += 1;
      grew = true;
    }
    if (!grew) break;
  }

  return { startRow, startCol, endRow, endCol };
}

// ── A1 helpers ─────────────────────────────────────────────────────────────

export function colIndexToLetters(col: number): string {
  let s = "";
  let n = col;
  while (n > 0) {
    const rem = (n - 1) % 26;
    s = String.fromCharCode(65 + rem) + s;
    n = Math.floor((n - 1) / 26);
  }
  return s || "A";
}

export function regionToA1(r: DataRegion): string {
  return `${colIndexToLetters(r.startCol)}${r.startRow}:${colIndexToLetters(r.endCol)}${r.endRow}`;
}

/** Parse `A1:E20` or single cell `A1` (with optional `$` and sheet prefix). */
export function parseA1Range(range: string): DataRegion | null {
  const body = range.includes("!") ? range.split("!").pop()! : range;
  const norm = body.toUpperCase().replace(/\$/g, "");
  const m = norm.match(/^([A-Z]+)(\d+)(?::([A-Z]+)(\d+))?$/);
  if (!m) return null;
  const lettersToCol = (s: string) => {
    let n = 0;
    for (const ch of s) n = n * 26 + (ch.charCodeAt(0) - 64);
    return n;
  };
  const startCol = lettersToCol(m[1]);
  const startRow = parseInt(m[2], 10);
  const endCol = m[3] ? lettersToCol(m[3]) : startCol;
  const endRow = m[4] ? parseInt(m[4], 10) : startRow;
  if (!startCol || !startRow) return null;
  return { startRow, startCol, endRow, endCol };
}

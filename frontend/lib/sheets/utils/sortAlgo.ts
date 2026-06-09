/**
 * Multi-level sort algorithm for the spreadsheet, ported from
 * rl_ms_excel/components/modals/CustomSortModal.tsx (sort-level interface
 * and comparator order).
 *
 * Usage:
 *   const sortedRows = sortRows(rows, [
 *     { columnIdx: 0, order: "asc" },
 *     { columnIdx: 2, order: "desc" },
 *   ]);
 * Each row is `Record<colIdx, value>` (string | number | boolean | null).
 */

import type { Cell } from "@/sheets/types/Cell";

export type SortOrder = "asc" | "desc";

export interface SortLevel {
  /** 1-based column index (matches Cell.col). */
  columnIdx: number;
  order: SortOrder;
}

export type CellValue = string | number | boolean | null | undefined;

/**
 * Compare two cell values — exact port of rl_ms_excel's `compareValues`
 * (frontend/hooks/workbook/sortOperations.ts). WPS `CellOut` returns values
 * already typed by `data_type` (number → int/float, boolean → bool, else str),
 * so numericness is decided by the JS type — NOT by coercing numeric-looking
 * strings (a text-typed "01234" stays text, matching Excel).
 *
 * Rules (Excel-accurate):
 *   - Empty (null/"") always sorts LAST, regardless of direction.
 *   - Booleans compare as numbers (FALSE=0, TRUE=1).
 *   - Numbers always sort BEFORE text, regardless of asc/desc.
 *   - Two numbers → numeric compare; two strings → localeCompare.
 *   - Case-insensitive (default) lowercases both sides first.
 */
export function compareCellValues(
  a: CellValue,
  b: CellValue,
  order: SortOrder,
  caseSensitive = false,
): number {
  const ascending = order === "asc";
  // Empty cells always sort to the bottom (Excel behaviour).
  const aEmpty = a == null || a === "";
  const bEmpty = b == null || b === "";
  if (aEmpty && bEmpty) return 0;
  if (aEmpty) return 1;
  if (bEmpty) return -1;

  // Booleans → numbers (Excel: FALSE=0, TRUE=1).
  const aVal: string | number = typeof a === "boolean" ? (a ? 1 : 0) : (a as string | number);
  const bVal: string | number = typeof b === "boolean" ? (b ? 1 : 0) : (b as string | number);

  const aIsNum = typeof aVal === "number";
  const bIsNum = typeof bVal === "number";

  // Numbers always sort before text, regardless of ascending/descending.
  if (aIsNum && !bIsNum) return -1;
  if (!aIsNum && bIsNum) return 1;

  if (aIsNum && bIsNum) return ascending ? (aVal as number) - (bVal as number) : (bVal as number) - (aVal as number);

  let aStr = String(aVal);
  let bStr = String(bVal);
  if (!caseSensitive) {
    aStr = aStr.toLowerCase();
    bStr = bStr.toLowerCase();
  }
  const comparison = aStr.localeCompare(bStr);
  return ascending ? comparison : -comparison;
}

/**
 * Sort a flat list of "row records" by the given levels. Each level
 * compares its column; if equal, falls through to the next level.
 */
export function sortRows<R extends Record<number, CellValue>>(
  rows: R[],
  levels: SortLevel[],
): R[] {
  if (levels.length === 0) return rows;
  const copy = rows.slice();
  copy.sort((rowA, rowB) => {
    for (const level of levels) {
      const c = compareCellValues(rowA[level.columnIdx], rowB[level.columnIdx], level.order);
      if (c !== 0) return c;
    }
    return 0;
  });
  return copy;
}

// ── Range → row-records adapter ─────────────────────────────────────────────
// Bridges between the live `Cell[]` shape and the row-record shape sortRows expects.

export interface RangeBounds {
  startRow: number;
  endRow: number;
  startCol: number;
  endCol: number;
}

/** True when a cell's effective value reads as a number (numeric data_type, or
 *  a numeric literal / numeric-looking string). */
function cellIsNumeric(cell: Cell | undefined): boolean {
  if (!cell) return false;
  if (cell.data_type === "number") return true;
  const v = cell.computed_value ?? cell.value;
  if (v == null || v === "") return false;
  if (typeof v === "number") return true;
  return typeof v === "string" && v.trim() !== "" && !Number.isNaN(Number(v));
}

/**
 * Excel/WPS-style "does the range have a header row?" guess for a quick A→Z /
 * Z→A sort on `keyCol`. Default is YES (a header is pinned), matching the Custom
 * Sort dialog's "Data Contains Title" default — EXCEPT when the key column is
 * uniformly numeric INCLUDING the first row. In that case the first row is just
 * data (e.g. a column of random numbers with no label), so pinning it would
 * leave it unsorted; we sort every row instead. This is the only case where the
 * always-header assumption visibly breaks "smallest to largest".
 */
export function detectHasHeaderRow(
  cells: Cell[],
  range: RangeBounds,
  keyCol: number,
): boolean {
  const at = (row: number) =>
    cells.find((c) => c.row === row && c.col === keyCol);

  let bodyTotal = 0;
  let bodyNumeric = 0;
  for (let r = range.startRow + 1; r <= range.endRow; r++) {
    const c = at(r);
    if (!c || ((c.value == null || c.value === "") && c.computed_value == null)) {
      continue; // skip blanks
    }
    bodyTotal += 1;
    if (cellIsNumeric(c)) bodyNumeric += 1;
  }
  if (bodyTotal === 0) return true; // nothing below to compare → keep default

  const bodyMostlyNumeric = bodyNumeric >= bodyTotal / 2;
  const firstIsNumeric = cellIsNumeric(at(range.startRow));

  // No header only when the whole column (first row + body) is numeric.
  return !(firstIsNumeric && bodyMostlyNumeric);
}

/** Build per-row records `{col: value}` for the rows inside `range`. */
export function buildRowRecords(
  cells: Cell[],
  range: RangeBounds,
): { row: number; record: Record<number, CellValue> }[] {
  const lookup = new Map<string, Cell>();
  for (const c of cells) lookup.set(`${c.row}:${c.col}`, c);
  const out: { row: number; record: Record<number, CellValue> }[] = [];
  for (let r = range.startRow; r <= range.endRow; r++) {
    const rec: Record<number, CellValue> = {};
    for (let c = range.startCol; c <= range.endCol; c++) {
      const cell = lookup.get(`${r}:${c}`);
      rec[c] = cell?.computed_value ?? cell?.value ?? null;
    }
    out.push({ row: r, record: rec });
  }
  return out;
}

/**
 * Apply multi-level sort to `cells` over `range`. Returns an array of
 * cell-update payloads in the order the caller should PATCH:
 *   [{ row, col, value, formula }]
 * Formulas are preserved with their source cell (they move with the row).
 *
 * `hasHeader` skips the first row of the range (the header row stays in
 * place — matches Excel's "My data has headers" toggle).
 */
export function buildSortUpdates(
  cells: Cell[],
  range: RangeBounds,
  levels: SortLevel[],
  hasHeader: boolean,
): { row: number; col: number; value: string; formula: string | null; format_id: number | null }[] {
  if (levels.length === 0) return [];
  const lookup = new Map<string, Cell>();
  for (const c of cells) lookup.set(`${c.row}:${c.col}`, c);

  const dataStartRow = hasHeader ? range.startRow + 1 : range.startRow;
  const dataRows: { row: number; record: Record<number, CellValue> }[] = [];
  for (let r = dataStartRow; r <= range.endRow; r++) {
    const rec: Record<number, CellValue> = {};
    for (let c = range.startCol; c <= range.endCol; c++) {
      const cell = lookup.get(`${r}:${c}`);
      rec[c] = cell?.computed_value ?? cell?.value ?? null;
    }
    dataRows.push({ row: r, record: rec });
  }

  // Sort the row-records by the comparator stack.
  dataRows.sort((rowA, rowB) => {
    for (const level of levels) {
      const c = compareCellValues(
        rowA.record[level.columnIdx],
        rowB.record[level.columnIdx],
        level.order,
      );
      if (c !== 0) return c;
    }
    return 0;
  });

  // For each NEW row position, take the original cells (value + formula)
  // from the source row and emit a patch at the destination row.
  const updates: { row: number; col: number; value: string; formula: string | null; format_id: number | null }[] = [];
  dataRows.forEach((row, i) => {
    const destRow = dataStartRow + i;
    for (let c = range.startCol; c <= range.endCol; c++) {
      const srcCell = lookup.get(`${row.row}:${c}`);
      updates.push({
        row: destRow,
        col: c,
        value: srcCell?.value == null ? "" : String(srcCell.value),
        formula: srcCell?.formula ?? null,
        // Move formatting WITH the row (Excel/reference move the whole cell) —
        // null clears it where the source had none.
        format_id: srcCell?.format_id ?? null,
      });
    }
  });
  return updates;
}

// ── Custom Sort (WPS multi-level dialog) ────────────────────────────────────
// Richer model than the single-axis `SortLevel` above: each level can sort by
// value (asc/desc) OR by cell/font color (matching colour goes to top/bottom),
// with global case-sensitive + orientation (by column / by row) options.

export type SortOn = "value" | "fontColor" | "cellColor";
export type ColorPosition = "top" | "bottom";

export interface CustomSortLevel {
  id: string;
  /** 1-based column (by-column mode) or row (by-row mode); -1 = unselected. */
  columnIdx: number;
  sortOn: SortOn;
  order: SortOrder;
  /** Selected colour hex (lowercased) for colour sorts. "" = Auto / None. */
  colorValue: string;
  colorPosition: ColorPosition;
}

export interface CustomSortOptions {
  caseSensitive: boolean;
  /** false = sort rows by a column (default); true = sort columns by a row. */
  byRow: boolean;
}

/** Per-axis distinct colours found in the range. Keyed by column (or row) idx. */
export type ColorData = Record<number, { bgColors: string[]; fcColors: string[] }>;

/** Normalise a colour to a comparable token. null/empty → "" (no colour). */
function normColor(c: string | null | undefined): string {
  if (!c) return "";
  return c.trim().toLowerCase();
}

// "Default" colours map to the Auto / None option rather than a distinct swatch
// (every cell carries these out of the box: white fill, near-black text), so
// they must NOT surface as pickable colours — matching the WPS reference.
const DEFAULT_FILLS = new Set(["#ffffff", "#fff", "white", "transparent", "none", "rgba(0,0,0,0)"]);
const DEFAULT_FONTS = new Set(["#000000", "#000", "#1f2329", "black", "rgb(0,0,0)"]);

const cellFill = (c: Cell | undefined): string => {
  const v = normColor(c?.format?.fill_color);
  return DEFAULT_FILLS.has(v) ? "" : v;
};
const cellFont = (c: Cell | undefined): string => {
  const v = normColor(c?.format?.text_color);
  return DEFAULT_FONTS.has(v) ? "" : v;
};

/**
 * Build the distinct background/font colour lists for each axis index in the
 * range, so the dialog's colour-swatch picker can offer real choices.
 * `byRow` collects colours per row instead of per column.
 */
export function buildColorData(
  cells: Cell[],
  range: RangeBounds,
  hasHeader: boolean,
  byRow = false,
): ColorData {
  const lookup = new Map<string, Cell>();
  for (const c of cells) lookup.set(`${c.row}:${c.col}`, c);

  const out: ColorData = {};
  if (byRow) {
    const dataStartCol = hasHeader ? range.startCol + 1 : range.startCol;
    for (let r = range.startRow; r <= range.endRow; r++) {
      const bg = new Set<string>();
      const fc = new Set<string>();
      for (let c = dataStartCol; c <= range.endCol; c++) {
        const cell = lookup.get(`${r}:${c}`);
        if (cellFill(cell)) bg.add(cellFill(cell));
        if (cellFont(cell)) fc.add(cellFont(cell));
      }
      out[r] = { bgColors: [...bg], fcColors: [...fc] };
    }
  } else {
    const dataStartRow = hasHeader ? range.startRow + 1 : range.startRow;
    for (let c = range.startCol; c <= range.endCol; c++) {
      const bg = new Set<string>();
      const fc = new Set<string>();
      for (let r = dataStartRow; r <= range.endRow; r++) {
        const cell = lookup.get(`${r}:${c}`);
        if (cellFill(cell)) bg.add(cellFill(cell));
        if (cellFont(cell)) fc.add(cellFont(cell));
      }
      out[c] = { bgColors: [...bg], fcColors: [...fc] };
    }
  }
  return out;
}

/** Comparator rank for a colour level — matching colour floats to the chosen end. */
function colorRank(cell: Cell | undefined, level: CustomSortLevel): number {
  const actual = level.sortOn === "cellColor" ? cellFill(cell) : cellFont(cell);
  const match = actual === level.colorValue;
  if (level.colorPosition === "top") return match ? 0 : 1;
  return match ? 1 : 0;
}

/**
 * Build cell-update payloads for a multi-level Custom Sort. Handles value
 * (asc/desc, case-sensitive) and colour (cell/font, top/bottom) levels, in
 * either orientation. `hasHeader` keeps the leading row (or column, in by-row
 * mode) pinned in place. Whole lines move together — formulas travel with them.
 */
export function buildCustomSortUpdates(
  cells: Cell[],
  range: RangeBounds,
  levels: CustomSortLevel[],
  hasHeader: boolean,
  options: CustomSortOptions,
): { row: number; col: number; value: string; formula: string | null; format_id: number | null }[] {
  const usable = levels.filter((l) => l.columnIdx >= 0);
  if (usable.length === 0) return [];
  const lookup = new Map<string, Cell>();
  for (const c of cells) lookup.set(`${c.row}:${c.col}`, c);

  // Orientation: by-column sorts ROWS (lines are rows, keyed by their column
  // value); by-row sorts COLUMNS (lines are columns, keyed by their row value).
  const byRow = options.byRow;
  const lineStart = byRow ? range.startCol : range.startRow;
  const lineEnd = byRow ? range.endCol : range.endRow;
  const dataStart = hasHeader ? lineStart + 1 : lineStart;

  const cellAt = (line: number, key: number): Cell | undefined =>
    lookup.get(byRow ? `${key}:${line}` : `${line}:${key}`);

  const lines: number[] = [];
  for (let l = dataStart; l <= lineEnd; l++) lines.push(l);

  lines.sort((la, lb) => {
    for (const lvl of usable) {
      if (lvl.sortOn === "value") {
        const c = compareCellValues(
          cellAt(la, lvl.columnIdx)?.computed_value ?? cellAt(la, lvl.columnIdx)?.value ?? null,
          cellAt(lb, lvl.columnIdx)?.computed_value ?? cellAt(lb, lvl.columnIdx)?.value ?? null,
          lvl.order,
          options.caseSensitive,
        );
        if (c !== 0) return c;
      } else {
        const c = colorRank(cellAt(la, lvl.columnIdx), lvl) - colorRank(cellAt(lb, lvl.columnIdx), lvl);
        if (c !== 0) return c;
      }
    }
    return 0;
  });

  // Emit moves: line at sorted position i takes the slot at dataStart + i.
  const crossStart = byRow ? range.startRow : range.startCol;
  const crossEnd = byRow ? range.endRow : range.endCol;
  const updates: { row: number; col: number; value: string; formula: string | null; format_id: number | null }[] = [];
  lines.forEach((srcLine, i) => {
    const destLine = dataStart + i;
    for (let k = crossStart; k <= crossEnd; k++) {
      const src = cellAt(srcLine, k);
      const destRow = byRow ? k : destLine;
      const destCol = byRow ? destLine : k;
      updates.push({
        row: destRow,
        col: destCol,
        value: src?.value == null ? "" : String(src.value),
        formula: src?.formula ?? null,
        // Formatting (fills/fonts) travels with the line — essential for colour
        // sorts and matches the reference's whole-cell move.
        format_id: src?.format_id ?? null,
      });
    }
  });
  return updates;
}

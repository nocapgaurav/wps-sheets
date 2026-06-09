/**
 * Custom Sort — DIFFERENTIAL QA against the original rl_ms_excel implementation.
 *
 * This embeds the reference algorithm VERBATIM from
 *   rl_ms_excel/frontend/hooks/workbook/sortOperations.ts
 * (compareValues + the multi-column row sort), then asserts that our ported
 * `buildCustomSortUpdates` (sortAlgo.ts) yields the EXACT same row ordering as
 * the original across many generated datasets — fixed edge cases + a seeded
 * fuzz sweep. A failure here means our Custom Sort diverges from the original.
 */
import { describe, it, expect } from "vitest";
import { buildCustomSortUpdates, type RangeBounds, type CustomSortLevel } from "../sortAlgo";
import type { Cell } from "../../types/Cell";

type Val = string | number | boolean | null;

// ── REFERENCE (verbatim from rl_ms_excel sortOperations.ts) ─────────────────
function refCompareValues(aValue: Val, bValue: Val, ascending: boolean, caseSensitive = false): number {
  const aEmpty = aValue === null || aValue === undefined || aValue === "";
  const bEmpty = bValue === null || bValue === undefined || bValue === "";
  if (aEmpty && bEmpty) return 0;
  if (aEmpty) return 1;
  if (bEmpty) return -1;
  const aVal: string | number = typeof aValue === "boolean" ? (aValue ? 1 : 0) : (aValue as string | number);
  const bVal: string | number = typeof bValue === "boolean" ? (bValue ? 1 : 0) : (bValue as string | number);
  const aIsNum = typeof aVal === "number";
  const bIsNum = typeof bVal === "number";
  if (aIsNum && !bIsNum) return -1;
  if (!aIsNum && bIsNum) return 1;
  if (aIsNum && bIsNum) return ascending ? (aVal as number) - (bVal as number) : (bVal as number) - (aVal as number);
  let aStr = String(aVal);
  let bStr = String(bVal);
  if (!caseSensitive) { aStr = aStr.toLowerCase(); bStr = bStr.toLowerCase(); }
  const comparison = aStr.localeCompare(bStr);
  return ascending ? comparison : -comparison;
}

/** Reference multi-column sort (mirrors sortMultiColumn's comparator stack). */
function refSort(
  rows: { id: number; vals: Record<number, Val> }[],
  levels: { column: number; ascending: boolean; caseSensitive: boolean }[],
): { id: number; vals: Record<number, Val> }[] {
  // .sort is stable (ES2019+) — same as the reference, which returns 0 on a full
  // tie and relies on stable ordering.
  return rows.slice().sort((a, b) => {
    for (const lvl of levels) {
      const cmp = refCompareValues(a.vals[lvl.column], b.vals[lvl.column], lvl.ascending, lvl.caseSensitive);
      if (cmp !== 0) return cmp;
    }
    return 0;
  });
}

// ── Adapters between a value-matrix and our Cell[] / level shapes ───────────
const stringify = (v: Val): string => (v == null ? "" : String(v));

function makeCells(matrix: Val[][], startRow: number, startCol: number): Cell[] {
  const cells: Cell[] = [];
  matrix.forEach((rowVals, r) => {
    rowVals.forEach((v, c) => {
      const dt = v == null || v === "" ? "blank" : typeof v === "number" ? "number" : typeof v === "boolean" ? "boolean" : "text";
      cells.push({
        id: (startRow + r) * 1000 + (startCol + c),
        sheet_id: 1,
        row: startRow + r,
        col: startCol + c,
        value: v as Cell["value"],
        formula: null,
        data_type: dt as Cell["data_type"],
        computed_value: v as Cell["computed_value"],
        format_id: null,
        format: null,
      } as Cell);
    });
  });
  return cells;
}

/** Run both engines on the same matrix+levels; return [ourSeq, refSeq] of row
 *  value-tuples (stringified identically) for the sorted data rows. */
function bothOrderings(
  matrix: Val[][],
  levelCols: { col: number; order: "asc" | "desc" }[],
  hasHeader: boolean,
  caseSensitive: boolean,
): [string[][], string[][]] {
  const startRow = 1;
  const startCol = 1;
  const nCols = matrix[0].length;
  const cells = makeCells(matrix, startRow, startCol);
  const range: RangeBounds = { startRow, endRow: startRow + matrix.length - 1, startCol, endCol: startCol + nCols - 1 };

  const levels: CustomSortLevel[] = levelCols.map((l, i) => ({
    id: `L${i}`,
    columnIdx: startCol + l.col, // absolute column (matches Cell.col)
    sortOn: "value",
    order: l.order,
    colorValue: "",
    colorPosition: "top",
  }));
  const updates = buildCustomSortUpdates(cells, range, levels, hasHeader, { caseSensitive, byRow: false });

  // Reconstruct our sorted data rows from the update payloads.
  const dataStart = hasHeader ? startRow + 1 : startRow;
  const byRowCol = new Map<string, string>();
  for (const u of updates) byRowCol.set(`${u.row}:${u.col}`, u.value);
  const ourSeq: string[][] = [];
  for (let r = dataStart; r <= range.endRow; r++) {
    const tuple: string[] = [];
    for (let c = startCol; c <= range.endCol; c++) tuple.push(byRowCol.get(`${r}:${c}`) ?? "");
    ourSeq.push(tuple);
  }

  // Reference ordering over the same data rows.
  const dataMatrix = matrix.slice(hasHeader ? 1 : 0);
  const refRows = dataMatrix.map((vals, id) => ({
    id,
    vals: Object.fromEntries(vals.map((v, c) => [startCol + c, v])) as Record<number, Val>,
  }));
  const refLevels = levelCols.map((l) => ({ column: startCol + l.col, ascending: l.order === "asc", caseSensitive }));
  const refSeq = refSort(refRows, refLevels).map((row) =>
    Array.from({ length: nCols }, (_, c) => stringify(row.vals[startCol + c])),
  );

  return [ourSeq, refSeq];
}

// ── Fixed edge cases ────────────────────────────────────────────────────────
describe("Custom Sort vs original rl_ms_excel — fixed edge cases", () => {
  const cases: { name: string; matrix: Val[][]; levels: { col: number; order: "asc" | "desc" }[]; header?: boolean; cs?: boolean }[] = [
    { name: "numbers asc", matrix: [[3], [1], [2], [10]], levels: [{ col: 0, order: "asc" }] },
    { name: "numbers desc", matrix: [[3], [1], [2], [10]], levels: [{ col: 0, order: "desc" }] },
    { name: "text mixed-case asc", matrix: [["banana"], ["Apple"], ["cherry"], ["apple"]], levels: [{ col: 0, order: "asc" }] },
    { name: "text desc case-sensitive", matrix: [["b"], ["A"], ["a"], ["B"]], levels: [{ col: 0, order: "desc" }], cs: true },
    { name: "numbers-before-text + blanks-last (asc)", matrix: [["x"], [""], [5], ["a"], [42], [null]], levels: [{ col: 0, order: "asc" }] },
    { name: "numbers-before-text (desc)", matrix: [["x"], [5], ["a"], [42]], levels: [{ col: 0, order: "desc" }] },
    { name: "booleans", matrix: [[true], [false], [true], [false]], levels: [{ col: 0, order: "asc" }] },
    { name: "multi-level group asc then score desc", matrix: [["B", 5], ["A", 1], ["A", 9], ["B", 7], ["A", 9]], levels: [{ col: 0, order: "asc" }, { col: 1, order: "desc" }] },
    { name: "with header pinned", matrix: [["Name", "Score"], ["Cy", 30], ["al", 10], ["Bo", 20]], levels: [{ col: 1, order: "asc" }], header: true },
  ];
  for (const c of cases) {
    it(c.name, () => {
      const [ours, ref] = bothOrderings(c.matrix, c.levels, c.header ?? false, c.cs ?? false);
      expect(ours).toEqual(ref);
    });
  }
});

// ── Seeded fuzz sweep ─────────────────────────────────────────────────────
describe("Custom Sort vs original — seeded fuzz (300 datasets)", () => {
  // Deterministic LCG so the sweep is reproducible.
  let seed = 0x2f6e2b1;
  const rnd = () => {
    seed = (seed * 1103515245 + 12345) & 0x7fffffff;
    return seed / 0x7fffffff;
  };
  const pick = <T,>(arr: T[]): T => arr[Math.floor(rnd() * arr.length)];
  const randVal = (): Val => {
    const k = rnd();
    if (k < 0.35) return Math.floor(rnd() * 200) - 50; // int (incl. negatives)
    if (k < 0.5) return Math.round((rnd() * 100 - 50) * 100) / 100; // float
    if (k < 0.85) return pick(["apple", "Apple", "banana", "Cherry", "cherry", "12", "9", "z", "A"]); // text (incl. numeric-looking + case)
    if (k < 0.93) return ""; // blank
    return pick([true, false]); // boolean
  };

  it("our ordering == reference ordering for every fuzzed dataset", () => {
    let checked = 0;
    for (let t = 0; t < 300; t++) {
      const nCols = 1 + Math.floor(rnd() * 3); // 1..3 cols
      const nRows = 2 + Math.floor(rnd() * 8); // 2..9 rows
      const matrix: Val[][] = Array.from({ length: nRows }, () => Array.from({ length: nCols }, randVal));
      const nLevels = 1 + Math.floor(rnd() * Math.min(3, nCols));
      const usedCols = new Set<number>();
      const levels: { col: number; order: "asc" | "desc" }[] = [];
      while (levels.length < nLevels) {
        const col = Math.floor(rnd() * nCols);
        if (usedCols.has(col)) continue; // distinct columns (WPS rejects dup column+sortOn)
        usedCols.add(col);
        levels.push({ col, order: rnd() < 0.5 ? "asc" : "desc" });
      }
      const header = rnd() < 0.3;
      const caseSensitive = rnd() < 0.3;
      const [ours, ref] = bothOrderings(matrix, levels, header, caseSensitive);
      expect(ours, `dataset #${t} diverged`).toEqual(ref);
      checked++;
    }
    expect(checked).toBe(300);
  });
});

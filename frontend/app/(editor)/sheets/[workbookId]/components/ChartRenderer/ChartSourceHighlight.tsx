"use client";

/**
 * ChartSourceHighlight — Excel-style colored outlines over the cells a chart is
 * built from, shown while the chart is selected.
 *
 * Each source COLUMN gets a distinct color (category column green, every series
 * column a rotating palette color) so the user can see at a glance which data
 * feeds the chart — mirroring the behaviour in rl_ms_excel's
 * ChartRangeSelectionOverlay + selectedChartDataHighlightRanges.
 *
 * Coordinates use the grid's default cell size (70×20). Charts in this app are
 * already positioned on that uniform basis, so the highlight lines up with the
 * visible cells on default sheets and scrolls with the grid content (it renders
 * inside the same scrolled overlay layer as the charts themselves).
 */

import { useMemo } from "react";
import type { Cell } from "@/sheets/types/Cell";
import { a1ToRange, colIndexToLetter } from "../../types";

const COL_W = 70;
const ROW_H = 20;

// Excel's rotating series palette (border + translucent fill).
const SERIES_COLORS: Array<{ border: string; fill: string }> = [
  { border: "#4472C4", fill: "rgba(68, 114, 196, 0.12)" }, // blue
  { border: "#ED7D31", fill: "rgba(237, 125, 49, 0.12)" }, // orange
  { border: "#A5A5A5", fill: "rgba(165, 165, 165, 0.12)" }, // gray
  { border: "#FFC000", fill: "rgba(255, 192, 0, 0.12)" }, // yellow
  { border: "#5B9BD5", fill: "rgba(91, 155, 213, 0.12)" }, // light blue
  { border: "#264478", fill: "rgba(38, 68, 120, 0.12)" }, // dark blue
];
const CATEGORY_COLOR = { border: "#70AD47", fill: "rgba(112, 173, 71, 0.12)" }; // green

export interface HighlightRange {
  r1: number; // 1-based, inclusive
  c1: number;
  r2: number;
  c2: number;
  border: string;
  fill: string;
}

/** Is this cell value numeric (matches extractMultiSeriesData's notion)? */
function isNumeric(cell: Cell | undefined): boolean {
  if (!cell) return false;
  if (cell.data_type === "number") return true;
  const v = cell.value;
  if (typeof v === "number") return true;
  if (typeof v === "string" && v.trim() !== "" && !Number.isNaN(Number(v))) return true;
  return false;
}

/**
 * Resolve a chart's value range to {r1,c1,r2,c2}. Uses the explicit data_range
 * if present; otherwise auto-detects the bounding box of all non-empty cells —
 * mirroring extractMultiSeriesData, so charts with NO stored data_range (e.g.
 * auto-detected line charts) still get a source highlight. Returns null when
 * the sheet has no data.
 */
function resolveBounds(
  cells: Cell[],
  dataRange: string | null | undefined,
): { r1: number; c1: number; r2: number; c2: number } | null {
  if (dataRange) {
    const parsed = a1ToRange(dataRange);
    if (parsed) return parsed;
  }
  let r1 = Infinity;
  let r2 = -Infinity;
  let c1 = Infinity;
  let c2 = -Infinity;
  let count = 0;
  for (const cell of cells) {
    if (cell.value == null || cell.value === "") continue;
    count++;
    if (cell.row < r1) r1 = cell.row;
    if (cell.row > r2) r2 = cell.row;
    if (cell.col < c1) c1 = cell.col;
    if (cell.col > c2) c2 = cell.col;
  }
  return count === 0 ? null : { r1, c1, r2, c2 };
}

/**
 * Split a chart's data range into colored highlight ranges, replicating
 * extractMultiSeriesData's category/header detection so the highlight matches
 * the columns the chart actually plots.
 */
export function computeChartHighlightRanges(
  cells: Cell[],
  dataRange: string | null | undefined,
): HighlightRange[] {
  const bounds = resolveBounds(cells, dataRange);
  if (!bounds) return [];
  const { r1, c1, r2, c2 } = bounds;

  // Index cells by "row,col" for O(1) lookup within the range.
  const at = new Map<string, Cell>();
  for (const cell of cells) {
    if (cell.row >= r1 && cell.row <= r2 && cell.col >= c1 && cell.col <= c2) {
      at.set(`${cell.row},${cell.col}`, cell);
    }
  }
  const get = (row: number, col: number) => at.get(`${row},${col}`);

  const colCount = c2 - c1 + 1;

  // Label (category) column: first column where strings outnumber numbers.
  let labelCol = -1;
  if (colCount >= 2) {
    for (let c = c1; c <= c2; c++) {
      let s = 0;
      let n = 0;
      for (let r = r1; r <= r2; r++) {
        const cell = get(r, c);
        if (!cell || cell.value == null || cell.value === "") continue;
        if (isNumeric(cell)) n++;
        else s++;
      }
      if (s > n) {
        labelCol = c;
        break;
      }
    }
  }

  // Header row: row r1 of every non-label column is non-numeric.
  let hasHeader = false;
  if (r2 > r1) {
    hasHeader = true;
    for (let c = c1; c <= c2; c++) {
      if (c === labelCol) continue;
      if (isNumeric(get(r1, c))) {
        hasHeader = false;
        break;
      }
    }
  }

  const ranges: HighlightRange[] = [];

  // Category column — full column (header + labels), green.
  if (labelCol >= 0) {
    ranges.push({ r1, c1: labelCol, r2, c2: labelCol, ...CATEGORY_COLOR });
  }

  // Each series column (non-label with ≥1 numeric value) — full column,
  // rotating palette color.
  let seriesIdx = 0;
  for (let c = c1; c <= c2; c++) {
    if (c === labelCol) continue;
    let hasNum = false;
    for (let r = hasHeader ? r1 + 1 : r1; r <= r2; r++) {
      if (isNumeric(get(r, c))) {
        hasNum = true;
        break;
      }
    }
    if (!hasNum) continue;
    const color = SERIES_COLORS[seriesIdx % SERIES_COLORS.length];
    ranges.push({ r1, c1: c, r2, c2: c, border: color.border, fill: color.fill });
    seriesIdx++;
  }

  return ranges;
}

export interface ChartRangeAnalysis {
  /** A1 range of the category labels (data rows of the label column), or null. */
  categoryRange: string | null;
  /** The category label texts (data rows of the label column). These are the
   *  names that become the series after a Switch Row/Column transpose. */
  categories: string[];
  /** One entry per plotted series: display name, its name-cell A1 ref (the
   *  header cell, when present), and its value-cells A1 range. */
  series: Array<{ name: string; nameRef: string | null; valueRange: string }>;
}

/**
 * Resolve a chart's data range into its category range + per-series ranges,
 * using the same category/header detection the renderer uses — so the sidebar
 * shows exactly what the chart plots (Excel-style "Horizontal Axis · Category"
 * + auto-detected Series). Empty when the range can't be parsed.
 */
export function analyzeChartRange(
  cells: Cell[],
  dataRange: string | null | undefined,
): ChartRangeAnalysis {
  const empty: ChartRangeAnalysis = { categoryRange: null, categories: [], series: [] };
  const bounds = resolveBounds(cells, dataRange);
  if (!bounds) return empty;
  const { r1, c1, r2, c2 } = bounds;

  const at = new Map<string, Cell>();
  for (const cell of cells) {
    if (cell.row >= r1 && cell.row <= r2 && cell.col >= c1 && cell.col <= c2) {
      at.set(`${cell.row},${cell.col}`, cell);
    }
  }
  const get = (row: number, col: number) => at.get(`${row},${col}`);
  const colCount = c2 - c1 + 1;

  let labelCol = -1;
  if (colCount >= 2) {
    for (let c = c1; c <= c2; c++) {
      let s = 0;
      let n = 0;
      for (let r = r1; r <= r2; r++) {
        const cell = get(r, c);
        if (!cell || cell.value == null || cell.value === "") continue;
        if (isNumeric(cell)) n++;
        else s++;
      }
      if (s > n) {
        labelCol = c;
        break;
      }
    }
  }

  let hasHeader = false;
  if (r2 > r1) {
    hasHeader = true;
    for (let c = c1; c <= c2; c++) {
      if (c === labelCol) continue;
      if (isNumeric(get(r1, c))) {
        hasHeader = false;
        break;
      }
    }
  }

  const dataStartRow = hasHeader ? r1 + 1 : r1;
  const L = colIndexToLetter;

  const categoryRange =
    labelCol >= 0
      ? `${L(labelCol)}${dataStartRow}:${L(labelCol)}${r2}`
      : null;
  // Category label texts (used by the sidebar to show the transposed series
  // names when Switch Row/Column is on). When there's no label column, fall
  // back to 1-based row indices ("1", "2", …) — this MUST match the renderer's
  // extractMultiSeriesData category logic so the sidebar's swapped Series list
  // shows exactly the series the legend plots (no sidebar/render divergence).
  const rowCount = r2 - dataStartRow + 1;
  const categories: string[] =
    labelCol >= 0
      ? Array.from({ length: rowCount }, (_, k) => {
          const cell = get(dataStartRow + k, labelCol);
          return cell?.value != null ? String(cell.value) : "";
        })
      : Array.from({ length: rowCount }, (_, k) => String(k + 1));

  const series: ChartRangeAnalysis["series"] = [];
  let idx = 0;
  for (let c = c1; c <= c2; c++) {
    if (c === labelCol) continue;
    let hasNum = false;
    for (let r = dataStartRow; r <= r2; r++) {
      if (isNumeric(get(r, c))) {
        hasNum = true;
        break;
      }
    }
    if (!hasNum) continue;
    let name = `Series ${idx + 1}`;
    let nameRef: string | null = null;
    if (hasHeader) {
      const h = get(r1, c);
      if (h?.value != null && String(h.value).length > 0) name = String(h.value);
      nameRef = `${L(c)}${r1}`; // the header cell, e.g. C1
    }
    series.push({ name, nameRef, valueRange: `${L(c)}${dataStartRow}:${L(c)}${r2}` });
    idx++;
  }

  return { categoryRange, categories, series };
}

/**
 * Format an A1 ref/range into an Excel-style absolute formula reference, e.g.
 * "C1" → "=Sheet1!$C$1", "C2:C7" → "=Sheet1!$C$2:$C$7". Returns "" for null.
 */
export function toFormulaRef(sheetName: string, a1: string | null | undefined): string {
  if (!a1) return "";
  const abs = (cell: string) => cell.replace(/^([A-Za-z]+)(\d+)$/, "$$$1$$$2");
  const parts = a1.split(":").map((p) => abs(p.trim()));
  return `=${sheetName}!${parts.join(":")}`;
}

// ── Auto value-axis bounds (for the sidebar's Vertical Axis section) ─────────
function niceNum(range: number, round: boolean): number {
  if (range <= 0) return 1;
  const exp = Math.floor(Math.log10(range));
  const frac = range / Math.pow(10, exp);
  let nice: number;
  if (round) nice = frac < 1.5 ? 1 : frac < 3 ? 2 : frac < 7 ? 5 : 10;
  else nice = frac <= 1 ? 1 : frac <= 2 ? 2 : frac <= 5 ? 5 : 10;
  return nice * Math.pow(10, exp);
}

export interface AxisBounds {
  min: number;
  max: number;
  majorUnit: number;
}

/**
 * Resolve the "automatic" value-axis bounds for a chart from its data — the
 * same nice-rounded [min, max] + major unit the renderer derives. Used to show
 * real numbers in the sidebar's Minimum/Maximum/Unit fields (Excel shows the
 * auto values, not blanks). Includes zero so negatives are represented.
 */
export function autoAxisBounds(
  cells: Cell[],
  dataRange: string | null | undefined,
): AxisBounds | null {
  const bounds = resolveBounds(cells, dataRange);
  if (!bounds) return null;
  const { r1, c1, r2, c2 } = bounds;
  const at = new Map<string, Cell>();
  for (const cell of cells) {
    if (cell.row >= r1 && cell.row <= r2 && cell.col >= c1 && cell.col <= c2) {
      at.set(`${cell.row},${cell.col}`, cell);
    }
  }
  const get = (row: number, col: number) => at.get(`${row},${col}`);

  // Detect the label column so we exclude it from the value range.
  const colCount = c2 - c1 + 1;
  let labelCol = -1;
  if (colCount >= 2) {
    for (let c = c1; c <= c2; c++) {
      let s = 0;
      let n = 0;
      for (let r = r1; r <= r2; r++) {
        const cell = get(r, c);
        if (!cell || cell.value == null || cell.value === "") continue;
        if (isNumeric(cell)) n++;
        else s++;
      }
      if (s > n) {
        labelCol = c;
        break;
      }
    }
  }

  const values: number[] = [];
  for (let c = c1; c <= c2; c++) {
    if (c === labelCol) continue;
    for (let r = r1; r <= r2; r++) {
      const cell = get(r, c);
      if (cell && isNumeric(cell)) values.push(Number(cell.value));
    }
  }
  if (values.length === 0) return null;

  const dataMin = Math.min(0, ...values);
  const dataMax = Math.max(0, ...values);
  const span = niceNum(dataMax - dataMin || 1, false);
  const majorUnit = niceNum(span / 5, true);
  const min = Math.floor(dataMin / majorUnit) * majorUnit;
  const max = Math.ceil(dataMax / majorUnit) * majorUnit;
  return { min, max, majorUnit };
}

interface ChartSourceHighlightProps {
  cells: Cell[];
  dataRange: string | null | undefined;
}

export function ChartSourceHighlight({ cells, dataRange }: ChartSourceHighlightProps) {
  const ranges = useMemo(
    () => computeChartHighlightRanges(cells, dataRange),
    [cells, dataRange],
  );
  if (ranges.length === 0) return null;

  return (
    <>
      {ranges.map((rg, i) => {
        const left = (rg.c1 - 1) * COL_W;
        const top = (rg.r1 - 1) * ROW_H;
        const width = (rg.c2 - rg.c1 + 1) * COL_W;
        const height = (rg.r2 - rg.r1 + 1) * ROW_H;
        return (
          <div
            key={i}
            style={{
              position: "absolute",
              left,
              top,
              width,
              height,
              background: rg.fill,
              border: `2px solid ${rg.border}`,
              boxSizing: "border-box",
              pointerEvents: "none",
              // Source-cell outlines are grid-layer markers; a chart is a
              // floating object that must occlude them when dragged over its
              // own source. Sit below the selected chart tile (z 30) — matching
              // the FormulaRangeHighlights convention (z 25) — not above it.
              zIndex: 25,
            }}
          />
        );
      })}
    </>
  );
}

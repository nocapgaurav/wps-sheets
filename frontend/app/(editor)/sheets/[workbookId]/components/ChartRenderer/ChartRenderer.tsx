"use client";

import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type JSX } from "react";
import type { Cell } from "@/sheets/types/Cell";
import { useUpdateChart, useDeleteChart } from "@/sheets/hooks/useSheetCharts";
import {
  parseChartConfig,
  type ChartStyles,
  type StyleSectionKey,
} from "./ChartEditorSidebar";
import { ChartElementsPopover } from "./ChartElementsPopover";
import { ChartStylesPopover } from "./ChartStylesPopover";
import { ChartTypePicker } from "./ChartTypePicker";
import { BarChart } from "./BarChart";
import { LineChart } from "./LineChart";
import { PieChart } from "./PieChart";
import { AreaChart } from "./AreaChart";
import { ScatterChart } from "./ScatterChart";
import { StockChart } from "./StockChart";
import { RadarChart } from "./RadarChart";
import { ComboChart } from "./ComboChart";
import { ChartSourceHighlight, analyzeChartRange } from "./ChartSourceHighlight";
import { SparklineChart } from "./SparklineChart";
import { DEFAULT_BASE_FONT, DEFAULT_CHART_TITLES, DEFAULT_DATA_LABEL, type BaseFont, type ChartTitles, type AxisLabelStyle, type DataLabelStyle } from "./chartCartesian";

const COL_WIDTH = 70;
const ROW_HEIGHT = 18;

// Default palette for series colors — Excel/WPS "Office" theme defaults so the
// clone's series colours match the reference (Revenue blue, Profit orange, …).
const DEFAULT_COLORS = [
  "#4472C4",
  "#ED7D31",
  "#A5A5A5",
  "#FFC000",
  "#5B9BD5",
  "#70AD47",
  "#264478",
  "#9E480E",
];

export interface ChartSeries {
  name: string;
  range: string;
  color?: string;
  /** Per-series show/hide from the sidebar Series section. */
  hidden?: boolean;
}

export interface Chart {
  id: number;
  sheet_id: number;
  anchor_row: number;
  anchor_col: number;
  width_px: number;
  height_px: number;
  type: "bar" | "line" | "pie" | string;
  subtype?: string | null;
  title?: string | null;
  data_range?: string | null;
  series_json?: string | null;
}

interface SeriesPoint {
  label: string;
  // `null` = empty source cell under "Show empty cell as = Air" (gap, no label).
  value: number | null;
  color: string;
}

/** Draggable / editable chart elements, keyed to match `data-chart-el`. */
type ChartElKey = "chart-title" | "v-axis-title" | "h-axis-title" | "legend";

/** Parse series_json into array of ChartSeries. Handles both legacy [..] and
 *  new {series: [..], styles: {..}} shapes. */
function parseSeries(seriesJson: string | null | undefined): ChartSeries[] {
  if (!seriesJson) return [];
  try {
    const parsed = JSON.parse(seriesJson);
    if (Array.isArray(parsed)) return parsed as ChartSeries[];
    if (parsed && typeof parsed === "object" && Array.isArray(parsed.series)) {
      return parsed.series as ChartSeries[];
    }
  } catch {
    // ignore
  }
  return [];
}

/** Parse a Vertical-Axis bound/unit override → number | null. "" / non-numeric
 *  → null (automatic). Unlike `parseFloat(...) || null`, an explicit 0 is kept. */
function parseBound(v: unknown): number | null {
  if (v === "" || v == null) return null;
  const n = parseFloat(String(v));
  return Number.isFinite(n) ? n : null;
}

/** Parse styles blob — defaults used when missing. */
function parseStyles(seriesJson: string | null | undefined): {
  showDataLabels: boolean;
  borderColor: string;
  gapWidth: number;
  seriesColor: string;
  seriesColors: string[];
  pieStartAngle: number;
  pieExplosion: number;
  axisFont: string;
  axisFontSize: number;
  axisColor: string;
  axisBold: boolean;
  axisItalic: boolean;
  axisNumberFormat: string;
  catFont: string;
  catFontSize: number;
  catColor: string;
  catBold: boolean;
  catItalic: boolean;
  showTrendline: boolean;
  reverseOrder: boolean;
  swapAxes: boolean;
  swapSeries: { row: number; name?: string; range?: string; hidden?: boolean; color?: string }[];
  seriesCleared: boolean;
  yMin: number | null;
  yMax: number | null;
  yUnit: number | null;
  // Element visibility flags (controlled by ChartElementsPopover).
  showTitle: boolean;
  showAxes: boolean;
  showAxisTitles: boolean;
  showGridLines: boolean;
  showLegend: boolean;
  showErrorBars: boolean;
  showDataTable: boolean;
  /** "Show empty cell as" — Air renders empties as gaps, Zero as 0. */
  emptyAs: "air" | "zero";
  titles: ChartTitles;
  dataLabel: DataLabelStyle;
  baseFont: BaseFont;
} {
  const def = {
    showDataLabels: false,
    borderColor: "#d9d9d9",
    gapWidth: 219, // WPS default column gap-width (%) — verified against live original
    seriesColor: "",
    seriesColors: [] as string[],
    pieStartAngle: 0,
    pieExplosion: 0,
    axisFont: "SimSun",
    axisFontSize: 9,
    axisColor: "#595959",
    axisBold: false,
    axisItalic: false,
    axisNumberFormat: "From source data",
    // Category-axis defaults: family/size inherit the base font; colour matches
    // the global text colour (#595959) so the horizontal axis shows the same
    // settings as the global "Chart Colors and Font" section by default.
    catFont: "SimSun",
    catFontSize: 12,
    catColor: "#595959",
    catBold: false,
    catItalic: false,
    showTrendline: false,
    reverseOrder: false,
    swapAxes: false,
    swapSeries: [] as { row: number; name?: string; range?: string; hidden?: boolean; color?: string }[],
    seriesCleared: false,
    yMin: null as number | null,
    yMax: null as number | null,
    yUnit: null as number | null,
    showTitle: true,
    showAxes: true,
    showAxisTitles: false,
    showGridLines: true,
    // WPS shows a legend by default for charts with multiple series. The
    // renderers only paint it when there is something to label, so defaulting
    // this ON matches the reference without cluttering single-series charts.
    showLegend: true,
    showErrorBars: false,
    showDataTable: false,
    emptyAs: "air" as "air" | "zero",
    titles: DEFAULT_CHART_TITLES,
    dataLabel: DEFAULT_DATA_LABEL,
    baseFont: DEFAULT_BASE_FONT,
  };
  if (!seriesJson) return def;
  try {
    const parsed = JSON.parse(seriesJson);
    if (parsed && typeof parsed === "object" && !Array.isArray(parsed) && parsed.styles) {
      const s = parsed.styles;
      // Chart-wide base font ("Chart Colors and Font"). This is the master
      // typography for the whole chart.
      const base: BaseFont = {
        family: typeof s.fontFamily === "string" && s.fontFamily ? s.fontFamily : DEFAULT_BASE_FONT.family,
        size: typeof s.fontSize === "number" ? s.fontSize : DEFAULT_BASE_FONT.size,
        bold: !!s.fontBold,
        italic: !!s.fontItalic,
      };
      // Per-element text (axis ticks / data labels / titles) inherits the base
      // font family until its own picker is changed away from the factory
      // default. Storage is dense (every key always present), so "still the
      // factory family" == "untouched" == inherit the chart base font.
      const inheritFamily = (f: unknown): string =>
        typeof f === "string" && f && f !== DEFAULT_BASE_FONT.family ? f : base.family;
      // Per-element text size scales WITH the chart base size until its own
      // picker is changed away from the factory default — so bumping the global
      // "Chart Colors and Font" size grows the axis ticks proportionally, while
      // the factory default (base = 12) leaves the element at its own factory
      // size (e.g. 9px axis) so untouched charts look unchanged.
      const inheritSize = (n: unknown, factory: number): number =>
        typeof n === "number" && n !== factory
          ? n
          : Math.round((factory * base.size) / DEFAULT_BASE_FONT.size);
      const titleStyle = <T extends { font: string; bold: boolean; italic: boolean }>(
        d: T,
        raw: Partial<T> = {},
      ): T => {
        const merged = { ...d, ...raw };
        return {
          ...merged,
          font: inheritFamily(merged.font),
          // Read the element's own bold/italic STRAIGHT — never OR with the
          // global base, or an individual un-bold (e.g. un-bolding one axis)
          // could never take effect while the chart-wide font is bold. A global
          // change still reaches every element via setGlobalFont's eager cascade
          // (it writes each element's own flag); the per-element override then
          // wins. (Last write wins.)
          bold: !!merged.bold,
          italic: !!merged.italic,
        };
      };
      return {
        showDataLabels: !!s.showDataLabels,
        borderColor: typeof s.borderColor === "string" ? s.borderColor : def.borderColor,
        gapWidth: typeof s.gapWidth === "number" ? s.gapWidth : def.gapWidth,
        seriesColor: typeof s.seriesColor === "string" ? s.seriesColor : def.seriesColor,
        seriesColors: Array.isArray(s.seriesColors) ? (s.seriesColors as string[]) : def.seriesColors,
        pieStartAngle: typeof s.pieStartAngle === "number" ? s.pieStartAngle : def.pieStartAngle,
        pieExplosion: typeof s.pieExplosion === "number" ? s.pieExplosion : def.pieExplosion,
        axisFont: inheritFamily(s.axisFont),
        axisFontSize: inheritSize(s.axisFontSize, def.axisFontSize),
        axisColor: typeof s.axisColor === "string" ? s.axisColor : def.axisColor,
        axisBold: !!s.axisBold,
        axisItalic: !!s.axisItalic,
        axisNumberFormat: typeof s.axisNumberFormat === "string" ? s.axisNumberFormat : def.axisNumberFormat,
        // Category (horizontal) axis: family/size lazily inherit the base font
        // (same rule as axisFont); colour/bold/italic are read straight so they
        // only change when the Horizontal Axis picker is touched.
        catFont: inheritFamily(s.catFont),
        catFontSize: inheritSize(s.catFontSize, def.catFontSize),
        catColor: typeof s.catColor === "string" ? s.catColor : def.catColor,
        catBold: !!s.catBold,
        catItalic: !!s.catItalic,
        showTrendline: !!s.showTrendline,
        reverseOrder: !!s.reverseOrder,
        swapAxes: !!s.swapAxes,
        swapSeries: Array.isArray(s.swapSeries) ? (s.swapSeries as { row: number; name?: string; range?: string; hidden?: boolean; color?: string }[]) : [],
        seriesCleared: !!s.seriesCleared,
        // parseBound keeps an explicit 0 (the old `|| null` collapsed 0 → auto).
        yMin: parseBound(s.yMin),
        yMax: parseBound(s.yMax),
        yUnit: parseBound(s.yUnit),
        showTitle: s.showTitle !== false,
        showAxes: s.showAxes !== false,
        showAxisTitles: !!s.showAxisTitles,
        showGridLines: s.showGridLines !== false,
        showLegend: !!s.showLegend,
        showErrorBars: !!s.showErrorBars,
        showDataTable: !!s.showDataTable,
        emptyAs: s.emptyAs === "zero" ? "zero" : "air",
        titles: {
          chart: titleStyle(DEFAULT_CHART_TITLES.chart, s.titles?.chart ?? {}),
          hAxis: titleStyle(DEFAULT_CHART_TITLES.hAxis, s.titles?.hAxis ?? {}),
          vAxis: titleStyle(DEFAULT_CHART_TITLES.vAxis, s.titles?.vAxis ?? {}),
        },
        dataLabel: {
          font: inheritFamily(s.labelFontFamily),
          size: typeof s.labelFontSize === "number" ? s.labelFontSize : DEFAULT_DATA_LABEL.size,
          bold: !!s.labelFontBold,
          italic: !!s.labelFontItalic,
          contains: {
            value: s.labelContains?.value !== false,
            percentage: !!s.labelContains?.percentage,
            categoryName: !!s.labelContains?.categoryName,
            seriesName: !!s.labelContains?.seriesName,
            valueFromCell: !!s.labelContains?.valueFromCell,
            showLeaderLines: !!s.labelContains?.showLeaderLines,
            legendKey: !!s.labelContains?.legendKey,
          },
          position: typeof s.labelPosition === "string" ? s.labelPosition : DEFAULT_DATA_LABEL.position,
          numberFormat: typeof s.labelNumberFormat === "string" ? s.labelNumberFormat : DEFAULT_DATA_LABEL.numberFormat,
        },
        baseFont: base,
      };
    }
  } catch {
    // ignore
  }
  return def;
}

/**
 * Parse an A1 range like "B2:D5" (or single-cell "B2") into row/col bounds.
 * Returns null if the input doesn't parse — caller falls back to viewport data.
 */
function parseA1Range(
  raw: string | null | undefined,
): { r1: number; r2: number; c1: number; c2: number } | null {
  if (!raw) return null;
  const noSheet = raw.includes("!") ? raw.slice(raw.indexOf("!") + 1) : raw;
  const match = noSheet.match(/^([A-Z]+)(\d+)(?::([A-Z]+)(\d+))?$/);
  if (!match) return null;
  const lettersToIndex = (s: string): number => {
    let n = 0;
    for (const ch of s) n = n * 26 + (ch.charCodeAt(0) - 64);
    return n;
  };
  const [, sc, sr, ec, er] = match;
  const c1 = lettersToIndex(sc);
  const r1 = parseInt(sr, 10);
  const c2 = ec ? lettersToIndex(ec) : c1;
  const r2 = er ? parseInt(er, 10) : r1;
  return {
    r1: Math.min(r1, r2),
    r2: Math.max(r1, r2),
    c1: Math.min(c1, c2),
    c2: Math.max(c1, c2),
  };
}

/** Build a 2D grid of cell values inside the bounds (row-major). Missing
 *  cells become null. */
function gridFromBounds(
  cells: Cell[],
  bounds: { r1: number; r2: number; c1: number; c2: number },
): Array<Array<{ value: unknown; isNumber: boolean } | null>> {
  const rows = bounds.r2 - bounds.r1 + 1;
  const colsN = bounds.c2 - bounds.c1 + 1;
  const grid: Array<Array<{ value: unknown; isNumber: boolean } | null>> =
    Array.from({ length: rows }, () => Array(colsN).fill(null));
  for (const c of cells) {
    if (c.row < bounds.r1 || c.row > bounds.r2) continue;
    if (c.col < bounds.c1 || c.col > bounds.c2) continue;
    const rr = c.row - bounds.r1;
    const cc = c.col - bounds.c1;
    const num =
      c.data_type === "number" ||
      (typeof c.value === "string" && /^-?\d+(\.\d+)?$/.test(c.value.trim()));
    grid[rr][cc] = { value: c.value, isNumber: !!num };
  }
  return grid;
}

/** Normalise a stored series ref ("=Sales!$C$9" / "C10:C13") to bare A1
 *  ("C9" / "C10:C13") so parseA1Range can consume it. */
function normalizeRef(s: string | null | undefined): string {
  if (!s) return "";
  let v = s.trim();
  if (v.startsWith("=")) v = v.slice(1);
  if (v.includes("!")) v = v.slice(v.indexOf("!") + 1);
  return v.replace(/\$/g, "").toUpperCase();
}

/** Read a 1-D vector of values from a picked Values range, aligned to `len`
 *  (the category count). Single-column ranges read down the rows, single-row
 *  ranges across the cols, rectangular ranges take the first column. Non-numeric
 *  / blank cells become null (Air) or 0 (Zero). Returns null if the range is
 *  unparseable, so callers can fall back to an auto-detected column. */
function resolveRangeValues(
  cells: Cell[],
  rangeA1: string | null | undefined,
  len: number,
  emptyAs: "air" | "zero",
): (number | null)[] | null {
  const bounds = parseA1Range(normalizeRef(rangeA1));
  if (!bounds) return null;
  const grid = gridFromBounds(cells, bounds);
  if (grid.length === 0) return null;
  const width = bounds.c2 - bounds.c1 + 1;
  const flat: (number | null)[] = [];
  const push = (cell: { value: unknown; isNumber: boolean } | null) => {
    const empty = !cell || cell.value == null || String(cell.value).trim() === "";
    if (empty) { flat.push(emptyAs === "air" ? null : 0); return; }
    const v = typeof cell.value === "number" ? cell.value : parseFloat(String(cell.value));
    flat.push(Number.isNaN(v) ? (emptyAs === "air" ? null : 0) : v);
  };
  if (width === 1) for (const row of grid) push(row[0]);
  else if (grid.length === 1) for (const cell of grid[0]) push(cell);
  else for (const row of grid) push(row[0]);
  // Align to the category count: pad short ranges with null, truncate long ones.
  return Array.from({ length: len }, (_, i) => (i < flat.length ? flat[i] : null));
}

/** Resolve a series Name. A formula ref ("=Sheet!$C$9") resolves to the
 *  referenced cell's text (Excel "name from cell"); a plain string is a literal
 *  legend label; empty → null so the caller falls back to the column header. */
function resolveSeriesName(cells: Cell[], name: string | null | undefined): string | null {
  if (!name) return null;
  const t = name.trim();
  if (!t) return null;
  if (!t.startsWith("=")) return t;
  const bounds = parseA1Range(normalizeRef(t));
  if (!bounds) return null;
  const cell = cells.find((c) => c.row === bounds.r1 && c.col === bounds.c1);
  return cell?.value != null && String(cell.value).length > 0 ? String(cell.value) : null;
}

/** Extract { label, value, color } points from a data range. Detects the
 *  first non-numeric column as category labels — falls back to row index. */
function extractSeriesData(
  cells: Cell[],
  series: ChartSeries[],
  color: string,
  dataRange: string | null | undefined,
  emptyAs: "air" | "zero" = "zero",
): SeriesPoint[] {
  const bounds = parseA1Range(dataRange);

  // No bounds → flat list of all numeric cells (legacy fallback). Rotate the
  // palette so pie / doughnut slices are visually distinct out of the box.
  if (!bounds) {
    return cells
      .filter((c) => c.data_type === "number")
      .slice(0, 20)
      .map((c, i) => ({
        label: String(c.col),
        value: typeof c.value === "number" ? c.value : parseFloat(String(c.value ?? "0")) || 0,
        color: series[i]?.color ?? DEFAULT_COLORS[i % DEFAULT_COLORS.length],
      }));
  }

  const grid = gridFromBounds(cells, bounds);
  if (grid.length === 0) return [];
  const colsN = grid[0]?.length ?? 0;

  // Detect a label column: the first column whose majority of cells is non-numeric.
  // If the range has only 1 column we use row index as the label.
  let labelCol = -1;
  if (colsN >= 2) {
    for (let c = 0; c < colsN; c++) {
      let strCount = 0;
      let numCount = 0;
      for (const row of grid) {
        const cell = row[c];
        if (!cell) continue;
        if (cell.isNumber) numCount += 1;
        else strCount += 1;
      }
      if (strCount > numCount) { labelCol = c; break; }
    }
  }

  // Value column: first numeric column to the right of labelCol (or, if no
  // label column, the first numeric column).
  let valueCol = -1;
  for (let c = labelCol + 1; c < colsN; c++) {
    let numCount = 0;
    for (const row of grid) {
      const cell = row[c];
      if (cell?.isNumber) numCount += 1;
    }
    if (numCount > 0) { valueCol = c; break; }
  }
  if (valueCol === -1) {
    // No clean structure — pick whichever column has the most numbers.
    let best = -1;
    let bestN = 0;
    for (let c = 0; c < colsN; c++) {
      let n = 0;
      for (const row of grid) if (row[c]?.isNumber) n += 1;
      if (n > bestN) { bestN = n; best = c; }
    }
    valueCol = best;
  }
  if (valueCol === -1) return [];

  const points: SeriesPoint[] = [];
  grid.forEach((row, idx) => {
    const valCell = row[valueCol];
    // A MISSING cell (no row) or a present-but-blank value cell is a gap under
    // Air and a zero under Zero — it must still occupy its category slot, NOT be
    // skipped (skipping makes the line connect straight across instead of
    // dropping to 0 / breaking).
    const isEmpty = !valCell || valCell.value == null || String(valCell.value).trim() === "";
    const valNum: number | null = isEmpty
      ? (emptyAs === "air" ? null : 0)
      : typeof valCell.value === "number"
        ? valCell.value
        : parseFloat(String(valCell.value)) || 0;
    let label: string;
    if (labelCol >= 0) {
      const lc = row[labelCol];
      label = lc ? String(lc.value ?? "") : "";
    } else {
      label = String(idx + 1);
    }
    // Rotate palette colours per point so pie/doughnut slices render with
    // distinct fills out of the box. The `color` arg is the default series
    // colour and is used only when the user has explicitly set it.
    const fallback =
      color && color.length > 0
        ? color
        : DEFAULT_COLORS[idx % DEFAULT_COLORS.length];
    points.push({ label, value: valNum, color: series[idx]?.color ?? fallback });
  });
  return points;
}

/** Multi-series view of a data range — one series per numeric column.
 *  Used by stacked/clustered renderers. Falls back to single-series when the
 *  range has only one value column (i.e. behaves like extractSeriesData). */
export interface MultiSeriesData {
  categories: string[];
  // `null` = an empty source cell when "Show empty cell as" is Air (renders as
  // a gap, no data label). When the setting is Zero, empties are 0 instead.
  series: { name: string; color: string; values: (number | null)[] }[];
}

function extractMultiSeriesData(
  cells: Cell[],
  dataRange: string | null | undefined,
  emptyAs: "air" | "zero" = "zero",
): MultiSeriesData {
  // When the chart has no explicit data_range, auto-detect the largest
  // contiguous rectangle of non-empty cells around the densest region —
  // matches WPS/Excel "Insert chart" behaviour when the cursor is inside a
  // data block. We compute the bounding rect of all populated cells; if it's
  // too sparse the multi-series detector below will return <2 series and the
  // single-series renderer will take over.
  let bounds = parseA1Range(dataRange);
  if (!bounds) {
    let r1 = Infinity, r2 = -Infinity, c1 = Infinity, c2 = -Infinity;
    let count = 0;
    for (const cell of cells) {
      if (cell.value == null || cell.value === "") continue;
      count++;
      if (cell.row < r1) r1 = cell.row;
      if (cell.row > r2) r2 = cell.row;
      if (cell.col < c1) c1 = cell.col;
      if (cell.col > c2) c2 = cell.col;
    }
    if (count === 0) return { categories: [], series: [] };
    bounds = { r1, r2, c1, c2 };
  }
  const grid = gridFromBounds(cells, bounds);
  if (grid.length === 0) return { categories: [], series: [] };
  const colsN = grid[0]?.length ?? 0;

  // Detect label column (first column where strings outnumber numbers).
  let labelCol = -1;
  if (colsN >= 2) {
    for (let c = 0; c < colsN; c++) {
      let s = 0, n = 0;
      for (const row of grid) {
        const cell = row[c];
        if (!cell) continue;
        if (cell.isNumber) n++;
        else s++;
      }
      if (s > n) { labelCol = c; break; }
    }
  }

  // Optional header row: if row 0 of every non-label column is non-numeric,
  // it's a series-name header. Skip it for category extraction.
  let hasHeader = false;
  if (grid.length > 1) {
    let nonNumHeader = true;
    for (let c = 0; c < colsN; c++) {
      if (c === labelCol) continue;
      const cell = grid[0][c];
      if (cell && cell.isNumber) { nonNumHeader = false; break; }
    }
    hasHeader = nonNumHeader;
  }

  const dataStart = hasHeader ? 1 : 0;

  // Categories from the label column (or row index as fallback).
  const categories: string[] = [];
  for (let r = dataStart; r < grid.length; r++) {
    if (labelCol >= 0) {
      const c = grid[r][labelCol];
      categories.push(c ? String(c.value ?? "") : "");
    } else {
      categories.push(String(r - dataStart + 1));
    }
  }

  // Every non-label column with at least one numeric value becomes a series.
  const series: MultiSeriesData["series"] = [];
  let seriesIdx = 0;
  for (let c = 0; c < colsN; c++) {
    if (c === labelCol) continue;
    let numCount = 0;
    for (let r = dataStart; r < grid.length; r++) {
      if (grid[r][c]?.isNumber) numCount++;
    }
    if (numCount === 0) continue;

    // Series name: header cell if present, else "Series N".
    let name = `Series ${seriesIdx + 1}`;
    if (hasHeader) {
      const headerCell = grid[0][c];
      if (headerCell?.value != null && String(headerCell.value).length > 0) {
        name = String(headerCell.value);
      }
    }

    const values: (number | null)[] = [];
    for (let r = dataStart; r < grid.length; r++) {
      const cell = grid[r][c];
      // An empty source cell (missing, null, or blank/whitespace string) is a
      // gap under Air and a zero under Zero.
      const isEmpty = !cell || cell.value == null || String(cell.value).trim() === "";
      if (isEmpty) {
        values.push(emptyAs === "air" ? null : 0);
        continue;
      }
      const v =
        typeof cell.value === "number"
          ? cell.value
          : parseFloat(String(cell.value)) || 0;
      values.push(v);
    }

    series.push({
      name,
      color: DEFAULT_COLORS[seriesIdx % DEFAULT_COLORS.length],
      values,
    });
    seriesIdx++;
  }

  return { categories, series };
}

interface ChartRendererProps {
  charts: Chart[];
  cells: Cell[];
  /** Open the page-level Edit Chart sidebar for a chart (+ optional section). */
  onOpenChartSidebar?: (chartId: number, section?: StyleSectionKey) => void;
  /**
   * Fires whenever the selected chart changes — null when the chart loses
   * focus (clicked outside). The page greys (does not close) the Edit Chart
   * sidebar once its target chart is no longer selected.
   */
  onSelectionChange?: (chartId: number | null) => void;
  /**
   * True while the Edit Chart sidebar is in grid range-picking mode. Clicks on
   * the grid during picking are the user choosing a range — they must NOT
   * deselect the chart (which would grey/teardown the sidebar mid-pick).
   */
  suppressDeselect?: boolean;
}

type ResizeDir = "n" | "s" | "e" | "w" | "ne" | "nw" | "se" | "sw";

export function ChartRenderer({ charts, cells, onOpenChartSidebar, onSelectionChange, suppressDeselect }: ChartRendererProps) {
  // One-chart-at-a-time selection model (matches WPS / Excel).
  const [selectedId, setSelectedId] = useState<number | null>(null);

  // Notify the page whenever selection changes so it can dock/close the
  // sidebar in lockstep with focus.
  useEffect(() => {
    onSelectionChange?.(selectedId);
  }, [selectedId, onSelectionChange]);

  // Click outside any chart deselects.
  useEffect(() => {
    if (selectedId === null) return;
    const handler = (e: MouseEvent) => {
      // While range-picking, a grid click is the user choosing the range for a
      // sidebar field — keep the chart selected so the sidebar stays active.
      if (suppressDeselect) return;
      const target = e.target as HTMLElement | null;
      if (!target) return;
      if (target.closest("[data-chart-id]")) return;
      // The Edit Chart sidebar lives at page level (outside the chart's DOM
      // subtree) — clicks inside it must NOT deselect the chart being edited.
      if (target.closest("[data-chart-sidebar]")) return;
      // The chart-tile popovers (Elements / Styles / Type) are portaled to
      // <body> to escape the grid zoom — clicks inside them must not deselect.
      if (target.closest("[data-chart-popover]")) return;
      setSelectedId(null);
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, [selectedId, suppressDeselect]);

  if (charts.length === 0) return null;

  const selectedChart = charts.find((c) => c.id === selectedId) ?? null;

  return (
    <>
      {/* Excel-style colored outlines over the selected chart's source cells. */}
      {selectedChart && (
        <ChartSourceHighlight cells={cells} dataRange={selectedChart.data_range} />
      )}
      {charts.map((chart) => (
        <ChartItem
          key={chart.id}
          chart={chart}
          cells={cells}
          isSelected={selectedId === chart.id}
          onSelect={() => setSelectedId(chart.id)}
          onOpenChartSidebar={onOpenChartSidebar}
        />
      ))}
    </>
  );
}

interface ChartItemProps {
  chart: Chart;
  cells: Cell[];
  isSelected: boolean;
  onSelect: () => void;
  onOpenChartSidebar?: (chartId: number, section?: StyleSectionKey) => void;
}

function ChartItem({ chart, cells, isSelected, onSelect, onOpenChartSidebar }: ChartItemProps) {
  // Initial pixel position + size from anchor + width/height_px.
  const baseLeft = (chart.anchor_col - 1) * COL_WIDTH;
  const baseTop = (chart.anchor_row - 1) * ROW_HEIGHT;

  // Live, in-drag/resize geometry — updated by mousemove and committed to
  // the backend on mouseup. While dragging we don't refetch from SWR, so
  // the chart tracks the cursor smoothly.
  const [box, setBox] = useState({
    left: baseLeft,
    top: baseTop,
    width: chart.width_px,
    height: chart.height_px,
  });

  // Sync from props when the chart row changes server-side (e.g. another
  // window edits it), unless we're in the middle of a drag/resize.
  const interactingRef = useRef(false);
  useEffect(() => {
    if (interactingRef.current) return;
    setBox({
      left: (chart.anchor_col - 1) * COL_WIDTH,
      top: (chart.anchor_row - 1) * ROW_HEIGHT,
      width: chart.width_px,
      height: chart.height_px,
    });
  }, [chart.anchor_col, chart.anchor_row, chart.width_px, chart.height_px]);

  const { trigger: updateChart } = useUpdateChart(chart.id, chart.sheet_id);
  const { trigger: deleteChart } = useDeleteChart(chart.id, chart.sheet_id);

  const styles = useMemo(() => parseStyles(chart.series_json), [chart.series_json]);

  const data = useMemo(() => {
    // User deleted every series → render empty (don't fall back to the
    // auto-detected data range). Distinct from the seed case (never configured).
    if (styles.seriesCleared) return [];
    const series = parseSeries(chart.series_json);
    // When the user has hidden EVERY series from the sidebar, the chart tile
    // renders empty (each renderer shows its "No data" state). Distinct from the
    // seed case (no series configured) which still derives from the data range.
    if (series.length > 0 && series.every((s) => s.hidden)) return [];
    // Pie / doughnut / radar charts want one distinct colour per slice — pass
    // empty string so extractSeriesData rotates the palette by index. Single-
    // series charts (column/bar/line/area) want one uniform colour, so we
    // pass the user's seriesColor through.
    const wantsPalette = chart.type === "pie" || chart.type === "doughnut" || chart.type === "radar";
    const defaultColor = wantsPalette ? "" : styles.seriesColor || DEFAULT_COLORS[0];
    const points = extractSeriesData(cells, series, defaultColor, chart.data_range, styles.emptyAs === "air" ? "air" : "zero");
    // Palette chosen from Chart Styles ▸ Color recolours the slices/points by
    // index (wraps if there are more points than palette entries).
    // "Display in reverse order" reverses the CATEGORY order (left↔right). It is
    // implemented as a data transform here — the value axis stays normal — so the
    // renderers need no reversal logic of their own.
    const rev = <T,>(a: T[]): T[] => (styles.reverseOrder ? [...a].reverse() : a);
    const pal = styles.seriesColors;
    if (pal && pal.length > 0) {
      return rev(points.map((p, i) => ({ ...p, color: pal[i % pal.length] })));
    }
    // Apply the user's chosen Fill Color only for non-palette charts and
    // only when they've actually set one (skips the default).
    if (!wantsPalette && styles.seriesColor) {
      return rev(points.map((p) => ({ ...p, color: styles.seriesColor })));
    }
    return rev(points);
  }, [chart.series_json, chart.data_range, cells, styles.seriesColor, styles.seriesColors, chart.type, styles.emptyAs, styles.seriesCleared, styles.reverseOrder]);

  // Multi-series view (one series per numeric column in the data range).
  // Renderers that support stacked/clustered subtypes read this; single-
  // series renderers ignore it and use `data` instead.
  // "Switch Row/Column" (styles.swapAxes) transposes it: the series names
  // become the categories and each original category becomes a series.
  const multiSeries = useMemo(() => {
    // User deleted every series → empty (each renderer shows its "No data").
    if (styles.seriesCleared) return { categories: [] as string[], series: [] as { name: string; color: string; values: number[] }[] };
    const base = extractMultiSeriesData(cells, chart.data_range, styles.emptyAs === "air" ? "air" : "zero");
    const userSeries = parseSeries(chart.series_json);
    // Palette row chosen from Chart Styles ▸ Color recolours every series by
    // index; an explicit per-series colour set in the sidebar still wins.
    const pal = styles.seriesColors;
    const palAt = (i: number) => (pal && pal.length > 0 ? pal[i % pal.length] : undefined);
    // Sidebar Series edits (rename / recolor / HIDE / reorder) live in
    // config.series. Reflect them: walk userSeries in its (possibly reordered)
    // order, skip hidden ones, and match each to its base data column by value
    // range (falls back to index) so renames don't break the data link.
    let colored: { categories: string[]; series: typeof base.series };
    if (userSeries.length > 0) {
      // Each sidebar series is the source of truth: read its OWN picked Values
      // range straight from the cells (so a custom-picked range actually drives
      // the bars), resolve its Name uniformly (formula ref → referenced cell
      // text, literal → as-is), and only fall back to an auto-detected column
      // when the series has no usable range. This handles rename / recolor /
      // hide / reorder for free — each row reads itself.
      const analysis = analyzeChartRange(cells, chart.data_range);
      const emptyAs = styles.emptyAs === "air" ? "air" : "zero";
      const out: typeof base.series = [];
      let fallbackIdx = 0; // next auto-detected column for range-less series
      userSeries.forEach((u, ui) => {
        if (u.hidden) return;
        // Values: prefer the explicitly picked range, read directly from cells.
        let values = resolveRangeValues(cells, u.range, base.categories.length, emptyAs);
        // Base column matched by range (or by fallback order) supplies the
        // default colour + header name when the series doesn't set its own.
        const bi = u.range
          ? analysis.series.findIndex((a) => a.valueRange === normalizeRef(u.range))
          : -1;
        let b = bi >= 0 ? base.series[bi] : undefined;
        if (!values) {
          // No usable range → next available auto-detected column, in order.
          b = b ?? base.series[fallbackIdx++] ?? base.series[ui] ?? base.series[0];
          if (!b) {
            console.warn(
              `[ChartRenderer] series "${u.name ?? u.range ?? ui}" has no range and ` +
              `no data column to fall back to in ${chart.data_range ?? "(none)"} — skipped.`,
            );
            return;
          }
          values = b.values;
        }
        const name = resolveSeriesName(cells, u.name) || b?.name || `Series ${ui + 1}`;
        const color =
          u.color || palAt(out.length) || b?.color || DEFAULT_COLORS[out.length % DEFAULT_COLORS.length];
        out.push({ name, color, values });
      });
      // All series hidden → empty tile. Otherwise, an empty `out` means every
      // visible series failed to resolve — fall back to the raw base series so
      // a resolution bug doesn't silently blank the chart.
      const allHidden = userSeries.every((u) => u.hidden);
      colored = { categories: base.categories, series: out.length ? out : allHidden ? [] : base.series };
    } else {
      colored = {
        categories: base.categories,
        series: base.series.map((s, i) => ({ ...s, color: palAt(i) ?? s.color })),
      };
    }
    // "Display in reverse order" reverses the CATEGORY order (left↔right),
    // applied AFTER any Switch Row/Column transpose so it always flips the final
    // horizontal axis. Implemented as a data transform (categories + each
    // series' values in lockstep) so the value axis stays normal.
    const revMS = <S extends { values: (number | null)[] }>(ms: { categories: string[]; series: S[] }) =>
      styles.reverseOrder
        ? { categories: [...ms.categories].reverse(), series: ms.series.map((s) => ({ ...s, values: [...s.values].reverse() })) }
        : ms;
    if (!styles.swapAxes) return revMS(colored);
    const categories = colored.series.map((s) => s.name);
    // Transposed series = one per source data ROW. The Series sidebar can
    // rename / hide / reorder / delete / recolor them via styles.swapSeries.
    // The overlay is AUTHORITATIVE once non-empty (so a deleted series stays
    // deleted instead of re-appearing); absent → identity over every row.
    // Entries pointing past the current row count are dropped.
    const rowCount = colored.categories.length;
    const overlay = styles.swapSeries.filter((m) => m.row >= 0 && m.row < rowCount);
    const order = overlay.length
      ? overlay
      : colored.categories.map((_, ci) => ({ row: ci } as { row: number; name?: string; range?: string; hidden?: boolean; color?: string }));
    const series = order
      .filter((m) => !m.hidden)
      .map((m, di) => ({
        // A picked name-ref resolves to the cell's text; a literal name is used
        // as-is; else the source row's category label.
        name: resolveSeriesName(cells, m.name) ?? colored.categories[m.row] ?? `${m.row + 1}`,
        color: m.color ?? palAt(di) ?? DEFAULT_COLORS[di % DEFAULT_COLORS.length],
        // An explicit picked range overrides the transpose; otherwise read the
        // value from each source column at this row (the default transpose).
        values:
          (m.range ? resolveRangeValues(cells, m.range, categories.length, styles.emptyAs) : null) ??
          colored.series.map((s) => s.values[m.row] ?? null),
      }));
    return revMS({ categories, series });
  }, [cells, chart.data_range, chart.series_json, styles.swapAxes, styles.swapSeries, styles.seriesColors, styles.emptyAs, styles.seriesCleared, styles.reverseOrder]);

  const commonProps = {
    width: box.width,
    height: box.height,
    title: chart.title ?? null,
    data,
  };
  // ── Draggable / editable chart elements (title, axis titles, legend) ──────
  // Interaction is owned by an HTML overlay (below); renderers just tag each
  // element with data-chart-el, apply the offset transform, and hide the text
  // while it's being edited. Offsets are fractions of the tile so they stay
  // proportional on resize.
  const tileInnerRef = useRef<HTMLDivElement>(null);
  const [editingEl, setEditingEl] = useState<ChartElKey | null>(null);
  const [titleDraft, setTitleDraft] = useState("");
  const [liveOffset, setLiveOffset] = useState<{ key: ChartElKey; x: number; y: number } | null>(null);
  const [elBoxes, setElBoxes] = useState<Record<string, { x: number; y: number; w: number; h: number }>>({});

  const savedOffsets = useMemo<Record<string, { x: number; y: number }>>(() => {
    try {
      const p = JSON.parse(chart.series_json || "{}");
      return (p?.styles?.elementOffsets as Record<string, { x: number; y: number }>) ?? {};
    } catch {
      return {};
    }
  }, [chart.series_json]);

  // Chart-tile background fill + border (Chart Colors and Font section). Empty
  // string = keep the default tile look.
  const tileColors = useMemo<{ fill: string; border: string }>(() => {
    try {
      const st = JSON.parse(chart.series_json || "{}")?.styles ?? {};
      return {
        fill: typeof st.chartFill === "string" ? st.chartFill : "",
        border: typeof st.chartBorderColor === "string" ? st.chartBorderColor : "",
      };
    } catch {
      return { fill: "", border: "" };
    }
  }, [chart.series_json]);

  const elementOffsets = useMemo(
    () => (liveOffset ? { ...savedOffsets, [liveOffset.key]: { x: liveOffset.x, y: liveOffset.y } } : savedOffsets),
    [savedOffsets, liveOffset],
  );

  // Extra style props consumed by BarChart (and any future renderer that opts
  // in). Renderers that don't declare these props will just ignore them.
  const styleProps = {
    elementOffsets,
    editingEl,
    showDataLabels: styles.showDataLabels,
    borderColor: styles.borderColor,
    gapWidth: styles.gapWidth,
    showTrendline: styles.showTrendline,
    // NOTE: reverseOrder is intentionally NOT forwarded. "Display in reverse
    // order" reverses the CATEGORY order via a data transform on `data` /
    // `multiSeries` above; the renderers must keep the value axis normal, so
    // passing reverseOrder here (which they read as a value-axis flip) would
    // double-apply and break it.
    yMin: styles.yMin,
    yMax: styles.yMax,
    yUnit: styles.yUnit,
    // "Display in reverse order" (categories reversed) moves the value axis to
    // the right edge. The category reversal itself is a data transform above;
    // this flag only relocates the axis chrome.
    valueAxisRight: styles.reverseOrder,
    showTitle: styles.showTitle,
    showAxes: styles.showAxes,
    showAxisTitles: styles.showAxisTitles,
    showGridLines: styles.showGridLines,
    showLegend: styles.showLegend,
    showDataTable: styles.showDataTable,
    titles: styles.titles,
    axisLabel: {
      font: styles.axisFont,
      size: styles.axisFontSize,
      color: styles.axisColor,
      bold: styles.axisBold,
      italic: styles.axisItalic,
      numberFormat: styles.axisNumberFormat,
    } as AxisLabelStyle,
    // Category (horizontal) axis tick-label style. numberFormat is unused for
    // text categories; reuse AxisLabelStyle so renderers share axisTextProps.
    catLabel: {
      font: styles.catFont,
      size: styles.catFontSize,
      color: styles.catColor,
      bold: styles.catBold,
      italic: styles.catItalic,
      numberFormat: "From source data",
    } as AxisLabelStyle,
    dataLabel: styles.dataLabel,
    baseFont: styles.baseFont,
    // "Show empty cell as = Zero" fills empties with 0; pass it so line/area/
    // scatter/combo can pin 0 into the value-axis domain (otherwise the
    // zero-filled point plots below an auto-scaled axis that starts above 0).
    emptyAs: styles.emptyAs,
  };
  const subtype = chart.subtype ?? null;

  const chartEl = (() => {
    switch (chart.type) {
      case "bar":
      case "column":
        return (
          <BarChart
            {...commonProps}
            {...styleProps}
            subtype={subtype}
            orientation={chart.type === "bar" ? "horizontal" : "vertical"}
            multiSeries={multiSeries}
          />
        );
      case "line":
        return <LineChart {...commonProps} {...styleProps} subtype={subtype} multiSeries={multiSeries} />;
      case "area":
        return <AreaChart {...commonProps} {...styleProps} subtype={subtype} multiSeries={multiSeries} />;
      case "pie":
      case "doughnut":
        return (
          <PieChart
            {...commonProps}
            {...styleProps}
            subtype={chart.type === "doughnut" ? "doughnut" : (subtype ?? "pie")}
            multiSeries={multiSeries}
            startAngle={styles.pieStartAngle}
            explosion={styles.pieExplosion}
            seriesColors={styles.seriesColors}
          />
        );
      case "scatter":
        return <ScatterChart {...commonProps} {...styleProps} subtype={subtype} multiSeries={multiSeries} />;
      case "stock":
        return <StockChart {...commonProps} subtype={subtype} baseFont={styles.baseFont} />;
      case "radar":
        return <RadarChart {...commonProps} {...styleProps} subtype={subtype} multiSeries={multiSeries} />;
      case "combination":
        return <ComboChart {...commonProps} {...styleProps} subtype={subtype} multiSeries={multiSeries} />;
      case "sparkline":
        return <SparklineChart {...commonProps} subtype={subtype} baseFont={styles.baseFont} />;
      default:
        return <BarChart {...commonProps} />;
    }
  })();

  // ── Drag (move) ───────────────────────────────────────────────────────────
  const dragStateRef = useRef<{ x: number; y: number; box: typeof box } | null>(null);
  const resizeStateRef = useRef<{ dir: ResizeDir; x: number; y: number; box: typeof box } | null>(null);
  // Tracks whether the current gesture actually moved — used to tell a drag
  // apart from a click so the element click-zones don't fire after a drag.
  const movedRef = useRef(false);

  const beginDrag = useCallback(
    (e: React.MouseEvent) => {
      if (e.button !== 0) return;
      if (!isSelected) onSelect();
      // Don't start a drag if mousedown originated on a resize handle.
      if ((e.target as HTMLElement).dataset?.resizeDir) return;
      e.stopPropagation();
      movedRef.current = false;
      dragStateRef.current = { x: e.clientX, y: e.clientY, box };
      interactingRef.current = true;
    },
    [box, isSelected, onSelect],
  );

  const beginResize = useCallback(
    (dir: ResizeDir, e: React.MouseEvent) => {
      if (e.button !== 0) return;
      e.stopPropagation();
      resizeStateRef.current = { dir, x: e.clientX, y: e.clientY, box };
      interactingRef.current = true;
    },
    [box],
  );

  useEffect(() => {
    // Always attach: handlers short-circuit when no drag/resize is in
    // flight. The previous `if (!interactingRef.current) return;` was a bug —
    // mutating a ref doesn't re-run effects, so on the first mousedown the
    // listeners weren't attached yet.
    const onMove = (e: MouseEvent) => {
      const drag = dragStateRef.current;
      if (drag) {
        const dx = e.clientX - drag.x;
        const dy = e.clientY - drag.y;
        if (Math.abs(dx) > 3 || Math.abs(dy) > 3) movedRef.current = true;
        setBox({
          left: Math.max(0, drag.box.left + dx),
          top: Math.max(0, drag.box.top + dy),
          width: drag.box.width,
          height: drag.box.height,
        });
        return;
      }
      const rz = resizeStateRef.current;
      if (rz) {
        const dx = e.clientX - rz.x;
        const dy = e.clientY - rz.y;
        const next = { ...rz.box };
        if (rz.dir.includes("e")) next.width = Math.max(120, rz.box.width + dx);
        if (rz.dir.includes("w")) {
          const w = Math.max(120, rz.box.width - dx);
          next.left = rz.box.left + rz.box.width - w;
          next.width = w;
        }
        if (rz.dir.includes("s")) next.height = Math.max(100, rz.box.height + dy);
        if (rz.dir.includes("n")) {
          const h = Math.max(100, rz.box.height - dy);
          next.top = rz.box.top + rz.box.height - h;
          next.height = h;
        }
        setBox(next);
      }
    };
    const onUp = () => {
      const wasInteracting = !!(dragStateRef.current || resizeStateRef.current);
      dragStateRef.current = null;
      resizeStateRef.current = null;
      if (!wasInteracting) return;
      // Snap-to-cell on commit and PATCH the row.
      const anchor_col = Math.max(1, Math.round(box.left / COL_WIDTH) + 1);
      const anchor_row = Math.max(1, Math.round(box.top / ROW_HEIGHT) + 1);
      const width_px = Math.round(box.width);
      const height_px = Math.round(box.height);
      updateChart({ anchor_col, anchor_row, width_px, height_px })
        .catch(console.error)
        .finally(() => {
          interactingRef.current = false;
        });
    };
    document.addEventListener("mousemove", onMove);
    document.addEventListener("mouseup", onUp);
    return () => {
      document.removeEventListener("mousemove", onMove);
      document.removeEventListener("mouseup", onUp);
    };
    // Re-bind whenever a new drag/resize starts (box ref captured in handlers).
  }, [box, updateChart]);

  // Delete on Backspace / Delete when selected.
  useEffect(() => {
    if (!isSelected) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Backspace" || e.key === "Delete") {
        // Ignore when the user is typing inside an input/textarea elsewhere.
        const t = e.target as HTMLElement | null;
        if (t && (t.tagName === "INPUT" || t.tagName === "TEXTAREA" || t.isContentEditable)) return;
        e.preventDefault();
        // The page's cell-clear handler is bound on `window` (an ancestor of
        // `document` in the keydown bubble path). Stop propagation here so
        // deleting the selected chart does NOT also wipe the source cells that
        // happen to be in the live grid selection — only the chart is removed.
        e.stopPropagation();
        deleteChart().catch(console.error);
      }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [isSelected, deleteChart]);

  const handles: ResizeDir[] = ["nw", "n", "ne", "e", "se", "s", "sw", "w"];
  const handleCursor: Record<ResizeDir, string> = {
    nw: "nwse-resize", se: "nwse-resize",
    ne: "nesw-resize", sw: "nesw-resize",
    n: "ns-resize", s: "ns-resize",
    e: "ew-resize", w: "ew-resize",
  };
  const SELECT_GREEN = "#107C41";
  const [hovered, setHovered] = useState(false);
  const showToolbar = isSelected || hovered;

  // Opening the Edit Chart sidebar is owned by the page — it docks as a flex
  // sibling that contracts the grid (rather than floating over it). We just
  // select this chart (so its toolbar stays put) and signal up which chart +
  // section to open.
  const openSidebarAt = useCallback(
    (section?: StyleSectionKey) => {
      onSelect();
      onOpenChartSidebar?.(chart.id, section);
    },
    [onSelect, onOpenChartSidebar, chart.id],
  );

  // Map chart-body click zones → Element Styles section.
  const TITLE_ZONE = 28;
  const Y_AXIS_ZONE = 44;
  const X_AXIS_ZONE = 24;

  // Chart name shown on hover (native tooltip) — the user's title if set,
  // otherwise a "{Type} Chart" fallback (Excel-style).
  const chartName = chart.title && chart.title.trim().length > 0
    ? chart.title
    : `${chart.type.charAt(0).toUpperCase()}${chart.type.slice(1)} Chart`;

  // ── Title edit + element drag handlers (driven by the bbox overlay) ───────
  const startEdit = useCallback(
    (key: ChartElKey) => {
      if (key === "legend") return; // legend is draggable but not text-editable
      const cfg = parseChartConfig(chart.series_json);
      const cur =
        key === "chart-title" ? chart.title ?? ""
        : key === "h-axis-title" ? cfg.styles.titles.hAxis.text
        : cfg.styles.titles.vAxis.text;
      setTitleDraft(cur);
      setEditingEl(key);
    },
    [chart.series_json, chart.title],
  );

  const commitEdit = useCallback(() => {
    if (!editingEl || editingEl === "legend") { setEditingEl(null); return; }
    if (editingEl === "chart-title") {
      updateChart({ title: titleDraft }).catch(console.error);
    } else {
      const cfg = parseChartConfig(chart.series_json);
      if (editingEl === "h-axis-title") cfg.styles.titles.hAxis = { ...cfg.styles.titles.hAxis, text: titleDraft };
      else cfg.styles.titles.vAxis = { ...cfg.styles.titles.vAxis, text: titleDraft };
      updateChart({ series_json: JSON.stringify(cfg) }).catch(console.error);
    }
    setEditingEl(null);
  }, [editingEl, titleDraft, chart.series_json, updateChart]);

  // Removes any document listeners attached by an in-progress element drag.
  // Held in a ref so the unmount effect can fire it if the chart is deleted /
  // unmounted mid-drag (otherwise onMove/onUp leak on a stale closure).
  const elementDragCleanupRef = useRef<(() => void) | null>(null);
  useEffect(() => () => { elementDragCleanupRef.current?.(); }, []);

  // Drag an element (title/legend). Click without moving → edit (titles only).
  const beginElementDrag = useCallback(
    (key: ChartElKey, e: React.MouseEvent) => {
      e.stopPropagation();
      e.preventDefault();
      // Tear down any listeners left over from a prior, unfinished drag.
      elementDragCleanupRef.current?.();
      const startX = e.clientX;
      const startY = e.clientY;
      const base = savedOffsets[key] ?? { x: 0, y: 0 };
      let moved = false;
      const fracAt = (ev: MouseEvent) => ({
        x: base.x + (ev.clientX - startX) / Math.max(1, box.width),
        y: base.y + (ev.clientY - startY) / Math.max(1, box.height),
      });
      const cleanup = () => {
        document.removeEventListener("mousemove", onMove);
        document.removeEventListener("mouseup", onUp);
        elementDragCleanupRef.current = null;
      };
      const onMove = (ev: MouseEvent) => {
        if (Math.abs(ev.clientX - startX) > 3 || Math.abs(ev.clientY - startY) > 3) moved = true;
        setLiveOffset({ key, ...fracAt(ev) });
      };
      const onUp = (ev: MouseEvent) => {
        cleanup();
        if (moved) {
          const cfg = parseChartConfig(chart.series_json);
          cfg.styles.elementOffsets = { ...(cfg.styles.elementOffsets ?? {}), [key]: fracAt(ev) };
          updateChart({ series_json: JSON.stringify(cfg) }).catch(console.error);
          // liveOffset is cleared by the savedOffsets effect once the PATCH lands.
        } else {
          setLiveOffset(null);
          startEdit(key);
        }
      };
      document.addEventListener("mousemove", onMove);
      document.addEventListener("mouseup", onUp);
      elementDragCleanupRef.current = cleanup;
    },
    [savedOffsets, box.width, box.height, chart.series_json, updateChart, startEdit],
  );

  // Drop the live preview once persisted offsets catch up (avoids a flicker).
  useEffect(() => { setLiveOffset(null); }, [savedOffsets]);

  // Measure each tagged element's on-screen box so the overlay handles + edit
  // input sit exactly over them — wherever the data table / legend push them.
  useLayoutEffect(() => {
    const root = tileInnerRef.current;
    if (!root) return;
    const rootRect = root.getBoundingClientRect();
    const next: Record<string, { x: number; y: number; w: number; h: number }> = {};
    root.querySelectorAll<SVGGraphicsElement>("[data-chart-el]").forEach((el) => {
      const key = el.getAttribute("data-chart-el");
      if (!key) return;
      const r = el.getBoundingClientRect();
      if (r.width < 1 && r.height < 1) return;
      next[key] = { x: r.left - rootRect.left, y: r.top - rootRect.top, w: r.width, h: r.height };
    });
    setElBoxes((prev) => (JSON.stringify(prev) === JSON.stringify(next) ? prev : next));
  }, [chart.series_json, chart.title, box.width, box.height, isSelected, editingEl, liveOffset]);

  return (
    <div
      data-chart-id={chart.id}
      title={chartName}
      onMouseDown={beginDrag}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      onClick={(e) => { e.stopPropagation(); if (!isSelected) onSelect(); }}
      style={{
        position: "absolute",
        left: box.left,
        top: box.top,
        width: box.width,
        height: box.height,
        zIndex: isSelected ? 30 : 20,
        background: tileColors.fill || "rgba(255,255,255,0.98)",
        border: isSelected
          ? `1.5px solid ${SELECT_GREEN}`
          : tileColors.border
            ? `1px solid ${tileColors.border}`
            : "1px solid #e0e0e0",
        borderRadius: 4,
        boxShadow: isSelected ? "0 4px 12px rgba(0,0,0,0.10)" : "0 2px 6px rgba(0,0,0,0.10)",
        overflow: "visible",
        cursor: isSelected ? "move" : "pointer",
        userSelect: "none",
      }}
    >
      <div ref={tileInnerRef} style={{ width: box.width, height: box.height, overflow: "hidden", borderRadius: 4, position: "relative" }}>
        {chartEl}

        {/* Element-click zones — single click opens the format sidebar for that
            region. Title/legend get their own drag/edit handles (below) layered
            on top, so clicking a title edits it instead of opening the sidebar. */}
        {isSelected && (
          <>
            <ClickZone
              left={0} top={0} width={box.width} height={TITLE_ZONE}
              title="Click to format chart title"
              onClick={() => { if (!movedRef.current) openSidebarAt("titles"); }}
            />
            <ClickZone
              left={0} top={TITLE_ZONE} width={Y_AXIS_ZONE} height={box.height - TITLE_ZONE - X_AXIS_ZONE}
              title="Click to format vertical axis"
              onClick={() => { if (!movedRef.current) openSidebarAt("vaxis"); }}
            />
            <ClickZone
              left={0} top={box.height - X_AXIS_ZONE} width={box.width} height={X_AXIS_ZONE}
              title="Click to format horizontal axis"
              onClick={() => { if (!movedRef.current) openSidebarAt("haxis"); }}
            />
            <ClickZone
              left={Y_AXIS_ZONE}
              top={TITLE_ZONE}
              width={box.width - Y_AXIS_ZONE}
              height={box.height - TITLE_ZONE - X_AXIS_ZONE}
              title="Edit series"
              onClick={() => { if (!movedRef.current) openSidebarAt("series"); }}
            />
          </>
        )}

        {/* Element handles — sit exactly over each title/legend. Click a title
            to edit it inline; drag any handle to reposition the element. */}
        {isSelected &&
          (Object.entries(elBoxes) as [ChartElKey, { x: number; y: number; w: number; h: number }][]).map(
            ([key, b]) =>
              editingEl === key ? null : (
                <div
                  key={key}
                  data-el-handle={key}
                  onMouseDown={(e) => beginElementDrag(key, e)}
                  title={key === "legend" ? "Drag to move legend" : "Click to edit · drag to move"}
                  style={{
                    position: "absolute",
                    left: b.x - 3,
                    top: b.y - 3,
                    width: b.w + 6,
                    height: b.h + 6,
                    cursor: "move",
                    zIndex: 5,
                    borderRadius: 3,
                    background: "transparent",
                  }}
                />
              ),
          )}

        {/* Inline title editor — replaces the title text while editing. */}
        {editingEl && editingEl !== "legend" && elBoxes[editingEl] && (
          <input
            autoFocus
            value={titleDraft}
            onChange={(e) => setTitleDraft(e.target.value)}
            onBlur={commitEdit}
            onKeyDown={(e) => {
              if (e.key === "Enter") { e.preventDefault(); commitEdit(); }
              else if (e.key === "Escape") { e.preventDefault(); setEditingEl(null); }
            }}
            onMouseDown={(e) => e.stopPropagation()}
            onClick={(e) => e.stopPropagation()}
            style={{
              position: "absolute",
              left: Math.max(2, elBoxes[editingEl].x - 6),
              top: Math.max(2, elBoxes[editingEl].y + elBoxes[editingEl].h / 2 - 11),
              width: Math.max(90, elBoxes[editingEl].w + 12),
              zIndex: 40,
              height: 22,
              padding: "0 4px",
              textAlign: "center",
              border: `1px solid ${SELECT_GREEN}`,
              borderRadius: 3,
              fontSize: 12,
              background: "#fff",
              color: "#0d0d0d",
              outline: "none",
              boxShadow: "0 1px 4px rgba(0,0,0,0.15)",
            }}
          />
        )}
      </div>

      {isSelected &&
        handles.map((dir) => {
          const HANDLE = 10;
          const half = HANDLE / 2;
          const left =
            dir.includes("w") ? -half :
            dir.includes("e") ? box.width - half :
            box.width / 2 - half;
          const top =
            dir.includes("n") ? -half :
            dir.includes("s") ? box.height - half :
            box.height / 2 - half;
          return (
            <div
              key={dir}
              data-resize-dir={dir}
              onMouseDown={(e) => beginResize(dir, e)}
              style={{
                position: "absolute",
                left,
                top,
                width: HANDLE,
                height: HANDLE,
                background: SELECT_GREEN,
                border: "1.5px solid #fff",
                borderRadius: "50%",
                cursor: handleCursor[dir],
                zIndex: 31,
              }}
            />
          );
        })}

      {showToolbar && (
        <ChartEdgeToolbar
          height={box.height}
          chartId={chart.id}
          sheetId={chart.sheet_id}
          chartType={chart.type}
          chartSubtype={chart.subtype ?? null}
          seriesJson={chart.series_json ?? null}
          onOpenSidebar={() => openSidebarAt(undefined)}
        />
      )}
    </div>
  );
}

function ClickZone({
  left, top, width, height, title, onClick, onDoubleClick,
}: { left: number; top: number; width: number; height: number; title: string; onClick: () => void; onDoubleClick?: () => void }) {
  return (
    <div
      title={title}
      // NOTE: do NOT stop mousedown here — it must bubble to the tile's
      // beginDrag so a selected chart stays draggable. The click only opens a
      // formatting section, and the caller guards it against drags.
      onClick={(e) => { e.stopPropagation(); onClick(); }}
      onDoubleClick={onDoubleClick ? (e) => { e.stopPropagation(); onDoubleClick(); } : undefined}
      style={{
        position: "absolute",
        left, top, width, height,
        background: "transparent",
        cursor: onDoubleClick ? "text" : "move",
        zIndex: 1,
      }}
    />
  );
}

// ── Right-edge floating toolbar (matches WPS reference) ─────────────────────
interface ChartEdgeToolbarProps {
  height: number;
  chartId: number;
  sheetId: number;
  chartType: string;
  chartSubtype: string | null;
  seriesJson: string | null;
  onOpenSidebar: () => void;
}

function ChartEdgeToolbar({ height, chartId, sheetId, chartType, chartSubtype, seriesJson, onOpenSidebar }: ChartEdgeToolbarProps) {
  const [typeOpen, setTypeOpen] = useState(false);
  const [elementsOpen, setElementsOpen] = useState(false);
  const [stylesOpen, setStylesOpen] = useState(false);
  type AnchorRect = { top: number; left: number; width: number; height: number };
  // Stored bounding rects of the trigger buttons at click time so each popover
  // can anchor itself beside the chart tile (not a fixed viewport corner).
  const [elementsAnchor, setElementsAnchor] = useState<AnchorRect | null>(null);
  const [stylesAnchor, setStylesAnchor] = useState<AnchorRect | null>(null);
  const [typeAnchor, setTypeAnchor] = useState<AnchorRect | null>(null);
  const { trigger: updateChart } = useUpdateChart(chartId, sheetId);
  void height;

  // Pull the parsed config for the Chart Elements popover. setStyles patches
  // the styles blob and PATCHes series_json in one go.
  const config = useMemo(() => parseChartConfig(seriesJson), [seriesJson]);
  const setStyles = useCallback(
    (patch: Partial<ChartStyles>) => {
      const next = { ...config, styles: { ...config.styles, ...patch } };
      updateChart({ series_json: JSON.stringify(next) }).catch(console.error);
    },
    [config, updateChart],
  );

  // Apply a Chart Styles ▸ Color scheme. A multi-series chart stores an explicit
  // colour per series, which would otherwise shadow the palette (the renderer
  // reads `series[].color` before `seriesColors`), so we BAKE the scheme into
  // each series here — picking a scheme recolours every series/legend, and a
  // later individual colour edit still overrides just that one. We also keep
  // `seriesColors` set: it drives charts with no explicit series rows
  // (pie/doughnut slices, single-column charts) and the popover's row highlight.
  const applyPalette = useCallback(
    (row: string[]) => {
      const series = config.series.length > 0
        ? config.series.map((s, i) => ({ ...s, color: row[i % row.length] }))
        : config.series;
      const next = { ...config, series, styles: { ...config.styles, seriesColors: row } };
      updateChart({ series_json: JSON.stringify(next) }).catch(console.error);
    },
    [config, updateChart],
  );

  // Four icons, matching WPS DOM exactly (paths lifted verbatim from the
  // <svg> in the user-supplied DOM dump).
  const buttons: { key: string; title: string; icon: JSX.Element; onClick: (e: React.MouseEvent<HTMLButtonElement>) => void }[] = [
    {
      key: "elements",
      title: "Chart Elements",
      icon: (
        <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
          <g stroke="#333" strokeWidth="1" fill="none">
            <path
              d="M5.5 14.5H1.8C1.63431 14.5 1.5 14.3657 1.5 14.2V7.8C1.5 7.63431 1.63431 7.5 1.8 7.5H5.5M5.5 14.5V7.5M5.5 14.5H8M10.5 10V5.50009M14.5 10V5.80009C14.5 5.63441 14.3657 5.50009 14.2 5.50009H10.5M10.5 5.50009V1.8C10.5 1.63431 10.3657 1.5 10.2 1.5H5.8C5.63431 1.5 5.5 1.63431 5.5 1.8V7.5"
              strokeLinejoin="round"
            />
            <path d="M9.5 11.5H14.5M9.5 14.5H14.5" strokeLinecap="round" strokeLinejoin="round" />
          </g>
        </svg>
      ),
      onClick: (e) => {
        const r = e.currentTarget.getBoundingClientRect();
        setElementsAnchor({ top: r.top, left: r.left, width: r.width, height: r.height });
        setStylesOpen(false);
        setTypeOpen(false);
        setElementsOpen((v) => !v);
      },
    },
    {
      key: "edit",
      // 2nd icon — pencil shape, now wired to Chart Styles (Style/Color
      // popover) per user's request to swap 2nd ↔ 4th functionality.
      title: "Chart Styles",
      icon: (
        <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
          <g stroke="#333" strokeWidth="1" fill="none">
            <path d="M9 4L12 7" strokeLinejoin="round" />
            <path
              d="M11.1467 1.8344L2.71713 9.8132C2.63804 9.88806 2.58555 9.9867 2.56765 10.0941L2.06905 13.0857C2.03521 13.2888 2.21124 13.4648 2.41429 13.431L5.42155 12.9297C5.51926 12.9135 5.60994 12.8685 5.68207 12.8006L14.1248 4.85323C14.3301 4.65989 14.335 4.33505 14.1356 4.1356L11.844 1.84397C11.6525 1.65249 11.3434 1.64825 11.1467 1.8344Z"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </g>
        </svg>
      ),
      onClick: (e) => {
        const r = e.currentTarget.getBoundingClientRect();
        setStylesAnchor({ top: r.top, left: r.left, width: r.width, height: r.height });
        setElementsOpen(false);
        setTypeOpen(false);
        setStylesOpen((v) => !v);
      },
    },
    {
      key: "type",
      title: "Change Chart Type",
      // Icon 3 in the WPS DOM: a bar chart with a small gear/settings glyph
      // attached at the top-right — opens the Change Chart Type picker.
      icon: (
        <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
          <g stroke="#333" strokeWidth="1" fill="none">
            <path
              d="M10.4495 7.5H11.5615L12.0341 8.68259L12.4736 8.95297L13.7558 8.76807L14.3118 9.73195L13.4651 10.8089C13.4749 10.9369 13.4755 11.0654 13.467 11.1935L14.3118 12.2681L13.7558 13.2319L12.5043 13.0515C12.3553 13.17 12.193 13.2713 12.0201 13.3524L11.5615 14.5H10.4495L9.99096 13.3525C9.81802 13.2713 9.6557 13.17 9.50675 13.0515L8.25521 13.232L7.69924 12.2681L8.54401 11.1935C8.53556 11.0664 8.5362 10.9357 8.54586 10.8089L7.69922 9.73196L8.2552 8.76808L9.53736 8.95298L9.97691 8.68261L10.4495 7.5Z"
              strokeLinejoin="round"
            />
            <path
              d="M11.5 11C11.5 11.2761 11.2761 11.5 11 11.5C10.7239 11.5 10.5 11.2761 10.5 11C10.5 10.7239 10.7239 10.5 11 10.5C11.2761 10.5 11.5 10.7239 11.5 11Z"
              strokeLinejoin="round"
            />
            <path
              d="M5.5 8.49988H2C1.72386 8.49988 1.5 8.72374 1.5 8.99988V13.9999C1.5 14.276 1.72386 14.4999 2 14.4999H7M5.5 14.4999V1.99988C5.5 1.72374 5.72386 1.49988 6 1.49988H10C10.2761 1.49988 10.5 1.72374 10.5 1.99988V6M10.5 5.49988H14C14.2761 5.49988 14.5 5.72374 14.5 5.99988V7"
              strokeLinejoin="round"
            />
          </g>
        </svg>
      ),
      onClick: (e) => {
        const r = e.currentTarget.getBoundingClientRect();
        setTypeAnchor({ top: r.top, left: r.left, width: r.width, height: r.height });
        setElementsOpen(false);
        setStylesOpen(false);
        setTypeOpen((v) => !v);
      },
    },
    {
      key: "styles",
      // 4th icon — plain gear, now wired to Edit Chart sidebar per user's
      // request to swap 2nd ↔ 4th functionality.
      title: "Edit Chart",
      icon: (
        <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
          <g stroke="#333" strokeWidth="1" fill="none">
            <path
              d="M6.96707 1.5H9.03213L9.90981 3.69625C10.1994 3.83448 10.4728 4.00317 10.7261 4.19838L13.1073 3.85499L14.1398 5.64505L12.5675 7.64505C12.5856 7.88274 12.5868 8.12149 12.571 8.35935L14.1398 10.355L13.1073 12.145L10.783 11.8099C10.5064 12.03 10.205 12.2181 9.88386 12.3688L9.03219 14.5H6.96713L6.11547 12.3689C5.7943 12.2181 5.49284 12.03 5.21622 11.8099L2.89194 12.1451L1.85941 10.355L3.42827 8.35939C3.41258 8.12325 3.41377 7.8806 3.43172 7.64511L1.85938 5.64506L2.8919 3.855L5.27307 4.19839C5.52639 4.00319 5.79975 3.8345 6.08938 3.69627L6.96707 1.5Z"
              strokeLinejoin="round"
            />
            <path
              d="M9.5 8C9.5 8.82843 8.82843 9.5 8 9.5C7.17157 9.5 6.5 8.82843 6.5 8C6.5 7.17157 7.17157 6.5 8 6.5C8.82843 6.5 9.5 7.17157 9.5 8Z"
              strokeLinejoin="round"
            />
          </g>
        </svg>
      ),
      onClick: () => onOpenSidebar(),
    },
  ];

  return (
    <>
      {/* Container matches WPS DOM: 44px wide × ~144px tall, light grey bg,
          8px padding (none on top), 8px radius. Buttons are 28×28 with white
          fill, 1px hairline border, 6px radius, 8px gap between rows. */}
      <div
        style={{
          position: "absolute",
          left: "100%",
          top: 0,
          marginLeft: 8,
          width: 44,
          padding: "0 8px 8px 8px",
          display: "flex",
          flexDirection: "column",
          background: "#f2f2f2",
          borderRadius: 8,
          zIndex: 32,
        }}
        onMouseDown={(e) => e.stopPropagation()}
      >
        {buttons.map((b, i) => (
          <button
            key={b.key}
            type="button"
            title={b.title}
            // Stop mousedown so the open popover's click-outside listener
            // doesn't immediately close when the user clicks the trigger
            // again to toggle.
            onMouseDown={(e) => e.stopPropagation()}
            onClick={(e) => { e.stopPropagation(); b.onClick(e); }}
            style={{
              width: 28,
              height: 28,
              minWidth: 28,
              marginTop: i === 0 ? 0 : 8,
              display: "inline-flex",
              alignItems: "center",
              justifyContent: "center",
              background: "#ffffff",
              border: "1px solid rgba(13,13,13,0.12)",
              borderRadius: 6,
              cursor: "pointer",
              padding: 5,
              boxSizing: "border-box",
            }}
            onMouseEnter={(e) => (e.currentTarget.style.background = "rgba(13,13,13,0.04)")}
            onMouseLeave={(e) => (e.currentTarget.style.background = "#ffffff")}
          >
            {b.icon}
          </button>
        ))}
      </div>

      {elementsOpen && (
        <ChartElementsPopover
          styles={config.styles}
          setStyles={setStyles}
          chartType={chartType}
          chartSubtype={chartSubtype}
          anchorRect={elementsAnchor}
          onClose={() => setElementsOpen(false)}
        />
      )}

      {stylesOpen && (
        <ChartStylesPopover
          styles={config.styles}
          setStyles={setStyles}
          onApplyPalette={applyPalette}
          chartType={chartType}
          anchorRect={stylesAnchor}
          onClose={() => setStylesOpen(false)}
        />
      )}

      {typeOpen && (
        <ChartTypePicker
          chartId={chartId}
          sheetId={sheetId}
          currentFamily={chartType}
          currentSubtype={chartSubtype}
          anchorRect={typeAnchor}
          onClose={() => setTypeOpen(false)}
        />
      )}
    </>
  );
}


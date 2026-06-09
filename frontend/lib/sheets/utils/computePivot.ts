/**
 * computePivot.ts — shared pivot computation utility.
 * Used by PivotPreviewTable (builder dialog) and PivotRenderer (grid overlay).
 */

import type { Cell } from "@/sheets/types/Cell";
import type {
  PivotRowConfig,
  PivotColConfig,
  PivotValueConfig,
  PivotFilterConfig,
} from "@/sheets/types/PivotTable";

export interface PivotResult {
  rowLabels: string[];
  colLabels: string[];
  /** data[rowIndex][colIndex] — one value per (row label × col label) cell */
  data: number[][];
  rowTotals: number[];
  colTotals: number[];
  grandTotal: number;
  /** The field name being aggregated (first value field) */
  valueFieldName: string;
}

export interface PivotConfig {
  rows: PivotRowConfig[];
  cols: PivotColConfig[];
  values: PivotValueConfig[];
  filters: PivotFilterConfig[];
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function parseNum(v: string | number | boolean | null | undefined): number {
  if (v == null || v === "") return 0;
  // Match the formula engine: a trailing "%" is the only formatted-number
  // form `=SUM` coerces (e.g. "5%" → 0.05). Other text → 0 (non-numeric),
  // consistent with this app's =SUM and the multi-field engine.
  if (typeof v === "string") {
    const trimmed = v.trim();
    if (trimmed.endsWith("%")) {
      const base = Number(trimmed.slice(0, -1));
      if (Number.isFinite(base)) return base / 100;
    }
  }
  const n = Number(v);
  return Number.isFinite(n) ? n : 0;
}

type AggFn = (values: number[]) => number;

const AGGS: Record<string, AggFn> = {
  sum: (vs) => vs.reduce((a, b) => a + b, 0),
  count: (vs) => vs.length,
  average: (vs) => (vs.length ? vs.reduce((a, b) => a + b, 0) / vs.length : 0),
  max: (vs) => (vs.length ? Math.max(...vs) : 0),
  min: (vs) => (vs.length ? Math.min(...vs) : 0),
  product: (vs) => vs.reduce((a, b) => a * b, 1),
  count_numbers: (vs) => vs.filter((v) => v !== 0).length,
  std_dev: (vs) => {
    if (vs.length < 2) return 0;
    const m = vs.reduce((a, b) => a + b, 0) / vs.length;
    const variance = vs.reduce((a, b) => a + (b - m) ** 2, 0) / (vs.length - 1);
    return Math.sqrt(variance);
  },
  std_devp: (vs) => {
    if (!vs.length) return 0;
    const m = vs.reduce((a, b) => a + b, 0) / vs.length;
    const variance = vs.reduce((a, b) => a + (b - m) ** 2, 0) / vs.length;
    return Math.sqrt(variance);
  },
  var: (vs) => {
    if (vs.length < 2) return 0;
    const m = vs.reduce((a, b) => a + b, 0) / vs.length;
    return vs.reduce((a, b) => a + (b - m) ** 2, 0) / (vs.length - 1);
  },
  varp: (vs) => {
    if (!vs.length) return 0;
    const m = vs.reduce((a, b) => a + b, 0) / vs.length;
    return vs.reduce((a, b) => a + (b - m) ** 2, 0) / vs.length;
  },
};

function aggregate(values: number[], summarizeBy: string): number {
  const fn = AGGS[summarizeBy] ?? AGGS.sum;
  return fn(values);
}

// ---------------------------------------------------------------------------
// Main export
// ---------------------------------------------------------------------------

/**
 * Computes a pivot table from raw cell data.
 *
 * @param sourceCells  All cells in the source range (first row is header row).
 * @param headerRow    Column names derived from the first source row.
 * @param config       Pivot configuration (rows, cols, values, filters).
 */
export function computePivot(
  sourceCells: Cell[],
  headerRow: string[],
  config: PivotConfig,
): PivotResult {
  const empty: PivotResult = {
    rowLabels: [],
    colLabels: [],
    data: [],
    rowTotals: [],
    colTotals: [],
    grandTotal: 0,
    valueFieldName: "",
  };

  // WPS / Excel parity: a pivot with ONLY a Row field (or only Column) is
  // valid — it lists the unique values from that column as a single output
  // column with no values, plus a Grand Total row. Only the case where ALL
  // four zones are empty is truly "nothing to render".
  if (!headerRow.length) return empty;
  if (
    !config.rows.length &&
    !config.cols.length &&
    !config.values.length
  ) {
    return empty;
  }

  const valueConfig = config.values[0] ?? null;
  const rowConfig = config.rows[0] ?? null;
  const colConfig = config.cols[0] ?? null;

  const rowFieldIdx = rowConfig
    ? headerRow.indexOf(rowConfig.field)
    : -1;
  const colFieldIdx = colConfig
    ? headerRow.indexOf(colConfig.field)
    : -1;
  const valueFieldIdx = valueConfig
    ? headerRow.indexOf(valueConfig.field)
    : -1;

  // A value field was *specified* but doesn't exist in the header — that's
  // a misconfiguration, render empty. A missing value config is FINE (we
  // just render row/col labels with no aggregated number).
  if (valueConfig && valueFieldIdx === -1) return empty;

  // Build per-row data objects (skip header row → row_index >= 1 in 0-based grid terms)
  // sourceCells are 1-based (row, col). Header is row=1 in the grid.
  const minRow = Math.min(...sourceCells.map((c) => c.row));
  const maxRow = Math.max(...sourceCells.map((c) => c.row));

  // Build a rowIndex → colIdx → cell value map
  const rowMap = new Map<number, Map<number, string | number | boolean | null>>();
  for (const cell of sourceCells) {
    if (!rowMap.has(cell.row)) rowMap.set(cell.row, new Map());
    rowMap.get(cell.row)!.set(cell.col - 1, cell.value); // 0-based col
  }

  // Filter config: map field -> allowed values
  const filterMap = new Map<number, Set<string>>();
  for (const f of config.filters) {
    const idx = headerRow.indexOf(f.field);
    if (idx >= 0 && f.include_values.length > 0) {
      filterMap.set(idx, new Set(f.include_values));
    }
  }

  // Collect data rows (skip header row = minRow)
  interface DataRow {
    rowLabel: string;
    colLabel: string;
    value: number;
  }

  const dataRows: DataRow[] = [];
  const minColIdx = Math.min(...sourceCells.map((c) => c.col)) - 1;

  for (let rowIdx = minRow + 1; rowIdx <= maxRow; rowIdx++) {
    const row = rowMap.get(rowIdx);
    if (!row) continue;

    // Apply filters
    let filtered = false;
    for (const [fIdx, allowedSet] of filterMap) {
      const adjustedIdx = fIdx + minColIdx;
      const cellVal = String(row.get(adjustedIdx) ?? "");
      if (!allowedSet.has(cellVal)) {
        filtered = true;
        break;
      }
    }
    if (filtered) continue;

    // Skip rows where EVERY column in the source range is empty — those
    // are phantom rows that show up when a sheet has stray data outside
    // the pivot's source range (or simply blank rows inside the range).
    // WPS and Excel both ignore fully-empty rows.
    let anyNonEmpty = false;
    for (const v of row.values()) {
      if (v != null && v !== "") {
        anyNonEmpty = true;
        break;
      }
    }
    if (!anyNonEmpty) continue;

    const rawRowLabel = rowFieldIdx >= 0
      ? row.get(rowFieldIdx + minColIdx)
      : null;
    const rawColLabel = colFieldIdx >= 0
      ? row.get(colFieldIdx + minColIdx)
      : null;
    const rowLabelRaw = rowFieldIdx >= 0
      ? rawRowLabel == null || rawRowLabel === ""
        ? "(blank)"
        : String(rawRowLabel)
      : "(all)";
    const colLabelRaw = colFieldIdx >= 0
      ? rawColLabel == null || rawColLabel === ""
        ? "(blank)"
        : String(rawColLabel)
      : "(all)";
    const rawValue = valueFieldIdx >= 0
      ? row.get(valueFieldIdx + minColIdx)
      : null;
    const numValue = valueFieldIdx >= 0 ? parseNum(rawValue) : 0;

    dataRows.push({
      rowLabel: rowLabelRaw,
      colLabel: colLabelRaw,
      value: numValue,
    });
  }

  // Collect unique labels
  const rowLabelSet = new Map<string, number[]>(); // label -> numeric values
  const colLabelSet = new Set<string>();

  for (const dr of dataRows) {
    colLabelSet.add(dr.colLabel);
    if (!rowLabelSet.has(dr.rowLabel)) rowLabelSet.set(dr.rowLabel, []);
  }

  // Sort labels
  const sortRow = rowConfig?.sort ?? "ascending";
  const sortCol = colConfig?.sort ?? "ascending";

  const rowLabels = Array.from(new Set(dataRows.map((d) => d.rowLabel))).sort(
    sortRow === "descending" ? (a, b) => b.localeCompare(a) : (a, b) => a.localeCompare(b),
  );
  const colLabels = colFieldIdx >= 0
    ? Array.from(colLabelSet).sort(
        sortCol === "descending" ? (a, b) => b.localeCompare(a) : (a, b) => a.localeCompare(b),
      )
    : ["(all)"];

  // Build bucket map: rowLabel -> colLabel -> values[]
  const buckets = new Map<string, Map<string, number[]>>();
  for (const rl of rowLabels) {
    buckets.set(rl, new Map());
    for (const cl of colLabels) {
      buckets.get(rl)!.set(cl, []);
    }
  }
  for (const dr of dataRows) {
    const rowBucket = buckets.get(dr.rowLabel);
    if (!rowBucket) continue;
    const colBucket = rowBucket.get(dr.colLabel);
    if (colBucket) colBucket.push(dr.value);
  }

  // Aggregation only makes sense with a value field. Without one, the data
  // grid is zero-filled (PivotRenderer hides the value column anyway) but
  // we still want rowLabels populated so the renderer shows the label list.
  const summarizeBy = valueConfig?.summarize_by ?? "sum";

  // Compute data grid
  const data: number[][] = rowLabels.map((rl) =>
    colLabels.map((cl) => {
      const vals = buckets.get(rl)?.get(cl) ?? [];
      return aggregate(vals, summarizeBy);
    }),
  );

  // Row totals
  const rowTotals = data.map((row) => aggregate(row, summarizeBy));

  // Col totals
  const colTotals = colLabels.map((_, ci) =>
    aggregate(
      rowLabels.map((_, ri) => data[ri][ci]),
      summarizeBy,
    ),
  );

  const grandTotal = aggregate(rowTotals, summarizeBy);

  return {
    rowLabels,
    colLabels,
    data,
    rowTotals,
    colTotals,
    grandTotal,
    valueFieldName: valueConfig?.field ?? "",
  };
}

// ---------------------------------------------------------------------------
// Helper: derive header row from cells (first row of source range)
// ---------------------------------------------------------------------------

export function deriveHeaderRow(sourceCells: Cell[]): string[] {
  if (!sourceCells.length) return [];
  const minRow = Math.min(...sourceCells.map((c) => c.row));
  const headerCells = sourceCells
    .filter((c) => c.row === minRow)
    .sort((a, b) => a.col - b.col);
  // IMPORTANT: trim header values. The PivotFieldsPanelHost trims field
  // names when populating sourceFields ("roll no " → "roll no"), and that
  // trimmed name is what gets written into rows_json / cols_json /
  // values_json. If we DON'T trim here, headerRow keeps the trailing space
  // ("roll no "), `headerRow.indexOf(valueConfig.field)` returns -1, and
  // computePivot silently returns the empty result — which is why the
  // placeholder card kept showing even after the user configured both
  // fields. Normalising at both sides of the comparison fixes that.
  return headerCells.map((c) => {
    const raw = c.value != null && c.value !== "" ? String(c.value).trim() : "";
    return raw || `Col${c.col}`;
  });
}

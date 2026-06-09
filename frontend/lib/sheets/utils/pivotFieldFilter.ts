/**
 * Helpers for the PivotTable row-field dropdown (Sort + By Item filter).
 *
 * The dropdown lets the user sort a pivot's row field (Ascending/Descending)
 * and filter which row-label items appear (By Item checklist). Both are
 * persisted into the pivot's JSON config, which `computePivot` already honors:
 *   • sort   → rows_json[0].sort
 *   • filter → filters_json entry { field, include_values }
 *
 * IMPORTANT value-key contract: computePivot matches a filter with
 * `String(cellValue ?? "")`, so include_values must hold those RAW string keys
 * (blank → ""). The checklist displays "(blank)" for the empty key but stores
 * "" — keeping the two in lock-step is the whole point of this module.
 */

import type { Cell, CellValue } from "@/sheets/types/Cell";

export interface PivotFieldItem {
  /** Raw string key used in filters_json (blank → ""). */
  key: string;
  /** Display label ("(blank)" for the empty key). */
  label: string;
  count: number;
}

export interface PivotRowConfigLike {
  field: string;
  sort?: "ascending" | "descending" | "none";
  show_subtotals?: boolean;
}

export interface PivotFilterConfigLike {
  field: string;
  include_values: string[];
}

const BLANK_LABEL = "(blank)";

function rawKey(v: CellValue | undefined): string {
  return v == null || v === "" ? "" : String(v);
}

/**
 * Distinct values (+counts) of a pivot's row field, derived from its source
 * cells — the full list regardless of any active filter, so every item still
 * shows in the checklist. Excludes the header row (the minimum row present).
 */
export function getPivotRowItems(
  cells: Cell[],
  headerRow: string[],
  rowField: string,
): PivotFieldItem[] {
  const colIdx = headerRow.indexOf(rowField); // 0-based within the range
  if (colIdx < 0 || cells.length === 0) return [];
  const minColRaw = Math.min(...cells.map((c) => c.col));
  const minRow = Math.min(...cells.map((c) => c.row));
  const targetCol = minColRaw + colIdx; // 1-based sheet column

  const counts = new Map<string, number>();
  for (const c of cells) {
    if (c.col !== targetCol) continue;
    if (c.row === minRow) continue; // header row
    const key = rawKey(c.value);
    counts.set(key, (counts.get(key) ?? 0) + 1);
  }
  return [...counts.entries()].map(([key, count]) => ({
    key,
    label: key === "" ? BLANK_LABEL : key,
    count,
  }));
}

/**
 * Merge a field's include_values into a filters_json string: drops any existing
 * entry for the field, then re-adds it only if a real subset is selected
 * (selecting every item = no filter). Shared by the row-field dropdown and the
 * Report Filter dropdown so both write the same shape computePivot consumes.
 */
export function buildFiltersJson(
  filtersJson: string,
  field: string,
  includeKeys: string[],
  totalItemCount: number,
): string {
  let filters: PivotFilterConfigLike[] = [];
  try {
    filters = JSON.parse(filtersJson) as PivotFilterConfigLike[];
  } catch {
    filters = [];
  }
  filters = filters.filter((f) => f.field !== field);
  if (includeKeys.length < totalItemCount) {
    filters.push({ field, include_values: includeKeys });
  }
  return JSON.stringify(filters);
}

/**
 * Build the rows_json + filters_json patch for an OK-commit of the row-field
 * dropdown. `sort` is written onto the first row config; the filter follows the
 * shared buildFiltersJson rule.
 */
export function buildPivotFieldUpdate(params: {
  rowsJson: string;
  filtersJson: string;
  rowField: string;
  sort: "ascending" | "descending";
  includeKeys: string[];
  totalItemCount: number;
}): { rows_json: string; filters_json: string } {
  const { rowsJson, filtersJson, rowField, sort, includeKeys, totalItemCount } =
    params;

  let rows: PivotRowConfigLike[] = [];
  try {
    rows = JSON.parse(rowsJson) as PivotRowConfigLike[];
  } catch {
    rows = [];
  }
  if (rows.length > 0) rows = [{ ...rows[0], sort }, ...rows.slice(1)];

  return {
    rows_json: JSON.stringify(rows),
    filters_json: buildFiltersJson(filtersJson, rowField, includeKeys, totalItemCount),
  };
}

/**
 * Report-filter display label. An empty / null include list means the field is
 * in the Filter area but unfiltered → "(All)"; a single value shows that value;
 * a strict subset > 1 shows "(Multiple)".
 */
export function reportFilterDisplay(
  items: PivotFieldItem[],
  includeKeys: string[] | null,
): string {
  if (includeKeys == null || includeKeys.length === 0 || includeKeys.length >= items.length)
    return "(All)";
  if (includeKeys.length === 1) {
    const only = items.find((i) => i.key === includeKeys[0]);
    return only ? only.label : includeKeys[0] || "(blank)";
  }
  return "(Multiple)";
}

/**
 * Write a Report Filter field's selection into filters_json. Unlike a row-field
 * By-Item filter, a Filter-AREA field's entry is ALWAYS kept (so its area
 * membership survives) — selecting everything just stores include_values: []
 * (which computePivot treats as no filter).
 */
export function buildReportFilterJson(
  filtersJson: string,
  field: string,
  includeKeys: string[],
  totalItemCount: number,
): string {
  let filters: PivotFilterConfigLike[] = [];
  try {
    filters = JSON.parse(filtersJson) as PivotFilterConfigLike[];
  } catch {
    filters = [];
  }
  const nextInclude = includeKeys.length >= totalItemCount ? [] : includeKeys;
  const idx = filters.findIndex((f) => f.field === field);
  if (idx >= 0) filters[idx] = { field, include_values: nextInclude };
  else filters.push({ field, include_values: nextInclude });
  return JSON.stringify(filters);
}

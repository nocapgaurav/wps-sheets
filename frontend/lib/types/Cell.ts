/**
 * TypeScript types mirroring the Cell Pydantic schemas.
 *
 * Cell          → full cell resource (GET range + PATCH responses)
 * CellPatch     → one entry in the PATCH /cells updates array
 * CellBatchUpdate → PATCH /api/sheets/sheets/{sheet_id}/cells request body
 * CellRangeOut  → GET /cells response body { cells, merges }
 * CellBatchOut  → PATCH /cells response body { cells }
 * CellClearRequest → POST /cells/clear request body
 * CellFormatRequest → POST /cells/format request body
 * CellMergeRequest → POST /cells/merge request body
 * CellUnmergeRequest → POST /cells/unmerge request body
 */

import type { CellFormat, CellFormatCreate } from "./CellFormat";
import type { MergedRange } from "./MergedRange";

export type CellDataType = "text" | "number" | "date" | "boolean" | "error" | "blank";
export type CellValue = string | number | boolean | null;

export interface Cell {
  id: number;
  sheet_id: number;
  row: number;
  col: number;
  value: CellValue;
  formula: string | null;
  data_type: CellDataType;
  computed_value: CellValue;
  format_id: number | null;
  format: CellFormat | null;
}

/** One mutation entry inside a PATCH /cells request body. */
export interface CellPatch {
  row: number;
  col: number;
  value?: string | null;
  formula?: string | null;
  format_id?: number | null;
}

export interface CellBatchUpdate {
  updates: CellPatch[];
}

export interface CellRange {
  /** A1 notation, e.g. "A1:Z100" */
  range: string;
}

/** GET /cells?range=... response */
export interface CellRangeOut {
  cells: Cell[];
  merges: MergedRange[];
}

/** PATCH /cells response */
export interface CellBatchOut {
  cells: Cell[];
}

export interface CellClearRequest {
  range: string;
  scope: "values" | "formats" | "all";
}

export interface CellFormatRequest {
  range: string;
  format: CellFormatCreate;
}

export interface CellMergeRequest {
  range: string;
  kind: "merge_all" | "merge_horizontal" | "merge_vertical";
}

export interface CellUnmergeRequest {
  range: string;
}

/** POST /cells/format response */
export interface CellFormatOut {
  format_id: number;
  cells: Cell[];
}

export interface RowInsertRequest {
  at: number;
  count: number;
  direction: "above" | "below";
}

export interface RowDeleteRequest {
  start: number;
  count: number;
}

export interface RowResizeRequest {
  start: number;
  count: number;
  height_px: number;
}

export interface ColumnInsertRequest {
  at: number;
  count: number;
  direction: "above" | "below";
}

export interface ColumnDeleteRequest {
  start: number;
  count: number;
}

export interface ColumnResizeRequest {
  start: number;
  count: number;
  width_px: number;
}

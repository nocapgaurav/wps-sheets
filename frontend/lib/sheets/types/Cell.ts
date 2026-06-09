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

import type { BorderLineStyle, CellFormat, CellFormatCreate } from "./CellFormat";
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
  /** JSON-array string of style runs when the cell mixes >1 style; null = plain. */
  rich_runs?: string | null;
}

/** One mutation entry inside a PATCH /cells request body. */
export interface CellPatch {
  row: number;
  col: number;
  value?: string | null;
  formula?: string | null;
  format_id?: number | null;
  /** Strip the cell's formatting (a null format_id leaves it unchanged). */
  clear_format?: boolean;
  /** Rich-text runs as a JSON-array string, or null to clear. */
  rich_runs?: string | null;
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

export interface CellBorderRequest {
  range: string;
  kind: "none" | "all" | "outside" | "thick" | "top" | "bottom" | "left" | "right" | "recolor";
  style: BorderLineStyle;
  color: string;
}

export type MergeKind =
  | "merge_center"
  | "merge_same"
  | "merge_content"
  | "merge_by_row"
  // legacy kinds still accepted by the backend (mapped to the above)
  | "merge_all"
  | "merge_horizontal"
  | "merge_vertical";

export interface CellMergeRequest {
  range: string;
  kind: MergeKind;
}

export interface CellUnmergeRequest {
  range: string;
}

export interface CellSplitFillRequest {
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

/** Insert/Delete cells over the selected rectangle only (not whole row/col). */
export type CellShiftOperation =
  | "insert-down"
  | "insert-right"
  | "delete-left"
  | "delete-up";

export interface CellShiftRequest {
  r1: number;
  c1: number;
  r2: number;
  c2: number;
  operation: CellShiftOperation;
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

/** Drag-reorder a contiguous block of rows/columns. `src_start`/`src_end` are
 *  inclusive 1-based; `dest` is the index the block is re-inserted BEFORE. */
export interface LineMoveRequest {
  src_start: number;
  src_end: number;
  dest: number;
}

export interface LineMoveResult {
  moved: number;
  dest_start: number;
}

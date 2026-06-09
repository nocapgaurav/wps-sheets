/**
 * Chart wire-shape types — mirror backend/app/sheets/schemas/chart.py.
 *
 * Backed by sheets_chart table (one row per floating chart anchored to a
 * Sheet). chart_type matches the InsertRibbon chart-family taxonomy.
 */

export type ChartType =
  | "column"
  | "line"
  | "pie"
  | "bar"
  | "area"
  | "scatter"
  | "stock"
  | "radar"
  | "combination"
  | "sparkline";

export interface ChartBase {
  anchor_row: number;
  anchor_col: number;
  offset_x_px?: number;
  offset_y_px?: number;
  width_px: number;
  height_px: number;
  chart_type: ChartType;
  chart_subtype?: string | null;
  title?: string | null;
  data_range?: string | null;
  series_json?: string | null;
  z_index?: number;
}

export type ChartCreate = ChartBase;

export interface ChartUpdate {
  anchor_row?: number;
  anchor_col?: number;
  offset_x_px?: number;
  offset_y_px?: number;
  width_px?: number;
  height_px?: number;
  chart_type?: ChartType;
  chart_subtype?: string | null;
  title?: string | null;
  data_range?: string | null;
  series_json?: string | null;
  z_index?: number;
}

export interface Chart extends Required<Pick<ChartBase, "anchor_row" | "anchor_col" | "width_px" | "height_px" | "chart_type">> {
  id: number;
  sheet_id: number;
  offset_x_px: number;
  offset_y_px: number;
  chart_subtype: string | null;
  title: string | null;
  data_range: string | null;
  series_json: string | null;
  z_index: number;
  created_at: string;
  updated_at: string;
}

export interface ChartList {
  items: Chart[];
  total: number;
  page: number;
}

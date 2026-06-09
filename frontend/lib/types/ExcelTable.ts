/**
 * TypeScript types mirroring the ExcelTable and ExcelTableColumn Pydantic schemas.
 *
 * ExcelTable             → full resource (GET + write responses)
 * ExcelTableCreate       → POST request body
 * ExcelTableUpdate       → PATCH request body
 * ExcelTableList         → paginated list { items, total, page }
 *
 * ExcelTableColumn       → full resource (GET responses)
 * ExcelTableColumnList   → paginated list { items, total, page }
 */

export type TotalsFunction =
  | "none"
  | "sum"
  | "average"
  | "count"
  | "max"
  | "min"
  | "stdev"
  | "var"
  | "custom";

// ── ExcelTable ──────────────────────────────────────────────────────────────

export interface ExcelTable {
  id: number;
  sheet_id: number;
  name: string;
  range_a1: string;
  style_name: string;
  show_header_row: boolean;
  show_totals_row: boolean;
  show_first_column: boolean;
  show_last_column: boolean;
  show_row_stripes: boolean;
  show_column_stripes: boolean;
  header_row_count: number;
  totals_row_count: number;
  auto_filter_enabled: boolean;
}

export interface ExcelTableCreate {
  name: string;
  range_a1: string;
  style_name?: string;
  show_header_row?: boolean;
  show_totals_row?: boolean;
  show_first_column?: boolean;
  show_last_column?: boolean;
  show_row_stripes?: boolean;
  show_column_stripes?: boolean;
  header_row_count?: number;
  totals_row_count?: number;
  auto_filter_enabled?: boolean;
}

export interface ExcelTableUpdate {
  name?: string | null;
  range_a1?: string | null;
  style_name?: string | null;
  show_header_row?: boolean | null;
  show_totals_row?: boolean | null;
  show_first_column?: boolean | null;
  show_last_column?: boolean | null;
  show_row_stripes?: boolean | null;
  show_column_stripes?: boolean | null;
  header_row_count?: number | null;
  totals_row_count?: number | null;
  auto_filter_enabled?: boolean | null;
}

export interface ExcelTableList {
  items: ExcelTable[];
  total: number;
  page: number;
}

// ── ExcelTableColumn ─────────────────────────────────────────────────────────

export interface ExcelTableColumn {
  id: number;
  table_id: number;
  col_index: number;
  name: string;
  totals_label: string | null;
  totals_function: string;
  totals_custom_formula: string | null;
  data_dxf_id: number | null;
  header_dxf_id: number | null;
}

export interface ExcelTableColumnList {
  items: ExcelTableColumn[];
  total: number;
  page: number;
}

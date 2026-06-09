/**
 * TypeScript types mirroring the PivotTable Pydantic schemas.
 *
 * PivotTable       → full resource (GET + write responses)
 * PivotTableCreate → POST /api/sheets/{sheet_id}/pivot_tables request body
 * PivotTableUpdate → PATCH /api/sheets/pivot_tables/{id} request body (all optional)
 * PivotTableList   → paginated list { items, total, page }
 *
 * Sub-types document the expected structure of the JSON string columns:
 *   rows_json    → PivotRowConfig[]
 *   cols_json    → PivotColConfig[]
 *   values_json  → PivotValueConfig[]
 *   filters_json → PivotFilterConfig[]
 *
 * The wire shape stores these as plain strings (json.stringify / json.parse at
 * call sites).  The sub-types below serve as authoritative shape documentation.
 */

export type PivotLayout = "compact" | "outline" | "tabular";

export type PivotSort = "ascending" | "descending" | "none";

export type PivotSummarizeBy =
  // Live vocabulary emitted by the Fields panel (sumtype.toLowerCase()).
  | "sum"
  | "count"
  | "counta"
  | "countunique"
  | "average"
  | "max"
  | "min"
  | "median"
  | "product"
  | "stdev"
  | "stdevp"
  | "var"
  | "varp"
  // Legacy aliases kept so older persisted configs still type-check.
  | "count_numbers"
  | "std_dev"
  | "std_devp";

export type PivotShowAs =
  | "normal"
  | "difference_from"
  | "percent_of"
  | "percent_difference_from"
  | "running_total"
  | "percent_of_row"
  | "percent_of_col"
  | "percent_of_total"
  | "index";

// ---------------------------------------------------------------------------
// JSON array sub-shapes
// ---------------------------------------------------------------------------

/** One entry in rows_json — a row dimension of the pivot. */
export interface PivotRowConfig {
  field: string;
  sort: PivotSort;
  show_subtotals: boolean;
}

/** One entry in cols_json — a column dimension of the pivot. */
export interface PivotColConfig {
  field: string;
  sort: PivotSort;
  show_subtotals: boolean;
}

/** One entry in values_json — a value/measure of the pivot. */
export interface PivotValueConfig {
  field: string;
  summarize_by: PivotSummarizeBy;
  show_as: PivotShowAs;
}

/** One entry in filters_json — a report filter applied to the pivot. */
export interface PivotFilterConfig {
  field: string;
  include_values: string[];
}

// ---------------------------------------------------------------------------
// Main resource types
// ---------------------------------------------------------------------------

/** Display-tab persisted settings — every WPS Display control round-trips here. */
export interface PivotDisplayPersisted {
  theme_color_index: number;
  show_subtotals: boolean;
  show_row_headers: boolean;
  show_column_headers: boolean;
  item_label_repeat: boolean;
  show_expand_collapse: boolean;
  insert_blank_row: boolean;
  empty_cell_enabled: boolean;
  empty_cell_text: string;
  error_value_enabled: boolean;
  error_value_text: string;
  autofit_column_width: boolean;
  preserve_cell_formatting: boolean;
}

export interface PivotTable extends PivotDisplayPersisted {
  id: number;
  sheet_id: number;
  anchor_row: number;
  anchor_col: number;
  source_range: string;
  /** Sheet holding the source data; null ⇒ same sheet as the pivot. */
  source_sheet_id: number | null;
  /** JSON-serialised PivotRowConfig[] */
  rows_json: string;
  /** JSON-serialised PivotColConfig[] */
  cols_json: string;
  /** JSON-serialised PivotValueConfig[] */
  values_json: string;
  /** JSON-serialised PivotFilterConfig[] */
  filters_json: string;
  layout: PivotLayout;
  show_grand_total_rows: boolean;
  show_grand_total_cols: boolean;
}

export interface PivotTableCreate extends Partial<PivotDisplayPersisted> {
  anchor_row: number;
  anchor_col: number;
  source_range: string;
  source_sheet_id?: number | null;
  rows_json?: string;
  cols_json?: string;
  values_json?: string;
  filters_json?: string;
  layout?: PivotLayout;
  show_grand_total_rows?: boolean;
  show_grand_total_cols?: boolean;
}

export interface PivotTableUpdate extends Partial<PivotDisplayPersisted> {
  anchor_row?: number | null;
  anchor_col?: number | null;
  source_range?: string | null;
  rows_json?: string | null;
  cols_json?: string | null;
  values_json?: string | null;
  filters_json?: string | null;
  layout?: PivotLayout | null;
  show_grand_total_rows?: boolean | null;
  show_grand_total_cols?: boolean | null;
}

export interface PivotTableList {
  items: PivotTable[];
  total: number;
  page: number;
}

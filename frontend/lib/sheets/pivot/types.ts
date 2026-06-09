// FOUNDATION: pivot types ported from
//   rl_ms_excel/frontend/types/spreadsheet.ts (lines 343-460)
//
// Held here (not in the silo's main types/ folder) because pivot logic is
// big enough to deserve its own namespace, and the components / hooks ported
// from rl_ms_excel all import as a single block.
//
// Boundary to our backend: lib/sheets/pivot/backendAdapter.ts converts these
// in-memory shapes ↔ the JSON-string columns in `frontend/lib/sheets/types/
// PivotTable.ts`.

export type PivotSumType =
  | 'SUM'
  | 'COUNT'
  | 'COUNTA'
  | 'COUNTUNIQUE'
  | 'AVERAGE'
  | 'MAX'
  | 'MIN'
  | 'MEDIAN'
  | 'PRODUCT'
  | 'STDEV'
  | 'STDEVP'
  | 'VAR'
  | 'VARP';

export interface PivotTableStyle {
  headerBackgroundColor: string;
  headerBorderTop: string;
  headerBorderBottom: string;
  headerLineColor: string;
  outerBorder: string;
  outerBorderBottom: string;
  columnBorder: string;
  evenRowBackgroundColor: string;
  oddRowBackgroundColor: string;
  cellLineColor: string;
  rowBorderColor: string;
  tooltip: string;
}

export type ShowAsMode =
  | 'No Calculation'
  | '% of Grand Total'
  | '% of Column Total'
  | '% of Row Total'
  | '% Of'
  | '% of Parent Row Total'
  | '% of Parent Column Total'
  | '% of Parent Total'
  | 'Difference From'
  | '% Difference From'
  | 'Running Total In'
  | '% Running Total In'
  | 'Rank Smallest to Largest'
  | 'Rank Largest to Smallest'
  | 'Index';

export interface PivotField {
  /** Column index in source data. */
  index: number;
  /** Source field name (column header). */
  name: string;
  /** User-defined display name for values zone (overrides "SUM of X"). */
  customName?: string;
  /** Aggregation type (only meaningful in the values zone). */
  sumtype?: PivotSumType;
  /** Unique id for duplicate Values-zone entries. */
  instanceId?: string;
  /** True if the source column contains numeric data. */
  isNumeric?: boolean;
  /** Selected filter values (undefined = all). */
  selectedValues?: string[];
  /** All unique values in this column (cached for the filter dropdown). */
  uniqueValues?: string[];
  /** Sort order for row/column label fields (undefined = data-source order). */
  sortOrder?: 'asc' | 'desc';
  /** Sort by a specific value field. */
  sortByValue?: {
    valueFieldInstanceId: string;
    order: 'asc' | 'desc';
  };
  /** "Show Values As" mode. */
  showAs?: ShowAsMode;
  /** Base field/item for Difference From / % Of etc. */
  showAsBaseField?: string;
  showAsBaseItem?: string;
  /** Row/Column subtotal "Summary" choice ("Auto" | "no summary" | a function
   *  label). "no summary" hides this field's subtotals. */
  summary?: string;
}

export interface PivotTableConfig {
  filters: PivotField[];
  rows: PivotField[];
  columns: PivotField[];
  values: PivotField[];
}

export interface PivotTableSettings {
  showGrandTotalRows: boolean;
  showGrandTotalColumns: boolean;
  subtotalMode: 'none' | 'top' | 'bottom';
  fieldLayout: 'separateColumns' | 'singleColumn';
  characterIndent: number;
  itemLabelRepeat: boolean;
  showBlankLine: boolean;
  autoFitColumnWidths: boolean;
  showExpandCollapse: boolean;
  rowHeaders: boolean;
  columnHeaders: boolean;
  bandedRows: boolean;
  bandedColumns: boolean;
  collapseAll: boolean;
  collapsedItems?: string[];
  errorValueDisplay: string;
  emptyCellDisplay: string;
  saveSourceData: boolean;
  refreshOnOpen: boolean;
  altTextTitle: string;
  altTextDescription: string;
}

export interface PivotTableDefinition {
  name: string;
  sourceRange: string;
  location: string;
  sourceSheetId?: string;
  config: PivotTableConfig;
  style?: PivotTableStyle;
  settings?: PivotTableSettings;
  lastRenderedDimensions?: { rows: number; cols: number; filterCount: number };
}

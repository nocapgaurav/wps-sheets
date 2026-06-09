/**
 * TypeScript types mirroring the ColumnWidth Pydantic schemas.
 *
 * ColumnWidth       → full resource (GET + write responses)
 * ColumnWidthCreate → POST request body (upsert on sheet_id + col_index)
 * ColumnWidthUpdate → PATCH request body
 * ColumnWidthList   → paginated list { items, total, page }
 */

export interface ColumnWidth {
  id: number;
  sheet_id: number;
  col_index: number;
  width_px: number;
  hidden: boolean;
}

export interface ColumnWidthCreate {
  col_index: number;
  width_px: number;
  hidden?: boolean;
}

export interface ColumnWidthUpdate {
  width_px?: number | null;
  hidden?: boolean | null;
}

export interface ColumnWidthList {
  items: ColumnWidth[];
  total: number;
  page: number;
}

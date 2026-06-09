/**
 * TypeScript types mirroring the RowHeight Pydantic schemas.
 *
 * RowHeight       → full resource (GET + write responses)
 * RowHeightCreate → POST request body (upsert on sheet_id + row_index)
 * RowHeightUpdate → PATCH request body
 * RowHeightList   → paginated list { items, total, page }
 */

export interface RowHeight {
  id: number;
  sheet_id: number;
  row_index: number;
  height_px: number;
  hidden: boolean;
}

export interface RowHeightCreate {
  row_index: number;
  height_px: number;
  hidden?: boolean;
}

export interface RowHeightUpdate {
  height_px?: number | null;
  hidden?: boolean | null;
}

export interface RowHeightList {
  items: RowHeight[];
  total: number;
  page: number;
}

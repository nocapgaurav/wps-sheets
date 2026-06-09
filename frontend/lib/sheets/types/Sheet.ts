/**
 * TypeScript types mirroring the Sheet Pydantic schemas.
 *
 * Sheet       → full resource (GET + write responses)
 * SheetCreate → POST /api/sheets/workbooks/{workbook_id}/sheets request body
 * SheetUpdate → PATCH /api/sheets/sheets/{id} request body
 * SheetList   → paginated list { items, total, page }
 */

export interface Sheet {
  id: number;
  workbook_id: number;
  name: string;
  index: number;
  tab_color: string | null;
  hidden: boolean;
  protected: boolean;
  view_zoom: number;
  view_grid_lines: boolean;
  view_headings: boolean;
  freeze_rows: number;
  freeze_cols: number;
  clipped_rows: number;
  clipped_cols: number;
  view_eye_protect: boolean;
  view_interlaced_color: string | null;
  view_highlight_color: string | null;
  /** Sheet-wide default column width (px) for columns without an override. */
  default_column_width_px: number;
}

export interface SheetCreate {
  name: string;
  index?: number | null;
}

export interface SheetUpdate {
  name?: string | null;
  index?: number | null;
  tab_color?: string | null;
  hidden?: boolean | null;
  freeze_rows?: number | null;
  freeze_cols?: number | null;
  clipped_rows?: number | null;
  clipped_cols?: number | null;
  view_zoom?: number | null;
  view_grid_lines?: boolean | null;
  view_headings?: boolean | null;
  view_eye_protect?: boolean | null;
  view_interlaced_color?: string | null;
  view_highlight_color?: string | null;
  default_column_width_px?: number | null;
}

export interface SheetList {
  items: Sheet[];
  total: number;
  page: number;
}

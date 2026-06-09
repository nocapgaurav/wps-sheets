/**
 * TypeScript types mirroring the Image Pydantic schemas.
 *
 * Image       → full resource (GET + write responses)
 * ImageCreate → POST /api/sheets/sheets/{sheet_id}/images request body
 * ImageUpdate → PATCH /api/sheets/images/{id} request body (all optional)
 * ImageList   → paginated list { items, total, page }
 */

export interface Image {
  id: number;
  sheet_id: number;
  anchor_row: number;
  anchor_col: number;
  offset_x_px: number;
  offset_y_px: number;
  width_px: number;
  height_px: number;
  src_url: string;
  alt_text: string;
}

export interface ImageCreate {
  sheet_id: number;
  anchor_row: number;
  anchor_col: number;
  offset_x_px?: number;
  offset_y_px?: number;
  width_px: number;
  height_px: number;
  src_url: string;
  alt_text?: string;
}

export interface ImageUpdate {
  anchor_row?: number | null;
  anchor_col?: number | null;
  offset_x_px?: number | null;
  offset_y_px?: number | null;
  width_px?: number | null;
  height_px?: number | null;
  src_url?: string | null;
  alt_text?: string | null;
}

export interface ImageList {
  items: Image[];
  total: number;
  page: number;
}

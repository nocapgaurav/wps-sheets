/**
 * TypeScript types mirroring the LocalFileEmbed Pydantic schemas.
 *
 * LocalFileEmbed       → full resource (GET + write responses)
 * LocalFileEmbedCreate → POST /api/sheets/sheets/{sheet_id}/local-files request body
 * LocalFileEmbedUpdate → PATCH /api/sheets/local-files/{id} request body (all optional)
 * LocalFileEmbedList   → paginated list { items, total, page }
 */

export interface LocalFileEmbed {
  id: number;
  sheet_id: number;
  anchor_row: number;
  anchor_col: number;
  file_name: string;
  file_url: string;
  file_size: number;
  mime_type: string;
  icon_url: string;
  created_at: string;
  created_by_user_id: number;
}

export interface LocalFileEmbedCreate {
  /** Backend pydantic requires sheet_id in the body even though it's also in
   *  the URL path. Keeping the FE shape in lockstep with LocalFileEmbedBase. */
  sheet_id: number;
  anchor_row: number;
  anchor_col: number;
  file_name: string;
  file_url: string;
  file_size: number;
  mime_type: string;
  icon_url?: string;
}

export interface LocalFileEmbedUpdate {
  anchor_row?: number | null;
  anchor_col?: number | null;
  file_name?: string | null;
  file_url?: string | null;
  file_size?: number | null;
  mime_type?: string | null;
  icon_url?: string | null;
}

export interface LocalFileEmbedList {
  items: LocalFileEmbed[];
  total: number;
  page: number;
}

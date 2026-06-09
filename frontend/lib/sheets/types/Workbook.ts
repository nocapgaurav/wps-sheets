/**
 * TypeScript types mirroring the Workbook Pydantic schemas.
 *
 * WorkbookOut       → full resource (GET + write responses)
 * WorkbookCreate    → POST /api/sheets/workbooks request body
 * WorkbookUpdate    → PATCH /api/sheets/workbooks/{id} request body
 * WorkbookList      → paginated list { items, total, page }
 */

export interface Workbook {
  id: number;
  /** Public alphanumeric URL token (/sheets/<slug>). */
  slug: string | null;
  name: string;
  owner_user_id: number;
  app_type: string;
  thumbnail_url: string | null;
  starred: boolean;
  is_template: boolean;
  template_category: string | null;
  created_at: string;
  updated_at: string;
  last_opened_at: string | null;
}

export interface WorkbookCreate {
  name: string;
  template_id?: number | null;
}

export interface WorkbookUpdate {
  name?: string | null;
  starred?: boolean | null;
}

export interface WorkbookList {
  items: Workbook[];
  total: number;
  page: number;
}

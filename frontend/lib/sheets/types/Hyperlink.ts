/**
 * TypeScript types mirroring the Hyperlink Pydantic schemas.
 *
 * Hyperlink       → full resource (GET + write responses)
 * HyperlinkCreate → POST /api/sheets/sheets/{sheet_id}/hyperlinks request body
 * HyperlinkUpdate → PATCH /api/sheets/hyperlinks/{id} request body (all optional)
 * HyperlinkList   → paginated list { items, total, page }
 */

export interface Hyperlink {
  id: number;
  sheet_id: number;
  row: number;
  col: number;
  url: string;
  label: string;
}

export interface HyperlinkCreate {
  sheet_id: number;
  row: number;
  col: number;
  url: string;
  label?: string;
}

export interface HyperlinkUpdate {
  row?: number | null;
  col?: number | null;
  url?: string | null;
  label?: string | null;
}

export interface HyperlinkList {
  items: Hyperlink[];
  total: number;
  page: number;
}

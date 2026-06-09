/**
 * TypeScript types mirroring the Checkbox Pydantic schemas.
 *
 * Checkbox       → full resource (GET + write responses)
 * CheckboxCreate → POST /api/sheets/sheets/{sheet_id}/checkboxes request body
 * CheckboxUpdate → PATCH /api/sheets/checkboxes/{id} request body (all optional)
 * CheckboxList   → paginated list { items, total, page }
 */

export type CheckboxStyle = "default" | "square" | "circle";

export interface Checkbox {
  id: number;
  sheet_id: number;
  row: number;
  col: number;
  value: boolean;
  style: CheckboxStyle;
  created_at: string;
  updated_at: string;
}

export interface CheckboxCreate {
  sheet_id: number;
  row: number;
  col: number;
  value?: boolean;
  style?: CheckboxStyle;
}

export interface CheckboxUpdate {
  row?: number | null;
  col?: number | null;
  value?: boolean | null;
  style?: CheckboxStyle | null;
}

export interface CheckboxList {
  items: Checkbox[];
  total: number;
  page: number;
}

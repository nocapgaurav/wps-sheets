/**
 * TypeScript types mirroring the Dashboard Pydantic schemas.
 *
 * Dashboard       → full resource (GET + write responses)
 * DashboardCreate → POST /api/sheets/workbooks/{workbook_id}/dashboards request body
 * DashboardUpdate → PATCH /api/sheets/dashboards/{id} request body (all optional)
 * DashboardList   → paginated list { items, total, page }
 */

export type DashboardTheme = "light" | "dark" | "auto";

export interface Dashboard {
  id: number;
  workbook_id: number;
  name: string;
  layout: string;
  theme: DashboardTheme;
  width_px: number;
  height_px: number;
  created_at: string;
  updated_at: string;
  created_by_user_id: number;
}

export interface DashboardCreate {
  name: string;
  layout?: string;
  theme?: DashboardTheme;
  width_px?: number;
  height_px?: number;
}

export interface DashboardUpdate {
  name?: string | null;
  layout?: string | null;
  theme?: DashboardTheme | null;
  width_px?: number | null;
  height_px?: number | null;
}

export interface DashboardList {
  items: Dashboard[];
  total: number;
  page: number;
}

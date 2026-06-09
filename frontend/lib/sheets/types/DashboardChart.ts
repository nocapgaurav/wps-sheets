/**
 * TypeScript types mirroring the DashboardChart Pydantic schemas.
 *
 * DashboardChart       → full resource (GET + write responses)
 * DashboardChartCreate → POST /api/sheets/dashboards/{id}/charts request body
 * DashboardChartUpdate → PATCH /api/sheets/dashboard-charts/{id} request body (all optional)
 * DashboardChartList   → paginated list { items, total, page }
 *
 * chart_id is nullable — null represents an empty "add chart" placeholder slot.
 */

export interface DashboardChart {
  id: number;
  dashboard_id: number;
  /** null when the slot is an empty placeholder */
  chart_id: number | null;
  slot_index: number;
  x_px: number;
  y_px: number;
  width_px: number;
  height_px: number;
}

export interface DashboardChartCreate {
  chart_id?: number | null;
  slot_index?: number;
  x_px?: number;
  y_px?: number;
  width_px?: number;
  height_px?: number;
  dashboard_id: number;
}

export interface DashboardChartUpdate {
  chart_id?: number | null;
  slot_index?: number | null;
  x_px?: number | null;
  y_px?: number | null;
  width_px?: number | null;
  height_px?: number | null;
}

export interface DashboardChartList {
  items: DashboardChart[];
  total: number;
  page: number;
}

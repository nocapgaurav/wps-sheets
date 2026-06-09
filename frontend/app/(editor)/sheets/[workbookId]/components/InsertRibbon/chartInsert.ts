/**
 * Single source of truth for the chart-create payload, shared by every
 * chart-insert entry point (Insert ribbon icon strip + Home ribbon chart
 * menu) so a chart inserted from either renders identically.
 */

import type { ChartCreate } from "@/sheets/types/Chart";
import type { SelectionRange } from "../../types";
import { selectionToA1 } from "../../types";
import type { ChartType } from "./types";

/**
 * Build the POST body for a new chart. Selection-aware: the chart is scoped to
 * the exact selected cells (`data_range`) and anchored two columns to the right
 * of the selection, matching Excel's Insert ▸ Chart. With no selection it falls
 * back to anchoring near C2 with no data range (renderer uses the viewport).
 */
export function buildChartCreatePayload(
  type: ChartType,
  subtypeKey: string,
  selection: SelectionRange | null,
): ChartCreate {
  let anchor_row = 2;
  let anchor_col = 3;
  let data_range: string | null = null;

  if (selection) {
    const r1 = Math.min(selection.anchor.row, selection.focus.row);
    const c2 = Math.max(selection.anchor.col, selection.focus.col);
    data_range = selectionToA1(selection);
    anchor_row = r1;
    anchor_col = c2 + 2;
  }

  return {
    anchor_row,
    anchor_col,
    offset_x_px: 0,
    offset_y_px: 0,
    width_px: 480,
    height_px: 300,
    chart_type: type,
    chart_subtype: subtypeKey,
    // Seed the default chart-title text so a new chart shows a real, editable
    // name (matches WPS) instead of a faint placeholder.
    title: "Chart Title",
    data_range,
    series_json: null,
    z_index: 0,
  };
}

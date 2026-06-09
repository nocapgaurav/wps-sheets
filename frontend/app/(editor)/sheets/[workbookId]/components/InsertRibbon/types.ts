/**
 * Screen-local types for InsertRibbon.
 */

/** Union of all popover/dialog keys that can be open at one time. */
export type PopoverKey =
  | "pivot-table"
  | "cell"
  | "row-col"
  | "checkbox"
  | "drop-down-list"
  | "picture"
  | "link"
  | "symbol"
  | "comment"
  | "watermark"
  | "dashboard"
  | "chart-column"
  | "chart-line"
  | "chart-pie"
  | "chart-bar"
  | "chart-area"
  | "chart-scatter"
  | "chart-stock"
  | "chart-radar"
  | "chart-combination"
  | "chart-sparkline"
  | null;

/** Chart type keys — subset of PopoverKey */
export type ChartType =
  | "column"
  | "line"
  | "pie"
  | "bar"
  | "area"
  | "scatter"
  | "stock"
  | "radar"
  | "combination"
  | "sparkline";

/** A single ribbon button's metadata (used internally for chart family). */
export interface ChartButtonDef {
  key: ChartType;
  label: string;
  popoverKey: PopoverKey;
}

/**
 * Shared visual tokens for the WPS PivotTable Fields/Display panel.
 * Lifted verbatim from the captured WPS reference (s* classes).
 */

export const PANEL = {
  width: 380,
  paddingLeft: 20,
  paddingRight: 18,
  paddingTop: 20,
  panelBg: "#fafafa",
  text: "rgba(13, 13, 13, 0.9)",
  textSubtle: "rgba(13, 13, 13, 0.66)",
  textMuted: "rgba(13, 13, 13, 0.46)",
  border: "rgba(13, 13, 13, 0.12)",
  borderStrong: "rgba(13, 13, 13, 0.48)",
  white: "#ffffff",
  /** WPS green used for active tab + Fields label + Data refreshed dot. */
  green: "#20804E",
  greenAccent: "#109968",
  greenTab: "#057c52",
  /** Blue accent (rare in WPS — used for Calculated Field link + radios). */
  blue: "#0a6cff",
  iconSubtle: "#757575",
} as const;

/** 16-slot theme palette matching the WPS picker (top 6 visible by default). */
export const THEME_COLOR_PALETTE: string[] = [
  "#9aa0a6", // gray (default / no theme)
  "#ed8f4d", // orange
  "#d36a4a", // burnt orange
  "#3b6fbf", // blue
  "#f2c544", // yellow
  "#5cb56c", // green
  "#a55fb6", // purple
  "#5dbfdc", // cyan
  "#c83a4d", // red
  "#7c4dff", // indigo
  "#5cbb9a", // teal
  "#f4a261", // peach
  "#2f4858", // navy
  "#c4a45a", // bronze
  "#8d6e63", // brown
  "#455a64", // slate
];

export const ZONE_LABELS = {
  filters: "Filter",
  columns: "Column",
  rows: "Row",
  values: "Value",
} as const;

export const ZONE_HINTS = {
  filters: "Filter data according to fields",
  columns: "Fill fields in as columns",
  rows: "Fill fields in as rows",
  values: "Values corresponding to the rows and columns",
} as const;

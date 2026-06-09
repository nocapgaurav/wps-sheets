/**
 * Cross-cut types shared by the WPS PivotTable Fields/Display panel widgets.
 */

export type ZoneKey = "filters" | "columns" | "rows" | "values";

/** Layout matches the backend's `pivot_table.layout` enum. */
export type PivotDisplayLayout = "compact" | "outline" | "tabular";

/**
 * Full Display-tab state — every control round-trips through here AND through
 * the backend's PivotTableUpdate payload (1:1 mapping in PivotTableFieldsPanelHost).
 */
export interface PivotDisplaySettings {
  themeColorIndex: number;
  layout: PivotDisplayLayout;
  showGrandTotalRows: boolean;
  showGrandTotalCols: boolean;
  showSubtotals: boolean;
  showRowHeaders: boolean;
  showColumnHeaders: boolean;
  itemLabelRepeat: boolean;
  showExpandCollapse: boolean;
  insertBlankRow: boolean;
  emptyCellEnabled: boolean;
  emptyCellText: string;
  errorValueEnabled: boolean;
  errorValueText: string;
  autofitColumnWidth: boolean;
  preserveCellFormatting: boolean;
}

export const DEFAULT_DISPLAY_SETTINGS: PivotDisplaySettings = {
  themeColorIndex: 0,
  layout: "compact",
  showGrandTotalRows: true,
  showGrandTotalCols: true,
  showSubtotals: true,
  showRowHeaders: true,
  showColumnHeaders: true,
  itemLabelRepeat: false,
  showExpandCollapse: true,
  insertBlankRow: false,
  emptyCellEnabled: true,
  emptyCellText: "",
  errorValueEnabled: false,
  errorValueText: "",
  autofitColumnWidth: false,
  preserveCellFormatting: true,
};

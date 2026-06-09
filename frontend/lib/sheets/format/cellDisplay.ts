// Single source of truth for how a cell's value is painted: the display TEXT
// and the canvas FONT string. The grid renderer (CellCanvas) and the column
// auto-fit measurement (SpreadsheetEditor) MUST go through these so the two can
// never diverge — a font-family/format mismatch between paint and measure
// silently breaks auto-fit (the column is sized for a narrower string than the
// one actually drawn, so it never grows to fit).

import { formatCellValue } from "@/sheets/utils/formatCellValue";
import { formatNumberDisplay, type NumberFormatLike } from "./formatNumber";

/** The grid's default cell font — Excel/WPS render numbers in SimSun (宋体),
 *  whose Latin digits are noticeably wider than a Western UI font. */
export const DEFAULT_CELL_FONT_FAMILY = "宋体";
export const DEFAULT_CELL_FONT_SIZE = 11;

export interface CellFontLike {
  font_size?: number | null;
  font_family?: string | null;
  bold?: boolean | null;
  italic?: boolean | null;
}

/** The exact `ctx.font` string the grid paints a cell with. */
export function buildCellFontString(fmt: CellFontLike | null | undefined): string {
  const size = fmt?.font_size ?? DEFAULT_CELL_FONT_SIZE;
  const family = fmt?.font_family ?? DEFAULT_CELL_FONT_FAMILY;
  let s = "";
  if (fmt?.italic) s += "italic ";
  if (fmt?.bold) s += "bold ";
  s += `${size}px "${family}", -apple-system, sans-serif`;
  return s;
}

/** The exact text the grid paints for a cell value: a date-typed cell whose
 *  format isn't a date/time format still renders as a date (so the raw ISO
 *  value doesn't leak), otherwise the number/percentage/date formatter runs. */
export function getCellDisplayText(
  value: unknown,
  dataType: string | null | undefined,
  fmt: NumberFormatLike | null | undefined,
): string {
  if (
    dataType === "date" &&
    fmt?.number_format !== "date" &&
    fmt?.number_format !== "time"
  ) {
    return formatCellValue(
      value as string | number | boolean | null,
      "date",
      fmt?.number_format_pattern ?? "yyyy/m/d",
    );
  }
  return formatNumberDisplay(value, fmt);
}

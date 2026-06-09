// applyTableStyle — turn a (TableStyle + toggles + selection rect) into a list
// of per-cell `CellFormatCreate` patches. UI-free so it can be reused by
// tests/e2e fixtures. Produces exactly what the gallery tile shows:
//
//  • Fill — header row → headerBg (when Head Row on); body → banding between
//    oddFill / evenFill (oddFill everywhere when no banding), matching the
//    preview's `cellFill` math 1:1.
//
//  • Borders — per EDGE, each with its own colour (the schema now carries
//    border_color_{top,right,bottom,left}). The selection's outer perimeter is
//    drawn in the style's `frameColor`; inner row/column separators are drawn in
//    `innerLineColor` (#0d0d0d). This is what lets a corner cell show a coloured
//    frame edge next to a black gridline edge — impossible with one colour.
//      top    : first row  → frameColor (frame is top+bottom on every style)
//      bottom : last row   → frameColor; header row → innerLineColor (black
//               underline); else rowLines → innerLineColor
//      left   : first col + frameSides==="all" → frameColor
//      right  : last col + frameSides==="all" → frameColor; else colLines →
//               innerLineColor
//
//  • Head Row bolds the header; First Column bolds body col 0.
//
// Font/family/size/alignment/number-format are carried from the active cell's
// format (`base`) so applying a style doesn't wipe them.

import type { CellFormat, CellFormatCreate, BorderStyle } from "@/sheets/types/CellFormat";
import { readableText, type TableStyle } from "./tableStyles";
import type { TableStyleOptions } from "./FormatAsTableDropdown";

interface Rect {
  r1: number;
  r2: number;
  c1: number;
  c2: number;
}

interface PerCellPatch {
  row: number;
  col: number;
  format: CellFormatCreate;
}

const THIN: BorderStyle = "thin";
const NONE: BorderStyle = "none";

interface Edge {
  style: BorderStyle;
  color: string | null;
}
const NO_EDGE: Edge = { style: NONE, color: null };

function resolveBodyFill(
  style: TableStyle,
  options: TableStyleOptions,
  effRow: number,
  colIndex: number,
): string {
  const evenRow = effRow % 2 === 0;
  const evenCol = colIndex % 2 === 0;
  if (options.bandedRows && options.bandedColumns) {
    return evenRow || evenCol ? style.evenFill : style.oddFill;
  }
  if (options.bandedRows) return evenRow ? style.evenFill : style.oddFill;
  if (options.bandedColumns) return evenCol ? style.evenFill : style.oddFill;
  return style.oddFill;
}

function formatForCell(
  style: TableStyle,
  options: TableStyleOptions,
  rect: Rect,
  base: CellFormatCreate | null,
  row: number,
  col: number,
): CellFormatCreate {
  // Styles 15–24 ignore Head Row; only styles 25–30 honor First Column.
  const headRow = options.headRow && style.headRowEffect;
  const firstCol = options.firstColumn && style.firstColEffect;
  const isHeader = headRow && row === rect.r1;
  const isFirstColCell = firstCol && col === rect.c1;
  const isFirstRow = row === rect.r1;
  const isLastRow = row === rect.r2;
  const isFirstCol = col === rect.c1;
  const isLastCol = col === rect.c2;
  const allSides = style.frameSides === "all";

  // ── Fill ────────────────────────────────────────────────────────────
  // Header row and First Column override with the style's accent fill (header
  // takes precedence on the corner cell).
  const effRow = headRow ? row - rect.r1 - 1 : row - rect.r1;
  const fill =
    isHeader || isFirstColCell
      ? style.headerBg
      : style.bandFill
        ? resolveBodyFill(style, options, effRow, col - rect.c1)
        : style.oddFill;

  // ── Per-edge borders ────────────────────────────────────────────────
  const top: Edge = isFirstRow ? { style: THIN, color: style.frameColor } : NO_EDGE;

  // Pure-outline styles (1–6, 13) add row separators when Banded Rows is on.
  const showRowLines = style.rowLines || (options.bandedRows && !style.bandFill);
  let bottom: Edge = NO_EDGE;
  if (isLastRow) bottom = { style: THIN, color: style.frameColor };
  else if (isHeader) bottom = { style: THIN, color: style.innerLineColor };
  else if (showRowLines) bottom = { style: THIN, color: style.innerLineColor };

  const left: Edge =
    isFirstCol && allSides ? { style: THIN, color: style.frameColor } : NO_EDGE;

  // Pure-outline styles (1–6, 13) add column separators when Banded Columns is on.
  const showColLines = style.colLines || (options.bandedColumns && !style.bandFill);
  let right: Edge = NO_EDGE;
  if (isLastCol && allSides) right = { style: THIN, color: style.frameColor };
  else if (!isLastCol && showColLines) {
    right = { style: THIN, color: style.innerLineColor };
  }

  // Single representative colour for legacy/fallback consumers.
  const repColor =
    top.color ?? bottom.color ?? left.color ?? right.color ?? null;

  return {
    ...(base ?? {}),
    fill_color: fill,
    // Accent-filled cells use the header text colour; a dark banded body fill
    // forces white text for legibility; otherwise keep the base text colour.
    text_color:
      isHeader || isFirstColCell
        ? style.headerText
        : readableText(fill) === "#ffffff"
          ? "#ffffff"
          : base?.text_color ?? null,
    // Bold ONLY on header / first-column accent cells. Carrying `base.bold`
    // forward would propagate the anchor cell's bold state across every body
    // cell in the table, silently restyling the selection beyond the table
    // toggles. Body cells stay non-bold (matches the reference template).
    bold: isHeader || isFirstColCell,
    italic: base?.italic ?? false,
    underline: base?.underline ?? false,
    strikethrough: base?.strikethrough ?? false,
    h_align: base?.h_align ?? null,
    v_align: base?.v_align ?? null,
    wrap: base?.wrap ?? false,
    border_top: top.style,
    border_right: right.style,
    border_bottom: bottom.style,
    border_left: left.style,
    border_color: repColor,
    border_color_top: top.color,
    border_color_right: right.color,
    border_color_bottom: bottom.color,
    border_color_left: left.color,
  };
}

/**
 * Build the full list of cell patches needed to apply `style` across the
 * given selection rectangle, honoring the four toggles.
 *
 * `base` is the active cell's current format — its font/size/alignment are
 * copied into each patch so we don't wipe them.
 */
export function buildTableStylePatches(
  style: TableStyle,
  options: TableStyleOptions,
  rect: Rect,
  base: CellFormat | CellFormatCreate | null,
): PerCellPatch[] {
  const patches: PerCellPatch[] = [];
  const baseCreate: CellFormatCreate | null = base
    ? {
        font_family: base.font_family ?? null,
        font_size: base.font_size ?? null,
        bold: base.bold ?? false,
        italic: base.italic ?? false,
        underline: base.underline ?? false,
        strikethrough: base.strikethrough ?? false,
        h_align: base.h_align ?? null,
        v_align: base.v_align ?? null,
        wrap: base.wrap ?? false,
        number_format: base.number_format ?? null,
        number_format_pattern: base.number_format_pattern ?? null,
        text_color: base.text_color ?? null,
      }
    : null;
  for (let r = rect.r1; r <= rect.r2; r++) {
    for (let c = rect.c1; c <= rect.c2; c++) {
      patches.push({
        row: r,
        col: c,
        format: formatForCell(style, options, rect, baseCreate, r, c),
      });
    }
  }
  return patches;
}

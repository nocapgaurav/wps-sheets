// applyTableStyle — turn a (TableStyle + toggles + selection rect) into a list
// of per-cell `CellFormatCreate` patches. UI-free so it can be reused by
// tests/e2e fixtures.
//
// Logic ported 1:1 from
// `rl_ms_excel_scratch/frontend/components/spreadsheet/SpreadsheetGrid/useTableOperations.ts`
// → `handleApplyTableStyle`. Keep these in lockstep so the worksheet behavior
// matches what rl_excel produces:
//
//  • Header row (when headRow=true): solid `headerBackgroundColor`, text =
//    `headerLineColor`, bold = true, top border = `headerBorderTop`, bottom
//    border = `headerBorderBottom`.
//
//  • Body banding (rl_excel parity):
//      effectiveDataIndex = headRow ? (row - startRow - 1) : (row - startRow)
//      columnIndex        = col - startCol
//      isEvenDataRow      = effectiveDataIndex % 2 === 0   (first body row IS even)
//      isEvenColumn       = columnIndex        % 2 === 0
//      bandedRows && bandedColumns → (even OR even) ? evenBg : oddBg
//      bandedRows                  → isEvenDataRow  ? evenBg : oddBg
//      bandedColumns               → isEvenColumn   ? evenBg : oddBg
//      neither                     → no fill
//
//  • First Column = ONLY bold body cells in col 0 (no background change).
//    Last Column would also bold col N-1; we don't expose that toggle yet.
//
//  • Borders — per-edge as in rl_excel's body of `handleApplyTableStyle`:
//      row === startRow:  top    = headRow ? headerBorderTop : outerBorder
//      row === endRow:    bottom = outerBorderBottom (or bodyRowBorderColor)
//      header bottom rule when headRow=true and not the last row
//      body row bottom    = bodyRowBorderColor (the same helper rl_excel uses)
//      col === startCol:  left   = outerBorder
//      col === endCol:    right  = outerBorder, else columnBorder
//
//  • If the cell had a previously user-set fill (`base.fill_color`), we keep it
//    — this mirrors rl_excel's `existingCell.customBg` precedence.

import type { CellFormat, CellFormatCreate, BorderStyle } from "@/sheets/types/CellFormat";
import type { TableStyle } from "./tableStyles";
import { getPreviewRowBorderColor } from "./tableStyles";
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

const SOLID: BorderStyle = "thin";
const NONE: BorderStyle = "none";

// Body background per rl_excel's exact branch structure.
function resolveBodyFill(
  style: TableStyle,
  options: TableStyleOptions,
  effectiveDataIndex: number,
  columnIndex: number,
): string | null {
  const isEvenDataRow = effectiveDataIndex % 2 === 0;
  const isEvenColumn = columnIndex % 2 === 0;

  if (options.bandedRows && options.bandedColumns) {
    return isEvenDataRow || isEvenColumn
      ? style.evenRowBackgroundColor
      : style.oddRowBackgroundColor;
  }
  if (options.bandedRows) {
    return isEvenDataRow
      ? style.evenRowBackgroundColor
      : style.oddRowBackgroundColor;
  }
  if (options.bandedColumns) {
    return isEvenColumn
      ? style.evenRowBackgroundColor
      : style.oddRowBackgroundColor;
  }
  // No banding + no toggles for col → no fill (preserve existing).
  return null;
}

function formatForCell(
  style: TableStyle,
  options: TableStyleOptions,
  rect: Rect,
  base: CellFormatCreate | null,
  row: number,
  col: number,
): CellFormatCreate {
  const isHeaderRow = row === rect.r1;
  const isLastRow = row === rect.r2;
  const isStartCol = col === rect.c1;
  const isEndCol = col === rect.c2;

  // Row indices used by the banding math — match rl_excel exactly.
  const visibleDataIndex = row - rect.r1 - 1;
  const effectiveDataIndex = options.headRow ? visibleDataIndex : row - rect.r1;
  const columnIndex = col - rect.c1;

  const bodyRowBorderColor = getPreviewRowBorderColor(style);

  // ── Background ──────────────────────────────────────────────────────
  // rl_excel: header bg if header && headRow; else banding; else empty.
  // We preserve a previously user-set fill (base.fill_color) — rl_excel's
  // `customBg` precedence.
  let fill: string | null;
  if (isHeaderRow && options.headRow) {
    fill = style.headerBackgroundColor;
  } else {
    fill = resolveBodyFill(style, options, effectiveDataIndex, columnIndex);
  }
  const effectiveFill = base?.fill_color ? base.fill_color : fill;

  // ── Text color ──────────────────────────────────────────────────────
  // rl_excel: header → headerLineColor; body → cellLineColor.
  // Preserve user-set text color (base.text_color → "customFc" parity).
  const textColor =
    isHeaderRow && options.headRow ? style.headerLineColor : style.cellLineColor;
  const effectiveText = base?.text_color ? base.text_color : textColor;

  // ── Bold ────────────────────────────────────────────────────────────
  // rl_excel: header bold; first/last column bold in body.
  const isBold =
    (isHeaderRow && options.headRow) ||
    (!isHeaderRow && options.firstColumn && isStartCol);

  // ── Per-edge borders ────────────────────────────────────────────────
  // Each edge consults the same source-of-truth fields rl_excel uses.
  // We resolve a single representative `border_color` for the payload
  // (Cell schema carries one color, not per-edge colors).

  // Top
  const headerTopOK = style.headerBorderTop !== "none";
  const outerOK = style.outerBorder !== "none";
  let topBorderColor: string | null = null;
  let topBorder: BorderStyle = NONE;
  if (isHeaderRow) {
    const c = options.headRow ? style.headerBorderTop : style.outerBorder;
    if ((options.headRow && headerTopOK) || (!options.headRow && outerOK)) {
      topBorder = SOLID;
      topBorderColor = c;
    }
  }

  // Bottom — rl_excel cascades:
  //   endRow + !totalRow  → outerBorderBottom
  //   isHeader + headRow  → headerBorderBottom
  //   body row (!header)  → bodyRowBorderColor (same as preview helper)
  let bottomBorder: BorderStyle = NONE;
  let bottomBorderColor: string | null = null;
  if (isLastRow && style.outerBorderBottom !== "none") {
    bottomBorder = SOLID;
    bottomBorderColor = style.outerBorderBottom;
  } else if (isHeaderRow && options.headRow && style.headerBorderBottom !== "none") {
    bottomBorder = SOLID;
    bottomBorderColor = style.headerBorderBottom;
  } else if (!isHeaderRow && bodyRowBorderColor !== "none") {
    bottomBorder = SOLID;
    bottomBorderColor = bodyRowBorderColor;
  }

  // Left
  let leftBorder: BorderStyle = NONE;
  let leftBorderColor: string | null = null;
  if (isStartCol && style.outerBorder !== "none") {
    leftBorder = SOLID;
    leftBorderColor = style.outerBorder;
  }

  // Right — outerBorder on endCol, else columnBorder.
  let rightBorder: BorderStyle = NONE;
  let rightBorderColor: string | null = null;
  if (isEndCol && style.outerBorder !== "none") {
    rightBorder = SOLID;
    rightBorderColor = style.outerBorder;
  } else if (style.columnBorder !== "none") {
    rightBorder = SOLID;
    rightBorderColor = style.columnBorder;
  }

  // Single `border_color` for the payload — pick the first non-null in
  // edge-priority order (matches what the cell visually settles on).
  const borderColor =
    topBorderColor ??
    bottomBorderColor ??
    leftBorderColor ??
    rightBorderColor ??
    null;

  return {
    ...(base ?? {}),
    fill_color: effectiveFill,
    text_color: effectiveText,
    bold: isBold || (base?.bold ?? false),
    italic: base?.italic ?? false,
    underline: base?.underline ?? false,
    strikethrough: base?.strikethrough ?? false,
    h_align: base?.h_align ?? null,
    v_align: base?.v_align ?? null,
    wrap: base?.wrap ?? false,
    border_top: topBorder,
    border_right: rightBorder,
    border_bottom: bottomBorder,
    border_left: leftBorder,
    border_color: borderColor,
  };
}

/**
 * Build the full list of cell patches needed to apply `style` across the
 * given selection rectangle, honoring the four toggles.
 *
 * `base` is the active cell's current format — copied into each patch so we
 * don't wipe font/family/size/alignment.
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

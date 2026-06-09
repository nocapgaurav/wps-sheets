"use client";

// FOUNDATION: paint technique adapted from rl_ms_excel CellCanvas (see
// CellCanvas.tsx for details). Replaces the prior 1,000 × 52 = 52,000-DOM-cell
// loop with a single-canvas viewport painter — that loop was the entire source
// of the typing / scrolling latency.

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { Cell as CellData } from "@/sheets/types/Cell";
import type { CellFormat } from "@/sheets/types/CellFormat";
import type { Shape } from "@/sheets/types/Shape";
import type { SelectionRange, CellRef } from "../../types";
import { ColumnHeader } from "./ColumnHeader";
import { RowHeader } from "./RowHeader";
import { CellCanvas } from "./CellCanvas";
import { CellEditor, type EditCommitReason, type CellEditorHandle } from "./CellEditor";
import type { RichRun } from "@/sheets/utils/richText";
import { CellSelectionOverlay } from "./CellSelectionOverlay";
import { CopyMarchingAnts, type CopyRange } from "./CopyMarchingAnts";
import { PivotSourceBox } from "./PivotSourceBox";
import type { MergedRange } from "@/sheets/types/MergedRange";
import { FillHandle } from "./FillHandle";
import { CellMoveOverlay } from "./CellMoveOverlay";
import { findIndexAtPos } from "./paintHelpers";
import { useColumnWidths, useUpsertColumnWidth } from "@/sheets/hooks/useColumnWidths";
import { useRowHeights, useUpsertRowHeight } from "@/sheets/hooks/useRowHeights";
import { useCheckboxes } from "@/sheets/hooks/useCheckboxes";
import { ShapeRenderer } from "../ShapeRenderer";
import { ChartRenderer } from "../ChartRenderer";
import type { Chart } from "../ChartRenderer";
import type { StyleSectionKey } from "../ChartRenderer/ChartEditorSidebar";
import { PivotSource } from "../PivotRenderer";
import { computeHiddenRows } from "@/sheets/utils/computeHiddenRows";
import { freezeOverlayState } from "@/sheets/utils/freezeOverlay";
import type { PivotTable } from "@/sheets/types/PivotTable";
import { CellImageOverlay, type CellImage } from "../CellImageOverlay";
import { CheckboxOverlay } from "../CheckboxOverlay";
import { DataValidationOverlay } from "../DataValidationOverlay";
import type { CFOverlayMap } from "@/sheets/conditionalFormatting/types";
import { FunctionAutocomplete } from "./FunctionAutocomplete";
import { FormulaRangeHighlights } from "./FormulaRangeHighlights";
import { FunctionSignatureTooltip } from "./FunctionSignatureTooltip";
import { evaluateFormula } from "@/sheets/formula";
import type { CellValueGetter, FormulaValue } from "@/sheets/formula";

// 1000 × 52 = Excel-like usable workspace without needing virtualization yet.
// Real Excel has 1,048,576 × 16,384 — virtualization would be the upgrade.
const ROW_COUNT = 1000;
const COL_COUNT = 52;

/** Cell geometry the freeze-pin scroll listener needs to (re)evaluate an
 *  overlay's visibility without a stale render closure. Logical px. */
type OverlayGeom = {
  col: number;
  row: number;
  cellLeft: number;
  cellTop: number;
  cellWidth: number;
  cellHeight: number;
};

// ── Formula range-picker helpers ────────────────────────────────────────────
/** 1-indexed col → Excel column letters (1→A, 27→AA, 703→AAA). */
function colToLetters(col: number): string {
  let n = col;
  let s = "";
  while (n > 0) {
    n--;
    s = String.fromCharCode(65 + (n % 26)) + s;
    n = Math.floor(n / 26);
  }
  return s;
}
function toA1(row: number, col: number): string {
  return `${colToLetters(col)}${row}`;
}
/** Formula is "ready for a cell-ref" when it starts with `=` and ends (after
 *  trimming trailing whitespace) with `=`, `(`, `,`, `;`, or an arithmetic /
 *  comparison / range / sheet-bang operator — i.e. anywhere a fresh operand
 *  could go. Conservative on purpose: returns false if the formula ends in an
 *  identifier-like char (would corrupt `=SU` into `=SUA1`). */
function isReadyForRefInsert(value: string): boolean {
  if (!value.startsWith("=")) return false;
  const trimmed = value.replace(/\s+$/, "");
  const last = trimmed[trimmed.length - 1] ?? "";
  return "=(,;+-*/^&<>:!{".includes(last);
}
const DEFAULT_COL_WIDTH = 70;
const DEFAULT_ROW_HEIGHT = 20;
const ROW_HEADER_WIDTH = 40;
const COL_HEADER_HEIGHT = 17;

interface CellGridProps {
  cells: CellData[];
  selection: SelectionRange;
  isEditing: boolean;
  editValue: string;
  onCellClick: (ref: CellRef) => void;
  onCellDoubleClick: (ref: CellRef) => void;
  /** Extend selection to a new focus (used during drag-select). */
  onExtendSelection?: (ref: CellRef) => void;
  /** Fired when the pointer hovers a new (row, col) without any drag in
   *  progress — used by the comment layer to open a hover-preview tile when
   *  the hovered cell carries a comment. */
  onCellHover?: (ref: CellRef) => void;
  /** Called when user releases the fill handle — fills target range. */
  onFillRange?: (source: CellRef, target: CellRef) => void;
  /** Called when the user drags the selection border to move it. `source` is
   *  the dragged range; `destTopRow`/`destTopCol` are the new top-left. */
  onCellsMove?: (source: SelectionRange, destTopRow: number, destTopCol: number) => void;
  /** Right-click / two-finger click on a cell — opens mini toolbar. */
  onCellContextMenu?: (ref: CellRef, clientX: number, clientY: number) => void;
  /** True while the right-click MiniToolbar / CellContextMenu stack is open.
   *  When editing a cell, this suppresses the editor's blur-commit so the
   *  cursor stays alive while the menus are open (WPS parity). */
  contextMenuOpen?: boolean;
  /** Toggle a checkbox cell's value (1/0) through the undoable cell patch. */
  onToggleCheckbox?: (row: number, col: number, nextChecked: boolean) => void;
  /** Called once when a column resize completes — provides previous & new width
   *  so the parent can push an undo entry. */
  onColResizeCommit?: (colIndex: number, prevWidth: number, nextWidth: number) => void;
  /** Same as onColResizeCommit but for rows. */
  onRowResizeCommit?: (rowIndex: number, prevHeight: number, nextHeight: number) => void;
  onEditValueChange: (v: string) => void;
  onEditCommit: (reason: EditCommitReason) => void;
  /** Effective format for the active cell (includes pending empty-cell format)
   *  so the editor input renders typed text in the chosen size/font/etc. */
  editFormat?: CellFormat | null;
  /** Imperative handle to the active cell editor (rich-text apply + read-out). */
  editorRef?: React.Ref<CellEditorHandle>;
  /** Existing rich-text runs of the cell being edited (seeds the editor). */
  editorInitialRuns?: RichRun[] | null;
  isLoading?: boolean;
  sheetId?: number | null;
  /** Sheet-wide "Standard Column Width" (px) — the fallback width for any
   *  column without an explicit per-column override. Defaults to 70. */
  defaultColWidth?: number;
  /** Per-column "By Item" filter — allowed display values keyed by column index.
   *  Rows whose value falls outside the allowed set are collapsed (height 0). */
  columnFilters?: Map<number, string[]>;
  shapes?: Shape[];
  charts?: Chart[];
  /** Open the page-level Edit Chart sidebar for a chart (+ optional section). */
  onOpenChartSidebar?: (chartId: number, section?: StyleSectionKey) => void;
  /** Fires when the selected chart changes (null on focus loss). */
  onChartSelectionChange?: (chartId: number | null) => void;
  /** True while the Edit Chart sidebar is picking a range — suppresses chart
   *  deselect so grid clicks during picking don't grey the sidebar. */
  chartRangePicking?: boolean;
  pivots?: PivotTable[];
  /** Open the PivotTable Fields panel for a pivot (clicking its rendered table). */
  onPivotActivate?: (pivotId: number) => void;
  /** Number of frozen rows from top (0 = none). */
  frozenRows?: number;
  /** Number of frozen columns from left (0 = none). */
  frozenCols?: number;
  /** Number of leading columns clipped to zero width ("Freeze First Column"
   *  while scrolled — columns A..clippedCols render as nothing). 0 = none. */
  clippedCols?: number;
  /** Same as clippedCols but for rows ("Freeze Top Row" while scrolled — rows
   *  1..clippedRows render as zero height). 0 = none. */
  clippedRows?: number;
  /** Live preview of a pending freeze (hovering a Freeze Panes menu option) —
   *  tints the rows/cols that WOULD be frozen so the user can verify the area. */
  freezePreview?: { rows: number; cols: number } | null;
  /** User-inserted floating images. */
  images?: CellImage[];
  onImagePatch?: (id: string, patch: Partial<CellImage>) => void;
  onImageDelete?: (id: string) => void;
  /** Fired once when an image drag or resize gesture completes. */
  onImageCommit?: (id: string, before: CellImage, after: CellImage) => void;
  /** "Place the Picture in Cell" — snap one image to its anchor cell. */
  onImagePlaceInCell?: (id: string) => void;
  /** "Place All Pictures in Cells". */
  onImagePlaceAllInCells?: () => void;
  /** Conditional-formatting overlays keyed by `${row}:${col}`. */
  cfOverlays?: CFOverlayMap;
  /** Fired when the ··· kebab on a column header is clicked. Parent
   *  shows the HeaderActionMenu anchored at `rect`. */
  onOpenColumnMenu?: (colIndex: number, rect: DOMRect) => void;
  /** Same for row headers. */
  onOpenRowMenu?: (rowIndex: number, rect: DOMRect) => void;
  /** Drag-reorder a selected whole-column block to sit before `dest`. */
  onMoveColumns?: (srcStart: number, srcEnd: number, dest: number) => void;
  /** Drag-reorder a selected whole-row block to sit before `dest`. */
  onMoveRows?: (srcStart: number, srcEnd: number, dest: number) => void;
  /** When the edit was initiated from the formula bar, suppress
   *  CellEditor's autoFocus so the formula bar input keeps the cursor.
   *  Defaults to "cell". */
  editOrigin?: "cell" | "formula";
  /** When false, suppress the default per-cell gridlines on the canvas.
   *  Mirrors the WPS / Excel "View → Gridlines" checkbox. */
  showGridlines?: boolean;
  /** When false, hide the column letters (A, B, C…) row and the row numbers
   *  (1, 2, 3…) column. Cells reflow to fill the freed space. Mirrors the
   *  WPS / Excel "View → Headings" checkbox. */
  showHeadings?: boolean;
  /** When false, hide the ··· quick-action kebabs on row/column headers
   *  (WPS footer "Row & column quick actions" toggle). */
  showQuickActions?: boolean;
  /** Interlaced-row colour applied to every other row in the canvas paint.
   *  null = feature disabled. */
  interlacedColor?: string | null;
  /** Zoom percentage (10-400). Applied as CSS zoom on the grid content so the
   *  canvas, headers, overlays and scrollbars all scale together. */
  zoom?: number;
  /** WPS Eye Protection Mode — tints the cell-area background a soft green. */
  eyeProtect?: boolean;
  /** Highlight Row & Column — fills the active row + column with this color
   *  (skipping the active cell). null = disabled. */
  highlightColor?: string | null;
  /** Active row to highlight (1-based). Required only when highlightColor is set. */
  highlightRow?: number;
  /** Active column to highlight (1-based). Required only when highlightColor is set. */
  highlightCol?: number;
  /** Find/Replace matches to highlight on the sheet — keys "row:col" (1-based). */
  searchHighlights?: Set<string>;
  /** The current/active match key ("row:col", 1-based). */
  searchActiveKey?: string | null;
  /** Rows hidden by an applied AutoFilter (1-based). Collapsed to height 0. */
  hiddenRows?: Set<number>;
  /** AutoFilter header band — draws dropdown triangles on this row's cells. */
  filterHeader?: { row: number; startCol: number; endCol: number } | null;
  /** Columns that currently have an applied condition (triangle → funnel). */
  activeFilterCols?: Set<number>;
  /** Open the per-column filter popover from a header dropdown triangle. */
  onOpenColumnFilter?: (col: number, rect: DOMRect) => void;
  /** Copied/cut range to outline with marching ants. null = nothing on the
   *  clipboard. */
  copyRange?: CopyRange | null;
  /** Pivot source range to outline (green box) while the "Modify PivotTable"
   *  dialog is open — shows which data the pivot reads, like Excel/WPS. */
  pivotSourceHighlight?: CopyRange | null;
  /** When set, the source box is INTERACTIVE — drag to move, corner to resize —
   *  and reports the new range here (drives the dialog's range). */
  onPivotSourceRangeChange?: (range: CopyRange) => void;
  /** One-shot scroll target — when this changes to a non-null cell, the grid
   *  scrolls that cell into view (e.g. jump to a pivot after editing it). */
  scrollToCell?: { row: number; col: number } | null;
  /** Merged cell ranges — painted as single spanning cells. */
  merges?: MergedRange[];
  /** Data-validation "Color" rules ("row:col" → options + parallel colors). */
  dvColorChips?: Map<string, { options: string[]; colors: string[] }>;
}

/** Build a lookup map from cells array for O(1) access */
function buildCellMap(cells: CellData[]): Map<string, CellData> {
  const map = new Map<string, CellData>();
  for (const cell of cells) {
    map.set(`${cell.row}:${cell.col}`, cell);
  }
  return map;
}

export function CellGrid({
  cells,
  selection,
  isEditing,
  editValue,
  onCellClick,
  onCellDoubleClick,
  onExtendSelection,
  onCellHover,
  onFillRange,
  onCellsMove,
  onCellContextMenu,
  contextMenuOpen = false,
  onColResizeCommit,
  onRowResizeCommit,
  onEditValueChange,
  onEditCommit,
  onToggleCheckbox,
  editFormat,
  editorRef,
  editorInitialRuns,
  isLoading = false,
  sheetId,
  defaultColWidth = DEFAULT_COL_WIDTH,
  columnFilters,
  shapes = [],
  charts = [],
  onOpenChartSidebar,
  onChartSelectionChange,
  chartRangePicking,
  pivots = [],
  onPivotActivate,
  frozenRows = 0,
  frozenCols = 0,
  clippedCols = 0,
  clippedRows = 0,
  freezePreview = null,
  images = [],
  onImagePatch,
  onImageDelete,
  onImageCommit,
  onImagePlaceInCell,
  onImagePlaceAllInCells,
  cfOverlays,
  onOpenColumnMenu,
  onMoveColumns,
  onMoveRows,
  onOpenRowMenu,
  editOrigin = "cell",
  showGridlines = true,
  showHeadings = true,
  showQuickActions = true,
  interlacedColor = null,
  zoom = 100,
  eyeProtect = false,
  highlightColor = null,
  highlightRow,
  highlightCol,
  searchHighlights,
  searchActiveKey = null,
  hiddenRows,
  filterHeader = null,
  activeFilterCols,
  onOpenColumnFilter,
  copyRange = null,
  pivotSourceHighlight = null,
  onPivotSourceRangeChange,
  scrollToCell = null,
  merges = [],
  dvColorChips,
}: CellGridProps) {
  // Effective header dimensions — when "View → Headings" is off, the row/col
  // header strips disappear but a small gutter is kept so cells don't sit
  // flush against the chrome (formula bar / scroll edges). Matches WPS.
  const HEADINGS_OFF_GUTTER = 4;
  const rowHeaderWidth = showHeadings ? ROW_HEADER_WIDTH : HEADINGS_OFF_GUTTER;
  const colHeaderHeight = showHeadings ? COL_HEADER_HEIGHT : HEADINGS_OFF_GUTTER;
  const scrollerRef = useRef<HTMLDivElement>(null);
  // Ref to the vertical freeze-pane split line. We reposition it imperatively
  // on horizontal scroll so it stays glued to the boundary between frozen and
  // scrollable columns (rather than scrolling away with the cell content).
  const vertFreezeLineRef = useRef<HTMLDivElement>(null);
  // Live scroll offset (LOGICAL px) for pinning frozen-area DOM overlays — e.g.
  // the AutoFilter dropdown buttons — so they stay glued to their frozen
  // row/col while the body scrolls. Read in render (so re-renders stay
  // consistent) AND updated imperatively in a passive scroll listener (so it
  // never lags a frame behind fast scroll — the canvas/freeze-line trick).
  const freezePinRef = useRef<{ left: number; top: number }>({ left: 0, top: 0 });
  // Fill-handle geometry mirror — read by the freeze-pin scroll listener.
  const fillGeomRef = useRef<OverlayGeom>({
    col: 1, row: 1, cellLeft: 0, cellTop: 0, cellWidth: 0, cellHeight: 0,
  });
  // Frozen-band sizes (logical px) + clip counts — read by the listener so it
  // can evaluate overlays without a stale closure on colLeftOffsets.
  const freezeBandRef = useRef({
    colsWidth: 0, rowsHeight: 0, frozenCols: 0, frozenRows: 0, clippedCols: 0, clippedRows: 0,
  });
  const cellMap = useMemo(() => buildCellMap(cells), [cells]);

  // ── Client-side formula evaluation ──────────────────────────────────────────
  // The backend stores `formula` strings but doesn't compute them. Evaluate
  // here using the formula engine ported from rl_ms_excel — write results back
  // into a derived cellMap so CellCanvas's existing `computed_value ?? value`
  // read path picks them up with no further wiring. Row-major single pass: a
  // formula referencing an EARLIER cell sees the computed result; a formula
  // referencing a LATER cell (forward-ref) sees the raw value (will resolve
  // next render after that cell commits — Excel parity is close enough for v1
  // without a topological dep graph).
  const [evaluatedCells, evaluatedCellMap] = useMemo(() => {
    const resultByKey = new Map<string, FormulaValue>();
    const getCellValue: CellValueGetter = (row, col) => {
      const key = `${row + 1}:${col + 1}`;
      if (resultByKey.has(key)) return resultByKey.get(key) ?? null;
      const c = cellMap.get(key);
      return c?.value ?? null;
    };
    const out: CellData[] = [];
    for (const cell of cells) {
      if (!cell.formula) { out.push(cell); continue; }
      const r = evaluateFormula(cell.formula, getCellValue, {
        currentRow: cell.row - 1,
        currentCol: cell.col - 1,
      });
      // Reduce matrix / error results to a CellValue-compatible scalar.
      let scalar: string | number | boolean | null;
      if (typeof r === "object" && r !== null && "rows" in r) {
        const v = (r as { values: FormulaValue[][] }).values[0]?.[0] ?? null;
        scalar = typeof v === "object" && v !== null ? null : (v as string | number | boolean | null);
      } else if (typeof r === "object" && r !== null && "type" in r) {
        scalar = (r as { type: string }).type; // "#DIV/0!" etc.
      } else {
        scalar = r as string | number | boolean | null;
      }
      resultByKey.set(`${cell.row}:${cell.col}`, scalar);
      out.push({ ...cell, computed_value: scalar });
    }
    const m = new Map<string, CellData>();
    for (const c of out) m.set(`${c.row}:${c.col}`, c);
    return [out, m];
  }, [cells, cellMap]);

  const { columnWidths } = useColumnWidths(sheetId ?? null);
  const { rowHeights } = useRowHeights(sheetId ?? null);
  const { trigger: upsertColWidth } = useUpsertColumnWidth(sheetId ?? null);
  const { trigger: upsertRowHeight } = useUpsertRowHeight(sheetId ?? null);

  // Checkbox cells: the entity marks WHICH cells are checkboxes; the checked
  // state is the cell's own value (1/0). One fetch feeds both the canvas
  // (suppress 0/1 text) and the overlay (render the box).
  const { checkboxes } = useCheckboxes(sheetId ?? null);
  const checkboxCellSet = useMemo(
    () => new Set(checkboxes.map((cb) => `${cb.row}:${cb.col}`)),
    [checkboxes],
  );

  // Build O(1) lookup maps: col_index -> width_px, row_index -> height_px
  const colWidthMap = useMemo(() => {
    const map = new Map<number, number>();
    for (const cw of columnWidths) {
      map.set(cw.col_index, cw.width_px);
    }
    return map;
  }, [columnWidths]);

  const rowHeightMap = useMemo(() => {
    const map = new Map<number, number>();
    for (const rh of rowHeights) {
      map.set(rh.row_index, rh.height_px);
    }
    return map;
  }, [rowHeights]);

  // Auto-fit height per row from the tallest cell font in that row. Lets a row
  // grow when a larger font is applied (typed, Format-Painter pasted, or a
  // direct size change) — matching Excel/WPS, which auto-grow rows that the
  // user hasn't manually resized. Explicit row heights (below) still win.
  const autoRowHeightMap = useMemo(() => {
    const map = new Map<number, number>();
    for (const c of cells) {
      const fs = c.format?.font_size;
      if (!fs || fs <= 11) continue;
      const fit = Math.ceil(fs * 1.4) + 3;
      if (fit > (map.get(c.row) ?? DEFAULT_ROW_HEIGHT)) map.set(c.row, fit);
    }
    return map;
  }, [cells]);

  // Live preview overrides during a resize drag (cleared on mouseup).
  const [previewCol, setPreviewCol] = useState<{ idx: number; w: number } | null>(null);
  const [previewRow, setPreviewRow] = useState<{ idx: number; h: number } | null>(null);

  const handleColPreview = useCallback((colIndex: number, newWidth: number | null) => {
    setPreviewCol(newWidth == null ? null : { idx: colIndex, w: newWidth });
  }, []);

  const handleRowPreview = useCallback((rowIndex: number, newHeight: number | null) => {
    setPreviewRow(newHeight == null ? null : { idx: rowIndex, h: newHeight });
  }, []);

  const getColWidth = useCallback(
    (col: number) => {
      // "Freeze First Column" clips the columns scrolled off to the left: they
      // render at zero width so the leftmost visible column becomes the lone
      // frozen column (A–E collapse to nothing). Driven by a single number so
      // all geometry (offsets, frozen-pane width, hit-testing, scroll range)
      // stays consistent.
      if (col <= clippedCols) return 0;
      if (previewCol && previewCol.idx === col) return previewCol.w;
      return colWidthMap.get(col) ?? defaultColWidth;
    },
    [colWidthMap, previewCol, clippedCols, defaultColWidth],
  );

  // Rows hidden by an active "By Item" column filter — collapsed to height 0
  // so the canvas paint loop, hit-testing, headers, and selection all skip
  // them in one place (their cumulative offsets simply don't advance).
  //
  // The set is sourced two ways: (1) the `hiddenRows` prop — parent passes its
  // own pre-computed set (e.g. when filter state lives upstream). (2) When no
  // prop is provided, we derive locally from cells + columnFilters as a
  // fallback so the component is still correct standalone.
  const computedHiddenRows = useMemo(
    () => computeHiddenRows(cells, columnFilters ?? new Map()),
    [cells, columnFilters],
  );
  const effectiveHiddenRows = hiddenRows ?? computedHiddenRows;

  const getRowHeight = useCallback(
    (row: number) => {
      // AutoFilter-hidden rows collapse to 0 — every downstream layout
      // (canvas, offsets, selection, fill) derives from this one function.
      if (effectiveHiddenRows.has(row)) return 0;
      // "Freeze Top Row" clips rows scrolled off the top: zero height so the
      // topmost visible row becomes the lone frozen row (mirrors clippedCols).
      if (row <= clippedRows) return 0;
      if (previewRow && previewRow.idx === row) return previewRow.h;
      // Explicit (user-set) height wins; otherwise auto-fit to the tallest font.
      const explicit = rowHeightMap.get(row);
      if (explicit != null) return explicit;
      return autoRowHeightMap.get(row) ?? DEFAULT_ROW_HEIGHT;
    },
    [rowHeightMap, autoRowHeightMap, previewRow, effectiveHiddenRows, clippedRows],
  );

  const handleResizeCol = useCallback(
    (colIndex: number, newWidth: number) => {
      const next = Math.max(20, newWidth);
      const prev = colWidthMap.get(colIndex) ?? defaultColWidth;
      // Guard: useUpsertColumnWidth(null) returns a hook with a null URL key.
      // Calling .trigger() on that throws "missing key". Silently no-op until
      // a sheet is loaded.
      if (sheetId == null) return;
      void upsertColWidth({ col_index: colIndex, width_px: next, hidden: false });
      if (prev !== next) onColResizeCommit?.(colIndex, prev, next);
    },
    [sheetId, upsertColWidth, colWidthMap, onColResizeCommit, defaultColWidth],
  );

  const handleResizeRow = useCallback(
    (rowIndex: number, newHeight: number) => {
      const next = Math.max(12, newHeight);
      const prev = rowHeightMap.get(rowIndex) ?? DEFAULT_ROW_HEIGHT;
      if (sheetId == null) return;
      void upsertRowHeight({ row_index: rowIndex, height_px: next, hidden: false });
      if (prev !== next) onRowResizeCommit?.(rowIndex, prev, next);
    },
    [sheetId, upsertRowHeight, rowHeightMap, onRowResizeCommit],
  );

  const handleCellDblClick = useCallback(
    (row: number, col: number) => {
      onCellDoubleClick({ row, col });
    },
    [onCellDoubleClick],
  );

  // ── Drag state ───────────────────────────────────────────────────────────
  // `select` = drag-select rectangle, `fill` = fill-handle drag, `picker` =
  // formula range-picker (clicking cells while editing a formula inserts their
  // A1 refs into the formula instead of moving selection — Excel parity).
  const dragModeRef = useRef<"select" | "fill" | "picker" | "move" | null>(null);
  const fillSourceRef = useRef<CellRef | null>(null);
  const [fillTarget, setFillTarget] = useState<CellRef | null>(null);

  // ── Move drag (drag the selection border to relocate the range) ──────────
  // `moveSourceRef` is the range captured at drag start; `moveGrabRef` is the
  // cell under the cursor when the grab began (so the block tracks the cursor
  // with the original grab offset). `moveTarget` is the live destination rect.
  const moveSourceRef = useRef<{ r1: number; r2: number; c1: number; c2: number } | null>(null);
  const moveGrabRef = useRef<CellRef | null>(null);
  const moveTargetRef = useRef<{ r1: number; r2: number; c1: number; c2: number } | null>(null);
  const [moveTarget, setMoveTarget] = useState<{ r1: number; r2: number; c1: number; c2: number } | null>(null);
  const setMoveTargetBoth = useCallback(
    (t: { r1: number; r2: number; c1: number; c2: number } | null) => {
      moveTargetRef.current = t;
      setMoveTarget(t);
    },
    [],
  );

  // Picker state tracks where we last inserted a ref into editValue so the
  // NEXT click can replace it (matching Excel: `=SUM(` → click A1 → `=SUM(A1`
  // → click B2 → `=SUM(B2`, not `=SUM(A1B2`). `expectedValue` lets us detect
  // user keystrokes (any onEditValueChange that doesn't match this terminates
  // the picker, so a subsequent click starts a fresh insertion).
  const pickerRef = useRef<{ insertStart: number; anchor: CellRef; expectedValue: string } | null>(null);

  const handleCellMouseDown = useCallback(
    (row: number, col: number, e: React.MouseEvent) => {
      if (e.button !== 0) return;
      // ── Formula range-picker mode ───────────────────────────────────────
      // When editing AND the formula is in a state expecting a cell ref
      // (after `=`, `(`, `,`, `+`, `-`, `*`, `/`, `^`, `&`, `<`, `>`, `:`),
      // route the click to insert the ref instead of moving selection.
      if (isEditing && editValue.startsWith("=")) {
        const stillSelfPicker =
          pickerRef.current && editValue === pickerRef.current.expectedValue;
        const insertStart = stillSelfPicker
          ? pickerRef.current!.insertStart
          : isReadyForRefInsert(editValue)
            ? editValue.length
            : -1;
        if (insertStart >= 0) {
          // preventDefault keeps the editor input focused (otherwise the
          // mousedown would steal focus → input blurs → premature commit).
          e.preventDefault();
          const ref = toA1(row, col);
          const newValue = editValue.slice(0, insertStart) + ref;
          pickerRef.current = {
            insertStart,
            anchor: { row, col },
            expectedValue: newValue,
          };
          dragModeRef.current = "picker";
          onEditValueChange(newValue);
          return;
        }
        // Not in a state where a ref can be inserted (e.g. `=SU` with cursor
        // mid-name). Fall through to normal click behavior.
      }
      pickerRef.current = null;
      dragModeRef.current = "select";
      // Shift+click extends the selection from the existing anchor to the
      // clicked cell, matching Excel/Sheets. Plain click collapses.
      if (e.shiftKey && onExtendSelection) {
        onExtendSelection({ row, col });
      } else {
        onCellClick({ row, col });
      }
    },
    [onCellClick, onExtendSelection, isEditing, editValue, onEditValueChange],
  );

  const handleCellContextMenu = useCallback(
    (row: number, col: number, e: React.MouseEvent) => {
      e.preventDefault();
      // If a cell is mid-edit, commit the typed value first (WPS parity): the
      // value persists, the cell stays selected, and the menu's format actions
      // apply to a real (non-empty) cell instead of being orphaned.
      //
      // EXCEPT during formula entry — committing on right-click would persist a
      // half-typed expression. Mirror the editor's own `suppressBlurCommit` guard
      // (it gates blur the same way) and just open the menu without committing.
      if (isEditing && !editValue.startsWith("=")) onEditCommit("blur");
      // Excel/WPS parity: right-clicking INSIDE the current selection keeps it
      // (so the menu can act on the whole range); right-clicking outside moves
      // the selection to the clicked cell first.
      const r1 = Math.min(selection.anchor.row, selection.focus.row);
      const r2 = Math.max(selection.anchor.row, selection.focus.row);
      const c1 = Math.min(selection.anchor.col, selection.focus.col);
      const c2 = Math.max(selection.anchor.col, selection.focus.col);
      const inside = row >= r1 && row <= r2 && col >= c1 && col <= c2;
      if (!inside) onCellClick({ row, col });
      onCellContextMenu?.({ row, col }, e.clientX, e.clientY);
    },
    [onCellClick, onCellContextMenu, selection, isEditing, editValue, onEditCommit],
  );

  const handleCellMouseEnter = useCallback(
    (row: number, col: number) => {
      // Cell-wide hover (no drag in progress) — comment layer uses this to
      // preview the thread tile when the hovered cell carries a comment.
      if (dragModeRef.current == null) {
        onCellHover?.({ row, col });
      }
      if (dragModeRef.current === "select") {
        onExtendSelection?.({ row, col });
      } else if (dragModeRef.current === "fill") {
        // Lock the fill to a single axis — horizontal OR vertical, whichever
        // the pointer has moved farther along (matches Excel/WPS).
        const src = fillSourceRef.current;
        if (src) {
          const dRow = Math.abs(row - src.row);
          const dCol = Math.abs(col - src.col);
          setFillTarget(
            dRow >= dCol ? { row, col: src.col } : { row: src.row, col },
          );
        } else {
          setFillTarget({ row, col });
        }
      } else if (dragModeRef.current === "move" && moveSourceRef.current && moveGrabRef.current) {
        // Track the destination as the cursor moves, preserving the grab offset.
        // Whole-column / whole-row selections lock the opposite axis so the
        // block slides only along one axis (WPS "Replace I:I" parity).
        const src = moveSourceRef.current;
        const grab = moveGrabRef.current;
        const h = src.r2 - src.r1;
        const w = src.c2 - src.c1;
        const dRow = src.r1 === 1 && src.r2 === ROW_COUNT ? 0 : row - grab.row;
        const dCol = src.c1 === 1 && src.c2 === COL_COUNT ? 0 : col - grab.col;
        const r1 = Math.max(1, Math.min(src.r1 + dRow, ROW_COUNT - h));
        const c1 = Math.max(1, Math.min(src.c1 + dCol, COL_COUNT - w));
        setMoveTargetBoth({ r1, r2: r1 + h, c1, c2: c1 + w });
      } else if (dragModeRef.current === "picker" && pickerRef.current) {
        // Expand the picker insertion into a range as the user drags.
        const { anchor, insertStart } = pickerRef.current;
        const isSelf = anchor.row === row && anchor.col === col;
        const refText = isSelf
          ? toA1(row, col)
          : `${toA1(Math.min(anchor.row, row), Math.min(anchor.col, col))}:${toA1(Math.max(anchor.row, row), Math.max(anchor.col, col))}`;
        const newValue = editValue.slice(0, insertStart) + refText;
        if (newValue !== editValue) {
          pickerRef.current.expectedValue = newValue;
          onEditValueChange(newValue);
        }
      }
    },
    [onExtendSelection, onCellHover, editValue, onEditValueChange, setMoveTargetBoth],
  );

  // Wrap onEditValueChange so any value change that DIDN'T originate from the
  // picker (i.e. a real keystroke) tears down picker state — the next click
  // then starts a fresh insertion rather than replacing the previous ref.
  const handleEditValueChange = useCallback(
    (v: string) => {
      if (pickerRef.current && v !== pickerRef.current.expectedValue) {
        pickerRef.current = null;
      }
      onEditValueChange(v);
    },
    [onEditValueChange],
  );

  const startFillDrag = useCallback(() => {
    dragModeRef.current = "fill";
    fillSourceRef.current = { row: selection.anchor.row, col: selection.anchor.col };
    setFillTarget(fillSourceRef.current);
  }, [selection.anchor.row, selection.anchor.col]);

  useEffect(() => {
    const stop = () => {
      if (dragModeRef.current === "fill" && fillSourceRef.current && fillTarget) {
        onFillRange?.(fillSourceRef.current, fillTarget);
      } else if (dragModeRef.current === "move") {
        const src = moveSourceRef.current;
        const dest = moveTargetRef.current;
        // Commit only when the block actually moved.
        if (src && dest && onCellsMove && (dest.r1 !== src.r1 || dest.c1 !== src.c1)) {
          onCellsMove(
            { anchor: { row: src.r1, col: src.c1 }, focus: { row: src.r2, col: src.c2 } },
            dest.r1,
            dest.c1,
          );
        }
      }
      dragModeRef.current = null;
      fillSourceRef.current = null;
      moveSourceRef.current = null;
      moveGrabRef.current = null;
      setFillTarget(null);
      setMoveTargetBoth(null);
    };
    window.addEventListener("mouseup", stop);
    return () => window.removeEventListener("mouseup", stop);
  }, [fillTarget, onFillRange, onCellsMove, setMoveTargetBoth]);

  // Total grid dimensions derived from per-col/per-row sizes
  const totalWidth = useMemo(() => {
    let w = rowHeaderWidth;
    for (let c = 1; c <= COL_COUNT; c++) w += getColWidth(c);
    return w;
  }, [getColWidth, rowHeaderWidth]);

  const totalHeight = useMemo(() => {
    let h = 0;
    for (let r = 1; r <= ROW_COUNT; r++) h += getRowHeight(r);
    return h;
  }, [getRowHeight]);

  // Compute per-column widths array once for rendering
  const colWidths = useMemo(
    () => Array.from({ length: COL_COUNT }, (_, i) => getColWidth(i + 1)),
    [getColWidth],
  );

  // Compute per-row heights array once for rendering
  const rowHeightArr = useMemo(
    () => Array.from({ length: ROW_COUNT }, (_, i) => getRowHeight(i + 1)),
    [getRowHeight],
  );

  // Compute left offsets per column for selection overlay
  const colLeftOffsets = useMemo(() => {
    const offsets: number[] = [];
    let x = 0;
    for (let c = 0; c < COL_COUNT; c++) {
      offsets.push(x);
      x += colWidths[c];
    }
    return offsets;
  }, [colWidths]);

  // Compute top offsets per row for selection overlay
  const rowTopOffsets = useMemo(() => {
    const offsets: number[] = [];
    let y = 0;
    for (let r = 0; r < ROW_COUNT; r++) {
      offsets.push(y);
      y += rowHeightArr[r];
    }
    return offsets;
  }, [rowHeightArr]);

  const selectedRow = selection.anchor.row;
  const selectedCol = selection.anchor.col;
  const isMultiSelection =
    selection.anchor.row !== selection.focus.row ||
    selection.anchor.col !== selection.focus.col;
  // WPS parity: a full-row selection must NOT also accent a single column
  // header (and vice versa) — only one axis is ever highlighted at a time.
  // When the selection spans every column it's a whole-row selection, so the
  // column-header strip shows no active column; same for whole-column.
  const spansAllCols =
    Math.min(selection.anchor.col, selection.focus.col) === 1 &&
    Math.max(selection.anchor.col, selection.focus.col) === COL_COUNT;
  const spansAllRows =
    Math.min(selection.anchor.row, selection.focus.row) === 1 &&
    Math.max(selection.anchor.row, selection.focus.row) === ROW_COUNT;
  const headerSelectedCol = spansAllCols ? undefined : selectedCol;
  const headerSelectedRow = spansAllRows ? undefined : selectedRow;
  // Drag-reorder is armed only on a WHOLE-line selection: whole columns (the
  // selection covers every row) can be column-moved; whole rows (covers every
  // column) can be row-moved.
  const selectedColRange = spansAllRows
    ? {
        start: Math.min(selection.anchor.col, selection.focus.col),
        end: Math.max(selection.anchor.col, selection.focus.col),
      }
    : null;
  const selectedRowRange = spansAllCols
    ? {
        start: Math.min(selection.anchor.row, selection.focus.row),
        end: Math.max(selection.anchor.row, selection.focus.row),
      }
    : null;
  // Fill handle sits at the bottom-right of the entire selection range,
  // not at the anchor cell (matches Excel/WPS behaviour).
  const fillRow = Math.max(selection.anchor.row, selection.focus.row);
  const fillCol = Math.max(selection.anchor.col, selection.focus.col);

  // Does the live move destination overlap any populated cell OUTSIDE the
  // source? Drives the "Replace …" vs "Move to …" drag tooltip.
  const moveTargetHasData = useMemo(() => {
    const dest = moveTarget;
    const src = moveSourceRef.current;
    if (!dest) return false;
    for (let r = dest.r1; r <= dest.r2; r++) {
      for (let c = dest.c1; c <= dest.c2; c++) {
        if (src && r >= src.r1 && r <= src.r2 && c >= src.c1 && c <= src.c2) continue;
        const cell = cellMap.get(`${r}:${c}`);
        if (cell && ((cell.value != null && String(cell.value) !== "") || cell.formula)) {
          return true;
        }
      }
    }
    return false;
  }, [moveTarget, cellMap]);

  // Selected cell dimensions (used by SelectionOverlay legacy props).
  const selectedCellWidth = getColWidth(selectedCol);
  const selectedCellHeight = getRowHeight(selectedRow);

  // Fill-handle position (bottom-right corner of selection rectangle).
  const fillCellWidth = getColWidth(fillCol);
  const fillCellHeight = getRowHeight(fillRow);
  const fillCellLeft = colLeftOffsets[fillCol - 1] ?? 0;
  const fillCellTop = rowTopOffsets[fillRow - 1] ?? 0;
  // Frozen-band sizes (logical px) — the x/y where the scrollable area begins.
  const frozenColsWidth = colLeftOffsets[frozenCols] ?? 0;
  const frozenRowsHeight = rowTopOffsets[frozenRows] ?? 0;
  // Mirror geometry into refs so the freeze-pin scroll listener can re-evaluate
  // overlays without a stale closure. (Assigning a ref in render is safe.)
  fillGeomRef.current = {
    col: fillCol,
    row: fillRow,
    cellLeft: fillCellLeft,
    cellTop: fillCellTop,
    cellWidth: fillCellWidth,
    cellHeight: fillCellHeight,
  };
  freezeBandRef.current = {
    colsWidth: frozenColsWidth,
    rowsHeight: frozenRowsHeight,
    frozenCols,
    frozenRows,
    clippedCols,
    clippedRows,
  };
  const fillHandleFreeze = freezeOverlayState({
    ...fillGeomRef.current,
    frozenCols,
    frozenRows,
    clippedCols,
    clippedRows,
    frozenColsWidth,
    frozenRowsHeight,
    scrollLeft: freezePinRef.current.left,
    scrollTop: freezePinRef.current.top,
  });

  // Zoom factor — declared BEFORE the early-return below so the hook order
  // stays stable across the loading and loaded renders. The vertical freeze
  // split-line is pinned to the viewport by the unified freeze-pin listener
  // below (via `translateX`), so it no longer needs its own scroll effect.
  const zoomFactor = zoom / 100;

  // Lightweight client-coords → cell hit-test (1-indexed). Ignores frozen panes
  // — used only to capture the grab cell at move start; the live hover during a
  // move drag uses the canvas-precise handleCellMouseEnter.
  const clientToCell = useCallback(
    (clientX: number, clientY: number): CellRef | null => {
      const sc = scrollerRef.current;
      if (!sc) return null;
      const rect = sc.getBoundingClientRect();
      const zf = zoomFactor || 1;
      const localX = (clientX - rect.left + sc.scrollLeft) / zf - rowHeaderWidth;
      const localY = (clientY - rect.top + sc.scrollTop) / zf - colHeaderHeight;
      if (localX < 0 || localY < 0) return null;
      return {
        row: findIndexAtPos(rowTopOffsets, localY) + 1,
        col: findIndexAtPos(colLeftOffsets, localX) + 1,
      };
    },
    [zoomFactor, rowHeaderWidth, colHeaderHeight, colLeftOffsets, rowTopOffsets],
  );

  // Start dragging the selection border to move the range.
  const startMoveDrag = useCallback(
    (e: React.MouseEvent) => {
      if (e.button !== 0 || isEditing || !onCellsMove) return;
      e.preventDefault();
      e.stopPropagation();
      const r1 = Math.min(selection.anchor.row, selection.focus.row);
      const r2 = Math.max(selection.anchor.row, selection.focus.row);
      const c1 = Math.min(selection.anchor.col, selection.focus.col);
      const c2 = Math.max(selection.anchor.col, selection.focus.col);
      const src = { r1, r2, c1, c2 };
      moveSourceRef.current = src;
      moveGrabRef.current = clientToCell(e.clientX, e.clientY) ?? { row: r1, col: c1 };
      dragModeRef.current = "move";
      setMoveTargetBoth(src);
    },
    [selection, isEditing, onCellsMove, clientToCell, setMoveTargetBoth],
  );

  // Pin/hide frozen-area DOM overlays to the viewport. A node tagged
  // `data-freeze-overlay` carries its cell geometry in data-* attrs; the
  // listener evaluates freezeOverlayState so it (a) rides the scroll when its
  // cell is frozen, or (b) hides when a SCROLLABLE cell scrolls under a frozen
  // band (otherwise it bleeds over the frozen pane). Imperative → zero lag.
  // It also pins the vertical freeze-pane split-line on horizontal scroll.
  useEffect(() => {
    const scroller = scrollerRef.current;
    if (!scroller || (frozenCols === 0 && frozenRows === 0)) return;
    const applyTo = (n: HTMLElement, geom: OverlayGeom, sl: number, st: number) => {
      const b = freezeBandRef.current;
      const s = freezeOverlayState({
        ...geom,
        frozenCols: b.frozenCols,
        frozenRows: b.frozenRows,
        clippedCols: b.clippedCols,
        clippedRows: b.clippedRows,
        frozenColsWidth: b.colsWidth,
        frozenRowsHeight: b.rowsHeight,
        scrollLeft: sl,
        scrollTop: st,
      });
      n.style.display = s.hidden ? "none" : "";
      n.style.transform = s.transform;
    };
    const apply = () => {
      const sl = scroller.scrollLeft / zoomFactor;
      const st = scroller.scrollTop / zoomFactor;
      freezePinRef.current = { left: sl, top: st };
      scroller.querySelectorAll<HTMLElement>("[data-freeze-overlay]").forEach((n) => {
        applyTo(n, {
          col: Number(n.dataset.foCol),
          row: Number(n.dataset.foRow),
          cellLeft: Number(n.dataset.foLeft),
          cellTop: Number(n.dataset.foTop),
          cellWidth: Number(n.dataset.foWidth),
          cellHeight: Number(n.dataset.foHeight),
        }, sl, st);
      });
      const handle = scroller.querySelector<HTMLElement>("[data-fill-handle]");
      if (handle) applyTo(handle, fillGeomRef.current, sl, st);
      // Vertical freeze split-line: pin to the frozen-cols boundary on hscroll.
      if (vertFreezeLineRef.current) {
        vertFreezeLineRef.current.style.transform = sl ? `translateX(${sl}px)` : "";
      }
    };
    apply();
    scroller.addEventListener("scroll", apply, { passive: true });
    return () => scroller.removeEventListener("scroll", apply);
  }, [frozenCols, frozenRows, clippedCols, clippedRows, zoomFactor, filterHeader, activeFilterCols]);

  // One-shot scroll-to-cell: jump the viewport so the target cell is visible
  // (e.g. land on a pivot's anchor after editing its data source). Fires only
  // when the target identity changes; reads current offsets at fire time.
  useEffect(() => {
    if (!scrollToCell) return;
    const sc = scrollerRef.current;
    if (!sc) return;
    const x = colLeftOffsets[scrollToCell.col - 1] ?? 0;
    const y = rowTopOffsets[scrollToCell.row - 1] ?? 0;
    sc.scrollTo({
      left: Math.max(0, x * zoomFactor - 40),
      top: Math.max(0, y * zoomFactor - 40),
      behavior: "smooth",
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [scrollToCell]);

  if (isLoading) {
    // Clean centered spinner (WPS shows a loader, not a half-painted grid).
    return (
      <div className="flex flex-1 items-center justify-center bg-white">
        <div className="flex flex-col items-center gap-3">
          <div
            className="h-9 w-9 animate-spin rounded-full border-[3px] border-gray-200 border-t-[#107c41]"
            role="status"
            aria-label="Loading"
          />
          <span className="text-[13px] text-wps-text-secondary">Loading…</span>
        </div>
      </div>
    );
  }

  // CSS zoom on the inner wrapper scales the canvas, headers, overlays AND
  // updates scrollWidth/Height so the parent scroller behaves correctly at
  // any zoom level. Click events stay accurate because getBoundingClientRect
  // already reflects the zoomed dimensions. (zoomFactor declared above the
  // early-return so its derived state is stable across render branches.)
  const surfaceBg = eyeProtect ? "#c7edcc" : "#ffffff";

  return (
    <div
      ref={scrollerRef}
      data-cellgrid-scroller
      className="flex-1 overflow-auto relative"
      style={{ backgroundColor: surfaceBg }}
    >
      <div
        className="relative"
        // CommentLayer portals comment-corner markers INTO this div so they
        // ride the same scroll + CSS zoom transforms as the canvas natively
        // (no JS-driven viewport math, no lag).
        data-cellgrid-content
        style={{
          width: totalWidth,
          minWidth: totalWidth,
          zoom: zoomFactor,
        }}
      >
        {/* Column headers — when "View → Headings" is off we render a thin
            white gutter instead of nothing so cells don't sit flush against
            the formula bar above. */}
        {showHeadings ? (
          <ColumnHeader
            colCount={COL_COUNT}
            colWidths={colWidths}
            rowHeaderWidth={rowHeaderWidth}
            colHeaderHeight={colHeaderHeight}
            selectedCol={headerSelectedCol}
            frozenCols={frozenCols}
            showQuickActions={showQuickActions}
            clippedCols={clippedCols}
            onResizeCol={handleResizeCol}
            onResizePreview={handleColPreview}
            onSelectColumn={(col) => {
              // Set anchor to row 1 of that column, then extend the focus to
              // the last row — same shape as a drag-select that spans the
              // whole column.
              onCellClick({ row: 1, col });
              onExtendSelection?.({ row: ROW_COUNT, col });
            }}
            onExtendColumn={(col) => {
              // Shift-click / drag onto a column header → extend the selection
              // to span columns from the current anchor through this one.
              onExtendSelection?.({ row: ROW_COUNT, col });
            }}
            onSelectAll={() => {
              onCellClick({ row: 1, col: 1 });
              onExtendSelection?.({ row: ROW_COUNT, col: COL_COUNT });
            }}
            onOpenColumnMenu={onOpenColumnMenu}
            selectedColRange={selectedColRange}
            onMoveColumns={onMoveColumns}
          />
        ) : (
          <div
            style={{ height: colHeaderHeight, width: totalWidth }}
            className=""
          />
        )}

        {/* Grid body: row headers + cells */}
        <div className="flex" style={{ minHeight: totalHeight }}>
          {/* Row headers — same gutter trick on the left edge. */}
          {showHeadings ? (
            <RowHeader
              rowCount={ROW_COUNT}
              rowHeights={rowHeightArr}
              rowHeaderWidth={rowHeaderWidth}
              selectedRow={headerSelectedRow}
              frozenRows={frozenRows}
              showQuickActions={showQuickActions}
              clippedRows={clippedRows}
              colHeaderHeight={colHeaderHeight}
              onResizeRow={handleResizeRow}
              onResizePreview={handleRowPreview}
              onSelectRow={(row) => {
                onCellClick({ row, col: 1 });
                onExtendSelection?.({ row, col: COL_COUNT });
              }}
              onExtendRow={(row) => {
                // Shift-click / drag onto a row header → extend the selection
                // to span rows from the current anchor through this one.
                onExtendSelection?.({ row, col: COL_COUNT });
              }}
              onOpenRowMenu={onOpenRowMenu}
              selectedRowRange={selectedRowRange}
              onMoveRows={onMoveRows}
            />
          ) : (
            <div
              style={{ width: rowHeaderWidth, flexShrink: 0 }}
              className=""
            />
          )}

          {/* Cells — single canvas paint instead of 52k DOM nodes.
              `zIndex: 0` makes this its own stacking context so floating
              overlays inside it (charts, images, selection) keep their
              relative order but the whole layer scrolls UNDER the frozen
              row/column headers (which sit at z-10) — matching Excel/WPS. */}
          <div
            className="relative flex flex-col flex-1"
            style={{ width: totalWidth - rowHeaderWidth, height: totalHeight, zIndex: 0 }}
          >
            <CellCanvas
              scrollerRef={scrollerRef}
              rowCount={ROW_COUNT}
              colCount={COL_COUNT}
              colWidths={colWidths}
              rowHeights={rowHeightArr}
              colLeftOffsets={colLeftOffsets}
              rowTopOffsets={rowTopOffsets}
              cellMap={evaluatedCellMap}
              totalWidth={totalWidth - rowHeaderWidth}
              totalHeight={totalHeight}
              selectedRow={selectedRow}
              selectedCol={selectedCol}
              isMultiSelection={isMultiSelection}
              isEditing={isEditing}
              frozenRows={frozenRows}
              frozenCols={frozenCols}
              cfOverlays={cfOverlays}
              showGridlines={showGridlines}
              interlacedColor={interlacedColor}
              zoom={zoom}
              eyeProtect={eyeProtect}
              highlightColor={highlightColor}
              highlightRow={highlightRow}
              highlightCol={highlightCol}
              searchHighlights={searchHighlights}
              searchActiveKey={searchActiveKey}
              onCellDoubleClick={handleCellDblClick}
              onCellMouseDown={handleCellMouseDown}
              onCellMouseEnter={(row, col) => handleCellMouseEnter(row, col)}
              onCellContextMenu={handleCellContextMenu}
              filterHeader={filterHeader}
              checkboxCells={checkboxCellSet}
              merges={merges}
              dvColorChips={dvColorChips}
            />

            {/* Freeze-Panes hover preview — tints the rows (top band) and/or
                columns (left band) that would be frozen by the hovered option. */}
            {freezePreview &&
              (freezePreview.rows > 0 || freezePreview.cols > 0) && (
                <>
                  {freezePreview.rows > 0 && (
                    <div
                      className="pointer-events-none absolute left-0 top-0 z-[4]"
                      style={{
                        width: totalWidth - rowHeaderWidth,
                        height: rowTopOffsets[freezePreview.rows] ?? 0,
                        background: "rgba(60,114,224,0.14)",
                      }}
                    />
                  )}
                  {freezePreview.cols > 0 && (
                    <div
                      className="pointer-events-none absolute left-0 top-0 z-[4]"
                      style={{
                        width: colLeftOffsets[freezePreview.cols] ?? 0,
                        height: totalHeight,
                        background: "rgba(60,114,224,0.14)",
                      }}
                    />
                  )}
                </>
              )}

            {/* Active-cell editor input — single DOM overlay (only when editing). */}
            {isEditing && (() => {
              // If the active cell sits inside a merged range, the editor must
              // span the WHOLE merge — not just the top-left cell — so the
              // input box visually matches the selected (merged) area instead
              // of revealing a single sub-cell inside the merge.
              const activeMerge = merges.find(
                (m) =>
                  selectedRow >= m.top_row &&
                  selectedRow <= m.bottom_row &&
                  selectedCol >= m.left_col &&
                  selectedCol <= m.right_col,
              );
              const eRow = activeMerge ? activeMerge.top_row : selectedRow;
              const eCol = activeMerge ? activeMerge.left_col : selectedCol;
              const eRowEnd = activeMerge ? activeMerge.bottom_row : selectedRow;
              const eColEnd = activeMerge ? activeMerge.right_col : selectedCol;
              const editorLeft = colLeftOffsets[eCol - 1] ?? 0;
              const editorTop = rowTopOffsets[eRow - 1] ?? 0;
              let editorWidth = 0;
              for (let c = eCol; c <= eColEnd; c++) editorWidth += colWidths[c - 1] ?? 0;
              let editorHeight = 0;
              for (let r = eRow; r <= eRowEnd; r++) editorHeight += rowHeightArr[r - 1] ?? 0;
              const activeFormat = cellMap.get(`${eRow}:${eCol}`)?.format ?? null;
              return (
                <>
                  <FormulaRangeHighlights
                    value={editValue}
                    colLeftOffsets={colLeftOffsets}
                    rowTopOffsets={rowTopOffsets}
                    colWidths={colWidths}
                    rowHeights={rowHeightArr}
                    rowCount={ROW_COUNT}
                    colCount={COL_COUNT}
                  />
                  <CellEditor
                    ref={editorRef}
                    initialRuns={editorInitialRuns}
                    row={eRow}
                    col={eCol}
                    left={editorLeft}
                    top={editorTop}
                    width={editorWidth}
                    height={editorHeight}
                    value={editValue}
                    onChange={handleEditValueChange}
                    onCommit={onEditCommit}
                    onContextMenu={(e) => {
                      // Route the right-click to the app's menu (not the browser's).
                      e.preventDefault();
                      // Rich text edit (non-formula): DON'T commit — keep the
                      // edit alive so a font/style picked from the menu applies
                      // only to the letters typed after the caret (Excel/WPS).
                      // This also gives WPS parity for right-click-while-editing:
                      // the stacked MiniToolbar + CellContextMenu open without
                      // tearing down the edit (suppressBlurCommit keeps it alive).
                      // Formula/other edits keep the commit-then-menu flow so
                      // format actions land on a real cell, not an orphan.
                      if (!editValue.startsWith("=")) {
                        onCellContextMenu?.({ row: selectedRow, col: selectedCol }, e.clientX, e.clientY);
                        return;
                      }
                      onEditCommit("blur");
                      onCellContextMenu?.({ row: selectedRow, col: selectedCol }, e.clientX, e.clientY);
                    }}
                    format={editFormat ?? activeFormat}
                    // Don't commit on blur while a context menu is open (or during
                    // formula entry) — keeps the edit session alive so the cursor
                    // doesn't vanish when the MiniToolbar / CellContextMenu opens.
                    suppressBlurCommit={editValue.startsWith("=") || contextMenuOpen}
                    autoFocusOnMount={editOrigin === "cell"}
                  />
                  <FunctionAutocomplete
                    value={editValue}
                    top={editorTop}
                    left={editorLeft}
                    width={editorWidth}
                    height={editorHeight}
                    onSelect={handleEditValueChange}
                  />
                  <FunctionSignatureTooltip
                    value={editValue}
                    top={editorTop}
                    left={editorLeft}
                    height={editorHeight}
                  />
                </>
              );
            })()}

            {/* Freeze pane boundary lines */}
            {frozenRows > 0 && (
              <div
                style={{
                  position: "sticky",
                  // Same header-height offset as the frozen rows above —
                  // keeps the split line flush with the bottom of the last
                  // frozen row instead of dipping under the col header.
                  top: colHeaderHeight + (rowTopOffsets[frozenRows] ?? 0),
                  marginTop: -1,
                  height: 2,
                  backgroundColor: "#107c41",
                  zIndex: 25,
                  pointerEvents: "none",
                }}
              />
            )}
            {frozenCols > 0 && (
              <div
                ref={vertFreezeLineRef}
                style={{
                  position: "absolute",
                  top: 0,
                  bottom: 0,
                  left: (colLeftOffsets[frozenCols] ?? 0) - 1,
                  width: 2,
                  backgroundColor: "#107c41",
                  zIndex: 25,
                  pointerEvents: "none",
                  transform: freezePinRef.current.left
                    ? `translateX(${freezePinRef.current.left}px)`
                    : undefined,
                }}
              />
            )}

            {/* Multi-cell selection overlay */}
            <CellSelectionOverlay
              selection={selection}
              colWidth={selectedCellWidth}
              rowHeight={selectedCellHeight}
              rowHeaderWidth={0}
              colHeaderHeight={0}
              colLeftOffsets={colLeftOffsets}
              rowTopOffsets={rowTopOffsets}
              colWidths={colWidths}
              rowHeights={rowHeightArr}
              frozenRows={frozenRows}
              frozenCols={frozenCols}
              scrollerRef={scrollerRef}
              zoomFactor={zoomFactor}
            />

            {/* Marching-ants outline around the copied / cut range */}
            <CopyMarchingAnts
              range={copyRange}
              rowHeaderWidth={0}
              colHeaderHeight={0}
              colLeftOffsets={colLeftOffsets}
              rowTopOffsets={rowTopOffsets}
              colWidths={colWidths}
              rowHeights={rowHeightArr}
            />

            {/* Green source outline shown while "Modify PivotTable" is open —
                marks the pivot's data range on the grid (Excel/WPS parity).
                Interactive (drag to move / resize) when a change handler is
                provided; otherwise a static marching-ants marquee. */}
            {pivotSourceHighlight && onPivotSourceRangeChange ? (
              <PivotSourceBox
                range={pivotSourceHighlight}
                colLeftOffsets={colLeftOffsets}
                rowTopOffsets={rowTopOffsets}
                colWidths={colWidths}
                rowHeights={rowHeightArr}
                onChange={onPivotSourceRangeChange}
              />
            ) : (
              <CopyMarchingAnts
                range={pivotSourceHighlight}
                rowHeaderWidth={0}
                colHeaderHeight={0}
                colLeftOffsets={colLeftOffsets}
                rowTopOffsets={rowTopOffsets}
                colWidths={colWidths}
                rowHeights={rowHeightArr}
              />
            )}

            {/* Fill handle — bottom-right of the WHOLE selection rectangle */}
            {!isEditing && (
              <FillHandle
                row={fillRow}
                col={fillCol}
                colWidth={fillCellWidth}
                rowHeight={fillCellHeight}
                rowHeaderWidth={0}
                colHeaderHeight={0}
                cellLeft={fillCellLeft}
                cellTop={fillCellTop}
                onDragStart={startFillDrag}
                hidden={fillHandleFreeze.hidden}
                pinTransform={fillHandleFreeze.transform || undefined}
              />
            )}

            {/* Drag-to-move: grab strips on the selection border + the live
                destination marquee/tooltip while dragging. */}
            <CellMoveOverlay
              selection={selection}
              colLeftOffsets={colLeftOffsets}
              rowTopOffsets={rowTopOffsets}
              colWidths={colWidths}
              rowHeights={rowHeightArr}
              rowCount={ROW_COUNT}
              colCount={COL_COUNT}
              enabled={!isEditing && !!onCellsMove}
              moveTarget={moveTarget}
              targetHasData={moveTargetHasData}
              onMoveStart={startMoveDrag}
            />

            {/* AutoFilter header dropdown triangles — one per column in the
                filter band, anchored at each header cell's right edge. Click
                opens the per-column filter popover. */}
            {filterHeader &&
              Array.from(
                { length: filterHeader.endCol - filterHeader.startCol + 1 },
                (_, i) => filterHeader.startCol + i,
              ).map((col) => {
                const left = colLeftOffsets[col - 1] ?? 0;
                const width = colWidths[col - 1] ?? 0;
                const top = rowTopOffsets[filterHeader.row - 1] ?? 0;
                const h = rowHeightArr[filterHeader.row - 1] ?? DEFAULT_ROW_HEIGHT;
                const hasCond = activeFilterCols?.has(col) ?? false;
                // Freeze handling: pin to a frozen column, hide when clipped or
                // when a scrollable column scrolls under the frozen band (so the
                // funnel never bleeds over the frozen pane). Initial state from
                // the live-scroll ref; the listener keeps it current on scroll.
                const fz = freezeOverlayState({
                  col,
                  row: filterHeader.row,
                  cellLeft: left,
                  cellTop: top,
                  cellWidth: width,
                  cellHeight: h,
                  frozenCols,
                  frozenRows,
                  clippedCols,
                  clippedRows,
                  frozenColsWidth,
                  frozenRowsHeight,
                  scrollLeft: freezePinRef.current.left,
                  scrollTop: freezePinRef.current.top,
                });
                const isFrozenCell = col <= frozenCols || filterHeader.row <= frozenRows;
                return (
                  <button
                    key={`filt-${col}`}
                    type="button"
                    title="Filter"
                    aria-label={`Filter column ${col}`}
                    data-freeze-overlay
                    data-fo-col={col}
                    data-fo-row={filterHeader.row}
                    data-fo-left={left}
                    data-fo-top={top}
                    data-fo-width={width}
                    data-fo-height={h}
                    onMouseDown={(e) => e.stopPropagation()}
                    onClick={(e) => {
                      e.stopPropagation();
                      onOpenColumnFilter?.(
                        col,
                        (e.currentTarget as HTMLElement).getBoundingClientRect(),
                      );
                    }}
                    style={{
                      position: "absolute",
                      left: left + width - 17,
                      top: top + Math.max(1, (h - 15) / 2),
                      width: 15,
                      height: 15,
                      alignItems: "center",
                      justifyContent: "center",
                      borderRadius: 2,
                      background: hasCond ? "#107c41" : "#1a9f62",
                      boxShadow: "0 0 0 1px rgba(255,255,255,0.85)",
                      transform: fz.transform || undefined,
                      display: fz.hidden ? "none" : "flex",
                      zIndex: isFrozenCell ? 22 : 20,
                      cursor: "pointer",
                    }}
                  >
                    {hasCond ? (
                      <svg width="9" height="9" viewBox="0 0 16 16" fill="none">
                        <path d="M2 3h12l-4.5 5.2V13L6.5 14V8.2L2 3Z" fill="#fff" />
                      </svg>
                    ) : (
                      <svg width="8" height="8" viewBox="0 0 12 12" fill="none">
                        <path d="M2 4l4 4 4-4" stroke="#fff" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
                      </svg>
                    )}
                  </button>
                );
              })}

            {/* Fill drag selection — solid green box over the FULL cells from the
                source through the drag target (same geometry as the normal
                selection overlay). Hidden until the drag covers >1 cell so a
                single cell shows nothing. */}
            {fillTarget && fillSourceRef.current && (() => {
              const sR = fillSourceRef.current.row;
              const sC = fillSourceRef.current.col;
              const tR = fillTarget.row;
              const tC = fillTarget.col;
              if (sR === tR && sC === tC) return null; // single cell → nothing
              const r1 = Math.min(sR, tR);
              const r2 = Math.max(sR, tR);
              const c1 = Math.min(sC, tC);
              const c2 = Math.max(sC, tC);
              const left = colLeftOffsets[c1 - 1] ?? 0;
              const top = rowTopOffsets[r1 - 1] ?? 0;
              let w = 0;
              for (let c = c1; c <= c2; c++) w += colWidths[c - 1] ?? defaultColWidth;
              let h = 0;
              for (let r = r1; r <= r2; r++) h += rowHeightArr[r - 1] ?? DEFAULT_ROW_HEIGHT;
              return (
                <div
                  style={{
                    position: "absolute",
                    left,
                    top,
                    width: w,
                    height: h,
                    border: "2px solid #1AB17C",
                    background: "rgba(26,177,124,0.08)",
                    pointerEvents: "none",
                    zIndex: 25,
                    boxSizing: "border-box",
                  }}
                />
              );
            })()}

            {/* Shape + Chart + Image + Pivot overlay — above cells, below selection */}
            <ShapeRenderer shapes={shapes} />
            <ChartRenderer
              charts={charts}
              cells={evaluatedCells}
              onOpenChartSidebar={onOpenChartSidebar}
              onSelectionChange={onChartSelectionChange}
              suppressDeselect={chartRangePicking}
            />
            <CellImageOverlay
              images={images}
              getColLeft={(col) => colLeftOffsets[col - 1] ?? 0}
              getRowTop={(row) => rowTopOffsets[row - 1] ?? 0}
              getColWidth={(col) => getColWidth(col)}
              getRowHeight={(row) => getRowHeight(row)}
              onChange={onImagePatch ?? (() => undefined)}
              onDelete={onImageDelete ?? (() => undefined)}
              onCommit={onImageCommit}
              onPlaceInCell={onImagePlaceInCell}
              onPlaceAllInCells={onImagePlaceAllInCells}
            />
            <CheckboxOverlay
              checkboxes={checkboxes}
              getColLeft={(col) => colLeftOffsets[col - 1] ?? 0}
              getRowTop={(row) => rowTopOffsets[row - 1] ?? 0}
              getColWidth={(col) => getColWidth(col)}
              getRowHeight={(row) => getRowHeight(row)}
              isChecked={(row, col) => {
                const c = evaluatedCellMap.get(`${row}:${col}`);
                return Number(c?.computed_value ?? c?.value) === 1;
              }}
              onToggle={(row, col, next) => onToggleCheckbox?.(row, col, next)}
              editingCell={
                isEditing ? { row: selectedRow, col: selectedCol } : null
              }
            />
            <DataValidationOverlay
              sheetId={sheetId ?? null}
              selection={selection}
              getColLeft={(col) => colLeftOffsets[col - 1] ?? 0}
              getRowTop={(row) => rowTopOffsets[row - 1] ?? 0}
              getColWidth={(col) => getColWidth(col)}
              getRowHeight={(row) => getRowHeight(row)}
              getCellValue={(row, col) => {
                const c = evaluatedCellMap.get(`${row}:${col}`);
                return String(c?.computed_value ?? c?.value ?? "");
              }}
            />
            {pivots.map((pivot, idx) => (
              <PivotSource
                key={pivot.id}
                pivot={pivot}
                activeSheetId={sheetId}
                activeCells={cells}
                cellWidthMap={colWidthMap}
                rowHeightMap={rowHeightMap}
                rowHeaderWidth={0}
                colHeaderHeight={0}
                displayIndex={idx + 1}
                onActivate={onPivotActivate ? () => onPivotActivate(pivot.id) : undefined}
              />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

"use client";

// FOUNDATION: paint pattern adapted from
// /Users/.../rl_ms_excel/frontend/components/spreadsheet/CellCanvas/CellCanvas.tsx
// (full file is 2,575 LOC and pulls 5+ helper modules with incompatible types).
// We lift only the technique: viewport-sized canvas, DPR scaling, two-pass paint
// (backgrounds → text), binary-search hit testing. Types/data shape stay native
// to the rl_wps sheets silo so the rest of the editor doesn't change.
//
// Replaces the prior 1,000 × 52 = 52,000 DOM-cell loop in CellGrid which caused
// the scrolling/typing latency.

import { useCallback, useLayoutEffect, useMemo, useRef, useState } from "react";
import type { RefObject } from "react";
import type { Cell as CellData } from "@/sheets/types/Cell";
import type { BorderStyle } from "@/sheets/types/CellFormat";
import type { CFOverlayMap } from "@/sheets/conditionalFormatting/types";
import { cfCellKey } from "@/sheets/conditionalFormatting/types";
import { formatCellValue } from "@/sheets/utils/formatCellValue";
import type { MergedRange } from "@/sheets/types/MergedRange";
import { TOKENS } from "../../tokens";
import { BORDER_STYLE_MAP, findIndexAtPos, isBorder, withCFOverlay } from "./paintHelpers";
import {
  DEFAULT_CELL_FONT_FAMILY,
  buildCellFontString,
  getCellDisplayText,
} from "@/sheets/format/cellDisplay";
import { resolveOverflowMode, wrapTextLines } from "@/sheets/utils/wrapText";
import { parseRuns, runCanvasFont, runStyle, type RichRun } from "@/sheets/utils/richText";
import { FormulaErrorType } from "@/sheets/formula/types";

// Excel/WPS render formula error values (#N/A, #DIV/0!, …) CENTER-aligned by
// default — unlike text (left) or numbers (right). Sourced from the canonical
// FormulaErrorType enum so it stays in sync with the engine.
const ERROR_VALUES = new Set<string>(Object.values(FormulaErrorType));

interface CellCanvasProps {
  /** Scroller (overflow-auto) ancestor — we read its scrollLeft/scrollTop & clientW/H. */
  scrollerRef: RefObject<HTMLDivElement | null>;
  rowCount: number;
  colCount: number;
  /** Per-col width (0-indexed) — same array CellGrid already computes. */
  colWidths: number[];
  /** Per-row height (0-indexed). */
  rowHeights: number[];
  /** Per-col left offset (0-indexed). */
  colLeftOffsets: number[];
  /** Per-row top offset (0-indexed). */
  rowTopOffsets: number[];
  /** O(1) cell lookup keyed by `${row}:${col}`. */
  cellMap: Map<string, CellData>;
  /** Total cell-area size — used so canvas can scale with the spacer. */
  totalWidth: number;
  totalHeight: number;
  /** Selected cell (so we can draw the focused-cell outline on the canvas
   *  for single-cell selection; multi-cell uses CellSelectionOverlay). */
  selectedRow: number;
  selectedCol: number;
  isMultiSelection: boolean;
  isEditing: boolean;
  /** Number of frozen rows from the top (0 = none). Rows 1..frozenRows stay
   *  pinned at the top of the viewport during vertical scroll. */
  frozenRows?: number;
  /** Number of frozen columns from the left (0 = none). */
  frozenCols?: number;
  /** Conditional-formatting fill/text overrides per cell. */
  cfOverlays?: CFOverlayMap;
  /** Render the default gridlines pass. Cells/data/borders still render when
   *  false — only the per-cell grid strokes are skipped. (rl_excel parity.) */
  showGridlines?: boolean;
  /** When set, every other row gets this colour as a fill (only where the
   *  cell has no explicit fill so user formatting wins). null = disabled. */
  interlacedColor?: string | null;
  /** Outer wrapper applies CSS `zoom` to scale everything visually. The canvas
   *  lives INSIDE that wrapper, so its world-coord viewport must be inflated
   *  by 1/zoomFactor so the rendered pixels still cover the full visible area
   *  after CSS scaling (otherwise we clip to the un-scaled viewport). */
  zoom?: number;
  /** WPS Eye Protection Mode — when true, the cell-area background fill is
   *  the WPS soft green (#c7edcc) instead of white. */
  eyeProtect?: boolean;
  /** Highlight Row & Column tint colour (null = off). */
  highlightColor?: string | null;
  /** Active cell to crosshair-highlight (1-based row + col). */
  highlightRow?: number;
  highlightCol?: number;
  /** Find/Replace matches to highlight on the sheet — keys "row:col" (1-based). */
  searchHighlights?: Set<string>;
  /** The current/active match key ("row:col", 1-based) — drawn with a border. */
  searchActiveKey?: string | null;
  // Mouse events — same shape as the prior Cell DOM handlers.
  // Note: no `onCellClick` — selection is set on mousedown via onCellMouseDown.
  // See the comment on handleDblClick below for why click is intentionally not
  // wired (it collapses multi-cell drag selections on mouseup).
  onCellDoubleClick: (row: number, col: number) => void;
  onCellMouseDown?: (row: number, col: number, e: React.MouseEvent) => void;
  onCellMouseEnter?: (row: number, col: number) => void;
  onCellContextMenu?: (row: number, col: number, e: React.MouseEvent) => void;
  /** AutoFilter header band — header-row cells reserve right padding so their
   *  text isn't hidden behind the dropdown triangle drawn over them. */
  filterHeader?: { row: number; startCol: number; endCol: number } | null;
  /** Cells rendered as checkboxes ("row:col" keys) — their value text is
   *  suppressed so only the CheckboxOverlay box shows (WPS parity). */
  checkboxCells?: Set<string>;
  /** Merged ranges — painted as a single spanning cell (internal gridlines
   *  covered, top-left content spans the whole area). */
  merges?: MergedRange[];
  /** Data-validation "Color" rules ("row:col" → option list + parallel colors).
   *  Cells with such a rule render their value(s) as colored chips (WPS). */
  dvColorChips?: Map<string, { options: string[]; colors: string[] }>;
}

// Trace a rounded-rect (capsule) path — used for data-validation color chips.
function roundRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
): void {
  const rad = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.arcTo(x + w, y, x + w, y + h, rad);
  ctx.arcTo(x + w, y + h, x, y + h, rad);
  ctx.arcTo(x, y + h, x, y, rad);
  ctx.arcTo(x, y, x + w, y, rad);
  ctx.closePath();
}

// Readable chip text color (dark on light fills, white on dark ones).
function chipTextColor(hex: string): string {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex.trim());
  if (!m) return "#0d0d0d";
  const n = parseInt(m[1], 16);
  const r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255;
  return 0.299 * r + 0.587 * g + 0.114 * b > 150 ? "#0d0d0d" : "#ffffff";
}

// ── Conditional-formatting visual renderers (data bars + icon sets) ─────────
// The CF evaluator produces `cf.dataBar` / `cf.iconSet` per-cell overlays; the
// canvas paints them here (previously they were computed but never drawn).

/** Draw an in-cell data bar behind the value. `bar.width` is 0..1 of the
 *  available width; `axisPosition` (0..1) is set for mixed-sign ranges. */
function drawCFDataBar(
  ctx: CanvasRenderingContext2D,
  cellX: number,
  cellY: number,
  cellW: number,
  cellH: number,
  bar: { width: number; color: string; gradient: boolean; negative: boolean; negativeColor?: string | null; axisPosition?: number | null },
): void {
  const inset = 2;
  const x0 = cellX + inset;
  const usableW = Math.max(0, cellW - inset * 2);
  const barH = Math.max(4, cellH - 5);
  const y0 = cellY + (cellH - barH) / 2;
  const w = Math.max(0, Math.min(1, bar.width)) * usableW;
  if (w <= 0.5) {
    // Still draw the zero-axis tick for mixed-sign ranges so the baseline reads.
    if (bar.axisPosition != null && bar.axisPosition > 0 && bar.axisPosition < 1) {
      const axisX = x0 + bar.axisPosition * usableW;
      ctx.strokeStyle = "rgba(13,13,13,0.35)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(Math.round(axisX) + 0.5, y0);
      ctx.lineTo(Math.round(axisX) + 0.5, y0 + barH);
      ctx.stroke();
    }
    return;
  }
  let bx: number;
  if (bar.axisPosition == null) {
    bx = x0; // positive-only → grows from the left
  } else {
    const axisX = x0 + bar.axisPosition * usableW;
    bx = bar.negative ? axisX - w : axisX;
  }
  const color = bar.negative ? bar.negativeColor || "#d13438" : bar.color;
  if (bar.gradient) {
    const grad = ctx.createLinearGradient(bx, 0, bx + w, 0);
    grad.addColorStop(0, withAlpha(color, 0.55));
    grad.addColorStop(1, color);
    ctx.fillStyle = grad;
  } else {
    ctx.fillStyle = color;
  }
  roundRectPath(ctx, Math.min(bx, bx + w) , y0, w, barH, 2);
  ctx.fill();
  // Zero axis for mixed-sign ranges.
  if (bar.axisPosition != null && bar.axisPosition > 0 && bar.axisPosition < 1) {
    const axisX = x0 + bar.axisPosition * usableW;
    ctx.strokeStyle = "rgba(13,13,13,0.45)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(Math.round(axisX) + 0.5, y0);
    ctx.lineTo(Math.round(axisX) + 0.5, y0 + barH);
    ctx.stroke();
  }
}

function withAlpha(hex: string, a: number): string {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex.trim());
  if (!m) return hex;
  const n = parseInt(m[1], 16);
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`;
}

// Icon palette: green (best) → amber → red (worst), interpolated for >3 icons.
function iconColor(index: number, count: number, reversed: boolean): string {
  const i = reversed ? count - 1 - index : index;
  const t = count <= 1 ? 0 : i / (count - 1); // 0 = best (green), 1 = worst (red)
  if (t <= 0.5) {
    // green → amber
    const k = t / 0.5;
    return lerpColor([0x63, 0xbe, 0x7b], [0xff, 0xc0, 0x00], k);
  }
  const k = (t - 0.5) / 0.5;
  return lerpColor([0xff, 0xc0, 0x00], [0xf8, 0x69, 0x6b], k); // amber → red
}
function lerpColor(a: number[], b: number[], k: number): string {
  const c = a.map((v, i) => Math.round(v + (b[i] - v) * k));
  return `rgb(${c[0]},${c[1]},${c[2]})`;
}

/** Draw a CF icon at the left of the cell; returns the horizontal space (px)
 *  the icon occupies so the caller can shift the text right. */
function drawCFIcon(
  ctx: CanvasRenderingContext2D,
  cellX: number,
  cellY: number,
  _cellW: number,
  cellH: number,
  icon: { setId: string; iconIndex: number; reversed: boolean },
): number {
  // iconCount is implied by the family; derive from the setId prefix digit.
  const countMatch = /^(\d)/.exec(icon.setId);
  const count = countMatch ? parseInt(countMatch[1], 10) : 3;
  const size = Math.min(14, cellH - 5);
  if (size < 6) return 0;
  const pad = 3;
  const cx = cellX + pad + size / 2;
  const cy = cellY + cellH / 2;
  const color = icon.setId.includes("gray") ? "#8a8d91" : iconColor(icon.iconIndex, count, icon.reversed);
  const eff = icon.reversed ? count - 1 - icon.iconIndex : icon.iconIndex; // 0 best
  const family = icon.setId;

  ctx.save();
  if (family.includes("arrow")) {
    // Arrow direction: best=up, worst=down, middle=flat (5-band has diagonals).
    drawArrow(ctx, cx, cy, size, eff, count, color);
  } else if (family.includes("triangle")) {
    drawTriangle(ctx, cx, cy, size, eff, count, color);
  } else if (family.includes("star") || family.includes("rating") || family.includes("quarter") || family.includes("box")) {
    drawFillFraction(ctx, cellX + pad, cy, size, eff, count);
  } else {
    // traffic / signs / symbols / flags → colored circle (sign families get a ring).
    ctx.beginPath();
    ctx.arc(cx, cy, size / 2, 0, Math.PI * 2);
    ctx.fillStyle = color;
    ctx.fill();
    if (family.includes("rimmed") || family.includes("circled")) {
      ctx.strokeStyle = "rgba(13,13,13,0.35)";
      ctx.lineWidth = 1;
      ctx.stroke();
    }
  }
  ctx.restore();
  return size + pad * 2;
}

function drawArrow(ctx: CanvasRenderingContext2D, cx: number, cy: number, size: number, eff: number, count: number, color: string): void {
  // angle: 90° (up) for best … -90° (down) for worst.
  const t = count <= 1 ? 0 : eff / (count - 1);
  const angle = (Math.PI / 2) * (1 - 2 * t); // +90°..-90°
  const r = size / 2;
  ctx.translate(cx, cy);
  ctx.rotate(-angle);
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = 1.6;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.beginPath();
  ctx.moveTo(0, r);
  ctx.lineTo(0, -r);
  ctx.moveTo(-r * 0.55, -r * 0.35);
  ctx.lineTo(0, -r);
  ctx.lineTo(r * 0.55, -r * 0.35);
  ctx.stroke();
}

function drawTriangle(ctx: CanvasRenderingContext2D, cx: number, cy: number, size: number, eff: number, count: number, color: string): void {
  const r = size / 2;
  ctx.fillStyle = color;
  const t = count <= 1 ? 0 : eff / (count - 1);
  ctx.beginPath();
  if (t < 0.34) { // up
    ctx.moveTo(cx, cy - r); ctx.lineTo(cx + r, cy + r); ctx.lineTo(cx - r, cy + r);
  } else if (t > 0.66) { // down
    ctx.moveTo(cx, cy + r); ctx.lineTo(cx + r, cy - r); ctx.lineTo(cx - r, cy - r);
  } else { // dash
    ctx.rect(cx - r, cy - 1.2, size, 2.4);
  }
  ctx.closePath();
  ctx.fill();
}

function drawFillFraction(ctx: CanvasRenderingContext2D, x: number, cy: number, size: number, eff: number, count: number): void {
  // eff 0 = full, last = empty. Draw a circle filled by the remaining fraction.
  const filled = count <= 1 ? 1 : 1 - eff / (count - 1);
  const r = size / 2;
  const cx = x + r;
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.strokeStyle = "#8a8d91";
  ctx.lineWidth = 1;
  ctx.stroke();
  if (filled > 0) {
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.arc(cx, cy, r, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * filled);
    ctx.closePath();
    ctx.fillStyle = "#f2b01e";
    ctx.fill();
  }
}

export function CellCanvas({
  scrollerRef,
  rowCount,
  colCount,
  colWidths,
  rowHeights,
  colLeftOffsets,
  rowTopOffsets,
  cellMap,
  totalWidth,
  totalHeight,
  selectedRow,
  selectedCol,
  isMultiSelection,
  isEditing,
  frozenRows = 0,
  frozenCols = 0,
  cfOverlays,
  showGridlines = true,
  interlacedColor = null,
  zoom = 100,
  eyeProtect = false,
  highlightColor = null,
  highlightRow,
  highlightCol,
  searchHighlights,
  searchActiveKey = null,
  onCellDoubleClick,
  onCellMouseDown,
  onCellMouseEnter,
  onCellContextMenu,
  filterHeader = null,
  checkboxCells,
  merges,
  dvColorChips,
}: CellCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const wrapperRef = useRef<HTMLDivElement>(null);

  // Viewport SIZE is React state (changes are rare → re-render is fine and
  // necessary so the wrapper resizes). Scroll POSITION lives in a ref to
  // avoid a setState on every scroll event; we coalesce repaints to one per
  // animation frame via a small `paintTick` counter.
  const [size, setSize] = useState({ width: 0, height: 0 });
  const scrollPosRef = useRef({ scrollLeft: 0, scrollTop: 0 });
  const [paintTick, setPaintTick] = useState(0);
  const rafScheduledRef = useRef(false);

  // Canvas text paints synchronously: if a cell uses a webfont (e.g. Pacifico,
  // Roboto — self-hosted @font-face) that hasn't loaded yet, the canvas silently
  // falls back to the default and never repaints when the font arrives. So
  // explicitly load every font family referenced by the visible cells (base
  // format + rich-text runs) and force a repaint once each resolves.
  const loadedFontsRef = useRef<Set<string>>(new Set());
  useLayoutEffect(() => {
    if (typeof document === "undefined" || !document.fonts) return;
    const families = new Set<string>();
    cellMap.forEach((cell) => {
      const f = cell.format?.font_family;
      if (f) families.add(f);
      if (cell.data_type === "text" && cell.rich_runs) {
        const runs = parseRuns(cell.rich_runs);
        runs?.forEach((r) => {
          if (r.fontFamily) families.add(r.fontFamily);
        });
      }
    });
    families.forEach((fam) => {
      if (loadedFontsRef.current.has(fam)) return;
      loadedFontsRef.current.add(fam);
      // Load a representative size; once any size is loaded the family is ready.
      document.fonts
        .load(`16px "${fam}"`)
        .then(() => setPaintTick((t) => t + 1))
        .catch(() => {});
    });
  }, [cellMap]);

  useLayoutEffect(() => {
    // `scrollerRef` belongs to an ANCESTOR host element (the scroll container
    // in CellGrid). React attaches an ancestor's DOM ref AFTER this descendant
    // component's layout effects run within the same commit — so on the very
    // first run `scrollerRef.current` is still null. In dev this is masked by
    // StrictMode double-invoking effects after the commit completes (ref now
    // attached); in a production build there's no second invoke, so the effect
    // would early-return forever, the ResizeObserver would never be created,
    // and `size` would stay {0,0} → the canvas never paints until an unrelated
    // re-run (e.g. zoom) happens to fire after the ref attached. Guard against
    // that by retrying on the next frame until the ref resolves.
    let raf = 0;
    let scroller: HTMLDivElement | null = null;
    let ro: ResizeObserver | null = null;

    const sync = () => {
      if (!scroller) return;
      const sl = scroller.scrollLeft;
      const st = scroller.scrollTop;
      const cw = scroller.clientWidth;
      const ch = scroller.clientHeight;
      const scrollChanged =
        sl !== scrollPosRef.current.scrollLeft || st !== scrollPosRef.current.scrollTop;
      const sizeChanged = cw !== size.width || ch !== size.height;
      if (scrollChanged) {
        scrollPosRef.current = { scrollLeft: sl, scrollTop: st };
        // Imperatively reposition the canvas wrapper so the frozen quadrants
        // remain pinned to the viewport instantly — bypasses React's rAF-
        // throttled re-render path which can lag a frame behind fast scroll.
        const wr = wrapperRef.current;
        if (wr) {
          const zf = (zoom || 100) / 100;
          wr.style.left = `${sl / zf}px`;
          wr.style.top = `${st / zf}px`;
        }
      }
      if (sizeChanged) {
        // Size change triggers a full React re-render anyway, which re-runs
        // the paint layoutEffect — no separate repaint tick needed.
        setSize({ width: cw, height: ch });
      } else if (scrollChanged) {
        // Scroll-only update: coalesce to one repaint per animation frame so
        // a 60-event/sec scroll storm doesn't fire 60 React re-renders.
        if (!rafScheduledRef.current) {
          rafScheduledRef.current = true;
          requestAnimationFrame(() => {
            rafScheduledRef.current = false;
            setPaintTick((t) => t + 1);
          });
        }
      }
    };

    const setup = () => {
      scroller = scrollerRef.current;
      if (!scroller) {
        // Ref not attached yet — try again on the next frame.
        raf = requestAnimationFrame(setup);
        return;
      }
      sync();
      scroller.addEventListener("scroll", sync, { passive: true });
      ro = new ResizeObserver(sync);
      ro.observe(scroller);
    };
    setup();

    return () => {
      if (raf) cancelAnimationFrame(raf);
      if (scroller) scroller.removeEventListener("scroll", sync);
      if (ro) ro.disconnect();
    };
  }, [scrollerRef, size.width, size.height, zoom]);

  // Frozen-area geometry — sum of widths/heights for the frozen 0..N rows/cols.
  // Cheap (frozen counts are tiny in practice) so no memo gymnastics needed.
  const frozenRowsHeight = useMemo(() => {
    let h = 0;
    for (let i = 0; i < frozenRows; i++) h += rowHeights[i] ?? 0;
    return h;
  }, [frozenRows, rowHeights]);

  const frozenColsWidth = useMemo(() => {
    let w = 0;
    for (let i = 0; i < frozenCols; i++) w += colWidths[i] ?? 0;
    return w;
  }, [frozenCols, colWidths]);

  // Visible range for the SCROLLABLE quadrant (bottom-right). Frozen rows/cols
  // are always [0..frozenRows-1] / [0..frozenCols-1] and don't need a range.
  // For scroll cells we add a 1-cell margin so partial cells at edges render
  // fully (Excel parity).
  // visibleRange is recomputed inside the paint useLayoutEffect from
  // scrollPosRef.current (ref, not state) so we don't pay for a useMemo that
  // would never re-run on scroll-only updates anyway. See paint block below.

  // Paint — useLayoutEffect so the canvas is up-to-date before browser commit.
  // Freeze panes split the viewport into up to 4 clipped quadrants (TL/TR/BL/
  // BR) with different translates; pattern from rl_ms_excel CellCanvas:680-760.
  useLayoutEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const dpr = typeof window !== "undefined" ? window.devicePixelRatio || 1 : 1;
    // The outer wrapper has CSS `zoom: zoomFactor`, so the canvas (which sits
    // inside that wrapper) renders in WORLD coords inflated by 1/zoomFactor —
    // that way after the CSS down-scale the canvas still fills the full
    // visible viewport on screen, rather than clipping to size.width/height.
    const zoomFactor = (zoom || 100) / 100;
    const w = size.width / zoomFactor;
    const h = size.height / zoomFactor;
    const scrollLeft = scrollPosRef.current.scrollLeft / zoomFactor;
    const scrollTop = scrollPosRef.current.scrollTop / zoomFactor;
    if (w === 0 || h === 0) return;

    // Visible range for the SCROLLABLE quadrant (computed each paint — uses
    // ref-stored scroll, so cheap; no useMemo needed).
    let startCol = 0;
    let endCol = -1;
    let startRow = 0;
    let endRow = -1;
    if (w > 0 && h > 0) {
      startCol = Math.max(
        frozenCols,
        findIndexAtPos(colLeftOffsets, frozenColsWidth + scrollLeft) - 1,
      );
      endCol = Math.min(
        colCount - 1,
        findIndexAtPos(colLeftOffsets, scrollLeft + w) + 1,
      );
      startRow = Math.max(
        frozenRows,
        findIndexAtPos(rowTopOffsets, frozenRowsHeight + scrollTop) - 1,
      );
      endRow = Math.min(
        rowCount - 1,
        findIndexAtPos(rowTopOffsets, scrollTop + h) + 1,
      );
    }

    // Resize backing store on DPR/size changes only; otherwise just paint.
    if (canvas.width !== Math.floor(w * dpr) || canvas.height !== Math.floor(h * dpr)) {
      canvas.width = Math.floor(w * dpr);
      canvas.height = Math.floor(h * dpr);
    }

    // Background fills the entire viewport once, before any quadrant paint.
    // Eye Protection Mode swaps the default white for the WPS soft green so
    // the whole cell area reads as a tinted reading surface.
    ctx.save();
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.fillStyle = eyeProtect ? "#c7edcc" : "#ffffff";
    ctx.fillRect(0, 0, w, h);
    ctx.restore();

    // Per-quadrant cell painter. Assumes the caller has set the transform so
    // that drawing at cell-area coords lands in the right place inside the
    // clip. Renders all four passes (fills → gridlines → borders → text) for
    // the given row/col range.
    const paintCellsInRange = (
      rS: number,
      rE: number,
      cS: number,
      cE: number,
      // Quadrant translate (world units) applied via ctx.translate BEFORE this
      // runs. Needed to snap gridlines to the device pixel grid: a transformed
      // world point P maps to device dpr*(P + translate).
      tx: number,
      ty: number,
    ) => {
      if (rS > rE || cS > cE) return;

      // ── Pass 1: cell fills (format fill + CF bg) ────────────────────────
      // Interlaced overlay paints the WHOLE even row first as a single rect;
      // explicit cell fills draw on top so user formatting always wins.
      if (interlacedColor) {
        ctx.fillStyle = interlacedColor;
        for (let r = rS; r <= rE; r++) {
          // 1-based row number → colour rows 2, 4, 6 …  (every other row).
          if ((r + 1) % 2 !== 0) continue;
          const rowTop = rowTopOffsets[r];
          const rowH = rowHeights[r];
          const xs = colLeftOffsets[cS];
          const xe = (colLeftOffsets[cE] ?? 0) + (colWidths[cE] ?? 0);
          ctx.fillRect(xs, rowTop, xe - xs, rowH);
        }
      }

      for (let r = rS; r <= rE; r++) {
        const rowTop = rowTopOffsets[r];
        const rowH = rowHeights[r];
        for (let c = cS; c <= cE; c++) {
          const colLeft = colLeftOffsets[c];
          const colW = colWidths[c];
          const cell = cellMap.get(`${r + 1}:${c + 1}`);
          const cf = cfOverlays?.get(cfCellKey(r + 1, c + 1));
          const base = cell?.format ?? null;
          const fmt = cf ? withCFOverlay(base, cf) : base;
          const fill = fmt?.fill_color && fmt.fill_color !== "#FFFFFF" ? fmt.fill_color : null;
          if (fill) {
            ctx.fillStyle = fill;
            ctx.fillRect(colLeft, rowTop, colW, rowH);
          }
        }
      }

      // Highlight Row & Column (rl_excel "Focus Cell" pattern): paint the
      // active row and active column AFTER per-cell fills, with reduced alpha
      // so cells that already have an explicit fill (format-as-table headers,
      // CF overlays, manual fills) still show their colour underneath the
      // crosshair tint. The active cell itself is skipped.
      if (highlightColor && highlightRow && highlightCol) {
        const hr0 = highlightRow - 1; // 0-based for offset arrays
        const hc0 = highlightCol - 1;
        ctx.save();
        ctx.globalAlpha = 0.55;
        ctx.fillStyle = highlightColor;
        if (hr0 >= rS && hr0 <= rE) {
          const rowTop = rowTopOffsets[hr0];
          const rowH = rowHeights[hr0];
          for (let c = cS; c <= cE; c++) {
            if (c === hc0) continue;
            ctx.fillRect(colLeftOffsets[c], rowTop, colWidths[c], rowH);
          }
        }
        if (hc0 >= cS && hc0 <= cE) {
          const colLeft = colLeftOffsets[hc0];
          const colW = colWidths[hc0];
          for (let r = rS; r <= rE; r++) {
            if (r === hr0) continue;
            ctx.fillRect(colLeft, rowTopOffsets[r], colW, rowHeights[r]);
          }
        }
        ctx.restore();
      }

      // Find/Replace match highlight — paint matched cells so the searched term
      // is visible ON THE SHEET (no results list in the dialog). The active
      // match gets a solid amber border; all matches a translucent amber tint.
      // Drawn over fills but UNDER text (text renders in a later pass), so the
      // cell content stays readable.
      if (searchHighlights && searchHighlights.size > 0) {
        ctx.save();
        for (let r = rS; r <= rE; r++) {
          for (let c = cS; c <= cE; c++) {
            const key = `${r + 1}:${c + 1}`;
            if (!searchHighlights.has(key)) continue;
            const x = colLeftOffsets[c];
            const y = rowTopOffsets[r];
            const w = colWidths[c];
            const h = rowHeights[r];
            const isActive = key === searchActiveKey;
            ctx.fillStyle = isActive ? "rgba(255,167,38,0.50)" : "rgba(255,213,79,0.42)";
            ctx.fillRect(x, y, w, h);
            if (isActive) {
              ctx.strokeStyle = "#F59E0B";
              ctx.lineWidth = 2;
              ctx.strokeRect(x + 1, y + 1, w - 2, h - 2);
            }
          }
        }
        ctx.restore();
      }

      // ── Pass 2: default gridlines (drawn UNDER user borders) ────────────
      // Skipped entirely when `showGridlines` is false — cells still render
      // (fills, text, user borders) but the per-cell grid strokes vanish.
      //
      // Device-pixel snapping (fixes "gridlines invisible until you zoom"):
      // the context is scaled by `dpr`, so a blind world-space `+0.5` only
      // lands on a crisp pixel boundary at integer DPR. On fractional DPR
      // (e.g. 1.5, common on Windows scaling / many laptops) a 1px line
      // smears across two device rows at ~50% coverage and reads as blank at
      // 100%. We instead snap each line to the device grid and use an integer
      // device line width so lines are crisp at ANY devicePixelRatio.
      if (showGridlines) {
        const lwDevice = Math.max(1, Math.round(dpr)); // integer device px
        const halfDev = lwDevice % 2 === 1 ? 0.5 : 0; // center odd widths on .5
        const snapX = (worldX: number) =>
          (Math.round((worldX + tx) * dpr) + halfDev) / dpr - tx;
        const snapY = (worldY: number) =>
          (Math.round((worldY + ty) * dpr) + halfDev) / dpr - ty;
        ctx.strokeStyle = TOKENS.borderGrid;
        ctx.lineWidth = lwDevice / dpr;
        ctx.setLineDash([]);
        ctx.beginPath();
        for (let r = rS; r <= rE + 1; r++) {
          const y = snapY(rowTopOffsets[r] ?? totalHeight);
          const xs = colLeftOffsets[cS];
          const xe = (colLeftOffsets[cE] ?? 0) + (colWidths[cE] ?? 0);
          ctx.moveTo(xs, y);
          ctx.lineTo(xe, y);
        }
        for (let c = cS; c <= cE + 1; c++) {
          const x = snapX(colLeftOffsets[c] ?? totalWidth);
          const ys = rowTopOffsets[rS];
          const ye = (rowTopOffsets[rE] ?? 0) + (rowHeights[rE] ?? 0);
          ctx.moveTo(x, ys);
          ctx.lineTo(x, ye);
        }
        ctx.stroke();
      }

      // ── Pass 3: user borders (per cell, overrides gridlines) ────────────
      for (let r = rS; r <= rE; r++) {
        const rowTop = rowTopOffsets[r];
        const rowH = rowHeights[r];
        for (let c = cS; c <= cE; c++) {
          const cell = cellMap.get(`${r + 1}:${c + 1}`);
          const fmt = cell?.format;
          if (!fmt) continue;
          if (
            !isBorder(fmt.border_top) &&
            !isBorder(fmt.border_right) &&
            !isBorder(fmt.border_bottom) &&
            !isBorder(fmt.border_left)
          ) continue;
          const colLeft = colLeftOffsets[c];
          const colW = colWidths[c];
          // Per-edge colour: each edge prefers its own override, then the
          // single border_color, then black. Lets one cell carry a coloured
          // outer-frame edge alongside a black inner gridline edge.
          const fallback = fmt.border_color ?? "#000000";
          const drawSide = (
            b: BorderStyle | null,
            edgeColor: string | null | undefined,
            x1: number,
            y1: number,
            x2: number,
            y2: number,
          ) => {
            if (!isBorder(b)) return;
            const cfg = BORDER_STYLE_MAP[b as string] ?? BORDER_STYLE_MAP.thin;
            ctx.save();
            ctx.strokeStyle = edgeColor ?? fallback;
            ctx.lineWidth = cfg.lineWidth;
            ctx.setLineDash(cfg.dash);
            if (b === "double") {
              const off = 1.5;
              const horizontal = y1 === y2;
              ctx.beginPath();
              if (horizontal) {
                ctx.moveTo(x1, y1 - off);
                ctx.lineTo(x2, y2 - off);
                ctx.moveTo(x1, y1 + off);
                ctx.lineTo(x2, y2 + off);
              } else {
                ctx.moveTo(x1 - off, y1);
                ctx.lineTo(x2 - off, y2);
                ctx.moveTo(x1 + off, y1);
                ctx.lineTo(x2 + off, y2);
              }
              ctx.stroke();
            } else {
              ctx.beginPath();
              ctx.moveTo(Math.round(x1) + 0.5, Math.round(y1) + 0.5);
              ctx.lineTo(Math.round(x2) + 0.5, Math.round(y2) + 0.5);
              ctx.stroke();
            }
            ctx.restore();
          };
          drawSide(fmt.border_top, fmt.border_color_top, colLeft, rowTop, colLeft + colW, rowTop);
          drawSide(fmt.border_right, fmt.border_color_right, colLeft + colW, rowTop, colLeft + colW, rowTop + rowH);
          drawSide(fmt.border_bottom, fmt.border_color_bottom, colLeft, rowTop + rowH, colLeft + colW, rowTop + rowH);
          drawSide(fmt.border_left, fmt.border_color_left, colLeft, rowTop, colLeft, rowTop + rowH);
        }
      }

      // ── Pass 4: text (with Excel-style overflow into empty neighbors) ───
      for (let r = rS; r <= rE; r++) {
        const rowTop = rowTopOffsets[r];
        const rowH = rowHeights[r];
        for (let c = cS; c <= cE; c++) {
          const cell = cellMap.get(`${r + 1}:${c + 1}`);
          if (!cell) continue;
          if (isEditing && r + 1 === selectedRow && c + 1 === selectedCol) continue;
          const cf = cfOverlays?.get(cfCellKey(r + 1, c + 1));
          const base = cell.format ?? null;
          const fmt = cf ? withCFOverlay(base, cf) : base;
          const colLeft = colLeftOffsets[c];
          const colW = colWidths[c];

          // Conditional-formatting visual overlays — data bar painted behind the
          // text, icon in the left gutter. Drawn even when the text is suppressed
          // (bars-only / icon-only), which previously left the cell blank.
          if (cf?.dataBar) drawCFDataBar(ctx, colLeft, rowTop, colW, rowH, cf.dataBar);
          let cfIconPad = 0;
          if (cf?.iconSet) cfIconPad = drawCFIcon(ctx, colLeft, rowTop, colW, rowH, cf.iconSet);

          // Suppress text when CF says skipText OR when iconSet is in
          // showIconOnly mode (matches prior Cell.tsx `hideText` semantics).
          if (cf?.skipText || cf?.iconSet?.showIconOnly) continue;
          // Checkbox cells show only the box (CheckboxOverlay), not the 0/1 text.
          if (checkboxCells?.has(`${r + 1}:${c + 1}`)) continue;

          const value = cell.computed_value ?? cell.value;
          if (value === null || value === undefined || value === "") continue;
          // getCellDisplayText is the shared paint/measure helper: it applies
          // the number/date format and keeps a date-typed cell rendering as a
          // date even when its format isn't a date format (so the raw ISO value
          // doesn't leak). The column auto-fit measures via the SAME helper.
          const display = getCellDisplayText(value, cell.data_type, fmt);

          const fontSize = fmt?.font_size ?? 11;
          ctx.font = buildCellFontString(fmt);
          ctx.fillStyle = fmt?.text_color ?? "#000000";

          const overflowMode = resolveOverflowMode(fmt?.text_overflow, fmt?.wrap);
          const wrap = overflowMode === "wrap";
          // Rich-text runs (mixed styles within the cell). Only for plain text
          // cells, single-line — number/date formatting and wrap stay on the
          // simple path. parseRuns returns null when absent/invalid.
          const richRuns =
            cell.data_type === "text" && !wrap ? parseRuns(cell.rich_runs) : null;
          // Trust the authoritative cell type, not the JS runtime type of the
          // value — numbers can arrive as numeric strings (PATCH sends strings,
          // some round-trips keep them), and a number must stay right-aligned
          // regardless of how its value happens to be serialized.
          const isNumber = cell.data_type === "number" || typeof value === "number";
          const isBool = cell.data_type === "boolean" || typeof value === "boolean";
          // Dates/times are stored as strings but align right by default
          // (Excel/WPS parity), same as numbers.
          const isDateTime =
            cell.data_type === "date" ||
            fmt?.number_format === "date" ||
            fmt?.number_format === "time";
          // Booleans always render centered (Excel/WPS parity). We can't
          // distinguish "default left" from a user-set left, so type-based
          // alignment wins for booleans; user can still pick center/right
          // explicitly via the toolbar to keep that choice.
          // Error values (#N/A, #DIV/0!, …) default to CENTER like Excel/WPS,
          // but an explicit h_align still wins.
          const isError = typeof value === "string" && ERROR_VALUES.has(value);
          const align: "left" | "center" | "right" = isBool
            ? "center"
            : (fmt?.h_align ??
                (isNumber || isDateTime ? "right" : isError ? "center" : "left"));

          const padding = 4;
          // Header-row cells in the filter band reserve space on the right so
          // their value stays visible to the LEFT of the dropdown triangle.
          const reserveArrow =
            filterHeader != null &&
            r + 1 === filterHeader.row &&
            c + 1 >= filterHeader.startCol &&
            c + 1 <= filterHeader.endCol;
          const ARROW_W = 18;
          // Reserve the CF icon's gutter so the value text doesn't overlap it.
          const innerLeft = colLeft + padding + cfIconPad;
          const innerRight = colLeft + colW - padding - (reserveArrow ? ARROW_W : 0);
          const innerWidth = colW - padding * 2 - cfIconPad - (reserveArrow ? ARROW_W : 0);
          const textWidth = ctx.measureText(display).width;

          // Excel/WPS: a NUMBER or DATE too wide for its column renders as "####"
          // (filling the cell) instead of overflowing into neighbours — only
          // text overflows. The column width is left unchanged; double-clicking
          // the column border auto-fits it.
          const numericLike = isNumber || isDateTime;
          let renderText = display;
          if (numericLike && !wrap && textWidth > innerWidth) {
            const hashW = ctx.measureText("#").width || fontSize * 0.6;
            const count = Math.max(1, Math.floor(innerWidth / hashW));
            renderText = "#".repeat(count);
          }

          // Excel-style overflow: when wrap=off and text doesn't fit, extend
          // into empty adjacent cells. The overflow probe is bounded to the
          // CURRENT quadrant (cS..cE) so frozen-area text doesn't bleed past
          // the freeze boundary. A neighbor BLOCKS overflow when it has any
          // of: a value, a non-default fill_color, or a CF bg — otherwise
          // overflowing text would visually overlap painted neighbor fills.
          const neighborBlocks = (rr: number, cc: number): boolean => {
            const n = cellMap.get(`${rr}:${cc}`);
            if (n) {
              const v = n.value ?? n.computed_value;
              if (v !== null && v !== undefined && v !== "") return true;
              const f = n.format?.fill_color;
              if (f && f !== "#FFFFFF") return true;
            }
            const ncf = cfOverlays?.get(cfCellKey(rr, cc));
            if (ncf?.bg) return true;
            return false;
          };
          let drawLeft = innerLeft;
          let drawRight = innerRight;
          // Excel-style overflow into empty neighbours, guarded on both sides:
          //   • overflowMode must be explicit "overflow" — "truncate"/"wrap"
          //     keep text in the cell (the ctx.clip() below handles clipping).
          //   • Filter-header cells reserve right-padding for the dropdown
          //     triangle, so they must never spill past that bound.
          if (
            overflowMode === "overflow" &&
            !reserveArrow &&
            !numericLike && // numbers/dates show "####", never overflow
            textWidth > innerWidth
          ) {
            if (align === "left") {
              let cc = c + 1;
              let avail = innerWidth;
              while (cc <= cE && avail < textWidth + padding) {
                if (neighborBlocks(r + 1, cc + 1)) break;
                avail += colWidths[cc];
                drawRight = colLeftOffsets[cc] + colWidths[cc] - padding;
                cc++;
              }
            } else if (align === "right") {
              let cc = c - 1;
              let avail = innerWidth;
              while (cc >= cS && avail < textWidth + padding) {
                if (neighborBlocks(r + 1, cc + 1)) break;
                avail += colWidths[cc];
                drawLeft = colLeftOffsets[cc] + padding;
                cc--;
              }
            }
          }

          ctx.save();
          ctx.beginPath();
          ctx.rect(drawLeft, rowTop, drawRight - drawLeft, rowH);
          ctx.clip();

          const valign = fmt?.v_align ?? "middle";
          let baselineY: number;
          if (valign === "top") baselineY = rowTop + fontSize + 1;
          else if (valign === "bottom") baselineY = rowTop + rowH - 3;
          else baselineY = rowTop + (rowH + fontSize) / 2 - 2;

          let textX: number;
          if (align === "center") {
            ctx.textAlign = "center";
            textX = (drawLeft + drawRight) / 2;
          } else if (align === "right") {
            ctx.textAlign = "right";
            textX = drawRight;
          } else {
            ctx.textAlign = "left";
            textX = drawLeft;
          }
          ctx.textBaseline = "alphabetic";

          // Data-validation "Color" cells render their value(s) as colored
          // chips (capsules) instead of plain text — WPS parity. Multi-choice
          // values arrive comma-joined, so each token becomes its own chip.
          const chipRule = dvColorChips?.get(`${r + 1}:${c + 1}`);
          const chipTokens = chipRule
            ? String(value).split(",").map((t) => t.trim()).filter(Boolean)
            : [];
          // Only render pills when at least one token maps to a real option
          // color. A value that doesn't match the current dropdown's options
          // (e.g. left over from a previously-applied dropdown) is shown as
          // plain text — never as an empty/uncolored bordered pill.
          const colorOf = (tok: string): string | null => {
            const i = chipRule!.options.indexOf(tok);
            return i >= 0 && chipRule!.colors[i] ? chipRule!.colors[i] : null;
          };
          const anyColored = chipRule != null && chipTokens.some((t) => colorOf(t) != null);
          if (chipRule && anyColored) {
            const chipH = Math.min(rowH - 4, fontSize + 7);
            const chipY = rowTop + (rowH - chipH) / 2;
            const gap = 4;
            let chipX = colLeft + padding;
            const maxX = colLeft + colW - padding;
            ctx.textAlign = "left";
            ctx.textBaseline = "middle";
            for (const tok of chipTokens) {
              if (chipX >= maxX) break; // cell clip-rect trims partial chips
              const color = colorOf(tok);
              const tw = ctx.measureText(tok).width;
              if (color) {
                const chipW = tw + 14;
                roundRectPath(ctx, chipX, chipY, chipW, chipH, chipH / 2);
                ctx.fillStyle = color;
                ctx.fill();
                ctx.fillStyle = chipTextColor(color);
                ctx.fillText(tok, chipX + 7, chipY + chipH / 2 + 0.5);
                chipX += chipW + gap;
              } else {
                // Uncolored token → plain text, no pill/border.
                ctx.fillStyle = fmt?.text_color ?? "#0d0d0d";
                ctx.fillText(tok, chipX, chipY + chipH / 2 + 0.5);
                chipX += tw + gap + 4;
              }
            }
            ctx.textBaseline = "alphabetic";
          } else if (wrap) {
            // Word-wrap by available width (mirrors `whiteSpace: pre-wrap` in
            // the prior DOM Cell.tsx). Shared with the row-height auto-fit so
            // the painted line count and the row growth always agree.
            const maxWidth = drawRight - drawLeft;
            const lines = wrapTextLines(display, maxWidth, (s) => ctx.measureText(s).width);
            const lineH = fontSize * 1.2;
            let ly = baselineY - ((lines.length - 1) * lineH) / 2;
            for (const line of lines) {
              ctx.fillText(line, textX, ly);
              ly += lineH;
            }
          } else if (richRuns) {
            // Per-run text: measure each segment in its own font, lay them out
            // left→right, anchor by the cell's alignment, and hand-draw
            // underline/strike (canvas fillText ignores text-decoration).
            const widths = richRuns.map((run) => {
              ctx.font = runCanvasFont(run, fmt, fmt?.font_family ?? DEFAULT_CELL_FONT_FAMILY);
              return ctx.measureText(run.text).width;
            });
            const total = widths.reduce((a, b) => a + b, 0);
            let x =
              align === "center"
                ? (drawLeft + drawRight) / 2 - total / 2
                : align === "right"
                  ? drawRight - total
                  : drawLeft;
            ctx.textAlign = "left";
            richRuns.forEach((run: RichRun, i) => {
              const st = runStyle(run, fmt);
              ctx.font = runCanvasFont(run, fmt, fmt?.font_family ?? DEFAULT_CELL_FONT_FAMILY);
              ctx.fillStyle = st.color ?? fmt?.text_color ?? "#000000";
              ctx.fillText(run.text, x, baselineY);
              const w = widths[i];
              if (st.underline || st.strikethrough) {
                ctx.save();
                ctx.strokeStyle = ctx.fillStyle;
                ctx.lineWidth = Math.max(1, Math.round(st.fontSize / 14));
                if (st.underline) {
                  const uy = Math.round(baselineY + 1.5) + 0.5;
                  ctx.beginPath();
                  ctx.moveTo(x, uy);
                  ctx.lineTo(x + w, uy);
                  ctx.stroke();
                }
                if (st.strikethrough) {
                  const sy = Math.round(baselineY - st.fontSize * 0.32) + 0.5;
                  ctx.beginPath();
                  ctx.moveTo(x, sy);
                  ctx.lineTo(x + w, sy);
                  ctx.stroke();
                }
                ctx.restore();
              }
              x += w;
            });
          } else {
            ctx.fillText(renderText, textX, baselineY);
          }

          if (fmt?.underline || fmt?.strikethrough) {
            const tw = Math.min(textWidth, drawRight - drawLeft);
            let lineX: number;
            if (align === "center") lineX = textX - tw / 2;
            else if (align === "right") lineX = textX - tw;
            else lineX = textX;
            ctx.strokeStyle = fmt.text_color ?? "#000000";
            ctx.lineWidth = 1;
            ctx.setLineDash([]);
            if (fmt.underline) {
              const uy = baselineY + 2;
              ctx.beginPath();
              ctx.moveTo(lineX, uy);
              ctx.lineTo(lineX + tw, uy);
              ctx.stroke();
            }
            if (fmt.strikethrough) {
              const sy = baselineY - fontSize / 3;
              ctx.beginPath();
              ctx.moveTo(lineX, sy);
              ctx.lineTo(lineX + tw, sy);
              ctx.stroke();
            }
          }

          ctx.restore();
        }
      }

      // ── Pass 5: merged ranges — paint each as one spanning cell ─────────
      // Overpaints the merged area: fill (covers internal gridlines + the
      // now-empty non-anchor cells), redraw the outer border, then draw the
      // top-left cell's value spanning the whole region (centred by default,
      // matching "Merge & Center").
      if (merges && merges.length) {
        for (const m of merges) {
          const mr1 = m.top_row - 1;
          const mr2 = m.bottom_row - 1;
          const mc1 = m.left_col - 1;
          const mc2 = m.right_col - 1;
          if (mr2 < rS || mr1 > rE || mc2 < cS || mc1 > cE) continue;
          const mx = colLeftOffsets[mc1];
          const my = rowTopOffsets[mr1];
          let mw = 0;
          for (let c = mc1; c <= mc2; c++) mw += colWidths[c] ?? 0;
          let mh = 0;
          for (let r = mr1; r <= mr2; r++) mh += rowHeights[r] ?? 0;

          const tl = cellMap.get(`${m.top_row}:${m.left_col}`);
          const tlFmt = tl?.format ?? null;
          const fill =
            tlFmt?.fill_color && tlFmt.fill_color !== "#FFFFFF"
              ? tlFmt.fill_color
              : eyeProtect
                ? "#c7edcc"
                : "#ffffff";
          ctx.fillStyle = fill;
          ctx.fillRect(mx, my, mw, mh);

          if (showGridlines) {
            ctx.strokeStyle = TOKENS.borderGrid;
            ctx.lineWidth = 1;
            ctx.setLineDash([]);
            ctx.strokeRect(Math.round(mx) + 0.5, Math.round(my) + 0.5, mw - 1, mh - 1);
          }

          const value = tl?.computed_value ?? tl?.value;
          if (value !== null && value !== undefined && value !== "") {
            const fontSize = tlFmt?.font_size ?? 11;
            const fontFamily = tlFmt?.font_family ?? "宋体";
            let fontStr = "";
            if (tlFmt?.italic) fontStr += "italic ";
            if (tlFmt?.bold) fontStr += "bold ";
            fontStr += `${fontSize}px "${fontFamily}", -apple-system, sans-serif`;
            ctx.font = fontStr;
            ctx.fillStyle = tlFmt?.text_color ?? "#000000";
            const display = formatCellValue(
              value,
              tlFmt?.number_format,
              tlFmt?.number_format_pattern,
            );
            const tlIsDateTime =
              tl?.data_type === "date" ||
              tlFmt?.number_format === "date" ||
              tlFmt?.number_format === "time";
            // Merged-cell text defaults to LEFT (matches non-merged cells and
            // WPS reference). merge_center applies an explicit `h_align:
            // "center"` via the page handler so it still renders centered;
            // only the unset-alignment case hits this fallback.
            const align: "left" | "center" | "right" =
              tlFmt?.h_align ??
              (typeof value === "number" || tlIsDateTime ? "right" : "left");
            const valign = tlFmt?.v_align ?? "middle";
            const baselineY =
              valign === "top"
                ? my + fontSize + 2
                : valign === "bottom"
                  ? my + mh - 3
                  : my + (mh + fontSize) / 2 - 2;
            const pad = 4;
            ctx.textBaseline = "alphabetic";
            let textX: number;
            if (align === "right") {
              ctx.textAlign = "right";
              textX = mx + mw - pad;
            } else if (align === "left") {
              ctx.textAlign = "left";
              textX = mx + pad;
            } else {
              ctx.textAlign = "center";
              textX = mx + mw / 2;
            }
            ctx.save();
            ctx.beginPath();
            ctx.rect(mx, my, mw, mh);
            ctx.clip();
            // Merged cells must honour wrap (toolbar) AND explicit `\n` line
            // breaks. Without wrap, just split on `\n`. With wrap, run each
            // `\n`-separated paragraph through wrapTextLines so long values
            // break at spaces within the merged cell width (matches the
            // non-merged cell render path and produces the WPS-style wrap).
            const tlOverflowMode = resolveOverflowMode(
              tlFmt?.text_overflow,
              tlFmt?.wrap,
            );
            const tlWrap = tlOverflowMode === "wrap";
            const maxTextWidth = mw - pad * 2;
            let mergedRenderLines: string[];
            if (tlWrap) {
              // WRAP mode: collapse any `\n` (the Merge Content separator)
              // into spaces so the joined values read as ONE paragraph that
              // word-wraps at the merged cell's width — "sgrw\neger\nrwgw"
              // becomes "sgrw eger rwgw" and breaks on spaces, not on the
              // original cell boundaries. This is the "comes in same line"
              // behaviour the WPS reference shows on Wrap.
              const flat = String(display).replace(/\n+/g, " ");
              mergedRenderLines = wrapTextLines(
                flat,
                maxTextWidth,
                (s) => ctx.measureText(s).width,
              );
            } else {
              // NO-WRAP: keep the values stacked (each `\n` part on its own
              // line). The merged cell's clip rect naturally hides lines that
              // don't fit vertically — looks like "only first column visible"
              // when the merge spans fewer rows than there are values.
              mergedRenderLines = String(display).split("\n");
            }
            if (mergedRenderLines.length === 1) {
              ctx.fillText(mergedRenderLines[0], textX, baselineY);
            } else {
              const lineH = fontSize * 1.2;
              const totalH = (mergedRenderLines.length - 1) * lineH;
              const startY =
                valign === "top"
                  ? baselineY
                  : valign === "bottom"
                    ? baselineY - totalH
                    : baselineY - totalH / 2;
              for (let i = 0; i < mergedRenderLines.length; i++) {
                ctx.fillText(mergedRenderLines[i], textX, startY + i * lineH);
              }
            }
            ctx.restore();
          }
        }
      }
    };

    // ── Render quadrants ────────────────────────────────────────────────────
    // Each quadrant: save, identity-transform, clip to its viewport rect,
    // apply quadrant translate, paint, restore. Skipped if the quadrant has
    // zero area (no freeze on one axis, or no scrollable region).
    const hasFrozenRows = frozenRows > 0 && frozenRowsHeight > 0;
    const hasFrozenCols = frozenCols > 0 && frozenColsWidth > 0;
    const hasScrollRows = startRow <= endRow;
    const hasScrollCols = startCol <= endCol;

    const paintQuadrant = (
      clipX: number,
      clipY: number,
      clipW: number,
      clipH: number,
      translateX: number,
      translateY: number,
      rS: number,
      rE: number,
      cS: number,
      cE: number,
    ) => {
      if (clipW <= 0 || clipH <= 0) return;
      if (rS > rE || cS > cE) return;
      ctx.save();
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.beginPath();
      ctx.rect(clipX, clipY, clipW, clipH);
      ctx.clip();
      ctx.translate(translateX, translateY);
      paintCellsInRange(rS, rE, cS, cE, translateX, translateY);
      ctx.restore();
    };

    // BR — scrollable rows × scrollable cols (the common case; the ONLY
    // quadrant when there are no frozen panes).
    if (hasScrollRows && hasScrollCols) {
      paintQuadrant(
        frozenColsWidth,
        frozenRowsHeight,
        w - frozenColsWidth,
        h - frozenRowsHeight,
        -scrollLeft,
        -scrollTop,
        Math.max(frozenRows, startRow),
        endRow,
        Math.max(frozenCols, startCol),
        endCol,
      );
    }

    // TR — frozen rows × scrollable cols
    if (hasFrozenRows && hasScrollCols) {
      paintQuadrant(
        frozenColsWidth,
        0,
        w - frozenColsWidth,
        frozenRowsHeight,
        -scrollLeft,
        0,
        0,
        frozenRows - 1,
        Math.max(frozenCols, startCol),
        endCol,
      );
    }

    // BL — scrollable rows × frozen cols
    if (hasFrozenCols && hasScrollRows) {
      paintQuadrant(
        0,
        frozenRowsHeight,
        frozenColsWidth,
        h - frozenRowsHeight,
        0,
        -scrollTop,
        Math.max(frozenRows, startRow),
        endRow,
        0,
        frozenCols - 1,
      );
    }

    // TL — frozen corner. Painted LAST so it sits on top of any spill from
    // adjacent quadrants (shouldn't happen given clipping, but cheap safety).
    if (hasFrozenRows && hasFrozenCols) {
      paintQuadrant(
        0,
        0,
        frozenColsWidth,
        frozenRowsHeight,
        0,
        0,
        0,
        frozenRows - 1,
        0,
        frozenCols - 1,
      );
    }

    // ── Pass 5: focused-cell outline (single-cell selection only) ───────────
    // Drawn in whichever quadrant contains the selected cell so it doesn't
    // bleed across the freeze boundary.
    if (!isMultiSelection && !isEditing) {
      const r = selectedRow - 1;
      const c = selectedCol - 1;
      if (r >= 0 && r < rowCount && c >= 0 && c < colCount) {
        const rowInFrozen = r < frozenRows;
        const colInFrozen = c < frozenCols;
        const clipX = colInFrozen ? 0 : frozenColsWidth;
        const clipY = rowInFrozen ? 0 : frozenRowsHeight;
        const clipW = colInFrozen ? frozenColsWidth : w - frozenColsWidth;
        const clipH = rowInFrozen ? frozenRowsHeight : h - frozenRowsHeight;
        const tx = colInFrozen ? 0 : -scrollLeft;
        const ty = rowInFrozen ? 0 : -scrollTop;
        if (clipW > 0 && clipH > 0) {
          ctx.save();
          ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
          ctx.beginPath();
          ctx.rect(clipX, clipY, clipW, clipH);
          ctx.clip();
          ctx.translate(tx, ty);
          const x = colLeftOffsets[c];
          const y = rowTopOffsets[r];
          ctx.strokeStyle = TOKENS.sheetsGreen;
          ctx.lineWidth = 2;
          ctx.setLineDash([]);
          // Inset the ring 2px so the cell's OWN edge border (Pass 3) stays
          // visible underneath the selection — otherwise an applied border
          // looks like "nothing happened" until you click away.
          ctx.strokeRect(x + 2, y + 2, colWidths[c] - 4, rowHeights[r] - 4);
          ctx.restore();
        }
      }
    }
  }, [
    size,
    paintTick,
    cellMap,
    colWidths,
    rowHeights,
    colLeftOffsets,
    rowTopOffsets,
    totalWidth,
    totalHeight,
    cfOverlays,
    checkboxCells,
    merges,
    dvColorChips,
    selectedRow,
    selectedCol,
    isMultiSelection,
    isEditing,
    rowCount,
    colCount,
    frozenRows,
    frozenCols,
    frozenRowsHeight,
    frozenColsWidth,
    showGridlines,
    interlacedColor,
    zoom,
    eyeProtect,
    highlightColor,
    highlightRow,
    highlightCol,
    searchHighlights,
    searchActiveKey,
    // Used inside the paint pass for the filter-header row highlight band.
    filterHeader,
  ]);

  // ── Hit testing ─────────────────────────────────────────────────────────────
  // Quadrant-aware: a click in the frozen-rows band maps to a frozen row index
  // regardless of scrollTop; same for frozen-cols. Outside the frozen bands
  // the scroll offset is added back to translate to cell-area coords.
  const cellAtPoint = useCallback(
    (clientX: number, clientY: number): { row: number; col: number } | null => {
      const canvas = canvasRef.current;
      if (!canvas) return null;
      const rect = canvas.getBoundingClientRect();
      // Canvas-local SCREEN pixel position. Convert to WORLD coords using the
      // zoom factor, because the canvas itself is rendered in inflated world
      // coords and CSS-scaled by the outer wrapper.
      const zf = (zoom || 100) / 100;
      const canvasX = (clientX - rect.left) / zf;
      const canvasY = (clientY - rect.top) / zf;
      if (canvasX < 0 || canvasY < 0) return null;
      if (canvasX > size.width / zf || canvasY > size.height / zf) return null;

      // X → cell-area x. Frozen band uses canvasX directly (no scroll).
      // Scrollable band uses (canvasX - frozenColsWidth) + frozenColsWidth + scrollLeft
      //                    = canvasX + scrollLeft.
      const scrollLeft = scrollPosRef.current.scrollLeft / zf;
      const scrollTop = scrollPosRef.current.scrollTop / zf;
      const inFrozenCols = canvasX < frozenColsWidth;
      const localX = inFrozenCols ? canvasX : canvasX + scrollLeft;
      const inFrozenRows = canvasY < frozenRowsHeight;
      const localY = inFrozenRows ? canvasY : canvasY + scrollTop;

      if (localX < 0 || localY < 0) return null;
      if (localX > totalWidth || localY > totalHeight) return null;
      const cIdx = findIndexAtPos(colLeftOffsets, localX);
      const rIdx = findIndexAtPos(rowTopOffsets, localY);
      return { row: rIdx + 1, col: cIdx + 1 };
    },
    [size, colLeftOffsets, rowTopOffsets, totalWidth, totalHeight, frozenRowsHeight, frozenColsWidth, zoom],
  );

  const handleMouseDown = useCallback(
    (e: React.MouseEvent) => {
      const hit = cellAtPoint(e.clientX, e.clientY);
      if (!hit) return;
      onCellMouseDown?.(hit.row, hit.col, e);
    },
    [cellAtPoint, onCellMouseDown],
  );

  // Last-hit cell guard: React's onMouseMove fires per pixel. The parent's
  // onCellMouseEnter triggers onExtendSelection / setFillTarget, which would
  // set state on every pixel during a drag — redundant since the result only
  // changes when the hit cell changes. Mirror native `mouseenter` semantics
  // by only forwarding when (row, col) actually moved to a new cell.
  const lastHitRef = useRef<{ row: number; col: number } | null>(null);
  const handleMouseMove = useCallback(
    (e: React.MouseEvent) => {
      const hit = cellAtPoint(e.clientX, e.clientY);
      if (!hit) return;
      const prev = lastHitRef.current;
      if (prev && prev.row === hit.row && prev.col === hit.col) return;
      lastHitRef.current = hit;
      onCellMouseEnter?.(hit.row, hit.col);
    },
    [cellAtPoint, onCellMouseEnter],
  );

  // NOTE: we do NOT attach `onClick` to the wrapper. The cell is already
  // selected on mousedown via `onCellMouseDown` → `handleCellMouseDown`. If we
  // ALSO listened to click here, the synthesized click that fires after a
  // multi-cell drag (because mousedown + mouseup hit the same wrapper) would
  // call `onCellClick(finalRow, finalCol)` and collapse the selection to one
  // cell. The original DOM-per-cell layout dodged this because mousedown and
  // mouseup landed on different `<div>`s, so the browser never fired click.

  const handleDblClick = useCallback(
    (e: React.MouseEvent) => {
      const hit = cellAtPoint(e.clientX, e.clientY);
      if (!hit) return;
      onCellDoubleClick(hit.row, hit.col);
    },
    [cellAtPoint, onCellDoubleClick],
  );

  const handleContextMenu = useCallback(
    (e: React.MouseEvent) => {
      const hit = cellAtPoint(e.clientX, e.clientY);
      if (!hit) return;
      onCellContextMenu?.(hit.row, hit.col, e);
    },
    [cellAtPoint, onCellContextMenu],
  );

  // Wrapper is absolute-positioned at the current scroll position so the
  // canvas tracks the viewport while overlays continue to live in cell-area
  // coordinates. Falls back to full-container size on the first frame (before
  // the layoutEffect has run to sync the scroller's clientWidth/Height) so the
  // first click after mount can never miss the canvas. `userSelect: none` +
  // preventDefault on dragstart kill the browser's native text-drag gesture
  // which would otherwise swallow mousedown during multi-cell drag-select.
  // CSS-zoom-aware sizing: the outer CellGrid wrapper has `zoom: zoomFactor`
  // applied, so the canvas inside is rendered at world coords (1/zoomFactor
  // of the visual viewport) and then CSS-scaled back down to fill the screen.
  const zoomFactorRender = (zoom || 100) / 100;
  const w = (size.width || 4000) / zoomFactorRender;
  const h = (size.height || 4000) / zoomFactorRender;
  // Wrapper reads scroll from the ref (not state) so it re-positions on each
  // render — and renders are now rAF-throttled via paintTick.
  void paintTick; // tie render to the throttled paint signal
  const spLeft = scrollPosRef.current.scrollLeft / zoomFactorRender;
  const spTop = scrollPosRef.current.scrollTop / zoomFactorRender;
  return (
    <div
      ref={wrapperRef}
      style={{
        position: "absolute",
        top: spTop,
        left: spLeft,
        width: w,
        height: h,
        zIndex: 0,
        cursor: "cell",
        userSelect: "none",
        WebkitUserSelect: "none",
        touchAction: "none",
      }}
      onMouseDown={handleMouseDown}
      onMouseMove={handleMouseMove}
      onDoubleClick={handleDblClick}
      onContextMenu={handleContextMenu}
      onDragStart={(e) => e.preventDefault()}
    >
      <canvas
        ref={canvasRef}
        style={{ width: w, height: h, display: "block", pointerEvents: "none" }}
      />
    </div>
  );
}

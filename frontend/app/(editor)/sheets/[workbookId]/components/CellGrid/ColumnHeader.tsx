"use client";

// Adapted from rl_ms_excel_scratch/components/spreadsheet/ColumnHeader —
// dedicated per-column resize handle on the right edge for reliable grabbing.
// Adds:
//   - Click column letter → select entire column (via onSelectColumn)
//   - Click corner cell    → select entire sheet  (via onSelectAll)
//   - Hover column         → show ··· kebab; click → onOpenColumnMenu

import { useRef, useCallback, useEffect, useState } from "react";
import { colIndexToLetter } from "../../types";

interface ColumnHeaderProps {
  colCount: number;
  colWidths: number[];          // per-column widths, length === colCount
  rowHeaderWidth: number;
  colHeaderHeight?: number;
  selectedCol?: number;         // 1-based
  /** Number of frozen columns from the left — each frozen col cell becomes
   *  position:sticky so it pins next to the row header during horizontal scroll. */
  frozenCols?: number;
  /** Leading columns clipped by "Freeze First Column" (rendered as nothing — no
   *  label, no resize/expander) so the leftmost visible column looks like the
   *  first one. 0 = none. */
  clippedCols?: number;
  onResizeCol: (colIndex: number, newWidth: number) => void;
  onResizePreview?: (colIndex: number, newWidth: number | null) => void;
  /** Click on the column letter — select the entire column. */
  onSelectColumn?: (colIndex: number) => void;
  /** Shift-click or drag onto a column — extend the column selection (range). */
  onExtendColumn?: (colIndex: number) => void;
  /** Click on the corner cell — select the whole sheet. */
  onSelectAll?: () => void;
  /** Click on the ··· kebab — caller opens HeaderActionMenu at `rect`. */
  onOpenColumnMenu?: (colIndex: number, rect: DOMRect) => void;
  /** When false, the ··· quick-action kebab is suppressed (footer toggle). */
  showQuickActions?: boolean;
  /** The currently-selected contiguous WHOLE-column range (anchor→focus spans
   *  every row). null when the selection isn't full columns — drag-reorder is
   *  only armed when a whole-column block is selected. */
  selectedColRange?: { start: number; end: number } | null;
  /** Drag-reorder: move columns [srcStart, srcEnd] to sit before `dest`. */
  onMoveColumns?: (srcStart: number, srcEnd: number, dest: number) => void;
}

const MIN_COL_W = 20;
const MAX_COL_W = 1000;

// Green drop-indicator line shown at the destination boundary during a
// drag-reorder of selected columns.
const DROP_LINE_STYLE: React.CSSProperties = {
  position: "absolute",
  left: -1,
  top: 0,
  width: 2,
  height: "100%",
  background: "#1AB17C",
  zIndex: 25,
  pointerEvents: "none",
};

export function ColumnHeader({
  colCount,
  colWidths,
  rowHeaderWidth,
  colHeaderHeight = 17,
  selectedCol,
  frozenCols = 0,
  clippedCols = 0,
  onResizeCol,
  onResizePreview,
  onSelectColumn,
  onExtendColumn,
  onSelectAll,
  onOpenColumnMenu,
  showQuickActions = true,
  selectedColRange,
  onMoveColumns,
}: ColumnHeaderProps) {
  const resizingRef = useRef(false);
  const [hoveredCol, setHoveredCol] = useState<number | null>(null);
  // True while dragging across column labels (range select).
  const draggingRef = useRef(false);
  // Drag-reorder state: srcStart/srcEnd = block being moved, dest = column it
  // will be inserted BEFORE (drop-indicator line sits at dest's left edge).
  const [moveDrag, setMoveDrag] = useState<
    { srcStart: number; srcEnd: number; dest: number } | null
  >(null);

  const startMoveDrag = useCallback(
    (srcStart: number, srcEnd: number) => {
      setMoveDrag({ srcStart, srcEnd, dest: srcStart });
      document.body.style.cursor = "grabbing";
      const onMove = (ev: MouseEvent) => {
        const el = document.elementFromPoint(ev.clientX, ev.clientY) as HTMLElement | null;
        const cell = el?.closest?.("[data-col-index]") as HTMLElement | null;
        if (!cell) return;
        const over = Number(cell.dataset.colIndex);
        const rect = cell.getBoundingClientRect();
        const dest = ev.clientX - rect.left < rect.width / 2 ? over : over + 1;
        setMoveDrag((prev) => (prev ? { ...prev, dest } : prev));
      };
      const onUp = () => {
        document.removeEventListener("mousemove", onMove);
        document.removeEventListener("mouseup", onUp);
        document.body.style.cursor = "";
        setMoveDrag((cur) => {
          if (cur) onMoveColumns?.(cur.srcStart, cur.srcEnd, cur.dest);
          return null;
        });
      };
      document.addEventListener("mousemove", onMove);
      document.addEventListener("mouseup", onUp);
    },
    [onMoveColumns],
  );
  useEffect(() => {
    const up = () => { draggingRef.current = false; };
    window.addEventListener("mouseup", up);
    return () => window.removeEventListener("mouseup", up);
  }, []);

  // Cumulative left offset for each frozen column label so they butt against
  // the row-header gutter (mirrors the data-side sticky math in CellGrid).
  // colLeftOffsets[i] is the sum of widths of all columns BEFORE col i.
  const colLeftOffsets: number[] = [];
  let acc = 0;
  for (let i = 0; i < frozenCols; i++) {
    colLeftOffsets.push(acc);
    acc += colWidths[i] ?? 0;
  }

  const handleResizeStart = useCallback(
    (e: React.MouseEvent, colIndex1: number, startWidth: number) => {
      e.preventDefault();
      e.stopPropagation();
      resizingRef.current = true;
      const startX = e.clientX;

      const onMove = (ev: MouseEvent) => {
        const delta = ev.clientX - startX;
        const next = Math.max(MIN_COL_W, Math.min(MAX_COL_W, startWidth + delta));
        onResizePreview?.(colIndex1, next);
      };
      const onUp = (ev: MouseEvent) => {
        document.removeEventListener("mousemove", onMove);
        document.removeEventListener("mouseup", onUp);
        resizingRef.current = false;
        const delta = ev.clientX - startX;
        const next = Math.max(MIN_COL_W, Math.min(MAX_COL_W, startWidth + delta));
        onResizePreview?.(colIndex1, null);
        onResizeCol(colIndex1, next);
      };
      document.addEventListener("mousemove", onMove);
      document.addEventListener("mouseup", onUp);
    },
    [onResizeCol, onResizePreview],
  );

  return (
    <div
      // z-20 (above the row-header gutter's z-10): when a top row is frozen and
      // the sheet is scrolled, the gutter's NON-frozen row labels scroll up into
      // the column-header band. Equal z + later DOM order made them paint OVER
      // the header (ghost "2" above the pinned "1"). Lifting the header above the
      // gutter keeps its opaque corner/labels covering those scrolled rows.
      className="flex shrink-0 bg-white border-b border-wps-border-grid select-none sticky top-0 z-20"
      style={{ height: colHeaderHeight }}
    >
      {/* Corner cell — clicking selects the whole sheet (Ctrl+A equivalent). */}
      <div
        className="shrink-0 border-r border-wps-border-grid bg-white cursor-pointer hover:bg-gray-100"
        style={{ width: rowHeaderWidth, minWidth: rowHeaderWidth }}
        onClick={() => onSelectAll?.()}
        title="Select all"
      />
      {/* Column labels */}
      {Array.from({ length: colCount }, (_, i) => {
        const colIdx = i + 1;
        // Clipped-by-freeze columns render as nothing (they're zero-width and
        // scrolled out of reach) — skip the label, kebab, and expander entirely.
        if (colIdx <= clippedCols) return null;
        const isSelected = selectedCol === colIdx;
        const isHovered = hoveredCol === colIdx;
        const w = colWidths[i];
        const isFrozen = colIdx <= frozenCols;
        // When width is 0 the column is fully collapsed (WPS hide-column
        // parity): drop the right border so it superimposes with the
        // neighbour's left edge instead of stacking into two visible lines.
        // The letter itself is conditionally omitted below, so we keep
        // overflow visible so the double-arrow expander can sit on the
        // boundary.
        const isCollapsed = w <= 0;
        const cellStyle: React.CSSProperties = {
          width: w,
          minWidth: w,
          height: colHeaderHeight,
          backgroundColor: isSelected ? undefined : "#fff",
          boxShadow: isSelected ? "inset 0 -2px 0 #1AB17C" : undefined,
          ...(isCollapsed ? { borderRight: "none" } : null),
        };
        if (isFrozen) {
          // Pin each frozen-col label so it stays beside the row-header gutter
          // during horizontal scroll. left = gutter width + cumulative widths.
          cellStyle.position = "sticky";
          cellStyle.left = rowHeaderWidth + (colLeftOffsets[i] ?? 0);
          cellStyle.zIndex = 11;
        }
        const inMoveBlock =
          !!selectedColRange &&
          colIdx >= selectedColRange.start &&
          colIdx <= selectedColRange.end;
        const isDimmed =
          !!moveDrag && colIdx >= moveDrag.srcStart && colIdx <= moveDrag.srcEnd;
        return (
          <div
            key={colIdx}
            data-col-index={colIdx}
            className={[
              "relative shrink-0 flex items-center justify-center border-r border-wps-border-grid text-[11px] font-medium transition-colors overflow-visible",
              // A selected whole-column block is grab-draggable to reorder.
              inMoveBlock && onMoveColumns ? "cursor-grab" : "cursor-pointer",
              isSelected
                ? "bg-wps-selected-cell text-wps-text-primary font-semibold"
                : "text-wps-text-secondary hover:bg-gray-200",
            ].join(" ")}
            style={{ ...cellStyle, opacity: isDimmed ? 0.4 : cellStyle.opacity }}
            title={colIndexToLetter(colIdx)}
            onMouseEnter={() => {
              setHoveredCol(colIdx);
              if (draggingRef.current) onExtendColumn?.(colIdx);
            }}
            onMouseLeave={() => setHoveredCol((c) => (c === colIdx ? null : c))}
            onMouseDown={(e) => {
              // Ignore if the resize handle / kebab caught it.
              const target = e.target as HTMLElement;
              if (target.dataset.cellHeaderRole) return;
              if (e.button !== 0) return;
              // Mousedown inside a selected whole-column block → start a
              // drag-reorder of that block (not a re-select).
              if (!e.shiftKey && inMoveBlock && onMoveColumns) {
                e.preventDefault();
                startMoveDrag(selectedColRange!.start, selectedColRange!.end);
                return;
              }
              if (e.shiftKey) {
                onExtendColumn?.(colIdx);
              } else {
                onSelectColumn?.(colIdx);
                draggingRef.current = true;
              }
            }}
            onContextMenu={(e) => {
              // Right-click on the column letter opens the SAME menu as the ···
              // kebab, anchored at the cursor (WPS parity).
              if (!onOpenColumnMenu) return;
              e.preventDefault();
              e.stopPropagation();
              onSelectColumn?.(colIdx);
              const rect = new DOMRect(e.clientX, e.clientY, 0, 0);
              onOpenColumnMenu(colIdx, rect);
            }}
          >
            {!isCollapsed && colIndexToLetter(colIdx)}
            {/* Drag-reorder drop indicator — green vertical line at the leading
                edge of the destination column (or trailing edge of the last). */}
            {moveDrag && moveDrag.dest === colIdx && (
              <div style={DROP_LINE_STYLE} />
            )}
            {moveDrag && moveDrag.dest === colCount + 1 && colIdx === colCount && (
              <div style={{ ...DROP_LINE_STYLE, left: "auto", right: -1 }} />
            )}
            {/* ··· hover kebab — sits in the right-half of the cell, fades in. */}
            {showQuickActions && (isHovered || isSelected) && onOpenColumnMenu && w >= 30 && (
              <button
                type="button"
                data-cell-header-role="kebab"
                onClick={(e) => {
                  e.stopPropagation();
                  const rect = (e.currentTarget as HTMLElement).getBoundingClientRect();
                  onOpenColumnMenu(colIdx, rect);
                }}
                title="Column menu"
                style={{
                  position: "absolute",
                  right: 2,
                  top: "50%",
                  transform: "translateY(-50%)",
                  width: 14,
                  height: 14,
                  borderRadius: 2,
                  display: "inline-flex",
                  alignItems: "center",
                  justifyContent: "center",
                  background: "rgba(13,13,13,0.06)",
                  color: "#1f2329",
                  fontSize: 12,
                  lineHeight: 1,
                  cursor: "pointer",
                  zIndex: 21,
                  border: "none",
                }}
              >
                …
              </button>
            )}
            {/* Resize handle — straddles the right border of this column.
                For collapsed columns (w<=0) the handle becomes a visible
                ◀▶ expander so the user can find and grab the boundary;
                double-click restores the WPS default width. */}
            {isCollapsed ? (
              <div
                data-cell-header-role="resize"
                onMouseDown={(e) => handleResizeStart(e, colIdx, w)}
                onDoubleClick={() => onResizeCol(colIdx, 70)}
                title="Drag or double-click to expand"
                style={{
                  position: "absolute",
                  top: 0,
                  right: -7,
                  width: 14,
                  height: "100%",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  cursor: "col-resize",
                  zIndex: 22,
                  color: "#5f6368",
                  pointerEvents: "auto",
                }}
              >
                <svg width={10} height={8} viewBox="0 0 10 8" fill="currentColor">
                  <path d="M0 4 L4 0 L4 8 Z" />
                  <path d="M10 4 L6 0 L6 8 Z" />
                </svg>
              </div>
            ) : (
              <div
                data-cell-header-role="resize"
                onMouseDown={(e) => handleResizeStart(e, colIdx, w)}
                style={{
                  position: "absolute",
                  top: 0,
                  right: -3,
                  width: 6,
                  height: "100%",
                  cursor: "col-resize",
                  zIndex: 20,
                }}
              />
            )}
          </div>
        );
      })}
    </div>
  );
}

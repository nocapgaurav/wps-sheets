"use client";

// Adapted from rl_ms_excel_scratch/components/spreadsheet/RowHeader —
// uses a dedicated per-row resize handle (bottom edge) instead of
// boundary-distance math, which is far more reliable to grab.
// Adds:
//   - Click row number → select entire row (via onSelectRow)
//   - Hover row        → show ··· kebab; click → onOpenRowMenu

import { useRef, useCallback, useEffect, useState } from "react";

interface RowHeaderProps {
  rowCount: number;
  rowHeights: number[];         // per-row heights, length === rowCount
  rowHeaderWidth: number;
  selectedRow?: number;         // 1-based
  /** Number of frozen rows from the top — each frozen row label becomes
   *  position:sticky so it pins below the column header during vertical scroll. */
  frozenRows?: number;
  /** Rows 1..clippedRows are scrolled-off ("Freeze Top Row") — skip their
   *  labels so only the lone visible frozen row shows. */
  clippedRows?: number;
  /** Column header height — used as the sticky `top` baseline so the first
   *  frozen row label sits right under the column header (no overlap). */
  colHeaderHeight?: number;
  onResizeRow: (rowIndex: number, newHeight: number) => void;
  onResizePreview?: (rowIndex: number, newHeight: number | null) => void;
  /** Click on the row number — select the entire row. */
  onSelectRow?: (rowIndex: number) => void;
  /** Shift-click or drag onto a row — extend the row selection to it (range). */
  onExtendRow?: (rowIndex: number) => void;
  /** Click on the ··· kebab — caller opens HeaderActionMenu at `rect`. */
  onOpenRowMenu?: (rowIndex: number, rect: DOMRect) => void;
  /** When false, the ··· quick-action kebab is suppressed (footer toggle). */
  showQuickActions?: boolean;
  /** Currently-selected contiguous WHOLE-row range (spans every column). null
   *  unless full rows are selected — drag-reorder is only then armed. */
  selectedRowRange?: { start: number; end: number } | null;
  /** Drag-reorder: move rows [srcStart, srcEnd] to sit before `dest`. */
  onMoveRows?: (srcStart: number, srcEnd: number, dest: number) => void;
}

const MIN_ROW_H = 12;
const MAX_ROW_H = 400;

// Green drop-indicator line shown at the destination boundary during a
// drag-reorder of selected rows (horizontal — spans the row-header width).
const DROP_LINE_STYLE: React.CSSProperties = {
  position: "absolute",
  top: -1,
  left: 0,
  height: 2,
  width: "100%",
  background: "#1AB17C",
  zIndex: 25,
  pointerEvents: "none",
};

export function RowHeader({
  rowCount,
  rowHeights,
  rowHeaderWidth,
  selectedRow,
  frozenRows = 0,
  clippedRows = 0,
  colHeaderHeight = 17,
  onResizeRow,
  onResizePreview,
  onSelectRow,
  onExtendRow,
  onOpenRowMenu,
  selectedRowRange,
  onMoveRows,
}: RowHeaderProps) {
  const resizingRef = useRef(false);
  const [, setHoveredRow] = useState<number | null>(null);
  // True while the mouse is held down dragging across row labels (range select).
  const draggingRef = useRef(false);
  // Drag-reorder state: srcStart/srcEnd = block being moved, dest = row it will
  // be inserted BEFORE (drop-indicator line sits at dest's top edge).
  const [moveDrag, setMoveDrag] = useState<
    { srcStart: number; srcEnd: number; dest: number } | null
  >(null);

  const startMoveDrag = useCallback(
    (srcStart: number, srcEnd: number) => {
      setMoveDrag({ srcStart, srcEnd, dest: srcStart });
      document.body.style.cursor = "grabbing";
      const onMove = (ev: MouseEvent) => {
        const el = document.elementFromPoint(ev.clientX, ev.clientY) as HTMLElement | null;
        const cell = el?.closest?.("[data-row-index]") as HTMLElement | null;
        if (!cell) return;
        const over = Number(cell.dataset.rowIndex);
        const rect = cell.getBoundingClientRect();
        const dest = ev.clientY - rect.top < rect.height / 2 ? over : over + 1;
        setMoveDrag((prev) => (prev ? { ...prev, dest } : prev));
      };
      const onUp = () => {
        document.removeEventListener("mousemove", onMove);
        document.removeEventListener("mouseup", onUp);
        document.body.style.cursor = "";
        setMoveDrag((cur) => {
          if (cur) onMoveRows?.(cur.srcStart, cur.srcEnd, cur.dest);
          return null;
        });
      };
      document.addEventListener("mousemove", onMove);
      document.addEventListener("mouseup", onUp);
    },
    [onMoveRows],
  );
  useEffect(() => {
    const up = () => { draggingRef.current = false; };
    window.addEventListener("mouseup", up);
    return () => window.removeEventListener("mouseup", up);
  }, []);

  // Cumulative top offset for each frozen row label so they stack right under
  // the column-header bar (mirrors the data-side sticky math in CellGrid).
  // rowTopOffsets[i] is the sum of heights of all rows BEFORE row i.
  const rowTopOffsets: number[] = [];
  let acc = 0;
  for (let i = 0; i < frozenRows; i++) {
    rowTopOffsets.push(acc);
    acc += rowHeights[i] ?? 0;
  }

  const handleResizeStart = useCallback(
    (e: React.MouseEvent, rowIndex1: number, startHeight: number) => {
      e.preventDefault();
      e.stopPropagation();
      resizingRef.current = true;
      const startY = e.clientY;

      const onMove = (ev: MouseEvent) => {
        const delta = ev.clientY - startY;
        const next = Math.max(MIN_ROW_H, Math.min(MAX_ROW_H, startHeight + delta));
        onResizePreview?.(rowIndex1, next);
      };
      const onUp = (ev: MouseEvent) => {
        document.removeEventListener("mousemove", onMove);
        document.removeEventListener("mouseup", onUp);
        resizingRef.current = false;
        const delta = ev.clientY - startY;
        const next = Math.max(MIN_ROW_H, Math.min(MAX_ROW_H, startHeight + delta));
        onResizePreview?.(rowIndex1, null);
        onResizeRow(rowIndex1, next);
      };
      document.addEventListener("mousemove", onMove);
      document.addEventListener("mouseup", onUp);
    },
    [onResizeRow, onResizePreview],
  );

  return (
    <div
      className="flex flex-col shrink-0 sticky left-0 z-10"
      style={{ width: rowHeaderWidth }}
    >
      {Array.from({ length: rowCount }, (_, i) => {
        const rowIdx = i + 1;
        // Rows scrolled off by a "Freeze Top Row" are zero-height — skip them.
        if (rowIdx <= clippedRows) return null;
        const isSelected = selectedRow === rowIdx;
        const h = rowHeights[i];
        const isFrozen = rowIdx <= frozenRows;
        const cellStyle: React.CSSProperties = {
          height: h,
          width: rowHeaderWidth,
          // Active-cell row gets a green right-edge accent (WPS), not a solid
          // fill — a single selected cell must not look like a whole row is
          // selected.
          boxShadow: isSelected ? "inset -2px 0 0 #1AB17C" : undefined,
        };
        if (isFrozen) {
          // Pin each frozen-row label to its corresponding data row's
          // sticky position. z-index above non-frozen labels but below
          // the column-header strip.
          cellStyle.position = "sticky";
          cellStyle.top = colHeaderHeight + (rowTopOffsets[i] ?? 0);
          cellStyle.zIndex = 11;
        }
        const inMoveBlock =
          !!selectedRowRange &&
          rowIdx >= selectedRowRange.start &&
          rowIdx <= selectedRowRange.end;
        const isDimmed =
          !!moveDrag && rowIdx >= moveDrag.srcStart && rowIdx <= moveDrag.srcEnd;
        return (
          <div
            key={rowIdx}
            data-row-index={rowIdx}
            className={[
              "relative flex items-center justify-center border-b border-r border-wps-border-grid text-[11px] font-medium shrink-0 transition-colors overflow-visible",
              inMoveBlock && onMoveRows ? "cursor-grab" : "cursor-pointer",
              isSelected
                ? "bg-wps-selected-cell text-wps-text-primary font-semibold"
                : "bg-wps-bg-grid-header text-wps-text-secondary hover:bg-gray-200",
            ].join(" ")}
            style={{ ...cellStyle, opacity: isDimmed ? 0.4 : cellStyle.opacity }}
            onMouseEnter={() => {
              setHoveredRow(rowIdx);
              // Dragging across labels extends the row range.
              if (draggingRef.current) onExtendRow?.(rowIdx);
            }}
            onMouseLeave={() => setHoveredRow((r) => (r === rowIdx ? null : r))}
            onMouseDown={(e) => {
              const target = e.target as HTMLElement;
              if (target.dataset.cellHeaderRole) return; // kebab / resize handle
              if (e.button !== 0) return; // left-button only
              // Mousedown inside a selected whole-row block → drag-reorder it.
              if (!e.shiftKey && inMoveBlock && onMoveRows) {
                e.preventDefault();
                startMoveDrag(selectedRowRange!.start, selectedRowRange!.end);
                return;
              }
              if (e.shiftKey) {
                // Shift-click → extend the range to this row (keep anchor).
                onExtendRow?.(rowIdx);
              } else {
                onSelectRow?.(rowIdx);
                draggingRef.current = true; // begin drag-select
              }
            }}
            onContextMenu={(e) => {
              // Right-click on the row number opens the SAME menu as the ···
              // kebab, anchored at the cursor (WPS parity). Select the row
              // first so the menu's actions visibly target it.
              if (!onOpenRowMenu) return;
              e.preventDefault();
              e.stopPropagation();
              onSelectRow?.(rowIdx);
              const rect = new DOMRect(e.clientX, e.clientY, 0, 0);
              onOpenRowMenu(rowIdx, rect);
            }}
          >
            {rowIdx}
            {/* Drag-reorder drop indicator — green line at the destination row's
                top edge (or the last row's bottom edge). */}
            {moveDrag && moveDrag.dest === rowIdx && <div style={DROP_LINE_STYLE} />}
            {moveDrag && moveDrag.dest === rowCount + 1 && rowIdx === rowCount && (
              <div style={{ ...DROP_LINE_STYLE, top: "auto", bottom: -1 }} />
            )}
            {/* Resize handle — straddles the bottom border of this row. */}
            <div
              data-cell-header-role="resize"
              onMouseDown={(e) => handleResizeStart(e, rowIdx, h)}
              style={{
                position: "absolute",
                left: 0,
                bottom: -3,
                width: "100%",
                height: 6,
                cursor: "row-resize",
                zIndex: 20,
              }}
            />
          </div>
        );
      })}
    </div>
  );
}

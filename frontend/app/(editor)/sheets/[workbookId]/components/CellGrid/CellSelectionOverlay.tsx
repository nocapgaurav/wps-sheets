"use client";

// FOUNDATION: Adapted from rl_components/excel/components/spreadsheet/SelectionOverlay/SelectionOverlay.tsx

import { useEffect, useRef, useState } from "react";
import type { SelectionRange } from "../../types";
import { TOKENS } from "../../tokens";

interface CellSelectionOverlayProps {
  selection: SelectionRange;
  /** kept for backward-compat but unused when offsets are provided */
  colWidth: number;
  rowHeight: number;
  rowHeaderWidth: number;
  colHeaderHeight: number;
  /** Per-column left offsets (0-indexed, relative to cell area) */
  colLeftOffsets?: number[];
  /** Per-row top offsets (0-indexed, relative to cell area) */
  rowTopOffsets?: number[];
  /** Per-column widths (0-indexed) */
  colWidths?: number[];
  /** Per-row heights (0-indexed) */
  rowHeights?: number[];
  /** Freeze counts — when the selection touches frozen rows/cols the overlay
   *  splits into up to 4 sub-rectangles. The frozen pieces ride the live
   *  scroll position via JS so they stay visually pinned (mirrors the canvas
   *  wrapper's scroll-tracking trick — pure CSS `sticky` doesn't play well
   *  inside the cell area's nested flex layout). */
  frozenRows?: number;
  frozenCols?: number;
  /** Outer scroll container — same ref used by CellCanvas; the overlay reads
   *  its scrollLeft/scrollTop to translate the frozen quadrants. */
  scrollerRef?: React.RefObject<HTMLElement | null>;
  /** CSS `zoom` factor (default 1). Scroll values are reported in zoomed
   *  CSS pixels; we divide by this to get logical pixels matching the cell
   *  geometry. */
  zoomFactor?: number;
}

const BORDER = `2px solid ${TOKENS.sheetsGreen}`;
const FILL = "rgba(26, 177, 124, 0.08)";

export function CellSelectionOverlay({
  selection,
  colWidth,
  rowHeight,
  rowHeaderWidth,
  colHeaderHeight,
  colLeftOffsets,
  rowTopOffsets,
  colWidths,
  rowHeights,
  frozenRows = 0,
  frozenCols = 0,
  scrollerRef,
  zoomFactor = 1,
}: CellSelectionOverlayProps) {
  const minRow = Math.min(selection.anchor.row, selection.focus.row);
  const maxRow = Math.max(selection.anchor.row, selection.focus.row);
  const minCol = Math.min(selection.anchor.col, selection.focus.col);
  const maxCol = Math.max(selection.anchor.col, selection.focus.col);

  // Track live scroll so frozen quadrants can compensate. Only matters when
  // some part of the selection actually sits in the frozen area.
  const [scroll, setScroll] = useState({ left: 0, top: 0 });
  const rafRef = useRef(0);
  useEffect(() => {
    const el = scrollerRef?.current;
    if (!el) return;
    const sync = () => {
      if (rafRef.current) return;
      rafRef.current = requestAnimationFrame(() => {
        rafRef.current = 0;
        setScroll({ left: el.scrollLeft, top: el.scrollTop });
      });
    };
    sync();
    el.addEventListener("scroll", sync, { passive: true });
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      el.removeEventListener("scroll", sync);
    };
  }, [scrollerRef]);

  // For single cell, the Cell component handles its own outline; skip overlay
  if (minRow === maxRow && minCol === maxCol) return null;

  // Geometry helper — translate (rStart..rEnd, cStart..cEnd) to pixels in the
  // cell area's coordinate space (top-left = 0,0).
  const geom = (rStart: number, rEnd: number, cStart: number, cEnd: number) => {
    let top: number;
    let left: number;
    let width: number;
    let height: number;
    if (colLeftOffsets && rowTopOffsets && colWidths && rowHeights) {
      top = colHeaderHeight + (rowTopOffsets[rStart - 1] ?? (rStart - 1) * rowHeight);
      left = rowHeaderWidth + (colLeftOffsets[cStart - 1] ?? (cStart - 1) * colWidth);
      let w = 0;
      for (let c = cStart - 1; c <= cEnd - 1; c++) w += colWidths[c] ?? colWidth;
      let h = 0;
      for (let r = rStart - 1; r <= rEnd - 1; r++) h += rowHeights[r] ?? rowHeight;
      width = w;
      height = h;
    } else {
      top = colHeaderHeight + (rStart - 1) * rowHeight;
      left = rowHeaderWidth + (cStart - 1) * colWidth;
      width = (cEnd - cStart + 1) * colWidth;
      height = (rEnd - rStart + 1) * rowHeight;
    }
    return { top, left, width, height };
  };

  // Split the selection at the freeze boundaries (frozenRows / frozenCols).
  // Each surviving quadrant draws only the outer edges of the COMBINED
  // selection so the four pieces visually merge into one rectangle.
  const splitR = Math.min(frozenRows, maxRow);
  const splitC = Math.min(frozenCols, maxCol);
  const hasFrozenRowPart = minRow <= splitR;
  const hasScrollRowPart = maxRow > splitR;
  const hasFrozenColPart = minCol <= splitC;
  const hasScrollColPart = maxCol > splitC;

  type Quadrant = {
    key: string;
    rStart: number;
    rEnd: number;
    cStart: number;
    cEnd: number;
    rowFrozen: boolean;
    colFrozen: boolean;
  };
  const quadrants: Quadrant[] = [];
  if (hasFrozenRowPart && hasFrozenColPart) {
    quadrants.push({
      key: "TL",
      rStart: minRow,
      rEnd: splitR,
      cStart: minCol,
      cEnd: splitC,
      rowFrozen: true,
      colFrozen: true,
    });
  }
  if (hasFrozenRowPart && hasScrollColPart) {
    quadrants.push({
      key: "TR",
      rStart: minRow,
      rEnd: splitR,
      cStart: Math.max(minCol, splitC + 1),
      cEnd: maxCol,
      rowFrozen: true,
      colFrozen: false,
    });
  }
  if (hasScrollRowPart && hasFrozenColPart) {
    quadrants.push({
      key: "BL",
      rStart: Math.max(minRow, splitR + 1),
      rEnd: maxRow,
      cStart: minCol,
      cEnd: splitC,
      rowFrozen: false,
      colFrozen: true,
    });
  }
  if (hasScrollRowPart && hasScrollColPart) {
    quadrants.push({
      key: "BR",
      rStart: Math.max(minRow, splitR + 1),
      rEnd: maxRow,
      cStart: Math.max(minCol, splitC + 1),
      cEnd: maxCol,
      rowFrozen: false,
      colFrozen: false,
    });
  }

  // Logical scroll (canvas paints in logical coords; scroll values are in CSS
  // pixels of the zoom-scaled wrapper, hence the divide). When the quadrant
  // is in the frozen area, we translate it BACK by the scroll amount so it
  // stays visually pinned where it started.
  const scrollLeft = scroll.left / zoomFactor;
  const scrollTop = scroll.top / zoomFactor;

  return (
    <>
      {quadrants.map((q) => {
        const { top, left, width, height } = geom(q.rStart, q.rEnd, q.cStart, q.cEnd);
        // Frozen quadrants compensate scroll so they remain in place.
        const tx = q.colFrozen ? scrollLeft : 0;
        const ty = q.rowFrozen ? scrollTop : 0;
        // Only render borders on edges that coincide with the OUTER selection
        // rectangle so the four sub-rects merge visually into one border.
        const drawTop = q.rStart === minRow;
        const drawBottom = q.rEnd === maxRow;
        const drawLeft = q.cStart === minCol;
        const drawRight = q.cEnd === maxCol;
        const isFrozen = q.rowFrozen || q.colFrozen;
        return (
          <div
            key={q.key}
            className="pointer-events-none absolute"
            style={{
              top,
              left,
              width,
              height,
              // Frozen quadrants ride the scroll: a positive translate
              // counteracts the parent's scroll so the box stays put.
              transform:
                tx || ty ? `translate(${tx}px, ${ty}px)` : undefined,
              // Frozen overlay must paint above the scrollable one so the
              // green border lines up cleanly at the freeze split.
              zIndex: isFrozen ? 21 : 20,
              borderTop: drawTop ? BORDER : "none",
              borderBottom: drawBottom ? BORDER : "none",
              borderLeft: drawLeft ? BORDER : "none",
              borderRight: drawRight ? BORDER : "none",
              backgroundColor: FILL,
            }}
          />
        );
      })}
    </>
  );
}

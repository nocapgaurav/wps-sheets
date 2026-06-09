"use client";

import { TOKENS } from "../../tokens";

interface FillHandleProps {
  row: number;
  col: number;
  colWidth: number;
  rowHeight: number;
  rowHeaderWidth: number;
  colHeaderHeight: number;
  /** Precomputed left offset of the selected cell within the cell area */
  cellLeft?: number;
  /** Precomputed top offset of the selected cell within the cell area */
  cellTop?: number;
  onDragStart?: () => void;
  /** Freeze: hide the handle when its cell has scrolled under a frozen pane
   *  (it lives above the canvas, so without this it bleeds over the frozen
   *  region). `pinTransform` keeps a frozen cell's handle glued while scrolling.
   *  Both are driven imperatively on scroll by CellGrid's freeze-pin listener. */
  hidden?: boolean;
  pinTransform?: string;
}

export function FillHandle({
  row,
  col,
  colWidth,
  rowHeight,
  rowHeaderWidth,
  colHeaderHeight,
  cellLeft,
  cellTop,
  onDragStart,
  hidden = false,
  pinTransform,
}: FillHandleProps) {
  // Use precomputed offsets if available, otherwise fall back to uniform formula
  const top =
    cellTop !== undefined
      ? colHeaderHeight + cellTop + rowHeight - 4
      : colHeaderHeight + row * rowHeight - 4;
  const left =
    cellLeft !== undefined
      ? rowHeaderWidth + cellLeft + colWidth - 4
      : rowHeaderWidth + col * colWidth - 4;

  return (
    <div
      data-fill-handle
      className="absolute z-30 h-[7px] w-[7px] cursor-crosshair border border-white"
      style={{
        top,
        left,
        backgroundColor: TOKENS.sheetsGreen,
        transform: pinTransform,
        display: hidden ? "none" : undefined,
      }}
      onMouseDown={onDragStart}
      title="Fill handle — drag to fill"
    />
  );
}

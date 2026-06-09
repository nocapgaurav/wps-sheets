"use client";

import { TOKENS } from "../../tokens";

export interface CopyRange {
  r1: number;
  r2: number;
  c1: number;
  c2: number;
}

interface CopyMarchingAntsProps {
  range: CopyRange | null;
  rowHeaderWidth: number;
  colHeaderHeight: number;
  colLeftOffsets: number[];
  rowTopOffsets: number[];
  colWidths: number[];
  rowHeights: number[];
}

/**
 * Animated dashed "marching ants" border around the copied/cut range — the
 * WPS feedback that a Cut/Copy is active. Uses an SVG rect with a SMIL
 * stroke-dashoffset animation (no global keyframe registration needed).
 */
export function CopyMarchingAnts({
  range,
  rowHeaderWidth,
  colHeaderHeight,
  colLeftOffsets,
  rowTopOffsets,
  colWidths,
  rowHeights,
}: CopyMarchingAntsProps) {
  if (!range) return null;
  const minRow = Math.min(range.r1, range.r2);
  const maxRow = Math.max(range.r1, range.r2);
  const minCol = Math.min(range.c1, range.c2);
  const maxCol = Math.max(range.c1, range.c2);

  const top = colHeaderHeight + (rowTopOffsets[minRow - 1] ?? 0);
  const left = rowHeaderWidth + (colLeftOffsets[minCol - 1] ?? 0);
  let width = 0;
  for (let c = minCol - 1; c <= maxCol - 1; c++) width += colWidths[c] ?? 0;
  let height = 0;
  for (let r = minRow - 1; r <= maxRow - 1; r++) height += rowHeights[r] ?? 0;

  return (
    <svg
      className="pointer-events-none absolute z-30"
      style={{ top, left, width, height, overflow: "visible" }}
    >
      <rect
        x={0.75}
        y={0.75}
        width={Math.max(0, width - 1.5)}
        height={Math.max(0, height - 1.5)}
        fill="none"
        stroke={TOKENS.sheetsGreen}
        strokeWidth={1.5}
        strokeDasharray="4 3"
      >
        <animate
          attributeName="stroke-dashoffset"
          from="0"
          to="-7"
          dur="0.5s"
          repeatCount="indefinite"
        />
      </rect>
    </svg>
  );
}

"use client";

// Interactive green source outline for the "Modify PivotTable" flow. Unlike the
// pointer-events-none CopyMarchingAnts marquee, this box can be MOVED (drag its
// interior) and RESIZED (drag the bottom-right handle) to re-pick the pivot's
// data range — mirroring Excel/WPS. Pixel deltas are converted back to cell
// row/col via the grid's cumulative offset arrays.

import { useCallback } from "react";
import { TOKENS } from "../../tokens";
import type { CopyRange } from "./CopyMarchingAnts";

interface PivotSourceBoxProps {
  range: CopyRange;
  colLeftOffsets: number[];
  rowTopOffsets: number[];
  colWidths: number[];
  rowHeights: number[];
  /** Fires (live, during drag) with the new range as the user moves/resizes. */
  onChange: (range: CopyRange) => void;
}

export function PivotSourceBox({
  range,
  colLeftOffsets,
  rowTopOffsets,
  colWidths,
  rowHeights,
  onChange,
}: PivotSourceBoxProps) {
  const minRow = Math.min(range.r1, range.r2);
  const maxRow = Math.max(range.r1, range.r2);
  const minCol = Math.min(range.c1, range.c2);
  const maxCol = Math.max(range.c1, range.c2);

  const top = rowTopOffsets[minRow - 1] ?? 0;
  const left = colLeftOffsets[minCol - 1] ?? 0;
  let width = 0;
  for (let c = minCol - 1; c <= maxCol - 1; c++) width += colWidths[c] ?? 0;
  let height = 0;
  for (let r = minRow - 1; r <= maxRow - 1; r++) height += rowHeights[r] ?? 0;

  // Pixel → 1-based col/row using the cumulative offset arrays.
  const colAtX = useCallback(
    (x: number) => {
      let c = 0;
      while (c + 1 < colLeftOffsets.length && colLeftOffsets[c + 1] <= x) c++;
      return c + 1;
    },
    [colLeftOffsets],
  );
  const rowAtY = useCallback(
    (y: number) => {
      let r = 0;
      while (r + 1 < rowTopOffsets.length && rowTopOffsets[r + 1] <= y) r++;
      return r + 1;
    },
    [rowTopOffsets],
  );

  // Shared drag bootstrap: maps the pointer to a grid cell each move and lets
  // the caller derive the next range. `relativeTo` is the grid layer the box is
  // positioned in (its offsetParent), so clientX/Y must be made layer-relative.
  const beginDrag = useCallback(
    (e: React.PointerEvent, mode: "move" | "resize") => {
      e.preventDefault();
      e.stopPropagation();
      const layer = (e.currentTarget as HTMLElement).offsetParent as HTMLElement | null;
      const rect = layer?.getBoundingClientRect();
      const ox = rect?.left ?? 0;
      const oy = rect?.top ?? 0;
      const startCol = colAtX(e.clientX - ox);
      const startRow = rowAtY(e.clientY - oy);
      const orig = { r1: minRow, r2: maxRow, c1: minCol, c2: maxCol };

      const onMove = (ev: PointerEvent) => {
        const col = colAtX(ev.clientX - ox);
        const row = rowAtY(ev.clientY - oy);
        if (mode === "resize") {
          onChange({
            r1: orig.r1,
            c1: orig.c1,
            r2: Math.max(orig.r1, row),
            c2: Math.max(orig.c1, col),
          });
        } else {
          const dr = row - startRow;
          const dc = col - startCol;
          const nr1 = Math.max(1, orig.r1 + dr);
          const nc1 = Math.max(1, orig.c1 + dc);
          onChange({
            r1: nr1,
            c1: nc1,
            r2: nr1 + (orig.r2 - orig.r1),
            c2: nc1 + (orig.c2 - orig.c1),
          });
        }
      };
      const onUp = () => {
        window.removeEventListener("pointermove", onMove);
        window.removeEventListener("pointerup", onUp);
        document.body.style.cursor = "";
      };
      document.body.style.cursor = mode === "resize" ? "nwse-resize" : "move";
      window.addEventListener("pointermove", onMove);
      window.addEventListener("pointerup", onUp);
    },
    [colAtX, rowAtY, minRow, maxRow, minCol, maxCol, onChange],
  );

  return (
    <div
      className="absolute z-30"
      style={{
        top,
        left,
        width,
        height,
        border: `2px solid ${TOKENS.sheetsGreen}`,
        background: "rgba(26,177,124,0.06)",
        cursor: "move",
        touchAction: "none",
      }}
      onPointerDown={(e) => beginDrag(e, "move")}
    >
      {/* Bottom-right resize handle */}
      <div
        onPointerDown={(e) => beginDrag(e, "resize")}
        style={{
          position: "absolute",
          right: -5,
          bottom: -5,
          width: 10,
          height: 10,
          background: TOKENS.sheetsGreen,
          border: "1px solid #fff",
          borderRadius: 1,
          cursor: "nwse-resize",
          touchAction: "none",
        }}
      />
    </div>
  );
}

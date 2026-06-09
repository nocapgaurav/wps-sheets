"use client";

// Drag-the-selection-border-to-move overlay (WPS parity).
// Renders two things:
//   1. Four thin "grab" strips hugging the selection border — mousedown on any
//      of them starts a move drag (the grid handles the actual relocation).
//   2. While dragging, a dashed marquee over the destination rectangle plus a
//      "Move to X" / "Replace X" tooltip — matching WPS's drag feedback.
// FOUNDATION: behaviour adapted from
// rl_components/excel/components/spreadsheet/SelectionOverlay/SelectionOverlay.tsx.

import type { SelectionRange } from "../../types";
import { TOKENS } from "../../tokens";

interface Rect {
  r1: number;
  r2: number;
  c1: number;
  c2: number;
}

interface CellMoveOverlayProps {
  selection: SelectionRange;
  colLeftOffsets: number[];
  rowTopOffsets: number[];
  colWidths: number[];
  rowHeights: number[];
  rowCount: number;
  colCount: number;
  /** Total grid count for whole-row/col detection in the tooltip label. */
  enabled: boolean;
  /** Live destination during a move drag (null when not dragging). */
  moveTarget: Rect | null;
  /** Whether the destination overlaps existing data (→ "Replace" vs "Move to"). */
  targetHasData: boolean;
  onMoveStart: (e: React.MouseEvent) => void;
}

const STRIP = 6; // grab-strip thickness (px)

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

/** A1-style label for a rectangle, collapsing whole columns ("I:I") / rows
 *  ("5:5") the way WPS does in its drag tooltip. */
function rectLabel(r: Rect, rowCount: number, colCount: number): string {
  const wholeCol = r.r1 === 1 && r.r2 === rowCount;
  const wholeRow = r.c1 === 1 && r.c2 === colCount;
  if (wholeCol) {
    return r.c1 === r.c2
      ? `${colToLetters(r.c1)}:${colToLetters(r.c1)}`
      : `${colToLetters(r.c1)}:${colToLetters(r.c2)}`;
  }
  if (wholeRow) {
    return r.r1 === r.r2 ? `${r.r1}:${r.r1}` : `${r.r1}:${r.r2}`;
  }
  const tl = `${colToLetters(r.c1)}${r.r1}`;
  const br = `${colToLetters(r.c2)}${r.r2}`;
  return tl === br ? tl : `${tl}:${br}`;
}

export function CellMoveOverlay({
  selection,
  colLeftOffsets,
  rowTopOffsets,
  colWidths,
  rowHeights,
  rowCount,
  colCount,
  enabled,
  moveTarget,
  targetHasData,
  onMoveStart,
}: CellMoveOverlayProps) {
  const bounds = (r: Rect) => {
    const top = rowTopOffsets[r.r1 - 1] ?? 0;
    const left = colLeftOffsets[r.c1 - 1] ?? 0;
    let width = 0;
    for (let c = r.c1 - 1; c <= r.c2 - 1; c++) width += colWidths[c] ?? 0;
    let height = 0;
    for (let rr = r.r1 - 1; rr <= r.r2 - 1; rr++) height += rowHeights[rr] ?? 0;
    return { top, left, width, height };
  };

  const sel: Rect = {
    r1: Math.min(selection.anchor.row, selection.focus.row),
    r2: Math.max(selection.anchor.row, selection.focus.row),
    c1: Math.min(selection.anchor.col, selection.focus.col),
    c2: Math.max(selection.anchor.col, selection.focus.col),
  };
  const s = bounds(sel);

  return (
    <>
      {/* Grab strips along the selection border (skip while a drag is active so
          they don't fight the move). */}
      {enabled && !moveTarget && (
        <>
          {/* top */}
          <div
            style={stripStyle(s.left, s.top - STRIP / 2, s.width, STRIP)}
            onMouseDown={onMoveStart}
          />
          {/* bottom */}
          <div
            style={stripStyle(s.left, s.top + s.height - STRIP / 2, s.width - 9, STRIP)}
            onMouseDown={onMoveStart}
          />
          {/* left */}
          <div
            style={stripStyle(s.left - STRIP / 2, s.top, STRIP, s.height)}
            onMouseDown={onMoveStart}
          />
          {/* right */}
          <div
            style={stripStyle(s.left + s.width - STRIP / 2, s.top, STRIP, s.height - 9)}
            onMouseDown={onMoveStart}
          />
        </>
      )}

      {/* Destination marquee + tooltip while dragging */}
      {moveTarget &&
        (() => {
          const d = bounds(moveTarget);
          return (
            <>
              <div
                className="pointer-events-none absolute z-[22]"
                style={{
                  top: d.top,
                  left: d.left,
                  width: d.width,
                  height: d.height,
                  border: `2px dashed ${TOKENS.sheetsGreen}`,
                  background: "rgba(26,177,124,0.06)",
                }}
              />
              <div
                className="pointer-events-none absolute z-[23]"
                style={{
                  // Sit just above the marquee, but never clip past the top of
                  // the scroll area (whole-column moves start at row 1).
                  top: Math.max(2, d.top - 26),
                  left: d.left,
                  padding: "2px 8px",
                  background: "#fff",
                  border: "1px solid rgba(13,13,13,0.18)",
                  borderRadius: 4,
                  boxShadow: "0 2px 8px rgba(0,0,0,0.14)",
                  fontSize: 12,
                  whiteSpace: "nowrap",
                  color: "rgba(13,13,13,0.85)",
                }}
              >
                {`${targetHasData ? "Replace" : "Move to"} ${rectLabel(moveTarget, rowCount, colCount)}`}
              </div>
            </>
          );
        })()}
    </>
  );
}

function stripStyle(left: number, top: number, width: number, height: number): React.CSSProperties {
  return {
    position: "absolute",
    left,
    top,
    width: Math.max(0, width),
    height: Math.max(0, height),
    zIndex: 21, // above the selection fill (z-20), below the fill handle (z-30)
    cursor: "grab",
  };
}

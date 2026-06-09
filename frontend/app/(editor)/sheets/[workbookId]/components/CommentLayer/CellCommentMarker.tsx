"use client";

// Small red triangular indicator pinned to the top-right corner of any cell
// that has at least one comment. Pure visual — click handling is done at the
// CommentLayer level via a click-listener on the cell rect itself.

interface CellCommentMarkerProps {
  /** Pixel offset from the cell-grid's top-left origin. */
  top: number;
  left: number;
  /** Width of the host cell so the marker can be pinned to its right edge. */
  cellWidth: number;
  /** Indicator color (thread's "Change Indicator Color"). Defaults to red. */
  color?: string;
}

export function CellCommentMarker({
  top,
  left,
  cellWidth,
  color = "#E5484D",
}: CellCommentMarkerProps) {
  // 6px right-angle triangle, anchored to the cell's top-right corner.
  // Filled with the thread's indicator color (WPS' "alert red" by default).
  return (
    <div
      aria-hidden
      style={{
        position: "absolute",
        top,
        left: left + cellWidth - 6,
        width: 6,
        height: 6,
        pointerEvents: "none",
        zIndex: 5,
      }}
    >
      <svg viewBox="0 0 6 6" width={6} height={6}>
        <path d="M0 0 L6 0 L6 6 Z" fill={color} />
      </svg>
    </div>
  );
}

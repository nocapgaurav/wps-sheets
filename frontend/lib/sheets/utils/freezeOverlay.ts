// Freeze-pane visibility/transform for DOM overlays that live in the grid's
// natively-scrolled content (fill handle, AutoFilter buttons, comment markers).
// The canvas paints frozen panes via per-quadrant clipping; these above-canvas
// DOM elements get no such clip, so without this they (a) scroll away from a
// frozen row/col, or (b) bleed OVER the frozen pane when a scrollable cell
// scrolls under it. This returns how to keep one overlay correct.
//
// All inputs are LOGICAL pixels (pre-zoom); scroll values are already divided
// by the zoom factor by the caller.

export interface FreezeOverlayInput {
  /** 1-based cell the overlay is anchored to. */
  col: number;
  row: number;
  /** The cell's left/top offset within the cell area + its width/height. */
  cellLeft: number;
  cellTop: number;
  cellWidth: number;
  cellHeight: number;
  frozenCols: number;
  frozenRows: number;
  /** "Freeze First Column/Row" collapses these leading cols/rows to zero. */
  clippedCols: number;
  clippedRows: number;
  /** Width/height of the frozen band (sum of frozen col widths / row heights). */
  frozenColsWidth: number;
  frozenRowsHeight: number;
  /** Live scroll offset (logical px). */
  scrollLeft: number;
  scrollTop: number;
}

export function freezeOverlayState(
  i: FreezeOverlayInput,
): { hidden: boolean; transform: string } {
  // Clipped (collapsed) leading col/row → a hidden, scrolled-away column; its
  // overlay must never show or pin.
  if (i.col <= i.clippedCols || i.row <= i.clippedRows) {
    return { hidden: true, transform: "" };
  }
  const colFrozen = i.col <= i.frozenCols;
  const rowFrozen = i.row <= i.frozenRows;
  // The overlay sits at the cell's right/bottom edge; that edge's viewport
  // position (scroll subtracted only on the scrollable axis).
  const cornerX = i.cellLeft + i.cellWidth - (colFrozen ? 0 : i.scrollLeft);
  const cornerY = i.cellTop + i.cellHeight - (rowFrozen ? 0 : i.scrollTop);
  // A scrollable cell scrolled (fully) under a frozen band → hide so the
  // above-canvas overlay doesn't bleed over the frozen pane.
  const hidden =
    (!colFrozen && cornerX <= i.frozenColsWidth) ||
    (!rowFrozen && cornerY <= i.frozenRowsHeight);
  // A frozen cell's overlay rides the scroll so it stays glued to its cell.
  const tx = colFrozen ? i.scrollLeft : 0;
  const ty = rowFrozen ? i.scrollTop : 0;
  return { hidden, transform: tx || ty ? `translate(${tx}px, ${ty}px)` : "" };
}

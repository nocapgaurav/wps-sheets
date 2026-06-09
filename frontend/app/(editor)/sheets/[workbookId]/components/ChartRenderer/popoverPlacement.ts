/**
 * Shared placement for the chart-tile side popovers (Elements / Styles / Type).
 *
 * The trigger buttons live in the toolbar on the chart's RIGHT edge, so the
 * popover should open OUTSIDE the tile — to the right of the toolbar — rather
 * than over the chart. If that would run off the right of the viewport, it
 * flips to the left of the trigger (which may overlap the chart, by design).
 * Vertically it's clamped so the panel always stays fully on screen.
 */
export function placePopover(
  anchorRect: { top: number; left: number; width: number; height: number },
  panelW: number,
  panelH: number,
): { top: number; left: number } {
  const GAP = 8;
  const vw = typeof window !== "undefined" ? window.innerWidth : 1280;
  const vh = typeof window !== "undefined" ? window.innerHeight : 800;

  const top = Math.max(8, Math.min(vh - panelH - 8, anchorRect.top));

  const outsideLeft = anchorRect.left + anchorRect.width + GAP; // right of the trigger → outside the tile
  const flippedLeft = anchorRect.left - panelW - GAP; // left of the trigger → over the chart

  let left: number;
  if (outsideLeft + panelW <= vw - 8) {
    left = outsideLeft; // preferred: outside the tile
  } else if (flippedLeft >= 8) {
    left = flippedLeft; // not enough room outside → flip to the other side
  } else {
    left = Math.max(8, vw - panelW - 8); // last resort: clamp fully into view
  }
  return { top, left };
}

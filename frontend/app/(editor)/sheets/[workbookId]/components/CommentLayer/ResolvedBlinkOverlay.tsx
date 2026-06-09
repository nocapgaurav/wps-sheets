"use client";

// Pulses a target cell white ↔ green three times. Mounted by the page when a
// resolved-thread card is clicked in the All Comments sidebar — that flow
// navigates to the cell but intentionally doesn't open the canvas tile, so
// this overlay is the only visual feedback locating the cell.

import { useEffect, useRef, useState } from "react";

interface BlinkTarget {
  row: number;
  col: number;
  /** Re-trigger the animation when the same cell is clicked again. */
  nonce: number;
}

interface ResolvedBlinkOverlayProps {
  target: BlinkTarget | null;
  getCellRect: (
    row: number,
    col: number,
  ) => { top: number; left: number; width: number; height: number } | null;
  onDone: () => void;
}

export function ResolvedBlinkOverlay({
  target,
  getCellRect,
  onDone,
}: ResolvedBlinkOverlayProps) {
  // Track every animation render with the nonce so React remounts the div
  // (and CSS restarts the animation) on each re-click of the same cell.
  const [, setTick] = useState(0);
  const rafRef = useRef<number | null>(null);

  // While the overlay is mounted, re-read the cell rect each frame so the
  // blink follows the cell through scroll / zoom / column-resize. Stops as
  // soon as `target` clears (animation done → onDone → parent nulls target).
  useEffect(() => {
    if (!target) return;
    const tick = () => {
      setTick((t) => (t + 1) | 0);
      rafRef.current = window.requestAnimationFrame(tick);
    };
    rafRef.current = window.requestAnimationFrame(tick);
    return () => {
      if (rafRef.current != null) window.cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    };
  }, [target]);

  if (!target) return null;
  const rect = getCellRect(target.row, target.col);
  if (!rect) return null;

  return (
    <div
      key={target.nonce}
      onAnimationEnd={onDone}
      className="cell-blink-resolved pointer-events-none fixed"
      style={{
        top: rect.top,
        left: rect.left,
        width: rect.width,
        height: rect.height,
        zIndex: 7,
      }}
    />
  );
}

"use client";

/**
 * View-smart dropdown positioning for the Home ribbon.
 *
 * Anchors a portal-rendered menu to a trigger and keeps it inside the viewport:
 *   • Horizontal — left-aligns to the trigger, but FLIPS to right-align
 *     (anchor the menu's right edge to the trigger's right edge, growing
 *     leftward) when a left-aligned menu would clip the right viewport edge.
 *     Symmetric for `alignment: "right"`.
 *   • Vertical — opens below the trigger by default; only flips above when
 *     there genuinely isn't room below but there is above. Otherwise it keeps
 *     the preferred side and caps `maxHeight` to the available space so the
 *     menu's own scroll container takes over instead of running off-screen.
 *
 * Adapted from rl_components/ms_word/hooks/ui-positioning/useDropdownPosition.ts.
 * Differences: useLayoutEffect (positions before paint — no first-frame flash),
 * and the redundant deferred recalc timer was dropped (the menu is mounted
 * by the time the layout effect runs, so a single synchronous pass measures
 * the real rect).
 */

import { useState, useLayoutEffect, RefObject } from "react";

export interface DropdownPosition {
  top: number;
  left: number;
  maxHeight?: number;
  flipVertical: boolean;
  flipHorizontal: boolean;
}

interface UseDropdownPositionOptions {
  triggerRef: RefObject<HTMLElement | null>;
  menuRef: RefObject<HTMLElement | null>;
  open: boolean;
  /** Gap between trigger and menu (px). */
  offset?: number;
  /** Preferred vertical side. */
  preferred?: "bottom" | "top";
  /** Horizontal anchoring before any flip. */
  alignment?: "left" | "right" | "center";
  /** Width fallback used before the menu has mounted/measured. */
  width?: number;
  /** Upper bound on menu height; further capped to fit the viewport. */
  maxHeight?: number;
}

const VIEWPORT_MARGIN = 8;

export function useDropdownPosition({
  triggerRef,
  menuRef,
  open,
  offset = 2,
  preferred = "bottom",
  alignment = "left",
  width,
  maxHeight,
}: UseDropdownPositionOptions): DropdownPosition {
  const [position, setPosition] = useState<DropdownPosition>({
    top: 0,
    left: 0,
    flipVertical: false,
    flipHorizontal: false,
  });

  useLayoutEffect(() => {
    if (!open || !triggerRef.current) return;

    const calculate = () => {
      const trigger = triggerRef.current;
      if (!trigger) return;
      const t = trigger.getBoundingClientRect();
      const menu = menuRef.current?.getBoundingClientRect();

      const menuW = width ?? menu?.width ?? 300;
      const menuH = menu?.height ?? maxHeight ?? 400;

      const vw = window.innerWidth;
      const vh = window.innerHeight;
      const spaceAbove = t.top - VIEWPORT_MARGIN;
      const spaceBelow = vh - t.bottom - VIEWPORT_MARGIN;

      let top = 0;
      let flipVertical = false;
      let cappedMaxHeight = maxHeight;

      // ===== VERTICAL =====
      const fitsBelow = spaceBelow >= menuH + offset;
      const fitsAbove = spaceAbove >= menuH + offset;
      const wantBottom = preferred === "bottom";

      // Prefer the chosen side; fall back to the other if it fits; if neither
      // fits, use whichever has more room (and cap the height to it).
      let openBelow: boolean;
      if (wantBottom) {
        openBelow = fitsBelow ? true : fitsAbove ? false : spaceBelow >= spaceAbove;
      } else {
        openBelow = fitsAbove ? false : fitsBelow ? true : spaceBelow > spaceAbove;
      }

      if (openBelow) {
        top = t.bottom + offset;
        flipVertical = false;
        if (!fitsBelow) cappedMaxHeight = Math.min(maxHeight ?? Infinity, spaceBelow - offset);
      } else {
        flipVertical = true;
        const h = fitsAbove ? menuH : spaceAbove - offset;
        top = t.top - h - offset;
        if (!fitsAbove) cappedMaxHeight = Math.min(maxHeight ?? Infinity, spaceAbove - offset);
      }

      // ===== HORIZONTAL =====
      let left: number;
      let flipHorizontal = false;
      if (alignment === "center") {
        left = t.left + t.width / 2 - menuW / 2;
      } else if (alignment === "right") {
        left = t.right - menuW;
        flipHorizontal = true;
        if (left < VIEWPORT_MARGIN) {
          left = t.left;
          flipHorizontal = false;
        }
      } else {
        // left-aligned, flip to right-align on right-edge overflow
        left = t.left;
        if (left + menuW > vw - VIEWPORT_MARGIN) {
          left = t.right - menuW;
          flipHorizontal = true;
        }
      }
      // Final clamp so the menu never leaves the viewport on either edge.
      left = Math.max(VIEWPORT_MARGIN, Math.min(left, vw - menuW - VIEWPORT_MARGIN));
      top = Math.max(VIEWPORT_MARGIN, top);

      setPosition({ top, left, maxHeight: cappedMaxHeight, flipVertical, flipHorizontal });
    };

    calculate();
    const onScrollOrResize = () => calculate();
    window.addEventListener("scroll", onScrollOrResize, true);
    window.addEventListener("resize", onScrollOrResize);
    return () => {
      window.removeEventListener("scroll", onScrollOrResize, true);
      window.removeEventListener("resize", onScrollOrResize);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, offset, preferred, alignment, width, maxHeight]);

  return position;
}

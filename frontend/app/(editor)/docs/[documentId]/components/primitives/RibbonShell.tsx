"use client";

import type { ReactNode } from "react";
import { ChevronLeftIcon, ChevronRightIcon } from "@/app/(editor)/docs/[documentId]/components/icons";
import { ChevronUpThinIcon } from "@/app/(editor)/docs/[documentId]/components/icons/RibbonIcons";

export interface RibbonShellProps {
  children: ReactNode;
  onCollapse?: () => void;
}

/**
 * Shared chrome used by every ribbon (Home, Insert, Layout, Review, View,
 * Efficiency). Layout matches the WPS reference exactly:
 *
 *   ┌──[ rounded white card, mx-2, 8px radius ]─────────────────────────┐
 *   │ ◄  [ scrollable items strip (left-aligned) ........ ]  ►   ⌃     │
 *   │ ↑                                                    ↑   ↑       │
 *   │ absolute, left:4px                  normal flow at the right end  │
 *   └────────────────────────────────────────────────────────────────────┘
 *
 *   • Left scroll arrow: `position: absolute; left: 4px`, opacity 30%,
 *     disabled by default (matches the reference's initial state).
 *   • Items strip gets `pl-9` (36px) to leave room under the absolute arrow.
 *   • Right scroll arrow + collapse caret sit in normal flow inside the card
 *     at the end — so they sit RIGHT AFTER the items, not pinned over them.
 */
export function RibbonShell({ children, onCollapse }: RibbonShellProps) {
  return (
    <div className="flex h-[54px] w-full shrink-0 items-center bg-[#f0f0f0] py-1.5">
      <div
        className="relative mx-2 flex h-[42px] flex-1 items-center overflow-hidden rounded-lg bg-white"
        style={{
          boxShadow:
            "rgba(13, 13, 13, 0.06) 0px 0px 0px 1px, rgba(13, 13, 13, 0.1) 0px 1px 4px 0px",
        }}
      >
        {/* LEFT arrow — absolutely positioned over the items strip's left edge.
            Same visual treatment as the right arrow (full opacity, hover bg). */}
        <button
          type="button"
          aria-label="Scroll left"
          className="absolute left-1 top-1/2 z-10 flex h-6 w-6 -translate-y-1/2 items-center justify-center rounded text-[#6b6b6b] hover:bg-black/[0.06]"
        >
          <ChevronLeftIcon size={16} />
        </button>

        {/* Scrollable items strip — `pl-9` reserves 36px for the absolute
            left arrow; `scrollbar-hide` keeps it scrollable without a visible
            bar. The inner row uses `mx-auto` so items center when content
            fits the track, but scrolling still works correctly from the
            start when content overflows (auto-margin collapses to 0). */}
        <div className="scrollbar-hide flex h-full flex-1 items-center overflow-x-auto pl-9 pr-1 text-[#0d0d0d]">
          <div className="mx-auto flex h-full shrink-0 items-center">
            {children}
          </div>
        </div>

        {/* RIGHT arrow + collapse — normal flow, after the items */}
        <button
          type="button"
          aria-label="Scroll right"
          className="flex h-6 w-6 shrink-0 items-center justify-center rounded text-[#6b6b6b] hover:bg-black/[0.06]"
        >
          <ChevronRightIcon size={16} />
        </button>
        <button
          type="button"
          aria-label="Collapse ribbon"
          onClick={onCollapse}
          className="mx-1 flex h-6 w-6 shrink-0 items-center justify-center rounded text-[#6b6b6b] hover:bg-black/[0.06]"
        >
          <ChevronUpThinIcon size={16} />
        </button>
      </div>
    </div>
  );
}

"use client";

import type { ReactNode } from "react";
import { CloseIcon } from "../icons";

export interface OutlineHeading {
  id: string;
  text: string;
  level?: 1 | 2 | 3 | 4 | 5;
}

export interface OutlineSidebarProps {
  headings?: OutlineHeading[];
  emptyState?: ReactNode;
  onClose?: () => void;
  width?: number;
}

const DEFAULT_EMPTY = "The title you set appears here";

/**
 * Left pane that lists the document's heading outline. When the document has
 * no headings, a placeholder line is shown — matching the reference state.
 *
 * Reusable: pass `headings` to render a clickable jump-list. The optional
 * `emptyState` slot lets host screens override the placeholder.
 */
export function OutlineSidebar({
  headings,
  emptyState,
  onClose,
  width = 274,
}: OutlineSidebarProps) {
  const hasHeadings = headings && headings.length > 0;

  return (
    <aside
      className="flex h-full shrink-0 flex-col border-r border-black/[0.06] bg-[#f0f0f0]"
      style={{ width }}
      aria-label="Document outline"
    >
      <header className="flex h-[38px] items-center justify-between px-3">
        <span className="text-[13px] font-medium text-[#0d0d0d]">Outline</span>
        <button
          type="button"
          aria-label="Close outline"
          onClick={onClose}
          className="flex h-6 w-6 items-center justify-center rounded-md text-[#6b6b6b] hover:bg-black/[0.06]"
        >
          <CloseIcon size={16} />
        </button>
      </header>

      <div className="flex-1 overflow-y-auto px-3 py-2">
        {hasHeadings ? (
          <ul className="space-y-1">
            {headings!.map((heading) => (
              <li key={heading.id}>
                <button
                  type="button"
                  className="w-full truncate rounded px-2 py-1 text-left text-[13px] text-[#0d0d0d] hover:bg-black/[0.05]"
                  style={{ paddingLeft: 8 + (heading.level ?? 1) * 8 }}
                >
                  {heading.text}
                </button>
              </li>
            ))}
          </ul>
        ) : (
          <div className="px-1 py-1 text-[13px] leading-[22px] text-[#0d0d0d]/60">
            {emptyState ?? DEFAULT_EMPTY}
          </div>
        )}
      </div>
    </aside>
  );
}

"use client";

import { ChevronLeftIcon, ChevronRightIcon } from "@/app/(editor)/docs/[documentId]/components/icons";

export type MenuTabId = "home" | "insert" | "layout" | "review" | "view" | "efficiency";

export interface MenuTab {
  id: MenuTabId;
  label: string;
}

export interface MenuTabsProps {
  tabs?: MenuTab[];
  active?: MenuTabId;
  onChange?: (id: MenuTabId) => void;
  /** Show the prev/next/collapse navigator arrows on either side. */
  showNavigator?: boolean;
  collapsed?: boolean;
  onToggleCollapsed?: () => void;
  className?: string;
}

const DEFAULT_TABS: MenuTab[] = [
  { id: "home", label: "Home" },
  { id: "insert", label: "Insert" },
  { id: "layout", label: "Layout" },
  { id: "review", label: "Review" },
  { id: "view", label: "View" },
  { id: "efficiency", label: "Efficiency" },
];

/**
 * Center-aligned row of ribbon tabs. Designed to be hosted either as its own
 * row (with `showNavigator` true and explicit height) or inline inside the
 * title bar (current WPS reference).
 *
 * The active tab is rendered as blue (`#1e5fc7`, font-weight 600) with a
 * narrow underline bar — matching the reference exactly.
 */
export function MenuTabs({
  tabs = DEFAULT_TABS,
  active = "home",
  onChange,
  showNavigator = true,
  collapsed = false,
  onToggleCollapsed,
  className = "",
}: MenuTabsProps) {
  return (
    <div className={`flex items-center gap-0.5 ${className}`}>
      {showNavigator ? (
        <button
          type="button"
          aria-label="Previous tab"
          disabled
          className="flex h-6 w-6 items-center justify-center rounded text-[#6b6b6b] opacity-30"
        >
          <ChevronLeftIcon size={16} />
        </button>
      ) : null}

      <nav className="flex items-center gap-0" aria-label="Menu tabs">
        {tabs.map((tab) => {
          const isActive = tab.id === active;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => onChange?.(tab.id)}
              aria-current={isActive ? "page" : undefined}
              className={[
                "relative inline-flex h-[30px] items-center rounded-sm px-2.5 text-[13px] leading-5 transition-colors",
                isActive
                  ? "font-semibold text-[#1e5fc7]"
                  : "font-normal text-[#0d0d0d] hover:bg-black/[0.05]",
              ].join(" ")}
            >
              {tab.label}
              {isActive ? (
                <span className="absolute inset-x-2.5 -bottom-px h-[2px] rounded-full bg-[#1e5fc7]" />
              ) : null}
            </button>
          );
        })}
      </nav>

      {showNavigator ? (
        <button
          type="button"
          aria-label="Next tab"
          className="flex h-6 w-6 items-center justify-center rounded text-[#6b6b6b] hover:bg-black/[0.06]"
        >
          <ChevronRightIcon size={16} />
        </button>
      ) : null}

      {onToggleCollapsed ? (
        <button
          type="button"
          aria-label={collapsed ? "Expand ribbon" : "Collapse ribbon"}
          onClick={onToggleCollapsed}
          className="flex h-6 w-6 items-center justify-center rounded text-[#6b6b6b] hover:bg-black/[0.06]"
        >
          <svg
            width="12"
            height="12"
            viewBox="0 0 16 16"
            fill="none"
            className={collapsed ? "rotate-180" : ""}
          >
            <path
              d="M12 6.5L8.00718 10H7.99262L4 6.5"
              stroke="currentColor"
              strokeWidth="1.2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </button>
      ) : null}
    </div>
  );
}

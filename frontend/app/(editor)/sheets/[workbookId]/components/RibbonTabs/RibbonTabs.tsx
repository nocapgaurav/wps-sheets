"use client";

// FOUNDATION: Adapted from rl_components/excel/components/ribbons/TabNavigation
// Simplified 7-tab WPS ribbon tabs strip.

import type { RibbonTabKey } from "@/app/(editor)/sheets/[workbookId]/types";

interface RibbonTab {
  key: RibbonTabKey;
  label: string;
  /** When true, the tab is rendered greyed-out with a not-allowed cursor
   *  and ignores clicks. Used for tabs whose content isn't shipped yet. */
  disabled?: boolean;
}

const TABS: RibbonTab[] = [
  { key: "home", label: "Home" },
  { key: "insert", label: "Insert" },
  { key: "data", label: "Data" },
  { key: "formulas", label: "Formulas" },
  { key: "collaboration", label: "Collaboration" },
  { key: "view", label: "View" },
  // Efficiency tab is intentionally disabled — content isn't ready yet.
  // Keeping it in the list (vs removing) preserves the WPS tab layout
  // and signals to the user that it's a roadmap item.
  { key: "efficiency", label: "Efficiency", disabled: true },
];

interface RibbonTabsProps {
  activeTab: RibbonTabKey;
  onTabChange: (tab: RibbonTabKey) => void;
}

export function RibbonTabs({ activeTab, onTabChange }: RibbonTabsProps) {
  return (
    // Inline strip — designed to be embedded inside TopBarSheets'
    // middle section. No own background / border / height — it shares
    // the title bar's row. WPS reference: single-row layout where the
    // title bar and ribbon tabs share the same horizontal strip.
    <div className="flex items-center gap-0 px-1">
      {TABS.map((tab) => {
        const isActive = tab.key === activeTab;
        const isDisabled = tab.disabled === true;
        const titleText = isDisabled ? `${tab.label} — coming soon` : tab.label;
        // IMPORTANT: do NOT set the native HTML `disabled` attribute on the
        // button. When a button has `disabled`, browsers force
        // `pointer-events: none` which suppresses the `cursor` CSS — so
        // `cursor-not-allowed` would never visually apply. Instead, gate
        // the click in JS and rely solely on the class for visuals.
        return (
          <button
            key={tab.key}
            type="button"
            className={[
              "relative px-2.5 py-1 text-[13px] font-medium transition-colors whitespace-nowrap",
              isDisabled
                ? "text-wps-text-muted opacity-50 cursor-not-allowed select-none"
                : isActive
                  ? "text-wps-sheets-green after:absolute after:bottom-[-2px] after:left-2 after:right-2 after:h-[2px] after:bg-wps-sheets-green after:rounded-full cursor-pointer"
                  : "text-wps-text-secondary hover:text-wps-text-primary hover:bg-gray-100 rounded cursor-pointer",
            ].join(" ")}
            onClick={() => {
              if (isDisabled) return;
              onTabChange(tab.key);
            }}
            aria-selected={isActive}
            aria-disabled={isDisabled}
            title={titleText}
            role="tab"
          >
            {tab.label}
          </button>
        );
      })}
    </div>
  );
}

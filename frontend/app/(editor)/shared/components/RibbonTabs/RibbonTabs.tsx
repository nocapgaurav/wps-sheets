"use client";

// FOUNDATION: Adapted from rl_components/excel/components/ribbons/TabNavigation
// Simplified 7-tab WPS ribbon tabs strip.

import type { RibbonTabKey } from "@/app/(editor)/sheets/[workbookId]/types";

interface RibbonTab {
  key: RibbonTabKey;
  label: string;
}

const TABS: RibbonTab[] = [
  { key: "home", label: "Home" },
  { key: "insert", label: "Insert" },
  { key: "data", label: "Data" },
  { key: "formulas", label: "Formulas" },
  { key: "collaboration", label: "Collaboration" },
  { key: "view", label: "View" },
  { key: "efficiency", label: "Efficiency" },
];

interface RibbonTabsProps {
  activeTab: RibbonTabKey;
  onTabChange: (tab: RibbonTabKey) => void;
}

export function RibbonTabs({ activeTab, onTabChange }: RibbonTabsProps) {
  return (
    <div className="flex h-[44px] items-end border-b border-wps-border bg-white px-2">
      {TABS.map((tab) => {
        const isActive = tab.key === activeTab;
        return (
          <button
            key={tab.key}
            className={[
              "relative px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap",
              isActive
                ? "text-wps-sheets-green after:absolute after:bottom-0 after:left-0 after:right-0 after:h-[2px] after:bg-wps-sheets-green"
                : "text-wps-text-secondary hover:text-wps-text-primary hover:bg-gray-50",
            ].join(" ")}
            onClick={() => onTabChange(tab.key)}
            aria-selected={isActive}
            role="tab"
          >
            {tab.label}
          </button>
        );
      })}
    </div>
  );
}

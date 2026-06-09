"use client";

import {
  NormalViewIcon,
  PageLayoutIcon,
  PageBreakIcon,
} from "@/launcher/ui/icons/AppIcons";
import type { ViewMode } from "../../types";

interface ViewModeToggleProps {
  viewMode: ViewMode;
  onViewModeChange: (mode: ViewMode) => void;
}

interface ModeButton {
  mode: ViewMode;
  title: string;
  icon: React.ReactNode;
}

const MODES: ModeButton[] = [
  {
    mode: "normal",
    title: "Normal view",
    icon: <NormalViewIcon className="h-3.5 w-3.5" />,
  },
  {
    mode: "page-layout",
    title: "Page layout view",
    icon: <PageLayoutIcon className="h-3.5 w-3.5" />,
  },
  {
    mode: "page-break",
    title: "Page break preview",
    icon: <PageBreakIcon className="h-3.5 w-3.5" />,
  },
];

export function ViewModeToggle({ viewMode, onViewModeChange }: ViewModeToggleProps) {
  return (
    <div className="flex items-center gap-0.5">
      {MODES.map(({ mode, title, icon }) => (
        <button
          key={mode}
          className={[
            "flex h-5 w-5 items-center justify-center rounded transition-colors",
            viewMode === mode
              ? "text-wps-sheets-green bg-green-50"
              : "text-wps-text-secondary hover:text-wps-text-primary hover:bg-gray-100",
          ].join(" ")}
          onClick={() => onViewModeChange(mode)}
          title={title}
          aria-pressed={viewMode === mode}
        >
          {icon}
        </button>
      ))}
    </div>
  );
}

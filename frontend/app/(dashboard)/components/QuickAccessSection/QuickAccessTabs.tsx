"use client";

import {
  InboxIcon,
  RefreshIcon,
  ShareIcon,
  StarIcon,
  UploadIcon,
} from "@/launcher/ui/icons/AppIcons";

export type QuickAccessTab = "Recent" | "Starred" | "Shared" | "Received";

const TABS: {
  id: QuickAccessTab;
  icon: React.FC<{ className?: string }>;
  disabled?: boolean;
}[] = [
  { id: "Recent", icon: RefreshIcon },
  { id: "Starred", icon: StarIcon },
  // Shared / Received have no backing data in this clone — disabled.
  { id: "Shared", icon: ShareIcon, disabled: true },
  { id: "Received", icon: InboxIcon, disabled: true },
];

interface QuickAccessTabsProps {
  active: QuickAccessTab;
  onChange: (tab: QuickAccessTab) => void;
}

export function QuickAccessTabs({ active, onChange }: QuickAccessTabsProps) {
  return (
    <div className="flex items-center justify-between">
      <div role="tablist" className="flex items-center gap-2">
        {TABS.map((t) => {
          const Icon = t.icon;
          const selected = t.id === active;
          return (
            <button
              key={t.id}
              type="button"
              role="tab"
              aria-selected={selected}
              disabled={t.disabled}
              aria-disabled={t.disabled}
              title={t.disabled ? "Not available" : undefined}
              onClick={() => !t.disabled && onChange(t.id)}
              className={`flex h-9 items-center gap-2 rounded-full border px-4 text-[13px] font-medium transition-colors ${
                t.disabled
                  ? "cursor-not-allowed border-wps-border bg-wps-bg-card text-wps-text-secondary opacity-40"
                  : selected
                    ? "border-wps-link bg-wps-link text-white"
                    : "border-wps-border bg-wps-bg-card text-wps-text-secondary hover:border-wps-link/40 hover:text-wps-text-primary"
              }`}
            >
              <Icon className="h-4 w-4" />
              <span>{t.id}</span>
            </button>
          );
        })}
      </div>

      <UploadButton />
    </div>
  );
}

function UploadButton() {
  // Disabled in this clone — shown for parity, non-interactive.
  return (
    <button
      type="button"
      disabled
      aria-disabled="true"
      title="Not available"
      className="flex h-9 cursor-not-allowed items-center gap-2 rounded-full border border-wps-border bg-wps-bg-card px-4 text-[13px] font-medium text-wps-text-primary opacity-40"
    >
      <UploadIcon className="h-4 w-4 text-wps-text-secondary" />
      <span>Upload</span>
    </button>
  );
}

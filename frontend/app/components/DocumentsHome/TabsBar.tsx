"use client";

import { RefreshIcon } from "@/launcher/ui/icons/AppIcons";

import type { VariantTheme } from "./types";

export type TabKey = "recent" | "starred";

interface TabsBarProps {
  active: TabKey;
  onChange: (tab: TabKey) => void;
  onRefresh: () => void;
  theme: VariantTheme;
}

export function TabsBar({ active, onChange, onRefresh, theme }: TabsBarProps) {
  return (
    <div className="mb-6 flex items-center justify-between px-12 pr-[26px]">
      <div className="flex">
        <TabButton
          label="Recent"
          active={active === "recent"}
          accent={theme.accent}
          onClick={() => onChange("recent")}
        />
        <TabButton
          label="Starred"
          active={active === "starred"}
          accent={theme.accent}
          onClick={() => onChange("starred")}
        />
      </div>
      <button
        type="button"
        onClick={onRefresh}
        className="flex min-w-[91px] items-center justify-center rounded-[5px] bg-white px-2 py-1 text-[14px] text-[rgba(0,0,0,0.85)]"
        style={{
          boxShadow:
            "rgba(13, 13, 13, 0.1) 0 0 0 1px, rgba(13, 13, 13, 0.14) 0 1px 0 0",
        }}
      >
        <RefreshIcon className="h-4 w-4" />
        <span className="ml-2">Refresh</span>
      </button>
    </div>
  );
}

interface TabButtonProps {
  label: string;
  active: boolean;
  accent: string;
  onClick: () => void;
}

function TabButton({ label, active, accent, onClick }: TabButtonProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="relative flex h-[34px] w-20 items-center justify-center text-center"
    >
      <span
        className="text-[14px] leading-6"
        style={{
          color: active ? accent : "rgba(13, 13, 13, 0.9)",
          fontWeight: active ? 800 : 400,
        }}
      >
        {label}
      </span>
      {active ? (
        <span
          aria-hidden
          className="absolute bottom-0 left-1/2 h-[2px] w-7 -translate-x-1/2 rounded-full"
          style={{ backgroundColor: accent }}
        />
      ) : null}
    </button>
  );
}

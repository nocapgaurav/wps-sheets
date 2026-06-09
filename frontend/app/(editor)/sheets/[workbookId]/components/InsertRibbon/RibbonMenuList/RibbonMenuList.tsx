"use client";

import type { ReactNode } from "react";

export interface RibbonMenuItem {
  key: string;
  label: ReactNode;
  onSelect?: () => void;
  disabled?: boolean;
  title?: string;
  /** Optional leading icon (rendered in an 18px slot before the label). */
  icon?: ReactNode;
  /** When true this entry renders as a horizontal separator, not a button. */
  divider?: boolean;
}

interface RibbonMenuListProps {
  items: RibbonMenuItem[];
  minWidth?: number;
  onItemClick?: (key: string) => void;
}

export function RibbonMenuList({ items, minWidth = 160, onItemClick }: RibbonMenuListProps) {
  const hasIcons = items.some((it) => it.icon);
  return (
    <div
      className="rounded-md border border-wps-border bg-white py-1 shadow-wps-card"
      style={{ minWidth }}
      role="menu"
    >
      {items.map((it) =>
        it.divider ? (
          <div key={it.key} className="my-1 h-px bg-wps-border" role="separator" />
        ) : (
          <button
            key={it.key}
            type="button"
            role="menuitem"
            disabled={it.disabled}
            title={it.title}
            className="flex w-full items-center gap-2.5 px-3 py-1.5 text-left text-xs text-wps-text-primary hover:bg-gray-50 disabled:cursor-not-allowed disabled:text-wps-text-muted"
            onClick={() => {
              it.onSelect?.();
              onItemClick?.(it.key);
            }}
          >
            {hasIcons && (
              <span className="flex h-[18px] w-[18px] shrink-0 items-center justify-center">
                {it.icon}
              </span>
            )}
            {it.label}
          </button>
        ),
      )}
    </div>
  );
}

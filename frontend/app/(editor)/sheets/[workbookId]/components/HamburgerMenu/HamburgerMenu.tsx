"use client";

// FOUNDATION: Adapted from rl_components/excel/components/FileMenu/FileMenu.tsx
// (structure simplified for WPS Sheets context — no heavy Excel-specific imports)

import { useEffect, useRef } from "react";

interface HamburgerMenuProps {
  onClose: () => void;
  /** Opens the Share popover (wired from the topbar). */
  onShare?: () => void;
}

interface MenuItem {
  label: string;
  shortcut?: string;
  separator?: boolean;
  /** Action to run on click. */
  onSelect?: () => void;
  /** Explicitly disabled (unavailable in this clone). */
  disabled?: boolean;
  /** Replaces the shortcut hint (e.g. Save — cells auto-persist). */
  note?: string;
}

export function HamburgerMenu({ onClose, onShare }: HamburgerMenuProps) {
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        onClose();
      }
    };
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleKey);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleKey);
    };
  }, [onClose]);

  // Only items we can actually fulfil are enabled. Everything unimplemented in
  // this Sheets clone is disabled (greyed) rather than clickable-but-dead.
  // Print is disabled per spec; Save is auto-handled (cells persist on edit).
  const MENU_ITEMS: MenuItem[] = [
    { label: "New", disabled: true },
    { label: "Open", disabled: true },
    { label: "Save", note: "Auto-saved", disabled: true },
    { label: "Save As", disabled: true },
    { separator: true, label: "" },
    { label: "Share", onSelect: onShare },
    { label: "Print", shortcut: "Ctrl+P", disabled: true },
    { label: "Export", disabled: true },
    { separator: true, label: "" },
    { label: "Version History", disabled: true },
    { label: "Protect Sheet", disabled: true },
  ];

  return (
    <div
      ref={menuRef}
      className="absolute left-0 top-9 z-50 w-52 rounded-md border border-wps-border bg-white py-1 shadow-wps-card"
    >
      {MENU_ITEMS.map((item, idx) => {
        if (item.separator) {
          return (
            <div key={idx} className="my-1 h-px bg-wps-border" aria-hidden="true" />
          );
        }
        const disabled = item.disabled || (!item.onSelect && !item.note);
        return (
          <button
            key={idx}
            type="button"
            disabled={disabled}
            onClick={() => {
              item.onSelect?.();
              onClose();
            }}
            className={`flex w-full items-center justify-between px-4 py-1.5 text-sm transition-colors ${
              disabled
                ? "cursor-not-allowed text-wps-text-muted opacity-50"
                : "text-wps-text-primary hover:bg-gray-50"
            }`}
          >
            <span>{item.label}</span>
            {item.note ? (
              <span className="text-xs text-wps-text-muted">{item.note}</span>
            ) : item.shortcut ? (
              <span className="text-xs text-wps-text-muted">{item.shortcut}</span>
            ) : null}
          </button>
        );
      })}
    </div>
  );
}

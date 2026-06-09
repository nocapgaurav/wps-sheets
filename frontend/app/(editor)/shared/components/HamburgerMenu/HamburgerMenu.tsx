"use client";

// FOUNDATION: Adapted from rl_components/excel/components/FileMenu/FileMenu.tsx
// (structure simplified for WPS Sheets context — no heavy Excel-specific imports)

import { useEffect, useRef } from "react";

interface HamburgerMenuProps {
  onClose: () => void;
}

interface MenuItem {
  label: string;
  shortcut?: string;
  separator?: boolean;
}

const MENU_ITEMS: MenuItem[] = [
  { label: "New" },
  { label: "Open" },
  { label: "Save", shortcut: "Ctrl+S" },
  { label: "Save As" },
  { separator: true, label: "" },
  { label: "Share" },
  { label: "Print", shortcut: "Ctrl+P" },
  { label: "Export" },
  { separator: true, label: "" },
  { label: "Version History" },
  { label: "Protect Sheet" },
];

export function HamburgerMenu({ onClose }: HamburgerMenuProps) {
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

  return (
    <div
      ref={menuRef}
      className="absolute left-0 top-9 z-50 w-52 rounded-md border border-wps-border bg-white py-1 shadow-wps-card"
    >
      {MENU_ITEMS.map((item, idx) => {
        if (item.separator) {
          return (
            <div
              key={idx}
              className="my-1 h-px bg-wps-border"
              aria-hidden="true"
            />
          );
        }
        return (
          <button
            key={idx}
            className="flex w-full items-center justify-between px-4 py-1.5 text-sm text-wps-text-primary hover:bg-gray-50 transition-colors"
            onClick={onClose}
          >
            <span>{item.label}</span>
            {item.shortcut && (
              <span className="text-xs text-wps-text-muted">{item.shortcut}</span>
            )}
          </button>
        );
      })}
    </div>
  );
}

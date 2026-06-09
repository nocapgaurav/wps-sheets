"use client";

// WPS-style font-size picker — checkmark on the active size, clean rows,
// portal-rendered so it escapes the toolbar's overflow clipping.

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { ChevronDownIcon } from "@/sheets/ui/icons/AppIcons";
import { useDropdownPosition } from "@/sheets/hooks/useDropdownPosition";

const FONT_SIZES = [6, 8, 9, 10, 11, 12, 14, 16, 18, 20, 22, 24, 26, 28, 36, 48, 72];

interface FontSizePickerProps {
  value: number;
  onChange: (size: number) => void;
}

function CheckIcon() {
  return (
    <svg viewBox="0 0 16 16" className="h-3.5 w-3.5" fill="none" stroke="#2D7BFF" strokeWidth="1.8">
      <path d="M3.5 8.5l3 3 6-7" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function FontSizePicker({ value, onChange }: FontSizePickerProps) {
  const [open, setOpen] = useState(false);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const pos = useDropdownPosition({ triggerRef, menuRef, open, width: 130 });

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      const t = e.target as Node;
      if (
        triggerRef.current && !triggerRef.current.contains(t) &&
        menuRef.current && !menuRef.current.contains(t)
      ) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", onDown);
    return () => document.removeEventListener("mousedown", onDown);
  }, [open]);

  const pick = (s: number) => {
    onChange(s);
    setOpen(false);
  };

  return (
    <div className="relative">
      <button
        ref={triggerRef}
        type="button"
        onClick={() => setOpen((v) => !v)}
        className={[
          "flex h-8 w-[48px] items-center gap-0.5 rounded px-2 text-[12px] font-medium text-wps-text-primary transition-colors",
          open ? "bg-gray-100" : "hover:bg-gray-100",
        ].join(" ")}
        aria-haspopup="true"
        aria-expanded={open}
      >
        <span className="flex-1 text-left">{value}</span>
        <ChevronDownIcon className="h-3 w-3 shrink-0" />
      </button>

      {open && typeof document !== "undefined" &&
        createPortal(
          <div
            ref={menuRef}
            style={{ position: "fixed", top: pos.top, left: pos.left, zIndex: 1000, width: 130 }}
            className="rounded-[6px] border border-[#e5e7eb] bg-white py-1 shadow-[0_6px_20px_rgba(0,0,0,0.16)]"
          >
            <div className="max-h-[360px] overflow-y-auto px-1">
              {FONT_SIZES.map((s) => (
                <button
                  key={s}
                  type="button"
                  role="menuitem"
                  onClick={() => pick(s)}
                  className="flex w-full items-center gap-2 rounded px-3 py-1.5 text-left text-[14px] text-wps-text-primary hover:bg-[#f3f4f6]"
                >
                  <span className="flex w-4 shrink-0 justify-center">
                    {s === value && <CheckIcon />}
                  </span>
                  <span>{s}</span>
                </button>
              ))}
            </div>
          </div>,
          document.body,
        )}
    </div>
  );
}

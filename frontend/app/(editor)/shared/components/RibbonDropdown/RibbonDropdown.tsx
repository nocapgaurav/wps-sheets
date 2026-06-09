"use client";

import { useState, useRef, useEffect } from "react";
import { ChevronDownIcon } from "@/launcher/ui/icons/AppIcons";

interface RibbonDropdownProps {
  label: string;
  children: React.ReactNode;
  disabled?: boolean;
}

export function RibbonDropdown({
  label,
  children,
  disabled = false,
}: RibbonDropdownProps) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const handler = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, [open]);

  return (
    <div ref={ref} className="relative">
      <button
        className={[
          "flex items-center gap-0.5 rounded px-1.5 py-0.5 text-[11px] font-medium transition-colors whitespace-nowrap",
          open
            ? "bg-gray-100 text-wps-text-primary"
            : "text-wps-text-secondary hover:bg-gray-100 hover:text-wps-text-primary",
          disabled ? "pointer-events-none opacity-40" : "cursor-pointer",
        ].join(" ")}
        onClick={() => setOpen((v) => !v)}
        disabled={disabled}
        aria-haspopup="true"
        aria-expanded={open}
      >
        {label}
        <ChevronDownIcon className="h-3 w-3" />
      </button>

      {open && (
        <div className="absolute left-0 top-full z-50 mt-0.5 min-w-[120px] rounded-md border border-wps-border bg-white py-1 shadow-wps-card">
          {children}
        </div>
      )}
    </div>
  );
}

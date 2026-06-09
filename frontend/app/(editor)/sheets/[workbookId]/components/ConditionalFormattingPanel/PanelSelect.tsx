"use client";

// WPS "New Formatting Rule" form select — rounded control, chevron, blue focus
// ring when open, blue checkmark on the selected row. Matches the reference
// panel screenshots. Candidate to upstream into rl_components.

import { useEffect, useRef, useState } from "react";

export interface SelectOption<T extends string> {
  value: T;
  label: string;
}

interface PanelSelectProps<T extends string> {
  value: T;
  options: SelectOption<T>[];
  onChange: (value: T) => void;
  ariaLabel?: string;
}

export function PanelSelect<T extends string>({
  value,
  options,
  onChange,
  ariaLabel,
}: PanelSelectProps<T>) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", onDown, true);
    return () => document.removeEventListener("mousedown", onDown, true);
  }, [open]);

  const selected = options.find((o) => o.value === value);

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        aria-label={ariaLabel}
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
        className={[
          "flex h-10 w-full items-center justify-between rounded-md border bg-white px-3 text-left text-[14px] text-[#1f2329]",
          open ? "border-[#2563eb] ring-1 ring-[#2563eb]" : "border-[#dadce0] hover:border-[#b0b3b8]",
        ].join(" ")}
    >
        <span className="truncate">{selected?.label ?? ""}</span>
        <svg
          viewBox="0 0 16 16"
          className={`ml-2 h-4 w-4 shrink-0 text-[#646a73] transition-transform ${open ? "rotate-180" : ""}`}
          fill="none"
          stroke="currentColor"
          strokeWidth="1.5"
        >
          <path d="M4 6l4 4 4-4" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </button>

      {open && (
        <div
          role="listbox"
          className="absolute left-0 right-0 top-[calc(100%+4px)] z-50 max-h-[280px] overflow-y-auto rounded-md border border-[#e5e6eb] bg-white py-1 shadow-[0_6px_24px_rgba(0,0,0,0.12)]"
        >
          {options.map((o) => {
            const isSel = o.value === value;
            return (
              <button
                key={o.value}
                type="button"
                role="option"
                aria-selected={isSel}
                onClick={() => {
                  onChange(o.value);
                  setOpen(false);
                }}
                className="flex w-full items-center gap-2 px-3 py-2 text-left text-[14px] text-[#1f2329] hover:bg-[#f2f3f5]"
              >
                <span className="flex h-4 w-4 shrink-0 items-center justify-center text-[#2563eb]">
                  {isSel && (
                    <svg viewBox="0 0 16 16" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.75">
                      <path d="M3 8.5l3.5 3.5L13 5" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                  )}
                </span>
                <span className="truncate">{o.label}</span>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

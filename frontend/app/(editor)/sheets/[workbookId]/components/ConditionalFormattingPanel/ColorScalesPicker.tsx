"use client";

// WPS Color Scales selector: a dropdown whose button shows a horizontal scale
// swatch + label (e.g. "Green-Yellow-Red Color Scale"); the flyout is a 4×3
// grid of mini-cell previews + a "Custom Formatting" row. Matches the WPS
// "New Formatting Rule → Color Scales" reference.

import { useEffect, useRef, useState } from "react";
import { COLOR_SCALE_LIST, type ColorScaleConfig } from "@/sheets/conditionalFormatting/configs";

interface ColorScalesPickerProps {
  selected: string | null;
  onSelect: (scaleId: string) => void;
}

function stripH(s: ColorScaleConfig): string {
  return s.type === "2-color"
    ? `linear-gradient(to right, ${s.topColor}, ${s.bottomColor})`
    : `linear-gradient(to right, ${s.topColor}, ${s.midColor}, ${s.bottomColor})`;
}
function stripV(s: ColorScaleConfig): string {
  return s.type === "2-color"
    ? `linear-gradient(to bottom, ${s.topColor}, ${s.bottomColor})`
    : `linear-gradient(to bottom, ${s.topColor}, ${s.midColor}, ${s.bottomColor})`;
}

/** WPS writes labels without spaces around the dashes. */
function cleanLabel(label: string): string {
  return label.replace(/ - /g, "-");
}

export function ColorScalesPicker({ selected, onSelect }: ColorScalesPickerProps) {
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

  const sel = COLOR_SCALE_LIST.find((s) => s.id === selected) ?? null;

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-haspopup="listbox"
        aria-expanded={open}
        className={[
          "flex h-10 w-full items-center gap-2 rounded-md border bg-white px-2 text-left text-[14px] text-[#1f2329]",
          open ? "border-[#2563eb] ring-1 ring-[#2563eb]" : "border-[#dadce0] hover:border-[#b0b3b8]",
        ].join(" ")}
      >
        {sel && <span className="h-5 w-14 shrink-0 rounded-[2px] border border-[#e5e6eb]" style={{ background: stripH(sel) }} />}
        <span className="flex-1 truncate">{sel ? cleanLabel(sel.label) : "Select a color scale"}</span>
        <svg viewBox="0 0 16 16" className={`h-4 w-4 shrink-0 text-[#646a73] ${open ? "rotate-180" : ""}`} fill="none" stroke="currentColor" strokeWidth="1.5">
          <path d="M4 6l4 4 4-4" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </button>

      {open && (
        <div className="absolute left-0 right-0 top-[calc(100%+4px)] z-50 rounded-md border border-[#e5e6eb] bg-white pb-1 shadow-[0_6px_24px_rgba(0,0,0,0.12)]">
          <div className="grid grid-cols-4 gap-2 p-3">
            {COLOR_SCALE_LIST.map((s) => {
              const isSel = s.id === selected;
              return (
                <button
                  key={s.id}
                  type="button"
                  title={s.label}
                  aria-label={s.label}
                  aria-pressed={isSel}
                  onClick={() => { onSelect(s.id); setOpen(false); }}
                  className={[
                    "flex items-center justify-center rounded-md border p-1",
                    isSel ? "border-[#2563eb] ring-1 ring-[#2563eb]" : "border-transparent hover:border-[#b0b3b8]",
                  ].join(" ")}
                >
                  <span className="h-8 w-9 rounded-[2px] border border-[#d0d3d9]" style={{ background: stripV(s) }} />
                </button>
              );
            })}
          </div>
          <div className="border-t border-[#f0f0f0] px-3 py-2 text-[13px] text-[#1f2329]">Custom Formatting</div>
        </div>
      )}
    </div>
  );
}

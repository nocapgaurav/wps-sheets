"use client";

// WPS Data Bar style selector: a dropdown whose button shows the chosen style
// (bar swatch + "<Color> Data Bar"); the flyout lists Gradient Fill (6) + Solid
// Fill (6) mini-cell previews + a "Custom Formatting" row. Matches the WPS
// "New Formatting Rule → Data Bar" reference.

import { useEffect, useRef, useState } from "react";
import { DATA_BAR_LIST } from "@/sheets/conditionalFormatting/configs";
import type { DataBarFill, DataBarSelection } from "./panelOptions";

interface DataBarsPickerProps {
  selected: DataBarSelection | null;
  onSelect: (sel: DataBarSelection) => void;
}

function barFill(color: string, fill: DataBarFill): string {
  return fill === "gradient" ? `linear-gradient(to right, ${color}, ${color}33)` : color;
}

/** Horizontal bar swatch used in the dropdown button. */
function BarSwatch({ color, fill }: { color: string; fill: DataBarFill }) {
  return (
    <span className="flex h-5 w-14 shrink-0 items-center overflow-hidden rounded-[2px] border border-[#e5e6eb] bg-white px-[2px]">
      <span className="block h-3 w-[78%] rounded-[1px]" style={{ background: barFill(color, fill) }} />
    </span>
  );
}

/** Mini spreadsheet-cell preview (stacked bars of decreasing width). */
function MiniGrid({ color, fill }: { color: string; fill: DataBarFill }) {
  const widths = ["90%", "65%", "45%", "30%"];
  return (
    <span className="flex h-8 w-9 flex-col justify-center gap-[2px] rounded-[2px] border border-[#d0d3d9] bg-white p-[3px]">
      {widths.map((w, i) => (
        <span key={i} className="h-[3px] rounded-[1px]" style={{ width: w, background: barFill(color, fill) }} />
      ))}
    </span>
  );
}

function labelFor(sel: DataBarSelection | null): string {
  if (!sel) return "Select a style";
  return DATA_BAR_LIST.find((c) => c.id === sel.colorId)?.label ?? "Data Bar";
}

export function DataBarsPicker({ selected, onSelect }: DataBarsPickerProps) {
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

  const selColor = selected ? DATA_BAR_LIST.find((c) => c.id === selected.colorId)?.color ?? "#1e8bcd" : "#1e8bcd";

  const Section = ({ fill }: { fill: DataBarFill }) => (
    <>
      <div className="px-3 pb-1 pt-2 text-[13px] font-semibold text-[#1f2329]">
        {fill === "gradient" ? "Gradient Fill" : "Solid Fill"}
      </div>
      <div className="grid grid-cols-4 gap-2 px-3">
        {DATA_BAR_LIST.map((c) => {
          const isSel = selected?.fill === fill && selected.colorId === c.id;
          return (
            <button
              key={`${fill}-${c.id}`}
              type="button"
              title={`${c.label} (${fill})`}
              aria-label={`${c.label} ${fill}`}
              aria-pressed={isSel}
              onClick={() => { onSelect({ fill, colorId: c.id }); setOpen(false); }}
              className={[
                "flex items-center justify-center rounded-md border p-1",
                isSel ? "border-[#2563eb] ring-1 ring-[#2563eb]" : "border-transparent hover:border-[#b0b3b8]",
              ].join(" ")}
            >
              <MiniGrid color={c.color} fill={fill} />
            </button>
          );
        })}
      </div>
    </>
  );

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
        {selected && <BarSwatch color={selColor} fill={selected.fill} />}
        <span className="flex-1 truncate">{labelFor(selected)}</span>
        <svg viewBox="0 0 16 16" className={`h-4 w-4 shrink-0 text-[#646a73] ${open ? "rotate-180" : ""}`} fill="none" stroke="currentColor" strokeWidth="1.5">
          <path d="M4 6l4 4 4-4" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </button>

      {open && (
        <div className="absolute left-0 right-0 top-[calc(100%+4px)] z-50 rounded-md border border-[#e5e6eb] bg-white pb-1 shadow-[0_6px_24px_rgba(0,0,0,0.12)]">
          <Section fill="gradient" />
          <Section fill="solid" />
          <div className="mt-1 border-t border-[#f0f0f0] px-3 py-2 text-[13px] text-[#1f2329]">Custom Formatting</div>
        </div>
      )}
    </div>
  );
}

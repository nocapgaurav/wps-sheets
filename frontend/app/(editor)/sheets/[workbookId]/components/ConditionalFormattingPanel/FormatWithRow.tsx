"use client";

// "Format with" section of the New Formatting Rule panel: a preset selector
// (123 swatch + label) plus the B/I/U/strike toolbar that layers a custom
// text style over the chosen preset. Color/border/fill buttons are visual
// placeholders for now (wired in a later pass).

import { useEffect, useRef, useState } from "react";
import { FORMAT_PRESETS, type CustomFormat, type FormatPreset } from "./panelOptions";

interface FormatWithRowProps {
  preset: FormatPreset;
  onPresetChange: (preset: FormatPreset) => void;
  custom: CustomFormat;
  onCustomChange: (custom: CustomFormat) => void;
}

function Swatch({ preset }: { preset: FormatPreset }) {
  return (
    <span
      className="flex h-6 w-9 shrink-0 items-center justify-center rounded-[3px] border border-[#e5e6eb] text-[11px] font-semibold"
      style={{ backgroundColor: preset.bg || "#fff", color: preset.fc || "#1f2329" }}
    >
      123
    </span>
  );
}

export function FormatWithRow({ preset, onPresetChange, custom, onCustomChange }: FormatWithRowProps) {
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

  const toggle = (k: keyof CustomFormat) => onCustomChange({ ...custom, [k]: !custom[k] });

  const ToolBtn = ({
    active, onClick, label, children,
  }: { active?: boolean; onClick?: () => void; label: string; children: React.ReactNode }) => (
    <button
      type="button"
      aria-label={label}
      aria-pressed={active}
      onClick={onClick}
      className={[
        "flex h-8 w-8 items-center justify-center rounded text-[#1f2329] hover:bg-[#f2f3f5]",
        active ? "bg-[#e8f0fe] text-[#2563eb]" : "",
      ].join(" ")}
    >
      {children}
    </button>
  );

  return (
    <div className="space-y-2">
      {/* Preset selector with 123 swatch */}
      <div ref={ref} className="relative">
        <button
          type="button"
          onClick={() => setOpen((o) => !o)}
          className={[
            "flex h-10 w-full items-center gap-2 rounded-md border bg-white px-2 text-left text-[14px] text-[#1f2329]",
            open ? "border-[#2563eb] ring-1 ring-[#2563eb]" : "border-[#dadce0] hover:border-[#b0b3b8]",
          ].join(" ")}
        >
          <Swatch preset={preset} />
          <span className="flex-1 truncate">{preset.label}</span>
          <svg viewBox="0 0 16 16" className={`h-4 w-4 shrink-0 text-[#646a73] ${open ? "rotate-180" : ""}`} fill="none" stroke="currentColor" strokeWidth="1.5">
            <path d="M4 6l4 4 4-4" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </button>
        {open && (
          <div className="absolute left-0 right-0 top-[calc(100%+4px)] z-50 rounded-md border border-[#e5e6eb] bg-white py-1 shadow-[0_6px_24px_rgba(0,0,0,0.12)]">
            {FORMAT_PRESETS.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => { onPresetChange(p); setOpen(false); }}
                className="flex w-full items-center gap-2 px-2 py-1.5 text-left text-[14px] hover:bg-[#f2f3f5]"
              >
                <Swatch preset={p} />
                <span className="truncate">{p.label}</span>
              </button>
            ))}
          </div>
        )}
      </div>

      {/* B / I / U / strike + color/border/fill */}
      <div className="flex items-center gap-0.5 rounded-md border border-[#e5e6eb] px-1 py-0.5">
        <ToolBtn label="Bold" active={custom.bold} onClick={() => toggle("bold")}>
          <span className="text-[15px] font-bold">B</span>
        </ToolBtn>
        <ToolBtn label="Italic" active={custom.italic} onClick={() => toggle("italic")}>
          <span className="text-[15px] font-serif italic">I</span>
        </ToolBtn>
        <ToolBtn label="Underline" active={custom.underline} onClick={() => toggle("underline")}>
          <span className="text-[15px] underline">U</span>
        </ToolBtn>
        <ToolBtn label="Strikethrough" active={custom.strikethrough} onClick={() => toggle("strikethrough")}>
          <span className="text-[15px] line-through">ab</span>
        </ToolBtn>
        <span className="mx-1 h-5 w-px bg-[#e5e6eb]" />
        <ToolBtn label="Font color">
          <span className="flex flex-col items-center leading-none"><span className="text-[13px] font-semibold">A</span><span className="mt-px h-[3px] w-3.5 rounded-[1px] bg-[#d13438]" /></span>
        </ToolBtn>
        <ToolBtn label="Borders">
          <svg viewBox="0 0 16 16" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.2"><rect x="2.5" y="2.5" width="11" height="11" /></svg>
        </ToolBtn>
        <ToolBtn label="Fill color">
          <svg viewBox="0 0 16 16" className="h-4 w-4" fill="currentColor"><path d="M3 9l5-5 4 4-5 5a1 1 0 01-1.4 0L3 10.4A1 1 0 013 9z" opacity="0.85" /></svg>
        </ToolBtn>
      </div>
    </div>
  );
}

"use client";

// WPS Icon Sets selector: a dropdown whose button shows the chosen set's icons
// + label (e.g. "3 Arrows (Colored)"); the flyout groups sets by Directional /
// Shapes / Indicators / Ratings, each a 2-column list of icon previews.

import { useEffect, useRef, useState } from "react";
import { ICON_SET_CONFIGS } from "@/sheets/conditionalFormatting/configs";
import { CFIconGlyph } from "../CFIconGlyph";
import { ICON_SET_GROUPS, ICON_SET_LABELS } from "./panelOptions";

interface IconSetsPickerProps {
  selected: string | null;
  onSelect: (setId: string) => void;
}

function IconRow({ setId }: { setId: string }) {
  const count = ICON_SET_CONFIGS[setId]?.iconCount ?? 3;
  return (
    <span className="flex items-center gap-0.5">
      {Array.from({ length: count }, (_, i) => (
        <CFIconGlyph key={i} setId={setId} index={i} count={count} size={15} />
      ))}
    </span>
  );
}

export function IconSetsPicker({ selected, onSelect }: IconSetsPickerProps) {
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
        {selected && <IconRow setId={selected} />}
        <span className="flex-1 truncate">{selected ? ICON_SET_LABELS[selected] ?? selected : "Select an icon set"}</span>
        <svg viewBox="0 0 16 16" className={`h-4 w-4 shrink-0 text-[#646a73] ${open ? "rotate-180" : ""}`} fill="none" stroke="currentColor" strokeWidth="1.5">
          <path d="M4 6l4 4 4-4" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </button>

      {open && (
        <div className="absolute left-0 right-0 top-[calc(100%+4px)] z-50 max-h-[360px] overflow-y-auto rounded-md border border-[#e5e6eb] bg-white pb-1 shadow-[0_6px_24px_rgba(0,0,0,0.12)]">
          {ICON_SET_GROUPS.map(({ group, sets }) => (
            <div key={group} className="px-3 pt-2">
              <div className="mb-1 text-[13px] font-semibold text-[#1f2329]">{group}</div>
              <div className="grid grid-cols-2 gap-x-4 gap-y-1">
                {sets.map((setId) => {
                  const isSel = setId === selected;
                  return (
                    <button
                      key={setId}
                      type="button"
                      title={ICON_SET_LABELS[setId] ?? setId}
                      aria-label={setId}
                      aria-pressed={isSel}
                      onClick={() => { onSelect(setId); setOpen(false); }}
                      className={[
                        "flex items-center rounded px-1 py-1",
                        isSel ? "bg-[#e8f0fe] ring-1 ring-[#2563eb]" : "hover:bg-[#f2f3f5]",
                      ].join(" ")}
                    >
                      <IconRow setId={setId} />
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

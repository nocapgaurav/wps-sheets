"use client";

// WPS-style font picker — search box, "Recently Used" + "Recommended" +
// "All Fonts" sections, scrollable, each font name rendered in its own
// typeface, checkmark on the active font. Portal-rendered so it escapes the
// toolbar's overflow clipping.

import { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { ChevronDownIcon } from "@/sheets/ui/icons/AppIcons";
import { useDropdownPosition } from "@/sheets/hooks/useDropdownPosition";
import {
  ALL_FONTS,
  RECOMMENDED_FONTS,
  getRecentFonts,
  addRecentFont,
} from "@/sheets/constants/fonts";

interface FontPickerProps {
  value: string;
  onChange: (font: string) => void;
}

function CheckIcon() {
  return (
    <svg viewBox="0 0 16 16" className="h-3.5 w-3.5" fill="none" stroke="#2D7BFF" strokeWidth="1.8">
      <path d="M3.5 8.5l3 3 6-7" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function FontRow({
  font,
  active,
  onPick,
}: {
  font: string;
  active: boolean;
  onPick: (f: string) => void;
}) {
  return (
    <button
      type="button"
      role="menuitem"
      // Preserve the cell editor's focus + caret while picking a font — without
      // this, clicking the row blurs the editor and the pending-style apply
      // can't restore the caret reliably.
      onMouseDown={(e) => e.preventDefault()}
      onClick={() => onPick(font)}
      // content-visibility:auto skips layout + font-family resolution for rows
      // scrolled out of view, so opening the list resolves only the ~15 visible
      // fonts instead of all 162 at once (that synchronous webfont burst froze
      // the dropdown). contain-intrinsic-size reserves each row's height so the
      // scrollbar stays stable. Behavior-neutral perf hint.
      className="flex w-full items-center justify-between gap-2 rounded px-3 py-1.5 text-left hover:bg-[#f3f4f6] [content-visibility:auto] [contain-intrinsic-size:0_30px]"
      style={{ fontFamily: `"${font}"`, fontSize: 15 }}
      title={font}
    >
      <span className="flex items-center gap-2 truncate">
        <span className="flex w-4 shrink-0 justify-center">{active && <CheckIcon />}</span>
        <span className="truncate">{font}</span>
      </span>
    </button>
  );
}

export function FontPicker({ value, onChange }: FontPickerProps) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [recent, setRecent] = useState<string[]>([]);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const pos = useDropdownPosition({ triggerRef, menuRef, open, width: 280 });

  useEffect(() => {
    if (!open) return;
    setRecent(getRecentFonts());
    setSearch("");
  }, [open]);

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

  const handlePick = (font: string) => {
    addRecentFont(font);
    onChange(font);
    setOpen(false);
  };

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return null;
    return ALL_FONTS.filter((f) => f.toLowerCase().includes(q));
  }, [search]);

  return (
    <div className="relative">
      <button
        ref={triggerRef}
        type="button"
        // Preserve cell-editor focus when toggling the dropdown — without this
        // a mid-edit user loses the caret as soon as they click the trigger,
        // and the picked font ends up applying to the whole cell (or not at
        // all) instead of the next typed characters.
        onMouseDown={(e) => e.preventDefault()}
        onClick={() => setOpen((v) => !v)}
        className={[
          "flex h-8 w-[92px] items-center gap-0.5 rounded px-2 text-[12px] font-medium text-wps-text-primary transition-colors",
          open ? "bg-gray-100" : "hover:bg-gray-100",
        ].join(" ")}
        aria-haspopup="true"
        aria-expanded={open}
      >
        <span className="truncate flex-1 text-left">{value}</span>
        <ChevronDownIcon className="h-3 w-3 shrink-0" />
      </button>

      {open && typeof document !== "undefined" &&
        createPortal(
          <div
            ref={menuRef}
            data-fontpicker-dropdown
            style={{ position: "fixed", top: pos.top, left: pos.left, zIndex: 2000, width: 280 }}
            className="rounded-[6px] border border-[#e5e7eb] bg-white py-2 shadow-[0_6px_20px_rgba(0,0,0,0.16)]"
          >
            {/* Search box */}
            <div className="px-3 pb-2">
              <div className="flex h-8 items-center gap-2 rounded-md border border-[#e5e7eb] px-2 focus-within:border-[#2D7BFF]">
                <svg viewBox="0 0 16 16" className="h-3.5 w-3.5 shrink-0" fill="none" stroke="#9aa0a6" strokeWidth="1.5">
                  <circle cx="7" cy="7" r="4.5" />
                  <path d="M11 11l3 3" strokeLinecap="round" />
                </svg>
                <input
                  // Intentionally NOT autoFocused — autoFocus would steal focus
                  // from a mid-edit cell editor on dropdown open, breaking the
                  // rich-text font apply. Users who want to search can click.
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder=""
                  className="w-full border-0 bg-transparent text-[13px] outline-none placeholder:text-[#9aa0a6]"
                />
              </div>
            </div>

            {/* Scrollable list */}
            <div className="max-h-[360px] overflow-y-auto px-1">
              {filtered ? (
                filtered.length > 0 ? (
                  filtered.map((f) => (
                    <FontRow key={f} font={f} active={f === value} onPick={handlePick} />
                  ))
                ) : (
                  <div className="px-3 py-4 text-center text-[12px] text-[#9aa0a6]">No fonts found</div>
                )
              ) : (
                <>
                  {recent.length > 0 && (
                    <>
                      <div className="px-3 pb-1 pt-1 text-[13px] font-semibold text-wps-text-primary">
                        Recently Used
                      </div>
                      {recent.map((f) => (
                        <FontRow key={`recent-${f}`} font={f} active={f === value} onPick={handlePick} />
                      ))}
                    </>
                  )}

                  <div className="px-3 pb-1 pt-2 text-[13px] font-semibold text-wps-text-primary">
                    Recommended
                  </div>
                  {RECOMMENDED_FONTS.map((f) => (
                    <FontRow key={`rec-${f}`} font={f} active={f === value} onPick={handlePick} />
                  ))}

                  <div className="px-3 pb-1 pt-2 text-[13px] font-semibold text-wps-text-primary">
                    All Fonts
                  </div>
                  {ALL_FONTS.map((f) => (
                    <FontRow key={`all-${f}`} font={f} active={f === value} onPick={handlePick} />
                  ))}
                </>
              )}
            </div>
          </div>,
          document.body,
        )}
    </div>
  );
}

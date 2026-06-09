"use client";

// Colour picker shown under "Order" when a level sorts by Cell/Font colour.
// Lists the distinct colours found in the chosen column plus a default option:
//   • Font colour → "Auto"  (checkbox glyph)
//   • Cell colour → "None"  (no-fill diagonal-slash glyph)
// Mirrors the WPS reference popups (screenshots 5.14.53 / 5.14.59).

import { useState, useRef, useEffect, useLayoutEffect } from "react";
import { createPortal } from "react-dom";
import { ChevronDownIcon } from "@/sheets/ui/icons/AppIcons";

interface ColorSwatchSelectProps {
  /** Selected colour hex, or "" for the Auto / None default. */
  value: string;
  colors: string[];
  variant: "font" | "cell";
  onChange: (color: string) => void;
}

const AUTO_LABEL = "Auto";
const NONE_LABEL = "None";

/** Default-option glyph: a checked black box (font) or a no-fill slash (cell). */
function DefaultGlyph({ variant }: { variant: "font" | "cell" }) {
  if (variant === "font") {
    return (
      <span className="flex h-[18px] w-[18px] items-center justify-center rounded-[3px] bg-[#1f1f1f]">
        <svg viewBox="0 0 16 16" className="h-3 w-3" fill="none">
          <path d="M3.5 8.4l2.6 2.6L12.5 4.8" stroke="#fff" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </span>
    );
  }
  return (
    <span className="flex h-[18px] w-[18px] items-center justify-center rounded-[3px] border border-[#d9d9d9] bg-white">
      <svg viewBox="0 0 16 16" className="h-[18px] w-[18px]" fill="none">
        <path d="M3 13L13 3" stroke="#9aa0a6" strokeWidth="1.2" strokeLinecap="round" />
      </svg>
    </span>
  );
}

export function ColorSwatchSelect({ value, colors, variant, onChange }: ColorSwatchSelectProps) {
  const [open, setOpen] = useState(false);
  const [pos, setPos] = useState({ top: 0, left: 0, width: 0 });
  const triggerRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  const defaultLabel = variant === "font" ? AUTO_LABEL : NONE_LABEL;

  useLayoutEffect(() => {
    if (!open || !triggerRef.current) return;
    const r = triggerRef.current.getBoundingClientRect();
    setPos({ top: r.bottom + 4, left: r.left, width: r.width });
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
    document.addEventListener("mousedown", onDown, true);
    return () => document.removeEventListener("mousedown", onDown, true);
  }, [open]);

  return (
    <div className="relative w-full">
      <button
        ref={triggerRef}
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
        className={[
          "flex h-9 w-full items-center justify-between gap-1 rounded-md border bg-white px-2.5 text-[13px] text-wps-text-primary transition-colors",
          open ? "border-[#2C72E0]" : "border-[#dcdfe5] hover:border-[#b7bbc2]",
        ].join(" ")}
      >
        <span className="flex min-w-0 flex-1 items-center gap-2">
          {value ? (
            <span
              className="inline-block h-[18px] w-full max-w-[120px] rounded-[2px] border border-[#d9d9d9]"
              style={{ backgroundColor: value }}
            />
          ) : (
            <span className="truncate">{defaultLabel}</span>
          )}
        </span>
        <ChevronDownIcon
          className={["h-3 w-3 shrink-0 text-wps-text-secondary transition-transform", open ? "rotate-180" : ""].join(" ")}
        />
      </button>

      {open && typeof document !== "undefined" &&
        createPortal(
          <div
            ref={menuRef}
            role="listbox"
            className="fixed z-[100060] rounded-lg border border-[rgba(13,13,13,0.1)] bg-white p-1.5 shadow-[0_8px_24px_0_rgba(13,13,13,0.16)]"
            style={{ top: pos.top, left: pos.left, minWidth: Math.max(pos.width, 140) }}
          >
            {colors.length > 0 && (
              <div className="mb-1 grid grid-cols-[repeat(5,24px)] gap-1.5 p-1">
                {colors.map((color) => (
                  <button
                    key={color}
                    type="button"
                    role="option"
                    aria-selected={color === value}
                    title={color}
                    onClick={() => { onChange(color); setOpen(false); }}
                    className={[
                      "h-6 w-6 shrink-0 cursor-pointer rounded-[3px] border border-[#d9d9d9]",
                      color === value
                        ? "outline outline-2 outline-offset-1 outline-[#2C72E0]"
                        : "hover:outline hover:outline-2 hover:outline-offset-1 hover:outline-[#2C72E0]",
                    ].join(" ")}
                    style={{ backgroundColor: color }}
                  />
                ))}
              </div>
            )}
            <button
              type="button"
              role="option"
              aria-selected={value === ""}
              onClick={() => { onChange(""); setOpen(false); }}
              className={[
                "flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left text-[13px] hover:bg-[#f3f4f6]",
                value === "" ? "text-[#2C72E0]" : "text-wps-text-primary",
              ].join(" ")}
            >
              <DefaultGlyph variant={variant} />
              <span>{defaultLabel}</span>
            </button>
          </div>,
          document.body,
        )}
    </div>
  );
}

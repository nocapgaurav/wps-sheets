"use client";

// WPS-styled portal dropdown for the Custom Sort dialog. The trigger shows the
// selected label + chevron; the popup lists options with a blue checkmark +
// blue text on the active row (matches the reference screenshots).

import { useState, useRef, useEffect, useLayoutEffect } from "react";
import { createPortal } from "react-dom";
import { ChevronDownIcon, CheckmarkIcon } from "@/sheets/ui/icons/AppIcons";

export interface SelectOption {
  value: string | number;
  label: string;
  disabled?: boolean;
}

interface CustomSelectProps {
  value: string | number;
  options: SelectOption[];
  onChange: (value: string | number) => void;
  disabled?: boolean;
  /** Placeholder shown when no option matches (e.g. an unselected column). */
  placeholder?: string;
  /** Fixed popup width (px). Defaults to the trigger width. */
  menuWidth?: number;
  ariaLabel?: string;
}

export function CustomSelect({
  value,
  options,
  onChange,
  disabled = false,
  placeholder = "",
  menuWidth,
  ariaLabel,
}: CustomSelectProps) {
  const [open, setOpen] = useState(false);
  const [pos, setPos] = useState({ top: 0, left: 0, width: 0 });
  const triggerRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  const selected = options.find((o) => o.value === value) ?? null;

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
        disabled={disabled}
        aria-label={ariaLabel}
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={() => !disabled && setOpen((v) => !v)}
        className={[
          "flex h-9 w-full items-center justify-between gap-1 rounded-md border bg-white px-2.5 text-[13px] text-wps-text-primary transition-colors",
          disabled
            ? "cursor-not-allowed border-[#e5e6eb] text-[#bcc0c7]"
            : open
              ? "border-[#2C72E0] cursor-pointer"
              : "border-[#dcdfe5] hover:border-[#b7bbc2] cursor-pointer",
        ].join(" ")}
      >
        <span className="truncate text-left">
          {selected ? selected.label : <span className="text-[#bcc0c7]">{placeholder}</span>}
        </span>
        <ChevronDownIcon
          className={[
            "h-3 w-3 shrink-0 text-wps-text-secondary transition-transform",
            open ? "rotate-180" : "",
          ].join(" ")}
        />
      </button>

      {open && typeof document !== "undefined" &&
        createPortal(
          <div
            ref={menuRef}
            role="listbox"
            className="fixed z-[100060] max-h-[260px] overflow-y-auto rounded-lg border border-[rgba(13,13,13,0.1)] bg-white py-1.5 shadow-[0_8px_24px_0_rgba(13,13,13,0.16)]"
            style={{ top: pos.top, left: pos.left, minWidth: menuWidth ?? pos.width }}
          >
            {options.map((opt) => {
              const active = opt.value === value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  role="option"
                  aria-selected={active}
                  disabled={opt.disabled}
                  onClick={() => {
                    if (opt.disabled) return;
                    onChange(opt.value);
                    setOpen(false);
                  }}
                  className={[
                    "flex w-full items-center gap-2 px-3 py-1.5 text-left text-[13px] whitespace-nowrap",
                    opt.disabled
                      ? "cursor-not-allowed text-[#bcc0c7]"
                      : active
                        ? "text-[#2C72E0] hover:bg-[#f3f4f6]"
                        : "text-wps-text-primary hover:bg-[#f3f4f6]",
                  ].join(" ")}
                >
                  <span className="flex h-3.5 w-3.5 shrink-0 items-center justify-center">
                    {active && <CheckmarkIcon className="h-3.5 w-3.5 text-[#2C72E0]" />}
                  </span>
                  <span className="flex-1">{opt.label}</span>
                </button>
              );
            })}
          </div>,
          document.body,
        )}
    </div>
  );
}

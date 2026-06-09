"use client";

// FormatButton — the WPS "Format" pill in the Home ribbon. Click opens the
// Format-as-Table dropdown (20 styles + Head Row / First Column / Banded
// toggles). Right-click surfaces the secondary actions (Format Cells…, Row
// Height…, Column Width…) that the previous menu carried.

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { FormatPencilIcon } from "@/sheets/ui/icons/AppIcons";
import {
  FormatAsTableDropdown,
  type TableStyle,
  type TableStyleOptions,
} from "../FormatAsTableDropdown";

// Chevron used by the Format trigger — matches the WPS reference SVG exactly
// (12×12 viewBox 16, 1.2px stroke, secondary-icon color #6B6B6B).
function FormatChevron() {
  return (
    <svg
      width="12"
      height="12"
      viewBox="0 0 16 16"
      fill="none"
      aria-hidden="true"
    >
      <path
        d="M12 6.5L8.00718 10H7.99262L4 6.5"
        stroke="#6B6B6B"
        strokeWidth="1.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

interface FormatButtonProps {
  onApplyTableStyle?: (style: TableStyle, options: TableStyleOptions) => void;
  onOpenFormatCells?: () => void;
  onRowHeight?: () => void;
  onColumnWidth?: () => void;
}

export function FormatButton({
  onApplyTableStyle,
  // onOpenFormatCells: intentionally unbound — the Format Cells… entry is
  // disabled until the WPS-parity modal is rebuilt. Kept in the props
  // interface so callers (HomeRibbon) don't have to change when it's wired
  // back up.
  onRowHeight,
  onColumnWidth,
}: FormatButtonProps) {
  const btnRef = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(false);
  const [ctxMenu, setCtxMenu] = useState<{ x: number; y: number } | null>(null);
  // Toggle state lives here so it survives open/close cycles.
  const [options, setOptions] = useState<TableStyleOptions>({
    headRow: true,
    firstColumn: false,
    bandedRows: true,
    bandedColumns: false,
  });

  // Close right-click menu on outside click / Escape.
  useEffect(() => {
    if (!ctxMenu) return;
    const onDown = () => setCtxMenu(null);
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") setCtxMenu(null); };
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [ctxMenu]);

  return (
    <>
      <button
        ref={btnRef}
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        title="Format as Table"
        onClick={() => setOpen((v) => !v)}
        onContextMenu={(e) => {
          e.preventDefault();
          setCtxMenu({ x: e.clientX, y: e.clientY });
        }}
        className={[
          "flex h-8 items-center gap-1 rounded px-1.5 transition-colors cursor-pointer",
          open
            ? "bg-wps-border-strong text-wps-text-primary"
            : "text-wps-text-primary hover:bg-wps-border",
        ].join(" ")}
      >
        <span className="flex h-[18px] w-[18px] items-center justify-center">
          <FormatPencilIcon className="h-[18px] w-[18px]" />
        </span>
        <span className="text-[12px] leading-none font-medium whitespace-nowrap">
          Format
        </span>
        <span className="ml-0.5 flex h-3 w-3 items-center justify-center">
          <FormatChevron />
        </span>
      </button>

      <FormatAsTableDropdown
        isOpen={open}
        onClose={() => setOpen(false)}
        anchorRef={btnRef}
        onApply={(style, opts) => onApplyTableStyle?.(style, opts)}
        options={options}
        onOptionsChange={setOptions}
      />

      {/* Secondary right-click menu — preserves the previous Format ▾ items. */}
      {ctxMenu && typeof document !== "undefined" &&
        createPortal(
          <div
            style={{
              position: "fixed",
              top: ctxMenu.y,
              left: ctxMenu.x,
              zIndex: 1200,
            }}
            className="min-w-[160px] rounded-[4px] border border-[#e5e7eb] bg-white py-1 shadow-[0_4px_12px_rgba(0,0,0,0.12)]"
            onMouseDown={(e) => e.stopPropagation()}
            onClick={() => setCtxMenu(null)}
          >
            {/* Format Cells…: disabled until the WPS-parity modal is rebuilt;
                the divergent dialog used to open here is no longer mounted. */}
            <button
              type="button"
              disabled
              className="w-full cursor-default px-4 py-1.5 text-left text-[12px] leading-[18px] text-[#bcc0c7]"
            >
              Format Cells…
            </button>
            <button
              type="button"
              onClick={onRowHeight}
              className="w-full px-4 py-1.5 text-left text-[12px] leading-[18px] text-wps-text-primary hover:bg-[#f3f4f6]"
            >
              Row Height…
            </button>
            <button
              type="button"
              onClick={onColumnWidth}
              className="w-full px-4 py-1.5 text-left text-[12px] leading-[18px] text-wps-text-primary hover:bg-[#f3f4f6]"
            >
              Column Width…
            </button>
          </div>,
          document.body,
        )}
    </>
  );
}

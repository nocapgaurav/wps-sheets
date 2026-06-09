"use client";

// FormatAsTableDropdown — WPS "Format" toolbar dropdown showing the 30
// recommended table styles + 4 toggles (Head Row / First Column / Banded Rows /
// Banded Columns). Single "Recommended Style" section laid out as a 6-col × 5-row
// grid.
//
// Tile geometry ported VERBATIM from the reference WPS gallery: a 56×40 hit area
// wrapping a 54×38 framed box, which holds 4 rows × 4 cells, each cell carrying a
// centered "text" dash. The four toggles drive what each tile shows so the user
// sees their actual choice live (the gallery is reactive, like rl_excel).

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useDropdownPosition } from "@/sheets/hooks/useDropdownPosition";
import {
  RECOMMENDED_STYLES,
  TICK_COLOR,
  readableText,
  type TableStyle,
} from "./tableStyles";

export interface TableStyleOptions {
  headRow: boolean;
  firstColumn: boolean;
  bandedRows: boolean;
  bandedColumns: boolean;
}

export interface FormatAsTableDropdownProps {
  isOpen: boolean;
  onClose: () => void;
  anchorRef: React.RefObject<HTMLButtonElement | HTMLDivElement | null>;
  onApply: (style: TableStyle, options: TableStyleOptions) => void;
  /** Persisted toggle state — kept by the parent so it survives open/close. */
  options: TableStyleOptions;
  onOptionsChange: (next: TableStyleOptions) => void;
}

const DROPDOWN_W = 432;
const ROWS = [0, 1, 2, 3];
const COLS = [0, 1, 2, 3];

// ── Preview tile (56×40 wrapper, 54×38 framed box) ─────────────────────────
interface PreviewProps {
  style: TableStyle;
  options: TableStyleOptions;
  selected?: boolean;
  onClick: () => void;
}

function StylePreview({ style, options, selected, onClick }: PreviewProps) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const [tip, setTip] = useState<{ top: number; left: number } | null>(null);

  const showTip = () => {
    if (!wrapRef.current) return;
    const r = wrapRef.current.getBoundingClientRect();
    setTip({ top: r.bottom + 8, left: r.left + r.width / 2 });
  };

  // Outer frame — every style boxes top + bottom; "all" also boxes left + right.
  const frameSide = (side: "top" | "bottom" | "left" | "right"): string => {
    const on = style.frameSides === "all" || side === "top" || side === "bottom";
    return on ? `1px solid ${style.frameColor}` : "none";
  };

  // Styles 15–24 ignore Head Row; only styles 25–30 honor First Column.
  const headRow = options.headRow && style.headRowEffect;
  const firstCol = options.firstColumn && style.firstColEffect;

  // Body banding — identical math to applyTableStyle.ts (reference parity).
  //   effRow = headRow ? (r - 1) : r        (r is 0..3)
  //   evenRow / evenCol → first body row / first column count as "even".
  //   both bands → OR logic; one band → its own parity; neither → oddFill.
  // Header row and First Column override with the style's accent fill.
  const cellFill = (r: number, c: number): string => {
    if (headRow && r === 0) return style.headerBg;
    if (firstCol && c === 0) return style.headerBg;
    // Pure-outline styles (1–6, 13) never fill-band — they only gain row lines.
    if (style.bandFill) {
      const eff = headRow ? r - 1 : r;
      const evenRow = eff % 2 === 0;
      const evenCol = c % 2 === 0;
      if (options.bandedRows && options.bandedColumns) {
        return evenRow || evenCol ? style.evenFill : style.oddFill;
      }
      if (options.bandedRows) return evenRow ? style.evenFill : style.oddFill;
      if (options.bandedColumns) return evenCol ? style.evenFill : style.oddFill;
    }
    return style.oddFill;
  };

  // Per-cell dash colour — header text on accent-filled cells (header row /
  // first column); on a dark banded fill use a light dash, else the normal tick.
  const tickColor = (r: number, c: number): string => {
    if (headRow && r === 0) return style.headerText;
    if (firstCol && c === 0) return style.headerText;
    return readableText(cellFill(r, c)) === "#ffffff" ? "#d9d9d9" : TICK_COLOR;
  };

  // Row separators — the header row always gets a black underline when Head Row
  // is on; body rows get the style's inner row lines on the first 3 rows
  // (n-1 separators for 4 rows). Both drawn in INNER_LINE (#0d0d0d).
  // Inner separators use the design's own colour (frame/accent).
  const line = style.innerLineColor;
  // Pure-outline styles (1–6, 13) gain row / column separators when Banded
  // Rows / Columns is ticked, in lieu of fill banding.
  const showRowLines =
    style.rowLines || (options.bandedRows && !style.bandFill);
  const showColLines =
    style.colLines || (options.bandedColumns && !style.bandFill);
  const rowBottom = (r: number): string => {
    if (headRow && r === 0) return `1px solid ${line}`;
    return showRowLines && r < 3 ? `1px solid ${line}` : "none";
  };
  const colRight = (c: number): string =>
    showColLines && c < 3 ? `1px solid ${line}` : "none";

  return (
    <div
      ref={wrapRef}
      className="relative inline-flex items-center justify-center"
      style={{ width: 56, height: 40 }}
      onMouseEnter={showTip}
      onMouseLeave={() => setTip(null)}
      onClick={onClick}
    >
      <button
        type="button"
        title={style.tooltip}
        className={[
          "p-0 bg-white cursor-pointer overflow-hidden flex-shrink-0 rounded-[1px]",
          selected ? "outline outline-2 outline-[#0078d4]" : "",
        ].join(" ")}
        style={{
          width: 54,
          height: 38,
          boxSizing: "border-box",
          display: "flex",
          flexDirection: "column",
          backgroundColor: "#ffffff",
          borderTop: frameSide("top"),
          borderBottom: frameSide("bottom"),
          borderLeft: frameSide("left"),
          borderRight: frameSide("right"),
        }}
      >
        {ROWS.map((r) => (
          <div
            key={r}
            style={{
              flex: 1,
              display: "flex",
              flexDirection: "row",
              borderBottom: rowBottom(r),
            }}
          >
            {COLS.map((c) => (
              <div
                key={c}
                style={{
                  flex: 1,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  backgroundColor: cellFill(r, c),
                  borderRight: colRight(c),
                }}
              >
                <span
                  style={{
                    width: "62%",
                    height: 0,
                    borderTop: `${
                      firstCol && c === 0 ? 1 : 0.5
                    }px solid ${tickColor(r, c)}`,
                  }}
                />
              </div>
            ))}
          </div>
        ))}
      </button>
      {tip &&
        typeof document !== "undefined" &&
        createPortal(
          <div
            style={{
              position: "fixed",
              top: tip.top,
              left: tip.left,
              transform: "translateX(-50%)",
              zIndex: 1101,
            }}
            className="pointer-events-none rounded bg-white border border-[#d1d1d1] px-2.5 py-1.5 text-[12px] text-[#242424] shadow-[0_2px_8px_rgba(0,0,0,0.15)] whitespace-nowrap"
            role="tooltip"
          >
            {style.tooltip}
          </div>,
          document.body,
        )}
    </div>
  );
}

// ── Section header (ribbon icon + "Recommended Style" label) ──────────────
function SectionHeader() {
  return (
    <div className="flex items-center gap-2 px-2 pt-2 pb-1">
      <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
        <g stroke="#333333" strokeWidth="1">
          <path
            d="M14.0357 13.1327L14.4918 7.69821C14.564 6.95603 14.0746 6.28149 13.3538 6.09464C13.2581 6.06984 13.1585 6.06564 13.0596 6.06854L9.97051 6.42797C9.74226 6.45453 9.53939 6.22722 9.57165 6.00397C9.6422 5.51582 9.70889 4.76136 9.78094 3.94618C9.88584 2.75951 9.35414 1.99642 8.43775 1.55798C7.95157 1.32537 7.50687 1.8356 7.29961 2.32575C6.61278 4.56555 5.5 6 4.5 6.5H2.5C1.94772 6.5 1.5 6.94772 1.5 7.5V13.5C1.5 14.0523 1.94772 14.5 2.5 14.5H5H12.5028C13.2966 14.5 13.9604 13.908 14.0357 13.1327Z"
            strokeLinejoin="round"
            fill="none"
          />
          <path d="M4.5 6.5V14.5" strokeLinecap="round" strokeLinejoin="round" fill="none" />
        </g>
      </svg>
      <span className="text-[14px] leading-[22px] font-normal text-[rgba(13,13,13,0.9)]">
        Recommended Style
      </span>
    </div>
  );
}

// ── Checkbox row (Head Row / First Column / Banded Rows / Banded Columns) ──
interface CheckProps {
  checked: boolean;
  label: string;
  onChange: (v: boolean) => void;
}
function OptionCheck({ checked, label, onChange }: CheckProps) {
  return (
    <label className="inline-flex items-start min-h-[20px] cursor-pointer select-none">
      <input
        type="checkbox"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        className="mt-[3.5px] h-3 w-3 accent-[#0a6cff] cursor-pointer"
      />
      <span className="pl-1 text-[13px] leading-[20px] text-[rgba(13,13,13,0.9)] whitespace-nowrap">
        {label}
      </span>
    </label>
  );
}

// ── Main dropdown ──────────────────────────────────────────────────────────
export function FormatAsTableDropdown({
  isOpen,
  onClose,
  anchorRef,
  onApply,
  options,
  onOptionsChange,
}: FormatAsTableDropdownProps) {
  const dropdownRef = useRef<HTMLDivElement>(null);
  const [selected, setSelected] = useState<TableStyle | null>(null);

  // View-smart positioning: left-align to the trigger but FLIP to right-align
  // (open the gallery toward the alternate side) when it would clip the right
  // edge, and cap the height to the space below on short viewports.
  const pos = useDropdownPosition({
    triggerRef: anchorRef,
    menuRef: dropdownRef,
    open: isOpen,
    offset: 4,
    width: DROPDOWN_W,
  });

  useEffect(() => {
    if (!isOpen) return;
    const onDown = (e: MouseEvent) => {
      const t = e.target as Node;
      if (dropdownRef.current?.contains(t)) return;
      if (anchorRef.current?.contains(t)) return;
      onClose();
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("mousedown", onDown, true);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown, true);
      document.removeEventListener("keydown", onKey);
    };
  }, [isOpen, onClose, anchorRef]);

  if (!isOpen || typeof document === "undefined") return null;

  const handlePick = (style: TableStyle) => {
    setSelected(style);
    onApply(style, options);
    onClose();
  };

  return createPortal(
    <div
      ref={dropdownRef}
      role="menu"
      aria-label="Format as Table styles"
      style={{
        position: "fixed",
        top: pos.top,
        left: pos.left,
        zIndex: 1100,
        width: DROPDOWN_W,
        ...(pos.maxHeight ? { maxHeight: pos.maxHeight, overflowY: "auto" } : {}),
      }}
      className="bg-white border border-[#d6d6d6] rounded shadow-[0_8px_24px_rgba(0,0,0,0.18)] outline-none"
    >
      <SectionHeader />

      {/* Checkbox row. */}
      <div className="mx-4 mt-[5px] mb-2">
        <div className="flex flex-wrap gap-x-1 gap-y-1 px-2 py-[3px]">
          <div className="basis-[calc(33%-4px)] grow min-w-[90px]">
            <OptionCheck
              checked={options.headRow}
              label="Head Row"
              onChange={(v) => onOptionsChange({ ...options, headRow: v })}
            />
          </div>
          <div className="basis-[calc(33%-4px)] grow min-w-[100px]">
            <OptionCheck
              checked={options.firstColumn}
              label="First Column"
              onChange={(v) => onOptionsChange({ ...options, firstColumn: v })}
            />
          </div>
          <div className="basis-[calc(33%-4px)] grow min-w-[110px]">
            <OptionCheck
              checked={options.bandedRows}
              label="Banded Rows"
              onChange={(v) => onOptionsChange({ ...options, bandedRows: v })}
            />
          </div>
          <div className="basis-[calc(100%)] grow min-w-[125px]">
            <OptionCheck
              checked={options.bandedColumns}
              label="Banded Columns"
              onChange={(v) => onOptionsChange({ ...options, bandedColumns: v })}
            />
          </div>
        </div>
      </div>

      {/* 6-col × 5-row preview grid (56×40 tiles + 12px gap). */}
      <div className="px-3 pb-3">
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(6, 56px)",
            gap: 12,
            justifyContent: "center",
          }}
        >
          {RECOMMENDED_STYLES.map((style, idx) => (
            <StylePreview
              key={idx}
              style={style}
              options={options}
              selected={selected?.tooltip === style.tooltip}
              onClick={() => handlePick(style)}
            />
          ))}
        </div>
      </div>
    </div>,
    document.body,
  );
}

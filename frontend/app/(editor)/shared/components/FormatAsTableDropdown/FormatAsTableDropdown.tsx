"use client";

// FormatAsTableDropdown — WPS "Format" toolbar dropdown showing 25 recommended
// table styles + 4 toggles (Head Row / First Column / Banded Rows / Banded
// Columns). Single "Recommended Style" section with a 5-col × 5-row grid.
//
// Preview rendering ported VERBATIM from
// `rl_ms_excel_scratch/.../TableStylesDropdown/TableStylesDropdown.tsx`
// (the `TableStylePreview` component + cellLine helper). Tile sizing matches
// rl_excel's `.stylePreview` (62×46) and its module CSS.

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import {
  RECOMMENDED_STYLES,
  getPreviewRowBorderColor,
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

// ── Preview tile (62×46) — adapted from rl_excel's TableStylePreview ──────
// Renders a 5-col × 5-row mini-table: 1 header row + 4 body rows. The four
// dropdown toggles (Head Row / First Column / Banded Rows / Banded Columns)
// drive what each tile shows so the user sees their actual choice live.
//
// Toggle semantics (matches Excel/WPS behavior):
//  - headRow=false        → row 0 renders as a normal body row.
//  - bandedRows=false     → body rows all use oddRowBackgroundColor (no band).
//  - bandedColumns=true   → cols alternate even/odd within each body row,
//                           AND each header cell alternates too.
//  - firstColumn=true     → col 0 is filled with the style's accent
//                           (header bg) and its text colored with header line.

interface PreviewProps {
  style: TableStyle;
  options: TableStyleOptions;
  selected?: boolean;
  onClick: () => void;
}

function StylePreview({ style, options, selected, onClick }: PreviewProps) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const [tip, setTip] = useState<{ top: number; left: number } | null>(null);
  const rowBorderColor = getPreviewRowBorderColor(style);

  const showTip = () => {
    if (!wrapRef.current) return;
    const r = wrapRef.current.getBoundingClientRect();
    setTip({ top: r.bottom + 8, left: r.left + r.width / 2 });
  };

  const COLS = [0, 1, 2, 3, 4];
  const BODY_ROWS = [1, 2, 3, 4];

  // Body banding — identical math to applyTableStyle.ts (rl_excel parity).
  //   effectiveDataIndex = headRow ? (row - 1) : row    (row is 1..4)
  //   columnIndex        = c                            (c is 0..4)
  //   isEvenDataRow = effectiveDataIndex % 2 === 0       (first body row even)
  //   isEvenColumn  = columnIndex        % 2 === 0
  //   both bands → OR logic; one band → its own parity; neither → no fill.
  // `firstColumn` does NOT change body bg in rl_excel — it only bolds the
  // text. We mirror that here by rendering its tick line bold-weight.
  const bodyFill = (row: number, c: number): string => {
    const effectiveDataIndex = options.headRow ? row - 1 : row;
    const isEvenDataRow = effectiveDataIndex % 2 === 0;
    const isEvenColumn = c % 2 === 0;
    if (options.bandedRows && options.bandedColumns) {
      return isEvenDataRow || isEvenColumn
        ? style.evenRowBackgroundColor
        : style.oddRowBackgroundColor;
    }
    if (options.bandedRows) {
      return isEvenDataRow
        ? style.evenRowBackgroundColor
        : style.oddRowBackgroundColor;
    }
    if (options.bandedColumns) {
      return isEvenColumn
        ? style.evenRowBackgroundColor
        : style.oddRowBackgroundColor;
    }
    return style.oddRowBackgroundColor;
  };

  // Header cell fill — Head Row off → renders as a body row 0.
  const headerFill = (c: number): string => {
    if (!options.headRow) return bodyFill(0, c);
    return style.headerBackgroundColor;
  };

  // Tick line color per body cell — solid `cellLineColor`, but first-column
  // gets a stronger tint to reflect the "bold" behavior of First Column.
  const bodyLine = (c: number): string =>
    options.firstColumn && c === 0 ? style.headerLineColor : style.cellLineColor;

  return (
    <div
      ref={wrapRef}
      className="relative inline-block"
      onMouseEnter={showTip}
      onMouseLeave={() => setTip(null)}
      onClick={onClick}
    >
      <button
        type="button"
        title={style.tooltip}
        className={[
          "flex items-center justify-center w-[62px] h-[46px] p-[3px] rounded-[2px] bg-white cursor-pointer overflow-hidden flex-shrink-0 transition-colors",
          selected
            ? "border-2 border-[#0078d4]"
            : "border border-[#e1dfdd] hover:border-[#0078d4]",
        ].join(" ")}
      >
        <table
          className="w-full h-full"
          style={{
            borderCollapse: "collapse",
            tableLayout: "fixed",
            borderLeft:
              style.outerBorder !== "none"
                ? `1px solid ${style.outerBorder}`
                : "none",
            borderRight:
              style.outerBorder !== "none"
                ? `1px solid ${style.outerBorder}`
                : "none",
            borderTop:
              style.outerBorder !== "none"
                ? `1px solid ${style.outerBorder}`
                : "none",
            borderBottom:
              style.outerBorderBottom !== "none"
                ? `1px solid ${style.outerBorderBottom}`
                : "none",
          }}
        >
          <tbody>
            {/* Header row — fades into body row 0 when Head Row is off. */}
            <tr>
              {COLS.map((c) => (
                <td
                  key={c}
                  style={{
                    padding: "2px 1px",
                    verticalAlign: "middle",
                    backgroundColor: headerFill(c),
                    borderTop:
                      options.headRow && style.headerBorderTop !== "none"
                        ? `1px solid ${style.headerBorderTop}`
                        : "none",
                    borderBottom:
                      options.headRow && style.headerBorderBottom !== "none"
                        ? `1px solid ${style.headerBorderBottom}`
                        : rowBorderColor !== "none"
                          ? `1px solid ${rowBorderColor}`
                          : "none",
                    borderRight:
                      style.columnBorder !== "none"
                        ? `1px solid ${style.columnBorder}`
                        : "none",
                    borderLeft: "none",
                  }}
                >
                  <span
                    className="block mx-auto"
                    style={{
                      width: "70%",
                      height: 0,
                      borderTop: `0.5px solid ${
                        options.headRow ? style.headerLineColor : bodyLine(c)
                      }`,
                    }}
                  />
                </td>
              ))}
            </tr>
            {/* 4 body rows — banding governed by toggles. */}
            {BODY_ROWS.map((row) => (
              <tr key={row}>
                {COLS.map((c) => (
                  <td
                    key={c}
                    style={{
                      padding: "2px 1px",
                      verticalAlign: "middle",
                      backgroundColor: bodyFill(row, c),
                      borderRight:
                        style.columnBorder !== "none"
                          ? `1px solid ${style.columnBorder}`
                          : "none",
                      borderBottom:
                        rowBorderColor !== "none"
                          ? `1px solid ${rowBorderColor}`
                          : "none",
                      borderLeft: "none",
                      borderTop: "none",
                    }}
                  >
                    <span
                      className="block mx-auto"
                      style={{
                        width: "70%",
                        height: 0,
                        borderTop: `0.5px solid ${bodyLine(c)}`,
                      }}
                    />
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </button>
      {tip && typeof document !== "undefined" &&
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
  const [pos, setPos] = useState<{ top: number; left: number } | null>(null);
  const [selected, setSelected] = useState<TableStyle | null>(null);

  // Re-position whenever we open. Anchor is in an overflow:auto scroll region,
  // so we measure off the trigger rect at open time and clamp to the viewport.
  useLayoutEffect(() => {
    if (!isOpen || !anchorRef.current) return;
    const r = anchorRef.current.getBoundingClientRect();
    const W = 380;
    const left = Math.min(Math.max(8, r.left), window.innerWidth - W - 8);
    setPos({ top: r.bottom + 4, left });
  }, [isOpen, anchorRef]);

  // Outside click / Escape closes.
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

  if (!isOpen || !pos || typeof document === "undefined") return null;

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
      style={{ position: "fixed", top: pos.top, left: pos.left, zIndex: 1100 }}
      className="w-[380px] bg-white border border-[#d6d6d6] rounded shadow-[0_8px_24px_rgba(0,0,0,0.18)] outline-none"
    >
      <SectionHeader />

      {/* Checkbox row — wraps from 3-in-row to 4 if width allows. */}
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

      {/* 5-col × 5-row preview grid (62×46 tiles + 6px gap). */}
      <div className="px-3 pb-3">
        <div className="grid grid-cols-5 gap-1.5">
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

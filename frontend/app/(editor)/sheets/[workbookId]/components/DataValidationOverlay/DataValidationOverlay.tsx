"use client";

/**
 * DataValidationOverlay — WPS Sheets cell-level data-validation affordance.
 *
 *   The caret is rendered ONLY for the currently selected cell, and ONLY
 *   when that cell has a persisted validation rule. It's a small green tab
 *   anchored to the cell's bottom-right corner, extending OUTSIDE the cell
 *   (matching WPS reference). The chevron inside flips ▼ → ▲ when open.
 *
 *   Clicking the caret opens a picker (150-352px wide, 4px rounded, soft
 *   shadow) listing the rule's options. Each row is 32px tall with a 4px
 *   bottom margin and active-row background `rgba(13,13,13,0.06)`. Picking
 *   an option writes the value to the cell via usePatchCells.
 *
 *   Selection-aware mounting means the caret reliably tracks the user's
 *   click — no need to render carets on every validated cell.
 */

import { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";

import { useDataValidations } from "@/sheets/hooks/useDataValidation";
import { usePatchCells } from "@/sheets/hooks/useCells";
import type { DataValidation } from "@/sheets/types/DataValidation";
import type { SelectionRange } from "../../types";

// Soft pastel palette for Option Color chips — mirrors DV_OPTION_PALETTE in
// the DataValidationModal (kept local so the overlay stays self-contained).
const DV_PALETTE = [
  "#FFD5D5",
  "#FFE9CC",
  "#FFF7CC",
  "#D9F2D9",
  "#CCE5FF",
  "#E0D5FF",
  "#FFD9F0",
  "#D5F0F0",
];

// Readable text colour for a colored chip (dark on light fills, white on dark)
// — matches the in-cell canvas chip + the Drop-Down popover pills so all three
// surfaces look identical.
function chipTextColor(hex: string): string {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex.trim());
  if (!m) return "#0d0d0d";
  const n = parseInt(m[1], 16);
  const r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255;
  return 0.299 * r + 0.587 * g + 0.114 * b > 150 ? "#0d0d0d" : "#fff";
}

interface DataValidationOverlayProps {
  sheetId: number | null;
  selection?: SelectionRange | null;
  getColLeft: (col: number) => number;
  getRowTop: (row: number) => number;
  getColWidth: (col: number) => number;
  getRowHeight: (row: number) => number;
  /** Current displayed value of a cell — used to pre-check multi-choice rows. */
  getCellValue?: (row: number, col: number) => string;
}

export function DataValidationOverlay({
  sheetId,
  selection,
  getColLeft,
  getRowTop,
  getColWidth,
  getRowHeight,
  getCellValue,
}: DataValidationOverlayProps) {
  const { items } = useDataValidations(sheetId);

  // Look up whether the active cell (selection anchor) has a LIST rule. Only
  // list (Series) rules show the in-cell drop-down picker; whole/decimal/date/
  // time/text-length/custom rules validate on commit but have no picker.
  const activeRule = useMemo(() => {
    if (!selection) return null;
    const row = selection.anchor.row;
    const col = selection.anchor.col;
    return (
      items.find(
        (r) => r.row === row && r.col === col && (r.allow_type ?? "list") === "list",
      ) ?? null
    );
  }, [items, selection]);

  if (!sheetId || !activeRule || !selection) return null;

  const { row, col } = activeRule;
  // Caret is anchored at the bottom-right OUTSIDE the cell — top-left of the
  // caret tab sits exactly on the cell's bottom-right corner.
  const cellRight = getColLeft(col) + getColWidth(col);
  const cellBottom = getRowTop(row) + getRowHeight(row);

  const currentValue = getCellValue?.(row, col) ?? "";

  return (
    <CaretTab
      key={activeRule.id}
      rule={activeRule}
      sheetId={sheetId}
      currentValue={currentValue}
      caretLeft={cellRight - 4}
      caretTop={cellBottom - 4}
      pickerLeft={cellRight - 4}
      pickerTop={cellBottom + 16}
    />
  );
}

function CaretTab({
  rule,
  sheetId,
  currentValue,
  caretLeft,
  caretTop,
  pickerLeft,
  pickerTop,
}: {
  rule: DataValidation;
  sheetId: number;
  currentValue: string;
  caretLeft: number;
  caretTop: number;
  pickerLeft: number;
  pickerTop: number;
}) {
  const { trigger: patchCells } = usePatchCells(sheetId);
  const [open, setOpen] = useState(false);
  const [absPicker, setAbsPicker] = useState<{ left: number; top: number } | null>(null);
  const btnRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      const target = e.target as Node;
      const inBtn = btnRef.current?.contains(target);
      const inPicker = (e.target as HTMLElement | null)?.closest?.("[data-dv-picker]");
      if (!inBtn && !inPicker) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    const t = setTimeout(() => document.addEventListener("mousedown", onDown), 0);
    document.addEventListener("keydown", onKey);
    return () => {
      clearTimeout(t);
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const handleClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!open && btnRef.current) {
      // Use the caret's current viewport rect (not the grid-relative one)
      // so the picker is portal-positioned correctly even when the grid is
      // scrolled.
      const r = btnRef.current.getBoundingClientRect();
      setAbsPicker({ left: r.left, top: r.bottom + 2 });
    }
    setOpen((v) => !v);
  };

  // Single-choice: write the value and close. Multi-choice: toggle the value
  // in/out of the comma-joined set, write, and keep the picker open.
  const pick = (value: string) => {
    if (rule.multi_choice) {
      const selected = currentValue
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean);
      const has = selected.includes(value);
      const next = has ? selected.filter((v) => v !== value) : [...selected, value];
      // Preserve the rule's option order in the joined output.
      const ordered = rule.options.filter((o) => next.includes(o));
      void patchCells({
        updates: [{ row: rule.row, col: rule.col, value: ordered.join(", ") }],
      });
      return; // stay open for further toggles
    }
    void patchCells({
      updates: [{ row: rule.row, col: rule.col, value }],
    });
    setOpen(false);
  };

  const selectedSet = useMemo(() => {
    if (!rule.multi_choice) return new Set<string>();
    return new Set(
      currentValue.split(",").map((s) => s.trim()).filter(Boolean),
    );
  }, [rule.multi_choice, currentValue]);

  // Avoid unused-var warnings on the grid-relative picker coords (left for
  // future refactor that fixes the picker into the grid layer).
  void pickerLeft;
  void pickerTop;

  return (
    <>
      <button
        ref={btnRef}
        type="button"
        onClick={handleClick}
        title="Choose from list"
        style={{
          position: "absolute",
          left: caretLeft,
          top: caretTop,
          width: 20,
          height: 20,
          display: "inline-flex",
          alignItems: "center",
          justifyContent: "center",
          background: "#20804E",
          color: "#fff",
          border: "none",
          borderRadius: 2,
          cursor: "pointer",
          padding: 0,
          zIndex: 6,
          boxShadow: "0 1px 2px rgba(13,13,13,0.18)",
        }}
        onMouseDown={(e) => e.stopPropagation()}
      >
        <svg width="10" height="10" viewBox="0 0 10 10" fill="none">
          {open ? (
            <path
              d="M2 6.5L5 3.5L8 6.5"
              stroke="#fff"
              strokeWidth="1.6"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          ) : (
            <path
              d="M2 3.5L5 6.5L8 3.5"
              stroke="#fff"
              strokeWidth="1.6"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          )}
        </svg>
      </button>

      {open && absPicker && typeof document !== "undefined"
        ? createPortal(
            <PickerCard
              rule={rule}
              left={absPicker.left}
              top={absPicker.top}
              selectedSet={selectedSet}
              onPick={pick}
            />,
            document.body,
          )
        : null}
    </>
  );
}

function PickerCard({
  rule,
  left,
  top,
  selectedSet,
  onPick,
}: {
  rule: DataValidation;
  left: number;
  top: number;
  selectedSet: Set<string>;
  onPick: (v: string) => void;
}) {
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);
  const colorFor = (i: number): string =>
    rule.option_colors?.[i] || DV_PALETTE[i % DV_PALETTE.length];

  return (
    <div
      data-dv-picker
      role="menu"
      style={{
        position: "fixed",
        left,
        top,
        minWidth: 150,
        maxWidth: 352,
        maxHeight: 400,
        overflowY: "auto",
        background: "#ffffff",
        borderRadius: 4,
        boxShadow: "0 1px 4px rgba(13,13,13,0.25)",
        padding: "4px 0",
        color: "#0d0d0d",
        fontSize: 13,
        lineHeight: "22px",
        userSelect: "none",
        zIndex: 1000,
      }}
      onMouseDown={(e) => e.stopPropagation()}
    >
      {rule.options.length === 0 ? (
        <div style={{ padding: "3px 32px 3px 8px", color: "rgba(13,13,13,0.55)" }}>
          No options
        </div>
      ) : (
        rule.options.map((opt, i) => {
          const isLast = i === rule.options.length - 1;
          const hovered = hoverIdx === i;
          const checked = selectedSet.has(opt);
          return (
            <div
              key={`${opt}-${i}`}
              role="menuitem"
              onMouseEnter={() => setHoverIdx(i)}
              onMouseLeave={() => setHoverIdx((v) => (v === i ? null : v))}
              onClick={() => onPick(opt)}
              style={{
                display: "flex",
                alignItems: "center",
                gap: 8,
                height: 32,
                padding: "3px 12px 3px 8px",
                marginBottom: isLast ? 0 : 4,
                background: hovered ? "rgba(13,13,13,0.06)" : "transparent",
                cursor: "pointer",
              }}
            >
              {/* Multi-choice checkbox */}
              {rule.multi_choice && (
                <input
                  type="checkbox"
                  readOnly
                  checked={checked}
                  style={{ width: 14, height: 14, accentColor: "#20804E", pointerEvents: "none" }}
                />
              )}
              {/* Option color chip / label */}
              {rule.option_color ? (
                <span
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    maxWidth: "100%",
                    padding: "1px 10px",
                    borderRadius: 999,
                    background: colorFor(i),
                    fontSize: 13,
                    lineHeight: "20px",
                    color: chipTextColor(colorFor(i)),
                    overflow: "hidden",
                    whiteSpace: "nowrap",
                    textOverflow: "ellipsis",
                  }}
                >
                  {opt}
                </span>
              ) : (
                <span
                  style={{
                    flexGrow: 1,
                    padding: "2px 0",
                    fontSize: 13,
                    lineHeight: "22px",
                    color: "#0d0d0d",
                    overflow: "hidden",
                    whiteSpace: "nowrap",
                    textOverflow: "ellipsis",
                  }}
                >
                  {opt}
                </span>
              )}
            </div>
          );
        })
      )}
    </div>
  );
}

"use client";

/**
 * PivotChipPopover — the WPS dropdown that opens when a chip's caret is
 * clicked.  Three flavours, dispatched by the zone:
 *
 *   • filters  → value picker (list of unique values in that column,
 *                multi-select via checkboxes, OK/Cancel)
 *   • values   → aggregation picker (Sum / Count / Average / Max / Min /
 *                Product / Count Numbers / StdDev / StdDevp / Var / Varp)
 *   • rows/    → sort + subtotals shortcut menu (Ascending / Descending /
 *     columns    Manual + "Show Subtotals")
 *
 * Position is anchored to the chip's bounding rect; the popover clamps to
 * the viewport so it never spills off-screen.
 */

import { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import type { Cell } from "@/sheets/types/Cell";
import type { PivotField, PivotSumType } from "@/sheets/pivot/types";
import type { ZoneKey } from "./pivotPanelTypes";
import { PANEL } from "./pivotPanelTokens";
import { WPSCheckbox } from "./WPSCheckbox";
import { parseA1Range } from "@/sheets/utils/expandToDataRegion";

export type ChipPopoverMode = "filter" | "summary" | "sort";

export interface PivotChipPopoverProps {
  anchorRect: DOMRect;
  zone: ZoneKey;
  field: PivotField;
  /** All cells in the active sheet — used to derive unique values for filters. */
  cells: Cell[];
  /** Source range — used to find the column index for this field. */
  sourceRange: string;
  /** Which view to render. Defaults from the zone (filters→filter,
   *  values→summary, rows/cols→sort) but the chip "⋯" menu's Sort / Summary
   *  items force a specific view regardless of zone. */
  mode?: ChipPopoverMode;
  onClose: () => void;
  onUpdate: (next: PivotField) => void;
}

const AGG_OPTIONS: { value: PivotSumType; label: string }[] = [
  { value: "SUM", label: "Sum" },
  { value: "COUNT", label: "Count" },
  { value: "COUNTA", label: "Count Non-Empty" },
  { value: "COUNTUNIQUE", label: "Count Unique" },
  { value: "AVERAGE", label: "Average" },
  { value: "MAX", label: "Max" },
  { value: "MIN", label: "Min" },
  { value: "MEDIAN", label: "Median" },
  { value: "PRODUCT", label: "Product" },
  { value: "STDEV", label: "StdDev" },
  { value: "STDEVP", label: "StdDevp" },
  { value: "VAR", label: "Var" },
  { value: "VARP", label: "Varp" },
];

export function PivotChipPopover({
  anchorRect,
  zone,
  field,
  cells,
  sourceRange,
  mode: modeProp,
  onClose,
  onUpdate,
}: PivotChipPopoverProps) {
  const mode: ChipPopoverMode =
    modeProp ?? (zone === "filters" ? "filter" : zone === "values" ? "summary" : "sort");
  const ref = useRef<HTMLDivElement | null>(null);
  useEffect(() => {
    // Defer one frame so the click that opens us doesn't insta-close.
    const onDown = (e: MouseEvent) => {
      if (!ref.current?.contains(e.target as Node)) onClose();
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    const t = setTimeout(() => document.addEventListener("mousedown", onDown), 0);
    document.addEventListener("keydown", onKey);
    return () => {
      clearTimeout(t);
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [onClose]);

  // ── Filter: collect unique values from the column ──────────────────────
  const uniqueValues = useMemo(() => {
    if (mode !== "filter") return [];
    const bounds = parseA1Range(sourceRange);
    if (!bounds) return [];
    // Header is at bounds.startRow → field column = bounds.startCol + field.index
    const colIdx = bounds.startCol + field.index;
    const set = new Set<string>();
    for (const c of cells) {
      if (
        c.col === colIdx &&
        c.row > bounds.startRow &&
        c.row <= bounds.endRow
      ) {
        const v = c.computed_value ?? c.value;
        if (v != null && v !== "") set.add(String(v));
      }
    }
    return Array.from(set).sort();
  }, [cells, mode, field.index, sourceRange]);

  const [selected, setSelected] = useState<Set<string>>(
    () => new Set(field.selectedValues ?? uniqueValues),
  );

  const POP_W = mode === "summary" ? 180 : 220;
  const POP_H = mode === "filter" ? 260 : mode === "summary" ? 280 : 180;
  const clampedLeft = Math.min(
    anchorRect.left,
    (typeof window !== "undefined" ? window.innerWidth : 1280) - POP_W - 8,
  );
  const clampedTop = Math.min(
    anchorRect.bottom + 4,
    (typeof window !== "undefined" ? window.innerHeight : 720) - POP_H - 8,
  );

  if (typeof document === "undefined") return null;

  let body: React.ReactNode;
  if (mode === "filter") {
    body = (
      <div style={{ display: "flex", flexDirection: "column", height: "100%" }}>
        <div
          style={{
            padding: "8px 10px 6px",
            fontSize: 12,
            fontWeight: 600,
            color: PANEL.text,
            borderBottom: `1px solid ${PANEL.border}`,
          }}
        >
          Filter by {field.name}
        </div>
        <div style={{ padding: "6px 10px", display: "flex", gap: 12 }}>
          <button
            type="button"
            style={{ fontSize: 12, color: PANEL.blue, background: "transparent", cursor: "pointer" }}
            onClick={() => setSelected(new Set(uniqueValues))}
          >
            Select all
          </button>
          <button
            type="button"
            style={{ fontSize: 12, color: PANEL.blue, background: "transparent", cursor: "pointer" }}
            onClick={() => setSelected(new Set())}
          >
            Clear
          </button>
        </div>
        <div style={{ flex: 1, overflowY: "auto", padding: "0 10px 6px" }}>
          {uniqueValues.length === 0 && (
            <div style={{ fontSize: 12, color: PANEL.textMuted, padding: "6px 0" }}>
              No values in column.
            </div>
          )}
          {uniqueValues.map((v) => (
            <label
              key={v}
              style={{ display: "flex", alignItems: "center", gap: 8, padding: "4px 0", cursor: "pointer", fontSize: 13 }}
            >
              <WPSCheckbox
                checked={selected.has(v)}
                onChange={(next) => {
                  const s = new Set(selected);
                  if (next) s.add(v);
                  else s.delete(v);
                  setSelected(s);
                }}
              />
              <span style={{ flex: 1, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{v}</span>
            </label>
          ))}
        </div>
        <div
          style={{
            display: "flex",
            justifyContent: "flex-end",
            gap: 8,
            padding: "8px 10px",
            borderTop: `1px solid ${PANEL.border}`,
          }}
        >
          <button
            type="button"
            onClick={onClose}
            style={{
              padding: "4px 12px",
              background: PANEL.white,
              border: `1px solid ${PANEL.border}`,
              borderRadius: 4,
              fontSize: 12,
              cursor: "pointer",
            }}
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={() => {
              const allSelected = selected.size === uniqueValues.length;
              onUpdate({
                ...field,
                selectedValues: allSelected ? undefined : Array.from(selected),
                uniqueValues,
              });
              onClose();
            }}
            style={{
              padding: "4px 12px",
              background: PANEL.green,
              color: "#fff",
              border: "none",
              borderRadius: 4,
              fontSize: 12,
              cursor: "pointer",
            }}
          >
            OK
          </button>
        </div>
      </div>
    );
  } else if (mode === "summary") {
    body = (
      <div>
        <div
          style={{
            padding: "8px 10px 6px",
            fontSize: 12,
            fontWeight: 600,
            color: PANEL.text,
            borderBottom: `1px solid ${PANEL.border}`,
          }}
        >
          Summarize by
        </div>
        <div style={{ maxHeight: 240, overflowY: "auto", padding: "4px 0" }}>
          {AGG_OPTIONS.map((opt) => {
            const isActive = (field.sumtype ?? "SUM") === opt.value;
            return (
              <button
                key={opt.value}
                type="button"
                onClick={() => {
                  onUpdate({ ...field, sumtype: opt.value });
                  onClose();
                }}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 8,
                  width: "100%",
                  padding: "5px 12px",
                  background: isActive ? "#e8f5ed" : "transparent",
                  border: "none",
                  textAlign: "left",
                  fontSize: 13,
                  color: PANEL.text,
                  cursor: "pointer",
                }}
                onMouseEnter={(e) => {
                  if (!isActive) e.currentTarget.style.background = "#f3f4f6";
                }}
                onMouseLeave={(e) => {
                  if (!isActive) e.currentTarget.style.background = "transparent";
                }}
              >
                <span
                  style={{
                    width: 12,
                    color: PANEL.green,
                    fontSize: 12,
                    fontWeight: 700,
                  }}
                >
                  {isActive ? "✓" : ""}
                </span>
                {opt.label}
              </button>
            );
          })}
        </div>
      </div>
    );
  } else {
    // rows / columns — sort menu
    const current = field.sortOrder;
    const setSort = (next: "asc" | "desc" | undefined) => {
      onUpdate({ ...field, sortOrder: next });
      onClose();
    };
    body = (
      <div>
        <div
          style={{
            padding: "8px 10px 6px",
            fontSize: 12,
            fontWeight: 600,
            color: PANEL.text,
            borderBottom: `1px solid ${PANEL.border}`,
          }}
        >
          Sort
        </div>
        <button
          type="button"
          onClick={() => setSort("asc")}
          style={menuRowStyle(current === "asc")}
        >
          <span style={{ width: 12, color: PANEL.green, fontWeight: 700 }}>
            {current === "asc" ? "✓" : ""}
          </span>
          Sort A → Z
        </button>
        <button
          type="button"
          onClick={() => setSort("desc")}
          style={menuRowStyle(current === "desc")}
        >
          <span style={{ width: 12, color: PANEL.green, fontWeight: 700 }}>
            {current === "desc" ? "✓" : ""}
          </span>
          Sort Z → A
        </button>
        <button
          type="button"
          onClick={() => setSort(undefined)}
          style={menuRowStyle(current === undefined)}
        >
          <span style={{ width: 12, color: PANEL.green, fontWeight: 700 }}>
            {current === undefined ? "✓" : ""}
          </span>
          Manual (data order)
        </button>
      </div>
    );
  }

  return createPortal(
    <div
      ref={ref}
      style={{
        position: "fixed",
        top: clampedTop,
        left: clampedLeft,
        width: POP_W,
        maxHeight: POP_H,
        background: PANEL.white,
        border: `1px solid ${PANEL.border}`,
        borderRadius: 6,
        boxShadow: "0 8px 24px rgba(0,0,0,0.16)",
        zIndex: 10000,
        display: "flex",
        flexDirection: "column",
        fontFamily: "-apple-system, system-ui, 'Segoe UI', Roboto, sans-serif",
      }}
    >
      {body}
    </div>,
    document.body,
  );
}

function menuRowStyle(active: boolean): React.CSSProperties {
  return {
    display: "flex",
    alignItems: "center",
    gap: 8,
    width: "100%",
    padding: "6px 12px",
    background: active ? "#e8f5ed" : "transparent",
    border: "none",
    textAlign: "left",
    fontSize: 13,
    color: PANEL.text,
    cursor: "pointer",
  };
}

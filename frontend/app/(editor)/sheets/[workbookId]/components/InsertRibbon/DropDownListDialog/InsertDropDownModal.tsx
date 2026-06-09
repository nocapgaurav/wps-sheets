"use client";

/**
 * InsertDropDownModal — full-screen "Insert Drop-Down List" modal that
 * matches the WPS Sheets DOM the user supplied.
 *
 *   - Centered 437×320 card, light-grey container, 12px radius
 *   - Header: "Insert Drop-Down List" + close X
 *   - Tabs: "Multiple-choice" / "Color" (radio-style)
 *   - Right header: "More Settings" (gear icon button)
 *   - Options list: editable inputs with per-row clear-input X + trash delete
 *     - Active (focused) row outlined in blue (#1e5fc7)
 *   - "+ New Option" button
 *   - Footer:
 *       Left: "Apply to all cells with the dropdown list" checkbox
 *       Right: Cancel (white) + Confirm (#1f69e0 blue) buttons
 *
 * Backend doesn't yet store per-cell drop-down rules; on Confirm we still
 * write the FIRST option's value to the active cell (matches the prior
 * approximation) plus log the rule shape for the future validation API.
 */

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { mutationFetcher } from "@/sheets/fetcher";
import { useSWRConfig } from "swr";

// 10-hue × 4-shade palette for per-option colors (matches the WPS "Color"
// picker grid). Row 1 = saturated, rows 2-4 = progressively lighter tints.
const DV_COLOR_GRID: string[] = [
  // saturated
  "#4A6FB5", "#4F94D4", "#3FA9A4", "#4FA84F", "#D6A93B", "#E08A3C", "#D45F3C", "#C24E8C", "#8B5CD6", "#3C4555",
  // medium
  "#5B82C9", "#62A7E0", "#5DC0BB", "#6CC06C", "#E6BF54", "#ECA557", "#E27B5A", "#D26AA3", "#A079E0", "#6B7280",
  // light
  "#AEC2E4", "#B3D6F0", "#AEDEDB", "#BBDFBB", "#F2E0A8", "#F6D5AE", "#F2C2B0", "#EBBBD7", "#D5C6F2", "#C5CAD2",
  // pale
  "#D6E0F0", "#DCEEF9", "#D9F0EE", "#DDF0DD", "#F8F0D2", "#FBE9D6", "#F9DDD4", "#F5DDEC", "#EBE3F9", "#E5E8EC",
];
// Default colors for fresh options — a DISTINCT-HUE order (not the raw palette
// row, whose first two entries are both blues). Consecutive options therefore
// get clearly different colors, matching WPS.
const DV_DEFAULT_COLORS = [
  "#4A6FB5", // blue
  "#4FA84F", // green
  "#E08A3C", // orange
  "#C24E8C", // magenta
  "#3FA9A4", // teal
  "#D6A93B", // gold
  "#D45F3C", // red
  "#8B5CD6", // purple
  "#4F94D4", // sky
  "#3C4555", // slate
];
const defaultColorFor = (i: number) => DV_DEFAULT_COLORS[i % DV_DEFAULT_COLORS.length];

// Pick a readable text color (dark on light fills, white on dark ones).
function readableText(hex: string): string {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex.trim());
  if (!m) return "#0d0d0d";
  const n = parseInt(m[1], 16);
  const r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255;
  // Perceived luminance (ITU-R BT.601).
  return 0.299 * r + 0.587 * g + 0.114 * b > 150 ? "#0d0d0d" : "#ffffff";
}

interface InsertDropDownModalProps {
  open: boolean;
  onClose: () => void;
  /** Deprecated — "More Settings" is disabled (not implemented). Kept optional
   *  so existing callers still typecheck; the value is ignored. */
  onMoreSettings?: () => void;
  sheetId: number | null;
  cell: { row: number; col: number } | null;
  /** Selection rectangle — when "Apply to all cells" is ticked the dropdown is
   *  written to every cell in this range, not just the anchor. */
  range?: { r1: number; c1: number; r2: number; c2: number } | null;
  initialOptions?: string[];
}

export function InsertDropDownModal({
  open,
  onClose,
  sheetId,
  cell,
  range,
  initialOptions,
}: InsertDropDownModalProps) {
  const { mutate: swrMutate } = useSWRConfig();
  const [options, setOptions] = useState<string[]>(
    // WPS starts with two EMPTY option rows — no pre-filled presets.
    initialOptions && initialOptions.length > 0 ? initialOptions : ["", ""],
  );
  // Per-option colors, kept index-aligned with `options`.
  const [colors, setColors] = useState<string[]>(() =>
    (initialOptions && initialOptions.length > 0 ? initialOptions : ["", ""]).map(
      (_, i) => defaultColorFor(i),
    ),
  );
  const [activeIdx, setActiveIdx] = useState<number | null>(null);
  // Which row's color-picker popover is open (null = none).
  const [colorPickerIdx, setColorPickerIdx] = useState<number | null>(null);
  // Multiple-choice and Color are independent checkboxes (both off by default).
  const [multipleChoice, setMultipleChoice] = useState(false);
  const [colorMode, setColorMode] = useState(false);
  const [applyAll, setApplyAll] = useState(false);
  const inputRefs = useRef<Array<HTMLInputElement | null>>([]);

  // Escape closes
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open || typeof document === "undefined") return null;

  const updateOption = (i: number, v: string) =>
    setOptions((prev) => prev.map((o, idx) => (idx === i ? v : o)));

  const clearOption = (i: number) => updateOption(i, "");

  const deleteOption = (i: number) => {
    setOptions((prev) => prev.filter((_, idx) => idx !== i));
    setColors((prev) => prev.filter((_, idx) => idx !== i));
    setColorPickerIdx(null);
  };

  const setOptionColor = (i: number, color: string) => {
    setColors((prev) => prev.map((c, idx) => (idx === i ? color : c)));
    setColorPickerIdx(null);
  };

  const addOption = () => {
    setOptions((prev) => [...prev, ""]);
    setColors((prev) => [...prev, defaultColorFor(prev.length)]);
    // Focus the new row on next tick.
    setTimeout(() => {
      const last = inputRefs.current[options.length];
      last?.focus();
    }, 0);
  };

  async function handleConfirm() {
    // Keep options + colors index-aligned while dropping blank rows.
    const pairs = options
      .map((o, i) => ({ value: o.trim(), color: colors[i] ?? defaultColorFor(i) }))
      .filter((p) => p.value);
    const cleaned = pairs.map((p) => p.value);
    if (cleaned.length === 0 || !sheetId || !cell) {
      onClose();
      return;
    }
    // Target cells: just the anchor, OR every cell in the selection range when
    // "Apply to all cells with the dropdown list" is ticked (so each renders the
    // colored chips, matching WPS). Capped so a full-column select can't spam.
    const MAX_APPLY_ALL = 500;
    const targets: { row: number; col: number }[] = [];
    if (applyAll && range) {
      for (let r = range.r1; r <= range.r2 && targets.length < MAX_APPLY_ALL; r++) {
        for (let c = range.c1; c <= range.c2 && targets.length < MAX_APPLY_ALL; c++) {
          targets.push({ row: r, col: c });
        }
      }
    }
    if (targets.length === 0) targets.push({ row: cell.row, col: cell.col });

    const optionColors = colorMode ? pairs.map((p) => p.color) : [];
    // Persist the validation rule for each target so the cell shows a green
    // caret picker (and colored chips once a value is present).
    try {
      await Promise.all(
        targets.map((t) =>
          mutationFetcher(`/api/sheets/sheets/${sheetId}/data-validations`, {
            arg: {
              method: "POST",
              body: {
                sheet_id: sheetId,
                row: t.row,
                col: t.col,
                options: cleaned,
                rule_type: "list",
                source: "manual",
                multi_choice: multipleChoice,
                option_color: colorMode,
                option_colors: optionColors,
              },
            },
          }),
        ),
      );
    } catch (err) {
      // Keep the modal open so the failure is visible, not silently lost.
      console.error("Failed to save data validation:", err);
      return;
    }
    // Refresh the data-validation SWR cache so DataValidationOverlay sees
    // the new rule immediately (without waiting for revalidation).
    void swrMutate(`/api/sheets/sheets/${sheetId}/data-validations`);
    onClose();
  }

  const content = (
    <div
      onMouseDown={(e) => e.stopPropagation()}
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 10000,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        background: "rgba(0,0,0,0.20)",
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        style={{
          width: 437,
          background: "#f5f5f5",
          border: "1px solid rgba(13,13,13,0.12)",
          borderRadius: 12,
          boxShadow: "0 12px 32px rgba(13,13,13,0.08)",
          padding: "10px 16px 16px",
          color: "#0d0d0d",
          fontSize: 13,
          lineHeight: "22px",
          userSelect: "none",
        }}
      >
        {/* Header */}
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            margin: "0 -16px",
            padding: "0 12px 10px 16px",
          }}
        >
          <div style={{ fontSize: 13, fontWeight: 600, lineHeight: "24px" }}>
            Insert Drop-Down List
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            style={{
              display: "inline-flex",
              alignItems: "center",
              justifyContent: "center",
              width: 24,
              height: 24,
              border: "none",
              background: "transparent",
              borderRadius: 4,
              cursor: "pointer",
            }}
            onMouseEnter={(e) => (e.currentTarget.style.background = "rgba(13,13,13,0.06)")}
            onMouseLeave={(e) => (e.currentTarget.style.background = "transparent")}
          >
            <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
              <path d="M3.5 3.5L12.5 12.5M3.5 12.5L12.5 3.5" stroke="#757575" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </button>
        </div>

        {/* Tab/option-mode row + More Settings */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            marginBottom: 16,
            gap: 12,
          }}
        >
          <CheckInline checked={multipleChoice} onChange={() => setMultipleChoice((v) => !v)} label="Multiple-choice" />
          <CheckInline checked={colorMode} onChange={() => setColorMode((v) => !v)} label="Color" />
          <div style={{ marginLeft: "auto" }}>
            <button
              type="button"
              disabled
              aria-disabled="true"
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 6,
                padding: "2px 8px",
                background: "transparent",
                border: "none",
                color: "rgba(13,13,13,0.38)",
                cursor: "not-allowed",
                opacity: 0.6,
                fontSize: 13,
              }}
            >
              <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                <path
                  d="M6.96707 1.5H9.03213L9.90981 3.69625C10.1994 3.83448 10.4728 4.00317 10.7261 4.19838L13.1073 3.85499L14.1398 5.64505L12.5675 7.64505C12.5856 7.88274 12.5868 8.12149 12.571 8.35935L14.1398 10.355L13.1073 12.145L10.783 11.8099C10.5064 12.03 10.205 12.2181 9.88386 12.3688L9.03219 14.5H6.96713L6.11547 12.3689C5.7943 12.2181 5.49284 12.03 5.21622 11.8099L2.89194 12.1451L1.85941 10.355L3.42827 8.35939C3.41258 8.12325 3.41377 7.8806 3.43172 7.64511L1.85938 5.64506L2.8919 3.855L5.27307 4.19839C5.52639 4.00319 5.79975 3.8345 6.08938 3.69627L6.96707 1.5Z"
                  stroke="currentColor"
                  fill="none"
                  strokeLinejoin="round"
                />
                <path
                  d="M9.5 8C9.5 8.82843 8.82843 9.5 8 9.5C7.17157 9.5 6.5 8.82843 6.5 8C6.5 7.17157 7.17157 6.5 8 6.5C8.82843 6.5 9.5 7.17157 9.5 8Z"
                  stroke="currentColor"
                  fill="none"
                  strokeLinejoin="round"
                />
              </svg>
              More Settings
            </button>
          </div>
        </div>

        {/* Options list (scrollable, max 330px tall) */}
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            maxHeight: 330,
            overflowY: "auto",
            marginBottom: 4,
          }}
        >
          {options.map((opt, i) => (
            <OptionRow
              key={i}
              value={opt}
              active={activeIdx === i}
              colorMode={colorMode}
              color={colors[i] ?? defaultColorFor(i)}
              pickerOpen={colorPickerIdx === i}
              onTogglePicker={() => setColorPickerIdx((v) => (v === i ? null : i))}
              onSelectColor={(c) => setOptionColor(i, c)}
              onFocus={() => setActiveIdx(i)}
              onBlur={() => setActiveIdx((v) => (v === i ? null : v))}
              onChange={(v) => updateOption(i, v)}
              onClear={() => clearOption(i)}
              onDelete={() => deleteOption(i)}
              inputRef={(el) => { inputRefs.current[i] = el; }}
            />
          ))}
        </div>

        {/* + New Option */}
        <button
          type="button"
          onClick={addOption}
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: 6,
            padding: "2px 11px",
            background: "#fff",
            border: "1px solid rgba(13,13,13,0.12)",
            borderRadius: 6,
            cursor: "pointer",
            fontSize: 13,
            lineHeight: "22px",
            color: "#0d0d0d",
          }}
        >
          <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
            <path d="M2 8H14M8 2V14" stroke="#333" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          New Option
        </button>

        {/* Footer */}
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            marginTop: 16,
            gap: 16,
          }}
        >
          <label style={{ display: "flex", alignItems: "center", gap: 8, cursor: "pointer", fontSize: 13 }}>
            <input
              type="checkbox"
              checked={applyAll}
              onChange={(e) => setApplyAll(e.target.checked)}
              style={{
                width: 14,
                height: 14,
                accentColor: "#1f69e0",
                cursor: "pointer",
              }}
            />
            <span>Apply to all cells with the dropdown list</span>
          </label>

          <div style={{ display: "flex", gap: 8 }}>
            <button
              type="button"
              onClick={onClose}
              style={{
                padding: "4px 15px",
                background: "#ffffff",
                border: "1px solid rgba(13,13,13,0.12)",
                borderRadius: 6,
                cursor: "pointer",
                fontSize: 13,
                lineHeight: "22px",
                color: "#0d0d0d",
              }}
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleConfirm}
              style={{
                padding: "4px 15px",
                background: "#1f69e0",
                border: "none",
                borderRadius: 6,
                cursor: "pointer",
                fontSize: 13,
                lineHeight: "22px",
                color: "#ffffff",
              }}
            >
              Confirm
            </button>
          </div>
        </div>
      </div>
    </div>
  );

  return createPortal(content, document.body);
}

function CheckInline({
  checked,
  onChange,
  label,
}: {
  checked: boolean;
  onChange: () => void;
  label: string;
}) {
  return (
    <label
      style={{
        display: "inline-flex",
        alignItems: "center",
        gap: 6,
        cursor: "pointer",
        fontSize: 13,
      }}
    >
      <span
        onClick={onChange}
        style={{
          display: "inline-flex",
          alignItems: "center",
          justifyContent: "center",
          width: 14,
          height: 14,
          background: checked ? "#1f69e0" : "#fff",
          border: checked ? "1px solid #1f69e0" : "1px solid rgba(13,13,13,0.48)",
          borderRadius: 3,
        }}
      >
        {checked && (
          <svg viewBox="0 0 12 12" width={9} height={9} aria-hidden="true">
            <path d="M2 6.2L4.7 9 10 3.4" stroke="#fff" strokeWidth="1.8" fill="none" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        )}
      </span>
      <span onClick={onChange}>{label}</span>
    </label>
  );
}

interface OptionRowProps {
  value: string;
  active: boolean;
  colorMode: boolean;
  color: string;
  pickerOpen: boolean;
  onTogglePicker: () => void;
  onSelectColor: (color: string) => void;
  onFocus: () => void;
  onBlur: () => void;
  onChange: (v: string) => void;
  onClear: () => void;
  onDelete: () => void;
  inputRef: (el: HTMLInputElement | null) => void;
}

function OptionRow({
  value,
  active,
  colorMode,
  color,
  pickerOpen,
  onTogglePicker,
  onSelectColor,
  onFocus,
  onBlur,
  onChange,
  onClear,
  onDelete,
  inputRef,
}: OptionRowProps) {
  return (
    <div
      style={{
        position: "relative",
        display: "flex",
        alignItems: "center",
        marginBottom: 4,
        paddingLeft: 16,
      }}
    >
      {/* Per-option color swatch (Color mode only) — opens a palette popover */}
      {colorMode && (
        <button
          type="button"
          onClick={onTogglePicker}
          aria-label="Option color"
          title="Option color"
          style={{
            display: "inline-flex",
            alignItems: "center",
            justifyContent: "center",
            gap: 2,
            width: 34,
            height: 28,
            marginRight: 6,
            padding: "0 4px",
            background: color,
            border: "1px solid rgba(13,13,13,0.12)",
            borderRadius: 6,
            cursor: "pointer",
            flexShrink: 0,
          }}
        >
          <svg width="10" height="10" viewBox="0 0 12 12" fill="none">
            <path d="M2.5 4.5L6 8L9.5 4.5" stroke={readableText(color)} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </button>
      )}
      {colorMode && pickerOpen && (
        <ColorPalettePopover selected={color} onSelect={onSelectColor} />
      )}
      {/* Input wrapper with focus-driven blue border */}
      <div
        style={{
          display: "flex",
          alignItems: "center",
          flexGrow: 1,
          background: "#fff",
          border: `1px solid ${active ? "#1e5fc7" : "rgba(13,13,13,0.12)"}`,
          borderRadius: 6,
          padding: "0 4px 0 8px",
          minHeight: 28,
          overflow: "hidden",
        }}
      >
        <input
          type="text"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          onFocus={onFocus}
          onBlur={onBlur}
          ref={inputRef}
          style={{
            flex: 1,
            border: "none",
            outline: "none",
            background: "transparent",
            fontSize: 13,
            lineHeight: "22px",
            padding: "2px 0",
            color: "#0d0d0d",
          }}
        />
        {value && (
          <button
            type="button"
            onClick={onClear}
            aria-label="Clear option"
            style={{
              display: "inline-flex",
              alignItems: "center",
              justifyContent: "center",
              width: 24,
              height: 24,
              padding: 3,
              border: "none",
              background: "transparent",
              cursor: "pointer",
              borderRadius: 4,
            }}
          >
            <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
              <circle cx="8" cy="8" r="6.75" fill="rgba(13,13,13,0.35)" />
              <path
                d="M5.5 5.5L10.5 10.5M5.5 10.5L10.5 5.5"
                stroke="#fff"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </button>
        )}
      </div>
      {/* Delete (trash) */}
      <button
        type="button"
        onClick={onDelete}
        aria-label="Delete option"
        title="Delete option"
        style={{
          display: "inline-flex",
          alignItems: "center",
          justifyContent: "center",
          width: 24,
          height: 25,
          marginLeft: 4,
          padding: 3,
          border: "none",
          background: "transparent",
          cursor: "pointer",
          borderRadius: 4,
        }}
        onMouseEnter={(e) => (e.currentTarget.style.background = "rgba(13,13,13,0.06)")}
        onMouseLeave={(e) => (e.currentTarget.style.background = "transparent")}
      >
        <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
          <g stroke="#333" fill="none" strokeWidth="1" strokeLinecap="round" strokeLinejoin="round">
            <path d="M5.5 1.5H10.5" />
            <path d="M7 12.5H9" />
            <path d="M1.5 4.5H14.5" />
            <path d="M3.5 4.5L4.45498 14.0498C4.48054 14.3054 4.69562 14.5 4.95249 14.5H11.0475C11.3044 14.5 11.5195 14.3054 11.545 14.0498L12.5 4.5" />
          </g>
        </svg>
      </button>
    </div>
  );
}

// 10×4 swatch grid shown under an option's color swatch. The selected color
// gets a blue selection ring (WPS parity).
function ColorPalettePopover({
  selected,
  onSelect,
}: {
  selected: string;
  onSelect: (color: string) => void;
}) {
  return (
    <div
      // Stop the modal's outside-mousedown from swallowing swatch clicks.
      onMouseDown={(e) => e.stopPropagation()}
      style={{
        position: "absolute",
        top: 32,
        left: 16,
        zIndex: 5,
        display: "grid",
        gridTemplateColumns: "repeat(10, 28px)",
        gap: 8,
        padding: 12,
        background: "#fff",
        border: "1px solid rgba(13,13,13,0.12)",
        borderRadius: 8,
        boxShadow: "0 8px 24px rgba(13,13,13,0.16)",
      }}
    >
      {DV_COLOR_GRID.map((c) => {
        const isSel = c.toLowerCase() === selected.toLowerCase();
        return (
          <button
            key={c}
            type="button"
            onClick={() => onSelect(c)}
            aria-label={c}
            title={c}
            style={{
              width: 28,
              height: 28,
              background: c,
              border: isSel ? "2px solid #1f69e0" : "1px solid rgba(13,13,13,0.12)",
              borderRadius: 6,
              cursor: "pointer",
              outline: isSel ? "2px solid rgba(31,105,224,0.25)" : "none",
              outlineOffset: 1,
            }}
          />
        );
      })}
    </div>
  );
}

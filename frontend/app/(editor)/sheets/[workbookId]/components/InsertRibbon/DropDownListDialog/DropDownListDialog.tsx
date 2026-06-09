"use client";

/**
 * DropDownListDialog — matches the WPS Sheets "Drop-Down List" popover.
 *
 *   348px wide white popover. Header: "Apply an existing Drop-Down List:".
 *   Three preset cards (100px each), side-by-side: Yes/No, Status,
 *   Letter Grade. Below: divider + "Custom Drop-Down List" and
 *   "Clear Drop-Down List" action rows.
 *
 *   "Custom Drop-Down List" opens the full WPS InsertDropDownModal
 *   (437×320). The modal's "More Settings" button opens
 *   DropDownMoreSettingsModal (437×412) for advanced rule editing.
 *
 * Backend doesn't yet have a data-validation table, so applying a preset
 * writes the first option to the active cell (matching the prior
 * approximation). Clear writes an empty string.
 */

import { useMemo, useState } from "react";
import { useSWRConfig } from "swr";
import { mutationFetcher } from "@/sheets/fetcher";
import { useDataValidations } from "@/sheets/hooks/useDataValidation";
import { InsertDropDownModal } from "./InsertDropDownModal";
import { DropDownMoreSettingsModal } from "./DropDownMoreSettingsModal";

interface DropDownListDialogProps {
  onClose: () => void;
  sheetId: number | null;
  cell: { row: number; col: number } | null;
  /** Current selection rectangle — lets "Apply to all cells" target the range. */
  range?: { r1: number; c1: number; r2: number; c2: number } | null;
}

interface Preset {
  key: string;
  values: string[];
  /** Per-option hex colors when this dropdown is a colour dropdown — rendered
   *  as colored pills (WPS parity). `undefined` ⟹ plain text options. */
  colors?: (string | null)[];
}

// Always-available defaults (WPS shows a few even before you make any).
const DEFAULT_PRESETS: Preset[] = [
  { key: "yesno", values: ["Yes", "No"] },
  { key: "status", values: ["Not Started", "In Progress", "Completed"] },
  { key: "grade", values: ["A", "B", "C"] },
];

// Readable text colour for a pill given its background.
function pillTextColor(hex: string): string {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex.trim());
  if (!m) return "#fff";
  const n = parseInt(m[1], 16);
  const r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255;
  // Relative luminance — dark text on light pills, white on dark.
  return 0.299 * r + 0.587 * g + 0.114 * b > 150 ? "#0d0d0d" : "#fff";
}

export function DropDownListDialog({ onClose, sheetId, cell, range }: DropDownListDialogProps) {
  const { mutate: swrMutate } = useSWRConfig();
  const [modalOpen, setModalOpen] = useState(false);
  const [moreOpen, setMoreOpen] = useState(false);

  // The sheet's EXISTING dropdowns become the preset cards (WPS "Apply an
  // existing Drop-Down List"). Colour dropdowns render their options as pills.
  const { items: existingDvs } = useDataValidations(sheetId);
  const presets = useMemo<Preset[]>(() => {
    const seen = new Set<string>();
    const out: Preset[] = [];
    for (const dv of existingDvs) {
      if (!dv.options || dv.options.length === 0) continue;
      const sig = JSON.stringify(dv.options);
      if (seen.has(sig)) continue;
      seen.add(sig);
      out.push({
        key: `dv-${dv.id ?? sig}`,
        values: dv.options,
        colors: dv.option_color
          ? dv.options.map((_, i) => dv.option_colors?.[i] ?? null)
          : undefined,
      });
    }
    // Fill remaining slots with defaults not already present.
    for (const d of DEFAULT_PRESETS) {
      if (!seen.has(JSON.stringify(d.values))) {
        seen.add(JSON.stringify(d.values));
        out.push(d);
      }
    }
    return out.slice(0, 3); // popover fits 3 cards (100px each)
  }, [existingDvs]);

  // Apply a preset → persist a data-validation rule with ALL its values (and
  // colours, for colour dropdowns) so the cell's picker shows the same set.
  async function applyPreset(preset: Preset) {
    if (!sheetId || !cell || preset.values.length === 0) {
      onClose();
      return;
    }
    try {
      await mutationFetcher(`/api/sheets/sheets/${sheetId}/data-validations`, {
        arg: {
          method: "POST",
          body: {
            sheet_id: sheetId,
            row: cell.row,
            col: cell.col,
            options: preset.values,
            rule_type: "list",
            source: "manual",
            ...(preset.colors
              ? {
                  option_color: true,
                  option_colors: preset.colors.map((c) => c ?? "#dbe5f1"),
                }
              : {}),
          },
        },
      });
    } catch (err) {
      // Keep the dialog open so the failure is visible, not silently lost.
      console.error("Failed to apply data validation:", err);
      return;
    }
    void swrMutate(`/api/sheets/sheets/${sheetId}/data-validations`);
    onClose();
  }

  // Clear → DELETE the rule on EVERY selected cell (whole range, not just the
  // anchor). Cell values stay as-is. Capped so a full-column select can't spam.
  async function handleClear() {
    if (!sheetId || !cell) {
      onClose();
      return;
    }
    const MAX_CLEAR = 1000;
    const targets: { row: number; col: number }[] = [];
    if (range) {
      for (let r = range.r1; r <= range.r2 && targets.length < MAX_CLEAR; r++) {
        for (let c = range.c1; c <= range.c2 && targets.length < MAX_CLEAR; c++) {
          targets.push({ row: r, col: c });
        }
      }
    }
    if (targets.length === 0) targets.push({ row: cell.row, col: cell.col });
    try {
      await Promise.all(
        targets.map((t) =>
          mutationFetcher(
            `/api/sheets/sheets/${sheetId}/data-validations/cell?row=${t.row}&col=${t.col}`,
            { arg: { method: "DELETE" } },
          ).catch(() => undefined),
        ),
      );
    } catch (err) {
      console.error("Failed to clear data validation:", err);
      return;
    }
    void swrMutate(`/api/sheets/sheets/${sheetId}/data-validations`);
    onClose();
  }

  function closeAll() {
    setMoreOpen(false);
    setModalOpen(false);
    onClose();
  }

  return (
    <>
      <div
        role="dialog"
        onMouseDown={(e) => e.stopPropagation()}
        style={{
          display: "flex",
          flexDirection: "column",
          width: 348,
          background: "#ffffff",
          border: "1px solid rgba(13,13,13,0.12)",
          borderRadius: 8,
          boxShadow: "0 12px 32px rgba(13,13,13,0.08)",
          color: "#0d0d0d",
          fontSize: 14,
          userSelect: "none",
          overflow: "hidden",
        }}
      >
        {/* Header */}
        <div
          style={{
            padding: "8px 8px 2px",
            fontSize: 14,
            fontWeight: 600,
            lineHeight: "22px",
          }}
        >
          Apply an existing Drop-Down List:
        </div>

        {/* Preset cards row */}
        <div style={{ display: "flex", margin: "10px 8px", gap: 12 }}>
          {presets.map((p) => (
            <button
              key={p.key}
              type="button"
              onClick={() => applyPreset(p)}
              style={{
                flex: "0 0 100px",
                width: 100,
                display: "inline-flex",
                flexDirection: "column",
                alignItems: "flex-start",
                justifyContent: "center",
                gap: 6,
                padding: 8,
                background: "#fff",
                border: "1px solid rgba(13,13,13,0.12)",
                borderRadius: 6,
                cursor: "pointer",
                textAlign: "left",
                fontSize: 13,
                lineHeight: "22px",
              }}
              onMouseEnter={(e) => (e.currentTarget.style.background = "rgba(13,13,13,0.04)")}
              onMouseLeave={(e) => (e.currentTarget.style.background = "#fff")}
            >
              {p.values.map((v, i) => {
                const color = p.colors?.[i];
                if (color) {
                  // Colour dropdown → render the option as a rounded pill.
                  return (
                    <span
                      key={i}
                      style={{
                        maxWidth: 84,
                        padding: "2px 10px",
                        borderRadius: 999,
                        background: color,
                        color: pillTextColor(color),
                        fontSize: 13,
                        lineHeight: "18px",
                        overflow: "hidden",
                        textOverflow: "ellipsis",
                        whiteSpace: "nowrap",
                      }}
                    >
                      {v}
                    </span>
                  );
                }
                return (
                  <div
                    key={i}
                    style={{
                      width: "100%",
                      padding: "2px 0",
                      maxWidth: 90,
                      overflow: "hidden",
                      textOverflow: "ellipsis",
                      whiteSpace: "nowrap",
                    }}
                  >
                    {v}
                  </div>
                );
              })}
            </button>
          ))}
        </div>

        {/* Divider */}
        <div style={{ height: 1, margin: "12px 8px 7px", background: "rgba(13,13,13,0.12)" }} />

        {/* Action rows */}
        <div style={{ margin: "0 4px 4px", display: "flex", flexDirection: "column" }}>
          <ActionRow label="Custom Drop-Down List" onClick={() => setModalOpen(true)} />
          <ActionRow label="Clear Drop-Down List" onClick={handleClear} />
        </div>
      </div>

      <InsertDropDownModal
        open={modalOpen && !moreOpen}
        onClose={closeAll}
        onMoreSettings={() => setMoreOpen(true)}
        sheetId={sheetId}
        cell={cell}
        range={range}
      />
      <DropDownMoreSettingsModal
        open={moreOpen}
        onBack={() => setMoreOpen(false)}
        onClose={closeAll}
        sheetId={sheetId}
        cell={cell}
      />
    </>
  );
}

function ActionRow({ label, onClick }: { label: string; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      style={{
        display: "inline-flex",
        alignItems: "center",
        justifyContent: "flex-start",
        padding: "2px 8px",
        minHeight: 28,
        background: "transparent",
        border: "none",
        borderRadius: 4,
        cursor: "pointer",
        fontSize: 13,
        lineHeight: "22px",
        color: "#0d0d0d",
        textAlign: "left",
      }}
      onMouseEnter={(e) => (e.currentTarget.style.background = "rgba(13,13,13,0.04)")}
      onMouseLeave={(e) => (e.currentTarget.style.background = "transparent")}
    >
      {label}
    </button>
  );
}

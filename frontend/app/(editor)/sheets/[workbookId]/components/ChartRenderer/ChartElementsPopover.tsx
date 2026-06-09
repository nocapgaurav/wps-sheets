"use client";

/**
 * ChartElementsPopover — mirrors the WPS DOM the user supplied.
 *   Chart Elements: 9 checkbox rows (Axes, Axis Titles, Chart Title, Data
 *     Labels, Data Table, Error Bars, GridLines, Legend, Trendline). Each
 *     row toggles a boolean in series_json.styles.
 *
 *   The companion popover (ChartStylesPopover) handles Style + Color tabs.
 */

import { useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import type { ChartStyles } from "./ChartEditorSidebar";
import { placePopover } from "./popoverPlacement";

const TEXT = "#0d0d0d";
const SUBTLE = "rgba(13,13,13,0.12)";

interface ChartElementsPopoverProps {
  styles: ChartStyles;
  setStyles: (patch: Partial<ChartStyles>) => void;
  /** Chart type — only the elements that apply to it are listed (e.g. pie has
   *  no axes/gridlines/trendline). */
  chartType?: string;
  /** Chart subtype — drops options that don't apply to a variant, e.g.
   *  Trendline on a stacked column. */
  chartSubtype?: string | null;
  onClose: () => void;
  /** Bounding rect of the toolbar button that opened the popover; the
   *  popover positions itself directly to the left of this rect. */
  anchorRect?: { top: number; left: number; width: number; height: number } | null;
}

interface ElementRow {
  key: keyof Pick<
    ChartStyles,
    | "showTitle"
    | "showAxes"
    | "showAxisTitles"
    | "showGridLines"
    | "showLegend"
    | "showDataLabels"
    | "showErrorBars"
    | "showDataTable"
    | "showTrendline"
  >;
  label: string;
}

const ELEMENT_ROWS: ElementRow[] = [
  { key: "showAxes", label: "Axes" },
  { key: "showAxisTitles", label: "Axis Titles" },
  { key: "showTitle", label: "Chart Title" },
  { key: "showDataLabels", label: "Data Labels" },
  { key: "showDataTable", label: "Data Table" },
  // Error Bars intentionally removed — disabled product-wide.
  { key: "showGridLines", label: "GridLines" },
  { key: "showLegend", label: "Legend" },
  { key: "showTrendline", label: "Trendline" },
];

/** Which chart elements apply to a given chart type (Excel parity). Pie/
 *  doughnut have no axes, gridlines, data table or trendline; radar keeps
 *  gridlines but drops axis titles / data table / trendline; sparklines have
 *  no chart elements. Everything else gets the full set. */
function allowedElementKeys(chartType?: string, chartSubtype?: string | null): Set<string> {
  switch (chartType) {
    case "pie":
    case "doughnut":
      return new Set(["showTitle", "showDataLabels", "showLegend"]);
    case "radar":
      // Gridlines stays in the list (so the row is visible) but is rendered
      // disabled below — radar's polar spokes / concentric rings always
      // render and the flag has no effect, but WPS still shows the row.
      return new Set(["showTitle", "showDataLabels", "showLegend", "showGridLines"]);
    case "sparkline":
      return new Set<string>();
    default: {
      const keys = [
        "showAxes", "showAxisTitles", "showTitle", "showDataLabels",
        "showDataTable", "showGridLines", "showLegend", "showTrendline",
      ];
      // Horizontal bar charts omit the data table (WPS parity — the renderer
      // has no data-table band for them, matching the sidebar which hides it).
      const filtered = chartType === "bar" ? keys.filter((k) => k !== "showDataTable") : keys;
      // A trendline can't be fit to stacked series — drop it for stacked
      // column, 100%-stacked line (with or without markers), 100%-stacked
      // bar, and 100%-stacked area variants.
      const isStackedColumn =
        chartType === "column" && (chartSubtype === "stacked" || chartSubtype === "stacked100");
      const isStacked100Line =
        chartType === "line" &&
        (chartSubtype === "stacked100Line" || chartSubtype === "stacked100LineMarkers");
      const isStacked100Bar = chartType === "bar" && chartSubtype === "stacked100";
      const isStacked100Area = chartType === "area" && chartSubtype === "stacked100";
      const drop = isStackedColumn || isStacked100Line || isStacked100Bar || isStacked100Area;
      return new Set(drop ? filtered.filter((k) => k !== "showTrendline") : filtered);
    }
  }
}

export function ChartElementsPopover({ styles, setStyles, chartType, chartSubtype, onClose, anchorRect }: ChartElementsPopoverProps) {
  const allowed = allowedElementKeys(chartType, chartSubtype);
  const rows = ELEMENT_ROWS.filter((r) => allowed.has(r.key));
  const panelRef = useRef<HTMLDivElement | null>(null);

  // Close on click-outside (mousedown so it fires before any inner click) +
  // Escape. The trigger button stops mousedown propagation so re-clicking it
  // to toggle still works.
  useEffect(() => {
    const onDocMouseDown = (e: MouseEvent) => {
      const t = e.target as Node | null;
      if (panelRef.current && t && !panelRef.current.contains(t)) onClose();
    };
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    // Close on worksheet scroll — the panel is fixed to a one-time anchorRect,
    // so once the grid scrolls it floats detached. Capture phase catches the
    // inner grid scroller; ignore scrolls inside the panel's own scroll area.
    const onScroll = (e: Event) => {
      const t = e.target as Node | null;
      if (panelRef.current && t && panelRef.current.contains(t)) return;
      onClose();
    };
    document.addEventListener("mousedown", onDocMouseDown);
    document.addEventListener("keydown", onKey);
    window.addEventListener("scroll", onScroll, true);
    return () => {
      document.removeEventListener("mousedown", onDocMouseDown);
      document.removeEventListener("keydown", onKey);
      window.removeEventListener("scroll", onScroll, true);
    };
  }, [onClose]);

  // Open OUTSIDE the tile (to the right of the toolbar trigger); flip over the
  // chart only when there isn't room. Falls back to a top-right corner when no
  // rect is supplied.
  const POPOVER_W = 260;
  let top = 96;
  let left: number | undefined;
  let right: number | undefined = 60;
  if (anchorRect) {
    const pos = placePopover(anchorRect, POPOVER_W, 420);
    top = pos.top;
    left = pos.left;
    right = undefined;
  }

  // Portal to <body> so the panel escapes the grid's CSS `zoom` — otherwise it
  // scales (and mis-positions) with the worksheet zoom level. anchorRect is
  // already in real viewport px, so fixed positioning lands correctly.
  if (typeof document === "undefined") return null;
  return createPortal(
    <div
      ref={panelRef}
      data-chart-popover
      onMouseDown={(e) => e.stopPropagation()}
      onClick={(e) => e.stopPropagation()}
      style={{
        position: "fixed",
        top,
        left,
        right,
        width: POPOVER_W,
        maxHeight: 420,
        padding: 16,
        background: "#fff",
        border: `1px solid ${SUBTLE}`,
        borderRadius: 8,
        boxShadow: "0 32px 48px rgba(13,13,13,0.20)",
        zIndex: 1000,
        display: "flex",
        flexDirection: "column",
        overflow: "hidden",
        color: TEXT,
      }}
    >
      <div
        style={{
          borderBottom: `1px solid ${SUBTLE}`,
          marginBottom: 8,
          padding: "0 4px 8px",
          fontSize: 14,
          fontWeight: 600,
          color: TEXT,
        }}
      >
        Chart Elements
      </div>

      <div style={{ flex: 1, overflow: "auto" }}>
        <ul style={{ listStyle: "none", padding: 0, margin: 0 }}>
          {rows.map((row) => {
            // Gridlines is shown for radar but is inert — the chart canvas
            // always paints the polar grid, so the toggle has no visible
            // effect. Disable the row instead of removing it so the WPS
            // popover layout still matches.
            const isDisabled =
              chartType === "radar" && row.key === "showGridLines";
            return (
              <ElementCheckbox
                key={row.key}
                label={row.label}
                checked={!!styles[row.key]}
                onChange={(v) => setStyles({ [row.key]: v } as Partial<ChartStyles>)}
                disabled={isDisabled}
              />
            );
          })}
        </ul>
      </div>

      <div style={{ display: "flex", justifyContent: "flex-end", paddingTop: 8 }}>
        <button
          type="button"
          onClick={onClose}
          style={{
            background: "transparent",
            border: "none",
            cursor: "pointer",
            color: "rgba(13,13,13,0.55)",
            fontSize: 12,
          }}
        >
          Close
        </button>
      </div>
    </div>,
    document.body,
  );
}

function ElementCheckbox({
  label, checked, onChange, disabled,
}: { label: string; checked: boolean; onChange: (v: boolean) => void; disabled?: boolean }) {
  return (
    <li
      aria-disabled={disabled || undefined}
      style={{
        display: "flex",
        alignItems: "center",
        padding: "5px 8px",
        marginBottom: 2,
        borderRadius: 4,
        cursor: disabled ? "not-allowed" : "pointer",
        userSelect: "none",
        minHeight: 30,
        opacity: disabled ? 0.45 : 1,
      }}
      onClick={() => { if (!disabled) onChange(!checked); }}
      onMouseEnter={(e) => {
        if (!disabled) e.currentTarget.style.background = "rgba(13,13,13,0.04)";
      }}
      onMouseLeave={(e) => (e.currentTarget.style.background = "transparent")}
    >
      <CheckGlyph checked={checked} />
      <span style={{ marginLeft: 8, fontSize: 13, lineHeight: "20px" }}>{label}</span>
    </li>
  );
}

function CheckGlyph({ checked }: { checked: boolean }) {
  return (
    <span
      style={{
        display: "inline-flex",
        alignItems: "center",
        justifyContent: "center",
        width: 16,
        height: 16,
        borderRadius: 2,
        background: checked ? "#0a6cff" : "#fff",
        border: checked ? "1px solid #0a6cff" : "1px solid rgba(13,13,13,0.48)",
        flexShrink: 0,
      }}
    >
      {checked && (
        <svg width="12" height="12" viewBox="0 0 16 16" fill="none">
          <path d="M3 8.5L7 12L13 4" stroke="#fff" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      )}
    </span>
  );
}


"use client";

/**
 * ChartTypePicker — mirrors the WPS "Change Chart Type" popover (icon #4 on
 * the chart-tile right-edge toolbar).
 *
 * Layout taken verbatim from the WPS DOM dump:
 *   - 294px wide, scrollable container
 *   - One section per chart family (Column, Line, Pie, …)
 *   - Each section: bold title + ul of 3-col items
 *   - Each item: 48×48 SVG icon (WPS-hosted background-image) + 12px label
 *   - Active item gets a light-grey background fill
 *
 * Image URLs are the literal WPS CDN paths from the supplied DOM, used as
 * CSS background-image so they bypass next/image entirely.
 */

import { useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import { useUpdateChart } from "@/sheets/hooks/useSheetCharts";
import type { ChartUpdate } from "@/sheets/types/Chart";
import { placePopover } from "./popoverPlacement";

const WPS_CDN = "https://global-static.wpscdn.com/docs/weboffice-static/js/images";

interface Subtype {
  /** `chart_type` family — what gets PATCHed to the backend. */
  family: ChartUpdate["chart_type"];
  /** Optional subtype identifier (clustered / stacked / 100% etc.). */
  subtype?: string;
  label: string;
  /** Filename + hash from WPS CDN. */
  img: string;
  /** Greyed out + non-selectable (shown for WPS parity, not yet supported). */
  disabled?: boolean;
}

interface Category {
  title: string;
  items: Subtype[];
}

const CATEGORIES: Category[] = [
  {
    title: "Column Chart",
    items: [
      { family: "column", subtype: "clustered",  label: "Clustered Column",     img: "36_histogram1.430bc01f.svg" },
      { family: "column", subtype: "stacked",    label: "Stacked Column",       img: "36_histogram2.03260566.svg" },
      { family: "column", subtype: "stacked100", label: "100% Stacked Column",  img: "36_histogram3.53643d11.svg" },
    ],
  },
  {
    title: "Line Chart",
    items: [
      { family: "line", subtype: "line",                 label: "Line Chart",                            img: "36_line1.2e9598a2.svg" },
      { family: "line", subtype: "lineMarkers",          label: "Line Chart with Data Markers",          img: "36_line4.dd415307.svg" },
      { family: "line", subtype: "stackedLineMarkers",   label: "Stacked Line Chart with Data Markers",  img: "36_line5.46230e00.svg" },
      { family: "line", subtype: "stacked100LineMarkers",label: "100% Stacked Line with Markers",        img: "36_line6.aeaad76a.svg" },
      { family: "line", subtype: "stackedLine",          label: "Stacked Line Chart",                    img: "36_line2.3149d72c.svg" },
      { family: "line", subtype: "stacked100Line",       label: "100% Stacked Line Chart",               img: "36_line3.56457cad.svg" },
    ],
  },
  {
    title: "Pie Chart",
    items: [
      { family: "pie", subtype: "pie",      label: "Pie Chart", img: "36_pie1.3f171b79.svg" },
      { family: "pie", subtype: "pieOfPie", label: "Pie of Pie", img: "36_pie2.cdf950e4.svg", disabled: true },
      { family: "pie", subtype: "barOfPie", label: "Bar of Pie", img: "36_pie3.4fc8ce14.svg", disabled: true },
      { family: "pie", subtype: "doughnut", label: "Doughnut",   img: "36_pie4.dae586cc.svg" },
    ],
  },
  {
    title: "Bar Chart",
    items: [
      { family: "bar", subtype: "clustered",  label: "Clustered Bar Chart", img: "36_bar1.809a2a71.svg" },
      { family: "bar", subtype: "stacked",    label: "Stacked Bar Chart",   img: "36_bar2.0f4e0d22.svg" },
      { family: "bar", subtype: "stacked100", label: "100% Stacked Bar",    img: "36_bar3.d835478b.svg" },
    ],
  },
  {
    title: "Area Chart",
    items: [
      { family: "area", subtype: "area",       label: "Area Chart",          img: "36_area1.8e7994fb.svg" },
      { family: "area", subtype: "stacked",    label: "Stacked Area Chart",  img: "36_area2.9d320449.svg" },
      { family: "area", subtype: "stacked100", label: "100% Stacked Area",   img: "36_area3.be19266d.svg" },
    ],
  },
  {
    title: "Scatter Chart",
    items: [
      { family: "scatter", subtype: "scatter",                label: "Scatter Chart",                          img: "36_scatter1.7dd50355.svg" },
      { family: "scatter", subtype: "scatterStraightMarkers", label: "Scatter with Straight Lines and Markers", img: "36_scatter4.039c235c.svg" },
      { family: "scatter", subtype: "scatterSmoothMarkers",   label: "Scatter with Smooth Lines and Markers",   img: "36_scatter2.1059f863.svg" },
      { family: "scatter", subtype: "scatterStraight",        label: "Scatter with Straight Lines",             img: "36_scatter5.988c4efe.svg" },
      { family: "scatter", subtype: "scatterSmooth",          label: "Scatter with Smooth Lines",               img: "36_scatter3.1272d40b.svg" },
      { family: "scatter", subtype: "bubble",                 label: "Bubble",                                  img: "36_scatter6.6d6be4be.svg" },
    ],
  },
  // Stock Chart category intentionally removed — stock charts are disabled
  // product-wide (also greyed out in the Insert ribbon).
  {
    title: "Radar Chart",
    items: [
      { family: "radar", subtype: "radar",       label: "Radar Chart",       img: "36_radar1.fea13a0e.svg" },
      { family: "radar", subtype: "radarFilled", label: "Filled Radar",      img: "36_radar3.21aa4ea6.svg" },
      { family: "radar", subtype: "radarMarkers",label: "Radar with Markers", img: "36_radar2.0d1d59e0.svg" },
    ],
  },
  // Combo Chart category intentionally removed — combination charts are
  // disabled product-wide (also greyed out in the Insert ribbon).
];

interface ChartTypePickerProps {
  chartId: number;
  sheetId: number;
  /** Currently-selected family + subtype, used to highlight the active item. */
  currentFamily?: string;
  currentSubtype?: string | null;
  onClose: () => void;
  /** Bounding rect of the trigger button so we can anchor beside the chart. */
  anchorRect?: { top: number; left: number; width: number; height: number } | null;
}

export function ChartTypePicker({
  chartId,
  sheetId,
  currentFamily,
  currentSubtype,
  onClose,
  anchorRect,
}: ChartTypePickerProps) {
  const { trigger: updateChart } = useUpdateChart(chartId, sheetId);
  const panelRef = useRef<HTMLDivElement | null>(null);

  // Close on click-outside (mousedown so it fires before any inner click), and
  // on Escape. The toolbar trigger button stops mousedown propagation, so
  // clicking it to toggle the picker shut still works.
  useEffect(() => {
    const onDocMouseDown = (e: MouseEvent) => {
      const t = e.target as Node | null;
      if (panelRef.current && t && !panelRef.current.contains(t)) onClose();
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    // Close on worksheet scroll — the panel is fixed-positioned to a one-time
    // anchorRect, so once the grid scrolls it would float detached from its
    // chart. Capture phase catches the inner grid scroller; ignore scrolls
    // originating inside the panel's own scroll area.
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

  // Open OUTSIDE the tile (right of the toolbar trigger); flip over the chart
  // only when there's no room. Falls back to fixed top-right when no rect.
  const POPOVER_W = 294;
  let top = 96;
  let left: number | undefined;
  let right: number | undefined = 60;
  if (anchorRect) {
    const pos = placePopover(anchorRect, POPOVER_W, 480);
    top = pos.top;
    left = pos.left;
    right = undefined;
  }

  const handlePick = (item: Subtype) => {
    updateChart({
      chart_type: item.family,
      chart_subtype: item.subtype ?? null,
    }).catch(console.error);
    onClose();
  };

  // Portal to <body> so the panel escapes the grid's CSS `zoom` (otherwise it
  // scales + mis-positions with the worksheet zoom). anchorRect is viewport px.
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
        maxHeight: 480,
        overflowY: "auto",
        background: "#ffffff",
        border: "1px solid rgba(13,13,13,0.12)",
        borderRadius: 8,
        boxShadow: "0 32px 48px rgba(13,13,13,0.20)",
        zIndex: 1000,
        color: "#0d0d0d",
      }}
    >
      {CATEGORIES.map((category) => (
        <div key={category.title} style={{ padding: "0 10px" }}>
          <div
            style={{
              marginTop: 18,
              fontWeight: 700,
              fontSize: 14,
              lineHeight: "22px",
            }}
          >
            {category.title}
          </div>
          <ul
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(3, 91px)",
              justifyContent: "start",
              columnGap: 0,
              rowGap: 0,
              listStyle: "none",
              padding: 0,
              margin: "0 0 12px 0",
            }}
          >
            {category.items.map((item) => {
              const active =
                currentFamily === item.family &&
                (currentSubtype ?? null) === (item.subtype ?? null);
              const disabled = !!item.disabled;
              return (
                <li
                  key={`${item.family}-${item.subtype ?? "default"}`}
                  style={{ marginTop: 10, listStyle: "none", width: 91 }}
                >
                  <div
                    role="button"
                    aria-disabled={disabled}
                    tabIndex={disabled ? -1 : 0}
                    title={disabled ? `${item.label} is not available` : undefined}
                    onClick={() => { if (!disabled) handlePick(item); }}
                    onKeyDown={(e) => {
                      if (disabled) return;
                      if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault();
                        handlePick(item);
                      }
                    }}
                    style={{
                      display: "inline-flex",
                      flexDirection: "column",
                      alignItems: "center",
                      padding: "8px 5px",
                      borderRadius: 4,
                      cursor: disabled ? "not-allowed" : "pointer",
                      opacity: disabled ? 0.4 : 1,
                      background: active ? "rgba(13,13,13,0.06)" : "transparent",
                      width: 91,
                    }}
                    onMouseEnter={(e) => {
                      if (!active && !disabled) e.currentTarget.style.background = "rgba(13,13,13,0.04)";
                    }}
                    onMouseLeave={(e) => {
                      if (!active && !disabled) e.currentTarget.style.background = "transparent";
                    }}
                  >
                    <span
                      style={{
                        display: "block",
                        width: 48,
                        height: 48,
                        marginTop: 8,
                        backgroundImage: `url(${WPS_CDN}/${item.img})`,
                        backgroundSize: "100% 100%",
                        backgroundRepeat: "no-repeat",
                        flexShrink: 0,
                      }}
                    />
                    <span
                      style={{
                        marginTop: 4,
                        fontSize: 12,
                        lineHeight: "20px",
                        textAlign: "center",
                        width: 81,
                      }}
                    >
                      {item.label}
                    </span>
                  </div>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </div>,
    document.body,
  );
}

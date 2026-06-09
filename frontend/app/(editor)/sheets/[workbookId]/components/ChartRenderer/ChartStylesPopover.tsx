"use client";

/**
 * ChartStylesPopover — mirrors the WPS "Chart Styles" popover (icon #3 on
 * the chart-tile right-edge toolbar).
 *
 *   Tabs   : Style · Color
 *   Style  : grid of layout thumbnails — clicking one applies a preset
 *            combination of element-visibility flags in series_json.styles
 *   Color  : Colorful (4 rows × 6 swatches) + Monochromatic (12 rows × 6
 *            swatches). Clicking a swatch sets styles.seriesColor.
 *
 * Color palette extracted verbatim from the WPS DOM the user supplied so
 * the visual output is 1:1 with WPS Sheets.
 */

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import type { ChartStyles } from "./ChartEditorSidebar";
import { placePopover } from "./popoverPlacement";

const WPS_GREEN = "#109968";
const TEXT = "#0d0d0d";
const SUBTLE = "rgba(13,13,13,0.12)";

interface ChartStylesPopoverProps {
  styles: ChartStyles;
  setStyles: (patch: Partial<ChartStyles>) => void;
  /**
   * Apply a colour scheme (a palette row). Bakes the colours into each series
   * AND records the scheme — so it recolours every chart type's series/slices,
   * not just charts that lack explicit per-series colours.
   */
  onApplyPalette: (row: string[]) => void;
  /** Chart family — drives the Style-tab thumbnail glyphs (bars vs lines vs …). */
  chartType?: string;
  onClose: () => void;
  anchorRect?: { top: number; left: number; width: number; height: number } | null;
}

interface StylePreset {
  key: string;
  patch: Partial<ChartStyles>;
}

const STYLE_PRESETS: StylePreset[] = [
  { key: "S1",  patch: { showTitle: true,  showAxes: true,  showGridLines: true,  showLegend: false, showDataLabels: false, showAxisTitles: false } },
  { key: "S2",  patch: { showTitle: true,  showAxes: true,  showGridLines: false, showLegend: false, showDataLabels: true,  showAxisTitles: false } },
  { key: "S3",  patch: { showTitle: true,  showAxes: true,  showGridLines: true,  showLegend: true,  showDataLabels: false, showAxisTitles: false } },
  { key: "S4",  patch: { showTitle: true,  showAxes: true,  showGridLines: true,  showLegend: false, showDataLabels: false, showAxisTitles: true  } },
  { key: "S5",  patch: { showTitle: true,  showAxes: true,  showGridLines: true,  showLegend: true,  showDataLabels: true,  showAxisTitles: false } },
  { key: "S6",  patch: { showTitle: false, showAxes: true,  showGridLines: true,  showLegend: true,  showDataLabels: false, showAxisTitles: false } },
  { key: "S7",  patch: { showTitle: true,  showAxes: false, showGridLines: false, showLegend: true,  showDataLabels: true,  showAxisTitles: false } },
  { key: "S8",  patch: { showTitle: false, showAxes: false, showGridLines: false, showLegend: false, showDataLabels: true,  showAxisTitles: false } },
  { key: "S9",  patch: { showTitle: true,  showAxes: true,  showGridLines: false, showLegend: true,  showDataLabels: true,  showAxisTitles: true  } },
  { key: "S10", patch: { showTitle: true,  showAxes: true,  showGridLines: true,  showLegend: false, showDataLabels: true,  showAxisTitles: true  } },
  { key: "S11", patch: { showTitle: false, showAxes: true,  showGridLines: true,  showLegend: true,  showDataLabels: true,  showAxisTitles: false } },
  { key: "S12", patch: { showTitle: true,  showAxes: false, showGridLines: false, showLegend: false, showDataLabels: false, showAxisTitles: false } },
  { key: "S13", patch: { showTitle: false, showAxes: true,  showGridLines: false, showLegend: false, showDataLabels: false, showAxisTitles: false } },
  { key: "S14", patch: { showTitle: true,  showAxes: true,  showGridLines: true,  showLegend: true,  showDataLabels: true,  showAxisTitles: true  } },
];

// Colorful — 4 rows of 6, lifted from WPS DOM:
const COLORFUL_ROWS: string[][] = [
  ["#5b9bd5", "#ed7d31", "#a5a5a5", "#ffc000", "#4472c4", "#70ad47"],
  ["#5b9bd5", "#a5a5a5", "#4472c4", "#255e91", "#636363", "#264478"],
  ["#ed7d31", "#ffc000", "#70ad47", "#9e480e", "#997300", "#43682b"],
  ["#70ad47", "#4472c4", "#ffc000", "#43682b", "#264478", "#997300"],
];

// Monochromatic — 12 rows of 6 shades (descending then ascending), per WPS DOM:
const MONO_ROWS: string[][] = [
  ["#41719c", "#4c84b6", "#5694cb", "#7aa9da", "#a4c0e3", "#c4d5eb"],
  ["#ae5a21", "#ca6a28", "#e2772e", "#ef9164", "#f3b29a", "#f6ccbe"],
  ["#787878", "#8c8c8c", "#9d9d9d", "#b1b1b1", "#c6c6c6", "#d8d8d8"],
  ["#bc8c00", "#daa400", "#f3b700", "#ffc859", "#ffd695", "#ffe2bc"],
  ["#2f528f", "#3960a7", "#406dbb", "#6d89cb", "#9eadd8", "#c0c9e4"],
  ["#507e32", "#5f933b", "#6ba543", "#88b76e", "#acca9e", "#c9dbc1"],
  ["#5f5f5f", "#b3b3b3", "#898989", "#212121", "#dadada", "#aaaaaa"],
  ["#c4d5eb", "#a4c0e3", "#7aa9da", "#5694cb", "#4c84b6", "#41719c"],
  ["#f6ccbe", "#f3b29a", "#ef9164", "#e2772e", "#ca6a28", "#ae5a21"],
  ["#d8d8d8", "#c6c6c6", "#b1b1b1", "#9d9d9d", "#8c8c8c", "#787878"],
  ["#ffe2bc", "#ffd695", "#ffc859", "#f3b700", "#daa400", "#bc8c00"],
  ["#c9dbc1", "#acca9e", "#88b76e", "#6ba543", "#5f933b", "#507e32"],
];

export function ChartStylesPopover({ styles, setStyles, onApplyPalette, chartType = "column", onClose, anchorRect }: ChartStylesPopoverProps) {
  const [tab, setTab] = useState<"style" | "color">("style");
  const panelRef = useRef<HTMLDivElement | null>(null);
  const activePalette = styles.seriesColors ?? [];

  // Close on click-outside (mousedown) + Escape.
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

  const POPOVER_W = 200;
  let top = 96;
  let left: number | undefined;
  let right: number | undefined = 60;
  if (anchorRect) {
    const pos = placePopover(anchorRect, POPOVER_W, 440);
    top = pos.top;
    left = pos.left;
    right = undefined;
  }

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
        maxHeight: 420,
        padding: "16px 1px 16px 16px",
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
      <div style={{ borderBottom: `1px solid ${SUBTLE}`, marginBottom: 8 }}>
        <TabBtn label="Style" active={tab === "style"} onClick={() => setTab("style")} />
        <TabBtn label="Color" active={tab === "color"} onClick={() => setTab("color")} />
      </div>

      {/* The -5 nudge lives on the scroll container (flex:1, so it just widens
          5px leftward) — NOT on the inner content, where overflow:auto would
          clip the section titles' left edge. */}
      <div style={{ flex: 1, overflow: "auto", paddingRight: 8, marginLeft: -5 }}>
        {tab === "style" ? (
          <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
            {STYLE_PRESETS.map((p, i) => (
              <button
                key={p.key}
                type="button"
                onClick={() => setStyles(p.patch)}
                title={`Style ${i + 1}`}
                style={{
                  width: 168,
                  height: 115,
                  background: "#fff",
                  border: `1px solid rgba(13,13,13,0.06)`,
                  borderRadius: 4,
                  cursor: "pointer",
                  padding: 0,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                }}
                onMouseEnter={(e) => (e.currentTarget.style.background = "rgba(13,13,13,0.04)")}
                onMouseLeave={(e) => (e.currentTarget.style.background = "#fff")}
              >
                <StyleThumb patch={p.patch} family={chartType} />
              </button>
            ))}
          </div>
        ) : (
          <div>
            <PaletteSection title="Colorful" rows={COLORFUL_ROWS} active={activePalette} onPick={onApplyPalette} />
            <PaletteSection title="Monochromatic" rows={MONO_ROWS} active={activePalette} onPick={onApplyPalette} />
          </div>
        )}
      </div>

      <div style={{ display: "flex", justifyContent: "flex-end", paddingTop: 8, paddingRight: 8 }}>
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

function TabBtn({ label, active, onClick }: { label: string; active: boolean; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      style={{
        position: "relative",
        display: "inline-block",
        marginRight: 24,
        padding: "8px 4px",
        background: "transparent",
        border: "none",
        cursor: "pointer",
        color: TEXT,
        fontSize: 14,
        fontWeight: active ? 600 : 400,
        lineHeight: "22px",
      }}
    >
      {label}
      {active && (
        <span
          style={{
            position: "absolute",
            left: 4,
            right: 4,
            bottom: -1,
            height: 2,
            background: WPS_GREEN,
          }}
        />
      )}
    </button>
  );
}

function PaletteSection({
  title, rows, active, onPick,
}: { title: string; rows: string[][]; active: string[]; onPick: (row: string[]) => void }) {
  const sameRow = (row: string[]) =>
    active.length === row.length && row.every((c, i) => c.toLowerCase() === (active[i] ?? "").toLowerCase());
  return (
    <div style={{ marginBottom: 5 }}>
      <div style={{ fontSize: 14, fontWeight: 400, lineHeight: "24px", color: TEXT, paddingBottom: 4 }}>
        {title}
      </div>
      {rows.map((row, idx) => {
        const selected = sameRow(row);
        // Clicking ANY swatch applies the whole row's palette to the series —
        // the row is a colour scheme, not 6 independent picks (matches WPS).
        return (
          // A real <button> so the colour scheme is keyboard-reachable
          // (focus + Enter/Space) — not just mouse-clickable.
          <button
            key={idx}
            type="button"
            title="Apply this colour scheme to all series"
            onClick={() => onPick(row)}
            style={{
              display: "flex",
              alignItems: "center",
              width: "100%",
              margin: "4px 4px 2px 4px",
              borderRadius: 4,
              padding: "1px 2px",
              cursor: "pointer",
              border: "none",
              background: "transparent",
              outline: selected ? `2px solid ${WPS_GREEN}` : "none",
            }}
            onMouseEnter={(e) => { if (!selected) e.currentTarget.style.background = "rgba(13,13,13,0.04)"; }}
            onMouseLeave={(e) => { e.currentTarget.style.background = "transparent"; }}
          >
            {row.map((c, i) => (
              <span
                key={`${idx}-${i}`}
                aria-label={`Use ${c}`}
                style={{
                  width: 18,
                  height: 18,
                  background: c,
                  borderRadius: 2,
                  marginLeft: i === 0 ? 3 : 10,
                  flexShrink: 0,
                }}
              />
            ))}
          </button>
        );
      })}
    </div>
  );
}

/** SVG preview of a chart with the given element-visibility patch, drawn with
 *  the glyph that matches the chart family (bars / lines / area / pie / …). */
function StyleThumb({ patch, family = "column" }: { patch: Partial<ChartStyles>; family?: string }) {
  const t = patch.showTitle ?? true;
  const gl = patch.showGridLines ?? true;
  const lg = patch.showLegend ?? false;
  const dl = patch.showDataLabels ?? false;
  const at = patch.showAxisTitles ?? false;
  // Pie/doughnut have no cartesian axes/grid; everything else does.
  const isPolar = family === "pie" || family === "doughnut";
  const isRadar = family === "radar";
  const ax = (patch.showAxes ?? true) && !isPolar && !isRadar;
  const right = lg ? 116 : 144;
  const C = "#5b9bd5";
  const C2 = "#ed7d31";

  return (
    <svg width="156" height="103" viewBox="0 0 156 103" fill="none">
      {t && <rect x="46" y="6" width="64" height="6" rx="1" fill="#bbb" />}
      {gl && !isPolar && !isRadar && (
        <>
          <line x1="22" y1="36" x2={right} y2="36" stroke="#eee" />
          <line x1="22" y1="58" x2={right} y2="58" stroke="#eee" />
          <line x1="22" y1="80" x2={right} y2="80" stroke="#eee" />
        </>
      )}
      {ax && (
        <>
          <line x1="22" y1="20" x2="22" y2="90" stroke="#999" />
          <line x1="22" y1="90" x2={right} y2="90" stroke="#999" />
        </>
      )}

      <ThumbSeries family={family} c={C} c2={C2} />

      {lg && (
        <>
          <rect x="120" y="36" width="6" height="6" fill={C} />
          <text x="129" y="42" fontSize="6" fill="#333">A</text>
          <rect x="120" y="50" width="6" height="6" fill={C2} />
          <text x="129" y="56" fontSize="6" fill="#333">B</text>
        </>
      )}
      {dl && !isPolar && (
        <>
          <text x="37" y="55" fontSize="6" fill="#333">3</text>
          <text x="61" y="31" fontSize="6" fill="#333">5</text>
          <text x="85" y="41" fontSize="6" fill="#333">4</text>
          <text x="109" y="49" fontSize="6" fill="#333">2</text>
        </>
      )}
      {at && !isPolar && (
        <>
          <rect x="60" y="95" width="30" height="3" rx="1" fill="#bbb" />
          <rect x="10" y="42" width="3" height="20" rx="1" fill="#bbb" />
        </>
      )}
    </svg>
  );
}

/** The series-mark glyph drawn inside a StyleThumb, by chart family. */
function ThumbSeries({ family, c, c2 }: { family: string; c: string; c2: string }) {
  switch (family) {
    case "line": {
      return (
        <>
          <polyline points="30,58 54,34 78,44 102,30 126,50" fill="none" stroke={c} strokeWidth={2} />
          <polyline points="30,74 54,66 78,72 102,60 126,70" fill="none" stroke={c2} strokeWidth={2} />
        </>
      );
    }
    case "area": {
      return (
        <>
          <polygon points="22,90 30,58 54,40 78,48 102,36 126,52 126,90" fill={c} opacity={0.5} stroke={c} strokeWidth={1.5} />
          <polygon points="22,90 30,74 54,66 78,72 102,62 126,72 126,90" fill={c2} opacity={0.5} stroke={c2} strokeWidth={1.5} />
        </>
      );
    }
    case "scatter": {
      const pts = [[34,60],[52,40],[70,68],[88,46],[106,58],[120,36]];
      return (
        <>
          {pts.map(([x, y], i) => (
            <circle key={i} cx={x} cy={y} r={3} fill={i % 2 ? c2 : c} />
          ))}
        </>
      );
    }
    case "pie":
    case "doughnut": {
      // Simple 3-slice pie centered in the plot.
      const cx = 70, cy = 52, r = 34;
      const slice = (a0: number, a1: number, fill: string) => {
        const p = (a: number) => [cx + r * Math.cos(a), cy + r * Math.sin(a)];
        const [x0, y0] = p(a0);
        const [x1, y1] = p(a1);
        const large = a1 - a0 > Math.PI ? 1 : 0;
        return <path d={`M${cx},${cy} L${x0},${y0} A${r},${r} 0 ${large} 1 ${x1},${y1} Z`} fill={fill} />;
      };
      const node = (
        <>
          {slice(-Math.PI / 2, 0.4, c)}
          {slice(0.4, 2.5, c2)}
          {slice(2.5, 1.5 * Math.PI, "#a5a5a5")}
          {family === "doughnut" && <circle cx={cx} cy={cy} r={15} fill="#fff" />}
        </>
      );
      return node;
    }
    case "radar": {
      const cx = 70, cy = 52, r = 32;
      const poly = (scale: number) =>
        Array.from({ length: 5 }, (_, i) => {
          const a = (i * 2 * Math.PI) / 5 - Math.PI / 2;
          return `${cx + r * scale * Math.cos(a)},${cy + r * scale * Math.sin(a)}`;
        }).join(" ");
      return (
        <>
          <polygon points={poly(1)} fill="none" stroke="#ddd" />
          <polygon points={poly(0.6)} fill={c} opacity={0.4} stroke={c} strokeWidth={1.5} />
        </>
      );
    }
    case "combination": {
      return (
        <>
          <rect x="30" y="58" width="14" height="32" fill={c} />
          <rect x="54" y="34" width="14" height="56" fill={c} />
          <rect x="78" y="44" width="14" height="46" fill={c} />
          <rect x="102" y="52" width="14" height="38" fill={c} />
          <polyline points="37,50 61,40 85,46 109,36" fill="none" stroke={c2} strokeWidth={2} />
        </>
      );
    }
    case "stock": {
      const bars = [[34, 30, 70], [58, 40, 78], [82, 34, 66], [106, 46, 82]];
      return (
        <>
          {bars.map(([x, hi, lo], i) => (
            <line key={i} x1={x} y1={hi} x2={x} y2={lo} stroke={c} strokeWidth={2} />
          ))}
        </>
      );
    }
    case "sparkline": {
      return <polyline points="30,60 50,46 70,56 90,38 110,50 126,42" fill="none" stroke={c} strokeWidth={2} />;
    }
    case "bar": {
      // Horizontal bars.
      return (
        <>
          <rect x="24" y="30" width="40" height="10" fill={c} />
          <rect x="24" y="46" width="64" height="10" fill={c} />
          <rect x="24" y="62" width="32" height="10" fill={c} />
          <rect x="24" y="78" width="52" height="10" fill={c} />
        </>
      );
    }
    default: {
      // column (and any unknown family) → vertical bars.
      return (
        <>
          <rect x="30" y="58" width="14" height="32" fill={c} />
          <rect x="54" y="34" width="14" height="56" fill={c} />
          <rect x="78" y="44" width="14" height="46" fill={c} />
          <rect x="102" y="52" width="14" height="38" fill={c} />
        </>
      );
    }
  }
}

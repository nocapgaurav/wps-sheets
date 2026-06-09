"use client";

/**
 * Shared Cartesian chart frame — draws the chrome (title, value-axis ticks +
 * gridlines, category labels, bottom legend, axis spines) and hands the plot
 * geometry to a render-prop child that paints the series marks.
 *
 * Used by LineChart / AreaChart / ComboChart so every multi-series Cartesian
 * chart matches the BarChart look and the WPS reference (signed value axis,
 * header-excluded categories, default bottom legend).
 */

import type { ReactNode } from "react";

export interface MultiSeriesData {
  categories: string[];
  // `null` = an empty source cell under "Show empty cell as = Air" (renders as
  // a gap with no data label); Zero turns empties into 0 instead.
  series: { name: string; color: string; values: (number | null)[] }[];
}

/** Per-title text + typography (shared by the editor sidebar and renderers). */
export interface TitleStyle {
  font: string;
  size: number;
  color: string;
  bold: boolean;
  italic: boolean;
}
export interface AxisTitle extends TitleStyle {
  text: string;
}
export interface ChartTitles {
  /** Chart-title TEXT lives in the chart.title column; only styling here. */
  chart: TitleStyle;
  hAxis: AxisTitle;
  vAxis: AxisTitle;
}

export const DEFAULT_TITLE_STYLE: TitleStyle = {
  font: "SimSun",
  size: 14,
  color: "#595959",
  bold: false,
  italic: false,
};
export const DEFAULT_CHART_TITLES: ChartTitles = {
  chart: { ...DEFAULT_TITLE_STYLE },
  hAxis: { text: "", ...DEFAULT_TITLE_STYLE, size: 10 },
  vAxis: { text: "", ...DEFAULT_TITLE_STYLE, size: 10 },
};

/**
 * Truncate text with a trailing ellipsis so it fits within `maxWidth` px.
 *
 * Uses a deterministic character-width estimate (no DOM / canvas measurement)
 * so server and client render identically — an SVG `<text>` here SSRs on first
 * paint, and a client-only measurement would hydration-mismatch or flicker.
 * The width factor is biased conservative (~0.6× font size for the SimSun /
 * serif faces these charts use) since overflowing is the failure mode we fix;
 * truncating a char early is invisible.
 */
export function truncateToWidth(text: string, fontSize: number, maxWidth: number, bold = false): string {
  if (!text || maxWidth <= 0) return "";
  const factor = bold ? 0.66 : 0.6;
  const charW = fontSize * factor;
  if (text.length * charW <= maxWidth) return text;
  const ELL = "…";
  // Longest prefix that still fits once the ellipsis is appended.
  const maxChars = Math.floor(maxWidth / charW) - 1;
  if (maxChars <= 0) return ELL;
  return text.slice(0, maxChars) + ELL;
}

/**
 * Chart-wide base font (WPS "Chart Colors and Font" section). This is the
 * master typography for the whole chart — every text element falls back to it.
 * Elements with their own picker (axis ticks, data labels, titles) override it
 * once explicitly changed; everything else (category labels, legend, data
 * table) is driven straight from here so changing this font updates all values
 * on the chart at once, across every chart type.
 */
export interface BaseFont {
  family: string;
  size: number;
  bold: boolean;
  italic: boolean;
}
export const DEFAULT_BASE_FONT: BaseFont = {
  family: "SimSun",
  size: 12,
  bold: false,
  italic: false,
};

/**
 * Scale a per-element factory size proportionally with the chart base font,
 * mirroring the renderer's inheritSize: a 9px data-table at the factory base
 * (12) stays 9px, and grows to 15px when the global "Chart Colors and Font"
 * size is bumped to 20. Keeps untouched charts byte-identical.
 */
export function scaledBaseSize(factory: number, b: BaseFont): number {
  return Math.round((factory * b.size) / DEFAULT_BASE_FONT.size);
}

/**
 * SVG text style props from the base font. `size`/`fill` can be overridden per
 * call (e.g. the compact data-table band scales its 9px factory size with the
 * chart font via scaledBaseSize; family/weight/style follow the chart font).
 */
export function baseTextProps(b: BaseFont, opts?: { size?: number; fill?: string }) {
  return {
    fontFamily: b.family,
    fontSize: opts?.size ?? b.size,
    fontWeight: b.bold ? 700 : 400,
    fontStyle: b.italic ? "italic" : "normal",
    fill: opts?.fill ?? "#555",
  } as const;
}

/** SVG text style props from a TitleStyle. */
export function titleTextProps(t: TitleStyle) {
  return {
    fontFamily: t.font,
    fontSize: t.size,
    fontWeight: t.bold ? 700 : 400,
    fontStyle: t.italic ? "italic" : "normal",
    fill: t.color,
  } as const;
}

/** Value-axis tick-label typography + number format (WPS Vertical Axis). */
export interface AxisLabelStyle {
  font: string;
  size: number;
  color: string;
  bold: boolean;
  italic: boolean;
  numberFormat: string;
}
export const DEFAULT_AXIS_LABEL: AxisLabelStyle = {
  font: "SimSun",
  size: 9,
  color: "#595959",
  bold: false,
  italic: false,
  numberFormat: "From source data",
};

export function axisTextProps(a: AxisLabelStyle) {
  return {
    fontFamily: a.font,
    fontSize: a.size,
    fontWeight: a.bold ? 700 : 400,
    fontStyle: a.italic ? "italic" : "normal",
    fill: a.color,
  } as const;
}

/** Data-label typography + content options (WPS Data Labels section). */
export interface DataLabelStyle {
  font: string;
  size: number;
  bold: boolean;
  italic: boolean;
  // WPS "Label Contains" options. `value`/`percentage`/`categoryName`/
  // `seriesName` drive the label TEXT; `valueFromCell`/`showLeaderLines`/
  // `legendKey` are WPS parity toggles (persisted; visual-only / advanced).
  contains: {
    value: boolean;
    percentage: boolean;
    categoryName: boolean;
    seriesName: boolean;
    valueFromCell: boolean;
    showLeaderLines: boolean;
    legendKey: boolean;
  };
  position: string; // LabelPosition (insideEnd / outsideEnd / center / above / …)
  numberFormat: string;
}
export const DEFAULT_DATA_LABEL: DataLabelStyle = {
  font: "SimSun",
  size: 10,
  bold: false,
  italic: false,
  contains: {
    value: true,
    percentage: false,
    categoryName: false,
    seriesName: false,
    valueFromCell: false,
    showLeaderLines: false,
    legendKey: false,
  },
  position: "outsideEnd",
  numberFormat: "From source data",
};

export function dataLabelTextProps(d: DataLabelStyle) {
  return {
    fontFamily: d.font,
    fontSize: d.size,
    fontWeight: d.bold ? 700 : 400,
    fontStyle: d.italic ? "italic" : "normal",
    fill: "#333",
  } as const;
}

/**
 * Data-label Y for a WPS "Label Position" on a VERTICAL column/bar segment.
 * The bar rect spans [yTop, yTop+barH]; `positive` = value ≥ 0 (grows upward).
 * "end" = the value end of the bar, "base" = the zero/baseline end.
 *   outsideEnd → just beyond the end · insideEnd → just inside the end
 *   center     → middle of the bar   · insideBase → just inside the baseline
 */
export function columnLabelY(pos: string, yTop: number, barH: number, positive: boolean): number {
  const top = yTop;
  const bottom = yTop + barH;
  const end = positive ? top : bottom;
  const base = positive ? bottom : top;
  switch (pos) {
    case "center":
      return yTop + barH / 2 + 4;
    case "insideEnd":
      return positive ? end + 11 : end - 4;
    case "insideBase":
      return positive ? base - 4 : base + 11;
    case "outsideEnd":
    default:
      return positive ? end - 3 : end + 11;
  }
}

/**
 * Data-label X + text-anchor for a WPS "Label Position" on a HORIZONTAL bar.
 * The bar rect spans [xLeft, xLeft+barLen]; `positive` = value ≥ 0 (grows right).
 */
export function barLabelX(
  pos: string,
  xLeft: number,
  barLen: number,
  positive: boolean,
): { x: number; anchor: "start" | "middle" | "end" } {
  const left = xLeft;
  const right = xLeft + barLen;
  const end = positive ? right : left;
  const base = positive ? left : right;
  switch (pos) {
    case "center":
      return { x: xLeft + barLen / 2, anchor: "middle" };
    case "insideEnd":
      return positive ? { x: end - 3, anchor: "end" } : { x: end + 3, anchor: "start" };
    case "insideBase":
      return positive ? { x: base + 3, anchor: "start" } : { x: base - 3, anchor: "end" };
    case "outsideEnd":
    default:
      return positive ? { x: end + 3, anchor: "start" } : { x: end - 3, anchor: "end" };
  }
}

/** Format a single numeric value per the data-label number format. */
export function formatLabelValue(v: number, fmt: string): string {
  switch (fmt) {
    case "Number":
      return v.toLocaleString(undefined, { maximumFractionDigits: 2 });
    case "Percentage":
      return `${(v * 100).toLocaleString(undefined, { maximumFractionDigits: 0 })}%`;
    case "Currency":
      return `$${v.toLocaleString(undefined, { maximumFractionDigits: 2 })}`;
    default: // "From source data" / "General"
      return Number.isInteger(v) ? String(v) : v.toFixed(1);
  }
}

/** Build the data-label string from the "Label Contains" options. Falls back
 *  to the value if nothing is selected (so a label never renders blank). */
export function buildDataLabelText(
  d: DataLabelStyle,
  ctx: { value: number | null; category?: string; seriesName?: string; percentage?: number },
): string {
  // Air-empty cell (null value) → no label at all.
  if (ctx.value == null) return "";
  const parts: string[] = [];
  if (d.contains.seriesName && ctx.seriesName) parts.push(ctx.seriesName);
  if (d.contains.categoryName && ctx.category) parts.push(ctx.category);
  if (d.contains.value) parts.push(formatLabelValue(ctx.value, d.numberFormat));
  if (d.contains.percentage && ctx.percentage != null) {
    parts.push(`${(ctx.percentage * 100).toLocaleString(undefined, { maximumFractionDigits: 0 })}%`);
  }
  if (parts.length === 0) parts.push(formatLabelValue(ctx.value, d.numberFormat));
  return parts.join(", ");
}

/**
 * A single data label. When the "Legend key" option is on, a small colour
 * swatch (the series' legend colour) is drawn immediately to the LEFT of the
 * label text — matching WPS/Excel. Otherwise it's a plain `<text>`. `color` is
 * the series colour; `anchor` mirrors the call site's textAnchor so the
 * swatch+text group stays aligned to the same point.
 */
export function DataLabel({
  x, y, anchor = "middle", dl, color, text, fill, baseline,
}: {
  x: number;
  y: number;
  anchor?: "start" | "middle" | "end";
  dl: DataLabelStyle;
  color: string;
  text: string;
  /** Override the label text colour (e.g. white for labels inside pie slices). */
  fill?: string;
  /** SVG dominant-baseline (e.g. "middle" for labels centred in pie slices). */
  baseline?: "auto" | "middle" | "central" | "hanging" | "alphabetic";
}) {
  const base = dataLabelTextProps(dl);
  const props = fill ? { ...base, fill } : base;
  if (!text) return null;
  if (!dl.contains.legendKey) {
    return <text x={x} y={y} textAnchor={anchor} dominantBaseline={baseline} {...props}>{text}</text>;
  }
  // Swatch sized to the label font; text shifts right by swatch + gap. The
  // whole group is positioned so the *combined* width respects `anchor`.
  const sw = dl.size;
  const gap = 3;
  const charW = dl.size * (dl.bold ? 0.66 : 0.6);
  const textW = text.length * charW;
  const totalW = sw + gap + textW;
  const left = anchor === "start" ? x : anchor === "end" ? x - totalW : x - totalW / 2;
  return (
    <g>
      <rect x={left} y={y - dl.size + 1} width={sw} height={sw} fill={color} />
      <text x={left + sw + gap} y={y} textAnchor="start" {...props}>{text}</text>
    </g>
  );
}

/** Format a value-axis tick per the chosen number format. */
export function formatAxisValue(v: number, fmt: string): string {
  switch (fmt) {
    case "Number":
      return v.toLocaleString(undefined, { maximumFractionDigits: 2 });
    case "Percentage":
      return `${(v * 100).toLocaleString(undefined, { maximumFractionDigits: 0 })}%`;
    case "Currency":
      return `$${v.toLocaleString(undefined, { maximumFractionDigits: 2 })}`;
    default: // "From source data" / "General"
      return formatTick(v);
  }
}

const AXIS_LINE = "#D9D9D9";
const GRID_LINE = "#D9D9D9";

/** Excel/WPS "Office" theme palette — shared so pie slices match other charts. */
export const PALETTE = [
  "#4472C4",
  "#ED7D31",
  "#A5A5A5",
  "#FFC000",
  "#5B9BD5",
  "#70AD47",
  "#264478",
  "#9E480E",
];

export function niceTicks(min: number, max: number, count = 6): number[] {
  if (max === min) max = min + 1;
  const range = niceNumber(max - min, false);
  const step = niceNumber(range / Math.max(1, count - 1), true);
  const niceMin = Math.floor(min / step) * step;
  const niceMax = Math.ceil(max / step) * step;
  const ticks: number[] = [];
  for (let v = niceMin; v <= niceMax + 1e-9; v += step) {
    ticks.push(parseFloat(v.toPrecision(12)));
  }
  return ticks;
}

// Value-axis ticks that honour explicit Vertical-Axis overrides from the
// sidebar. When Min/Max are left on "automatic" they nice-round exactly like
// niceTicks; when the user types a bound it is used as the EXACT endpoint (Excel
// does not re-round an explicit min/max). An explicit Unit forces the step.
export function axisTicks(
  lo: number,
  hi: number,
  count: number,
  opts: { minSet: boolean; maxSet: boolean; unit: number | null },
): number[] {
  const { minSet, maxSet } = opts;
  const unit = opts.unit != null && Number.isFinite(opts.unit) && opts.unit > 0 ? opts.unit : null;
  // Safe fallback over the sorted range — always non-empty, never NaN. Used for
  // any degenerate input (Max ≤ Min, non-finite bounds, bad step) so the axis
  // renders sensibly instead of crashing the chart.
  const safe = () => {
    const a = Number.isFinite(lo) ? lo : 0;
    const b = Number.isFinite(hi) ? hi : a + 1;
    return niceTicks(Math.min(a, b), Math.max(a, b), count);
  };
  // Fully automatic on every bound → preserve the legacy nice-rounded ticks.
  if (!minSet && !maxSet && !unit) return safe();
  if (!Number.isFinite(lo) || !Number.isFinite(hi) || hi <= lo) return safe();

  const step = unit ?? niceNumber((hi - lo) / Math.max(1, count - 1), true);
  if (!Number.isFinite(step) || step <= 0) return safe();
  // Explicit endpoints stay exact; only the side left on "automatic" is rounded.
  const start = minSet ? lo : Math.floor(lo / step) * step;
  const end = maxSet ? hi : Math.ceil(hi / step) * step;
  if (!(end > start)) return safe();
  const ticks: number[] = [];
  for (let v = start; v <= end + 1e-9 && ticks.length < 1000; v += step) {
    ticks.push(parseFloat(v.toPrecision(12)));
  }
  if (ticks.length === 0) return safe();
  // Guarantee the explicit max is the final tick even if step doesn't divide in.
  if (maxSet && Math.abs(ticks[ticks.length - 1] - end) > 1e-9) {
    ticks.push(parseFloat(end.toPrecision(12)));
  }
  return ticks;
}

function niceNumber(range: number, round: boolean): number {
  const exp = Math.floor(Math.log10(Math.max(range, 1e-9)));
  const frac = range / Math.pow(10, exp);
  let nice: number;
  if (round) {
    if (frac < 1.5) nice = 1;
    else if (frac < 3) nice = 2;
    else if (frac < 7) nice = 5;
    else nice = 10;
  } else {
    if (frac <= 1) nice = 1;
    else if (frac <= 2) nice = 2;
    else if (frac <= 5) nice = 5;
    else nice = 10;
  }
  return nice * Math.pow(10, exp);
}

export function formatTick(v: number): string {
  if (Number.isInteger(v)) return String(v);
  if (Math.abs(v) >= 1000) return v.toFixed(0);
  return v.toFixed(1);
}

export interface Scale {
  plotLeft: number;
  plotTop: number;
  plotW: number;
  plotH: number;
  /** x pixel for category index i (edge-to-edge: first at left, last at right). */
  xAt: (i: number) => number;
  /** y pixel for a value. */
  yAt: (v: number) => number;
  /** y pixel of the zero baseline (clamped into the plot). */
  zeroY: number;
  ticks: number[];
  /** Width of one category slot (for combo/column bar sizing). */
  slotW: number;
}

interface CartesianFrameProps {
  width: number;
  height: number;
  title: string | null;
  categories: string[];
  series: MultiSeriesData["series"];
  showTitle?: boolean;
  showAxes?: boolean;
  /** Axis Titles chart element — when on, renders the H/V axis titles
   *  (placeholder "Axis Title" until the user types custom text). */
  showAxisTitles?: boolean;
  showGridLines?: boolean;
  showLegend?: boolean;
  /** Excel-style data table band below the plot (one row per series). */
  showDataTable?: boolean;
  /** Per-series linear trendlines (least-squares over category index). */
  showTrendline?: boolean;
  /** Force 0 into the value domain (bars/area); lines may pass false. */
  includeZero?: boolean;
  /** Center categories within slots (combo/column-aligned) instead of edge-to-edge. */
  slotCentered?: boolean;
  /** "Display in reverse order" (categories reversed) moves the value axis to
   *  the RIGHT edge of the plot, matching Excel/WPS. */
  valueAxisRight?: boolean;
  /** "Display in reverse order" — flip the VALUE axis (max at bottom, 0 at top)
   *  so marks hang from the top. Category order is unchanged. */
  reverseValueAxis?: boolean;
  /** Override the value domain (e.g. stacked totals) instead of raw series values. */
  domainValues?: number[];
  yMin?: number | null;
  yMax?: number | null;
  /** Explicit value-axis major Unit (tick step) from the Vertical Axis section. */
  yUnit?: number | null;
  /** Per-title typography + axis-title text (from the editor sidebar). */
  titles?: ChartTitles;
  /** Value-axis tick-label typography + number format (Vertical Axis section). */
  axisLabel?: AxisLabelStyle;
  /** Category (horizontal) axis tick-label typography (Horizontal Axis section). */
  catLabel?: AxisLabelStyle;
  /** Chart-wide base font — drives the legend and data table. */
  baseFont?: BaseFont;
  /** Per-element drag offsets (fractions of width/height), keyed by data-chart-el. */
  elementOffsets?: Record<string, { x: number; y: number }>;
  /** data-chart-el key currently being edited inline — its text is hidden. */
  editingEl?: string | null;
  children: (scale: Scale) => ReactNode;
}

export function CartesianFrame({
  width,
  height,
  title,
  categories,
  series,
  showTitle = true,
  showAxes = true,
  showAxisTitles = false,
  showGridLines = true,
  showLegend = true,
  showDataTable = false,
  showTrendline = false,
  includeZero = true,
  slotCentered = false,
  valueAxisRight = false,
  reverseValueAxis = false,
  domainValues,
  yMin = null,
  yMax = null,
  yUnit = null,
  titles,
  axisLabel,
  catLabel,
  baseFont = DEFAULT_BASE_FONT,
  elementOffsets,
  editingEl,
  children,
}: CartesianFrameProps) {
  // Drag-offset transform for a draggable element (offsets are fractions of the
  // tile). Mirrors BarChart so line/area/scatter/combo titles are draggable too.
  const elOff = (k: string) => {
    const o = elementOffsets?.[k];
    return o ? `translate(${o.x * width}, ${o.y * height})` : undefined;
  };
  if (categories.length === 0 || series.length === 0) {
    return (
      <svg width={width} height={height}>
        <text x={width / 2} y={height / 2} textAnchor="middle" {...baseTextProps(baseFont, { fill: "#999" })}>
          No data
        </text>
      </svg>
    );
  }

  const hAxisT = titles?.hAxis;
  const vAxisT = titles?.vAxis;

  const TITLE_H = showTitle ? 26 : 6;
  const LEGEND_H = showLegend ? 22 : 0;
  const H_TITLE_H = showAxisTitles ? 16 : 0;
  const X_LABEL_H = (showAxes ? 18 : 6) + H_TITLE_H;
  // Value-axis gutter (ticks + optional rotated title). When categories are
  // reversed the axis lives on the right, so the gutter swaps sides.
  const V_AXIS_GUTTER = (showAxes ? 46 : 10) + (showAxisTitles ? 16 : 0);
  const PAD_LEFT = valueAxisRight ? 14 : V_AXIS_GUTTER;
  const PAD_RIGHT = valueAxisRight ? V_AXIS_GUTTER : 14;
  // Data table band — one row per series, reserved below the category labels.
  // Font + row height scale with the chart base font (Chart Colors and Font).
  const dtFontSize = scaledBaseSize(9, baseFont);
  const DT_ROW_H = Math.max(16, dtFontSize + 7);
  const DATA_TABLE_H = showDataTable ? series.length * DT_ROW_H + 6 : 0;

  const plotLeft = PAD_LEFT;
  const plotTop = TITLE_H;
  const plotW = Math.max(0, width - PAD_LEFT - PAD_RIGHT);
  const plotH = Math.max(0, height - TITLE_H - X_LABEL_H - LEGEND_H - DATA_TABLE_H);

  // Air-empty cells (null) are excluded from the value domain entirely.
  const allValues = domainValues && domainValues.length > 0
    ? domainValues
    : series.flatMap((s) => s.values).filter((v): v is number => v != null);
  let lo = allValues.length ? Math.min(...allValues) : 0;
  let hi = allValues.length ? Math.max(...allValues) : 0;
  if (includeZero) {
    lo = Math.min(0, lo);
    hi = Math.max(0, hi);
  }
  if (lo === hi) {
    hi = lo + 1;
  }
  const minSet = yMin != null && !Number.isNaN(yMin);
  const maxSet = yMax != null && !Number.isNaN(yMax);
  const ticks = axisTicks(
    minSet ? yMin! : lo,
    maxSet ? yMax! : hi,
    6,
    { minSet, maxSet, unit: yUnit },
  );
  const tickMin = ticks[0];
  const tickMax = ticks[ticks.length - 1];
  const span = Math.max(1e-9, tickMax - tickMin);

  const n = categories.length;
  const xStep = slotCentered ? plotW / n : n > 1 ? plotW / (n - 1) : plotW;
  const xAt = (i: number) =>
    slotCentered ? plotLeft + (i + 0.5) * xStep : plotLeft + (n > 1 ? i * xStep : plotW / 2);
  // Width of one category slot (for combo/column bar sizing).
  const slotW = plotW / n;
  const yAt = (v: number) =>
    plotTop + ((reverseValueAxis ? v - tickMin : tickMax - v) / span) * plotH;
  const zeroY = yAt(Math.min(Math.max(0, tickMin), tickMax));

  const scale: Scale = { plotLeft, plotTop, plotW, plotH, xAt, yAt, zeroY, ticks, slotW };

  return (
    <svg width={width} height={height} xmlns="http://www.w3.org/2000/svg">
      {showTitle && (
        <g data-chart-el="chart-title" transform={elOff("chart-title")} opacity={editingEl === "chart-title" ? 0 : 1}>
          <text
            x={width / 2}
            y={18}
            textAnchor="middle"
            {...(titles?.chart ? titleTextProps(titles.chart) : baseTextProps(baseFont, { size: 15, fill: "#444" }))}
          >
            {title && title.trim().length > 0 ? title : "Chart Title"}
          </text>
        </g>
      )}

      {/* Gridlines + value-axis labels */}
      {(showGridLines || showAxes) &&
        ticks.map((t) => {
          const y = yAt(t);
          return (
            <g key={t}>
              {showGridLines && <line x1={plotLeft} y1={y} x2={plotLeft + plotW} y2={y} stroke={GRID_LINE} strokeWidth={1} />}
              {showAxes && (
                <text
                  x={valueAxisRight ? plotLeft + plotW + 6 : plotLeft - 6}
                  y={y + 4}
                  textAnchor={valueAxisRight ? "start" : "end"}
                  {...(axisLabel ? axisTextProps(axisLabel) : baseTextProps(baseFont, { size: 11, fill: "#555" }))}
                >
                  {axisLabel ? formatAxisValue(t, axisLabel.numberFormat) : formatTick(t)}
                </text>
              )}
            </g>
          );
        })}

      {/* Axis spines — the value spine sits on the right when the axis is flipped. */}
      {showAxes && (
        <g>
          {(() => {
            const spineX = valueAxisRight ? plotLeft + plotW : plotLeft;
            return <line x1={spineX} y1={plotTop} x2={spineX} y2={plotTop + plotH} stroke={AXIS_LINE} strokeWidth={1} />;
          })()}
          <line x1={plotLeft} y1={zeroY} x2={plotLeft + plotW} y2={zeroY} stroke={AXIS_LINE} strokeWidth={1} />
        </g>
      )}

      {/* Series marks (render-prop) */}
      {children(scale)}

      {/* Per-series linear trendlines (least-squares over category index). */}
      {showTrendline && categories.length > 1 &&
        series.map((ser, si) => {
          const ys = ser.values;
          const nN = ys.length;
          if (nN < 2) return null;
          let sumX = 0, sumY = 0, sumXY = 0, sumXX = 0;
          for (let i = 0; i < nN; i++) {
            sumX += i; sumY += ys[i] ?? 0; sumXY += i * (ys[i] ?? 0); sumXX += i * i;
          }
          const denom = nN * sumXX - sumX * sumX || 1;
          const m = (nN * sumXY - sumX * sumY) / denom;
          const b0 = (sumY - m * sumX) / nN;
          return (
            <line
              key={`trend-${si}`}
              x1={xAt(0)} y1={yAt(b0)}
              x2={xAt(nN - 1)} y2={yAt(m * (nN - 1) + b0)}
              stroke={ser.color}
              strokeWidth={1.5}
              strokeDasharray="5 4"
              opacity={0.9}
            />
          );
        })}

      {/* Category labels */}
      {showAxes &&
        categories.map((cat, i) => (
          <text key={i} x={xAt(i)} y={plotTop + plotH + 14} textAnchor="middle" {...(catLabel ? axisTextProps(catLabel) : baseTextProps(baseFont, { fill: "#555" }))}>
            {cat.length > 8 ? `${cat.slice(0, 8)}…` : cat}
          </text>
        ))}

      {/* Horizontal axis title — centered under the category labels. Shown
          when the Axis Titles element is on; placeholder until custom text. */}
      {showAxisTitles && (
        <g data-chart-el="h-axis-title" transform={elOff("h-axis-title")} opacity={editingEl === "h-axis-title" ? 0 : 1}>
          <text
            x={plotLeft + plotW / 2}
            y={plotTop + plotH + 14 + 14}
            textAnchor="middle"
            {...(hAxisT ? titleTextProps(hAxisT) : baseTextProps(baseFont, { size: 11, fill: "#666" }))}
          >
            {hAxisT && hAxisT.text.trim()
              ? truncateToWidth(hAxisT.text, hAxisT.size, plotW, hAxisT.bold)
              : "Axis Title"}
          </text>
        </g>
      )}

      {/* Vertical axis title — rotated along the value-axis edge (left, or right
          when the axis is flipped). Budget = plot height. */}
      {showAxisTitles && (() => {
        const vtX = valueAxisRight ? width - 14 : 14;
        return (
          <g data-chart-el="v-axis-title" transform={elOff("v-axis-title")} opacity={editingEl === "v-axis-title" ? 0 : 1}>
            <text
              x={vtX}
              y={plotTop + plotH / 2}
              textAnchor="middle"
              transform={`rotate(-90, ${vtX}, ${plotTop + plotH / 2})`}
              {...(vAxisT ? titleTextProps(vAxisT) : baseTextProps(baseFont, { size: 11, fill: "#666" }))}
            >
              {vAxisT && vAxisT.text.trim()
                ? truncateToWidth(vAxisT.text, vAxisT.size, plotH, vAxisT.bold)
                : "Axis Title"}
            </text>
          </g>
        );
      })()}

      {/* Data table band — one row per series (colour swatch + name in the
          left gutter, values aligned under each category), between the
          category axis and the legend. Matches the BarChart data table. */}
      {showDataTable && (
        <g transform={`translate(0, ${height - LEGEND_H - DATA_TABLE_H})`}>
          <line x1={2} y1={0} x2={plotLeft + plotW} y2={0} stroke="#ccc" strokeWidth={1} />
          {series.map((ser, si) => {
            const name = ser.name.length > 6 ? `${ser.name.slice(0, 6)}…` : ser.name;
            return (
              <g key={si} transform={`translate(0, ${si * DT_ROW_H})`}>
                <line x1={2} y1={DT_ROW_H} x2={plotLeft + plotW} y2={DT_ROW_H} stroke="#eee" strokeWidth={1} />
                <rect x={2} y={DT_ROW_H / 2 - 4} width={8} height={8} fill={ser.color} />
                <text x={13} y={DT_ROW_H / 2 + 3} {...baseTextProps(baseFont, { size: dtFontSize, fill: "#555" })}>
                  {name}
                </text>
                {categories.map((_, ci) => {
                  const raw = ser.values[ci];
                  return (
                    <text key={ci} x={xAt(ci)} y={DT_ROW_H / 2 + 3} textAnchor="middle" {...baseTextProps(baseFont, { size: dtFontSize, fill: "#444" })}>
                      {raw == null ? "" : Number.isInteger(raw) ? raw : raw.toFixed(1)}
                    </text>
                  );
                })}
              </g>
            );
          })}
        </g>
      )}

      {/* Bottom legend (centered horizontal swatches) — matches WPS. When
          trendlines are on, each fitted series also gets a dashed "Linear (…)"
          legend entry. */}
      {showLegend && (
        <g data-chart-el="legend" transform={elOff("legend")} opacity={editingEl === "legend" ? 0 : 1}>
          <Legend
            width={width}
            y={height - LEGEND_H + 6}
            series={series}
            trendlines={
              showTrendline && categories.length > 1
                ? series.filter((s) => s.values.length >= 2).map((s) => ({ name: `Linear (${s.name})`, color: s.color }))
                : undefined
            }
            baseFont={baseFont}
          />
        </g>
      )}
    </svg>
  );
}

export function Legend({
  width,
  y,
  series,
  trendlines,
  baseFont = DEFAULT_BASE_FONT,
}: {
  width: number;
  y: number;
  series: MultiSeriesData["series"];
  /** Trendline legend entries (rendered with a dashed-line swatch after the
   *  series swatches) — WPS/Excel list each fitted trendline in the legend. */
  trendlines?: { name: string; color: string }[];
  baseFont?: BaseFont;
}) {
  // Estimate each entry width (swatch + text + gap) and center the row. The
  // text renders at the chart's base-font size, so the per-char advance must
  // scale with it — otherwise larger fonts overflow / overlap neighbours.
  const charW = baseFont.size * (baseFont.bold ? 0.62 : 0.56);
  const entryW = (name: string) => 15 + name.length * charW + 14;
  const entries = [
    ...series.map((s) => ({ name: s.name, color: s.color, w: entryW(s.name), dashed: false })),
    ...(trendlines ?? []).map((t) => ({ name: t.name, color: t.color, w: entryW(t.name), dashed: true })),
  ];
  const total = entries.reduce((a, e) => a + e.w, 0);
  let x = Math.max(8, (width - total) / 2);
  return (
    <g>
      {entries.map((e, i) => {
        const ex = x;
        x += e.w;
        return (
          <g key={i} transform={`translate(${ex}, ${y})`}>
            {e.dashed ? (
              <line x1={0} y1={6} x2={11} y2={6} stroke={e.color} strokeWidth={1.5} strokeDasharray="3 2" />
            ) : (
              <rect x={0} y={0} width={11} height={11} fill={e.color} />
            )}
            <text x={15} y={10} {...baseTextProps(baseFont, { fill: "#555" })}>
              {e.name}
            </text>
          </g>
        );
      })}
    </g>
  );
}

"use client";

/**
 * BarChart (column variant) — visual matched 1:1 against WPS Sheets reference:
 *   - "Chart Title" centered at top (placeholder text when title is blank)
 *   - Y-axis tick labels on the left
 *   - Light horizontal gridlines at each tick
 *   - Bars centered in each category slot with WPS-default gap width
 *   - X-axis category labels along the bottom
 *   - Optional: data labels above bars, trendline, border stroke
 */

import { Legend, titleTextProps, axisTextProps, baseTextProps, scaledBaseSize, columnLabelY, barLabelX, formatAxisValue, buildDataLabelText, DataLabel, truncateToWidth, DEFAULT_DATA_LABEL, DEFAULT_BASE_FONT, type BaseFont, type ChartTitles, type AxisLabelStyle, type DataLabelStyle } from "./chartCartesian";

interface SeriesPoint {
  label: string;
  // `null` = empty source cell under "Show empty cell as = Air" (gap, no label).
  value: number | null;
  color: string;
}

interface MultiSeriesData {
  categories: string[];
  // `null` = empty source cell under "Show empty cell as = Air" (gap, no label).
  series: { name: string; color: string; values: (number | null)[] }[];
}

interface BarChartProps {
  width: number;
  height: number;
  title: string | null;
  data: SeriesPoint[];
  showDataLabels?: boolean;
  borderColor?: string;
  gapWidth?: number;
  showTrendline?: boolean;
  reverseOrder?: boolean;
  yMin?: number | null;
  yMax?: number | null;
  yUnit?: number | null;
  valueAxisRight?: boolean;
  // Element visibility (from ChartElementsPopover):
  showTitle?: boolean;
  showAxes?: boolean;
  showAxisTitles?: boolean;
  showGridLines?: boolean;
  showLegend?: boolean;
  showDataTable?: boolean;
  // Subtype + multi-series support:
  /** "clustered" (default) · "stacked" · "stacked100" */
  subtype?: string | null;
  /** "vertical" (column chart) · "horizontal" (bar chart) */
  orientation?: "vertical" | "horizontal";
  multiSeries?: MultiSeriesData;
  titles?: ChartTitles;
  axisLabel?: AxisLabelStyle;
  /** Category (horizontal) axis tick-label typography (Horizontal Axis section). */
  catLabel?: AxisLabelStyle;
  dataLabel?: DataLabelStyle;
  baseFont?: BaseFont;
  /** Drag offsets (fractions of width/height) per draggable element. */
  elementOffsets?: Record<string, { x: number; y: number }>;
  /** data-chart-el key whose text is hidden because it's being edited. */
  editingEl?: string | null;
}

/** Compute "nice" tick values for a numeric range. */
function niceTicks(min: number, max: number, count = 6): number[] {
  if (max === min) {
    max = min + 1;
  }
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

// Value-axis ticks honouring explicit Vertical-Axis overrides (Min/Max/Unit).
// Auto bounds nice-round as before; an explicit bound is used as the EXACT
// endpoint and an explicit Unit forces the step (matches WPS/Excel).
function axisTicks(
  lo: number,
  hi: number,
  count: number,
  opts: { minSet: boolean; maxSet: boolean; unit: number | null },
): number[] {
  const { minSet, maxSet } = opts;
  const unit = opts.unit != null && Number.isFinite(opts.unit) && opts.unit > 0 ? opts.unit : null;
  // Safe fallback over the sorted range — always non-empty, never NaN. Used for
  // any degenerate input (Max ≤ Min, non-finite bounds, bad step).
  const safe = () => {
    const a = Number.isFinite(lo) ? lo : 0;
    const b = Number.isFinite(hi) ? hi : a + 1;
    return niceTicks(Math.min(a, b), Math.max(a, b), count);
  };
  if (!minSet && !maxSet && !unit) return safe();
  if (!Number.isFinite(lo) || !Number.isFinite(hi) || hi <= lo) return safe();
  const step = unit ?? niceNumber((hi - lo) / Math.max(1, count - 1), true);
  if (!Number.isFinite(step) || step <= 0) return safe();
  const start = minSet ? lo : Math.floor(lo / step) * step;
  const end = maxSet ? hi : Math.ceil(hi / step) * step;
  if (!(end > start)) return safe();
  const ticks: number[] = [];
  for (let v = start; v <= end + 1e-9 && ticks.length < 1000; v += step) {
    ticks.push(parseFloat(v.toPrecision(12)));
  }
  if (ticks.length === 0) return safe();
  if (maxSet && Math.abs(ticks[ticks.length - 1] - end) > 1e-9) {
    ticks.push(parseFloat(end.toPrecision(12)));
  }
  return ticks;
}

function niceNumber(range: number, round: boolean): number {
  const exp = Math.floor(Math.log10(range));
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

function formatTick(v: number): string {
  if (Number.isInteger(v)) return String(v);
  if (Math.abs(v) >= 1000) return v.toFixed(0);
  return v.toFixed(1);
}

// ── Excel-accurate axis styling ────────────────────────────────────────────
// Excel 2016+/WPS draw the value-axis spine, the category baseline and the
// major gridlines in the same light grey, with short outside tick marks.
const AXIS_LINE = "#D9D9D9";
const GRID_LINE = "#D9D9D9";
const TICK_LEN = 4;
// Excel's default column "gap width" is 182% (bar = slot / (1 + 1.82)). Used as
// the FALLBACK only — charts that stored their own gapWidth keep it.
const EXCEL_GAP_WIDTH = 182;

export function BarChart({
  width,
  height,
  title,
  data,
  showDataLabels = false,
  borderColor = "transparent",
  gapWidth = EXCEL_GAP_WIDTH,
  showTrendline = false,
  reverseOrder = false,
  titles,
  axisLabel,
  catLabel,
  dataLabel,
  baseFont = DEFAULT_BASE_FONT,
  yMin = null,
  yMax = null,
  yUnit = null,
  valueAxisRight = false,
  showTitle = true,
  showAxes = true,
  showAxisTitles = false,
  showGridLines = true,
  showLegend = false,
  showDataTable = false,
  subtype = "clustered",
  orientation = "vertical",
  multiSeries,
  elementOffsets,
  editingEl,
}: BarChartProps) {
  // Multi-series fork: when the data range yields ≥2 numeric columns AND the
  // subtype is stacked-flavoured, defer to the dedicated stacked renderer.
  // A single-series stacked / 100%-stacked chart is NOT synthesized into a
  // fake 2-series split — WPS renders it as ONE solid bar per category (full
  // value for "stacked", normalised to 100% for "stacked100"). The dedicated
  // multi-series renderer handles a 1-series MultiSeriesData correctly.
  const isStacked = subtype === "stacked" || subtype === "stacked100";
  const hasRealMulti = !!multiSeries && multiSeries.series.length >= 2;
  const hasSingle = !!multiSeries && multiSeries.series.length === 1 && multiSeries.categories.length > 0;

  const effectiveMulti = multiSeries;
  const useMulti = hasRealMulti || (hasSingle && isStacked);
  if (useMulti && (isStacked || subtype === "clustered")) {
    return (
      <BarChartStackedOrClustered
        width={width}
        height={height}
        title={title}
        multiSeries={effectiveMulti!}
        subtype={subtype ?? "clustered"}
        orientation={orientation}
        showTitle={showTitle}
        showAxes={showAxes}
        showAxisTitles={showAxisTitles}
        showGridLines={showGridLines}
        showLegend={showLegend}
        showDataLabels={showDataLabels}
        showDataTable={showDataTable}
        showTrendline={showTrendline}
        gapWidth={gapWidth}
        borderColor={borderColor}
        reverseOrder={reverseOrder}
        yMin={yMin}
        yMax={yMax}
        yUnit={yUnit}
        valueAxisRight={valueAxisRight}
        titles={titles}
        axisLabel={axisLabel}
        catLabel={catLabel}
        dataLabel={dataLabel}
        baseFont={baseFont}
        elementOffsets={elementOffsets}
        editingEl={editingEl}
      />
    );
  }
  // Drag-offset transform for a draggable element (offsets are fractions).
  const elOff = (k: string) => {
    const o = elementOffsets?.[k];
    return o ? `translate(${o.x * width}, ${o.y * height})` : undefined;
  };
  const dl = dataLabel ?? DEFAULT_DATA_LABEL;
  const TITLE_H = showTitle ? 28 : 0;
  const PAD_TOP = 12;
  const X_AXIS_LABEL_H = showAxisTitles ? 14 : 0;
  const PAD_BOTTOM = (showAxes ? 24 : 8) + X_AXIS_LABEL_H;
  // Value-axis gutter (labels + optional title). Reversed categories push the
  // value axis — and its gutter — to the right edge (Excel/WPS).
  const V_GUTTER = (showAxes ? 44 : 12) + (showAxisTitles ? 14 : 0);
  const PAD_LEFT = valueAxisRight ? 12 : V_GUTTER;
  const PAD_RIGHT = valueAxisRight ? V_GUTTER : 12;
  // x of the value-axis spine: left edge normally, right edge when flipped.
  const valAxisX = valueAxisRight ? width - PAD_RIGHT : PAD_LEFT;
  const DATA_TABLE_H = showDataTable ? 26 : 0;

  const plotW = Math.max(0, width - PAD_LEFT - PAD_RIGHT);
  const plotH = Math.max(0, height - TITLE_H - PAD_TOP - PAD_BOTTOM - DATA_TABLE_H);

  if (data.length === 0) {
    return (
      <svg width={width} height={height}>
        <text x={width / 2} y={height / 2} textAnchor="middle" {...baseTextProps(baseFont, { fill: "#999" })}>
          No data
        </text>
      </svg>
    );
  }

  // "Display in reverse order" reverses the VALUE (vertical) axis — max at the
  // bottom, 0 at the top — so the bars hang from the top. Category order is
  // unchanged (we don't reorder the data).
  const ordered = data;
  // Air-empty cells (null) are excluded from the value domain.
  const numericVals = ordered.map((d) => d.value).filter((v): v is number => v != null);
  const rawMax = Math.max(...numericVals, 0);
  const rawMin = Math.min(...numericVals, 0);
  const minSet = yMin != null && !Number.isNaN(yMin);
  const maxSet = yMax != null && !Number.isNaN(yMax);
  const effMin = minSet ? yMin! : rawMin;
  const effMax = maxSet ? yMax! : rawMax;
  const ticks = axisTicks(effMin, effMax, 7, { minSet, maxSet, unit: yUnit });
  const tickMin = ticks[0];
  const tickMax = ticks[ticks.length - 1];
  const span = Math.max(1e-9, tickMax - tickMin);

  const slot = plotW / ordered.length;
  // Excel gap-width: 100% → bar = slot/2; 150% (default) → bar ≈ 0.4 × slot.
  const barW = Math.max(2, slot / (1 + gapWidth / 100));

  // Reversed axis flips the value→pixel mapping; every tick, spine, bar and
  // label routes through yFor, so they all follow the flip automatically.
  const yFor = (v: number) =>
    TITLE_H + PAD_TOP + ((reverseOrder ? v - tickMin : tickMax - v) / span) * plotH;

  // Trendline endpoints (linear regression in screen space).
  let trend: { y1: number; y2: number } | null = null;
  if (showTrendline && ordered.length > 1) {
    const xs = ordered.map((_, i) => i);
    const ys = ordered.map((d) => d.value ?? 0);
    const n = xs.length;
    const sumX = xs.reduce((a, b) => a + b, 0);
    const sumY = ys.reduce((a, b) => a + b, 0);
    const sumXY = xs.reduce((s, x, i) => s + x * ys[i], 0);
    const sumXX = xs.reduce((s, x) => s + x * x, 0);
    const denom = n * sumXX - sumX * sumX || 1;
    const m = (n * sumXY - sumX * sumY) / denom;
    const b0 = (sumY - m * sumX) / n;
    trend = { y1: yFor(b0), y2: yFor(m * (n - 1) + b0) };
  }

  return (
    <svg width={width} height={height} xmlns="http://www.w3.org/2000/svg">
      {/* Chart title (placeholder when blank, matching WPS) */}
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

      {/* Vertical axis title — user text (styled) when set, else placeholder. */}
      {showAxisTitles && (
        <text
          x={14}
          y={TITLE_H + PAD_TOP + plotH / 2}
          textAnchor="middle"
          {...(titles?.vAxis ? titleTextProps(titles.vAxis) : baseTextProps(baseFont, { size: 11, fill: "#666" }))}
          transform={`rotate(-90, 14, ${TITLE_H + PAD_TOP + plotH / 2})`}
        >
          {titles?.vAxis.text.trim()
            ? truncateToWidth(titles.vAxis.text, titles.vAxis.size, plotH, titles.vAxis.bold)
            : "Axis Title"}
        </text>
      )}

      {/* Horizontal gridlines + Y-axis labels */}
      {(showGridLines || showAxes) && ticks.map((t) => {
        const y = yFor(t);
        return (
          <g key={t}>
            {showGridLines && (
              <line
                x1={PAD_LEFT}
                y1={y}
                x2={width - PAD_RIGHT}
                y2={y}
                stroke={GRID_LINE}
                strokeWidth={1}
              />
            )}
            {showAxes && (
              <text
                x={valueAxisRight ? valAxisX + 6 : valAxisX - 6}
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

      {/* Axis spines + tick marks (Excel always draws these when the axis is
          shown — independent of gridlines). Value axis = vertical line at the
          plot's left edge; category axis = horizontal baseline at value 0. */}
      {showAxes && (() => {
        const top = TITLE_H + PAD_TOP;
        const bottom = yFor(tickMin);
        const baselineV = Math.min(Math.max(0, tickMin), tickMax);
        const baseY = yFor(baselineV);
        return (
          <g>
            {/* value-axis spine (right edge when categories are reversed) */}
            <line x1={valAxisX} y1={top} x2={valAxisX} y2={bottom} stroke={AXIS_LINE} strokeWidth={1} />
            {/* category-axis baseline */}
            <line x1={PAD_LEFT} y1={baseY} x2={width - PAD_RIGHT} y2={baseY} stroke={AXIS_LINE} strokeWidth={1} />
            {/* value-axis major tick marks (outside, 4px) */}
            {ticks.map((t) => (
              <line key={`vt-${t}`} x1={valueAxisRight ? valAxisX + TICK_LEN : valAxisX - TICK_LEN} y1={yFor(t)} x2={valAxisX} y2={yFor(t)} stroke={AXIS_LINE} strokeWidth={1} />
            ))}
          </g>
        );
      })()}

      {/* Bars + category labels */}
      {ordered.map((point, i) => {
        const slotX = PAD_LEFT + i * slot;
        const x = slotX + (slot - barW) / 2;
        // Bars grow from the ZERO baseline (clamped into the visible range), so
        // positive values rise above it and negatives hang below it — instead
        // of every bar starting at the axis floor (tickMin).
        const baselineV = Math.min(Math.max(0, tickMin), tickMax);
        const yBase = yFor(baselineV);
        // Air-empty cell (null) → no bar and no label (gap); category label stays.
        const cellVal = point.value;
        const yVal = yFor(cellVal ?? 0);
        const y = Math.min(yBase, yVal);
        const barH = Math.max(0, Math.abs(yVal - yBase));
        return (
          <g key={i}>
            {cellVal != null && (
              <rect
                x={x}
                y={y}
                width={barW}
                height={barH}
                fill={point.color}
                stroke={borderColor && borderColor !== "transparent" ? borderColor : "none"}
                strokeWidth={borderColor && borderColor !== "transparent" ? 1 : 0}
                opacity={0.92}
              />
            )}
            {showDataLabels && cellVal != null && (
              <DataLabel
                x={x + barW / 2}
                // Reversed value axis flips which end is the value tip.
                y={columnLabelY(dl.position, y, barH, (cellVal >= 0) !== reverseOrder)}
                anchor="middle"
                dl={dl}
                color={point.color}
                text={buildDataLabelText(dl, { value: cellVal, category: point.label })}
              />
            )}
            {showAxes && (
              <text
                x={slotX + slot / 2}
                y={height - 6 - X_AXIS_LABEL_H - DATA_TABLE_H}
                textAnchor="middle"
                {...(catLabel ? axisTextProps(catLabel) : baseTextProps(baseFont, { fill: "#555" }))}
              >
                {point.label.length > 8 ? `${point.label.slice(0, 8)}…` : point.label}
              </text>
            )}
          </g>
        );
      })}

      {/* Trendline (only when enabled) */}
      {trend && (
        <line
          x1={PAD_LEFT + slot / 2}
          y1={trend.y1}
          x2={width - PAD_RIGHT - slot / 2}
          y2={trend.y2}
          stroke="#FF6D00"
          strokeWidth={1.5}
          strokeDasharray="4,2"
        />
      )}

      {/* Horizontal axis title — user text (styled) when set, else placeholder. */}
      {showAxisTitles && (
        <text
          x={PAD_LEFT + plotW / 2}
          y={height - DATA_TABLE_H - 4}
          textAnchor="middle"
          {...(titles?.hAxis ? titleTextProps(titles.hAxis) : baseTextProps(baseFont, { size: 11, fill: "#666" }))}
        >
          {titles?.hAxis.text.trim()
            ? truncateToWidth(titles.hAxis.text, titles.hAxis.size, plotW, titles.hAxis.bold)
            : "Axis Title"}
        </text>
      )}

      {/* Single-series column/bar: WPS shows no legend (one series needs no key). */}

      {/* Data Table band at bottom */}
      {showDataTable && (
        <g transform={`translate(${PAD_LEFT}, ${height - DATA_TABLE_H})`}>
          <line x1={0} y1={0} x2={plotW} y2={0} stroke="#ccc" />
          <line x1={0} y1={DATA_TABLE_H - 1} x2={plotW} y2={DATA_TABLE_H - 1} stroke="#ccc" />
          {ordered.map((p, i) => (
            <text
              key={i}
              x={i * slot + slot / 2}
              y={DATA_TABLE_H / 2 + 4}
              textAnchor="middle"
              {...baseTextProps(baseFont, { size: 10, fill: "#444" })}
            >
              {p.value == null ? "" : Number.isInteger(p.value) ? p.value : p.value.toFixed(1)}
            </text>
          ))}
        </g>
      )}
    </svg>
  );
}

// ── Multi-series renderer: clustered / stacked / stacked100 ────────────────
//   Used when the chart's data range contains ≥2 numeric columns. The flat
//   single-series BarChart above is reused for single-column ranges.
interface StackedProps {
  width: number;
  height: number;
  title: string | null;
  multiSeries: MultiSeriesData;
  subtype: string;
  orientation: "vertical" | "horizontal";
  showTitle: boolean;
  showAxes: boolean;
  showAxisTitles: boolean;
  showGridLines: boolean;
  showLegend: boolean;
  showDataLabels: boolean;
  showDataTable: boolean;
  showTrendline: boolean;
  gapWidth: number;
  borderColor: string;
  reverseOrder?: boolean;
  yMin?: number | null;
  yMax?: number | null;
  yUnit?: number | null;
  valueAxisRight?: boolean;
  titles?: ChartTitles;
  axisLabel?: AxisLabelStyle;
  catLabel?: AxisLabelStyle;
  dataLabel?: DataLabelStyle;
  baseFont?: BaseFont;
  elementOffsets?: Record<string, { x: number; y: number }>;
  editingEl?: string | null;
}

function BarChartStackedOrClustered({
  width, height, title, multiSeries, subtype, orientation,
  showTitle, showAxes, showAxisTitles, showGridLines, showLegend,
  showDataLabels, showDataTable, showTrendline, gapWidth, borderColor, reverseOrder = false,
  yMin = null, yMax = null, yUnit = null, valueAxisRight = false, titles, axisLabel, catLabel, dataLabel, baseFont = DEFAULT_BASE_FONT, elementOffsets, editingEl,
}: StackedProps) {
  const horiz = orientation === "horizontal";
  // Drag-offset transform for a draggable element (offsets are fractions).
  const elOff = (k: string) => {
    const o = elementOffsets?.[k];
    return o ? `translate(${o.x * width}, ${o.y * height})` : undefined;
  };
  const dl = dataLabel ?? DEFAULT_DATA_LABEL;
  const isStacked = subtype === "stacked" || subtype === "stacked100";
  const isPct = subtype === "stacked100";

  // "Display in reverse order" reverses the VALUE axis (flips valuePx below) —
  // category order is unchanged.
  const { categories, series } = multiSeries;
  if (categories.length === 0 || series.length === 0) {
    return (
      <svg width={width} height={height}>
        <text x={width / 2} y={height / 2} textAnchor="middle" {...baseTextProps(baseFont, { fill: "#999" })}>
          No data
        </text>
      </svg>
    );
  }

  const TITLE_H = showTitle ? 28 : 0;
  const PAD_TOP = 12;
  const X_AXIS_LABEL_H = showAxisTitles ? 14 : 0;
  const LEGEND_H = showLegend ? 22 : 0;
  // Data table: one row per series (with a name/swatch gutter), reserved below
  // the plot. Only meaningful for vertical (column) charts — Excel doesn't show
  // a data table band for horizontal bars.
  // Data-table font + row height scale with the chart base font (Chart Colors
  // and Font), matching the value-axis ticks.
  const dtFontSize = scaledBaseSize(9, baseFont);
  const DT_ROW_H = Math.max(16, dtFontSize + 7);
  const showTable = showDataTable && !horiz;
  const DATA_TABLE_H = showTable ? multiSeries.series.length * DT_ROW_H + 6 : 0;
  const PAD_BOTTOM = (showAxes ? 24 : 8) + X_AXIS_LABEL_H + LEGEND_H + DATA_TABLE_H;
  // Reversed categories move the value axis to the right — only for vertical
  // columns (for horizontal bars the value axis runs along the bottom).
  const vAxisRight = valueAxisRight && !horiz;
  const V_GUTTER = (showAxes ? 44 : 12) + (showAxisTitles ? 14 : 0);
  const PAD_LEFT = vAxisRight ? 12 : V_GUTTER;
  const PAD_RIGHT = vAxisRight ? V_GUTTER : 12;
  const plotW = Math.max(0, width - PAD_LEFT - PAD_RIGHT);
  const plotH = Math.max(0, height - TITLE_H - PAD_TOP - PAD_BOTTOM);

  // Compute per-category totals for the value axis. For stacked we use sums;
  // for stacked100 we always normalise to 1; for clustered we use max single.
  const catCount = categories.length;
  const stackTotals = categories.map((_, ci) =>
    series.reduce((s, ser) => s + (ser.values[ci] ?? 0), 0),
  );
  // Clustered charts use a SIGNED domain so negative values render below the
  // zero line; stacked/percent keep their 0-based axis (stacked-with-negatives
  // is a distinct, rarer case and is not handled here — see note below).
  const allValues = series.flatMap((ser) => ser.values).filter((v): v is number => v != null);
  const clusteredMin = Math.min(0, ...allValues);
  const clusteredMax = Math.max(0, ...allValues, 1);
  // Running cumulative bounds for a stacked bar — so negative segments (which
  // pull the stack back down past zero) stay inside the value-axis domain
  // instead of overflowing the plot.
  let stackLo = 0;
  let stackHi = 0;
  for (let ci = 0; ci < catCount; ci++) {
    let cum = 0;
    for (const ser of series) {
      cum += ser.values[ci] ?? 0;
      if (cum < stackLo) stackLo = cum;
      if (cum > stackHi) stackHi = cum;
    }
  }
  // 100%-stacked always uses a 0→100% axis in fixed 10% steps (11 labels), to
  // match WPS exactly. Other subtypes use "nice" auto-ticks.
  // Honour explicit Vertical-Axis bounds from the sidebar (yMin/yMax) when set,
  // otherwise fall back to the auto-resolved domain.
  const hasMin = yMin != null && !Number.isNaN(yMin);
  const hasMax = yMax != null && !Number.isNaN(yMax);
  const ticks = isPct
    ? Array.from({ length: 11 }, (_, i) => i / 10)
    : isStacked
      ? axisTicks(hasMin ? yMin! : stackLo, hasMax ? yMax! : Math.max(stackHi, 1), 6, { minSet: hasMin, maxSet: hasMax, unit: yUnit })
      : axisTicks(hasMin ? yMin! : clusteredMin, hasMax ? yMax! : clusteredMax, 6, { minSet: hasMin, maxSet: hasMax, unit: yUnit });
  const tickMin = ticks[0];
  const tickMax = ticks[ticks.length - 1];
  const span = Math.max(1e-9, tickMax - tickMin);

  // Slot = one category. Bar width inside the slot depends on subtype.
  const slot = (horiz ? plotH : plotW) / catCount;
  const innerGap = slot / (1 + gapWidth / 100);
  const barW = isStacked
    ? innerGap                          // one stacked bar per category
    : innerGap / series.length;         // clustered: split slot across series

  const axisLen = horiz ? plotW : plotH;
  // Position of value v along the value axis, measured from the axis origin
  // (the tickMin end). For stacked/percent tickMin is 0, so this is identical
  // to the old (v/tickMax)*len mapping — stacked behaviour is unchanged.
  // "Display in reverse order" flips the value axis (max at the far end), so
  // bars + ticks + the zero line all mirror through this one function.
  const valuePx = (v: number) =>
    ((reverseOrder ? tickMax - v : v - tickMin) / span) * axisLen;
  // Pixel position of the zero line, clamped into the plot.
  const zeroPx = Math.max(0, Math.min(axisLen, valuePx(0)));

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

      {/* Vertical axis title — user text (styled) when set, else placeholder. */}
      {showAxisTitles && (
        <g data-chart-el="v-axis-title" transform={elOff("v-axis-title")} opacity={editingEl === "v-axis-title" ? 0 : 1}>
          <text
            x={vAxisRight ? width - 14 : 14}
            y={TITLE_H + PAD_TOP + plotH / 2}
            textAnchor="middle"
            {...(titles?.vAxis ? titleTextProps(titles.vAxis) : baseTextProps(baseFont, { size: 11, fill: "#666" }))}
            transform={`rotate(-90, ${vAxisRight ? width - 14 : 14}, ${TITLE_H + PAD_TOP + plotH / 2})`}
          >
            {titles?.vAxis.text.trim()
              ? truncateToWidth(titles.vAxis.text, titles.vAxis.size, plotH, titles.vAxis.bold)
              : "Axis Title"}
          </text>
        </g>
      )}
      {showAxisTitles && (
        <g data-chart-el="h-axis-title" transform={elOff("h-axis-title")} opacity={editingEl === "h-axis-title" ? 0 : 1}>
          <text
            x={PAD_LEFT + plotW / 2}
            // Sit above the legend band (and the data-table band) when shown, so
            // the horizontal axis title never overlaps the legend at the bottom.
            y={height - LEGEND_H - DATA_TABLE_H - 4}
            textAnchor="middle"
            {...(titles?.hAxis ? titleTextProps(titles.hAxis) : baseTextProps(baseFont, { size: 11, fill: "#666" }))}
          >
            {titles?.hAxis.text.trim()
              ? truncateToWidth(titles.hAxis.text, titles.hAxis.size, plotW, titles.hAxis.bold)
              : "Axis Title"}
          </text>
        </g>
      )}

      <g transform={`translate(${PAD_LEFT}, ${TITLE_H + PAD_TOP})`}>
        {/* Gridlines + value-axis labels */}
        {(showGridLines || showAxes) &&
          ticks.map((t) => {
            if (horiz) {
              const x = valuePx(t);
              return (
                <g key={t}>
                  {showGridLines && <line x1={x} y1={0} x2={x} y2={plotH} stroke={GRID_LINE} />}
                  {showAxes && (
                    <text x={x} y={plotH + 14} textAnchor="middle" {...(axisLabel ? axisTextProps(axisLabel) : baseTextProps(baseFont, { size: 11, fill: "#555" }))}>
                      {isPct ? `${Math.round(t * 100)}%` : axisLabel ? formatAxisValue(t, axisLabel.numberFormat) : formatTickN(t)}
                    </text>
                  )}
                </g>
              );
            }
            const y = plotH - valuePx(t);
            return (
              <g key={t}>
                {showGridLines && <line x1={0} y1={y} x2={plotW} y2={y} stroke={GRID_LINE} />}
                {showAxes && (
                  <text x={vAxisRight ? plotW + 6 : -6} y={y + 4} textAnchor={vAxisRight ? "start" : "end"} {...(axisLabel ? axisTextProps(axisLabel) : baseTextProps(baseFont, { size: 11, fill: "#555" }))}>
                    {isPct ? `${Math.round(t * 100)}%` : axisLabel ? formatAxisValue(t, axisLabel.numberFormat) : formatTickN(t)}
                  </text>
                )}
              </g>
            );
          })}

        {/* Axis spines + tick marks (Excel draws these whenever the axis is
            shown, independent of gridlines). For a vertical column chart the
            value axis is the left edge and the category baseline is the bottom;
            for a horizontal bar chart the roles swap. */}
        {showAxes && (
          <g>
            {horiz ? (
              <>
                {/* value axis along the bottom; category baseline at zero */}
                <line x1={0} y1={plotH} x2={plotW} y2={plotH} stroke={AXIS_LINE} strokeWidth={1} />
                <line x1={zeroPx} y1={0} x2={zeroPx} y2={plotH} stroke={AXIS_LINE} strokeWidth={1} />
              </>
            ) : (
              <>
                {/* value axis along the left (or right when reversed); baseline at zero */}
                <line x1={vAxisRight ? plotW : 0} y1={0} x2={vAxisRight ? plotW : 0} y2={plotH} stroke={AXIS_LINE} strokeWidth={1} />
                <line x1={0} y1={plotH - zeroPx} x2={plotW} y2={plotH - zeroPx} stroke={AXIS_LINE} strokeWidth={1} />
              </>
            )}
            {ticks.map((t) =>
              horiz ? (
                <line key={`tk-${t}`} x1={valuePx(t)} y1={plotH} x2={valuePx(t)} y2={plotH + TICK_LEN} stroke={AXIS_LINE} strokeWidth={1} />
              ) : (
                <line key={`tk-${t}`} x1={vAxisRight ? plotW + TICK_LEN : -TICK_LEN} y1={plotH - valuePx(t)} x2={vAxisRight ? plotW : 0} y2={plotH - valuePx(t)} stroke={AXIS_LINE} strokeWidth={1} />
              ),
            )}
          </g>
        )}

        {/* Bars: one stack/cluster per category */}
        {categories.map((cat, ci) => {
          const slotPos = ci * slot;
          const stackTotal = stackTotals[ci] || 1;

          if (isStacked) {
            // One bar per category, layered top-down. Each segment carries its
            // own data label (the ORIGINAL value, not the % share) centered
            // within the segment — matching WPS.
            // Track signed cumulative start/end per segment so negative values
            // produce a correct downward (or leftward) segment instead of an
            // invalid negative-width/height rect.
            const denom = isPct && stackTotal !== 0 ? stackTotal : 1;
            let cumulative = 0;
            return (
              <g key={ci}>
                {series.map((ser, si) => {
                  const raw = ser.values[ci] ?? 0;
                  const startVal = isPct ? cumulative / denom : cumulative;
                  cumulative += raw;
                  const endVal = isPct ? cumulative / denom : cumulative;
                  const pxA = valuePx(startVal);
                  const pxB = valuePx(endVal);
                  const segLen = Math.abs(pxB - pxA);
                  const segStart = Math.min(pxA, pxB);
                  // A stacked segment has no "outside end" (it abuts the next
                  // segment), so WPS clamps that choice to inside-end there.
                  const segPos = dl.position === "outsideEnd" ? "insideEnd" : dl.position;
                  if (horiz) {
                    const x = segStart;
                    const y = slotPos + (slot - barW) / 2;
                    const lpH = barLabelX(segPos, x, segLen, true !== reverseOrder);
                    return (
                      <g key={si}>
                        <rect
                          x={x} y={y} width={segLen} height={barW}
                          fill={ser.color}
                          stroke={borderColor !== "transparent" ? borderColor : "none"}
                          opacity={0.92}
                        />
                        {showDataLabels && segLen > 1 && (
                          <DataLabel x={lpH.x} y={y + barW / 2 + 4} anchor={lpH.anchor} dl={dl} color={ser.color}
                            text={buildDataLabelText(dl, { value: ser.values[ci], category: categories[ci], seriesName: ser.name })} />
                        )}
                      </g>
                    );
                  }
                  const y = plotH - segStart - segLen;
                  const x = slotPos + (slot - barW) / 2;
                  return (
                    <g key={si}>
                      <rect
                        x={x} y={y} width={barW} height={segLen}
                        fill={ser.color}
                        stroke={borderColor !== "transparent" ? borderColor : "none"}
                        opacity={0.92}
                      />
                      {showDataLabels && segLen > 1 && (
                        <DataLabel x={x + barW / 2} y={columnLabelY(segPos, y, segLen, true !== reverseOrder)} anchor="middle" dl={dl} color={ser.color}
                          text={buildDataLabelText(dl, { value: ser.values[ci], category: categories[ci], seriesName: ser.name })} />
                      )}
                    </g>
                  );
                })}
              </g>
            );
          }

          // Clustered: bars side-by-side, each growing from the zero line so
          // negatives extend below (vertical) / left (horizontal) of it.
          return (
            <g key={ci}>
              {series.map((ser, si) => {
                const raw = ser.values[ci] ?? 0;
                const seriesOff = (slot - barW * series.length) / 2 + si * barW;
                if (horiz) {
                  const y = slotPos + seriesOff;
                  const x1 = zeroPx;
                  const x2 = valuePx(raw);
                  const lpH = barLabelX(dl.position, Math.min(x1, x2), Math.abs(x2 - x1), (raw >= 0) !== reverseOrder);
                  return (
                    <g key={si}>
                      <rect
                        x={Math.min(x1, x2)} y={y} width={Math.abs(x2 - x1)} height={barW * 0.94}
                        fill={ser.color}
                        stroke={borderColor !== "transparent" ? borderColor : "none"}
                        opacity={0.92}
                      />
                      {showDataLabels && (
                        <DataLabel x={lpH.x} y={y + barW / 2 + 3} anchor={lpH.anchor} dl={dl} color={ser.color}
                          text={buildDataLabelText(dl, { value: ser.values[ci], category: categories[ci], seriesName: ser.name })} />
                      )}
                    </g>
                  );
                }
                const x = slotPos + seriesOff;
                const y1 = plotH - zeroPx;
                const y2 = plotH - valuePx(raw);
                return (
                  <g key={si}>
                    <rect
                      x={x} y={Math.min(y1, y2)} width={barW * 0.94} height={Math.abs(y2 - y1)}
                      fill={ser.color}
                      stroke={borderColor !== "transparent" ? borderColor : "none"}
                      opacity={0.92}
                    />
                    {showDataLabels && (
                      <DataLabel x={x + (barW * 0.94) / 2} y={columnLabelY(dl.position, Math.min(y1, y2), Math.abs(y2 - y1), (raw >= 0) !== reverseOrder)} anchor="middle" dl={dl} color={ser.color}
                        text={buildDataLabelText(dl, { value: ser.values[ci], category: categories[ci], seriesName: ser.name })} />
                    )}
                  </g>
                );
              })}
            </g>
          );
        })}

        {/* Per-series linear trendlines (least-squares over category index).
            Drawn in the bars' coordinate system, in each series' colour.
            Suppressed for stacked variants — a trendline over stacked series is
            meaningless, so WPS/Excel disable it (also neutralises a stale
            showTrendline carried over from a clustered → stacked switch). */}
        {showTrendline && !isStacked && catCount > 1 &&
          series.map((ser, si) => {
            const xs = ser.values.map((_, i) => i);
            const ys = ser.values.map((v) => v ?? 0);
            const nN = xs.length;
            const sumX = xs.reduce((a, b) => a + b, 0);
            const sumY = ys.reduce((a, b) => a + b, 0);
            const sumXY = xs.reduce((s, x, i) => s + x * ys[i], 0);
            const sumXX = xs.reduce((s, x) => s + x * x, 0);
            const denom = nN * sumXX - sumX * sumX || 1;
            const m = (nN * sumXY - sumX * sumY) / denom;
            const b0 = (sumY - m * sumX) / nN;
            const vStart = b0;
            const vEnd = m * (catCount - 1) + b0;
            const cStart = 0 * slot + slot / 2;
            const cEnd = (catCount - 1) * slot + slot / 2;
            const p1 = horiz
              ? { x: valuePx(vStart), y: cStart }
              : { x: cStart, y: plotH - valuePx(vStart) };
            const p2 = horiz
              ? { x: valuePx(vEnd), y: cEnd }
              : { x: cEnd, y: plotH - valuePx(vEnd) };
            return (
              <line
                key={`trend-${si}`}
                x1={p1.x} y1={p1.y} x2={p2.x} y2={p2.y}
                stroke={ser.color}
                strokeWidth={1.5}
                strokeDasharray="5 4"
                opacity={0.9}
              />
            );
          })}

        {/* Category labels */}
        {showAxes &&
          categories.map((cat, ci) => {
            const truncated = cat.length > 8 ? `${cat.slice(0, 8)}…` : cat;
            if (horiz) {
              return (
                <text key={ci} x={-6} y={ci * slot + slot / 2 + 4} textAnchor="end" {...(catLabel ? axisTextProps(catLabel) : baseTextProps(baseFont, { fill: "#555" }))}>
                  {truncated}
                </text>
              );
            }
            return (
              <text key={ci} x={ci * slot + slot / 2} y={plotH + 14} textAnchor="middle" {...(catLabel ? axisTextProps(catLabel) : baseTextProps(baseFont, { fill: "#555" }))}>
                {truncated}
              </text>
            );
          })}
      </g>

      {/* Data table band — one row per series, values aligned under each
          category, with a colour swatch + (truncated) series name in the left
          gutter. Sits between the plot/category axis and the legend. */}
      {showTable && (
        <g transform={`translate(${PAD_LEFT}, ${TITLE_H + PAD_TOP + plotH + (showAxes ? 20 : 6)})`}>
          <line x1={-PAD_LEFT + 2} y1={0} x2={plotW} y2={0} stroke="#ccc" strokeWidth={1} />
          {series.map((ser, si) => {
            const rowY = si * DT_ROW_H;
            const name = ser.name.length > 6 ? `${ser.name.slice(0, 6)}…` : ser.name;
            return (
              <g key={si} transform={`translate(0, ${rowY})`}>
                <line x1={-PAD_LEFT + 2} y1={DT_ROW_H} x2={plotW} y2={DT_ROW_H} stroke="#eee" strokeWidth={1} />
                <rect x={-PAD_LEFT + 2} y={DT_ROW_H / 2 - 4} width={8} height={8} fill={ser.color} />
                <text x={-PAD_LEFT + 13} y={DT_ROW_H / 2 + 3} {...baseTextProps(baseFont, { size: dtFontSize, fill: "#555" })}>
                  {name}
                </text>
                {categories.map((_, ci) => {
                  const raw = ser.values[ci];
                  return (
                    <text key={ci} x={ci * slot + slot / 2} y={DT_ROW_H / 2 + 3} textAnchor="middle" {...baseTextProps(baseFont, { size: dtFontSize, fill: "#444" })}>
                      {raw == null ? "" : Number.isInteger(raw) ? raw : raw.toFixed(1)}
                    </text>
                  );
                })}
              </g>
            );
          })}
        </g>
      )}

      {/* Legend (bottom, centered — matches WPS). Trendlines (when on and not
          stacked) get a dashed "Linear (…)" entry per fitted series. */}
      {showLegend && (
        <g data-chart-el="legend" transform={elOff("legend")} opacity={editingEl === "legend" ? 0 : 1}>
          <Legend
            width={width}
            y={height - LEGEND_H + 6}
            series={series}
            trendlines={
              showTrendline && !isStacked && catCount > 1
                ? series.map((s) => ({ name: `Linear (${s.name})`, color: s.color }))
                : undefined
            }
            baseFont={baseFont}
          />
        </g>
      )}
    </svg>
  );
}

// Local tick formatter used by the multi-series renderer's gridline labels.
function formatTickN(v: number): string {
  if (Number.isInteger(v)) return String(v);
  if (Math.abs(v) >= 1000) return v.toFixed(0);
  return v.toFixed(1);
}

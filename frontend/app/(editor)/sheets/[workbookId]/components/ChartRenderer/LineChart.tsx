"use client";

/**
 * LineChart — line + variants, multi-series.
 *   subtype="line" / "lineMarkers"                  → one polyline per series
 *   subtype="stackedLine*" / "stacked100Line*"      → cumulative stack
 * Renders ALL numeric series in the data range (categories exclude the header
 * row), with a value axis, gridlines and a bottom legend — matching WPS.
 */

import { CartesianFrame, buildDataLabelText, DataLabel, DEFAULT_DATA_LABEL, DEFAULT_BASE_FONT, type BaseFont, type MultiSeriesData, type ChartTitles, type AxisLabelStyle, type DataLabelStyle } from "./chartCartesian";

interface SeriesPoint {
  label: string;
  // `null` = empty source cell under "Show empty cell as = Air" (gap, no label).
  value: number | null;
  color: string;
}

interface LineChartProps {
  width: number;
  height: number;
  title: string | null;
  data: SeriesPoint[];
  subtype?: string | null;
  multiSeries?: MultiSeriesData;
  showTitle?: boolean;
  showAxes?: boolean;
  showGridLines?: boolean;
  showLegend?: boolean;
  showAxisTitles?: boolean;
  showDataLabels?: boolean;
  showDataTable?: boolean;
  showTrendline?: boolean;
  reverseOrder?: boolean;
  /** "Show empty cell as" — "zero" pins 0 into the value-axis domain. */
  emptyAs?: "air" | "zero";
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

export function LineChart({
  width,
  height,
  title,
  data,
  subtype = "line",
  multiSeries,
  showTitle = true,
  showAxes = true,
  showGridLines = true,
  showLegend = true,
  showAxisTitles = false,
  showDataLabels = false,
  showDataTable = false,
  showTrendline = false,
  reverseOrder = false,
  emptyAs = "air",
  yMin = null,
  yMax = null,
  yUnit = null,
  valueAxisRight = false,
  titles,
  axisLabel,
  catLabel,
  dataLabel,
  baseFont = DEFAULT_BASE_FONT,
  elementOffsets,
  editingEl,
}: LineChartProps) {
  const dl = dataLabel ?? DEFAULT_DATA_LABEL;
  const isStacked = subtype === "stackedLine" || subtype === "stackedLineMarkers";
  const isPct = subtype === "stacked100Line" || subtype === "stacked100LineMarkers";
  const showMarkers =
    subtype === "lineMarkers" || subtype === "stackedLineMarkers" || subtype === "stacked100LineMarkers";

  // Build the series set: prefer the multi-series view (correct categories +
  // every numeric column); fall back to the single-series points.
  const ms: MultiSeriesData =
    multiSeries && multiSeries.series.length > 0
      ? multiSeries
      : {
          categories: data.map((d) => d.label),
          series: [{ name: "Series 1", color: data[0]?.color ?? "#4472C4", values: data.map((d) => d.value) }],
        };

  // "Display in reverse order" flips the VALUE axis (handled by CartesianFrame's
  // reverseValueAxis below) — category order is unchanged.
  const { categories, series } = ms;

  // For stacked variants, plot the cumulative top of each series. Use RAW
  // values (not clamped to ≥0) so a mixed-sign series isn't silently flattened;
  // negatives pull the running cumulative back down, matching the real data.
  const stackTotals = categories.map((_, ci) => series.reduce((s, ser) => s + (ser.values[ci] ?? 0), 0));
  const cumulative: number[][] = series.map(() => Array(categories.length).fill(0));
  if (isStacked || isPct) {
    for (let ci = 0; ci < categories.length; ci++) {
      let cum = 0;
      for (let si = 0; si < series.length; si++) {
        cum += series[si].values[ci] ?? 0;
        // Percent mode normalises by the (possibly signed) total; guard 0 to avoid NaN.
        cumulative[si][ci] = isPct && stackTotals[ci] !== 0 ? cum / stackTotals[ci] : cum;
      }
    }
  }

  const valueAt = (si: number, ci: number) =>
    isStacked || isPct ? cumulative[si][ci] : series[si].values[ci] ?? 0;

  const domainValues =
    isPct ? [0, 1] : isStacked ? [0, ...stackTotals] : undefined;

  return (
    <CartesianFrame
      width={width}
      height={height}
      title={title}
      categories={categories}
      series={series}
      showTitle={showTitle}
      showAxes={showAxes}
      showAxisTitles={showAxisTitles}
      showGridLines={showGridLines}
      showLegend={showLegend}
      showDataTable={showDataTable}
      showTrendline={showTrendline}
      titles={titles}
      axisLabel={axisLabel}
      catLabel={catLabel}
      baseFont={baseFont}
      includeZero={isStacked || isPct || emptyAs === "zero"}
      reverseValueAxis={reverseOrder}
      elementOffsets={elementOffsets}
      editingEl={editingEl}
      domainValues={domainValues}
      yMin={yMin}
      yMax={yMax}
      yUnit={yUnit}
      valueAxisRight={valueAxisRight}
    >
      {(scale) => (
        <g>
          {series.map((ser, si) => {
            // Air-empty cells (null source value) break the line into segments —
            // the path gaps there instead of drawing through zero.
            const pts = categories.map((_, ci) =>
              series[si].values[ci] == null
                ? null
                : { x: scale.xAt(ci), y: scale.yAt(valueAt(si, ci)) },
            );
            const segments: { x: number; y: number }[][] = [];
            let cur: { x: number; y: number }[] = [];
            for (const p of pts) {
              if (p == null) { if (cur.length) { segments.push(cur); cur = []; } }
              else cur.push(p);
            }
            if (cur.length) segments.push(cur);
            return (
              <g key={si}>
                {segments.map((seg, k) => (
                  <polyline
                    key={k}
                    points={seg.map((p) => `${p.x},${p.y}`).join(" ")}
                    fill="none"
                    stroke={ser.color}
                    strokeWidth={2}
                  />
                ))}
                {showMarkers &&
                  pts.map((p, ci) => (p ? <circle key={ci} cx={p.x} cy={p.y} r={3} fill={ser.color} /> : null))}
                {showDataLabels &&
                  categories.map((_, ci) => {
                    const p = pts[ci];
                    if (!p) return null; // no label for an Air-empty cell
                    return (
                      <DataLabel
                        key={ci}
                        x={p.x}
                        y={p.y - 6}
                        anchor="middle"
                        dl={dl}
                        color={series[si].color}
                        text={buildDataLabelText(dl, { value: series[si].values[ci], category: categories[ci], seriesName: series[si].name })}
                      />
                    );
                  })}
              </g>
            );
          })}
        </g>
      )}
    </CartesianFrame>
  );
}

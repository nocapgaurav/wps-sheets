"use client";

/**
 * AreaChart — multi-series area + stacked variants.
 *   subtype="area"               → each series filled from the zero baseline (overlapping, translucent)
 *   subtype="stacked"/"stacked100" → cumulative stacked bands
 * Renders every numeric series in the range with axes, gridlines and legend.
 */

import { CartesianFrame, buildDataLabelText, DataLabel, DEFAULT_DATA_LABEL, DEFAULT_BASE_FONT, type BaseFont, type MultiSeriesData, type ChartTitles, type AxisLabelStyle, type DataLabelStyle } from "./chartCartesian";

interface SeriesPoint {
  label: string;
  // `null` = empty source cell under "Show empty cell as = Air" (gap, no label).
  value: number | null;
  color: string;
}

interface AreaChartProps {
  width: number;
  height: number;
  title: string | null;
  data: SeriesPoint[];
  subtype?: string | null;
  multiSeries?: MultiSeriesData;
  showTitle?: boolean;
  showAxes?: boolean;
  showAxisTitles?: boolean;
  showGridLines?: boolean;
  showLegend?: boolean;
  showDataLabels?: boolean;
  showDataTable?: boolean;
  showTrendline?: boolean;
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

export function AreaChart({
  width,
  height,
  title,
  data,
  subtype,
  multiSeries,
  showTitle = true,
  showAxes = true,
  showAxisTitles = false,
  showGridLines = true,
  showLegend = true,
  showDataLabels = false,
  showDataTable = false,
  showTrendline = false,
  reverseOrder = false,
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
}: AreaChartProps) {
  const dl = dataLabel ?? DEFAULT_DATA_LABEL;
  const isPct = subtype === "stacked100" || subtype === "percentStacked";
  const isStacked = subtype === "stacked" || isPct;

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

  // Use RAW values (not clamped to ≥0) so negative points aren't silently
  // dropped from stacked / 100%-stacked areas — they pull the cumulative down.
  const stackTotals = categories.map((_, ci) => series.reduce((s, ser) => s + (ser.values[ci] ?? 0), 0));
  const cumulative: number[][] = series.map(() => Array(categories.length).fill(0));
  if (isStacked) {
    for (let ci = 0; ci < categories.length; ci++) {
      let cum = 0;
      for (let si = 0; si < series.length; si++) {
        cum += series[si].values[ci] ?? 0;
        cumulative[si][ci] = isPct && stackTotals[ci] !== 0 ? cum / stackTotals[ci] : cum;
      }
    }
  }

  // Domain spans the full cumulative range (incl. any negative excursions).
  const domainValues = isPct
    ? [0, 1]
    : isStacked
      ? [0, ...stackTotals, ...cumulative.flat()]
      : undefined;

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
      includeZero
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
            // Top edge of this series' band.
            const top = categories.map((_, ci) => {
              const v = isStacked ? cumulative[si][ci] : ser.values[ci] ?? 0;
              return `${scale.xAt(ci)},${scale.yAt(v)}`;
            });
            // Bottom edge: previous cumulative (stacked) or the zero line.
            const bottom = categories
              .map((_, ci) => {
                const v = isStacked ? (si > 0 ? cumulative[si - 1][ci] : 0) : 0;
                const yv = isStacked && !isPct ? v : isPct && si > 0 ? cumulative[si - 1][ci] : isPct ? 0 : 0;
                return { ci, y: scale.yAt(isStacked ? yv : 0) };
              })
              .reverse()
              .map((p) => `${scale.xAt(p.ci)},${p.y}`);
            const poly = [...top, ...bottom].join(" ");
            return (
              <polygon
                key={si}
                points={poly}
                fill={ser.color}
                opacity={isStacked ? 0.85 : 0.45}
                stroke={ser.color}
                strokeWidth={1.5}
              />
            );
          })}
          {showDataLabels &&
            series.map((ser, si) =>
              categories.map((_, ci) => {
                const raw = ser.values[ci];
                if (raw == null) return null; // no label for an Air-empty cell
                const v = isStacked ? cumulative[si][ci] : raw;
                return (
                  <DataLabel key={`${si}-${ci}`} x={scale.xAt(ci)} y={scale.yAt(v) - 5} anchor="middle" dl={dl} color={ser.color}
                    text={buildDataLabelText(dl, { value: raw, category: categories[ci], seriesName: ser.name })} />
                );
              }),
            )}
        </g>
      )}
    </CartesianFrame>
  );
}

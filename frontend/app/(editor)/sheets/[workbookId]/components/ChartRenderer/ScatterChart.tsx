"use client";

/**
 * ScatterChart — every numeric series plotted as markers (and optional
 * connecting line for the line-flavoured subtypes) over a shared value axis,
 * with a legend. Categories exclude the header row. Bubble scales marker
 * radius by magnitude.
 */

import { CartesianFrame, buildDataLabelText, DataLabel, DEFAULT_DATA_LABEL, DEFAULT_BASE_FONT, type BaseFont, type MultiSeriesData, type ChartTitles, type AxisLabelStyle, type DataLabelStyle } from "./chartCartesian";

interface SeriesPoint {
  label: string;
  // `null` = empty source cell under "Show empty cell as = Air" (gap, no label).
  value: number | null;
  color: string;
}

interface ScatterChartProps {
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

function smoothPath(pts: { x: number; y: number }[]): string {
  if (pts.length < 2) return pts.length ? `M${pts[0].x},${pts[0].y}` : "";
  let d = `M${pts[0].x},${pts[0].y}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[i - 1] ?? pts[i];
    const p1 = pts[i];
    const p2 = pts[i + 1];
    const p3 = pts[i + 2] ?? p2;
    const c1x = p1.x + (p2.x - p0.x) / 6;
    const c1y = p1.y + (p2.y - p0.y) / 6;
    const c2x = p2.x - (p3.x - p1.x) / 6;
    const c2y = p2.y - (p3.y - p1.y) / 6;
    d += ` C${c1x},${c1y} ${c2x},${c2y} ${p2.x},${p2.y}`;
  }
  return d;
}

export function ScatterChart({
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
}: ScatterChartProps) {
  const dl = dataLabel ?? DEFAULT_DATA_LABEL;
  const isBubble = subtype === "bubble";
  const showMarkers =
    !subtype || subtype === "scatter" || subtype === "scatterSmoothMarkers" || subtype === "scatterStraightMarkers" || isBubble;
  const showLine =
    subtype === "scatterSmooth" || subtype === "scatterSmoothMarkers" || subtype === "scatterStraight" || subtype === "scatterStraightMarkers";
  const smooth = subtype === "scatterSmooth" || subtype === "scatterSmoothMarkers";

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
  const maxAbs = Math.max(
    ...series.flatMap((s) => s.values.filter((v): v is number => v != null).map(Math.abs)),
    1,
  );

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
      yMin={yMin}
      yMax={yMax}
      yUnit={yUnit}
      valueAxisRight={valueAxisRight}
    >
      {(scale) => {
        const bubbleMaxR = Math.min(scale.plotW, scale.plotH) / 8;
        return (
          <g>
            {series.map((ser, si) => {
              const pts = categories.map((_, ci) => ({ x: scale.xAt(ci), y: scale.yAt(ser.values[ci] ?? 0) }));
              return (
                <g key={si}>
                  {showLine && (
                    <path
                      d={smooth ? smoothPath(pts) : pts.map((p, i) => `${i === 0 ? "M" : "L"}${p.x},${p.y}`).join(" ")}
                      fill="none"
                      stroke={ser.color}
                      strokeWidth={2}
                    />
                  )}
                  {showMarkers &&
                    pts.map((p, ci) =>
                      ser.values[ci] == null ? null : ( // no marker for an Air-empty cell
                        <circle
                          key={ci}
                          cx={p.x}
                          cy={p.y}
                          r={isBubble ? Math.max(4, (Math.abs(ser.values[ci] ?? 0) / maxAbs) * bubbleMaxR) : 4}
                          fill={ser.color}
                          opacity={isBubble ? 0.55 : 0.9}
                          stroke={isBubble ? ser.color : "#fff"}
                          strokeWidth={isBubble ? 1.5 : 0.5}
                        />
                      ),
                    )}
                  {showDataLabels &&
                    pts.map((p, ci) => {
                      const raw = ser.values[ci];
                      if (raw == null) return null; // no label for an Air-empty cell
                      return (
                        <DataLabel
                          key={ci}
                          x={p.x}
                          y={p.y - 7}
                          anchor="middle"
                          dl={dl}
                          color={ser.color}
                          text={buildDataLabelText(dl, { value: raw, category: categories[ci], seriesName: ser.name })}
                        />
                      );
                    })}
                </g>
              );
            })}
          </g>
        );
      }}
    </CartesianFrame>
  );
}

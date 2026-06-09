"use client";

/**
 * ComboChart — first numeric series as columns, the remaining series as
 * line(s) overlaid (matching WPS "Clustered Column – Line"). For the
 * stacked-area-column variant the first series is an area instead of columns.
 */

import { CartesianFrame, baseTextProps, buildDataLabelText, DataLabel, DEFAULT_DATA_LABEL, DEFAULT_BASE_FONT, type BaseFont, type MultiSeriesData, type ChartTitles, type AxisLabelStyle, type DataLabelStyle } from "./chartCartesian";

interface SeriesPoint {
  label: string;
  // `null` = empty source cell under "Show empty cell as = Air" (gap, no label).
  value: number | null;
  color: string;
}

interface ComboChartProps {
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

export function ComboChart({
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
}: ComboChartProps) {
  const dl = dataLabel ?? DEFAULT_DATA_LABEL;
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
  const areaBase = subtype === "stackedAreaColumn";

  // First series = columns (or area); the rest = line(s).
  const colSeries = series[0];
  const lineSeries = series.slice(1);

  // Guard the empty case: with no categories/series the area path would call
  // scale.xAt(categories.length - 1) === xAt(-1) and emit invalid geometry.
  if (categories.length === 0 || !colSeries || colSeries.values.length === 0) {
    return (
      <svg width={width} height={height}>
        <text x={width / 2} y={height / 2} textAnchor="middle" {...baseTextProps(baseFont, { fill: "#999" })}>
          No data
        </text>
      </svg>
    );
  }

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
      slotCentered
      yMin={yMin}
      yMax={yMax}
      yUnit={yUnit}
      valueAxisRight={valueAxisRight}
    >
      {(scale) => {
        const barW = Math.max(4, scale.slotW * 0.55);
        return (
          <g>
            {/* First series: columns (or area for the area-column combo) */}
            {areaBase ? (
              <polygon
                points={`${scale.xAt(0)},${scale.zeroY} ${categories
                  .map((_, ci) => `${scale.xAt(ci)},${scale.yAt(colSeries.values[ci] ?? 0)}`)
                  .join(" ")} ${scale.xAt(categories.length - 1)},${scale.zeroY}`}
                fill={colSeries.color}
                opacity={0.4}
                stroke={colSeries.color}
                strokeWidth={1.5}
              />
            ) : (
              categories.map((_, ci) => {
                const v = colSeries.values[ci] ?? 0;
                const yVal = scale.yAt(v);
                const y = Math.min(scale.zeroY, yVal);
                const h = Math.abs(yVal - scale.zeroY);
                return (
                  <rect
                    key={ci}
                    x={scale.xAt(ci) - barW / 2}
                    y={y}
                    width={barW}
                    height={h}
                    fill={colSeries.color}
                    opacity={0.92}
                  />
                );
              })
            )}

            {/* Remaining series: lines + markers */}
            {lineSeries.map((ser, idx) => {
              const pts = categories.map((_, ci) => `${scale.xAt(ci)},${scale.yAt(ser.values[ci] ?? 0)}`).join(" ");
              return (
                <g key={idx}>
                  <polyline points={pts} fill="none" stroke={ser.color} strokeWidth={2} />
                  {categories.map((_, ci) => (
                    <circle key={ci} cx={scale.xAt(ci)} cy={scale.yAt(ser.values[ci] ?? 0)} r={3} fill={ser.color} stroke="#fff" strokeWidth={1} />
                  ))}
                </g>
              );
            })}

            {showDataLabels &&
              categories.map((_, ci) => {
                const cellVal = colSeries.values[ci];
                if (cellVal == null) return null; // no label for an Air-empty cell
                return (
                  <DataLabel key={ci} x={scale.xAt(ci)} y={scale.yAt(cellVal) - 4} anchor="middle" dl={dl} color={colSeries.color}
                    text={buildDataLabelText(dl, { value: cellVal, category: categories[ci], seriesName: colSeries.name })} />
                );
              })}
          </g>
        );
      }}
    </CartesianFrame>
  );
}

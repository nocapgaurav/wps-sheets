"use client";

/**
 * RadarChart — multi-series polar chart. Spokes are the categories (header
 * excluded); each numeric series is drawn as its own polygon over a shared
 * radial scale, with a bottom legend.
 */

import { Legend, titleTextProps, baseTextProps, buildDataLabelText, DataLabel, DEFAULT_DATA_LABEL, DEFAULT_BASE_FONT, type BaseFont, type MultiSeriesData, type ChartTitles, type DataLabelStyle } from "./chartCartesian";

interface SeriesPoint {
  label: string;
  // `null` = empty source cell under "Show empty cell as = Air" (gap, no label).
  value: number | null;
  color: string;
}

interface RadarChartProps {
  width: number;
  height: number;
  title: string | null;
  data: SeriesPoint[];
  subtype?: string | null;
  multiSeries?: MultiSeriesData;
  showTitle?: boolean;
  showLegend?: boolean;
  showDataLabels?: boolean;
  titles?: ChartTitles;
  dataLabel?: DataLabelStyle;
  baseFont?: BaseFont;
  elementOffsets?: Record<string, { x: number; y: number }>;
  editingEl?: string | null;
}

const RING_COUNT = 4;

export function RadarChart({
  width,
  height,
  title,
  data,
  subtype,
  multiSeries,
  showTitle = true,
  showLegend = true,
  showDataLabels = false,
  titles,
  dataLabel,
  baseFont = DEFAULT_BASE_FONT,
  elementOffsets,
  editingEl,
}: RadarChartProps) {
  const dl = dataLabel ?? DEFAULT_DATA_LABEL;
  const elOff = (k: string) => {
    const o = elementOffsets?.[k];
    return o ? `translate(${o.x * width}, ${o.y * height})` : undefined;
  };
  const showMarkers = subtype === "radarMarkers" || subtype === "filledRadar" || subtype === "radarFilled";
  const filled = subtype === "filledRadar" || subtype === "radarFilled";

  const ms: MultiSeriesData =
    multiSeries && multiSeries.series.length > 0
      ? multiSeries
      : {
          categories: data.map((d) => d.label),
          series: [{ name: "Series 1", color: data[0]?.color ?? "#4472C4", values: data.map((d) => d.value) }],
        };
  const { categories, series } = ms;

  if (categories.length === 0 || series.length === 0) {
    return (
      <svg width={width} height={height}>
        <text x={width / 2} y={height / 2} textAnchor="middle" {...baseTextProps(baseFont, { fill: "#999" })}>
          No data
        </text>
      </svg>
    );
  }
  // A radar polygon needs ≥3 spokes. Rather than fabricate zero-valued spokes
  // (which would distort the shape with invented data), show an unsupported
  // state for 1–2 categories.
  if (categories.length < 3) {
    return (
      <svg width={width} height={height}>
        <text x={width / 2} y={height / 2} textAnchor="middle" {...baseTextProps(baseFont, { fill: "#999" })}>
          Radar needs at least 3 categories
        </text>
      </svg>
    );
  }
  const N = categories.length;

  const titleH = showTitle ? 22 : 6;
  const legendH = showLegend ? 22 : 0;
  const availH = height - titleH - legendH;
  const cx = width / 2;
  const cy = titleH + availH / 2;
  const radius = Math.max(20, Math.min(width, availH) / 2 - 26);

  const all = series.flatMap((s) => s.values).filter((v): v is number => v != null);
  const lo = Math.min(0, ...all);
  const hi = Math.max(...all, 1);
  const denom = hi - lo || 1;
  const rFor = (v: number) => ((v - lo) / denom) * radius;
  const angleFor = (i: number) => (i * 2 * Math.PI) / N - Math.PI / 2;

  const rings = Array.from({ length: RING_COUNT }, (_, i) => {
    const rr = ((i + 1) / RING_COUNT) * radius;
    return Array.from({ length: N }, (_, k) => {
      const a = angleFor(k);
      return `${cx + rr * Math.cos(a)},${cy + rr * Math.sin(a)}`;
    }).join(" ");
  });

  return (
    <svg width={width} height={height} xmlns="http://www.w3.org/2000/svg">
      {showTitle && (
        <g data-chart-el="chart-title" transform={elOff("chart-title")} opacity={editingEl === "chart-title" ? 0 : 1}>
          <text
            x={width / 2}
            y={16}
            textAnchor="middle"
            {...(titles?.chart ? titleTextProps(titles.chart) : baseTextProps(baseFont, { size: 15, fill: "#444" }))}
          >
            {title && title.trim().length > 0 ? title : "Chart Title"}
          </text>
        </g>
      )}
      {rings.map((pts, i) => (
        <polygon key={`ring-${i}`} points={pts} fill="none" stroke="#d6d6d6" strokeWidth={1} />
      ))}
      {categories.map((_, i) => {
        const a = angleFor(i);
        return (
          <line key={`axis-${i}`} x1={cx} y1={cy} x2={cx + radius * Math.cos(a)} y2={cy + radius * Math.sin(a)} stroke="#bdbdbd" strokeWidth={1} />
        );
      })}
      {series.map((ser, si) => {
        const pts = categories.map((_, i) => {
          const r = rFor(ser.values[i] ?? 0);
          const a = angleFor(i);
          return { x: cx + r * Math.cos(a), y: cy + r * Math.sin(a) };
        });
        const poly = pts.map((p) => `${p.x},${p.y}`).join(" ");
        return (
          <g key={si}>
            <polygon points={poly} fill={filled ? ser.color : "none"} fillOpacity={filled ? 0.3 : 0} stroke={ser.color} strokeWidth={2} />
            {showMarkers && pts.map((p, i) => <circle key={i} cx={p.x} cy={p.y} r={3.5} fill={ser.color} stroke="#fff" strokeWidth={1} />)}
            {showDataLabels &&
              pts.map((p, i) => {
                const raw = ser.values[i];
                if (raw == null) return null; // no label for an Air-empty cell
                return (
                  <DataLabel key={i} x={p.x} y={p.y - 7} anchor="middle" dl={dl} color={ser.color}
                    text={buildDataLabelText(dl, { value: raw, category: categories[i], seriesName: ser.name })} />
                );
              })}
          </g>
        );
      })}
      {categories.map((cat, i) => {
        const a = angleFor(i);
        const lx = cx + (radius + 12) * Math.cos(a);
        const ly = cy + (radius + 12) * Math.sin(a);
        return (
          <text key={`lbl-${i}`} x={lx} y={ly} textAnchor="middle" dominantBaseline="middle" {...baseTextProps(baseFont, { size: 10, fill: "#555" })}>
            {cat.length > 6 ? cat.slice(0, 6) : cat}
          </text>
        );
      })}
      {showLegend && (
        <g data-chart-el="legend" transform={elOff("legend")} opacity={editingEl === "legend" ? 0 : 1}>
          <Legend width={width} y={height - legendH + 6} series={series} baseFont={baseFont} />
        </g>
      )}
    </svg>
  );
}

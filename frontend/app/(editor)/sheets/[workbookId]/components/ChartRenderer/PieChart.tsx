"use client";

/**
 * PieChart — pie + doughnut. Slices come from the first numeric series of the
 * range (header excluded), one palette colour per category, with a title and a
 * bottom legend of the categories — matching WPS.
 */

import { Legend, PALETTE, titleTextProps, baseTextProps, buildDataLabelText, DataLabel, DEFAULT_DATA_LABEL, DEFAULT_BASE_FONT, type BaseFont, type MultiSeriesData, type ChartTitles, type DataLabelStyle } from "./chartCartesian";

interface SeriesPoint {
  label: string;
  // `null` = empty source cell under "Show empty cell as = Air" (gap, no label).
  value: number | null;
  color: string;
}

interface PieChartProps {
  width: number;
  height: number;
  title: string | null;
  data: SeriesPoint[];
  subtype?: string | null;
  multiSeries?: MultiSeriesData;
  showTitle?: boolean;
  showLegend?: boolean;
  showDataLabels?: boolean;
  dataLabel?: DataLabelStyle;
  titles?: ChartTitles;
  baseFont?: BaseFont;
  /** Rotation of the first slice, in degrees (Series ▸ Start Angle). */
  startAngle?: number;
  /** How far each slice is pulled from the centre, % of radius (Series ▸ Pie Explosion). */
  explosion?: number;
  /**
   * Palette chosen in Chart Styles ▸ Color. A pie has one series whose slices
   * ARE the legend entries, so the palette maps one colour per slice by index.
   * Empty/omitted → fall back to the default PALETTE (WPS default colouring).
   */
  seriesColors?: string[];
  elementOffsets?: Record<string, { x: number; y: number }>;
  editingEl?: string | null;
}

function polarToCartesian(cx: number, cy: number, r: number, angleDeg: number): [number, number] {
  const rad = ((angleDeg - 90) * Math.PI) / 180;
  return [cx + r * Math.cos(rad), cy + r * Math.sin(rad)];
}

function buildSectorPath(cx: number, cy: number, r: number, startAngle: number, endAngle: number): string {
  const [sx, sy] = polarToCartesian(cx, cy, r, startAngle);
  const [ex, ey] = polarToCartesian(cx, cy, r, endAngle);
  const largeArc = endAngle - startAngle > 180 ? 1 : 0;
  return `M${cx},${cy} L${sx},${sy} A${r},${r} 0 ${largeArc} 1 ${ex},${ey} Z`;
}

function buildRingPath(cx: number, cy: number, rOuter: number, rInner: number, startAngle: number, endAngle: number): string {
  const [sxO, syO] = polarToCartesian(cx, cy, rOuter, startAngle);
  const [exO, eyO] = polarToCartesian(cx, cy, rOuter, endAngle);
  const [sxI, syI] = polarToCartesian(cx, cy, rInner, startAngle);
  const [exI, eyI] = polarToCartesian(cx, cy, rInner, endAngle);
  const largeArc = endAngle - startAngle > 180 ? 1 : 0;
  return (
    `M${sxO},${syO} A${rOuter},${rOuter} 0 ${largeArc} 1 ${exO},${eyO} ` +
    `L${exI},${eyI} A${rInner},${rInner} 0 ${largeArc} 0 ${sxI},${syI} Z`
  );
}

export function PieChart({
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
  startAngle = 0,
  explosion = 0,
  seriesColors,
  elementOffsets,
  editingEl,
}: PieChartProps) {
  const elOff = (k: string) => {
    const o = elementOffsets?.[k];
    return o ? `translate(${o.x * width}, ${o.y * height})` : undefined;
  };
  // User-picked palette (Chart Styles ▸ Color) takes priority; otherwise the
  // default per-slice PALETTE — one colour per slice / legend entry either way.
  const palette = seriesColors && seriesColors.length > 0 ? seriesColors : PALETTE;
  const dl = dataLabel ?? DEFAULT_DATA_LABEL;
  const isDoughnut = subtype === "doughnut";

  // Prefer the first numeric series of the multi-series view (header excluded);
  // fall back to the flat single-series points.
  const labels =
    multiSeries && multiSeries.series.length > 0 ? multiSeries.categories : data.map((d) => d.label);
  // Air-empty cells (null) contribute no slice → treat as 0 for the pie.
  const values: number[] = (
    multiSeries && multiSeries.series.length > 0 ? multiSeries.series[0].values : data.map((d) => d.value)
  ).map((v) => v ?? 0);

  const titleH = showTitle ? 24 : 6;
  const legendH = showLegend ? 22 : 0;
  const availH = height - titleH - legendH;
  const r = Math.max(8, Math.min(width, availH) / 2 - 6);
  const cx = width / 2;
  const cy = titleH + availH / 2;

  const total = values.reduce((s, v) => s + Math.abs(v), 0);
  if (total <= 0) {
    return (
      <svg width={width} height={height}>
        <text x={width / 2} y={height / 2} textAnchor="middle" {...baseTextProps(baseFont, { fill: "#999" })}>
          No data
        </text>
      </svg>
    );
  }

  // Explosion pulls each slice outward along its mid-angle. Size the slices so
  // the outer extent (rDraw + offset) always equals r — this keeps everything
  // inside the plot box AND keeps slices visible even at 100% (rDraw = r/2).
  const explodeFrac = Math.max(0, Math.min(100, explosion)) / 100;
  const rDraw = r / (1 + explodeFrac);
  const off = rDraw * explodeFrac;
  const innerRDraw = isDoughnut ? rDraw * 0.55 : 0;

  // Start angle rotates the first slice (degrees clockwise from 12 o'clock).
  let currentAngle = startAngle;
  const sectors = values.map((v, i) => {
    const slice = (Math.abs(v) / total) * 360;
    const start = currentAngle;
    const end = currentAngle + slice;
    currentAngle = end;
    const mid = (start + end) / 2;
    // Per-slice centre offset (outward along the slice's mid-angle).
    const rad = ((mid - 90) * Math.PI) / 180;
    const dx = off * Math.cos(rad);
    const dy = off * Math.sin(rad);
    return { value: v, color: palette[i % palette.length], name: labels[i] ?? "", start, end, slice, mid, dx, dy };
  });

  const legendSeries = sectors.map((s) => ({ name: s.name, color: s.color, values: [] as number[] }));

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
      {sectors.map((s, i) => {
        if (s.slice < 0.5) return null;
        const ox = cx + s.dx;
        const oy = cy + s.dy;
        const path = isDoughnut
          ? buildRingPath(ox, oy, rDraw, innerRDraw, s.start, s.end)
          : buildSectorPath(ox, oy, rDraw, s.start, s.end);
        return <path key={i} d={path} fill={s.color} stroke="#fff" strokeWidth={1} opacity={0.95} />;
      })}
      {showDataLabels &&
        sectors.map((s, i) => {
          if (s.slice < 8) return null;
          const oxc = cx + s.dx;
          const oyc = cy + s.dy;
          const labelText = buildDataLabelText(dl, { value: s.value, category: s.name, percentage: s.slice / 360 });
          // "Show Leader Lines" → place the label OUTSIDE the pie and connect it
          // to the slice with a thin leader (Excel/WPS behaviour). Without it,
          // the label sits inside the slice in white.
          if (dl.contains.showLeaderLines) {
            const [ex, ey] = polarToCartesian(oxc, oyc, rDraw, s.mid);       // slice edge
            const [bx, by] = polarToCartesian(oxc, oyc, rDraw + 14, s.mid);  // bend point
            const rightSide = bx >= oxc;
            const lx = bx + (rightSide ? 6 : -6);
            return (
              <g key={`dl-${i}`}>
                <polyline points={`${ex},${ey} ${bx},${by} ${lx},${by}`} fill="none" stroke="#8c8c8c" strokeWidth={1} />
                <DataLabel x={lx + (rightSide ? 2 : -2)} y={by} anchor={rightSide ? "start" : "end"} baseline="middle"
                  dl={dl} color={s.color} text={labelText} />
              </g>
            );
          }
          const [lx, ly] = polarToCartesian(oxc, oyc, rDraw * 0.7, s.mid);
          return (
            <DataLabel key={`dl-${i}`} x={lx} y={ly} anchor="middle" baseline="middle" dl={dl} color={s.color} fill="#fff"
              text={labelText} />
          );
        })}
      {showLegend && (
        <g data-chart-el="legend" transform={elOff("legend")} opacity={editingEl === "legend" ? 0 : 1}>
          <Legend width={width} y={height - legendH + 6} series={legendSeries} baseFont={baseFont} />
        </g>
      )}
    </svg>
  );
}

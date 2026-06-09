"use client";

import { DEFAULT_BASE_FONT, type BaseFont } from "./chartCartesian";

interface SeriesPoint {
  label: string;
  // `null` = empty source cell under "Show empty cell as = Air" (gap, no label).
  value: number | null;
  color: string;
}

type SparkSubtype = "sparkLine" | "sparkColumn" | "sparkWinLoss";

interface SparklineChartProps {
  width: number;
  height: number;
  title: string | null;
  data: SeriesPoint[];
  subtype?: SparkSubtype | string | null;
  baseFont?: BaseFont;
}

export function SparklineChart({
  width,
  height,
  title,
  data,
  subtype,
  baseFont = DEFAULT_BASE_FONT,
}: SparklineChartProps) {
  const titleH = title ? 16 : 0;
  const paddingX = 4;
  const paddingY = 4;
  const chartH = height - titleH - paddingY * 2;
  const chartW = width - paddingX * 2;

  if (data.length === 0) {
    return (
      <svg width={width} height={height}>
        <text
          x={width / 2}
          y={height / 2}
          textAnchor="middle"
          fontFamily={baseFont.family}
          fontSize={baseFont.size}
          fontWeight={baseFont.bold ? 700 : 400}
          fontStyle={baseFont.italic ? "italic" : "normal"}
          fill="#999"
        >
          No data
        </text>
      </svg>
    );
  }

  const variant = (subtype as string) ?? "sparkLine";
  const seriesColor = data[0]?.color ?? "#4285F4";
  const stepX = data.length > 1 ? chartW / (data.length - 1) : chartW;

  // Scale off the NON-null magnitudes only (null = empty cell under "Air" — a
  // gap, not a zero). For win/loss only the sign matters.
  const maxVal = Math.max(
    ...data.map((d) => d.value).filter((v): v is number => v != null).map((v) => Math.abs(v)),
    1,
  );

  return (
    <svg width={width} height={height} xmlns="http://www.w3.org/2000/svg">
      {title && (
        <text
          x={width / 2}
          y={12}
          textAnchor="middle"
          fontFamily={baseFont.family}
          fontSize={11}
          fontWeight="600"
          fontStyle={baseFont.italic ? "italic" : "normal"}
          fill="#333"
        >
          {title}
        </text>
      )}
      <g transform={`translate(${paddingX},${titleH + paddingY})`}>
        {variant === "sparkLine" && (() => {
          // Break the line into contiguous non-null segments so empty cells
          // ("Air") render as GAPS instead of dipping to the baseline. The
          // end-dot marks the last non-null point.
          const toY = (v: number) => chartH - (Math.abs(v) / maxVal) * chartH;
          const pts = data.map((d, i) =>
            d.value == null ? null : { x: i * stepX, y: toY(d.value) },
          );
          const segments: string[] = [];
          let cur: string[] = [];
          for (const p of pts) {
            if (p) cur.push(`${p.x},${p.y}`);
            else if (cur.length) { segments.push(cur.join(" ")); cur = []; }
          }
          if (cur.length) segments.push(cur.join(" "));
          const lastPt = [...pts].reverse().find((p): p is { x: number; y: number } => p != null) ?? null;
          return (
            <>
              {segments.map((pts, si) => (
                <polyline key={si} points={pts} fill="none" stroke={seriesColor} strokeWidth={1.5} />
              ))}
              {lastPt && <circle cx={lastPt.x} cy={lastPt.y} r={2} fill={seriesColor} />}
            </>
          );
        })()}

        {variant === "sparkColumn" && (() => {
          const colW = Math.max(2, (chartW / data.length) - 1);
          return data.map((d, i) => {
            if (d.value == null) return null; // empty cell → gap (no column)
            const h = (Math.abs(d.value) / maxVal) * chartH;
            const x = (i * chartW) / data.length;
            const y = chartH - h;
            return (
              <rect
                key={i}
                x={x}
                y={y}
                width={colW}
                height={h}
                fill={seriesColor}
              />
            );
          });
        })()}

        {variant === "sparkWinLoss" && (() => {
          const colW = Math.max(2, (chartW / data.length) - 1);
          const midY = chartH / 2;
          const halfH = chartH / 2;
          return data.map((d, i) => {
            if (d.value == null) return null; // empty cell → gap (no win/loss bar)
            const positive = d.value >= 0;
            const x = (i * chartW) / data.length;
            const y = positive ? 0 : midY;
            return (
              <rect
                key={i}
                x={x}
                y={y}
                width={colW}
                height={halfH}
                fill={positive ? "#34A853" : "#EA4335"}
              />
            );
          });
        })()}
      </g>
    </svg>
  );
}

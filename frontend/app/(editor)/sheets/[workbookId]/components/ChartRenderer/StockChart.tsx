"use client";

import { baseTextProps, DEFAULT_BASE_FONT, type BaseFont } from "./chartCartesian";

interface SeriesPoint {
  label: string;
  // `null` = empty source cell under "Show empty cell as = Air" (gap, no label).
  value: number | null;
  color: string;
}

type StockSubtype = "hlc" | "ohlc" | "vhlc" | "vohlc";

interface StockChartProps {
  width: number;
  height: number;
  title: string | null;
  data: SeriesPoint[];
  subtype?: StockSubtype | string | null;
  baseFont?: BaseFont;
}

interface OHLCV {
  label: string;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
  rising: boolean;
}

/**
 * Group flat series points into OHLC(V) candles.
 * `hlc`  uses 3 cells per bar → high, low, close
 * `ohlc` uses 4 cells per bar → open, high, low, close
 * `vhlc` uses 4 cells per bar → volume, high, low, close
 * `vohlc`uses 5 cells per bar → volume, open, high, low, close
 */
function groupCandles(data: SeriesPoint[], subtype: string): OHLCV[] {
  const groupSize =
    subtype === "ohlc" ? 4 : subtype === "vhlc" ? 4 : subtype === "vohlc" ? 5 : 3;
  const groups: OHLCV[] = [];
  for (let i = 0; i < data.length; i += groupSize) {
    const chunk = data.slice(i, i + groupSize);
    if (chunk.length < groupSize) break;
    let volume = 0;
    let open = 0;
    let high = 0;
    let low = 0;
    let close = 0;
    if (subtype === "vohlc") {
      [volume, open, high, low, close] = chunk.map((c) => Math.abs(c.value ?? 0));
    } else if (subtype === "vhlc") {
      [volume, high, low, close] = chunk.map((c) => Math.abs(c.value ?? 0));
      open = (high + low) / 2;
    } else if (subtype === "ohlc") {
      [open, high, low, close] = chunk.map((c) => Math.abs(c.value ?? 0));
    } else {
      [high, low, close] = chunk.map((c) => Math.abs(c.value ?? 0));
      open = (high + low) / 2;
    }
    groups.push({
      label: chunk[0]?.label ?? `${groups.length + 1}`,
      open,
      high,
      low,
      close,
      volume,
      rising: close >= open,
    });
  }
  return groups;
}

export function StockChart({ width, height, title, data, subtype, baseFont = DEFAULT_BASE_FONT }: StockChartProps) {
  const titleH = title ? 20 : 0;
  const paddingX = 8;
  const paddingBottom = 20;
  const chartH = height - titleH - paddingBottom;
  const chartW = width - paddingX * 2;

  if (data.length === 0) {
    return (
      <svg width={width} height={height}>
        <text x={width / 2} y={height / 2} textAnchor="middle" {...baseTextProps(baseFont, { fill: "#999" })}>
          No data
        </text>
      </svg>
    );
  }

  const variant = (subtype as string) ?? "hlc";
  const candles = groupCandles(data, variant);

  if (candles.length === 0) {
    return (
      <svg width={width} height={height}>
        <text x={width / 2} y={height / 2} textAnchor="middle" {...baseTextProps(baseFont, { fill: "#999" })}>
          Not enough data
        </text>
      </svg>
    );
  }

  const showVolume = variant === "vhlc" || variant === "vohlc";
  const volH = showVolume ? Math.round(chartH * 0.28) : 0;
  const priceH = chartH - volH - (showVolume ? 4 : 0);

  const maxPrice = Math.max(...candles.flatMap((c) => [c.high, c.low, c.open, c.close]));
  const minPrice = Math.min(...candles.flatMap((c) => [c.high, c.low, c.open, c.close]));
  const priceRange = Math.max(maxPrice - minPrice, 1);

  const maxVol = Math.max(...candles.map((c) => c.volume), 1);
  const slotW = chartW / candles.length;
  const barW = Math.max(3, slotW * 0.55);

  const yPrice = (v: number) =>
    priceH - ((v - minPrice) / priceRange) * priceH;
  const yVol = (v: number) => priceH + 4 + (volH - (v / maxVol) * volH);

  return (
    <svg width={width} height={height} xmlns="http://www.w3.org/2000/svg">
      {title && (
        <text
          x={width / 2}
          y={14}
          textAnchor="middle"
          {...baseTextProps(baseFont, { size: 12, fill: "#333" })}
          fontWeight={baseFont.bold ? 700 : 600}
        >
          {title}
        </text>
      )}
      <g transform={`translate(${paddingX},${titleH})`}>
        <line x1={0} y1={priceH} x2={chartW} y2={priceH} stroke="#ccc" strokeWidth={1} />
        {candles.map((c, i) => {
          const cx = i * slotW + slotW / 2;
          const color = c.rising ? "#34A853" : "#EA4335";
          const high = yPrice(c.high);
          const low = yPrice(c.low);
          const open = yPrice(c.open);
          const close = yPrice(c.close);
          const top = Math.min(open, close);
          const bodyH = Math.max(1, Math.abs(close - open));
          return (
            <g key={i}>
              <line x1={cx} y1={high} x2={cx} y2={low} stroke={color} strokeWidth={1.5} />
              {(variant === "ohlc" || variant === "vohlc") && (
                <line x1={cx - barW / 2} y1={open} x2={cx} y2={open} stroke={color} strokeWidth={1.5} />
              )}
              <line x1={cx} y1={close} x2={cx + barW / 2} y2={close} stroke={color} strokeWidth={1.5} />
              {(variant === "ohlc" || variant === "vohlc") && (
                <rect
                  x={cx - barW / 2}
                  y={top}
                  width={barW}
                  height={bodyH}
                  fill={c.rising ? color : "#fff"}
                  stroke={color}
                  strokeWidth={1}
                />
              )}
              {showVolume && (
                <rect
                  x={cx - barW / 2}
                  y={yVol(c.volume)}
                  width={barW}
                  height={priceH + 4 + volH - yVol(c.volume)}
                  fill={color}
                  opacity={0.55}
                />
              )}
              <text
                x={cx}
                y={chartH + 14}
                textAnchor="middle"
                {...baseTextProps(baseFont, { size: 9, fill: "#555" })}
              >
                {c.label.length > 4 ? c.label.slice(0, 4) : c.label}
              </text>
            </g>
          );
        })}
      </g>
    </svg>
  );
}

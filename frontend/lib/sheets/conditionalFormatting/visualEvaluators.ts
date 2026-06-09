/**
 * Visual rule evaluators — Color Scales, Data Bars, Icon Sets. Each writes a
 * per-cell overlay (unique bg / bar geometry / icon) directly into the result
 * map. Adapted from rl_ms_excel_scratch evaluator.ts.
 */

import type { CellData, RangeBounds } from "./cellAccess";
import { collectNumeric } from "./cellAccess";
import {
  COLOR_SCALE_CONFIGS,
  DATA_BAR_COLORS,
  ICON_SET_CONFIGS,
  NEGATIVE_BAR_COLOR,
} from "./configs";
import type { CFOverlayMap, ConditionalFormatStyle } from "./types";

// First-write-wins per key: rules are applied in priority order (highest
// first), so a visual rule must NOT overwrite a style already set by a
// higher-priority rule (CF-076/077). A later/lower-priority color-scale `bg`,
// data bar, or icon set only fills keys the winner left empty.
function setStyle(result: CFOverlayMap, key: string, patch: ConditionalFormatStyle): void {
  const existing = result.get(key);
  if (!existing) {
    result.set(key, { ...patch });
    return;
  }
  const target = existing as Record<string, unknown>;
  for (const k of Object.keys(patch)) {
    if (target[k] == null) target[k] = (patch as Record<string, unknown>)[k];
  }
}

/** Interpolate between two hex colors (t=0 → hex1, t=1 → hex2). */
export function interpolateColor(hex1: string, hex2: string, t: number): string {
  const r1 = parseInt(hex1.slice(1, 3), 16);
  const g1 = parseInt(hex1.slice(3, 5), 16);
  const b1 = parseInt(hex1.slice(5, 7), 16);
  const r2 = parseInt(hex2.slice(1, 3), 16);
  const g2 = parseInt(hex2.slice(3, 5), 16);
  const b2 = parseInt(hex2.slice(5, 7), 16);
  const r = Math.round(r1 + (r2 - r1) * t);
  const g = Math.round(g1 + (g2 - g1) * t);
  const b = Math.round(b1 + (b2 - b1) * t);
  const hex = (n: number) => n.toString(16).padStart(2, "0");
  return `#${hex(r)}${hex(g)}${hex(b)}`;
}

export function evaluateColorScale(
  bounds: RangeBounds,
  data: CellData,
  stopped: Set<string>,
  values: string[] | null,
  result: CFOverlayMap,
): void {
  if (!values || values.length < 1) return;
  const config = COLOR_SCALE_CONFIGS[values[0]];
  if (!config) return;

  const { cells, min, max } = collectNumeric(bounds, data, stopped);
  if (cells.length === 0) return;

  for (const { key, value } of cells) {
    // t=0 at min, t=1 at max. bottomColor anchors min, topColor anchors max
    // (Excel convention — "top" of scale = max value, "bottom" = min value).
    const t = min === max ? 0.5 : (value - min) / (max - min);
    let bg: string;
    if (config.type === "2-color") {
      bg = interpolateColor(config.bottomColor, config.topColor, t);
    } else if (t <= 0.5) {
      bg = interpolateColor(config.bottomColor, config.midColor, t * 2);
    } else {
      bg = interpolateColor(config.midColor, config.topColor, (t - 0.5) * 2);
    }
    setStyle(result, key, { bg, colorScaleId: config.id });
  }
}

export function evaluateDataBar(
  bounds: RangeBounds,
  data: CellData,
  stopped: Set<string>,
  values: string[] | null,
  result: CFOverlayMap,
): void {
  if (!values || values.length < 2) return;
  const isGradient = values[0] === "gradient";
  const barColor = DATA_BAR_COLORS[values[1]] ?? "#1e8bcd";
  const barsOnly = values[2] === "barsOnly";

  const { cells, min, max } = collectNumeric(bounds, data, stopped);
  if (cells.length === 0) return;

  const hasNegative = min < 0;
  const hasPositive = max > 0;

  for (const { key, value } of cells) {
    let width: number;
    let negative: boolean;
    let axisPosition: number | undefined;

    if (hasNegative && hasPositive) {
      axisPosition = Math.abs(min) / (Math.abs(min) + max);
      negative = value < 0;
      width = negative
        ? (Math.abs(value) / Math.abs(min)) * axisPosition
        : (value / max) * (1 - axisPosition);
    } else if (hasNegative && !hasPositive) {
      negative = true;
      axisPosition = 1;
      // All-equal range: full bar for equal non-zero values, none for all-zero
      // (CF-078 — a zero value must never render a full bar).
      width = min === max ? (value === 0 ? 0 : 1) : Math.abs(value) / Math.abs(min);
    } else {
      negative = false;
      width = min === max ? (value === 0 ? 0 : 1) : max === 0 ? 0 : value / max;
    }

    setStyle(result, key, {
      dataBar: {
        width: Math.max(0, Math.min(1, width)),
        color: barColor,
        gradient: isGradient,
        negative,
        negativeColor: negative ? NEGATIVE_BAR_COLOR : undefined,
        axisPosition,
      },
      ...(barsOnly ? { skipText: true } : {}),
    });
  }
}

/** One band's cutoff in the icon-set threshold editor. */
interface IconThreshold {
  op: ">=" | ">";
  value: string;
  type: "percent" | "number" | "percentile";
}
interface IconSetRuleConfig {
  reversed?: boolean;
  showIconOnly?: boolean;
  thresholds?: IconThreshold[];
}

/** Metric for a value under a given threshold type (0..100 for percent/percentile). */
function iconMetric(
  type: IconThreshold["type"],
  v: number,
  min: number,
  max: number,
  sorted: number[],
): number {
  if (type === "number") return v;
  if (type === "percentile") {
    const below = sorted.filter((x) => x <= v).length;
    return sorted.length ? (below / sorted.length) * 100 : 100;
  }
  return min === max ? 100 : ((v - min) / (max - min)) * 100; // percent
}

/** Icon index (0 = best) by walking the bands top-down. */
function iconIndexFor(
  v: number, min: number, max: number, sorted: number[],
  iconCount: number, thresholds: IconThreshold[],
): number {
  for (let i = 0; i < thresholds.length; i++) {
    const t = thresholds[i];
    const metric = iconMetric(t.type, v, min, max, sorted);
    const thr = Number(t.value);
    if (Number.isNaN(thr)) continue;
    if (t.op === ">" ? metric > thr : metric >= thr) return i;
  }
  return iconCount - 1;
}

export function evaluateIconSet(
  bounds: RangeBounds,
  data: CellData,
  stopped: Set<string>,
  values: string[] | null,
  result: CFOverlayMap,
): void {
  if (!values || values.length < 1) return;
  const config = ICON_SET_CONFIGS[values[0]];
  if (!config) return;

  let cfg: IconSetRuleConfig = {};
  if (values[1]) {
    try { cfg = JSON.parse(values[1]) as IconSetRuleConfig; } catch { cfg = {}; }
  }
  const showIconOnly = !!cfg.showIconOnly;
  const reversed = !!cfg.reversed;
  // Default thresholds from the set definition. These are PERCENTILE cutoffs
  // (see ICON_SET_CONFIGS — "Descending percentile cutoffs"), so each band gets
  // a roughly equal share of cells by rank — matching the reference. Applying
  // them as percent-of-range instead skewed the arrows (clustered data put
  // almost everything in the bottom band). User-customized thresholds (cfg)
  // keep their own explicit type.
  const thresholds: IconThreshold[] = cfg.thresholds && cfg.thresholds.length
    ? cfg.thresholds
    : config.thresholds.map((t) => ({ op: ">=" as const, value: String(t), type: "percentile" as const }));

  const { cells, min, max } = collectNumeric(bounds, data, stopped);
  if (cells.length === 0) return;
  const sorted = cells.map((c) => c.value).sort((a, b) => a - b);

  for (const { key, value } of cells) {
    let iconIndex = iconIndexFor(value, min, max, sorted, config.iconCount, thresholds);
    if (reversed) iconIndex = config.iconCount - 1 - iconIndex;
    setStyle(result, key, {
      iconSet: { setId: config.id, iconIndex, showIconOnly, reversed },
      ...(showIconOnly ? { skipText: true } : {}),
    });
  }
}

/**
 * Conditional-formatting visual presets — shared by the panel UI and the
 * evaluation engine. Ported verbatim (data only) from rl_ms_excel_scratch
 * lib/conditionalFormatting/{dataBarConfigs,colorScaleConfigs,iconSetConfigs}.ts.
 */

// ── Data bars ──────────────────────────────────────────────────────────────

export interface DataBarColorConfig {
  id: string;
  label: string;
  color: string;
}

export const DATA_BAR_COLORS: Record<string, string> = {
  blue: "#1e8bcd",
  green: "#107c10",
  red: "#d13438",
  orange: "#ff8c00",
  "light-blue": "#83beec",
  purple: "#881798",
};

export const NEGATIVE_BAR_COLOR = "#d13438";

export const DATA_BAR_LIST: DataBarColorConfig[] = [
  { id: "blue", label: "Blue Data Bar", color: "#1e8bcd" },
  { id: "green", label: "Green Data Bar", color: "#107c10" },
  { id: "red", label: "Red Data Bar", color: "#d13438" },
  { id: "orange", label: "Orange Data Bar", color: "#ff8c00" },
  { id: "light-blue", label: "Light Blue Data Bar", color: "#83beec" },
  { id: "purple", label: "Purple Data Bar", color: "#881798" },
];

// ── Color scales ─────────────────────────────────────────────────────────────

export interface ColorScaleConfig {
  id: string;
  label: string;
  topColor: string;
  midColor: string;
  bottomColor: string;
  type: "2-color" | "3-color";
}

const colorScaleList: ColorScaleConfig[] = [
  { id: "GYR", label: "Green - Yellow - Red Color Scale", topColor: "#63be7b", midColor: "#ffeb84", bottomColor: "#f8696b", type: "3-color" },
  { id: "RYG", label: "Red - Yellow - Green Color Scale", topColor: "#f8696b", midColor: "#ffeb84", bottomColor: "#63be7b", type: "3-color" },
  { id: "GWR", label: "Green - White - Red Color Scale", topColor: "#63be7b", midColor: "#ffffff", bottomColor: "#f8696b", type: "3-color" },
  { id: "RWG", label: "Red - White - Green Color Scale", topColor: "#f8696b", midColor: "#ffffff", bottomColor: "#63be7b", type: "3-color" },
  { id: "BWR", label: "Blue - White - Red Color Scale", topColor: "#5a8ac6", midColor: "#ffffff", bottomColor: "#f8696b", type: "3-color" },
  { id: "RWB", label: "Red - White - Blue Color Scale", topColor: "#f8696b", midColor: "#ffffff", bottomColor: "#5a8ac6", type: "3-color" },
  { id: "WR", label: "White - Red Color Scale", topColor: "#ffffff", midColor: "#fcb4b5", bottomColor: "#f8696b", type: "2-color" },
  { id: "RW", label: "Red - White Color Scale", topColor: "#f8696b", midColor: "#fcb4b5", bottomColor: "#ffffff", type: "2-color" },
  { id: "GW", label: "Green - White Color Scale", topColor: "#63be7b", midColor: "#b1debb", bottomColor: "#ffffff", type: "2-color" },
  { id: "WG", label: "White - Green Color Scale", topColor: "#ffffff", midColor: "#b1debb", bottomColor: "#63be7b", type: "2-color" },
  { id: "GY", label: "Green - Yellow Color Scale", topColor: "#63be7b", midColor: "#a9d47f", bottomColor: "#ffeb84", type: "2-color" },
  { id: "YG", label: "Yellow - Green Color Scale", topColor: "#ffeb84", midColor: "#a9d47f", bottomColor: "#63be7b", type: "2-color" },
];

export const COLOR_SCALE_LIST = colorScaleList;

export const COLOR_SCALE_CONFIGS: Record<string, ColorScaleConfig> = {};
for (const c of colorScaleList) COLOR_SCALE_CONFIGS[c.id] = c;

// ── Icon sets ────────────────────────────────────────────────────────────────

export interface IconSetConfig {
  id: string;
  iconCount: number;
  /** Descending percentile cutoffs; length = iconCount − 1. */
  thresholds: number[];
}

export const ICON_SET_CONFIGS: Record<string, IconSetConfig> = {
  "3-arrows-colored": { id: "3-arrows-colored", iconCount: 3, thresholds: [67, 33] },
  "3-arrows-gray": { id: "3-arrows-gray", iconCount: 3, thresholds: [67, 33] },
  "3-triangles": { id: "3-triangles", iconCount: 3, thresholds: [67, 33] },
  "4-arrows-colored": { id: "4-arrows-colored", iconCount: 4, thresholds: [75, 50, 25] },
  "4-arrows-gray": { id: "4-arrows-gray", iconCount: 4, thresholds: [75, 50, 25] },
  "5-arrows-colored": { id: "5-arrows-colored", iconCount: 5, thresholds: [80, 60, 40, 20] },
  "5-arrows-gray-1": { id: "5-arrows-gray-1", iconCount: 5, thresholds: [80, 60, 40, 20] },
  "5-arrows-gray-2": { id: "5-arrows-gray-2", iconCount: 5, thresholds: [80, 60, 40, 20] },
  "3-traffic-unrimmed": { id: "3-traffic-unrimmed", iconCount: 3, thresholds: [67, 33] },
  "3-traffic-rimmed": { id: "3-traffic-rimmed", iconCount: 3, thresholds: [67, 33] },
  "3-signs": { id: "3-signs", iconCount: 3, thresholds: [67, 33] },
  "4-traffic": { id: "4-traffic", iconCount: 4, thresholds: [75, 50, 25] },
  "4-red-to-black": { id: "4-red-to-black", iconCount: 4, thresholds: [75, 50, 25] },
  "3-symbols-circled": { id: "3-symbols-circled", iconCount: 3, thresholds: [67, 33] },
  "3-symbols-uncircled": { id: "3-symbols-uncircled", iconCount: 3, thresholds: [67, 33] },
  "3-flags": { id: "3-flags", iconCount: 3, thresholds: [67, 33] },
  "3-stars": { id: "3-stars", iconCount: 3, thresholds: [67, 33] },
  "4-ratings": { id: "4-ratings", iconCount: 4, thresholds: [75, 50, 25] },
  "5-ratings": { id: "5-ratings", iconCount: 5, thresholds: [80, 60, 40, 20] },
  "5-quarters": { id: "5-quarters", iconCount: 5, thresholds: [80, 60, 40, 20] },
  "5-boxes": { id: "5-boxes", iconCount: 5, thresholds: [80, 60, 40, 20] },
};

/** Icon index (0 = best, N = worst) for a percentile (0..100). */
export function getIconIndex(config: IconSetConfig, percentile: number): number {
  for (let i = 0; i < config.thresholds.length; i++) {
    if (percentile >= config.thresholds[i]) return i;
  }
  return config.iconCount - 1;
}

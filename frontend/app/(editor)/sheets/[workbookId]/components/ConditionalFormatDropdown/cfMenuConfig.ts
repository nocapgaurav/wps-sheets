/**
 * Declarative menu structure for the Conditional Formatting dropdown.
 * Mirrors the WPS reference (8 top-level items + 6 nested submenus).
 *
 * The dropdown component renders this config directly — no per-item JSX
 * in the dropdown file. New menu items are added here, not in the renderer.
 */

import type { RuleCategory } from "../ConditionalFormattingPanel/panelOptions";

export type CFAction =
  | {
      kind: "openPanel";
      category: RuleCategory;
      condition?: string;
      /** Pre-selected operator for cell-value / specific-text conditions
       *  (e.g. "lessThan" / "between"). Without this, all 4 cell-value
       *  submenu items would default to "greaterThan". */
      operator?: string;
      topBottomMode?: TopBottomMode;
    }
  | { kind: "applyDataBar"; fill: "gradient" | "solid"; colorId: string }
  | { kind: "applyColorScale"; scaleId: string }
  | { kind: "applyIconSet"; setId: string }
  | { kind: "openManage" }
  | { kind: "clear"; scope: "selection" | "sheet" };

export type TopBottomMode =
  | "top10"
  | "top10Percent"
  | "bottom10"
  | "bottom10Percent"
  | "aboveAverage"
  | "belowAverage";

// ── Top-level menu ──────────────────────────────────────────────────────────
// Each entry either dispatches an `action` directly OR opens a `submenu`.

export type CFTopItem =
  | { id: string; label: string; submenu: CFSubmenuId }
  | { id: string; label: string; action: CFAction };

export type CFSubmenuId =
  | "highlight"
  | "topBottom"
  | "dataBars"
  | "colorScales"
  | "iconSets"
  | "clearRules";

export const CF_TOP_MENU: CFTopItem[] = [
  { id: "highlight", label: "Highlight Cells Rules", submenu: "highlight" },
  { id: "topBottom", label: "Top/Bottom Rules", submenu: "topBottom" },
  { id: "dataBars", label: "Data Bars", submenu: "dataBars" },
  { id: "colorScales", label: "Color Scales", submenu: "colorScales" },
  { id: "iconSets", label: "Icon Sets", submenu: "iconSets" },
  {
    id: "newRule",
    label: "New Rule…",
    action: { kind: "openPanel", category: "highlight", condition: "cell-value" },
  },
  { id: "manage", label: "Manage Rules…", action: { kind: "openManage" } },
  { id: "clear", label: "Clear Rules", submenu: "clearRules" },
];

// ── Highlight Cells Rules submenu ───────────────────────────────────────────

export const HIGHLIGHT_CELLS_ITEMS: { id: string; label: string; action: CFAction }[] = [
  { id: "greaterThan", label: "Greater Than…", action: { kind: "openPanel", category: "highlight", condition: "cell-value", operator: "greaterThan" } },
  { id: "lessThan", label: "Less Than…", action: { kind: "openPanel", category: "highlight", condition: "cell-value", operator: "lessThan" } },
  { id: "between", label: "Between…", action: { kind: "openPanel", category: "highlight", condition: "cell-value", operator: "between" } },
  { id: "equalTo", label: "Equal To…", action: { kind: "openPanel", category: "highlight", condition: "cell-value", operator: "equalTo" } },
  { id: "textContains", label: "Text that Contains…", action: { kind: "openPanel", category: "highlight", condition: "specific-text", operator: "textContains" } },
  { id: "dateOccurring", label: "A Date Occurring…", action: { kind: "openPanel", category: "highlight", condition: "date-occurring" } },
  { id: "duplicate", label: "Duplicate Values…", action: { kind: "openPanel", category: "highlight", condition: "duplicate-values" } },
];

// ── Top/Bottom Rules submenu ────────────────────────────────────────────────

export const TOP_BOTTOM_ITEMS: { id: string; label: string; action: CFAction }[] = [
  { id: "top10", label: "Top 10 Items…", action: { kind: "openPanel", category: "topBottom", topBottomMode: "top10" } },
  { id: "top10Pct", label: "Top 10%…", action: { kind: "openPanel", category: "topBottom", topBottomMode: "top10Percent" } },
  { id: "bottom10", label: "Bottom 10 Items…", action: { kind: "openPanel", category: "topBottom", topBottomMode: "bottom10" } },
  { id: "bottom10Pct", label: "Bottom 10%…", action: { kind: "openPanel", category: "topBottom", topBottomMode: "bottom10Percent" } },
  { id: "aboveAvg", label: "Above Average…", action: { kind: "openPanel", category: "topBottom", topBottomMode: "aboveAverage" } },
  { id: "belowAvg", label: "Below Average…", action: { kind: "openPanel", category: "topBottom", topBottomMode: "belowAverage" } },
];

// ── Data Bars submenu ───────────────────────────────────────────────────────
// 6 gradient + 6 solid = 12 instant-apply presets.
// Colors mirror DATA_BAR_LIST from lib/conditionalFormatting/configs.ts.

export const DATA_BAR_PRESETS: { id: string; label: string; color: string; fill: "gradient" | "solid" }[] = [
  { id: "blue-gradient", label: "Blue Data Bar", color: "#1e8bcd", fill: "gradient" },
  { id: "green-gradient", label: "Green Data Bar", color: "#107c10", fill: "gradient" },
  { id: "red-gradient", label: "Red Data Bar", color: "#d13438", fill: "gradient" },
  { id: "orange-gradient", label: "Orange Data Bar", color: "#ff8c00", fill: "gradient" },
  { id: "light-blue-gradient", label: "Light Blue Data Bar", color: "#83beec", fill: "gradient" },
  { id: "purple-gradient", label: "Purple Data Bar", color: "#881798", fill: "gradient" },
  { id: "blue-solid", label: "Blue Data Bar (Solid)", color: "#1e8bcd", fill: "solid" },
  { id: "green-solid", label: "Green Data Bar (Solid)", color: "#107c10", fill: "solid" },
  { id: "red-solid", label: "Red Data Bar (Solid)", color: "#d13438", fill: "solid" },
  { id: "orange-solid", label: "Orange Data Bar (Solid)", color: "#ff8c00", fill: "solid" },
  { id: "light-blue-solid", label: "Light Blue Data Bar (Solid)", color: "#83beec", fill: "solid" },
  { id: "purple-solid", label: "Purple Data Bar (Solid)", color: "#881798", fill: "solid" },
];

// ── Color Scales submenu ────────────────────────────────────────────────────
// 12 presets — mirrors COLOR_SCALE_LIST from lib/conditionalFormatting/configs.ts.

export const COLOR_SCALE_PRESETS: {
  id: string;
  label: string;
  top: string;
  mid: string;
  bottom: string;
  type: "2-color" | "3-color";
}[] = [
  { id: "GYR", label: "Green - Yellow - Red", top: "#63be7b", mid: "#ffeb84", bottom: "#f8696b", type: "3-color" },
  { id: "RYG", label: "Red - Yellow - Green", top: "#f8696b", mid: "#ffeb84", bottom: "#63be7b", type: "3-color" },
  { id: "GWR", label: "Green - White - Red", top: "#63be7b", mid: "#ffffff", bottom: "#f8696b", type: "3-color" },
  { id: "RWG", label: "Red - White - Green", top: "#f8696b", mid: "#ffffff", bottom: "#63be7b", type: "3-color" },
  { id: "BWR", label: "Blue - White - Red", top: "#5a8ac6", mid: "#ffffff", bottom: "#f8696b", type: "3-color" },
  { id: "RWB", label: "Red - White - Blue", top: "#f8696b", mid: "#ffffff", bottom: "#5a8ac6", type: "3-color" },
  { id: "WR", label: "White - Red", top: "#ffffff", mid: "#fcb4b5", bottom: "#f8696b", type: "2-color" },
  { id: "RW", label: "Red - White", top: "#f8696b", mid: "#fcb4b5", bottom: "#ffffff", type: "2-color" },
  { id: "GW", label: "Green - White", top: "#63be7b", mid: "#b1debb", bottom: "#ffffff", type: "2-color" },
  { id: "WG", label: "White - Green", top: "#ffffff", mid: "#b1debb", bottom: "#63be7b", type: "2-color" },
  { id: "GY", label: "Green - Yellow", top: "#63be7b", mid: "#a9d47f", bottom: "#ffeb84", type: "2-color" },
  { id: "YG", label: "Yellow - Green", top: "#ffeb84", mid: "#a9d47f", bottom: "#63be7b", type: "2-color" },
];

// ── Icon Sets submenu ───────────────────────────────────────────────────────
// Grouped picker — mirrors ICON_SET_GROUPS from panelOptions.

export const ICON_SET_PICKER_GROUPS: { title: string; sets: string[] }[] = [
  {
    title: "Directional",
    sets: ["3-arrows-colored", "3-arrows-gray", "3-triangles", "4-arrows-colored", "4-arrows-gray", "5-arrows-colored"],
  },
  {
    title: "Shapes",
    sets: ["3-traffic-unrimmed", "3-traffic-rimmed", "3-signs", "4-traffic", "4-red-to-black"],
  },
  {
    title: "Indicators",
    sets: ["3-symbols-circled", "3-symbols-uncircled", "3-flags"],
  },
  {
    title: "Ratings",
    sets: ["3-stars", "4-ratings", "5-ratings", "5-quarters", "5-boxes"],
  },
];

// ── Clear Rules submenu ─────────────────────────────────────────────────────

export const CLEAR_RULES_ITEMS: { id: string; label: string; action: CFAction }[] = [
  { id: "clearSelection", label: "Clear Rules from Selected Cells", action: { kind: "clear", scope: "selection" } },
  { id: "clearSheet", label: "Clear Rules from Entire Sheet", action: { kind: "clear", scope: "sheet" } },
];

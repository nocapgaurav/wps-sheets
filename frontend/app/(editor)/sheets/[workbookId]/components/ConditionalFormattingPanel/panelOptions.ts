/**
 * Option lists + payload builder for the WPS "New Formatting Rule" panel.
 * Rule-type / condition / operator / date-period / format-preset data mirrors
 * the WPS reference (and rl_excel's sidebarUtils), feeding the Phase-0 backend
 * (`rule_type` / `operator` / `values`) and the Phase-1 engine.
 */

import type {
  ConditionalFormatStyle,
  ConditionalFormattingRule,
  ConditionalFormattingRuleCreate,
  RuleType,
} from "@/sheets/conditionalFormatting/types";
import { ICON_SET_CONFIGS } from "@/sheets/conditionalFormatting/configs";

export type RuleCategory =
  | "highlight"
  | "topBottom"
  | "formula"
  | "dataBar"
  | "colorScale"
  | "iconSet";

export const RULE_TYPE_OPTIONS: { value: RuleCategory; label: string }[] = [
  { value: "highlight", label: "Highlight Cells Rules" },
  { value: "topBottom", label: "Top/Bottom/Average Rules" },
  { value: "formula", label: "Custom Formula" },
  { value: "dataBar", label: "Data Bar" },
  { value: "colorScale", label: "Color Scales" },
  { value: "iconSet", label: "Icon Sets" },
];

export type ConditionType =
  | "cell-value"
  | "specific-text"
  | "date-occurring"
  | "duplicate-values"
  | "unique-values"
  | "blanks"
  | "no-blanks"
  | "errors"
  | "no-errors";

export const CONDITION_OPTIONS: { value: ConditionType; label: string }[] = [
  { value: "cell-value", label: "Cell value" },
  { value: "specific-text", label: "Specific text" },
  { value: "date-occurring", label: "Date occurring" },
  { value: "duplicate-values", label: "Duplicate Values" },
  { value: "unique-values", label: "Unique Values" },
  { value: "blanks", label: "Blanks" },
  { value: "no-blanks", label: "No blanks" },
  { value: "errors", label: "Errors" },
  { value: "no-errors", label: "No errors" },
];

export const OPERATORS_BY_CONDITION: Record<ConditionType, { value: string; label: string }[]> = {
  "cell-value": [
    { value: "greaterThan", label: "Greater than" },
    { value: "lessThan", label: "Less than" },
    { value: "between", label: "Between" },
    { value: "equalTo", label: "Equal to" },
    { value: "greaterThanOrEqual", label: "Greater than or equals to" },
    { value: "lessThanOrEqual", label: "Less than or equals to" },
    { value: "notBetween", label: "Not between" },
    { value: "notEqualTo", label: "Not Equal to" },
  ],
  "specific-text": [
    { value: "textContains", label: "Contains" },
    { value: "textNotContains", label: "Does not contain" },
    { value: "textBeginsWith", label: "Begins with" },
    { value: "textEndsWith", label: "Ends with" },
  ],
  "date-occurring": [],
  "duplicate-values": [],
  "unique-values": [],
  blanks: [],
  "no-blanks": [],
  errors: [],
  "no-errors": [],
};

export const DEFAULT_OPERATOR: Partial<Record<ConditionType, string>> = {
  "cell-value": "greaterThan",
  "specific-text": "textContains",
};

export const DATE_PERIOD_OPTIONS = [
  { value: "yesterday", label: "Yesterday" },
  { value: "today", label: "Today" },
  { value: "tomorrow", label: "Tomorrow" },
  { value: "last7Days", label: "In the last 7 days" },
  { value: "lastWeek", label: "Last week" },
  { value: "thisWeek", label: "This week" },
  { value: "nextWeek", label: "Next week" },
  { value: "lastMonth", label: "Last month" },
  { value: "thisMonth", label: "This month" },
  { value: "nextMonth", label: "Next month" },
];

export interface FormatPreset {
  id: string;
  label: string;
  bg: string;
  fc: string;
}

export const FORMAT_PRESETS: FormatPreset[] = [
  { id: "light-red-dark-red", label: "Light red fill with dark red text", bg: "#FFC7CE", fc: "#9C0006" },
  { id: "yellow-dark-yellow", label: "Yellow fill with dark yellow text", bg: "#FFEB9C", fc: "#9C5700" },
  { id: "green-dark-green", label: "Green fill with dark green text", bg: "#C6EFCE", fc: "#006100" },
  { id: "light-red-fill", label: "Light red fill", bg: "#FFC7CE", fc: "" },
  { id: "red-text", label: "Red text", bg: "", fc: "#9C0006" },
];

/** Whether a condition needs a value input (and how many). */
export function valueArity(condition: ConditionType, operator: string): 0 | 1 | 2 {
  if (condition === "cell-value") {
    return operator === "between" || operator === "notBetween" ? 2 : 1;
  }
  if (condition === "specific-text") return 1;
  return 0;
}

export interface CustomFormat {
  bold: boolean;
  italic: boolean;
  underline: boolean;
  strikethrough: boolean;
}

// ── Top/Bottom/Average ───────────────────────────────────────────────────────

export type TBDirection =
  | "top"
  | "bottom"
  | "aboveAvg"
  | "belowAvg"
  | "eqAboveAvg"
  | "eqBelowAvg";

export const TOP_BOTTOM_DIRECTIONS: { value: TBDirection; label: string }[] = [
  { value: "top", label: "Top" },
  { value: "bottom", label: "Bottom" },
  { value: "aboveAvg", label: "Above average" },
  { value: "belowAvg", label: "Below average" },
  { value: "eqAboveAvg", label: "Equal or above average" },
  { value: "eqBelowAvg", label: "Equal or below average" },
];

/** Top/Bottom take a count + Values/Percent; average variants take neither. */
export function isAverageDirection(d: TBDirection): boolean {
  return d !== "top" && d !== "bottom";
}

/** Map the panel's condition + operator to the engine/back-end operator string. */
function resolveOperator(condition: ConditionType, operator: string): string {
  switch (condition) {
    case "cell-value":
    case "specific-text":
      return operator;
    case "date-occurring": return "dateOccurring";
    case "duplicate-values": return "duplicateValues";
    case "unique-values": return "uniqueValues";
    case "blanks": return "blanks";
    case "no-blanks": return "noBlanks";
    case "errors": return "errors";
    case "no-errors": return "noErrors";
  }
}

/** Shared preset → format_style (with optional B/I/U/strike custom layer). */
export function buildFormatStyle(preset: FormatPreset, custom: CustomFormat | null): ConditionalFormatStyle {
  return {
    bg: preset.bg || null,
    fc: preset.fc || null,
    ...(custom
      ? { bl: custom.bold, it: custom.italic, ul: custom.underline, cl: custom.strikethrough }
      : {}),
  };
}

export interface HighlightPanelState {
  condition: ConditionType;
  operator: string;
  value1: string;
  value2: string;
  datePeriod: string;
  preset: FormatPreset;
  custom: CustomFormat | null;
  applyTo: string;
}

/** Build the create payload for a Highlight Cells Rule (rule_type "cellIs"). */
export function buildHighlightRule(s: HighlightPanelState): ConditionalFormattingRuleCreate {
  const op = resolveOperator(s.condition, s.operator);
  const arity = valueArity(s.condition, s.operator);
  let values: string[] | null = null;
  if (s.condition === "date-occurring") values = [s.datePeriod];
  else if (arity === 2) values = [s.value1, s.value2];
  else if (arity === 1) values = [s.value1];

  return {
    rule_type: "cellIs" as RuleType,
    operator: op,
    values,
    ranges: s.applyTo,
    format_style: buildFormatStyle(s.preset, s.custom),
    stop_if_true: false,
  };
}

export interface TopBottomPanelState {
  direction: TBDirection;
  count: number;
  percent: boolean;
  preset: FormatPreset;
  custom: CustomFormat | null;
  applyTo: string;
}

/** Build the create payload for a Top/Bottom/Average rule. */
export function buildTopBottomRule(s: TopBottomPanelState): ConditionalFormattingRuleCreate {
  const format_style = buildFormatStyle(s.preset, s.custom);
  if (!isAverageDirection(s.direction)) {
    return {
      rule_type: "top10" as RuleType,
      operator: s.direction === "top" ? "top" : "bottom",
      values: [String(s.count), s.percent ? "percent" : "items"],
      ranges: s.applyTo,
      format_style,
      stop_if_true: false,
    };
  }
  const avgOp: Record<Exclude<TBDirection, "top" | "bottom">, string> = {
    aboveAvg: "above",
    belowAvg: "below",
    eqAboveAvg: "equalOrAbove",
    eqBelowAvg: "equalOrBelow",
  };
  return {
    rule_type: "aboveAverage" as RuleType,
    operator: avgOp[s.direction as Exclude<TBDirection, "top" | "bottom">],
    values: null,
    ranges: s.applyTo,
    format_style,
    stop_if_true: false,
  };
}

/** Build the create payload for a Color Scales rule (per-cell gradient bg). */
export function buildColorScaleRule(scaleId: string, applyTo: string): ConditionalFormattingRuleCreate {
  return {
    rule_type: "colorScale" as RuleType,
    operator: null,
    values: [scaleId],
    ranges: applyTo,
    format_style: {},
    stop_if_true: false,
  };
}

export type DataBarFill = "gradient" | "solid";
export interface DataBarSelection {
  fill: DataBarFill;
  colorId: string;
}

/** Build the create payload for a Data Bar rule (per-cell in-cell bar).
 *  `barsOnly` hides the cell value, showing only the bar (WPS "Show data bars only"). */
export function buildDataBarRule(
  sel: DataBarSelection,
  applyTo: string,
  barsOnly = false,
): ConditionalFormattingRuleCreate {
  return {
    rule_type: "dataBar" as RuleType,
    operator: null,
    values: barsOnly ? [sel.fill, sel.colorId, "barsOnly"] : [sel.fill, sel.colorId],
    ranges: applyTo,
    format_style: {},
    stop_if_true: false,
  };
}

// ── Icon Sets ────────────────────────────────────────────────────────────────

/** Icon-set ids grouped for the picker (ids match engine ICON_SET_CONFIGS). */
export const ICON_SET_GROUPS: { group: string; sets: string[] }[] = [
  {
    group: "Directional",
    sets: ["3-arrows-colored", "3-arrows-gray", "3-triangles", "4-arrows-colored", "4-arrows-gray", "5-arrows-colored", "5-arrows-gray-1", "5-arrows-gray-2"],
  },
  {
    group: "Shapes",
    sets: ["3-traffic-unrimmed", "3-traffic-rimmed", "3-signs", "4-traffic", "4-red-to-black"],
  },
  {
    group: "Indicators",
    sets: ["3-symbols-circled", "3-symbols-uncircled", "3-flags"],
  },
  {
    group: "Ratings",
    sets: ["3-stars", "4-ratings", "5-ratings", "5-quarters", "5-boxes"],
  },
];

export type IconThresholdType = "percent" | "number" | "percentile";
export interface IconThreshold {
  op: ">=" | ">";
  value: string;
  type: IconThresholdType;
}
export interface IconSetState {
  setId: string;
  reversed: boolean;
  showIconOnly: boolean;
  thresholds: IconThreshold[]; // length = iconCount - 1, top band first
}

export function iconCountOf(setId: string): number {
  return ICON_SET_CONFIGS[setId]?.iconCount ?? 3;
}

/** Default thresholds for a set — its percentile cutoffs (≥). Must match the
 *  renderer's default in visualEvaluators.evaluateIconSet so the editor's bands
 *  agree with the arrows actually drawn. */
export function defaultIconThresholds(setId: string): IconThreshold[] {
  const cfg = ICON_SET_CONFIGS[setId];
  return (cfg?.thresholds ?? [67, 33]).map((t) => ({
    op: ">=" as const,
    value: String(t),
    type: "percentile" as const,
  }));
}

export const ICON_SET_LABELS: Record<string, string> = {
  "3-arrows-colored": "3 Arrows (Colored)",
  "3-arrows-gray": "3 Arrows (Gray)",
  "3-triangles": "3 Triangles",
  "4-arrows-colored": "4 Arrows (Colored)",
  "4-arrows-gray": "4 Arrows (Gray)",
  "5-arrows-colored": "5 Arrows (Colored)",
  "5-arrows-gray-1": "5 Arrows (Gray)",
  "5-arrows-gray-2": "5 Arrows (Gray) 2",
  "3-traffic-unrimmed": "3 Traffic Lights (Unrimmed)",
  "3-traffic-rimmed": "3 Traffic Lights (Rimmed)",
  "3-signs": "3 Signs",
  "4-traffic": "4 Traffic Lights",
  "4-red-to-black": "4 Ratings (Red to Black)",
  "3-symbols-circled": "3 Symbols (Circled)",
  "3-symbols-uncircled": "3 Symbols (Uncircled)",
  "3-flags": "3 Flags",
  "3-stars": "3 Stars",
  "4-ratings": "4 Ratings",
  "5-ratings": "5 Ratings",
  "5-quarters": "5 Quarters",
  "5-boxes": "5 Boxes",
};

/** Build the create payload for an Icon Sets rule (setId + config JSON). */
export function buildIconSetRule(state: IconSetState, applyTo: string): ConditionalFormattingRuleCreate {
  const cfg = {
    reversed: state.reversed,
    showIconOnly: state.showIconOnly,
    thresholds: state.thresholds,
  };
  return {
    rule_type: "iconSet" as RuleType,
    operator: null,
    values: [state.setId, JSON.stringify(cfg)],
    ranges: applyTo,
    format_style: {},
    stop_if_true: false,
  };
}

// ── Reverse mapping: existing rule → panel state (edit flow) ─────────────────

const CELL_VALUE_OPS = ["greaterThan", "lessThan", "between", "equalTo", "greaterThanOrEqual", "lessThanOrEqual", "notBetween", "notEqualTo"];
const TEXT_OPS = ["textContains", "textNotContains", "textBeginsWith", "textEndsWith"];

/** Operator string → (condition, operator) for the Highlight category. */
function opToCondition(op: string | null): { condition: ConditionType; operator: string } {
  if (op && CELL_VALUE_OPS.includes(op)) return { condition: "cell-value", operator: op };
  if (op && TEXT_OPS.includes(op)) return { condition: "specific-text", operator: op };
  switch (op) {
    case "dateOccurring": return { condition: "date-occurring", operator: "" };
    case "duplicateValues": return { condition: "duplicate-values", operator: "" };
    case "uniqueValues": return { condition: "unique-values", operator: "" };
    case "blanks": return { condition: "blanks", operator: "" };
    case "noBlanks": return { condition: "no-blanks", operator: "" };
    case "errors": return { condition: "errors", operator: "" };
    case "noErrors": return { condition: "no-errors", operator: "" };
    default: return { condition: "cell-value", operator: "greaterThan" };
  }
}

/** Match a format_style back to a preset; else fall back to the first preset. */
export function matchPreset(bg: string | null | undefined, fc: string | null | undefined): FormatPreset {
  return FORMAT_PRESETS.find((p) => (p.bg || "") === (bg || "") && (p.fc || "") === (fc || "")) ?? FORMAT_PRESETS[0];
}

export interface PanelInitialState {
  category: RuleCategory;
  condition: ConditionType;
  operator: string;
  value1: string;
  value2: string;
  datePeriod: string;
  preset: FormatPreset;
  custom: CustomFormat;
  tbDirection: TBDirection;
  tbCount: string;
  tbPercent: boolean;
  colorScaleId: string | null;
  dataBarSel: DataBarSelection | null;
  iconSetId: string | null;
  iconReversed: boolean;
  iconShowOnly: boolean;
  iconThresholds: IconThreshold[];
  formulaValue: string;
}

/** Derive full panel state from an existing rule for editing. */
export function ruleToPanelState(rule: ConditionalFormattingRule): PanelInitialState {
  const v = rule.values ?? [];
  const fs = rule.format_style ?? {};
  const base: PanelInitialState = {
    category: "highlight",
    condition: "cell-value",
    operator: "greaterThan",
    value1: "",
    value2: "",
    datePeriod: "today",
    preset: matchPreset(fs.bg, fs.fc),
    custom: { bold: !!fs.bl, italic: !!fs.it, underline: !!fs.ul, strikethrough: !!fs.cl },
    tbDirection: "top",
    tbCount: "10",
    tbPercent: false,
    colorScaleId: null,
    dataBarSel: null,
    iconSetId: null,
    iconReversed: false,
    iconShowOnly: false,
    iconThresholds: [],
    formulaValue: "",
  };

  switch (rule.rule_type) {
    case "cellIs": {
      const { condition, operator } = opToCondition(rule.operator);
      base.category = "highlight";
      base.condition = condition;
      base.operator = operator;
      if (condition === "date-occurring") base.datePeriod = v[0] ?? "today";
      else { base.value1 = v[0] ?? ""; base.value2 = v[1] ?? ""; }
      break;
    }
    case "top10":
      base.category = "topBottom";
      base.tbDirection = rule.operator === "bottom" ? "bottom" : "top";
      base.tbCount = v[0] ?? "10";
      base.tbPercent = v[1] === "percent";
      break;
    case "aboveAverage":
      base.category = "topBottom";
      base.tbDirection = rule.operator === "below" ? "belowAvg"
        : rule.operator === "equalOrAbove" ? "eqAboveAvg"
        : rule.operator === "equalOrBelow" ? "eqBelowAvg" : "aboveAvg";
      break;
    case "colorScale":
      base.category = "colorScale";
      base.colorScaleId = v[0] ?? null;
      break;
    case "dataBar":
      base.category = "dataBar";
      base.dataBarSel = v.length >= 2 ? { fill: v[0] === "solid" ? "solid" : "gradient", colorId: v[1] } : null;
      break;
    case "iconSet": {
      base.category = "iconSet";
      base.iconSetId = v[0] ?? null;
      let cfg: { reversed?: boolean; showIconOnly?: boolean; thresholds?: IconThreshold[] } = {};
      if (v[1]) { try { cfg = JSON.parse(v[1]); } catch { cfg = {}; } }
      base.iconReversed = !!cfg.reversed;
      base.iconShowOnly = !!cfg.showIconOnly;
      base.iconThresholds = cfg.thresholds && cfg.thresholds.length
        ? cfg.thresholds
        : defaultIconThresholds(v[0] ?? "");
      break;
    }
    case "formula":
      base.category = "formula";
      base.formulaValue = v[0] ?? "";
      break;
  }
  return base;
}

/** Build the create payload for a Custom Formula rule. */
export function buildFormulaRule(
  formula: string,
  preset: FormatPreset,
  custom: CustomFormat | null,
  applyTo: string,
): ConditionalFormattingRuleCreate {
  return {
    rule_type: "formula" as RuleType,
    operator: "formula",
    values: [formula],
    ranges: applyTo,
    format_style: buildFormatStyle(preset, custom),
    stop_if_true: false,
  };
}

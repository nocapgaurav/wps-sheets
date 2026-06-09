/**
 * TypeScript types for Conditional Formatting — mirror the backend Pydantic
 * schemas in app/sheets/schemas/conditional_formatting_rule.py 1:1.
 *
 * `format_style` keys (bg/fc/bl/it/ul/cl/dataBar/iconSet) are the wire shape
 * the evaluator produces as per-cell overlays; the grid maps them onto the
 * local CellFormat (fill_color/text_color/bold/…) at render time.
 */

export type RuleType =
  | "cellIs"
  | "top10"
  | "aboveAverage"
  | "colorScale"
  | "dataBar"
  | "iconSet"
  | "formula";

export interface DataBarStyle {
  /** 0..1 ratio of bar width. */
  width: number;
  /** Bar fill color (hex). */
  color: string;
  /** Gradient vs solid fill. */
  gradient: boolean;
  /** Whether the underlying value is negative. */
  negative: boolean;
  /** Color for negative bars (hex). */
  negativeColor?: string | null;
  /** 0..1 position of the zero-axis when the range spans negatives. */
  axisPosition?: number | null;
}

export interface IconSetStyle {
  setId: string;
  /** 0 = best icon, N = worst. */
  iconIndex: number;
  showIconOnly: boolean;
  reversed: boolean;
}

/** Format applied when a rule matches (and per-cell overlay output). */
export interface ConditionalFormatStyle {
  bg?: string | null;
  fc?: string | null;
  bl?: boolean | null;
  it?: boolean | null;
  ul?: boolean | null;
  cl?: boolean | null;
  dataBar?: DataBarStyle | null;
  iconSet?: IconSetStyle | null;
  colorScaleId?: string | null;
  /** Output-only: grid skips text rendering (icon-only mode). */
  skipText?: boolean;
}

/** Full rule resource (GET / write responses). */
export interface ConditionalFormattingRule {
  id: number;
  sheet_id: number;
  rule_type: RuleType;
  operator: string | null;
  values: string[] | null;
  ranges: string;
  format_style: ConditionalFormatStyle;
  priority: number;
  stop_if_true: boolean;
  enabled: boolean;
  created_at: string;
  updated_at: string;
}

/** POST body. */
export interface ConditionalFormattingRuleCreate {
  rule_type: RuleType;
  operator?: string | null;
  values?: string[] | null;
  ranges: string;
  format_style: ConditionalFormatStyle;
  priority?: number | null;
  stop_if_true?: boolean;
}

/** PATCH body (all optional). */
export interface ConditionalFormattingRuleUpdate {
  rule_type?: RuleType;
  operator?: string | null;
  values?: string[] | null;
  ranges?: string;
  format_style?: ConditionalFormatStyle;
  priority?: number | null;
  stop_if_true?: boolean;
  enabled?: boolean;
}

/** Paginated list response. */
export interface ConditionalFormattingRuleList {
  items: ConditionalFormattingRule[];
  total: number;
  page: number;
}

/** Per-cell overlay map keyed by `${row}:${col}`. */
export type CFOverlayMap = Map<string, ConditionalFormatStyle>;

/** Cell-key helper shared across the engine. */
export function cfCellKey(row: number, col: number): string {
  return `${row}:${col}`;
}

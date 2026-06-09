/**
 * Pure constants + helpers for the Data Validation dialog. Extracted from
 * DataValidationModal.tsx to keep that component under the 800-line cap.
 */

import type {
  DataValidation,
  DataValidationAllowType,
  DataValidationCreate,
  DataValidationOperator,
} from "@/sheets/types/DataValidation";

// WPS "Condition" (Allow) options, in reference order. "list" is shown as
// "Series" (the WPS term). Mapped 1:1 onto the backend allow_type.
export const CONDITION_OPTIONS: { value: DataValidationAllowType; label: string }[] = [
  { value: "any", label: "Any value" },
  { value: "whole", label: "Whole number" },
  { value: "decimal", label: "Decimal" },
  { value: "list", label: "Series" },
  { value: "date", label: "Date" },
  { value: "time", label: "Time" },
  { value: "text_length", label: "Text Length" },
  { value: "custom", label: "Custom" },
];

export const OPERATOR_OPTIONS: { value: DataValidationOperator; label: string }[] = [
  { value: "between", label: "between" },
  { value: "not_between", label: "not between" },
  { value: "equal", label: "equal to" },
  { value: "not_equal", label: "not equal to" },
  { value: "greater", label: "greater than" },
  { value: "less", label: "less than" },
  { value: "greater_equal", label: "greater than or equal to" },
  { value: "less_equal", label: "less than or equal to" },
];

export const conditionLabel = (t: DataValidationAllowType): string =>
  CONDITION_OPTIONS.find((o) => o.value === t)?.label ?? "Series";
export const operatorLabel = (o: DataValidationOperator): string =>
  OPERATOR_OPTIONS.find((x) => x.value === o)?.label ?? "between";

export const TITLE_MAX = 32;
export const CONTENT_MAX = 225;

// Soft pastel palette for the Option Color chips (cycled by option index).
export const DV_OPTION_PALETTE = [
  "#FFD5D5",
  "#FFE9CC",
  "#FFF7CC",
  "#D9F2D9",
  "#CCE5FF",
  "#E0D5FF",
  "#FFD9F0",
  "#D5F0F0",
];

export function autoColors(count: number): string[] {
  return Array.from({ length: count }, (_, i) => DV_OPTION_PALETTE[i % DV_OPTION_PALETTE.length]);
}

// Map a saved rule back to its full create payload — used to restore the prior
// rule on undo. Every field is carried so undo reproduces the rule exactly.
export function ruleToCreatePayload(r: DataValidation): DataValidationCreate {
  return {
    sheet_id: r.sheet_id,
    row: r.row,
    col: r.col,
    rule_type: r.rule_type,
    allow_type: r.allow_type,
    operator: r.operator,
    formula1: r.formula1,
    formula2: r.formula2,
    options: r.options,
    option_colors: r.option_colors,
    multi_choice: r.multi_choice,
    option_color: r.option_color,
    source: r.source,
    ignore_blank: r.ignore_blank,
    alert_style: r.alert_style,
    alert_title: r.alert_title,
    alert_message: r.alert_message,
  };
}

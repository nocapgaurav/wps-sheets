/**
 * Wire types for cell-level data-validation rules.
 *
 * Backend table: sheets_data_validation.
 * Each rule attaches to ONE cell (sheet_id, row, col) and lists the allowed
 * values plus the error-alert config when invalid input is entered.
 */

export type DataValidationRuleType = "list";
export type DataValidationSource = "manual" | "reference";
export type DataValidationAlertStyle = "reject" | "warning" | "info";

/** ms_excel-parity "Allow" discriminator. "list" keeps the drop-down path. */
export type DataValidationAllowType =
  | "any"
  | "whole"
  | "decimal"
  | "list"
  | "date"
  | "time"
  | "text_length"
  | "custom";

/** Comparison operator for whole/decimal/date/time/text_length conditions. */
export type DataValidationOperator =
  | "between"
  | "not_between"
  | "equal"
  | "not_equal"
  | "greater"
  | "less"
  | "greater_equal"
  | "less_equal";

export interface DataValidation {
  id: number;
  sheet_id: number;
  row: number;
  col: number;
  rule_type: DataValidationRuleType;
  /** ms_excel-parity condition + comparison. */
  allow_type: DataValidationAllowType;
  operator: DataValidationOperator;
  formula1: string;
  formula2: string;
  options: string[];
  /** Parallel hex colors for each option (used when option_color is on). */
  option_colors: string[];
  /** Allow multiple selected options (comma-joined) in the cell. */
  multi_choice: boolean;
  /** Render each option with a colored chip in the picker. */
  option_color: boolean;
  source: DataValidationSource;
  ignore_blank: boolean;
  alert_style: DataValidationAlertStyle;
  alert_title: string;
  alert_message: string;
  created_at: string;
  updated_at: string;
}

export interface DataValidationCreate {
  sheet_id: number;
  row: number;
  col: number;
  rule_type?: DataValidationRuleType;
  allow_type?: DataValidationAllowType;
  operator?: DataValidationOperator;
  formula1?: string;
  formula2?: string;
  options: string[];
  option_colors?: string[];
  multi_choice?: boolean;
  option_color?: boolean;
  source?: DataValidationSource;
  ignore_blank?: boolean;
  alert_style?: DataValidationAlertStyle;
  alert_title?: string;
  alert_message?: string;
}

export interface DataValidationUpdate {
  allow_type?: DataValidationAllowType;
  operator?: DataValidationOperator;
  formula1?: string;
  formula2?: string;
  options?: string[];
  option_colors?: string[];
  multi_choice?: boolean;
  option_color?: boolean;
  source?: DataValidationSource;
  ignore_blank?: boolean;
  alert_style?: DataValidationAlertStyle;
  alert_title?: string;
  alert_message?: string;
}

export interface DataValidationList {
  items: DataValidation[];
  total: number;
  page: number;
}

export interface DataValidationDeleteResponse {
  deleted: boolean;
  id: number;
}

// Wire types for the persisted AutoFilter state (mirrors
// backend/app/sheets/schemas/filter_state.py exactly).

/** Condition operator keys — must match backend ConditionOp (filter_state.py)
 *  and the FE predicate logic (filterPredicates.ts imports these). */
export type ConditionOp =
  | "eq"
  | "neq"
  | "gt"
  | "gte"
  | "lt"
  | "lte"
  | "between"
  | "contains"
  | "not_contains"
  | "begins"
  | "ends";

export type CondJoiner = "and" | "or";

/** A "By Condition" filter for one column — up to two operator clauses joined
 *  by And/Or. `op2 === null` means only the first clause is active; `v?b` is the
 *  second value used by the `between` operator. Mirrors backend ColumnCondition. */
export interface ColumnConditionWire {
  op1: ConditionOp;
  v1a: string;
  v1b: string;
  joiner: CondJoiner;
  op2: ConditionOp | null;
  v2a: string;
  v2b: string;
}

export interface FilterRangeOut {
  id: number;
  sheet_id: number;
  start_row: number;
  end_row: number;
  start_col: number;
  end_col: number;
  include_blank_rows: boolean;
  created_at: string;
  updated_at: string;
}

export interface ColumnFilterOut {
  id: number;
  sheet_id: number;
  col_idx: number;
  allowed_values: string[];
  condition: ColumnConditionWire | null;
  created_at: string;
  updated_at: string;
}

export interface FilterStateOut {
  range: FilterRangeOut | null;
  columns: ColumnFilterOut[];
}

export interface FilterRangeIn {
  start_row: number;
  end_row: number;
  start_col: number;
  end_col: number;
  include_blank_rows?: boolean;
}

export interface ColumnFilterIn {
  allowed_values?: string[];
  condition?: ColumnConditionWire | null;
}

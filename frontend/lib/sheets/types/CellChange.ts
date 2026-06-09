/**
 * TS types mirroring CellChangeLog Pydantic schemas.
 * The audit log is server-side append-only — the FE only ever reads.
 */

export type CellChangeAction = "update" | "clear" | "create";

export interface CellChange {
  id: number;
  sheet_id: number;
  row: number;
  col: number;
  cell_ref: string;
  prev_value: string | null;
  new_value: string | null;
  prev_formula: string | null;
  new_formula: string | null;
  action: CellChangeAction;
  user_id: number;
  created_at: string;
}

export interface CellChangeList {
  items: CellChange[];
  total: number;
  page: number;
}

/** Filters for the Recent Changes submenu. */
export type ChangesFilter =
  | { kind: "cell"; row: number; col: number }
  | { kind: "today" }
  | { kind: "lastNDays"; days: number };

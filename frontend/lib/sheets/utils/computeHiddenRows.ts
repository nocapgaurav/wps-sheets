/**
 * computeHiddenRows — derives the set of rows a Data → Filter ("By Item")
 * selection should hide on the grid.
 *
 * The HeaderFilterPopover stores, per column, the list of *allowed* display
 * values (`columnFilters: Map<colIndex, allowedValues[]>`). A row is hidden when
 * — for any filtered column — that row's value in the column is NOT in the
 * allowed list. This mirrors the popover's own value model exactly:
 *   • value key = String(computed_value ?? value)
 *   • blank (null / "") → the sentinel "(Blanks)"
 * A row with no cell at all in a filtered column is treated as blank there.
 *
 * The header row is never hidden — the popover is column-wide (no row-range is
 * passed), so the header's own value appears in the value list and could
 * otherwise be unchecked away. WPS keeps the header pinned above the filter.
 */

import type { Cell } from "@/sheets/types/Cell";
import type { ColumnConditionWire } from "@/sheets/types/FilterState";
import { evalColumnCondition } from "./conditionFilter";

const BLANK = "(Blanks)";

export function computeHiddenRows(
  cells: Cell[],
  columnFilters: Map<number, string[]>,
  headerRow = 1,
  filterRange?: { startRow: number; endRow: number },
  // Per-column "By Condition" filters — evaluated against each row's live value
  // (rl_excel parity), so edits/inserts re-match without re-opening the popover.
  columnConditions?: Map<number, ColumnConditionWire>,
): Set<number> {
  const hidden = new Set<number>();
  const conditions = columnConditions ?? new Map<number, ColumnConditionWire>();
  if (columnFilters.size === 0 && conditions.size === 0) return hidden;

  // allowed values per "By Item" filtered column
  const allowedByCol = new Map<number, Set<string>>();
  for (const [col, vals] of columnFilters) allowedByCol.set(col, new Set(vals));

  // Raw display value for every (row,col) that lives in a filtered column. Item
  // columns compare a "(Blanks)"-normalized key; condition columns evaluate the
  // raw display string (evalColumnCondition handles blank/numeric coercion).
  const filteredCols = new Set<number>([...allowedByCol.keys(), ...conditions.keys()]);
  const rawByRowCol = new Map<string, string>();
  const rowsWithCells = new Set<number>();
  for (const c of cells) {
    rowsWithCells.add(c.row);
    if (!filteredCols.has(c.col)) continue;
    const raw = c.computed_value ?? c.value;
    rawByRowCol.set(`${c.row}:${c.col}`, raw == null ? "" : String(raw));
  }

  for (const row of rowsWithCells) {
    if (row === headerRow) continue;
    // Filter only applies to rows INSIDE the active filter range. A row with
    // content in unrelated columns (e.g. C19 / E21) that has no cell in any
    // filtered column would otherwise be flagged as "blank in column H" and
    // hidden — wiping legitimate data on the sheet. Bound the scan to the
    // user's filter range so the filter touches only that block of rows.
    if (filterRange && (row < filterRange.startRow || row > filterRange.endRow)) {
      continue;
    }
    let hide = false;
    // By Item: value must be in the allowed set.
    for (const [col, allowed] of allowedByCol) {
      const raw = rawByRowCol.get(`${row}:${col}`);
      const key = raw == null || raw === "" ? BLANK : raw;
      if (!allowed.has(key)) {
        hide = true;
        break;
      }
    }
    // By Condition: row value must satisfy the column's condition.
    if (!hide) {
      for (const [col, cond] of conditions) {
        const value = rawByRowCol.get(`${row}:${col}`) ?? "";
        if (!evalColumnCondition(value, cond)) {
          hide = true;
          break;
        }
      }
    }
    if (hide) hidden.add(row);
  }
  return hidden;
}

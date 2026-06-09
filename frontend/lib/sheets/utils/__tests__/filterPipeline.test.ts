/**
 * Filter pipeline — end-to-end correctness of Data → Filter (By Item /
 * By Condition / By Color) WITHOUT the UI.
 *
 * Exercises the SAME functions the popover + grid use:
 *   conditionAllowedValues / colorAllowedValues  (filterPredicates.ts)
 *   computeHiddenRows                            (computeHiddenRows.ts)
 * and asserts which data rows end up hidden — the value that getRowHeight()
 * collapses to 0 on the canvas. A failure here means the filter logic itself
 * is wrong (not a UI/popover-state issue).
 */
import { describe, it, expect } from "vitest";
import { computeHiddenRows } from "../computeHiddenRows";
import {
  conditionAllowedValues,
  colorAllowedValues,
  extractColumnColors,
  NO_FILL,
} from "@/app/(editor)/sheets/[workbookId]/components/HeaderFilterPopover/filterPredicates";
import type { Cell } from "../../types/Cell";

// Region | Sales table (header row 1):
//   row2 North 50 | row3 South 150 | row4 East 200 | row5 West 80
function cell(row: number, col: number, value: Cell["value"], fill?: string): Cell {
  const dt = value == null || value === "" ? "blank" : typeof value === "number" ? "number" : "text";
  return {
    id: row * 100 + col,
    sheet_id: 1,
    row,
    col,
    value,
    formula: null,
    data_type: dt as Cell["data_type"],
    computed_value: value,
    format_id: fill ? 1 : null,
    format: fill ? ({ fill_color: fill } as Cell["format"]) : null,
  };
}

const SALES = 2; // column index for "Sales"
const baseCells: Cell[] = [
  cell(1, 1, "Region"), cell(1, 2, "Sales"),
  cell(2, 1, "North"), cell(2, 2, 50),
  cell(3, 1, "South"), cell(3, 2, 150),
  cell(4, 1, "East"), cell(4, 2, 200),
  cell(5, 1, "West"), cell(5, 2, 80),
];
// The popover's "value universe" for the Sales column (data rows only).
const salesValues = ["50", "150", "200", "80"];

describe("Filter pipeline — By Item", () => {
  it("unchecking a value hides exactly that row; header never hidden", () => {
    // Keep everything except North (50) → allow [150,200,80].
    const filters = new Map<number, string[]>([[SALES, ["150", "200", "80"]]]);
    const hidden = computeHiddenRows(baseCells, filters);
    expect(hidden.has(1)).toBe(false); // header pinned
    expect(hidden.has(2)).toBe(true); // North 50 hidden
    expect([...hidden].sort()).toEqual([2]);
  });

  it("checking all values hides nothing", () => {
    const filters = new Map<number, string[]>([[SALES, salesValues]]);
    expect(computeHiddenRows(baseCells, filters).size).toBe(0);
  });
});

describe("Filter pipeline — By Condition (Greater than 100)", () => {
  it("> 100 keeps 150 & 200, hides 50 & 80", () => {
    const allowed = conditionAllowedValues(salesValues, "gt", "100", "");
    expect(allowed.sort()).toEqual(["150", "200"]);
    const filters = new Map<number, string[]>([[SALES, allowed]]);
    const hidden = computeHiddenRows(baseCells, filters);
    expect([...hidden].sort((a, b) => a - b)).toEqual([2, 5]); // North 50, West 80
    expect(hidden.has(3)).toBe(false); // South 150 visible
    expect(hidden.has(4)).toBe(false); // East 200 visible
  });

  it("between 60 and 160 keeps 80 & 150 only", () => {
    const allowed = conditionAllowedValues(salesValues, "between", "60", "160");
    expect(allowed.sort()).toEqual(["150", "80"]);
    const hidden = computeHiddenRows(baseCells, new Map([[SALES, allowed]]));
    expect([...hidden].sort((a, b) => a - b)).toEqual([2, 4]); // 50, 200 hidden
  });
});

describe("Filter pipeline — By Color (fill)", () => {
  it("selecting the yellow fill keeps only yellow-filled rows", () => {
    // North & East get a yellow fill; South & West none.
    const colored: Cell[] = [
      cell(1, 1, "Region"), cell(1, 2, "Sales"),
      cell(2, 1, "North"), cell(2, 2, 50, "#FFFF00"),
      cell(3, 1, "South"), cell(3, 2, 150),
      cell(4, 1, "East"), cell(4, 2, 200, "#FFFF00"),
      cell(5, 1, "West"), cell(5, 2, 80),
    ];
    const info = extractColumnColors(colored, SALES, { startRow: 2, endRow: 5 }, 1);
    // selected fill = yellow only
    const allowed = colorAllowedValues(info.valuesByFill, new Set(["#ffff00"]));
    expect(allowed.sort()).toEqual(["200", "50"]);
    const hidden = computeHiddenRows(colored, new Map([[SALES, allowed]]));
    expect([...hidden].sort((a, b) => a - b)).toEqual([3, 5]); // South, West (no fill) hidden
  });

  it("selecting no-fill keeps only the uncolored rows", () => {
    const colored: Cell[] = [
      cell(1, 1, "Region"), cell(1, 2, "Sales"),
      cell(2, 1, "North"), cell(2, 2, 50, "#FFFF00"),
      cell(3, 1, "South"), cell(3, 2, 150),
      cell(4, 1, "East"), cell(4, 2, 200, "#FFFF00"),
      cell(5, 1, "West"), cell(5, 2, 80),
    ];
    const info = extractColumnColors(colored, SALES, { startRow: 2, endRow: 5 }, 1);
    const allowed = colorAllowedValues(info.valuesByFill, new Set([NO_FILL]));
    expect(allowed.sort()).toEqual(["150", "80"]);
    const hidden = computeHiddenRows(colored, new Map([[SALES, allowed]]));
    expect([...hidden].sort((a, b) => a - b)).toEqual([2, 4]); // colored rows hidden
  });
});

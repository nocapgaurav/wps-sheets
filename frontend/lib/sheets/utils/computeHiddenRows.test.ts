import { describe, it, expect } from "vitest";
import { computeHiddenRows } from "./computeHiddenRows";
import { evalColumnCondition, conditionIsActive } from "./conditionFilter";
import type { Cell } from "@/sheets/types/Cell";
import type { ColumnConditionWire } from "@/sheets/types/FilterState";

// Minimal Cell factory — only the fields computeHiddenRows reads.
function cell(row: number, col: number, value: Cell["value"]): Cell {
  return {
    row,
    col,
    value,
    computed_value: value,
  } as Cell;
}

// Column A: Name(header), Alice, Bob, Alice, (blank)
const CELLS: Cell[] = [
  cell(1, 1, "Name"),
  cell(2, 1, "Alice"),
  cell(3, 1, "Bob"),
  cell(4, 1, "Alice"),
  cell(5, 1, ""),
  // a second column to test AND across columns
  cell(1, 2, "Region"),
  cell(2, 2, "East"),
  cell(3, 2, "West"),
  cell(4, 2, "East"),
  cell(5, 2, "East"),
];

describe("computeHiddenRows", () => {
  it("returns empty when there are no filters", () => {
    expect(computeHiddenRows(CELLS, new Map()).size).toBe(0);
  });

  it("hides rows whose value is not in the allowed set", () => {
    const hidden = computeHiddenRows(CELLS, new Map([[1, ["Alice"]]]));
    // Bob(3) and blank(5) hidden; header(1) exempt; Alice rows visible.
    expect([...hidden].sort()).toEqual([3, 5]);
  });

  it("never hides the header row even if its value is excluded", () => {
    const hidden = computeHiddenRows(CELLS, new Map([[1, ["Alice"]]]));
    expect(hidden.has(1)).toBe(false);
  });

  it("treats blank cells as the (Blanks) sentinel", () => {
    const hidden = computeHiddenRows(CELLS, new Map([[1, ["Alice", "(Blanks)"]]]));
    // Now the blank row(5) is allowed; only Bob(3) hidden.
    expect([...hidden].sort()).toEqual([3]);
  });

  it("applies AND semantics across multiple filtered columns", () => {
    // Allow Alice in col1 AND East in col2.
    const hidden = computeHiddenRows(
      CELLS,
      new Map([
        [1, ["Alice"]],
        [2, ["East"]],
      ]),
    );
    // row2 Alice/East ✓, row3 Bob/West ✗, row4 Alice/East ✓, row5 blank/East ✗(col1)
    expect([...hidden].sort()).toEqual([3, 5]);
  });

  it("hides a row that is blank in a filtered column it has no cell for", () => {
    const cells: Cell[] = [cell(1, 1, "H"), cell(2, 1, "x"), cell(2, 2, "y")];
    // Filter col 2 to only "y": row2 has y → visible. No other rows have col2.
    const hidden = computeHiddenRows(cells, new Map([[2, ["y"]]]));
    expect(hidden.size).toBe(0);
  });
});

// Column C: Amount(header), 9, 67, 97, 987
const NUM_CELLS: Cell[] = [
  cell(1, 3, "Amount"),
  cell(2, 3, 9),
  cell(3, 3, 67),
  cell(4, 3, 97),
  cell(5, 3, 987),
];

function cond(p: Partial<ColumnConditionWire>): ColumnConditionWire {
  return { op1: "eq", v1a: "", v1b: "", joiner: "and", op2: null, v2a: "", v2b: "", ...p };
}

describe("evalColumnCondition", () => {
  it("matches everything when no clause is fully specified", () => {
    expect(evalColumnCondition("anything", cond({ op1: "gt", v1a: "" }))).toBe(true);
    expect(conditionIsActive(cond({ op1: "gt", v1a: "" }))).toBe(false);
  });

  it("greater-than is numeric", () => {
    const c = cond({ op1: "gt", v1a: "50" });
    expect(evalColumnCondition("67", c)).toBe(true);
    expect(evalColumnCondition("9", c)).toBe(false);
  });

  it("between is inclusive on both ends", () => {
    const c = cond({ op1: "between", v1a: "10", v1b: "100" });
    expect(evalColumnCondition("67", c)).toBe(true);
    expect(evalColumnCondition("97", c)).toBe(true);
    expect(evalColumnCondition("987", c)).toBe(false);
    // between needs BOTH values — a missing second value makes it inactive.
    expect(conditionIsActive(cond({ op1: "between", v1a: "10", v1b: "" }))).toBe(false);
  });

  it("text contains is case-insensitive", () => {
    const c = cond({ op1: "contains", v1a: "li" });
    expect(evalColumnCondition("Alice", c)).toBe(true);
    expect(evalColumnCondition("Bob", c)).toBe(false);
  });

  it("combines two clauses with And / Or", () => {
    const and = cond({ op1: "gt", v1a: "10", joiner: "and", op2: "lt", v2a: "100" });
    expect(evalColumnCondition("67", and)).toBe(true); // 10 < 67 < 100
    expect(evalColumnCondition("987", and)).toBe(false); // not < 100
    const or = cond({ op1: "lt", v1a: "10", joiner: "or", op2: "gt", v2a: "900" });
    expect(evalColumnCondition("9", or)).toBe(true); // < 10
    expect(evalColumnCondition("987", or)).toBe(true); // > 900
    expect(evalColumnCondition("67", or)).toBe(false); // neither
  });
});

describe("computeHiddenRows — By Condition", () => {
  it("hides rows failing a numeric > condition (re-evaluated per row)", () => {
    const conditions = new Map([[3, cond({ op1: "gt", v1a: "50" })]]);
    const hidden = computeHiddenRows(NUM_CELLS, new Map(), 1, undefined, conditions);
    // 9(row2) hidden; 67/97/987 visible; header exempt.
    expect([...hidden].sort()).toEqual([2]);
  });

  it("an empty-value clause filters NOTHING (the Number('')===0 trap)", () => {
    const conditions = new Map([[3, cond({ op1: "gt", v1a: "" })]]);
    const hidden = computeHiddenRows(NUM_CELLS, new Map(), 1, undefined, conditions);
    expect(hidden.size).toBe(0);
  });

  it("combines a By-Item column AND a By-Condition column", () => {
    const cells = [...CELLS, ...NUM_CELLS.filter((c) => c.row <= 5).map((c) => cell(c.row, 3, c.value))];
    const hidden = computeHiddenRows(
      cells,
      new Map([[1, ["Alice", "(Blanks)"]]]), // col1: Alice or blank
      1,
      undefined,
      new Map([[3, cond({ op1: "gte", v1a: "67" })]]), // col3: >= 67
    );
    // row2 Alice/9 → fails col3 ; row3 Bob/67 → fails col1 ; row4 Alice/97 → ✓ ;
    // row5 blank/987 → ✓ (blank allowed, 987>=67)
    expect([...hidden].sort()).toEqual([2, 3]);
  });
});

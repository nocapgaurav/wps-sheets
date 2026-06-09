/**
 * Custom Sort — WPS / Excel parity test.
 *
 * Every expected value below is the CANONICAL result the real WPS Sheets /
 * Excel "Custom Sort" produces. A failure here means our sort diverges from
 * WPS (a real bug), so this doubles as the "compare against original WPS"
 * spec for the ported logic in sortAlgo.ts.
 *
 * Covered WPS rules:
 *   - numeric vs text: numbers always sort BEFORE text (both directions)
 *   - blanks always sort LAST (both directions)
 *   - booleans compare as 0/1
 *   - case-insensitive (default) vs case-sensitive
 *   - multi-level tiebreak (Sort by … Then by …)
 *   - colour sort floats matching cells to Top / Bottom
 *   - formatting (format_id) travels WITH the moved row
 */
import { describe, it, expect } from "vitest";
import {
  compareCellValues,
  buildSortUpdates,
  buildCustomSortUpdates,
  type RangeBounds,
  type CustomSortLevel,
} from "../sortAlgo";
import type { Cell } from "../../types/Cell";

// ── Minimal Cell factory (only the fields the sort reads) ──────────────────
function cell(
  row: number,
  col: number,
  value: string | number | boolean | null,
  opts: { formatId?: number | null; fill?: string; font?: string; formula?: string | null } = {},
): Cell {
  const dataType =
    value == null || value === ""
      ? "blank"
      : typeof value === "number"
        ? "number"
        : typeof value === "boolean"
          ? "boolean"
          : "text";
  return {
    id: row * 1000 + col,
    sheet_id: 1,
    row,
    col,
    value: value as Cell["value"],
    formula: opts.formula ?? null,
    data_type: dataType as Cell["data_type"],
    computed_value: value as Cell["computed_value"],
    format_id: opts.formatId ?? null,
    format:
      opts.fill || opts.font
        ? ({ fill_color: opts.fill ?? null, text_color: opts.font ?? null } as Cell["format"])
        : null,
  } as Cell;
}

/** Read the sorted lines back out of the update payloads as a grid of values. */
function rebuild(
  updates: { row: number; col: number; value: string; format_id: number | null }[],
  _range: RangeBounds,
): { values: Record<string, string>; formatIds: Record<string, number | null> } {
  const values: Record<string, string> = {};
  const formatIds: Record<string, number | null> = {};
  for (const u of updates) {
    values[`${u.row}:${u.col}`] = u.value;
    formatIds[`${u.row}:${u.col}`] = u.format_id;
  }
  return { values, formatIds };
}

const opt = (over: Partial<{ caseSensitive: boolean; byRow: boolean }> = {}) => ({
  caseSensitive: false,
  byRow: false,
  ...over,
});

const lvl = (over: Partial<CustomSortLevel>): CustomSortLevel => ({
  id: "L",
  columnIdx: 1,
  sortOn: "value",
  order: "asc",
  colorValue: "",
  colorPosition: "top",
  ...over,
});

describe("compareCellValues — WPS/Excel rules", () => {
  it("sorts numbers numerically (not lexically)", () => {
    expect(compareCellValues(2, 10, "asc")).toBeLessThan(0); // 2 before 10 (lexical would put 10 first)
    expect(compareCellValues(10, 2, "asc")).toBeGreaterThan(0);
    expect(compareCellValues(2, 10, "desc")).toBeGreaterThan(0);
  });

  it("always puts numbers before text — in BOTH directions", () => {
    expect(compareCellValues(5, "apple", "asc")).toBeLessThan(0);
    expect(compareCellValues(5, "apple", "desc")).toBeLessThan(0); // numbers still lead descending
    expect(compareCellValues("apple", 5, "desc")).toBeGreaterThan(0);
  });

  it("always sorts blanks last — in BOTH directions", () => {
    expect(compareCellValues("", 5, "asc")).toBeGreaterThan(0);
    expect(compareCellValues("", 5, "desc")).toBeGreaterThan(0); // blank stays last descending
    expect(compareCellValues(null, "x", "asc")).toBeGreaterThan(0);
    expect(compareCellValues("", "", "asc")).toBe(0);
  });

  it("compares booleans as FALSE=0, TRUE=1", () => {
    expect(compareCellValues(false, true, "asc")).toBeLessThan(0);
    expect(compareCellValues(true, false, "asc")).toBeGreaterThan(0);
  });

  it("is case-insensitive by default, case-sensitive on request", () => {
    expect(compareCellValues("Apple", "apple", "asc", false)).toBe(0);
    expect(compareCellValues("Apple", "apple", "asc", true)).not.toBe(0);
  });
});

describe("buildSortUpdates — single-level A→Z / Z→A", () => {
  // A=name(text)  B=score(number); row 1 is the header.
  const cells: Cell[] = [
    cell(1, 1, "Name"), cell(1, 2, "Score"),
    cell(2, 1, "Charlie"), cell(2, 2, 30, { formatId: 30 }),
    cell(3, 1, "alice"), cell(3, 2, 10, { formatId: 10 }),
    cell(4, 1, "Bob"), cell(4, 2, 20, { formatId: 20 }),
  ];
  const range: RangeBounds = { startRow: 1, endRow: 4, startCol: 1, endCol: 2 };

  it("sorts data rows by Score ascending, header pinned", () => {
    const { values } = rebuild(buildSortUpdates(cells, range, [{ columnIdx: 2, order: "asc" }], true), range);
    // 10(alice) → row2, 20(Bob) → row3, 30(Charlie) → row4
    expect(values["2:1"]).toBe("alice");
    expect(values["3:1"]).toBe("Bob");
    expect(values["4:1"]).toBe("Charlie");
    expect(values["2:2"]).toBe("10");
  });

  it("moves the cell FORMAT with its row (format_id travels)", () => {
    const { formatIds } = rebuild(buildSortUpdates(cells, range, [{ columnIdx: 2, order: "asc" }], true), range);
    // alice's score cell (format_id 10) lands on row 2
    expect(formatIds["2:2"]).toBe(10);
    expect(formatIds["3:2"]).toBe(20);
    expect(formatIds["4:2"]).toBe(30);
  });
});

describe("buildCustomSortUpdates — multi-level & colour", () => {
  it("multi-level: Sort by Group asc, Then by Score desc", () => {
    // A=group(text) B=score(number)
    const cells: Cell[] = [
      cell(1, 1, "Group"), cell(1, 2, "Score"),
      cell(2, 1, "B"), cell(2, 2, 5),
      cell(3, 1, "A"), cell(3, 2, 1),
      cell(4, 1, "A"), cell(4, 2, 9),
      cell(5, 1, "B"), cell(5, 2, 7),
    ];
    const range: RangeBounds = { startRow: 1, endRow: 5, startCol: 1, endCol: 2 };
    const levels = [
      lvl({ id: "1", columnIdx: 1, order: "asc" }),
      lvl({ id: "2", columnIdx: 2, order: "desc" }),
    ];
    const { values } = rebuild(buildCustomSortUpdates(cells, range, levels, true, opt()), range);
    // A group first (score desc: 9,1) then B group (score desc: 7,5)
    expect([values["2:1"], values["2:2"]]).toEqual(["A", "9"]);
    expect([values["3:1"], values["3:2"]]).toEqual(["A", "1"]);
    expect([values["4:1"], values["4:2"]]).toEqual(["B", "7"]);
    expect([values["5:1"], values["5:2"]]).toEqual(["B", "5"]);
  });

  it("colour sort: matching fill floats to the Top, and its formatting moves", () => {
    // Column A values; column B carries a yellow fill on two rows.
    const Y = "#ffeb3b";
    const cells: Cell[] = [
      cell(1, 1, "Item"), cell(1, 2, "Qty"),
      cell(2, 1, "x"), cell(2, 2, 1),
      cell(3, 1, "y"), cell(3, 2, 2, { fill: Y, formatId: 99 }),
      cell(4, 1, "z"), cell(4, 2, 3),
      cell(5, 1, "w"), cell(5, 2, 4, { fill: Y, formatId: 88 }),
    ];
    const range: RangeBounds = { startRow: 1, endRow: 5, startCol: 1, endCol: 2 };
    const levels = [lvl({ columnIdx: 2, sortOn: "cellColor", colorValue: Y, colorPosition: "top" })];
    const { values, formatIds } = rebuild(buildCustomSortUpdates(cells, range, levels, true, opt()), range);
    // The two yellow rows (y, w) float to the top; their fills travel with them.
    expect([values["2:1"], values["3:1"]].sort()).toEqual(["w", "y"]);
    expect([formatIds["2:2"], formatIds["3:2"]].sort()).toEqual([88, 99]);
    // Non-coloured rows (x, z) drop below.
    expect([values["4:1"], values["5:1"]].sort()).toEqual(["x", "z"]);
  });

  it("numbers-before-text + blanks-last on a single value level", () => {
    const cells: Cell[] = [
      cell(1, 1, "apple"),
      cell(2, 1, ""),
      cell(3, 1, 42),
      cell(4, 1, "banana"),
      cell(5, 1, 7),
    ];
    const range: RangeBounds = { startRow: 1, endRow: 5, startCol: 1, endCol: 1 };
    const levels = [lvl({ columnIdx: 1, order: "asc" })];
    const { values } = rebuild(buildCustomSortUpdates(cells, range, levels, false, opt()), range);
    // Excel/WPS asc: numbers (7, 42) → text (apple, banana) → blank last
    expect(values["1:1"]).toBe("7");
    expect(values["2:1"]).toBe("42");
    expect(values["3:1"]).toBe("apple");
    expect(values["4:1"]).toBe("banana");
    expect(values["5:1"]).toBe("");
  });
});

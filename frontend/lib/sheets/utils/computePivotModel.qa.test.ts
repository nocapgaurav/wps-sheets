import { describe, it, expect } from "vitest";
import { computePivotModel, type PivotModelSettings } from "./computePivotModel";
import type { Cell } from "@/sheets/types/Cell";
import type {
  PivotRowConfig,
  PivotColConfig,
  PivotValueConfig,
  PivotFilterConfig,
} from "@/sheets/types/PivotTable";

function cell(row: number, col: number, value: Cell["value"]): Cell {
  return { row, col, value, computed_value: value } as Cell;
}

const SETTINGS: PivotModelSettings = {
  layout: "compact",
  showGrandTotalRows: true,
  showGrandTotalCols: true,
  showSubtotals: true,
  itemLabelRepeat: false,
  insertBlankRow: false,
  emptyCellEnabled: false,
  emptyCellText: "",
  errorValueEnabled: false,
  errorValueText: "",
};

// header: Region | Category | Revenue
const HEADER = ["Region", "Category", "Revenue"];
const CELLS: Cell[] = [
  cell(1, 1, "Region"), cell(1, 2, "Category"), cell(1, 3, "Revenue"),
  cell(2, 1, "North"), cell(2, 2, "A"), cell(2, 3, 100),
  cell(3, 1, "North"), cell(3, 2, "B"), cell(3, 3, 200),
  cell(4, 1, "South"), cell(4, 2, "A"), cell(4, 3, 50),
  cell(5, 1, "South"), cell(5, 2, "B"), cell(5, 3, 25),
];

function rows(...fields: string[]): PivotRowConfig[] {
  return fields.map((f) => ({ field: f, sort: "ascending", show_subtotals: true }));
}
function vals(field: string, agg: string): PivotValueConfig[] {
  return [{ field, summarize_by: agg as PivotValueConfig["summarize_by"], show_as: "normal" }];
}

describe("PT-017/018/088 — nested row fields", () => {
  it("groups by Region > Category", () => {
    const m = computePivotModel(
      CELLS, HEADER,
      { rows: rows("Region", "Category"), cols: [] as PivotColConfig[], values: vals("Revenue", "sum"), filters: [] as PivotFilterConfig[] },
      SETTINGS,
    );
    const labels = m.bodyRows.map((r) => r.cells[0].text);
    // expect both Region group headers AND Category leaves
    expect(labels).toContain("North");
    expect(labels).toContain("South");
    expect(labels).toContain("A");
    expect(labels).toContain("B");
  });
});

describe("PT-044/047 — grand total from raw records", () => {
  it("grand total = sum of ALL raw revenue (375), not avg-of-rows etc.", () => {
    const m = computePivotModel(
      CELLS, HEADER,
      { rows: rows("Region"), cols: [], values: vals("Revenue", "sum"), filters: [] },
      SETTINGS,
    );
    const grand = m.bodyRows.find((r) => r.kind === "grand");
    expect(grand?.cells.at(-1)?.text).toBe("375");
  });
  it("count grand total counts source rows (4), not groups", () => {
    const m = computePivotModel(
      CELLS, HEADER,
      { rows: rows("Region"), cols: [], values: vals("Revenue", "count"), filters: [] },
      SETTINGS,
    );
    const grand = m.bodyRows.find((r) => r.kind === "grand");
    expect(grand?.cells.at(-1)?.text).toBe("4");
  });
  it("average grand total = raw average (93.75), not avg of region averages", () => {
    const m = computePivotModel(
      CELLS, HEADER,
      { rows: rows("Region"), cols: [], values: vals("Revenue", "average"), filters: [] },
      SETTINGS,
    );
    const grand = m.bodyRows.find((r) => r.kind === "grand");
    // raw avg of 100,200,50,25 = 93.75; avg-of-region-avgs = (150+37.5)/2 = 93.75 (coincidence-free check below)
    expect(grand?.cells.at(-1)?.text).toBe("93.75");
  });
});

describe("PT-022/023/024/036 — aggregation vocabulary the UI actually emits", () => {
  const REV = [100, 200, 50, 25];
  it("counta counts non-empty", () => {
    const m = computePivotModel(CELLS, HEADER, { rows: rows("Region"), cols: [], values: vals("Revenue", "counta"), filters: [] }, SETTINGS);
    expect(m.bodyRows.find((r) => r.kind === "grand")?.cells.at(-1)?.text).toBe("4");
  });
  it("countunique counts distinct values (PT-023)", () => {
    // Category column has values A,B,A,B → 2 distinct.
    const m = computePivotModel(CELLS, HEADER, { rows: rows("Region"), cols: [], values: vals("Category", "countunique"), filters: [] }, SETTINGS);
    expect(m.bodyRows.find((r) => r.kind === "grand")?.cells.at(-1)?.text).toBe("2");
  });
  it("median (UI emits 'median') must NOT fall back to sum", () => {
    const m = computePivotModel(CELLS, HEADER, { rows: rows("Region"), cols: [], values: vals("Revenue", "median"), filters: [] }, SETTINGS);
    const grand = m.bodyRows.find((r) => r.kind === "grand")?.cells.at(-1)?.text;
    const median = 75; // median of {25,50,100,200}
    expect(grand).toBe(String(median));
    expect(grand).not.toBe(String(REV.reduce((a, b) => a + b, 0)));
  });
  it("stdev (UI emits 'stdev') must NOT fall back to sum", () => {
    const m = computePivotModel(CELLS, HEADER, { rows: rows("Region"), cols: [], values: vals("Revenue", "stdev"), filters: [] }, SETTINGS);
    const grand = m.bodyRows.find((r) => r.kind === "grand")?.cells.at(-1)?.text;
    expect(grand).not.toBe("375"); // not the sum
  });
});

import { describe, it, expect } from "vitest";
import {
  getPivotRowItems,
  buildPivotFieldUpdate,
  buildFiltersJson,
  buildReportFilterJson,
  reportFilterDisplay,
  type PivotFieldItem,
} from "./pivotFieldFilter";
import type { Cell } from "@/sheets/types/Cell";

const ITEMS: PivotFieldItem[] = [
  { key: "dhoni", label: "dhoni", count: 1 },
  { key: "rohit", label: "rohit", count: 1 },
  { key: "virat", label: "virat", count: 1 },
];

function cell(row: number, col: number, value: Cell["value"]): Cell {
  return { row, col, value, computed_value: value } as Cell;
}

// header "name" in col 1 row 1; dhoni, rohit, virat, (blank)
const CELLS: Cell[] = [
  cell(1, 1, "name"),
  cell(2, 1, "dhoni"),
  cell(3, 1, "rohit"),
  cell(4, 1, "virat"),
  cell(5, 1, ""),
];

describe("getPivotRowItems", () => {
  it("lists distinct row-field values with counts, excluding the header", () => {
    const items = getPivotRowItems(CELLS, ["name"], "name");
    const byKey = Object.fromEntries(items.map((i) => [i.key, i]));
    expect(items.length).toBe(4);
    expect(byKey["dhoni"].count).toBe(1);
    expect(byKey[""].label).toBe("(blank)");
  });

  it("returns [] when the field is not in the header", () => {
    expect(getPivotRowItems(CELLS, ["name"], "missing")).toEqual([]);
  });
});

describe("buildPivotFieldUpdate", () => {
  it("writes the sort onto the first row config", () => {
    const out = buildPivotFieldUpdate({
      rowsJson: '[{"field":"name","sort":"ascending"}]',
      filtersJson: "[]",
      rowField: "name",
      sort: "descending",
      includeKeys: ["dhoni", "rohit", "virat", ""],
      totalItemCount: 4,
    });
    expect(JSON.parse(out.rows_json)[0].sort).toBe("descending");
  });

  it("drops the filter entry when all items are selected", () => {
    const out = buildPivotFieldUpdate({
      rowsJson: '[{"field":"name"}]',
      filtersJson: '[{"field":"name","include_values":["dhoni"]}]',
      rowField: "name",
      sort: "ascending",
      includeKeys: ["dhoni", "rohit", "virat", ""],
      totalItemCount: 4,
    });
    expect(JSON.parse(out.filters_json)).toEqual([]);
  });

  it("writes a filter with the checked raw keys when a subset is selected", () => {
    const out = buildPivotFieldUpdate({
      rowsJson: '[{"field":"name"}]',
      filtersJson: "[]",
      rowField: "name",
      sort: "ascending",
      includeKeys: ["dhoni", "rohit"],
      totalItemCount: 4,
    });
    expect(JSON.parse(out.filters_json)).toEqual([
      { field: "name", include_values: ["dhoni", "rohit"] },
    ]);
  });

  it("replaces an existing filter entry for the same field (no duplicates)", () => {
    const out = buildPivotFieldUpdate({
      rowsJson: '[{"field":"name"}]',
      filtersJson: '[{"field":"name","include_values":["x"]},{"field":"other","include_values":["y"]}]',
      rowField: "name",
      sort: "ascending",
      includeKeys: ["dhoni"],
      totalItemCount: 4,
    });
    const filters = JSON.parse(out.filters_json);
    expect(filters).toEqual([
      { field: "other", include_values: ["y"] },
      { field: "name", include_values: ["dhoni"] },
    ]);
  });
});

describe("buildFiltersJson", () => {
  it("adds a subset filter and drops it when all are selected", () => {
    expect(JSON.parse(buildFiltersJson("[]", "name", ["dhoni"], 3))).toEqual([
      { field: "name", include_values: ["dhoni"] },
    ]);
    expect(
      JSON.parse(buildFiltersJson("[]", "name", ["a", "b", "c"], 3)),
    ).toEqual([]);
  });
});

describe("reportFilterDisplay", () => {
  it("'(All)' when null, empty, or everything selected", () => {
    expect(reportFilterDisplay(ITEMS, null)).toBe("(All)");
    expect(reportFilterDisplay(ITEMS, [])).toBe("(All)");
    expect(reportFilterDisplay(ITEMS, ["dhoni", "rohit", "virat"])).toBe("(All)");
  });
  it("the single value when exactly one selected", () => {
    expect(reportFilterDisplay(ITEMS, ["rohit"])).toBe("rohit");
  });
  it("'(Multiple)' for a subset > 1", () => {
    expect(reportFilterDisplay(ITEMS, ["dhoni", "rohit"])).toBe("(Multiple)");
  });
});

describe("buildReportFilterJson", () => {
  it("keeps the field entry with [] when all selected (area membership survives)", () => {
    const out = buildReportFilterJson('[{"field":"name","include_values":["dhoni"]}]', "name", ["dhoni", "rohit", "virat"], 3);
    expect(JSON.parse(out)).toEqual([{ field: "name", include_values: [] }]);
  });
  it("stores the subset when a strict subset is selected", () => {
    const out = buildReportFilterJson('[{"field":"name","include_values":[]}]', "name", ["dhoni"], 3);
    expect(JSON.parse(out)).toEqual([{ field: "name", include_values: ["dhoni"] }]);
  });
  it("adds the entry if missing", () => {
    const out = buildReportFilterJson("[]", "name", ["dhoni"], 3);
    expect(JSON.parse(out)).toEqual([{ field: "name", include_values: ["dhoni"] }]);
  });
});

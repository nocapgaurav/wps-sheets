/**
 * Regression tests for formula bugs found in the WPS-parity deep audit.
 * Each asserts the Excel/WPS-correct result; they were RED before the fix.
 */
import { describe, it, expect } from "vitest";
import { evaluateFormula } from "../index";
import { FormulaResult, FormulaValue } from "../types";

type GridData = Record<string, FormulaValue>;
function makeGrid(data: GridData): (row: number, col: number) => FormulaValue {
  return (row, col) => data[`${String.fromCharCode(65 + col)}${row + 1}`] ?? null;
}
function ev(formula: string, data: GridData = {}): FormulaResult {
  return evaluateFormula(formula, makeGrid(data));
}

describe("BUGFIX: TEXT percent format must not double the % sign", () => {
  it('=TEXT(0.5,"0%") → "50%"', () => expect(ev('=TEXT(0.5,"0%")')).toBe("50%"));
  it('=TEXT(0.5,"0.00%") → "50.00%"', () => expect(ev('=TEXT(0.5,"0.00%")')).toBe("50.00%"));
  it('=TEXT(0.1234,"0.0%") → "12.3%"', () => expect(ev('=TEXT(0.1234,"0.0%")')).toBe("12.3%"));
  // non-percent codes must keep working
  it('=TEXT(1234.5,"#,##0.00") → "1,234.50"', () =>
    expect(ev('=TEXT(1234.5,"#,##0.00")')).toBe("1,234.50"));
});

describe("BUGFIX: SUBSTITUTE with empty old_text returns text unchanged", () => {
  it('=SUBSTITUTE("Hello","","X") → "Hello"', () =>
    expect(ev('=SUBSTITUTE("Hello","","X")')).toBe("Hello"));
  it("normal substitute still works", () =>
    expect(ev('=SUBSTITUTE("a-b-c","-","+")')).toBe("a+b+c"));
  it("instance_num still works", () =>
    expect(ev('=SUBSTITUTE("a-b-c","-","+",2)')).toBe("a-b+c"));
});

describe("BUGFIX: aggregates ignore non-numeric text (Number, not parseFloat)", () => {
  const g = { A1: 5, A2: "10abc", A3: 3 };
  it("AVERAGE ignores text → 4", () => expect(ev("=AVERAGE(A1:A3)", g)).toBe(4));
  it("MAX ignores text → 5", () => expect(ev("=MAX(A1:A3)", g)).toBe(5));
  it("MIN ignores text → 3", () => expect(ev("=MIN(A1:A3)", g)).toBe(3));
  it("COUNT ignores text → 2", () => expect(ev("=COUNT(A1:A3)", g)).toBe(2));
  it("PRODUCT ignores text → 15", () => expect(ev("=PRODUCT(A1:A3)", g)).toBe(15));
  // pure-numeric strings still parse where Excel coerces them as direct args
  it("MAX of clean numbers unaffected", () => expect(ev("=MAX(A1:A3)", { A1: 1, A2: 9, A3: 4 })).toBe(9));
});

describe("BUGFIX: XLOOKUP/XMATCH next-smaller/larger work on UNSORTED data", () => {
  // values unsorted; looking for 5 with match_mode -1 (exact or next smaller) → 4
  const g = { A1: 3, A2: 1, A3: 7, A4: 4, B1: "a", B2: "b", B3: "c", B4: "d" };
  it("XLOOKUP next-smaller on unsorted → d", () =>
    expect(ev("=XLOOKUP(5,A1:A4,B1:B4,,-1)", g)).toBe("d"));
  it("XLOOKUP next-larger on unsorted → c (7)", () =>
    expect(ev("=XLOOKUP(5,A1:A4,B1:B4,,1)", g)).toBe("c"));
  it("XMATCH next-smaller on unsorted → position 4", () =>
    expect(ev("=XMATCH(5,A1:A4,-1)", g)).toBe(4));
});

describe("BUGFIX: HLOOKUP empty matched cell returns 0 (parity with VLOOKUP)", () => {
  // row1 headers a,b,c ; row2 values 1,(empty),3
  const g = { A1: "a", B1: "b", C1: "c", A2: 1, C2: 3 };
  it('HLOOKUP("b") empty → 0', () => expect(ev('=HLOOKUP("b",A1:C2,2,FALSE)', g)).toBe(0));
});

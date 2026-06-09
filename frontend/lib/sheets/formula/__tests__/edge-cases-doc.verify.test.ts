/**
 * Conformance test for FORMULA_EDGE_CASES.md — runs every deterministic example
 * from the doc through the real engine and asserts the documented WPS-expected
 * output. Keeps the doc honest: if an example or the engine drifts, this fails.
 */
import { describe, it, expect } from "vitest";
import { evaluateFormula, formatFormulaValue } from "../index";
import type { FormulaValue, FormulaResult } from "../types";
import { isFormulaError, isFormulaMatrix } from "../types";

type GridData = Record<string, FormulaValue>;
function makeGrid(data: GridData) {
  return (row: number, col: number): FormulaValue => {
    const colLetter = String.fromCharCode(65 + col);
    const key = `${colLetter}${row + 1}`;
    return data[key] ?? null;
  };
}

// Shared sample table from the doc (A1:C6). B3 blank, B5 text "N/A".
const SAMPLE: GridData = {
  A1: "Name", B1: "Score", C1: "Dept",
  A2: "Alice", B2: 85, C2: "Sales",
  A3: "Bob", C3: "Sales",
  A4: "Carol", B4: 72, C4: "Ops",
  A5: "Dave", B5: "N/A", C5: "Ops",
  A6: "Eve", B6: 90, C6: "Sales",
};

// Context cell sits FAR outside the sample data (AZ501) so no example range
// includes the "current cell" (which would trigger the self-reference guard).
function ev(formula: string, data: GridData = SAMPLE): FormulaResult {
  return evaluateFormula(formula, makeGrid(data), { currentRow: 500, currentCol: 51 });
}
/** Display string (what the user sees) for scalar results. */
function disp(formula: string, data: GridData = SAMPLE): string {
  return formatFormulaValue(ev(formula, data));
}
function errType(formula: string, data: GridData = SAMPLE): string | null {
  const r = ev(formula, data);
  return isFormulaError(r) ? r.type : null;
}

// Each tuple: [formula, expectedDisplay]. Strings compared via formatFormulaValue.
const CASES: Array<[string, string]> = [
  // ── Math ──
  ["=SUM(B2:B6)", "247"],
  ['=SUM("3", 2)', "5"],
  ["=SUM(TRUE, 2)", "3"],
  ["=SUM(D2:D6)", "0"],
  ["=SUM(10, -3, -2)", "5"],
  ["=AVERAGE(B2:B6)", "82.33333333"],
  ["=AVERAGE(0, 10)", "5"],
  ['=AVERAGE("5", 5)', "5"],
  ["=MAX(B2:B6)", "90"],
  ["=MAX(D2:D6)", "0"],
  ["=MIN(-5, -1, -9)", "-9"],
  ["=COUNT(B2:B6)", "3"],
  ["=COUNTA(B2:B6)", "4"],
  ["=COUNTBLANK(B2:B6)", "1"],
  ["=ROUND(2.5, 0)", "3"],
  ["=ROUND(-2.5, 0)", "-3"],
  ["=ROUND(1234, -2)", "1200"],
  ["=ROUND(1.005, 2)", "1"],
  ["=ROUNDUP(1.001, 0)", "2"],
  ["=ROUNDDOWN(1.999, 0)", "1"],
  ["=INT(-2.5)", "-3"],
  ["=TRUNC(-2.5)", "-2"],
  ["=TRUNC(3.14159, 2)", "3.14"],
  ["=MOD(-3, 2)", "1"],
  ["=MOD(3, -2)", "-1"],
  ["=QUOTIENT(7, 2)", "3"],
  ["=ABS(-7)", "7"],
  ["=POWER(8, 1/3)", "2"],
  ["=2^10", "1024"],
  ["=0^0", "1"],
  ["=CEILING(23, 5)", "25"],
  ["=FLOOR(23, 5)", "20"],
  ["=FLOOR(-2.5, 1)", "-3"],
  ["=CEILING(5, 0)", "0"],
  ['=SUMIF(C2:C6, "Sales", B2:B6)', "175"],
  ['=SUMIF(B2:B6, ">80")', "175"],
  ['=SUMIF(A2:A6, "A*", B2:B6)', "85"],
  ['=SUMIF(B2:B6, ">=72")', "247"],
  ['=SUMIFS(B2:B6, C2:C6, "Ops")', "72"],
  ['=SUMIF(C2:C6, "HR", B2:B6)', "0"],
  ["=SUMPRODUCT({1,2,3}, {4,5,6})", "32"],
  ['=SUMPRODUCT((C2:C6="Sales")*1)', "3"],
  // ── Logical ──
  ['=IF(B2>80, "Pass", "Fail")', "Pass"],
  ['=IF(1>2, "yes")', "FALSE"],
  ['=IF(B3="", "missing", B3)', "missing"],
  ['=IF(B2>=90,"A",IF(B2>=80,"B","C"))', "B"],
  ['=IF(B3, "y", "n")', "n"],
  ['=IFERROR(1/0, "n/a")', "n/a"],
  ['=IFERROR(10, "x")', "10"],
  ['=AND(B2>50, C2="Sales")', "TRUE"],
  ['=OR(B4>80, C4="Sales")', "FALSE"],
  ["=NOT(ISBLANK(B3))", "FALSE"],
  ["=XOR(TRUE, TRUE, TRUE)", "TRUE"],
  ['=AND("TRUE", 1)', "TRUE"],
  ['=IFS(B2>=90,"A", B2>=80,"B", TRUE,"C")', "B"],
  ['=SWITCH(C2,"Sales","S","Ops","O","?")', "S"],
  // ── Text ──
  ['=A2 & " - " & C2', "Alice - Sales"],
  ["=CONCAT(A2:A4)", "AliceBobCarol"],
  ['=TEXTJOIN(", ", TRUE, A2:A6)', "Alice, Bob, Carol, Dave, Eve"],
  ['=TEXTJOIN("-", FALSE, "a", "", "b")', "a--b"],
  ['=B2 & "%"', "85%"],
  ['=LEFT("Hi", 10)', "Hi"],
  ['=LEFT("Hi", 0)', ""],
  ['=MID("Hello", 10, 3)', ""],
  ['=LEFT("Hello")', "H"],
  ['=LEN("a b ")', "4"],
  ['=TRIM("a    b")', "a b"],
  ['=TRIM("  hi  ")', "hi"],
  ["=PROPER(\"john o'neil\")", "John O'Neil"],
  ["=UPPER(123)", "123"],
  ['=FIND("a", "Banana")', "2"],
  ['=SEARCH("A", "banana")', "2"],
  ['=SEARCH("b?n", "banana")', "1"],
  ['=FIND("a", "Banana", 3)', "4"],
  ['=SUBSTITUTE("a-a-a", "-", "+")', "a+a+a"],
  ['=SUBSTITUTE("a-a-a", "-", "+", 2)', "a-a+a"],
  ['=SUBSTITUTE("Aa", "a", "x")', "Ax"],
  ['=REPLACE("2024", 3, 2, "99")', "2099"],
  ['=REPT("=", 5)', "====="],
  ['=TEXT(1234.5, "#,##0.00")', "1,234.50"],
  ['=TEXT(0.0825, "0.0%")', "8.3%"],
  ['=TEXT(7, "000")', "007"],
  ['=TEXT(5,"0")+1', "6"],
  ['=VALUE("1,200")', "1200"],
  ['=VALUE("50%")', "0.5"],
  ['=NUMBERVALUE("1.234,56", ",", ".")', "1234.56"],
  ['=EXACT("abc","ABC")', "FALSE"],
  ["=CHAR(65)", "A"],
  ['=CODE("A")', "65"],
  // ── Lookup ──
  ['=VLOOKUP("Carol", A2:B6, 2, FALSE)', "72"],
  ['=VLOOKUP("alice", A2:B6, 2, FALSE)', "85"],
  ['=XLOOKUP("Carol", A2:A6, B2:B6)', "72"],
  ['=XLOOKUP("Zoe", A2:A6, B2:B6, "n/a")', "n/a"],
  ['=MATCH("Carol", A2:A6, 0)', "3"],
  ["=INDEX(A2:A6, MATCH(72, B2:B6, 0))", "Carol"],
  ['=CHOOSE(2, "a", "b", "c")', "b"],
  ["=ROW(A5)", "5"],
  ["=ROWS(A2:A6)", "5"],
  ['=INDIRECT("B" & 2)', "85"],
  ["=OFFSET(A1, 1, 1)", "85"],
  // ── Date (numeric returns) ──
  ["=DATEDIF(DATE(2020,1,1), DATE(2024,3,9), \"Y\")", "4"],
  ["=DATEDIF(DATE(2024,1,15), DATE(2024,3,9), \"M\")", "1"],
  ["=DATEDIF(DATE(2024,1,1), DATE(2024,3,9), \"D\")", "68"],
  ["=DAYS(DATE(2024,3,9), DATE(2024,1,1))", "68"],
  ["=NETWORKDAYS(DATE(2024,3,4), DATE(2024,3,8))", "5"],
  ["=NETWORKDAYS(DATE(2024,3,8), DATE(2024,3,11))", "2"],
  ['=TEXT(DATE(2024,13,1),"yyyy-mm-dd")', "2025-01-01"],
  ['=TEXT(DATE(2024,3,0),"yyyy-mm-dd")', "2024-02-29"],
  ['=TEXT(DATE(2024,-1,15),"yyyy-mm-dd")', "2023-11-15"],
  ['=TEXT(DATE(24,1,1),"yyyy-mm-dd")', "1924-01-01"],
  ["=MONTH(DATE(2024,3,9))", "3"],
  ["=WEEKDAY(DATE(2024,3,9))", "7"],
  ["=WEEKDAY(DATE(2024,3,9), 2)", "6"],
  ['=TEXT(EDATE(DATE(2024,1,31), 1),"yyyy-mm-dd")', "2024-02-29"],
  ['=TEXT(EDATE(DATE(2024,3,15), -2),"yyyy-mm-dd")', "2024-01-15"],
  ['=TEXT(EOMONTH(DATE(2024,2,10), 0),"yyyy-mm-dd")', "2024-02-29"],
  ['=TEXT(WORKDAY(DATE(2024,3,8), 1),"yyyy-mm-dd")', "2024-03-11"],
  ["=TIME(14, 30, 0)", "0.6041666667"],
  // ── Statistical ──
  ['=COUNTIF(C2:C6, "Sales")', "3"],
  ['=COUNTIF(B2:B6, ">=80")', "2"],
  ['=COUNTIF(A2:A6, "*e")', "3"],
  ['=COUNTIF(B2:B6, "<>")', "4"],
  ['=COUNTIF(A2:A6, "~*")', "0"],
  ['=COUNTIFS(C2:C6,"Sales", B2:B6,">80")', "2"],
  ['=AVERAGEIF(C2:C6, "Sales", B2:B6)', "87.5"],
  ['=MAXIFS(B2:B6, C2:C6, "Ops")', "72"],
  ['=MINIFS(B2:B6, C2:C6, "HR")', "0"],
  ["=MEDIAN(B2:B6)", "85"],
  ["=MEDIAN(1,2,3,4)", "2.5"],
  ["=MODE.SNGL(1,2,2,3)", "2"],
  ["=LARGE(B2:B6, 2)", "85"],
  ["=SMALL(B2:B6, 1)", "72"],
  ["=RANK.EQ(85, B2:B6)", "2"],
  ["=STDEV.P(2,4,4,4,5,5,7,9)", "2"],
  // ── Information ──
  ["=ISBLANK(B3)", "TRUE"],
  ["=ISNUMBER(B5)", "FALSE"],
  ["=ISTEXT(B5)", "TRUE"],
  ["=ISERROR(1/0)", "TRUE"],
  ["=ISNA(NA())", "TRUE"],
  ["=ISERR(NA())", "FALSE"],
  ["=ISEVEN(3)", "FALSE"],
  ["=N(TRUE)", "1"],
  // ── Financial (rounded display checks done separately) ──
];

// Error-returning cases: [formula, expectedErrorSentinel]
const ERROR_CASES: Array<[string, string]> = [
  ['=SUM("abc", 2)', "#VALUE!"],
  ["=AVERAGE(D2:D6)", "#DIV/0!"],
  ["=MOD(5, 0)", "#DIV/0!"],
  ["=SQRT(-4)", "#NUM!"],
  ['=SUMPRODUCT(A2:A6, B2:B3)', "#VALUE!"],
  ['=IFS(B4>=90,"A")', "#N/A"],
  ["=SWITCH(99,1,\"a\",2,\"b\")", "#N/A"],
  ['=MID("Hello", 0, 2)', "#VALUE!"],
  ['=FIND("z", "Banana")', "#VALUE!"],
  ['=REPT("x", -1)', "#VALUE!"],
  ['=VALUE("abc")', "#VALUE!"],
  ["=CHAR(0)", "#VALUE!"],
  ['=VLOOKUP("Zoe", A2:B6, 2, FALSE)', "#N/A"],
  ['=VLOOKUP("Bob", A2:B6, 3, FALSE)', "#REF!"],
  ['=MATCH("Zoe", A2:A6, 0)', "#N/A"],
  ["=INDEX(A2:A6, 99)", "#REF!"],
  ['=CHOOSE(4, "a", "b")', "#VALUE!"],
  ["=DATEDIF(DATE(2024,3,9), DATE(2024,1,1), \"D\")", "#NUM!"],
  ["=MODE.SNGL(1,2,3)", "#N/A"],
  ["=LARGE(B2:B6, 10)", "#NUM!"],
  ["=STDEV.S(5)", "#DIV/0!"],
];

describe("FORMULA_EDGE_CASES.md — value cases", () => {
  for (const [formula, expected] of CASES) {
    it(`${formula} => ${expected || "(empty)"}`, () => {
      expect(disp(formula)).toBe(expected);
    });
  }
});

describe("FORMULA_EDGE_CASES.md — error cases", () => {
  for (const [formula, expected] of ERROR_CASES) {
    it(`${formula} => #${expected}`, () => {
      expect(errType(formula)).toBe(expected);
    });
  }
});

// Array / spill cases — check the resolved matrix top-left or contents.
describe("FORMULA_EDGE_CASES.md — array cases", () => {
  it("UNIQUE(C2:C6) first two = Sales, Ops", () => {
    const r = ev("=UNIQUE(C2:C6)");
    expect(isFormulaMatrix(r)).toBe(true);
    if (isFormulaMatrix(r)) {
      expect(r.values[0][0]).toBe("Sales");
      expect(r.values[1][0]).toBe("Ops");
    }
  });
  it('FILTER(A2:A6, C2:C6="Sales") = Alice,Bob,Eve', () => {
    const r = ev('=FILTER(A2:A6, C2:C6="Sales")');
    expect(isFormulaMatrix(r)).toBe(true);
    if (isFormulaMatrix(r)) {
      const flat = r.values.flat();
      expect(flat).toEqual(["Alice", "Bob", "Eve"]);
    }
  });
  it("SORT(B2:B6,1,-1) — Excel type order: text before numbers desc", () => {
    const r = ev("=SORT(B2:B6, 1, -1)");
    // Excel orders numbers < text; descending => text "N/A" first, then 90,85,72.
    if (isFormulaMatrix(r)) {
      const flat = r.values.flat();
      expect(flat.slice(0, 4)).toEqual(["N/A", 90, 85, 72]);
    }
  });
});

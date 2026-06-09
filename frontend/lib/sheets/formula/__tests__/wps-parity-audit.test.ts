/**
 * WPS / Excel parity AUDIT — asserts the canonical Excel result for known
 * formula edge cases. A FAILURE here means our engine diverges from WPS/Excel
 * for that case (a real bug to fix), not a flaky test. Diagnostic suite.
 */
import { describe, it, expect } from "vitest";
import { evaluateFormula } from "../index";
import {
  FormulaResult,
  FormulaValue,
  FormulaErrorType,
  isFormulaError,
} from "../types";

type GridData = Record<string, FormulaValue>;
function makeGrid(data: GridData): (row: number, col: number) => FormulaValue {
  return (row, col) => {
    const col0 = String.fromCharCode(65 + col);
    return data[`${col0}${row + 1}`] ?? null;
  };
}
function ev(formula: string, data: GridData = {}): FormulaResult {
  return evaluateFormula(formula, makeGrid(data));
}
function errType(r: FormulaResult): string | null {
  return isFormulaError(r) ? r.type : null;
}

describe("WPS parity — error generation", () => {
  it("=1/0 → #DIV/0!", () => expect(errType(ev("=1/0"))).toBe(FormulaErrorType.DIV_ZERO));
  it('="abc"+1 → #VALUE!', () => expect(errType(ev('="abc"+1'))).toBe(FormulaErrorType.VALUE));
  it("=NOTAFUNC(1) → #NAME?", () => expect(errType(ev("=NOTAFUNC(1)"))).toBe(FormulaErrorType.NAME));
  it("=SQRT(-1) → #NUM!", () => expect(errType(ev("=SQRT(-1)"))).toBe(FormulaErrorType.NUM));
  it("=VLOOKUP(\"zz\",A1:B2,2,FALSE) no match → #N/A", () =>
    expect(errType(ev('=VLOOKUP("zz",A1:B2,2,FALSE)', { A1: "a", B1: 1 }))).toBe(FormulaErrorType.NA));
});

describe("WPS parity — error propagation & trapping", () => {
  it("error flows through arithmetic: =B1*2, B1=#DIV/0!", () =>
    expect(errType(ev("=A1/0*2"))).toBe(FormulaErrorType.DIV_ZERO));
  it("=IFERROR(1/0,\"x\") → x", () => expect(ev('=IFERROR(1/0,"x")')).toBe("x"));
  it("=ISERROR(1/0) → TRUE", () => expect(ev("=ISERROR(1/0)")).toBe(true));
  it("=ISERROR(5) → FALSE", () => expect(ev("=ISERROR(5)")).toBe(false));
});

describe("WPS parity — empty cells & coercion", () => {
  it("empty + 1 → 1", () => expect(ev("=A1+1", {})).toBe(1));
  it('empty & "x" → "x"', () => expect(ev('=A1&"x"', {})).toBe("x"));
  it("empty = 0 → TRUE", () => expect(ev("=A1=0", {})).toBe(true));
  it("SUM ignores text in range", () => expect(ev("=SUM(A1:A3)", { A1: 1, A2: "x", A3: 2 })).toBe(3));
  it("COUNT counts only numbers", () =>
    expect(ev("=COUNT(A1:A3)", { A1: 1, A2: "x", A3: 2 })).toBe(2));
  it("COUNTA counts non-blank", () =>
    expect(ev("=COUNTA(A1:A3)", { A1: 1, A2: "x", A3: 2 })).toBe(3));
  it("TRUE+TRUE → 2", () => expect(ev("=TRUE+TRUE")).toBe(2));
});

describe("WPS parity — operators & precedence", () => {
  it("=-2^2 → 4 (unary minus binds tighter than ^)", () => expect(ev("=-2^2")).toBe(4));
  it("=2^3^2 → 64 (Excel ^ is LEFT-associative: (2^3)^2) — engine matches", () =>
    expect(ev("=2^3^2")).toBe(64));
  it("=50% → 0.5", () => expect(ev("=50%")).toBe(0.5));
  it("=200*5% → 10", () => expect(ev("=200*5%")).toBe(10));
  it('=1&2 → "12"', () => expect(ev("=1&2")).toBe("12"));
  it("spaces tolerated: = 1 +  2 → 3", () => expect(ev("= 1 +  2 ")).toBe(3));
});

describe("WPS parity — references", () => {
  it("whole-column SUM(A:A)", () => expect(ev("=SUM(A:A)", { A1: 1, A2: 2, A3: 3 })).toBe(6));
  it("reversed range SUM(A3:A1) normalizes", () =>
    expect(ev("=SUM(A3:A1)", { A1: 1, A2: 2, A3: 3 })).toBe(6));
});

describe("WPS parity — lookup & conditional", () => {
  it("VLOOKUP exact match", () =>
    expect(ev('=VLOOKUP("b",A1:B3,2,FALSE)', { A1: "a", B1: 1, A2: "b", B2: 2, A3: "c", B3: 3 })).toBe(2));
  it("INDEX/MATCH", () =>
    expect(ev('=INDEX(B1:B3,MATCH("c",A1:A3,0))', { A1: "a", B1: 1, A2: "b", B2: 2, A3: "c", B3: 3 })).toBe(3));
  it("SUMIF >10", () => expect(ev('=SUMIF(A1:A3,">10")', { A1: 5, A2: 20, A3: 30 })).toBe(50));
  it('COUNTIF wildcard "a*"', () =>
    expect(ev('=COUNTIF(A1:A3,"a*")', { A1: "apple", A2: "banana", A3: "avocado" })).toBe(2));
});

describe("WPS parity — numeric precision & rounding", () => {
  it("ROUND(2.5,0) → 3 (round half away from zero)", () => expect(ev("=ROUND(2.5,0)")).toBe(3));
  it("ROUND(-2.5,0) → -3", () => expect(ev("=ROUND(-2.5,0)")).toBe(-3));
  it("0.1+0.2 ≈ 0.3 numerically", () => expect(ev("=0.1+0.2") as number).toBeCloseTo(0.3, 10));
  it("10^309 overflow → #NUM!", () => expect(errType(ev("=10^309"))).toBe(FormulaErrorType.NUM));
});

describe("FIXED — IEEE-754 cleaned to 15 sig figs (Excel parity)", () => {
  // Excel rounds calculation results to 15 significant digits, so 0.1+0.2 is
  // exactly 0.3 and =(0.1+0.2)=0.3 → TRUE. Now matched by the evaluator.
  it("=(0.1+0.2)=0.3 → TRUE", () => expect(ev("=(0.1+0.2)=0.3")).toBe(true));
  it("=0.1+0.2 → 0.3 exactly", () => expect(ev("=0.1+0.2")).toBe(0.3));
  it('=(0.1+0.2)&"" → "0.3" (no float artifact in concat)', () =>
    expect(ev('=(0.1+0.2)&""')).toBe("0.3"));
  it("=0.3-0.2 → 0.1", () => expect(ev("=0.3-0.2")).toBe(0.1));
});

describe("WPS parity — text functions", () => {
  it('LEN("") → 0', () => expect(ev('=LEN("")')).toBe(0));
  it('MID("abc",5,2) → "" (start past end)', () => expect(ev('=MID("abc",5,2)')).toBe(""));
  it('LEFT("abc",-1) → #VALUE!', () => expect(errType(ev('=LEFT("abc",-1)'))).toBe(FormulaErrorType.VALUE));
  it('TRIM("  a  b  ") → "a b"', () => expect(ev('=TRIM("  a  b  ")')).toBe("a b"));
});

describe("WPS parity — dates", () => {
  it("DATE(2023,2,29) rolls to Mar 1 (serial of 2023-03-01)", () =>
    expect(ev("=DATE(2023,2,29)")).toBe(ev("=DATE(2023,3,1)")));
  it("DATE(2024,2,29) valid leap day differs from Mar 1", () =>
    expect(ev("=DATE(2024,2,29)")).not.toBe(ev("=DATE(2024,3,1)")));
});

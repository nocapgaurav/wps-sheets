/** Wave 1 bugfixes: stat / logical / information / engineering (deep audit). */
import { describe, it, expect } from "vitest";
import { evaluateFormula } from "../index";
import { FormulaResult, FormulaValue, FormulaErrorType, isFormulaError } from "../types";

type GridData = Record<string, FormulaValue>;
function makeGrid(d: GridData) {
  return (r: number, c: number): FormulaValue => d[`${String.fromCharCode(65 + c)}${r + 1}`] ?? null;
}
function ev(f: string, d: GridData = {}): FormulaResult {
  return evaluateFormula(f, makeGrid(d));
}
function errType(r: FormulaResult) { return isFormulaError(r) ? r.type : null; }

describe("W1 GAMMA of negative non-integer (reflection)", () => {
  it("GAMMA(-0.5) ≈ -3.5449077", () => expect(ev("=GAMMA(-0.5)") as number).toBeCloseTo(-3.5449077, 5));
  it("GAMMA(0.5) ≈ 1.7724539 still works", () => expect(ev("=GAMMA(0.5)") as number).toBeCloseTo(1.7724539, 5));
  it("GAMMA(-1) → #NUM! (negative integer)", () => expect(errType(ev("=GAMMA(-1)"))).toBe(FormulaErrorType.NUM));
});

describe("W1 BITLSHIFT exact above 2^53 (no Math.pow precision loss)", () => {
  it("BITLSHIFT(1,50) = 1125899906842624", () => expect(ev("=BITLSHIFT(1,50)")).toBe(1125899906842624));
  it("BITAND still works", () => expect(ev("=BITAND(12,10)")).toBe(8));
});

describe("W1 MODE.SNGL returns first-occurring mode on ties", () => {
  it("MODE.SNGL(3,3,2,2) → 3", () => expect(ev("=MODE.SNGL(3,3,2,2)")).toBe(3));
});

describe("W1 COUNTIF <>num counts non-numeric text", () => {
  const g = { A1: 1, A2: 5, A3: "apple", A4: 10 };
  it('COUNTIF("<>5") → 3', () => expect(ev('=COUNTIF(A1:A4,"<>5")', g)).toBe(3));
});

describe("W1 wildcards honored for = and <> criteria", () => {
  const g = { A1: "apple", A2: "banana", A3: "apricot" };
  it('COUNTIF("=a*") → 2', () => expect(ev('=COUNTIF(A1:A3,"=a*")', g)).toBe(2));
  it('COUNTIF("<>a*") → 1', () => expect(ev('=COUNTIF(A1:A3,"<>a*")', g)).toBe(1));
});

describe("W1 AVERAGEA treats text as 0", () => {
  const g = { A1: 4, A2: "five", A3: 8 };
  it("AVERAGEA counts text as 0 → 4", () => expect(ev("=AVERAGEA(A1:A3)", g)).toBe(4));
});

describe("W1 AND coercion (project keeps text-ignored behavior)", () => {
  it("AND(TRUE,1) → TRUE", () => expect(ev("=AND(TRUE,1)")).toBe(true));
  it('AND(TRUE,"TRUE") → TRUE (boolean text coerced)', () => expect(ev('=AND(TRUE,"TRUE")')).toBe(true));
});

describe("W1 TIME net-negative → #NUM!", () => {
  it("TIME(0,-1,0) → #NUM!", () => expect(errType(ev("=TIME(0,-1,0)"))).toBe(FormulaErrorType.NUM));
  it("TIME(2,-30,0) net-positive still works (1:30)", () =>
    expect(ev("=TIME(2,-30,0)") as number).toBeCloseTo(0.0625, 6));
});

describe("W1 PPMT type=1 amortization invariant (sum = -pv)", () => {
  it("sum PPMT type=1 over 12 periods = -10000", () => {
    let sum = 0;
    for (let p = 1; p <= 12; p++) sum += ev(`=PPMT(0.005,${p},12,10000,0,1)`) as number;
    expect(sum).toBeCloseTo(-10000, 4);
  });
});

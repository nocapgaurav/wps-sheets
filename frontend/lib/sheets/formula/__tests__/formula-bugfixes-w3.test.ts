/** Wave 3 bugfixes: lookup error-codes + COMBIN bound. */
import { describe, it, expect } from "vitest";
import { evaluateFormula } from "../index";
import { FormulaResult, FormulaValue, FormulaErrorType, isFormulaError } from "../types";

type GridData = Record<string, FormulaValue>;
function makeGrid(d: GridData) {
  return (r: number, c: number): FormulaValue => d[`${String.fromCharCode(65 + c)}${r + 1}`] ?? null;
}
function ev(f: string, d: GridData = {}): FormulaResult { return evaluateFormula(f, makeGrid(d)); }
function errType(r: FormulaResult) { return isFormulaError(r) ? r.type : null; }

const G = { A1: 1, A2: 2, A3: 3, B1: 10, B2: 20, B3: 30, C1: 100, C2: 200, C3: 300 };

describe("W3 COMBIN result-magnitude bound (not n alone)", () => {
  it("COMBIN(2000,0) → 1", () => expect(ev("=COMBIN(2000,0)")).toBe(1));
  it("COMBIN(2000,1) → 2000", () => expect(ev("=COMBIN(2000,1)")).toBe(2000));
  it("COMBIN(5,2) → 10 still works", () => expect(ev("=COMBIN(5,2)")).toBe(10));
});

describe("W3 INDEX negative index → #VALUE! (not #REF!)", () => {
  it("INDEX(A1:C3,-1,1) → #VALUE!", () => expect(errType(ev("=INDEX(A1:C3,-1,1)", G))).toBe(FormulaErrorType.VALUE));
  it("INDEX(A1:C3,1,-1) → #VALUE!", () => expect(errType(ev("=INDEX(A1:C3,1,-1)", G))).toBe(FormulaErrorType.VALUE));
  it("INDEX(A1:C3,5,1) too-large → #REF!", () => expect(errType(ev("=INDEX(A1:C3,5,1)", G))).toBe(FormulaErrorType.REF));
  it("INDEX(A1:C3,2,3) → 200 still works", () => expect(ev("=INDEX(A1:C3,2,3)", G)).toBe(200));
});

describe("W3 SORT out-of-range sort_index → #VALUE!", () => {
  it("SORT(A1:C3, 9) → #VALUE!", () => expect(errType(ev("=SORT(A1:C3,9)", G))).toBe(FormulaErrorType.VALUE));
  it("SORT(A1:C3, 0) → #VALUE!", () => expect(errType(ev("=SORT(A1:C3,0)", G))).toBe(FormulaErrorType.VALUE));
});

describe("W3 FILTER dimension mismatch → #VALUE! (not #N/A)", () => {
  // 2×1 include vs 3×3 source matches neither rows nor cols → #VALUE!.
  it("FILTER(A1:C3, B1:B2>0) → #VALUE!", () =>
    expect(errType(ev("=FILTER(A1:C3,B1:B2>0)", G))).toBe(FormulaErrorType.VALUE));
});

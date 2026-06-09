import { describe, it, expect } from "vitest";
import { parseA1Range } from "./cellAccess";

describe("CF Applies-To range parsing", () => {
  it("whole-column E:E → all rows of col E", () => {
    expect(parseA1Range("E:E")).toEqual({ r1: 1, r2: 1000, c1: 5, c2: 5 });
  });
  it("whole-row 2:31 → rows 2-31 across all cols", () => {
    expect(parseA1Range("2:31")).toEqual({ r1: 2, r2: 31, c1: 1, c2: 52 });
  });
  it("sheet-qualified Sheet1!E2:E31 → resolves to E2:E31", () => {
    expect(parseA1Range("Sheet1!E2:E31")).toEqual({ r1: 2, r2: 31, c1: 5, c2: 5 });
  });
  it("sheet-qualified whole-column Sheet1!E:E", () => {
    expect(parseA1Range("Sheet1!E:E")).toEqual({ r1: 1, r2: 1000, c1: 5, c2: 5 });
  });
  it("quoted sheet name 'My Sheet'!A1:B2", () => {
    expect(parseA1Range("'My Sheet'!A1:B2")).toEqual({ r1: 1, r2: 2, c1: 1, c2: 2 });
  });
  it("plain range A1:B10 still works (regression)", () => {
    expect(parseA1Range("A1:B10")).toEqual({ r1: 1, r2: 10, c1: 1, c2: 2 });
  });
  it("absolute $E$2:$E$31 still works (regression)", () => {
    expect(parseA1Range("$E$2:$E$31")).toEqual({ r1: 2, r2: 31, c1: 5, c2: 5 });
  });
  it("garbage → null", () => {
    expect(parseA1Range("hello")).toBeNull();
    expect(parseA1Range("E0:E5")).toBeNull(); // row 0 invalid
  });
});

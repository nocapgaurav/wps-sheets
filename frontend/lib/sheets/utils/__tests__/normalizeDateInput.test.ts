import { describe, it, expect } from "vitest";
import { normalizeDateInput } from "../normalizeDateInput";

describe("normalizeDateInput", () => {
  it("expands a leading 1-digit year, year-first (the reported bug)", () => {
    // "1/2/26" → year 1 → 2001, month 2, day 26 → "2001/2/26"
    expect(normalizeDateInput("1/2/26")).toBe("2001/2/26");
  });

  it("expands a leading 2-digit year, year-first", () => {
    expect(normalizeDateInput("11/2/26")).toBe("2011/2/26"); // 11 → 2011
    expect(normalizeDateInput("5/6/26")).toBe("2005/6/26"); // 5 → 2005
    expect(normalizeDateInput("85/12/31")).toBe("1985/12/31"); // ≥30 → 1900s
  });

  it("leaves a full m/d/yyyy date EXACTLY as typed (no reformat)", () => {
    expect(normalizeDateInput("11/2/2026")).toBe("11/2/2026");
    expect(normalizeDateInput("1/2/2026")).toBe("1/2/2026");
  });

  it("keeps a leading 4-digit year, normalising separators to '/'", () => {
    expect(normalizeDateInput("2011-2-26")).toBe("2011/2/26");
    expect(normalizeDateInput("2001.2.26")).toBe("2001/2/26");
    expect(normalizeDateInput("2026/11/2")).toBe("2026/11/2");
  });

  it("returns invalid / non-date input untouched", () => {
    expect(normalizeDateInput("1/2/99/3")).toBe("1/2/99/3");
    expect(normalizeDateInput("hello")).toBe("hello");
    expect(normalizeDateInput("=SUM(A1)")).toBe("=SUM(A1)");
    expect(normalizeDateInput("13/40/26")).toBe("13/40/26"); // invalid → untouched
    expect(normalizeDateInput("100")).toBe("100");
  });
});

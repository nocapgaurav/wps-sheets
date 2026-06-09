import { describe, it, expect } from "vitest";
import { formatCellValue } from "./formatCellValue";

// 2024-12-09 is a Monday → exercises mmmm/mmm + dddd/ddd + month/day numbers.
const DATE = "2024-12-09";

describe("formatCellValue date tokens — single-pass (no name-token clobber)", () => {
  it('"mmmm d, yyyy" → "December 9, 2024" (December not clobbered by /m/)', () => {
    expect(formatCellValue(DATE, "date", "mmmm d, yyyy")).toBe("December 9, 2024");
  });
  it('"dddd" → "Monday" (not clobbered by /d/)', () => {
    expect(formatCellValue(DATE, "date", "dddd")).toBe("Monday");
  });
  it('"ddd m/d" → "Mon 12/9"', () => {
    expect(formatCellValue(DATE, "date", "ddd m/d")).toBe("Mon 12/9");
  });
  it('"mmm dd, yyyy" → "Dec 09, 2024"', () => {
    expect(formatCellValue(DATE, "date", "mmm dd, yyyy")).toBe("Dec 09, 2024");
  });
  it('"m/d/yyyy" → "12/9/2024"', () => {
    expect(formatCellValue(DATE, "date", "m/d/yyyy")).toBe("12/9/2024");
  });
  // NOTE: time-of-day minutes ("mm" after "h") + parsing the time component are
  // a separate pre-existing limitation (mm resolves to month) — out of scope for
  // the CodeRabbit #23 name-token-clobber fix this suite locks in.
});

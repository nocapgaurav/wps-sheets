import { describe, it, expect } from "vitest";
import { formatNumberDisplay } from "./formatNumber";
import { buildCellFontString, getCellDisplayText } from "./cellDisplay";

// The column auto-fit measures with buildCellFontString and getCellDisplayText,
// the SAME helpers the grid paints with. These tests pin both so the two can
// never silently diverge (the divergence — measuring in "Segoe UI" while the
// grid painted in 宋体 — is exactly what broke auto-fit: it sized columns for a
// narrower string than was drawn, so they never grew).

describe("buildCellFontString — must match the grid's paint font", () => {
  it("defaults to 宋体 (SimSun), NOT a Western UI font", () => {
    expect(buildCellFontString(null)).toBe(
      '11px "宋体", -apple-system, sans-serif',
    );
    expect(buildCellFontString(undefined)).not.toContain("Segoe UI");
  });
  it("applies size, family, bold and italic", () => {
    expect(
      buildCellFontString({
        font_size: 14,
        font_family: "Arial",
        bold: true,
        italic: true,
      }),
    ).toBe('italic bold 14px "Arial", -apple-system, sans-serif');
  });
});

describe("formatNumberDisplay — Currency / Accounting / Scientific / Fraction now format (were raw)", () => {
  it("Currency → $ + grouped + 2dp", () => {
    expect(
      formatNumberDisplay(2345678, {
        number_format: "currency",
        number_format_pattern: "#,##0.00",
      }),
    ).toBe("$2,345,678.00");
  });
  it("Accounting → '$ ' prefix (positive)", () => {
    expect(
      formatNumberDisplay(2345678, {
        number_format: "accounting",
        number_format_pattern: "#,##0.00",
      }),
    ).toBe("$ 2,345,678.00");
  });
  it("Accounting → parenthesised negatives", () => {
    expect(
      formatNumberDisplay(-1234, {
        number_format: "accounting",
        number_format_pattern: "#,##0.00",
      }),
    ).toBe("$ (1,234.00)");
  });
  it("Scientific → exponential notation (not raw)", () => {
    const out = formatNumberDisplay(2345678, {
      number_format: "scientific",
      number_format_pattern: "0.00E+00",
    });
    expect(out.toLowerCase()).toMatch(/^2\.\d+e\+\d+$/);
    expect(out).not.toBe("2345678");
  });
  it("Fraction → 'whole n/d'", () => {
    expect(
      formatNumberDisplay(1.5, { number_format: "fraction" }),
    ).toBe("1 1/2");
  });
});

describe("formatNumberDisplay — custom / special delegate to the shared formatter (were raw)", () => {
  it("Custom (pattern #,##0.00) → grouped + 2dp, not raw", () => {
    expect(
      formatNumberDisplay(2345678, {
        number_format: "custom",
        number_format_pattern: "#,##0.00",
      }),
    ).toBe("2,345,678.00");
  });
  it("Special (no pattern) → General number, not raw", () => {
    expect(
      formatNumberDisplay(2345678, { number_format: "special" }),
    ).toBe("2345678");
  });
});

describe("formatNumberDisplay — existing number/percentage unchanged (no regression)", () => {
  it("Number (pattern 0.00) → fixed 2dp, no grouping", () => {
    expect(
      formatNumberDisplay(2345678, {
        number_format: "number",
        number_format_pattern: "0.00",
      }),
    ).toBe("2345678.00");
  });
  it("Comma Style (pattern #,##0.00) → grouped + 2dp", () => {
    expect(
      formatNumberDisplay(2345678, {
        number_format: "number",
        number_format_pattern: "#,##0.00",
      }),
    ).toBe("2,345,678.00");
  });
});

describe("getCellDisplayText — date special-case + number formatting", () => {
  it("date-typed cell with a non-date format still renders as a date", () => {
    expect(
      getCellDisplayText("2011-02-26", "date", { number_format: "number" }),
    ).toBe("2011/2/26");
  });
  it("delegates numeric cells to formatNumberDisplay", () => {
    expect(
      getCellDisplayText(2345678, "number", {
        number_format: "currency",
        number_format_pattern: "#,##0.00",
      }),
    ).toBe("$2,345,678.00");
  });
});

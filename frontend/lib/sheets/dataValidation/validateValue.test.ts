import { describe, it, expect } from "vitest";
import { validateDataValidationValue, type DVRule } from "./validateValue";

function rule(p: Partial<DVRule>): DVRule {
  return {
    allow_type: "any",
    operator: "between",
    formula1: "",
    formula2: "",
    options: [],
    multi_choice: false,
    ignore_blank: true,
    ...p,
  };
}
const ok = (r: Partial<DVRule>, v: string, res?: (ref: string) => string | null) =>
  validateDataValidationValue(rule(r), v, res);

describe("any / blank", () => {
  it("any value always valid", () => expect(ok({ allow_type: "any" }, "anything")).toBe(true));
  it("blank valid when ignore_blank", () => expect(ok({ allow_type: "whole", ignore_blank: true }, "  ")).toBe(true));
  it("blank invalid when not ignore_blank", () => expect(ok({ allow_type: "whole", ignore_blank: false, operator: "greater", formula1: "0" }, "")).toBe(false));
});

describe("whole number + operators", () => {
  const base = { allow_type: "whole" as const, ignore_blank: false };
  it("between 1..10", () => {
    expect(ok({ ...base, operator: "between", formula1: "1", formula2: "10" }, "5")).toBe(true);
    expect(ok({ ...base, operator: "between", formula1: "1", formula2: "10" }, "11")).toBe(false);
  });
  it("rejects decimals", () => expect(ok({ ...base, operator: "between", formula1: "1", formula2: "10" }, "5.5")).toBe(false));
  it("rejects text", () => expect(ok({ ...base, operator: "greater", formula1: "0" }, "abc")).toBe(false));
  it("not_between", () => expect(ok({ ...base, operator: "not_between", formula1: "1", formula2: "10" }, "20")).toBe(true));
  it("equal", () => expect(ok({ ...base, operator: "equal", formula1: "7" }, "7")).toBe(true));
  it("not_equal", () => expect(ok({ ...base, operator: "not_equal", formula1: "7" }, "8")).toBe(true));
  it("greater", () => expect(ok({ ...base, operator: "greater", formula1: "5" }, "5")).toBe(false));
  it("less", () => expect(ok({ ...base, operator: "less", formula1: "5" }, "4")).toBe(true));
  it("greater_equal", () => expect(ok({ ...base, operator: "greater_equal", formula1: "5" }, "5")).toBe(true));
  it("less_equal", () => expect(ok({ ...base, operator: "less_equal", formula1: "5" }, "6")).toBe(false));
});

describe("decimal", () => {
  it("accepts decimals between", () =>
    expect(ok({ allow_type: "decimal", operator: "between", formula1: "0", formula2: "1", ignore_blank: false }, "0.5")).toBe(true));
});

describe("text_length", () => {
  it("less_equal 5", () => {
    expect(ok({ allow_type: "text_length", operator: "less_equal", formula1: "5", ignore_blank: false }, "hello")).toBe(true);
    expect(ok({ allow_type: "text_length", operator: "less_equal", formula1: "5", ignore_blank: false }, "toolong")).toBe(false);
  });
});

describe("date", () => {
  const base = { allow_type: "date" as const, ignore_blank: false };
  it("between (ISO + M/D/Y mixed)", () => {
    expect(ok({ ...base, operator: "between", formula1: "2026-01-01", formula2: "2026-12-31" }, "6/15/2026")).toBe(true);
    expect(ok({ ...base, operator: "between", formula1: "2026-01-01", formula2: "2026-12-31" }, "2025-06-15")).toBe(false);
  });
  it("rejects non-date", () => expect(ok({ ...base, operator: "greater", formula1: "2026-01-01" }, "notadate")).toBe(false));
  it("accepts the app's normalized yyyy/m/d cell form", () => {
    // normalizeDateInput turns "2026-06-15" into "2026/6/15" before validation.
    expect(ok({ ...base, operator: "between", formula1: "2026/1/1", formula2: "2026/12/31" }, "2026/6/15")).toBe(true);
    expect(ok({ ...base, operator: "between", formula1: "2026/1/1", formula2: "2026/12/31" }, "2025/6/15")).toBe(false);
  });
});

describe("time", () => {
  it("greater 09:00 accepts 2:30 PM", () =>
    expect(ok({ allow_type: "time", operator: "greater", formula1: "09:00", ignore_blank: false }, "2:30 PM")).toBe(true));
});

describe("list", () => {
  it("membership", () => {
    expect(ok({ allow_type: "list", options: ["Open", "Closed"] }, "Open")).toBe(true);
    expect(ok({ allow_type: "list", options: ["Open", "Closed"] }, "Nope")).toBe(false);
  });
  it("multi_choice comma-joined", () =>
    expect(ok({ allow_type: "list", options: ["A", "B", "C"], multi_choice: true }, "A, C")).toBe(true));
});

describe("cell-ref operands", () => {
  it("formula1='A1' resolves via resolver", () => {
    const res = (ref: string) => (ref === "A1" ? "100" : null);
    expect(ok({ allow_type: "whole", operator: "greater", formula1: "A1", ignore_blank: false }, "150", res)).toBe(true);
    expect(ok({ allow_type: "whole", operator: "greater", formula1: "A1", ignore_blank: false }, "50", res)).toBe(false);
  });
});

describe("custom (deferred — accepted for now)", () => {
  it("returns true", () => expect(ok({ allow_type: "custom", formula1: "=LEN(A1)<=5" }, "anything")).toBe(true));
});

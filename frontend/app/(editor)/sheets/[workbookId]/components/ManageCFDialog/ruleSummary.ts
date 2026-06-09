/**
 * Human-readable summary + format preview for a conditional formatting rule,
 * used by the Manage Conditional Formatting dialog list.
 */

import type { ConditionalFormattingRule } from "@/sheets/conditionalFormatting/types";

const OP_LABEL: Record<string, string> = {
  greaterThan: "Greater than",
  lessThan: "Less than",
  greaterThanOrEqual: "≥",
  lessThanOrEqual: "≤",
  equalTo: "Equal to",
  notEqualTo: "Not equal to",
  between: "Between",
  notBetween: "Not between",
  textContains: "Contains",
  textNotContains: "Does not contain",
  textBeginsWith: "Begins with",
  textEndsWith: "Ends with",
  duplicateValues: "Duplicate values",
  uniqueValues: "Unique values",
  blanks: "Blanks",
  noBlanks: "No blanks",
  errors: "Errors",
  noErrors: "No errors",
  dateOccurring: "Date occurring",
};

const AVG_LABEL: Record<string, string> = {
  above: "Above average",
  below: "Below average",
  equalOrAbove: "Equal or above average",
  equalOrBelow: "Equal or below average",
};

/** One-line description of a rule, e.g. "Cell value Greater than 100". */
export function describeRule(rule: ConditionalFormattingRule): string {
  const v = rule.values ?? [];
  switch (rule.rule_type) {
    case "cellIs": {
      const op = OP_LABEL[rule.operator ?? ""] ?? rule.operator ?? "";
      if (rule.operator === "dateOccurring") return `Date occurring: ${v[0] ?? ""}`;
      if (["duplicateValues", "uniqueValues", "blanks", "noBlanks", "errors", "noErrors"].includes(rule.operator ?? "")) {
        return op;
      }
      if (rule.operator === "between" || rule.operator === "notBetween") {
        return `${op} ${v[0] ?? ""} and ${v[1] ?? ""}`;
      }
      return `${op} ${v[0] ?? ""}`.trim();
    }
    case "top10": {
      const dir = rule.operator === "bottom" ? "Bottom" : "Top";
      const unit = v[1] === "percent" ? "%" : "";
      return `${dir} ${v[0] ?? ""}${unit}`;
    }
    case "aboveAverage":
      return AVG_LABEL[rule.operator ?? "above"] ?? "Above average";
    case "colorScale":
      return `Color Scale (${v[0] ?? ""})`;
    case "dataBar":
      return `Data Bar (${v[1] ?? v[0] ?? ""})`;
    case "iconSet":
      return `Icon Set (${v[0] ?? ""})`;
    case "formula":
      return `Formula: ${v[0] ?? ""}`;
    default:
      return rule.rule_type;
  }
}

/** Background/foreground for the little preview chip (graphical rules use a label). */
export function rulePreview(rule: ConditionalFormattingRule): { bg: string; fc: string; text: string } {
  const fs = rule.format_style ?? {};
  if (rule.rule_type === "colorScale") return { bg: "linear-gradient(to right,#63be7b,#ffeb84,#f8696b)", fc: "#1f2329", text: "" };
  if (rule.rule_type === "dataBar") return { bg: "#eaf3fb", fc: "#1e8bcd", text: "▮▮▮" };
  if (rule.rule_type === "iconSet") return { bg: "#f2f3f5", fc: "#646a73", text: "▲ ◆ ▼" };
  return { bg: fs.bg || "#fff", fc: fs.fc || "#1f2329", text: "AaBbCc" };
}

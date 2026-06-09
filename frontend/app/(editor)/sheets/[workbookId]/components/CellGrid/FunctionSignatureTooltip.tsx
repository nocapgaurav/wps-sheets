"use client";

// Excel-style function signature tooltip.
//
// When the editor value contains a function call mid-args (e.g. `=SUM(`,
// `=IF(A1>1,`, `=VLOOKUP(B1, F:G,`), parse the active call and render a small
// guidance popup below the editor showing the syntax with the current
// parameter highlighted — exactly like Excel's
//   SUM(number1, [number2], ...)
// floating tooltip.
//
// Source of truth: `FUNCTION_METADATA` in lib/sheets/formula/function-metadata.ts
// (ported from rl_ms_excel), so the syntax strings match Excel verbatim.

import { useMemo } from "react";
import { FUNCTION_METADATA } from "@/sheets/formula/function-metadata";
import { TOKENS } from "../../tokens";

// One-time lookup table: function-name (uppercase) → metadata.
const META_BY_NAME = new Map<string, (typeof FUNCTION_METADATA)[number]>();
for (const m of FUNCTION_METADATA) META_BY_NAME.set(m.name.toUpperCase(), m);

interface ActiveCall {
  funcName: string;
  /** 0-indexed argument the user is currently typing. */
  argIndex: number;
}

/** Walks backward from end-of-string to find the most recent OPEN paren that
 *  has no matching close after it. The identifier before that paren is the
 *  active function call. Commas at depth 0 after the paren = arg index. */
function parseActiveCall(value: string): ActiveCall | null {
  if (!value.startsWith("=")) return null;

  let depth = 0;
  let inString = false;
  for (let i = value.length - 1; i >= 0; i--) {
    const c = value[i];
    if (c === '"' && (i === 0 || value[i - 1] !== "\\")) inString = !inString;
    if (inString) continue;
    if (c === ")") {
      depth++;
    } else if (c === "(") {
      if (depth === 0) {
        // Found the active open-paren. Read the identifier before it.
        let j = i;
        let name = "";
        while (j > 0 && /[A-Za-z0-9._]/.test(value[j - 1])) {
          name = value[j - 1] + name;
          j--;
        }
        if (!name) return null;
        // Count top-level commas from the paren to end → arg index.
        let argIdx = 0;
        let d = 0;
        let s = false;
        for (let k = i + 1; k < value.length; k++) {
          const ch = value[k];
          if (ch === '"' && (k === 0 || value[k - 1] !== "\\")) s = !s;
          if (s) continue;
          if (ch === "(") d++;
          else if (ch === ")") d--;
          else if (ch === "," && d === 0) argIdx++;
        }
        return { funcName: name.toUpperCase(), argIndex: argIdx };
      }
      depth--;
    }
  }
  return null;
}

/** Split `SUM(number1, [number2], ...)` into the function name and an array of
 *  parameter spans. Returns the raw syntax fallback if parsing fails so we
 *  always render something useful. */
function splitSyntax(syntax: string): { name: string; params: string[] } | null {
  const m = syntax.match(/^([A-Za-z0-9._]+)\((.*)\)\s*$/);
  if (!m) return null;
  const name = m[1];
  const inner = m[2].trim();
  if (!inner) return { name, params: [] };
  // Split by commas at depth 0 (some signatures nest e.g. `IF(test, [if_true], [if_false])`).
  const params: string[] = [];
  let depth = 0;
  let buf = "";
  for (const ch of inner) {
    if (ch === "(" || ch === "[") depth++;
    else if (ch === ")" || ch === "]") depth--;
    if (ch === "," && depth === 0) {
      params.push(buf.trim());
      buf = "";
    } else {
      buf += ch;
    }
  }
  if (buf.trim()) params.push(buf.trim());
  return { name, params };
}

interface FunctionSignatureTooltipProps {
  value: string;
  top: number;
  left: number;
  /** Active cell height — used to position the tooltip just below the editor. */
  height: number;
}

export function FunctionSignatureTooltip({
  value,
  top,
  left,
  height,
}: FunctionSignatureTooltipProps) {
  const active = useMemo(() => parseActiveCall(value), [value]);
  const meta = active ? META_BY_NAME.get(active.funcName) : null;
  const parsed = meta ? splitSyntax(meta.syntax) : null;

  if (!active || !meta || !parsed) return null;

  // Highlight the active parameter. If the user typed past the last param
  // (variadic like SUM), highlight the trailing variadic slot (last param if
  // it ends in `...`, else clamp to last).
  const lastIsVariadic = parsed.params.length > 0 && /\.\.\./.test(parsed.params[parsed.params.length - 1] ?? "");
  const highlightIdx = lastIsVariadic
    ? Math.min(active.argIndex, parsed.params.length - 1)
    : Math.min(active.argIndex, parsed.params.length - 1);

  return (
    <div
      style={{
        position: "absolute",
        top: top + height + 2,
        left,
        zIndex: 45,
        background: "#fff",
        border: "1px solid #d0d4da",
        boxShadow: "0 2px 8px rgba(0, 0, 0, 0.08)",
        padding: "6px 10px",
        fontSize: 12,
        fontFamily: "Segoe UI, -apple-system, sans-serif",
        color: TOKENS.textSecondary,
        whiteSpace: "nowrap",
        pointerEvents: "none",
        userSelect: "none",
        maxWidth: 520,
      }}
      role="tooltip"
    >
      <span style={{ color: TOKENS.textSecondary, fontWeight: 600 }}>
        {parsed.name}
      </span>
      <span>(</span>
      {parsed.params.length === 0 ? (
        <span style={{ color: "#9aa0a6" }}>—</span>
      ) : (
        parsed.params.map((p, i) => (
          <span key={i}>
            {i > 0 && <span>, </span>}
            <span
              style={{
                fontWeight: i === highlightIdx ? 700 : 400,
                color: i === highlightIdx ? "#1f2329" : TOKENS.textSecondary,
                textDecoration: i === highlightIdx ? "underline" : "none",
              }}
            >
              {p}
            </span>
          </span>
        ))
      )}
      <span>)</span>
      {meta.description && (
        <div style={{ marginTop: 4, fontSize: 11, color: "#7f8694", whiteSpace: "normal", maxWidth: 500 }}>
          {meta.description}
        </div>
      )}
    </div>
  );
}

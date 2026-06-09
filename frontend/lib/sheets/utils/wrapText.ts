/**
 * Shared cell text-wrapping algorithm.
 *
 * The grid canvas (CellCanvas) and the row-height auto-fit logic (page.tsx)
 * MUST agree on how many lines a wrapped cell takes — otherwise the row grows
 * to the wrong height (gap, or still-clipped text). Both call this single
 * function with the same font string so the two never diverge.
 *
 * `measure` returns the rendered width of a string for the active font; pass a
 * `CanvasRenderingContext2D.measureText`-backed closure (ctx.font already set).
 */

// Canonical type lives in types/CellFormat — re-export to avoid drift.
import type { TextOverflowMode } from "../types/CellFormat";
export type { TextOverflowMode };

/** Resolve the effective mode from a cell's stored fields, tolerating legacy
 *  rows that only have the `wrap` boolean (text_overflow null/undefined). */
export function resolveOverflowMode(
  textOverflow: string | null | undefined,
  wrap: boolean | null | undefined,
): TextOverflowMode {
  if (textOverflow === "overflow" || textOverflow === "wrap" || textOverflow === "truncate") {
    return textOverflow;
  }
  return wrap ? "wrap" : "overflow";
}

/**
 * Split `text` into the lines it occupies when wrapped to `maxWidth`.
 * Honours explicit newlines first, then word-wraps each paragraph, falling
 * back to per-character wrapping for a single token wider than `maxWidth`
 * (e.g. a long URL). Returns at least one line.
 */
export function wrapTextLines(
  text: string,
  maxWidth: number,
  measure: (s: string) => number,
): string[] {
  const lines: string[] = [];
  for (const paragraph of text.split("\n")) {
    if (paragraph === "") {
      lines.push("");
      continue;
    }
    if (maxWidth <= 0 || measure(paragraph) <= maxWidth) {
      lines.push(paragraph);
      continue;
    }
    const tokens = paragraph.split(/(\s+)/);
    let line = "";
    for (const tok of tokens) {
      if (!tok) continue;
      const candidate = line + tok;
      if (measure(candidate) <= maxWidth || !line) {
        // Char-wrap an oversize first token.
        if (!line && measure(tok) > maxWidth) {
          let chunk = "";
          for (const ch of tok) {
            if (measure(chunk + ch) > maxWidth && chunk) {
              lines.push(chunk);
              chunk = ch;
            } else {
              chunk += ch;
            }
          }
          line = chunk;
        } else {
          line = candidate;
        }
      } else {
        lines.push(line);
        line = tok.replace(/^\s+/, "");
      }
    }
    if (line) lines.push(line);
  }
  return lines.length > 0 ? lines : [""];
}

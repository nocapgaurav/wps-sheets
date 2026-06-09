"use client";

// Excel-style range highlighting while editing a formula.
//
// When the editor value starts with `=`, parse every cell-ref / range token
// in it and outline each on the grid with a dashed colored rectangle (colors
// cycle so multi-range formulas like `=SUM(A1:A5, C1:C5)` are visually
// distinguishable). Matches the reference screenshot from Excel:
//   =SUM(C6:D12  ← formula text in the editor
//   ┌╌╌╌╌╌╌╌╌╌╌╌╌╌╌┐  ← dashed blue overlay over C6:D12 on the grid
//   ╎              ╎
//   └╌╌╌╌╌╌╌╌╌╌╌╌╌╌┘

import { useMemo } from "react";

// Colors cycle in the order Excel/WPS use for trace-precedent arrows and the
// range-highlight feature. Hex values match the reference exactly.
const RANGE_COLORS = [
  "#4472C4", // blue
  "#C00000", // red
  "#70AD47", // green
  "#7030A0", // purple
  "#ED7D31", // orange
  "#5B9BD5", // cyan
];

interface FormulaRangeHighlightsProps {
  /** Current editor value. If it doesn't start with `=`, nothing renders. */
  value: string;
  /** Same offset arrays the canvas paints from. 0-indexed. */
  colLeftOffsets: number[];
  rowTopOffsets: number[];
  colWidths: number[];
  rowHeights: number[];
  /** Bounds — silently drop refs outside the visible workbook range. */
  rowCount: number;
  colCount: number;
}

interface ParsedRange {
  startRow: number; // 1-indexed
  startCol: number; // 1-indexed
  endRow: number;
  endCol: number;
}

/** Convert an Excel column letter (A, B, …, Z, AA, AB, …) to a 1-indexed
 *  column number. Returns 0 on invalid input (caller should filter). */
function colLettersToIndex(letters: string): number {
  let n = 0;
  for (const ch of letters.toUpperCase()) {
    const code = ch.charCodeAt(0);
    if (code < 65 || code > 90) return 0;
    n = n * 26 + (code - 64);
  }
  return n;
}

// One regex pass over the editor value pulls out every A1-style reference.
// Matches optional `$` absolute markers and optional `:end` for ranges.
// We deliberately do NOT use the formula tokenizer here — that'd require a
// successfully-parseable formula, but during typing the formula is often
// half-written (`=SUM(C6:D12` has no closing paren). A regex over the partial
// text catches refs even while the user is still typing.
const REF_REGEX = /(\$?[A-Z]{1,3})(\$?\d+)(?::(\$?[A-Z]{1,3})(\$?\d+))?/gi;

function parseRanges(value: string): ParsedRange[] {
  if (!value.startsWith("=")) return [];
  const out: ParsedRange[] = [];
  const seen = new Set<string>();
  for (const m of value.matchAll(REF_REGEX)) {
    const sColLetters = m[1].replace(/\$/g, "");
    const sRow = parseInt(m[2].replace(/\$/g, ""), 10);
    const eColLetters = (m[3] ?? m[1]).replace(/\$/g, "");
    const eRow = parseInt((m[4] ?? m[2]).replace(/\$/g, ""), 10);
    const sCol = colLettersToIndex(sColLetters);
    const eCol = colLettersToIndex(eColLetters);
    if (!sCol || !eCol || !sRow || !eRow) continue;
    const startRow = Math.min(sRow, eRow);
    const endRow = Math.max(sRow, eRow);
    const startCol = Math.min(sCol, eCol);
    const endCol = Math.max(sCol, eCol);
    const key = `${startRow}:${startCol}:${endRow}:${endCol}`;
    if (seen.has(key)) continue;
    seen.add(key);
    out.push({ startRow, startCol, endRow, endCol });
  }
  return out;
}

export function FormulaRangeHighlights({
  value,
  colLeftOffsets,
  rowTopOffsets,
  colWidths,
  rowHeights,
  rowCount,
  colCount,
}: FormulaRangeHighlightsProps) {
  const ranges = useMemo(() => parseRanges(value), [value]);

  if (ranges.length === 0) return null;

  return (
    <>
      {ranges.map((r, i) => {
        // Clamp to in-bounds; skip entirely if either edge is off-grid.
        if (
          r.startRow < 1 ||
          r.startCol < 1 ||
          r.endRow > rowCount ||
          r.endCol > colCount
        ) {
          return null;
        }
        const left = colLeftOffsets[r.startCol - 1] ?? 0;
        const top = rowTopOffsets[r.startRow - 1] ?? 0;
        let width = 0;
        for (let c = r.startCol - 1; c <= r.endCol - 1; c++) {
          width += colWidths[c] ?? 0;
        }
        let height = 0;
        for (let rr = r.startRow - 1; rr <= r.endRow - 1; rr++) {
          height += rowHeights[rr] ?? 0;
        }
        const color = RANGE_COLORS[i % RANGE_COLORS.length];
        return (
          <div
            key={`${r.startRow}:${r.startCol}:${r.endRow}:${r.endCol}:${i}`}
            style={{
              position: "absolute",
              left,
              top,
              width,
              height,
              border: `1.5px dashed ${color}`,
              background: `${color}1A`, // 10% alpha fill (hex 1A ≈ 0.10)
              pointerEvents: "none",
              zIndex: 25,
              boxSizing: "border-box",
            }}
          />
        );
      })}
    </>
  );
}

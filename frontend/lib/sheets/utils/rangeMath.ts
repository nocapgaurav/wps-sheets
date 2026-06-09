/**
 * Rectangle / range math for conditional-formatting clear-by-selection,
 * range-overlap detection, and similar geometric operations.
 *
 * Ranges are stored as A1 strings ("A1:E20") which we parse with
 * `parseA1Range` from expandToDataRegion. Multiple disjoint ranges in a
 * single rule are joined by commas ("A1:A5,C1:C5") — same shape Excel /
 * Sheets use in their UI.
 */

import {
  parseA1Range,
  regionToA1,
  type DataRegion,
} from "./expandToDataRegion";

export interface Rectangle {
  startRow: number;
  startCol: number;
  endRow: number;
  endCol: number;
}

/** Split a comma-separated A1 list into rectangles. Invalid pieces are dropped. */
export function parseRangeList(rangesStr: string): Rectangle[] {
  return rangesStr
    .split(",")
    .map((s) => parseA1Range(s.trim()))
    .filter((r): r is DataRegion => r != null);
}

/** Inverse of parseRangeList — joins rectangles back into "A1:B2,C3:D4". */
export function rectanglesToA1(rects: Rectangle[]): string {
  return rects.map(regionToA1).join(",");
}

function rectsOverlap(a: Rectangle, b: Rectangle): boolean {
  return !(
    a.endRow < b.startRow ||
    a.startRow > b.endRow ||
    a.endCol < b.startCol ||
    a.startCol > b.endCol
  );
}

function rectContains(outer: Rectangle, inner: Rectangle): boolean {
  return (
    outer.startRow <= inner.startRow &&
    outer.endRow >= inner.endRow &&
    outer.startCol <= inner.startCol &&
    outer.endCol >= inner.endCol
  );
}

/**
 * Subtract `cut` from `rect`, returning the (up to 4) rectangles that
 * cover the non-overlapping portion. If `cut` doesn't intersect `rect`,
 * returns [rect]. If `cut` fully covers `rect`, returns [].
 *
 * The split pattern (top-strip, bottom-strip, left-strip, right-strip)
 * keeps the result rectangular and minimal — matches Excel's behaviour
 * when "Clear Rules from Selected Cells" is applied to a partial overlap.
 */
export function subtractRect(rect: Rectangle, cut: Rectangle): Rectangle[] {
  if (!rectsOverlap(rect, cut)) return [rect];
  if (rectContains(cut, rect)) return [];
  const out: Rectangle[] = [];
  // Top strip — rows above cut
  if (rect.startRow < cut.startRow) {
    out.push({
      startRow: rect.startRow,
      endRow: cut.startRow - 1,
      startCol: rect.startCol,
      endCol: rect.endCol,
    });
  }
  // Bottom strip — rows below cut
  if (rect.endRow > cut.endRow) {
    out.push({
      startRow: cut.endRow + 1,
      endRow: rect.endRow,
      startCol: rect.startCol,
      endCol: rect.endCol,
    });
  }
  // Middle row band — only the columns that aren't overlapped
  const midTop = Math.max(rect.startRow, cut.startRow);
  const midBot = Math.min(rect.endRow, cut.endRow);
  if (midTop <= midBot) {
    // Left strip
    if (rect.startCol < cut.startCol) {
      out.push({
        startRow: midTop,
        endRow: midBot,
        startCol: rect.startCol,
        endCol: cut.startCol - 1,
      });
    }
    // Right strip
    if (rect.endCol > cut.endCol) {
      out.push({
        startRow: midTop,
        endRow: midBot,
        startCol: cut.endCol + 1,
        endCol: rect.endCol,
      });
    }
  }
  return out;
}

/**
 * Compute the result of "Clear Rules from selection" for a single rule.
 * Returns:
 *   - null              : the rule is fully covered → caller should DELETE it
 *   - { ranges: ... }   : the rule still has surviving rectangles → caller
 *                         should PATCH ranges to the new string
 *   - "keep"            : the rule doesn't overlap selection → caller should
 *                         leave it alone
 */
export function clearSelectionFromRule(
  ruleRanges: string,
  selection: Rectangle,
): { ranges: string } | null | "keep" {
  const rects = parseRangeList(ruleRanges);
  if (rects.length === 0) return "keep";
  let touched = false;
  const survivors: Rectangle[] = [];
  for (const r of rects) {
    if (!rectsOverlap(r, selection)) {
      survivors.push(r);
      continue;
    }
    touched = true;
    for (const piece of subtractRect(r, selection)) survivors.push(piece);
  }
  if (!touched) return "keep";
  if (survivors.length === 0) return null;
  return { ranges: rectanglesToA1(survivors) };
}

// Pure helpers shared by CellCanvas — kept out of CellCanvas.tsx so that
// file stays under the project's 800-line cap. No React here.

import type { CellFormat, BorderStyle } from "@/sheets/types/CellFormat";
import type { ConditionalFormatStyle } from "@/sheets/conditionalFormatting/types";

/** CSS border style → canvas { lineWidth, dash }. Matches Cell.tsx's CSS map. */
export const BORDER_STYLE_MAP: Record<string, { lineWidth: number; dash: number[] }> = {
  hair: { lineWidth: 1, dash: [1, 2] },
  thin: { lineWidth: 1, dash: [] },
  medium: { lineWidth: 2, dash: [] },
  thick: { lineWidth: 3, dash: [] },
  dashed: { lineWidth: 1, dash: [4, 2] },
  dotted: { lineWidth: 1, dash: [1, 2] },
  double: { lineWidth: 3, dash: [] }, // drawn as two lines
  dashdot: { lineWidth: 1, dash: [4, 2, 1, 2] },
  dashdotdot: { lineWidth: 1, dash: [4, 2, 1, 2, 1, 2] },
  mdashed: { lineWidth: 2, dash: [4, 2] },
  mdashdot: { lineWidth: 2, dash: [4, 2, 1, 2] },
  mdashdotdot: { lineWidth: 2, dash: [4, 2, 1, 2, 1, 2] },
  slantdashdot: { lineWidth: 2, dash: [4, 2] },
};

export function isBorder(b: BorderStyle | null | undefined): boolean {
  return b !== null && b !== undefined && b !== "none";
}

/** Layer a conditional-formatting overlay onto the cell's base format. */
export function withCFOverlay(
  base: CellFormat | null,
  o: ConditionalFormatStyle,
): CellFormat {
  const merged = { ...(base ?? ({} as CellFormat)) } as CellFormat;
  if (o.bg) merged.fill_color = o.bg;
  if (o.fc) merged.text_color = o.fc;
  if (o.bl != null) merged.bold = o.bl;
  if (o.it != null) merged.italic = o.it;
  if (o.ul != null) merged.underline = o.ul;
  if (o.cl != null) merged.strikethrough = o.cl;
  return merged;
}

/** Lower-bound binary search: largest i where offsets[i] <= pos. */
export function findIndexAtPos(offsets: number[], pos: number): number {
  let lo = 0;
  let hi = offsets.length - 1;
  while (lo < hi) {
    const mid = (lo + hi + 1) >>> 1;
    if (offsets[mid] <= pos) lo = mid;
    else hi = mid - 1;
  }
  return lo;
}

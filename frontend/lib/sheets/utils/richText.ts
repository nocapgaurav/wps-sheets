// Rich-text "runs" for a single cell — contiguous spans of text that share a
// style. Used when a cell mixes more than one style (e.g. a different font on
// the letters typed after a change). Plain single-style cells store null and
// keep using the cell's one CellFormat (the fast path).

import type { CellFormat } from "@/sheets/types/CellFormat";

export interface RichRun {
  text: string;
  bold?: boolean;
  italic?: boolean;
  underline?: boolean;
  strikethrough?: boolean;
  fontFamily?: string | null;
  fontSize?: number | null; // px
  color?: string | null;
}

/** Parse the stored JSON-array string into runs. Returns null on empty/invalid. */
export function parseRuns(json: string | null | undefined): RichRun[] | null {
  if (!json) return null;
  try {
    const arr = JSON.parse(json);
    if (!Array.isArray(arr) || arr.length === 0) return null;
    const runs = arr
      .filter((r) => r && typeof r.text === "string")
      .map((r) => ({
        text: String(r.text),
        bold: !!r.bold,
        italic: !!r.italic,
        underline: !!r.underline,
        strikethrough: !!r.strikethrough,
        fontFamily: r.fontFamily ?? null,
        fontSize: typeof r.fontSize === "number" ? r.fontSize : null,
        color: r.color ?? null,
      }));
    return runs.length ? runs : null;
  } catch {
    return null;
  }
}

/** Serialize runs to a JSON string, or null when they collapse to one style
 *  (so a plain cell never carries needless rich data). */
export function serializeRuns(runs: RichRun[]): string | null {
  const merged = mergeAdjacent(runs.filter((r) => r.text.length > 0));
  if (merged.length === 0) return null;
  if (merged.length === 1) return null; // single style → use the plain format
  return JSON.stringify(merged);
}

/** Concatenated plain text of all runs. */
export function runsText(runs: RichRun[]): string {
  return runs.map((r) => r.text).join("");
}

/** Merge consecutive runs that share an identical style. */
export function mergeAdjacent(runs: RichRun[]): RichRun[] {
  const out: RichRun[] = [];
  for (const r of runs) {
    const last = out[out.length - 1];
    if (last && sameStyle(last, r)) last.text += r.text;
    else out.push({ ...r });
  }
  return out;
}

function sameStyle(a: RichRun, b: RichRun): boolean {
  return (
    !!a.bold === !!b.bold &&
    !!a.italic === !!b.italic &&
    !!a.underline === !!b.underline &&
    !!a.strikethrough === !!b.strikethrough &&
    (a.fontFamily ?? null) === (b.fontFamily ?? null) &&
    (a.fontSize ?? null) === (b.fontSize ?? null) &&
    (a.color ?? null) === (b.color ?? null)
  );
}

/** A run's effective style, falling back to the cell's base format. */
export function runStyle(run: RichRun, base: CellFormat | null | undefined) {
  return {
    bold: run.bold ?? base?.bold ?? false,
    italic: run.italic ?? base?.italic ?? false,
    underline: run.underline ?? base?.underline ?? false,
    strikethrough: run.strikethrough ?? base?.strikethrough ?? false,
    fontFamily: run.fontFamily ?? base?.font_family ?? null,
    fontSize: run.fontSize ?? base?.font_size ?? 11,
    color: run.color ?? base?.text_color ?? null,
  };
}

/** Build a canvas `font` shorthand from a run's resolved style. */
export function runCanvasFont(
  run: RichRun,
  base: CellFormat | null | undefined,
  fallbackFamily: string,
): string {
  const s = runStyle(run, base);
  const weight = s.bold ? "bold" : "normal";
  const style = s.italic ? "italic" : "normal";
  // Quote the family: an unquoted multi-word name ("Open Sans") is invalid in
  // the canvas `font` shorthand, so the whole assignment is ignored and the
  // run silently keeps the previous font.
  return `${style} ${weight} ${s.fontSize}px "${s.fontFamily || fallbackFamily}", -apple-system, sans-serif`;
}

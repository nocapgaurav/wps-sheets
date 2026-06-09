/**
 * Clipboard service for the sheets editor — ported from
 * rl_ms_excel/frontend/services/clipboardService.ts.
 *
 * Two parallel clipboards:
 *   1. System clipboard  — TSV text (and HTML for nicer cross-app paste).
 *      This is what Excel / Sheets / Google Sheets / Numbers all read & write,
 *      so external paste-in and external paste-out both Just Work.
 *   2. Internal clipboard — a module-level matrix of {value, formula} pairs.
 *      Used when the user pastes BACK into the same app, so we preserve
 *      formulas (TSV would have flattened "=A1+B1" → "12").
 *
 * On paste we prefer the internal payload UNLESS the system clipboard text
 * differs from what we last wrote (meaning the user copied from another app
 * in between). This mirrors Excel's behaviour and matches rl_ms_excel's
 * `isExternalClipboardContent` heuristic.
 */

import type { Cell } from "@/sheets/types/Cell";

export interface ClipboardCell {
  value: string;
  formula: string | null;
  /** Source cell's format record id — carried so an in-app paste can re-point
   *  the destination at the same CellFormat (preserves all formatting). Null
   *  for unformatted cells and for external (TSV) pastes. */
  format_id?: number | null;
}

export interface ClipboardMatrix {
  /** Grid of [row][col] — rows of equal length. */
  grid: ClipboardCell[][];
  rows: number;
  cols: number;
  /** True iff the matrix was last written by THIS app (preserves formulas). */
  isInternal: boolean;
}

interface InternalClip {
  grid: ClipboardCell[][];
  plainText: string;
  /** Anchor of the source range — used by the future cut path to clear. */
  source?: { startRow: number; startCol: number; endRow: number; endCol: number };
}

let internalClip: InternalClip | null = null;

// ── Encoding helpers ───────────────────────────────────────────────────────

function escapeHtml(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function gridToTsv(grid: ClipboardCell[][]): string {
  // Excel's clipboard TSV escapes cells that contain tabs/newlines/quotes by
  // wrapping them in double-quotes and doubling any internal quotes. Skipping
  // that for now — none of our sheets store tabs inside a value.
  return grid.map((row) => row.map((c) => c.value).join("\t")).join("\n");
}

function gridToHtml(grid: ClipboardCell[][]): string {
  const rows = grid
    .map(
      (row) =>
        "<tr>" +
        row.map((c) => `<td>${escapeHtml(c.value)}</td>`).join("") +
        "</tr>",
    )
    .join("");
  return `<table>${rows}</table>`;
}

/** Parse TSV / CSV-ish text into a matrix. Tabs split columns, \n splits rows. */
export function parseTsvToGrid(text: string): ClipboardMatrix {
  const lines = text.split(/\r?\n/);
  // Drop a single trailing empty line (Excel always appends one).
  while (lines.length > 1 && lines[lines.length - 1] === "") lines.pop();
  let cols = 0;
  const grid: ClipboardCell[][] = lines.map((line) => {
    const parts = line.split("\t");
    cols = Math.max(cols, parts.length);
    return parts.map((p) => ({ value: p, formula: null }));
  });
  // Pad short rows so the grid is rectangular.
  for (const row of grid) while (row.length < cols) row.push({ value: "", formula: null });
  return { grid, rows: grid.length, cols, isInternal: false };
}

// ── Public API ─────────────────────────────────────────────────────────────

export interface RangeBounds {
  startRow: number;
  startCol: number;
  endRow: number;
  endCol: number;
}

/** Extract the cells in a given 1-indexed bounding box as a dense grid. */
export function extractRangeGrid(
  cells: Cell[],
  range: RangeBounds,
): ClipboardCell[][] {
  const lookup = new Map<string, Cell>();
  for (const c of cells) lookup.set(`${c.row}:${c.col}`, c);
  const grid: ClipboardCell[][] = [];
  for (let r = range.startRow; r <= range.endRow; r++) {
    const row: ClipboardCell[] = [];
    for (let c = range.startCol; c <= range.endCol; c++) {
      const cell = lookup.get(`${r}:${c}`);
      const valueRaw = cell?.computed_value ?? cell?.value;
      row.push({
        value: valueRaw == null ? "" : String(valueRaw),
        formula: cell?.formula ?? null,
        format_id: cell?.format_id ?? null,
      });
    }
    grid.push(row);
  }
  return grid;
}

/**
 * Copy a range to the system + internal clipboards. Returns the TSV text
 * that was written, primarily for debugging / tests.
 */
export async function copyRangeToClipboard(
  cells: Cell[],
  range: RangeBounds,
): Promise<string> {
  const grid = extractRangeGrid(cells, range);
  const tsv = gridToTsv(grid);
  const html = gridToHtml(grid);

  internalClip = { grid, plainText: tsv, source: { ...range } };

  // Prefer the rich ClipboardItem path (text/plain + text/html); fall back to
  // writeText() for browsers that don't support ClipboardItem (Safari < 13.1).
  try {
    if (typeof ClipboardItem !== "undefined" && navigator.clipboard?.write) {
      await navigator.clipboard.write([
        new ClipboardItem({
          "text/plain": new Blob([tsv], { type: "text/plain" }),
          "text/html": new Blob([html], { type: "text/html" }),
        }),
      ]);
    } else {
      await navigator.clipboard?.writeText(tsv);
    }
  } catch {
    // Some browsers reject clipboard.write when the document doesn't have
    // user-gesture focus. We still kept the internal clipboard alive so
    // in-app paste continues to work even if the system write failed.
  }
  return tsv;
}

/**
 * Read whatever's in the clipboard, returning a normalised matrix.
 * Prefers internal payload (preserves formulas) when system text matches.
 */
export async function readClipboardMatrix(): Promise<ClipboardMatrix | null> {
  // Try to fetch the system clipboard text — if it differs from what we
  // last wrote, the user copied from another app and we should use the
  // external TSV (no formulas to preserve).
  let systemText = "";
  try {
    systemText = (await navigator.clipboard?.readText()) ?? "";
  } catch {
    systemText = "";
  }

  if (
    internalClip &&
    (systemText === "" || systemText === internalClip.plainText)
  ) {
    return {
      grid: internalClip.grid,
      rows: internalClip.grid.length,
      cols: internalClip.grid[0]?.length ?? 0,
      isInternal: true,
    };
  }

  if (systemText) return parseTsvToGrid(systemText);
  return null;
}

/** Snapshot of the source range from the last copy — used by cut. */
export function getInternalClipSource(): RangeBounds | null {
  return internalClip?.source ?? null;
}

/** Clear the internal clipboard (e.g. after a successful cut+paste). */
export function clearInternalClip(): void {
  internalClip = null;
}

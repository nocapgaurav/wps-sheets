"use client";

/**
 * useDataTools — backend-integrated handlers for the Data-ribbon "More" flyout
 * (DataMoreDropdown). Keeps the orchestration out of page.tsx.
 *
 *   textToNumber  — coerce text-that-looks-numeric → numbers (current sheet)
 *   textToColumns — split the key column on delimiters into columns to the right
 *   smartFill     — Flash-Fill: infer a transform from examples in the next column
 *   splitSheet    — one new sheet per distinct value in the key column
 *   mergeSheets   — append every sheet into a new "Merged" sheet
 *
 * Cross-sheet writes use mutationFetcher/fetcher directly (same pattern as the
 * duplicate-distribution flow) since the per-sheet hooks are bound to one sheet.
 */

import { useCallback } from "react";
import { fetcher, mutationFetcher } from "@/sheets/fetcher";
import { usePatchCells } from "@/sheets/hooks/useCells";
import { useCreateSheet } from "@/sheets/hooks/useSheets";
import {
  buildSplitRegex,
  inferSmartRule,
  applySmartRule,
  parseTextToNumber,
} from "@/sheets/dataTools";
import type { DataMoreAction } from "@/app/(editor)/sheets/[workbookId]/components/DataMoreDropdown";

interface CellLike {
  row: number;
  col: number;
  value?: unknown;
  computed_value?: unknown;
  data_type?: string;
}
interface SheetLike {
  id: number;
  name: string;
}
interface RangeRect {
  r1: number;
  r2: number;
  c1: number;
  c2: number;
}

interface UseDataToolsArgs {
  workbookId: number | null | undefined;
  activeSheetId: number | null;
  sheets: SheetLike[];
  cells: CellLike[];
  onSwitchSheet: (sheetId: number) => void;
}

// Grid is GRID_ROWS × 52 cols (AZ). The backend caps a single range read at
// 50k cells (MAX_CELLS_PER_RANGE), so 1000 rows × 52 cols (52k) can't be read
// in one request — we page in 500-row chunks (500 × 52 = 26k, under the cap) to
// cover the whole sheet. A fixed A1:AZ500 window would silently drop rows 501+.
const GRID_ROWS = 1000;
const CHUNK_ROWS = 500;
const cellsUrl = (id: number) => `/api/sheets/sheets/${id}/cells`;

/** Displayed value of a cell as a plain string. */
function strOf(c: CellLike | undefined): string {
  if (!c) return "";
  const v = c.value ?? c.computed_value ?? "";
  return v == null ? "" : String(v);
}

export function useDataTools({
  workbookId,
  activeSheetId,
  sheets,
  cells,
  onSwitchSheet,
}: UseDataToolsArgs) {
  const { trigger: createSheet } = useCreateSheet(workbookId);
  const { trigger: patchCells } = usePatchCells(activeSheetId);

  // Returns true on success, false if the PATCH failed — callers surface the
  // failure instead of reporting success on lost data.
  const writeCells = useCallback(
    async (sheetId: number, updates: { row: number; col: number; value: string }[]): Promise<boolean> => {
      if (updates.length === 0) return true;
      try {
        await mutationFetcher(cellsUrl(sheetId), {
          arg: { method: "PATCH", body: { updates } },
        });
        return true;
      } catch {
        return false;
      }
    },
    [],
  );

  // Read EVERY populated cell of a sheet, paging in 500-row chunks so we cover
  // the full grid without tripping the backend's 50k-cell range cap. (Reads the
  // whole 1000-row height — a single A1:AZ500 fetch would silently miss rows
  // 501+ when merging.) A failed chunk REJECTS rather than resolving to []  so a
  // transient read error can't silently drop rows/sheets from a merge.
  const readAllCells = useCallback(async (sheetId: number): Promise<CellLike[]> => {
    const all: CellLike[] = [];
    for (let start = 1; start <= GRID_ROWS; start += CHUNK_ROWS) {
      const end = Math.min(start + CHUNK_ROWS - 1, GRID_ROWS);
      const data = await fetcher<{ cells: CellLike[] }>(
        `${cellsUrl(sheetId)}?range=${encodeURIComponent(`A${start}:AZ${end}`)}`,
      );
      all.push(...data.cells);
    }
    return all;
  }, []);

  const run = useCallback(
    async (action: DataMoreAction, rect: RangeRect): Promise<string | null> => {
      if (activeSheetId == null) return null;
      const { r1, r2, c1, c2 } = rect;
      const inRange = cells.filter(
        (c) => c.row >= r1 && c.row <= r2 && c.col >= c1 && c.col <= c2,
      );
      const cellAt = (row: number, col: number) =>
        cells.find((c) => c.row === row && c.col === col);
      const WRITE_FAILED = "Couldn't save changes to the sheet — please try again.";

      switch (action.kind) {
        case "textToNumber": {
          // Convert text cells whose content reads as a number (handles
          // "1,234", "$10", "50%", " 5 " — see parseTextToNumber). Cells that
          // are ALREADY numbers (or blank) are nothing to do — not an error;
          // only genuinely-unconvertible text (e.g. "abc") warrants a message.
          const updates: { row: number; col: number; value: string }[] = [];
          let unconvertibleText = 0;
          for (const c of inRange) {
            if (c.data_type === "number") continue; // already numeric — skip
            const raw = strOf(c).trim();
            if (raw === "") continue; // blank — skip
            const n = parseTextToNumber(raw);
            if (n === null) {
              unconvertibleText++;
              continue;
            }
            updates.push({ row: c.row, col: c.col, value: String(n) });
          }
          if (updates.length) {
            try { await patchCells({ updates }); } catch { return WRITE_FAILED; }
            return null;
          }
          // Nothing converted: only warn if there was text that couldn't parse;
          // an all-numeric / empty selection is a silent no-op (WPS parity).
          return unconvertibleText > 0
            ? "No text values could be converted to numbers."
            : null;
        }

        case "textToColumns": {
          // Split the key column on common delimiters, writing parts to the
          // right (auto-detects comma / tab / semicolon / pipe / space).
          const regex = buildSplitRegex([",", "\t", ";", "|", " "]);
          if (!regex) return null;
          const writes: { row: number; col: number; value: string }[] = [];
          for (let row = r1; row <= r2; row++) {
            const raw = strOf(cellAt(row, c1));
            if (raw === "") continue;
            const parts = raw.split(regex).map((p) => p.trim()).filter((p) => p.length > 0);
            if (parts.length <= 1) continue;
            parts.forEach((p, idx) => writes.push({ row, col: c1 + idx, value: p }));
          }
          if (writes.length) {
            try { await patchCells({ updates: writes }); } catch { return WRITE_FAILED; }
          }
          return writes.length ? null : "Nothing to split — no delimiters found in the column.";
        }

        case "smartFill": {
          // Flash Fill: source = key column, target = the column to its right.
          const srcCol = c1;
          const tgtCol = c1 + 1;
          const pairs: { source: string; example: string }[] = [];
          const toFill: { row: number; source: string }[] = [];
          for (let row = r1; row <= r2; row++) {
            const source = strOf(cellAt(row, srcCol));
            if (source.trim() === "") continue;
            const example = strOf(cellAt(row, tgtCol));
            if (example.trim() !== "") pairs.push({ source, example });
            else toFill.push({ row, source });
          }
          if (pairs.length === 0)
            return "Type an example in the column to the right, then run Smart Fill.";
          const rule = inferSmartRule(pairs);
          if (!rule) return "Couldn't detect a pattern from the examples.";
          const updates = toFill.map((t) => ({
            row: t.row,
            col: tgtCol,
            value: applySmartRule(rule, t.source),
          }));
          if (updates.length) {
            try { await patchCells({ updates }); } catch { return WRITE_FAILED; }
          }
          return updates.length ? null : "Smart Fill — nothing left to fill.";
        }

        case "splitSheet": {
          // One new sheet per distinct value in the key column (c1). Row r1 is
          // treated as the header and copied onto every split sheet.
          if (r2 <= r1) return "Select a range with a header row and data rows.";
          const groups = new Map<string, number[]>(); // key → data row numbers
          for (let row = r1 + 1; row <= r2; row++) {
            const key = strOf(cellAt(row, c1)).trim();
            if (key === "") continue;
            if (!groups.has(key)) groups.set(key, []);
            groups.get(key)!.push(row);
          }
          if (groups.size === 0) return "No values found in the first column to split by.";
          const header = (row: number) =>
            Array.from({ length: c2 - c1 + 1 }, (_, i) => strOf(cellAt(row, c1 + i)));
          const headerCells = header(r1);
          let firstNewId: number | null = null;
          for (const [key, rows] of groups.entries()) {
            const sheet = await createSheet({ name: key.slice(0, 31) || "Split" });
            if (!sheet) continue;
            if (firstNewId == null) firstNewId = sheet.id;
            const updates: { row: number; col: number; value: string }[] = [];
            headerCells.forEach((v, i) => { if (v !== "") updates.push({ row: 1, col: i + 1, value: v }); });
            rows.forEach((srcRow, ri) => {
              for (let i = 0; i < c2 - c1 + 1; i++) {
                const v = strOf(cellAt(srcRow, c1 + i));
                if (v !== "") updates.push({ row: ri + 2, col: i + 1, value: v });
              }
            });
            const ok = await writeCells(sheet.id, updates);
            if (!ok) return `Created the split sheets but couldn't write "${key}" — ${WRITE_FAILED}`;
          }
          if (firstNewId != null) onSwitchSheet(firstNewId);
          return `Split into ${groups.size} sheet${groups.size > 1 ? "s" : ""}.`;
        }

        case "mergeSheets": {
          // Append every sheet into a new "Merged" sheet. The first sheet keeps
          // its header (row 1); later sheets contribute data rows only.
          if (sheets.length < 2) return "Need at least two sheets to merge.";
          const merged = await createSheet({ name: "Merged" });
          if (!merged) return "Could not create the merged sheet.";
          const updates: { row: number; col: number; value: string }[] = [];
          let outRow = 1;
          for (let si = 0; si < sheets.length; si++) {
            const s = sheets[si];
            if (s.id === merged.id) continue;
            let sheetCells: CellLike[];
            try {
              sheetCells = await readAllCells(s.id);
            } catch {
              // A failed read must not silently drop a source sheet — abort and
              // surface the error instead of persisting a partial merge.
              return `Couldn't read "${s.name}" to merge — please try again.`;
            }
            const rows = [...new Set(sheetCells.map((c) => c.row))].sort((a, b) => a - b);
            const startRow = si === 0 ? 0 : 1; // skip header on later sheets
            for (let ri = startRow; ri < rows.length; ri++) {
              const srcRow = rows[ri];
              for (const c of sheetCells.filter((c) => c.row === srcRow)) {
                const v = strOf(c);
                if (v !== "") updates.push({ row: outRow, col: c.col, value: v });
              }
              outRow += 1;
            }
          }
          const ok = await writeCells(merged.id, updates);
          if (!ok) return WRITE_FAILED;
          onSwitchSheet(merged.id);
          return `Merged ${sheets.length} sheets.`;
        }

        case "group":
          return "Group is coming next — it needs persistent outline state.";
      }
    },
    [activeSheetId, cells, sheets, patchCells, createSheet, writeCells, readAllCells, onSwitchSheet],
  );

  return { run };
}

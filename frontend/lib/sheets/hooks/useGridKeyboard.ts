"use client";

import { useEffect, useRef } from "react";
import type {
  CellRef,
  SelectionRange,
} from "@/app/(editor)/sheets/[workbookId]/types";

export interface GridKeyboardOptions {
  /** Active only when not editing a cell and the doc is editable. */
  enabled: boolean;
  selection: SelectionRange;
  rowCount: number;
  colCount: number;
  /** Collapse selection to a single cell (plain move / Tab / Enter / jump). */
  selectCell: (ref: CellRef) => void;
  /** Extend the focus end of the selection (Shift+Arrow). */
  extendSelection: (ref: CellRef) => void;
  /** Ctrl/Cmd+Arrow jump-to-data-edge from `from` in (dRow,dCol) direction. */
  findDataEdge: (from: CellRef, dRow: number, dCol: number) => CellRef;
  /** Ctrl/Cmd+D — clear the contents of the current selection. */
  clearSelection: () => void;
  /** Rows collapsed by an active "By Item" filter — vertical moves step over
   *  them so the cursor never lands on an invisible row. */
  isRowHidden?: (row: number) => boolean;
  /** The merged range covering (row,col), or null. Lets navigation treat a
   *  merge as a single unit (move off its edge, snap onto whole merges). */
  mergeAt?: (
    row: number,
    col: number,
  ) =>
    | { top_row: number; left_col: number; bottom_row: number; right_col: number }
    | null;
  /** Select an arbitrary rectangle (anchor → focus). Used when a perpendicular
   *  move off a merge spans the merge's cross-axis, and to snap onto merges. */
  selectRange?: (anchor: CellRef, focus: CellRef) => void;
}

/**
 * Excel/WPS-parity grid navigation. Installs ONE document keydown listener
 * (reads latest props via a ref so it never restacks) and translates keys to
 * selection moves:
 *   • Arrows           → move active cell (Shift = extend, Ctrl/Cmd = jump)
 *   • Tab / Shift+Tab  → move right / left
 *   • Enter / Shift+Enter → move down / up
 *   • Ctrl/Cmd + D     → delete selection contents
 *
 * Lives in lib/sheets/hooks (LLD) so the 2,900-line page.tsx doesn't grow.
 */
export function useGridKeyboard(opts: GridKeyboardOptions) {
  const ref = useRef(opts);
  ref.current = opts;

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      const o = ref.current;
      if (!o.enabled) return;

      const t = e.target as HTMLElement | null;
      const tag = t?.tagName?.toLowerCase();
      if (tag === "input" || tag === "textarea" || t?.isContentEditable) return;

      const meta = e.metaKey || e.ctrlKey;
      const shift = e.shiftKey;
      const { selection, rowCount, colCount } = o;
      const cur = selection.focus;

      const clampRef = (r: number, c: number): CellRef => ({
        row: Math.min(Math.max(1, r), rowCount),
        col: Math.min(Math.max(1, c), colCount),
      });

      // Ctrl/Cmd + D → clear selection contents (WPS uses Cmd+D for delete).
      if (meta && (e.key === "d" || e.key === "D")) {
        e.preventDefault();
        o.clearSelection();
        return;
      }
      // Leave other Alt/Option combos to their owners.
      if (e.altKey) return;

      let dRow = 0;
      let dCol = 0;
      switch (e.key) {
        case "ArrowUp":
          dRow = -1;
          break;
        case "ArrowDown":
          dRow = 1;
          break;
        case "ArrowLeft":
          dCol = -1;
          break;
        case "ArrowRight":
          dCol = 1;
          break;
        case "Tab":
          dCol = shift ? -1 : 1;
          break;
        case "Enter":
          dRow = shift ? -1 : 1;
          break;
        default:
          return; // not a navigation key — let other handlers run
      }

      e.preventDefault();
      const isArrow = e.key.startsWith("Arrow");

      // ── Merge-aware navigation ─────────────────────────────────────────────
      // When the WHOLE active selection is a merged range, move off the relevant
      // EDGE of the merge (not selection.focus, which is its bottom-right corner
      // and would drift the cursor into the wrong row/column). A perpendicular
      // arrow move spans the merge's cross-axis in the target row/col (e.g. ↓
      // from a 2-col merge selects the 2 cells in the row below); the result is
      // a plain range, so the next arrow collapses to single-cell movement.
      // Enter/Tab still step to a single cell, anchored on the merge's top-left.
      const sr1 = Math.min(selection.anchor.row, selection.focus.row);
      const sr2 = Math.max(selection.anchor.row, selection.focus.row);
      const sc1 = Math.min(selection.anchor.col, selection.focus.col);
      const sc2 = Math.max(selection.anchor.col, selection.focus.col);
      const am = o.mergeAt?.(sr1, sc1) ?? null;
      const mergeSelected =
        !!am &&
        am.top_row === sr1 &&
        am.bottom_row === sr2 &&
        am.left_col === sc1 &&
        am.right_col === sc2;

      if (mergeSelected && !shift && !(isArrow && meta) && o.selectRange) {
        if (dRow !== 0) {
          const tr = Math.min(Math.max(1, dRow > 0 ? sr2 + dRow : sr1 + dRow), rowCount);
          if (isArrow) o.selectRange({ row: tr, col: sc1 }, { row: tr, col: sc2 });
          else o.selectCell({ row: tr, col: sc1 }); // Enter → single, anchor col
        } else {
          const tc = Math.min(Math.max(1, dCol > 0 ? sc2 + dCol : sc1 + dCol), colCount);
          if (isArrow) o.selectRange({ row: sr1, col: tc }, { row: sr2, col: tc });
          else o.selectCell({ row: sr1, col: tc }); // Tab → single, anchor row
        }
        return;
      }

      let target =
        isArrow && meta
          ? o.findDataEdge(cur, dRow, dCol)
          : clampRef(cur.row + dRow, cur.col + dCol);

      // For a plain vertical step, skip over filter-hidden (0-height) rows so
      // the cursor lands on the next visible row (Excel parity).
      if (dRow !== 0 && !(isArrow && meta) && o.isRowHidden) {
        let r = cur.row + dRow;
        while (r >= 1 && r <= rowCount && o.isRowHidden(r)) r += dRow;
        target = clampRef(r, cur.col);
      }

      // Shift+Arrow extends the range; everything else collapses to a cell —
      // but a target landing inside a merge snaps to the whole merge (so e.g.
      // ↑ from below a merge selects the merge as one unit, name box = top-left).
      if (isArrow && shift) {
        o.extendSelection(target);
      } else {
        const tm = o.mergeAt?.(target.row, target.col) ?? null;
        if (tm && o.selectRange) {
          o.selectRange(
            { row: tm.top_row, col: tm.left_col },
            { row: tm.bottom_row, col: tm.right_col },
          );
        } else {
          o.selectCell(target);
        }
      }
    }

    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, []);
}

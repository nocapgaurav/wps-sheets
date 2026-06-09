"use client";

/**
 * RowColMenu — the Insert ▸ "Row & Column" dropdown. Matches the WPS reference:
 * Insert Rows/Columns (count defaults to the selection span), Delete, Row
 * Height / Column Width / Standard Column Width (value + unit + apply), AutoFit.
 * When whole rows are selected the column actions grey out (and vice-versa).
 */

import { useState } from "react";
import {
  useInsertRow,
  useDeleteRow,
  useInsertColumn,
  useDeleteColumn,
  useCells,
} from "@/sheets/hooks/useCells";
import { useUpsertRowHeight, useRowHeights } from "@/sheets/hooks/useRowHeights";
import { useUpsertColumnWidth, useColumnWidths } from "@/sheets/hooks/useColumnWidths";
import { useUpdateSheet } from "@/sheets/hooks/useSheets";
import { FULL_SHEET_RANGE, type SelectionRange } from "../../../types";
import {
  InsertRowAboveIcon,
  InsertRowBelowIcon,
  InsertColLeftIcon,
  InsertColRightIcon,
  DeleteRowIcon,
  DeleteColIcon,
  RowHeightIcon,
  ColWidthIcon,
  AutoFitIcon,
} from "./icons";

const GRID_ROWS = 1000;
const GRID_COLS = 52;

const ptToPx = (pt: number) => Math.round(pt * (96 / 72));
const charToPx = (ch: number) => Math.round(ch * 7 + 5);
// Inverse conversions for prefilling the inputs from the current size.
const pxToPt = (px: number) => Math.round((px * (72 / 96)) * 10) / 10;
const pxToChar = (px: number) => Math.round(((px - 5) / 7) * 100) / 100;
// WPS defaults shown when a row/column has no explicit override yet.
const DEFAULT_ROW_PT = "13.5";
const DEFAULT_COL_CH = "8.18";
// Keep only digits + a single decimal point (rejects "8.18jf"). Allows an empty
// string mid-edit so the field can be cleared and retyped.
const sanitizeNumeric = (raw: string) => {
  const cleaned = raw.replace(/[^0-9.]/g, "");
  const firstDot = cleaned.indexOf(".");
  if (firstDot === -1) return cleaned;
  // Drop any decimal points after the first.
  return cleaned.slice(0, firstDot + 1) + cleaned.slice(firstDot + 1).replace(/\./g, "");
};

interface RowColMenuProps {
  onClose: () => void;
  sheetId: number | null;
  cell: { row: number; col: number } | null;
  selection: SelectionRange | null;
  /** Sheet-wide default column width (px) — prefills "Standard Column Width"
   *  so confirming the shown value is a no-op (no surprise resize). */
  defaultColWidthPx?: number;
}

export function RowColMenu({ onClose, sheetId, cell, selection, defaultColWidthPx }: RowColMenuProps) {
  const { trigger: insertRow } = useInsertRow(sheetId);
  const { trigger: deleteRow } = useDeleteRow(sheetId);
  const { trigger: insertCol } = useInsertColumn(sheetId);
  const { trigger: deleteCol } = useDeleteColumn(sheetId);
  const { trigger: upsertRowHeight } = useUpsertRowHeight(sheetId);
  const { trigger: upsertColumnWidth } = useUpsertColumnWidth(sheetId);
  const { trigger: updateSheet } = useUpdateSheet(sheetId);
  const { rowHeights } = useRowHeights(sheetId);
  const { columnWidths } = useColumnWidths(sheetId);
  // Full-sheet range so AutoFit row/column sizing scans content in all rows
  // (1–1000), not just the A1:AZ500 viewport.
  const { cells } = useCells(sheetId, sheetId != null ? FULL_SHEET_RANGE : null);

  // Selection span → default insert counts + which axis is "fully" selected.
  const r = cell?.row ?? selection?.anchor.row ?? 1;
  const c = cell?.col ?? selection?.anchor.col ?? 1;
  const minR = selection ? Math.min(selection.anchor.row, selection.focus.row) : r;
  const maxR = selection ? Math.max(selection.anchor.row, selection.focus.row) : r;
  const minC = selection ? Math.min(selection.anchor.col, selection.focus.col) : c;
  const maxC = selection ? Math.max(selection.anchor.col, selection.focus.col) : c;
  const selRows = maxR - minR + 1;
  const selCols = maxC - minC + 1;
  const isRowSel = minC <= 1 && maxC >= GRID_COLS; // whole rows selected
  const isColSel = minR <= 1 && maxR >= GRID_ROWS; // whole columns selected
  const rowsDisabled = isColSel; // column selection → row inserts irrelevant
  const colsDisabled = isRowSel; // row selection → column inserts irrelevant

  const [rowCount, setRowCount] = useState(Math.max(1, selRows));
  const [colCount, setColCount] = useState(Math.max(1, selCols));
  // Prefill from the CURRENT size of the target row/column (so reopening the
  // menu reflects the applied value, not a hardcoded default). Falls back to the
  // WPS default when the row/column has no explicit override.
  const currentRowPx = rowHeights.find((h) => h.row_index === minR)?.height_px;
  const currentColPx = columnWidths.find((w) => w.col_index === minC)?.width_px;
  const [rowH, setRowH] = useState(
    currentRowPx != null ? String(pxToPt(currentRowPx)) : DEFAULT_ROW_PT,
  );
  const [colW, setColW] = useState(
    currentColPx != null ? String(pxToChar(currentColPx)) : DEFAULT_COL_CH,
  );
  // Prefill the standard width from the sheet's CURRENT default (so confirming
  // the shown value doesn't silently resize every column). Falls back to the
  // WPS default when not provided.
  const [stdW, setStdW] = useState(
    defaultColWidthPx != null ? String(pxToChar(defaultColWidthPx)) : DEFAULT_COL_CH,
  );

  const ready = sheetId != null;
  // Await the mutation BEFORE closing — closing unmounts this component (and
  // its SWR-mutation hooks), so firing-then-closing cancelled the request's
  // cache invalidation and the grid never refetched (= "nothing happens").
  const run = async (fn: () => Promise<unknown>) => {
    if (ready) {
      try {
        await fn();
      } catch (err) {
        console.error("Row/Column action failed:", err);
      }
    }
    onClose();
  };

  const autofitRow = () => {
    let maxFont = 11;
    for (const cc of cells) if (cc.row === minR) maxFont = Math.max(maxFont, cc.format?.font_size ?? 11);
    return upsertRowHeight({ row_index: minR, height_px: Math.round(maxFont * 1.33) + 6 });
  };
  const autofitCol = () => {
    let maxLen = 2;
    for (const cc of cells) {
      if (cc.col !== minC) continue;
      const v = cc.computed_value ?? cc.value;
      if (v != null) maxLen = Math.max(maxLen, String(v).length);
    }
    return upsertColumnWidth({ col_index: minC, width_px: Math.max(40, Math.min(400, maxLen * 7 + 14)) });
  };

  return (
    <div
      className="rounded-[6px] border border-[#e5e7eb] bg-white py-1 shadow-[0_8px_24px_rgba(0,0,0,0.16)]"
      style={{ minWidth: 252, fontSize: 13 }}
    >
      <InsertItem
        icon={<InsertRowAboveIcon />} label="Insert Rows Above" disabled={rowsDisabled}
        count={rowCount} setCount={setRowCount}
        onApply={() => run(() => insertRow({ at: minR, count: rowCount, direction: "above" }))}
      />
      <InsertItem
        icon={<InsertRowBelowIcon />} label="Insert Rows Below" disabled={rowsDisabled}
        count={rowCount} setCount={setRowCount}
        onApply={() => run(() => insertRow({ at: maxR, count: rowCount, direction: "below" }))}
      />
      <InsertItem
        icon={<InsertColLeftIcon />} label="Insert Columns Left" disabled={colsDisabled}
        count={colCount} setCount={setColCount}
        onApply={() => run(() => insertCol({ at: minC, count: colCount, direction: "above" }))}
      />
      <InsertItem
        icon={<InsertColRightIcon />} label="Insert Columns Right" disabled={colsDisabled}
        count={colCount} setCount={setColCount}
        onApply={() => run(() => insertCol({ at: maxC, count: colCount, direction: "below" }))}
      />

      <PlainItem icon={<DeleteRowIcon />} label="Delete Rows" disabled={rowsDisabled}
        onClick={() => run(() => deleteRow({ start: minR, count: selRows }))} />
      <PlainItem icon={<DeleteColIcon />} label="Delete Columns" disabled={colsDisabled}
        onClick={() => run(() => deleteCol({ start: minC, count: selCols }))} />

      <ValueItem icon={<RowHeightIcon />} label="Row Height" disabled={rowsDisabled}
        value={rowH} setValue={setRowH} unit="pt"
        onApply={() => run(() => upsertRowHeight({ row_index: minR, height_px: ptToPx(Number(rowH) || 13.5) }))} />
      <PlainItem icon={<AutoFitIcon />} label="AutoFit Row Height" disabled={rowsDisabled}
        onClick={() => run(autofitRow)} />
      <ValueItem icon={<ColWidthIcon />} label="Column Width" disabled={colsDisabled}
        value={colW} setValue={setColW} unit="Char"
        onApply={() => run(() => upsertColumnWidth({ col_index: minC, width_px: charToPx(Number(colW) || 8.18) }))} />
      <PlainItem icon={<AutoFitIcon />} label="AutoFit Column Width" disabled={colsDisabled}
        onClick={() => run(autofitCol)} />
      {/* Standard Column Width sets the SHEET-WIDE default (not a single
          column) — every column without an explicit width override adopts it,
          while manually-resized columns keep their width. WPS parity. */}
      <ValueItem icon={<ColWidthIcon />} label="Standard Column Width" disabled={colsDisabled}
        value={stdW} setValue={setStdW} unit="Char"
        onApply={() => run(() => updateSheet({ default_column_width_px: charToPx(Number(stdW) || 8.18) }))} />
    </div>
  );
}

const ROW = "flex items-center gap-2.5 px-3 py-1.5";
const LABEL = "flex-1 text-left text-[13px] whitespace-nowrap";

function PlainItem({ icon, label, onClick, disabled }: { icon: React.ReactNode; label: string; onClick: () => void; disabled?: boolean }) {
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onClick}
      className={`${ROW} w-full ${disabled ? "cursor-default opacity-40" : "hover:bg-[#f3f4f6]"}`}
    >
      <span className="flex h-4 w-4 items-center justify-center text-[#5f6368]">{icon}</span>
      <span className={`${LABEL} text-[#1f2329]`}>{label}</span>
    </button>
  );
}

function ApplyTick({ onClick, disabled }: { onClick: () => void; disabled?: boolean }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      title="Apply"
      className={`flex h-5 w-5 items-center justify-center rounded ${disabled ? "opacity-30" : "text-[#107c41] hover:bg-[#e6f4ea]"}`}
    >
      <svg viewBox="0 0 16 16" width={13} height={13} fill="none" stroke="currentColor" strokeWidth="1.8">
        <path d="M3.5 8.5l3 3 6-7" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </button>
  );
}

function InsertItem({
  icon, label, count, setCount, onApply, disabled,
}: {
  icon: React.ReactNode; label: string; count: number; setCount: (n: number) => void; onApply: () => void; disabled?: boolean;
}) {
  return (
    <div className={`${ROW} ${disabled ? "opacity-40" : "hover:bg-[#f3f4f6]"}`}>
      <span className="flex h-4 w-4 items-center justify-center text-[#5f6368]">{icon}</span>
      <button type="button" disabled={disabled} onClick={onApply} className={`${LABEL} text-[#1f2329] ${disabled ? "cursor-default" : "cursor-pointer"}`}>{label}</button>
      <input
        type="number" min={1} max={100} value={count} disabled={disabled}
        onChange={(e) => setCount(Math.max(1, Math.min(100, Number(e.target.value) || 1)))}
        onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); onApply(); } }}
        className="h-[22px] w-[52px] rounded border border-[#d1d5db] px-1.5 text-center text-[12px] disabled:bg-[#f3f4f6]"
      />
      <ApplyTick onClick={onApply} disabled={disabled} />
    </div>
  );
}

function ValueItem({
  icon, label, value, setValue, unit, onApply, disabled,
}: {
  icon: React.ReactNode; label: string; value: string; setValue: (v: string) => void; unit: string; onApply: () => void; disabled?: boolean;
}) {
  return (
    <div className={`${ROW} ${disabled ? "opacity-40" : "hover:bg-[#f3f4f6]"}`}>
      <span className="flex h-4 w-4 items-center justify-center text-[#5f6368]">{icon}</span>
      <button type="button" disabled={disabled} onClick={onApply} className={`${LABEL} text-[#1f2329] ${disabled ? "cursor-default" : "cursor-pointer"}`}>{label}</button>
      <input
        inputMode="decimal"
        value={value} disabled={disabled}
        onChange={(e) => setValue(sanitizeNumeric(e.target.value))}
        onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); onApply(); } }}
        className="h-[22px] w-[48px] rounded border border-[#d1d5db] px-1.5 text-center text-[12px] disabled:bg-[#f3f4f6]"
      />
      <span className="text-[11px] text-[#9aa0a6]">{unit}</span>
      <ApplyTick onClick={onApply} disabled={disabled} />
    </div>
  );
}

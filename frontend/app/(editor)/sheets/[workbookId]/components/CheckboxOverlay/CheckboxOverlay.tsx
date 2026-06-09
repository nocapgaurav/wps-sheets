"use client";

/**
 * CheckboxOverlay — renders a checkbox on every cell flagged as a checkbox
 * (sheets_checkboxes marks WHICH cells are checkboxes; the CHECKED STATE is the
 * cell's own value: 1 = checked, 0/empty = unchecked — matching WPS, where the
 * formula bar shows the number). Clicking toggles the cell value via the
 * parent's undoable patch.
 */

import type { Checkbox } from "@/sheets/types/Checkbox";

const BOX = 15;

interface CheckboxOverlayProps {
  checkboxes: Checkbox[];
  getColLeft: (col: number) => number;
  getRowTop: (row: number) => number;
  getColWidth: (col: number) => number;
  getRowHeight: (row: number) => number;
  /** Checked state derived from the cell value (1 = checked). */
  isChecked: (row: number, col: number) => boolean;
  /** Toggle the cell value (writes 1/0 through the undoable cell patch). */
  onToggle: (row: number, col: number, nextChecked: boolean) => void;
  /** Cell currently being edited — its checkbox box is hidden so the inline
   *  editor isn't obscured and the box's click handler can't swallow typing. */
  editingCell?: { row: number; col: number } | null;
}

export function CheckboxOverlay({
  checkboxes,
  getColLeft,
  getRowTop,
  getColWidth,
  getRowHeight,
  isChecked,
  onToggle,
  editingCell,
}: CheckboxOverlayProps) {
  // Defensive: a transient render (e.g. before the checkboxes list resolves)
  // can pass `undefined`; never crash the whole grid over it.
  if (!checkboxes || checkboxes.length === 0) return null;
  return (
    <>
      {checkboxes.map((cb) => {
        // Skip the box on the actively-edited cell — it sits above the editor
        // (higher z-index) and would otherwise block the caret and keystrokes.
        if (editingCell && editingCell.row === cb.row && editingCell.col === cb.col) {
          return null;
        }
        // Center the box in the cell (WPS parity).
        const left = getColLeft(cb.col) + Math.max(0, (getColWidth(cb.col) - BOX) / 2);
        const top = getRowTop(cb.row) + Math.max(0, (getRowHeight(cb.row) - BOX) / 2);
        return (
          <CheckboxBox
            key={cb.id}
            row={cb.row}
            col={cb.col}
            checked={isChecked(cb.row, cb.col)}
            onToggle={onToggle}
            left={left}
            top={top}
          />
        );
      })}
    </>
  );
}

function CheckboxBox({
  row,
  col,
  checked,
  onToggle,
  left,
  top,
}: {
  row: number;
  col: number;
  checked: boolean;
  onToggle: (row: number, col: number, nextChecked: boolean) => void;
  left: number;
  top: number;
}) {
  const onClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    onToggle(row, col, !checked);
  };

  // WPS reference: vivid blue fill + white check when checked; white box with a
  // grey border when unchecked. Single rounded-square style.
  const BLUE = "#3C6FF0";
  return (
    <div
      onClick={onClick}
      role="checkbox"
      aria-checked={checked}
      title={`Checkbox at row ${row}, col ${col}`}
      style={{
        position: "absolute",
        left,
        top,
        width: 15,
        height: 15,
        borderRadius: 3,
        background: checked ? BLUE : "#fff",
        border: `1.5px solid ${checked ? BLUE : "#aab0b6"}`,
        cursor: "pointer",
        zIndex: 35,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      {checked && (
        <svg viewBox="0 0 12 12" width="10" height="10" aria-hidden="true">
          <path d="M2 6.5L5 9.5L10 3.5" stroke="#fff" strokeWidth="1.8" fill="none" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      )}
    </div>
  );
}

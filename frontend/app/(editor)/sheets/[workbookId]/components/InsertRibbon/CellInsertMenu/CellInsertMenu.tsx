"use client";

/**
 * CellInsertMenu — Insert/Delete cells over the current selection, shifting the
 * selected rectangle (Excel/WPS parity). Matches the WPS reference exactly:
 * four rows with icons + a divider between the Insert and Delete groups.
 *
 *   Insert Cells and Shift Cells Right  → POST /cells/shift (insert-right)
 *   Insert Cells and Shift Cells Down   → POST /cells/shift (insert-down)
 *   ──────────
 *   Delete Cells and Shift Cells Left   → POST /cells/shift (delete-left)
 *   Delete Cells and Shift Cells Up     → POST /cells/shift (delete-up)
 *
 * Whole-row / whole-column insert+delete live under the "Row & Column"
 * dropdown, NOT here — matching the reference.
 */

import { RibbonMenuList, type RibbonMenuItem } from "../RibbonMenuList";
import { useShiftCells } from "@/sheets/hooks/useCells";
import type { CellShiftOperation } from "@/sheets/types/Cell";
import {
  InsertShiftRightIcon,
  InsertShiftDownIcon,
  DeleteShiftLeftIcon,
  DeleteShiftUpIcon,
} from "./icons";

/** Inclusive selection rectangle in 1-based row/col coordinates. */
export interface CellRangeRect {
  r1: number;
  c1: number;
  r2: number;
  c2: number;
}

interface CellInsertMenuProps {
  onClose: () => void;
  sheetId: number | null;
  /** The full selection rectangle. Shift ops act on this whole range. */
  range: CellRangeRect | null;
}

const ICON_CLS = "h-[18px] w-[18px]";

const ITEMS: RibbonMenuItem[] = [
  { key: "insert-right", label: "Insert Cells and Shift Cells Right", icon: <InsertShiftRightIcon className={ICON_CLS} /> },
  { key: "insert-down", label: "Insert Cells and Shift Cells Down", icon: <InsertShiftDownIcon className={ICON_CLS} /> },
  { key: "div", label: "", divider: true },
  { key: "delete-left", label: "Delete Cells and Shift Cells Left", icon: <DeleteShiftLeftIcon className={ICON_CLS} /> },
  { key: "delete-up", label: "Delete Cells and Shift Cells Up", icon: <DeleteShiftUpIcon className={ICON_CLS} /> },
];

export function CellInsertMenu({ onClose, sheetId, range }: CellInsertMenuProps) {
  const { trigger: shiftCells } = useShiftCells(sheetId);

  const handle = (key: string) => {
    if (sheetId && range && key !== "div") {
      const { r1, c1, r2, c2 } = range;
      shiftCells({ r1, c1, r2, c2, operation: key as CellShiftOperation }).catch(console.error);
    }
    onClose();
  };

  return <RibbonMenuList items={ITEMS} minWidth={248} onItemClick={handle} />;
}

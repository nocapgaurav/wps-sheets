"use client";

// FOUNDATION: Adapted from rl_components/excel/components/FormulaBar/FormulaBar.tsx
// Simplified: same region layout (NameBox + fx + formula entry) with WPS design tokens.

import { NameBox } from "./NameBox";
import { FxButton } from "./FxButton";
import { FormulaEntry } from "./FormulaEntry";
import { ChevronDownIcon } from "@/sheets/ui/icons/AppIcons";

interface FormulaBarProps {
  cellRef: string;
  formulaValue: string;
  isEditing: boolean;
  onCellRefChange: (value: string) => void;
  onCellRefCommit: () => void;
  onFormulaChange: (value: string) => void;
  onFormulaKeyDown: (e: React.KeyboardEvent<HTMLInputElement>) => void;
  onFormulaFocus: () => void;
  onFormulaBlur: () => void;
  onInsertFunction?: () => void;
  /** When the ribbon is collapsed, the formula bar shows a green chevron-down
   *  button on the far right. Clicking it expands the ribbon back. */
  ribbonCollapsed?: boolean;
  onToggleRibbonCollapse?: () => void;
  /** Forwarded to NameBox so "Go to" can focus it for cell-ref entry. */
  nameBoxRef?: React.RefObject<HTMLInputElement | null>;
}

export function FormulaBar({
  cellRef,
  formulaValue,
  isEditing,
  onCellRefChange,
  onCellRefCommit,
  onFormulaChange,
  onFormulaKeyDown,
  onFormulaFocus,
  onFormulaBlur,
  onInsertFunction,
  ribbonCollapsed = false,
  onToggleRibbonCollapse,
  nameBoxRef,
}: FormulaBarProps) {
  return (
    <div className="flex h-[36px] items-stretch border-b border-wps-border bg-[#EEEEEE]">
      <NameBox
        value={cellRef}
        onChange={onCellRefChange}
        onCommit={onCellRefCommit}
        inputRef={nameBoxRef}
      />
      <FxButton onClick={onInsertFunction} />
      <FormulaEntry
        value={formulaValue}
        onChange={onFormulaChange}
        onKeyDown={onFormulaKeyDown}
        onFocus={onFormulaFocus}
        onBlur={onFormulaBlur}
        isEditing={isEditing}
      />
      {ribbonCollapsed && onToggleRibbonCollapse && (
        <button
          type="button"
          title="Expand the Ribbon"
          aria-label="Expand the Ribbon"
          onClick={onToggleRibbonCollapse}
          className="flex shrink-0 items-center justify-center px-3 transition-colors bg-wps-sheets-green text-white hover:brightness-95"
        >
          <ChevronDownIcon className="h-3.5 w-3.5" />
        </button>
      )}
    </div>
  );
}

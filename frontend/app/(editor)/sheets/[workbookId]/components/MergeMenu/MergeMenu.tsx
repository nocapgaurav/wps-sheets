"use client";

import { RibbonDropdown } from "../RibbonDropdown";
import { MergeCellsIcon } from "@/sheets/ui/icons/AppIcons";
import {
  MergeByRowMenuIcon,
  MergeCenterMenuIcon,
  MergeContentMenuIcon,
  MergeSameCellsMenuIcon,
  SplitAndFillMenuIcon,
  UnmergeCellsMenuIcon,
} from "@/sheets/ui/icons/MergeIcons";

export interface MergeMenuProps {
  onMergeCenter?: () => void;
  onMergeSame?: () => void;
  onMergeContent?: () => void;
  onMergeByRow?: () => void;
  onUnmerge?: () => void;
  onSplitFill?: () => void;
  /** Selection spans more than one cell (rows>1 || cols>1). */
  multiCell?: boolean;
  /** Selection spans more than one column (cols>1). */
  multiCol?: boolean;
  /** Selection overlaps at least one merged range. */
  hasMerge?: boolean;
  /** All selected (non-blank) cells share one data type. When false, "Merge the
   *  Same Cells" fades out — there's no single value to keep across mixed types. */
  sameMergeable?: boolean;
}

function MergeMenuItem({
  icon,
  label,
  disabled,
  onClick,
}: {
  icon: React.ReactNode;
  label: string;
  disabled?: boolean;
  onClick?: () => void;
}) {
  return (
    <button
      type="button"
      onClick={disabled ? undefined : onClick}
      disabled={disabled}
      className={[
        "flex w-full items-center gap-2.5 px-3 py-1.5 text-left text-[12px] leading-[18px] whitespace-nowrap",
        disabled
          ? "cursor-default text-[#bcc0c7]"
          : "text-wps-text-primary hover:bg-[#f3f4f6]",
      ].join(" ")}
    >
      <span className="flex h-4 w-4 items-center justify-center shrink-0">{icon}</span>
      {label}
    </button>
  );
}

/** WPS "Merge" ribbon dropdown — six options with contextual enable/disable. */
export function MergeMenu({
  onMergeCenter,
  onMergeSame,
  onMergeContent,
  onMergeByRow,
  onUnmerge,
  onSplitFill,
  multiCell = false,
  multiCol = false,
  hasMerge = false,
  sameMergeable = true,
}: MergeMenuProps) {
  return (
    <RibbonDropdown
      label="Merge"
      icon={<MergeCellsIcon className="h-[18px] w-[18px]" />}
      triggerClassName="h-8 text-[12px]"
      menuWidth={208}
    >
      <MergeMenuItem
        icon={<MergeCenterMenuIcon className="h-4 w-4" />}
        label="Merge & Center"
        disabled={!multiCell}
        onClick={onMergeCenter}
      />
      <MergeMenuItem
        icon={<MergeSameCellsMenuIcon className="h-4 w-4" />}
        label="Merge the Same Cells"
        disabled={!multiCell || !sameMergeable}
        onClick={onMergeSame}
      />
      <MergeMenuItem
        icon={<MergeContentMenuIcon className="h-4 w-4" />}
        label="Merge Content"
        disabled={!multiCell}
        onClick={onMergeContent}
      />
      <MergeMenuItem
        icon={<MergeByRowMenuIcon className="h-4 w-4" />}
        label="Merge by Row"
        disabled={!multiCol}
        onClick={onMergeByRow}
      />
      <MergeMenuItem
        icon={<UnmergeCellsMenuIcon className="h-4 w-4" />}
        label="Unmerge Cells"
        disabled={!hasMerge}
        onClick={onUnmerge}
      />
      <MergeMenuItem
        icon={<SplitAndFillMenuIcon className="h-4 w-4" />}
        label="Split and Fill"
        disabled={!hasMerge}
        onClick={onSplitFill}
      />
    </RibbonDropdown>
  );
}

"use client";

import { useState } from "react";
import {
  DropdownButton,
  NumberStepper,
  RibbonShell,
  SplitButton,
  ToolbarButton,
  ToolbarDivider,
} from "@/app/(editor)/docs/[documentId]/components/primitives";
import {
  BoldIcon,
  FontDecreaseIcon,
  FontIncreaseIcon,
  ItalicIcon,
  RedoIcon,
  UnderlineIcon,
  UndoIcon,
} from "../icons";
import {
  AlignCenterV2Icon,
  AlignDistributedIcon,
  AlignJustifyV2Icon,
  AlignLeftV2Icon,
  AlignRightV2Icon,
  BulletListV2Icon,
  EraserIcon,
  FontColorAIcon,
  FormatPainterIcon,
  GreenInsertIcon,
  HighlightTextIcon,
  IndentDecreaseBlue,
  IndentIncreaseBlue,
  LineHeightIcon,
  MagicWandIcon,
  MagnifierIcon,
  NumberedListV2Icon,
  PrinterIcon,
  StrikeV2Icon,
  SuperscriptIcon,
  TaskCheckIcon,
} from "../icons/RibbonIcons";

export interface HomeRibbonProps {
  fontFamily?: string;
  fontSize?: number | string;
  onFontFamilyChange?: (value: string) => void;
  onFontSizeChange?: (value: number) => void;
  redoDisabled?: boolean;
  onCollapse?: () => void;
}

/**
 * Home tab ribbon. Visual chrome comes from the shared `RibbonShell`
 * primitive — this file just authors the items, in the exact order the WPS
 * reference uses.
 *
 * Group order:
 *   1. Undo / Redo / Format-painter (brush) / Eraser
 *   2. Font / Size / A+ / A−
 *   3. B / I / U / S / A' (superscript) / highlight / font-color
 *   4. "Text" style picker
 *   5. Align L / C / R / J / Distributed · LineHeight · Indent− · Indent+ · ☑ · Bullets · Numbered
 *   6. ⊕ Insert (green) · MagicWand · Find · Printer
 */
export function HomeRibbon({
  fontFamily = "Arial",
  fontSize = 10.5,
  onFontFamilyChange,
  onFontSizeChange,
  redoDisabled = true,
  onCollapse,
}: HomeRibbonProps) {
  const [active, setActive] = useState<Set<string>>(new Set(["justify"]));
  const toggle = (key: string) =>
    setActive((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  const setAlign = (
    key: "align-left" | "align-center" | "align-right" | "justify" | "distributed",
  ) =>
    setActive((prev) => {
      const next = new Set(prev);
      ["align-left", "align-center", "align-right", "justify", "distributed"].forEach((k) =>
        next.delete(k),
      );
      next.add(key);
      return next;
    });

  return (
    <RibbonShell onCollapse={onCollapse}>
      {/* Group 1: Undo / Redo / Brush / Eraser */}
      <ToolbarButton icon={<UndoIcon size={16} />} label="Undo" />
      <ToolbarButton
        icon={<RedoIcon size={16} />}
        label="Redo"
        disabled={redoDisabled}
        className={redoDisabled ? "cursor-not-allowed opacity-30 hover:bg-transparent" : ""}
      />
      <ToolbarButton icon={<FormatPainterIcon size={16} />} label="Format painter" />
      <ToolbarButton icon={<EraserIcon size={16} />} label="Clear formatting" />
      <ToolbarDivider />

      {/* Group 2: Font / Size / A+ / A− */}
      <DropdownButton
        label={fontFamily}
        width={88}
        onClick={() => onFontFamilyChange?.(fontFamily)}
      />
      <NumberStepper
        value={fontSize}
        onChange={(value) => onFontSizeChange?.(value)}
        width={56}
      />
      <ToolbarButton icon={<FontIncreaseIcon size={16} />} label="Increase font size" />
      <ToolbarButton icon={<FontDecreaseIcon size={16} />} label="Decrease font size" />
      <ToolbarDivider />

      {/* Group 3: B / I / U / S / A' / highlight / font-color */}
      <ToolbarButton
        icon={<BoldIcon size={16} />}
        label="Bold"
        active={active.has("bold")}
        onClick={() => toggle("bold")}
      />
      <ToolbarButton
        icon={<ItalicIcon size={16} />}
        label="Italic"
        active={active.has("italic")}
        onClick={() => toggle("italic")}
      />
      <ToolbarButton
        icon={<UnderlineIcon size={16} />}
        label="Underline"
        active={active.has("underline")}
        onClick={() => toggle("underline")}
      />
      <ToolbarButton
        icon={<StrikeV2Icon size={16} />}
        label="Strikethrough"
        active={active.has("strike")}
        onClick={() => toggle("strike")}
      />
      <SplitButton icon={<SuperscriptIcon size={16} />} label="Superscript / Subscript" />
      <SplitButton icon={<HighlightTextIcon size={16} />} label="Highlight color" />
      <SplitButton icon={<FontColorAIcon size={16} />} label="Font color" />
      <ToolbarDivider />

      {/* Group 4: Text style picker */}
      <DropdownButton label="Text" width={72} />
      <ToolbarDivider />

      {/* Group 5: Align L/C/R/J + Distributed + LineHeight + Indent + Task + Bullets + Numbered */}
      <ToolbarButton
        icon={<AlignLeftV2Icon size={16} />}
        label="Align left"
        active={active.has("align-left")}
        onClick={() => setAlign("align-left")}
      />
      <ToolbarButton
        icon={<AlignCenterV2Icon size={16} />}
        label="Align center"
        active={active.has("align-center")}
        onClick={() => setAlign("align-center")}
      />
      <ToolbarButton
        icon={<AlignRightV2Icon size={16} />}
        label="Align right"
        active={active.has("align-right")}
        onClick={() => setAlign("align-right")}
      />
      <ToolbarButton
        icon={<AlignJustifyV2Icon size={16} />}
        label="Justify"
        active={active.has("justify")}
        onClick={() => setAlign("justify")}
      />
      <ToolbarButton
        icon={<AlignDistributedIcon size={16} />}
        label="Align distributed"
        active={active.has("distributed")}
        onClick={() => setAlign("distributed")}
      />
      <SplitButton icon={<LineHeightIcon size={16} />} label="Line spacing" />
      <ToolbarButton icon={<IndentDecreaseBlue size={16} />} label="Decrease indent" />
      <ToolbarButton icon={<IndentIncreaseBlue size={16} />} label="Increase indent" />
      <ToolbarButton icon={<TaskCheckIcon size={16} />} label="Task list" />
      <SplitButton icon={<BulletListV2Icon size={16} />} label="Bullets" />
      <SplitButton icon={<NumberedListV2Icon size={16} />} label="Numbering" />
      <ToolbarDivider />

      {/* Group 6: ⊕ Insert / wrench / magnifier / printer */}
      <button
        type="button"
        className="inline-flex h-7 shrink-0 items-center gap-1.5 rounded-md px-2 text-[13px] text-[#0d0d0d] transition-colors hover:bg-black/[0.06]"
        aria-label="Insert"
      >
        <span className="flex h-4 w-4 items-center justify-center">
          <GreenInsertIcon size={16} />
        </span>
        <span>Insert</span>
        <span className="flex h-3 w-3 items-center justify-center text-[#757575]">
          <svg width="12" height="12" viewBox="0 0 16 16" fill="none">
            <path
              d="M12 6.5L8.00718 10H7.99262L4 6.5"
              stroke="currentColor"
              strokeWidth="1.2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </span>
      </button>
      <SplitButton icon={<MagicWandIcon size={16} />} label="Smart helper" />
      <SplitButton icon={<MagnifierIcon size={16} />} label="Find" />
      <ToolbarButton icon={<PrinterIcon size={16} />} label="Print" />
    </RibbonShell>
  );
}

"use client";

import { LabeledButton, RibbonShell, ToolbarDivider } from "@/app/(editor)/docs/[documentId]/components/primitives";
import {
  BlankPageIcon,
  BookmarkIcon,
  BreaksIcon,
  ControlsIcon,
  DateIcon,
  DividersIcon,
  EquationIcon,
  FootnotesIcon,
  HeaderFooterIcon,
  LinkIcon,
  PageNumberIcon,
  PicturesIcon,
  ShapesIcon,
  SymbolsIcon,
  TableIcon,
  TableOfContentsIcon,
  TextBoxIcon,
} from "../icons";

export interface InsertRibbonProps {
  onCollapse?: () => void;
}

/**
 * Insert tab ribbon. Groups (matches the WPS reference exactly):
 *   1. Pages          — Blank Page · Breaks · Page Number · Header & Footer
 *   2. Tables/Media   — Table · Pictures · Shapes · Text Box
 *   3. Symbols/Math   — Symbols · Equation
 *   4. Links          — Link · Bookmark
 *   5. Form           — Controls · Date
 *   6. Reference      — Table of Contents · Dividers · Footnotes & Endnotes
 */
export function InsertRibbon({ onCollapse }: InsertRibbonProps) {
  return (
    <RibbonShell onCollapse={onCollapse}>
      <LabeledButton icon={<BlankPageIcon size={16} />} label="Blank Page" withChevron />
      <LabeledButton icon={<BreaksIcon size={16} />} label="Breaks" withChevron />
      <LabeledButton icon={<PageNumberIcon size={16} />} label="Page Number" withChevron />
      <LabeledButton icon={<HeaderFooterIcon size={16} />} label="Header and Footer" withChevron />
      <ToolbarDivider />

      <LabeledButton icon={<TableIcon size={16} />} label="Table" withChevron />
      <LabeledButton icon={<PicturesIcon size={16} />} label="Pictures" />
      <LabeledButton icon={<ShapesIcon size={16} />} label="Shapes" withChevron />
      <LabeledButton icon={<TextBoxIcon size={16} />} label="Text Box" withChevron />
      <ToolbarDivider />

      <LabeledButton icon={<SymbolsIcon size={16} />} label="Symbols" />
      <LabeledButton icon={<EquationIcon size={16} />} label="Equation" />
      <ToolbarDivider />

      <LabeledButton icon={<LinkIcon size={16} />} label="Link" />
      <LabeledButton icon={<BookmarkIcon size={16} />} label="Bookmark" />
      <ToolbarDivider />

      <LabeledButton icon={<ControlsIcon size={16} />} label="Controls" withChevron />
      <LabeledButton icon={<DateIcon size={16} />} label="Date" withChevron />
      <ToolbarDivider />

      <LabeledButton icon={<TableOfContentsIcon size={16} />} label="Table of Contents" />
      <LabeledButton icon={<DividersIcon size={16} />} label="Dividers" withChevron />
      <LabeledButton icon={<FootnotesIcon size={16} />} label="Footnotes and Endnotes" withChevron />
    </RibbonShell>
  );
}

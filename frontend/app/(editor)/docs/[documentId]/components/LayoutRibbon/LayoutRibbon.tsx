"use client";

import { LabeledButton, RibbonShell, ToolbarDivider } from "@/app/(editor)/docs/[documentId]/components/primitives";
import {
  BackgroundIcon,
  BlankPageIcon,
  ColumnsIcon,
  HeaderFooterIcon,
  MarginsIcon,
  OrientationIcon,
  PageNumberIcon,
  PaperSizeIcon,
  TableOfContentsIcon,
} from "../icons";

export interface LayoutRibbonProps {
  onCollapse?: () => void;
}

/**
 * Layout tab ribbon. Group order matches the WPS reference exactly:
 *   1. Page setup — Margins · Orientation · Paper Size · Columns · Background
 *   2. Insert     — Blank Page · Header and Footer · Table of Contents · Page Number
 */
export function LayoutRibbon({ onCollapse }: LayoutRibbonProps) {
  return (
    <RibbonShell onCollapse={onCollapse}>
      <LabeledButton icon={<MarginsIcon size={16} />} label="Margins" withChevron />
      <LabeledButton icon={<OrientationIcon size={16} />} label="Orientation" withChevron />
      <LabeledButton icon={<PaperSizeIcon size={16} />} label="Paper Size" withChevron />
      <LabeledButton icon={<ColumnsIcon size={16} />} label="Columns" withChevron />
      <ToolbarDivider />

      <LabeledButton icon={<BackgroundIcon size={16} />} label="Background" withChevron />
      <LabeledButton icon={<BlankPageIcon size={16} />} label="Blank Page" withChevron />
      <LabeledButton icon={<HeaderFooterIcon size={16} />} label="Header and Footer" withChevron />
      <LabeledButton icon={<TableOfContentsIcon size={16} />} label="Table of Contents" />
      <LabeledButton icon={<PageNumberIcon size={16} />} label="Page Number" withChevron />
    </RibbonShell>
  );
}

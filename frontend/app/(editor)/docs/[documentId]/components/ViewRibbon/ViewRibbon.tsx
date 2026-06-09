"use client";

import { LabeledButton, RibbonShell } from "@/app/(editor)/docs/[documentId]/components/primitives";
import {
  CollabHighlightIcon,
  EyeProtectionIcon,
  FullPageIcon,
  MarkIcon,
  MultiplePagesIcon,
  OutlineViewIcon,
  RulerIcon,
} from "../icons";

export interface ViewRibbonProps {
  onCollapse?: () => void;
}

/**
 * View tab ribbon. Group order matches the WPS reference exactly:
 *   Outline · Full Page · Highlight Collaborator Colors · Mark · Ruler ·
 *   Multiple Pages · Eye Protection Mode
 *
 * (The reference has no dividers in this tab — all items in a single group.)
 */
export function ViewRibbon({ onCollapse }: ViewRibbonProps) {
  return (
    <RibbonShell onCollapse={onCollapse}>
      <LabeledButton icon={<OutlineViewIcon size={16} />} label="Outline" />
      <LabeledButton icon={<FullPageIcon size={16} />} label="Full Page" withChevron />
      <LabeledButton icon={<CollabHighlightIcon size={16} />} label="Highlight Collaborator Colors" />
      <LabeledButton icon={<MarkIcon size={16} />} label="Mark" />
      <LabeledButton icon={<RulerIcon size={16} />} label="Ruler" />
      <LabeledButton icon={<MultiplePagesIcon size={16} />} label="Multiple Pages" />
      <LabeledButton icon={<EyeProtectionIcon size={16} />} label="Eye Protection Mode" />
    </RibbonShell>
  );
}

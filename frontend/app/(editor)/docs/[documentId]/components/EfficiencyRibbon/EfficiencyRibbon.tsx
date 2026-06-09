"use client";

import { LabeledButton, RibbonShell } from "@/app/(editor)/docs/[documentId]/components/primitives";
import {
  ExportImageIcon,
  ExportPdfIcon,
  SmartRearrangeIcon,
  SpellCheckIcon,
} from "../icons";

export interface EfficiencyRibbonProps {
  onCollapse?: () => void;
}

/**
 * Efficiency tab ribbon. Group order matches the WPS reference exactly:
 *   Export as PDF · Export as Image · Smart Rearrange · Spell Check
 */
export function EfficiencyRibbon({ onCollapse }: EfficiencyRibbonProps) {
  return (
    <RibbonShell onCollapse={onCollapse}>
      <LabeledButton icon={<ExportPdfIcon size={16} />} label="Export as PDF" />
      <LabeledButton icon={<ExportImageIcon size={16} />} label="Export as Image" />
      <LabeledButton icon={<SmartRearrangeIcon size={16} />} label="Smart Rearrange" />
      <LabeledButton icon={<SpellCheckIcon size={16} />} label="Spell Check" withChevron />
    </RibbonShell>
  );
}

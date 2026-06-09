"use client";

import { LabeledButton, RibbonShell, ToolbarDivider } from "@/app/(editor)/docs/[documentId]/components/primitives";
import {
  CommentsIcon,
  NextIcon,
  PreviousIcon,
  RestrictEditingIcon,
  RevisionSettingsIcon,
  SpellCheckIcon,
  TrackChangesIcon,
} from "../icons";

export interface ReviewRibbonProps {
  onCollapse?: () => void;
}

/**
 * Review tab ribbon. Group order matches the WPS reference exactly:
 *   1. Comments
 *   2. Tracking — Track Changes · Revision Settings · Previous · Next
 *   3. Protect/QA — Restrict Editing · Spell Check
 */
export function ReviewRibbon({ onCollapse }: ReviewRibbonProps) {
  return (
    <RibbonShell onCollapse={onCollapse}>
      <LabeledButton icon={<CommentsIcon size={16} />} label="Comments" withChevron />
      <ToolbarDivider />

      <LabeledButton icon={<TrackChangesIcon size={16} />} label="Track Changes" withChevron />
      <LabeledButton icon={<RevisionSettingsIcon size={16} />} label="Revision Settings" withChevron />
      <LabeledButton icon={<PreviousIcon size={16} />} label="Previous" />
      <LabeledButton icon={<NextIcon size={16} />} label="Next" />
      <ToolbarDivider />

      <LabeledButton icon={<RestrictEditingIcon size={16} />} label="Restrict Editing" />
      <LabeledButton icon={<SpellCheckIcon size={16} />} label="Spell Check" withChevron />
    </RibbonShell>
  );
}

"use client";

import type { RibbonTabKey } from "@/app/(editor)/sheets/[workbookId]/types";
import type { CellFormat } from "@/sheets/types/CellFormat";
import { HomeRibbon } from "@/app/(editor)/sheets/[workbookId]/components/HomeRibbon";
import { InsertRibbon } from "@/app/(editor)/sheets/[workbookId]/components/InsertRibbon";
import { DataRibbon } from "@/app/(editor)/sheets/[workbookId]/components/DataRibbon";
import { FormulasRibbon } from "@/app/(editor)/sheets/[workbookId]/components/FormulasRibbon";
import { CollaborationRibbon } from "@/app/(editor)/sheets/[workbookId]/components/CollaborationRibbon";
import { ViewRibbon } from "@/app/(editor)/sheets/[workbookId]/components/ViewRibbon";
import { EfficiencyRibbon } from "@/app/(editor)/sheets/[workbookId]/components/EfficiencyRibbon";
import type { BorderConfig } from "@/app/(editor)/sheets/[workbookId]/components/BorderPicker";

interface RibbonBodyProps {
  activeTab: RibbonTabKey;
  activeFormat?: CellFormat | null;
  activeSheetId?: number | null;
  onBold?: () => void;
  onItalic?: () => void;
  onUnderline?: () => void;
  onStrikethrough?: () => void;
  onFillColor?: (color: string) => void;
  onTextColor?: (color: string) => void;
  onBorder?: (config: BorderConfig) => void;
  onAlignLeft?: () => void;
  onAlignCenter?: () => void;
  onAlignRight?: () => void;
  onMergeCenter?: () => void;
  onMergeSame?: () => void;
  onMergeContent?: () => void;
  onMergeByRow?: () => void;
  onUnmerge?: () => void;
  onSplitFill?: () => void;
  mergeMultiCell?: boolean;
  mergeMultiCol?: boolean;
  mergeHasMerge?: boolean;
  onNumberFormat?: (fmt: string) => void;
  onInsertPivot?: () => void;
}

export function RibbonBody({
  activeTab,
  activeFormat,
  activeSheetId,
  onBold,
  onItalic,
  onUnderline,
  onStrikethrough,
  onFillColor,
  onTextColor,
  onBorder,
  onAlignLeft,
  onAlignCenter,
  onAlignRight,
  onMergeCenter,
  onMergeSame,
  onMergeContent,
  onMergeByRow,
  onUnmerge,
  onSplitFill,
  mergeMultiCell,
  mergeMultiCol,
  mergeHasMerge,
  onNumberFormat,
  onInsertPivot,
}: RibbonBodyProps) {
  switch (activeTab) {
    case "home":
      return (
        <HomeRibbon
          activeFormat={activeFormat}
          onBold={onBold}
          onItalic={onItalic}
          onUnderline={onUnderline}
          onStrikethrough={onStrikethrough}
          onFillColor={onFillColor}
          onTextColor={onTextColor}
          onBorder={onBorder}
          onAlignLeft={onAlignLeft}
          onAlignCenter={onAlignCenter}
          onAlignRight={onAlignRight}
          onMergeCenter={onMergeCenter}
          onMergeSame={onMergeSame}
          onMergeContent={onMergeContent}
          onMergeByRow={onMergeByRow}
          onUnmerge={onUnmerge}
          onSplitFill={onSplitFill}
          mergeMultiCell={mergeMultiCell}
          mergeMultiCol={mergeMultiCol}
          mergeHasMerge={mergeHasMerge}
          onNumberFormat={onNumberFormat}
        />
      );
    case "insert":
      return <InsertRibbon />;
    case "data":
      return <DataRibbon onInsertPivot={onInsertPivot} />;
    case "formulas":
      return <FormulasRibbon />;
    case "collaboration":
      return <CollaborationRibbon />;
    case "view":
      return <ViewRibbon activeSheetId={activeSheetId} />;
    case "efficiency":
      return <EfficiencyRibbon />;
    default:
      return <HomeRibbon activeFormat={activeFormat} />;
  }
}

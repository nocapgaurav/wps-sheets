"use client";

import type { RibbonTabKey, SelectionRange } from "../../types";
import type { CellFormat, TextOverflowMode } from "@/sheets/types/CellFormat";
import { HomeRibbon, type FilterMenuConfig } from "../HomeRibbon";
import { InsertRibbon } from "../InsertRibbon";
import { DataRibbon } from "../DataRibbon";
import { FormulasRibbon } from "../FormulasRibbon";
import { CollaborationRibbon } from "../CollaborationRibbon";
import { ViewRibbon } from "../ViewRibbon";
import { EfficiencyRibbon } from "../EfficiencyRibbon";
import type { BorderConfig } from "../BorderPicker";
import type {
  TableStyle,
  TableStyleOptions,
} from "../FormatAsTableDropdown";

interface RibbonBodyProps {
  activeTab: RibbonTabKey;
  activeFormat?: CellFormat | null;
  /** Live caret style while rich-editing — forwarded to HomeRibbon so the font
   *  pickers track the cursor's font, not the cell's stale base format. */
  caretStyle?: { fontFamily: string | null; fontSize: number | null } | null;
  activeSheetId?: number | null;
  /** Sheet-wide default column width (px) — feeds Insert ribbon's
   *  "Standard Column Width" prefill so it shows the true current default. */
  defaultColWidthPx?: number;
  /** Last row/col holding content — bounds full-row/col checkbox ops. */
  usedBounds?: { maxRow: number; maxCol: number };
  /** Keys ("row:col") of cells with content — "Set Checkbox" skips these. */
  nonEmptyCells?: Set<string>;
  workbookId?: number | null;
  /** 1-based active row (used by View ribbon's Freeze Panes labels). */
  activeRow?: number;
  /** 1-based active column index (A = 1) — same purpose as activeRow. */
  activeCol?: number;
  /** Current gridlines/headings state — sourced from the active sheet so the
   *  View ribbon checkboxes reflect persisted DB state. */
  gridlines?: boolean;
  headings?: boolean;
  /** Interlaced-row colour (client-side view state — null = off). */
  interlacedColor?: string | null;
  onInterlacedChange?: (color: string | null) => void;
  /** Zoom level (10-400). View ribbon's ZoomDropdown reads/writes this. */
  zoom?: number;
  onZoomChange?: (zoom: number) => void;
  /** WPS Eye Protection Mode — tints the grid background green. */
  eyeProtect?: boolean;
  onEyeProtectChange?: (next: boolean) => void;
  /** Highlight Row & Column tint colour (null = off). */
  highlightColor?: string | null;
  onHighlightChange?: (color: string | null) => void;
  /** Freeze panes — current state + atomic setter (rows, cols). */
  frozenRows?: number;
  frozenCols?: number;
  onFreeze?: (rows: number, cols: number) => void;
  /** Freeze the leftmost visible column ("First Column"). commit=false previews
   *  on hover, commit=true applies. */
  onFreezeFirstColumn?: (commit: boolean) => void;
  /** Freeze the topmost visible row ("Top Row"). commit=false previews on
   *  hover, commit=true applies. */
  onFreezeFirstRow?: (commit: boolean) => void;
  /** Freeze Panes hover preview — forwarded to the View ribbon. */
  onFreezePreview?: (preview: { rows: number; cols: number } | null) => void;
  /** Lifted ribbon-collapse state. ViewRibbon's chevron-up button calls
   *  onToggleCollapse to hide both RibbonTabs + RibbonBody at the page level. */
  ribbonCollapsed?: boolean;
  onToggleCollapse?: () => void;
  /** Collaboration ribbon — opens FloatingCommentTile on the active cell. */
  onNewComment?: () => void;
  onAllComments?: () => void;
  onDeleteComments?: () => void;
  canDeleteComments?: boolean;
  onPrevComment?: () => void;
  onNextComment?: () => void;
  /** Collaboration ribbon → History Record → Recent Changes submenu. */
  onRecentChangesToCell?: () => void;
  onChangesToday?: () => void;
  onChangesIn3Days?: () => void;
  onChangesIn7Days?: () => void;
  onNotYetAvailable?: (feature: string) => void;
  /** Current cell selection — needed by the Insert ribbon to scope new charts to the user's selection. */
  selection?: SelectionRange | null;
  // Batch 1 props
  onUndo?: () => void;
  onRedo?: () => void;
  canUndo?: boolean;
  canRedo?: boolean;
  onClearFormat?: () => void;
  onFontFamily?: (font: string) => void;
  // Batch 2 props
  onFontSize?: (size: number) => void;
  onFontSizeIncrease?: () => void;
  onFontSizeDecrease?: () => void;
  // Batch 4 props
  onOpenFormatCells?: () => void;
  onRowHeight?: () => void;
  onColumnWidth?: () => void;
  onVAlign?: (align: "top" | "middle" | "bottom") => void;
  // Batch 5 props
  onPercent?: () => void;
  onDecreaseDecimal?: () => void;
  // Batch 6 props
  onIncreaseDecimal?: () => void;
  onAutoSum?: (op?: "sum" | "average" | "count" | "max" | "min") => void;
  onOpenFilter?: () => void;
  filterMenu?: FilterMenuConfig;
  onOpenSort?: () => void;
  onSortAsc?: () => void;
  onSortDesc?: () => void;
  onSortMain?: () => void;
  onInsertChart?: () => void;
  onFormatPainter?: () => void;
  isFormatPainterActive?: boolean;
  // Batch 7 props
  onInsertImage?: () => void;
  onFreezePanes?: (action: "panes" | "first-row" | "first-col" | "unfreeze") => void;
  onOpenFind?: (tab?: "find" | "replace") => void;
  onPrint?: () => void;
  // Existing
  onBold?: () => void;
  onItalic?: () => void;
  onUnderline?: () => void;
  onStrikethrough?: () => void;
  onFillColor?: (color: string) => void;
  onHighlightCells?: (ruleType: string) => void;
  onTextColor?: (color: string) => void;
  onBorder?: (config: BorderConfig) => void;
  onAlignLeft?: () => void;
  onAlignCenter?: () => void;
  onAlignRight?: () => void;
  onOverflowMode?: (mode: TextOverflowMode) => void;
  onMergeCenter?: () => void;
  onMergeSame?: () => void;
  onMergeContent?: () => void;
  onMergeByRow?: () => void;
  onUnmerge?: () => void;
  onSplitFill?: () => void;
  mergeMultiCell?: boolean;
  mergeMultiCol?: boolean;
  mergeHasMerge?: boolean;
  mergeSameMergeable?: boolean;
  onNumberFormat?: (fmt: string, pattern?: string | null) => void;
  onInsertPivot?: () => void;
  /** Insert a Unicode symbol at the active cell (Insert ▸ Symbol picker) —
   *  appends to the cell and enters edit mode so typing continues after it. */
  onSymbolInsert?: (ch: string) => void;
  /** Data Validation dialog (HEAD — collaboration). */
  onDataValidation?: () => void;
  /** Conditional Formatting dropdown dispatcher — forwarded to DataRibbon. */
  onConditionalFormat?: (action: import("../ConditionalFormatDropdown").CFAction) => void;
  /** Sort dropdown dispatcher — forwarded to DataRibbon. */
  onSort?: (action: import("../SortDropdown").SortAction) => void;
  /** Filter toggle — forwarded to DataRibbon (header chevrons on/off). */
  onToggleFilter?: () => void;
  /** Open the Import File Data dialog (Data ribbon). */
  onDataImport?: () => void;
  /** Duplicates dropdown dispatcher (highlight/delete) — forwarded to DataRibbon. */
  onDuplicates?: (action: import("../DuplicatesDropdown").DuplicatesAction) => void;
  /** Data "More" tools dispatcher (Text→Number, Smart Fill, …) — forwarded to DataRibbon. */
  onDataMore?: (action: import("../DataMoreDropdown").DataMoreAction) => void;
  /** Format-as-Table picker apply callback (Home ribbon). */
  onApplyTableStyle?: (style: TableStyle, options: TableStyleOptions) => void;
  /** Forwarded to FormulasRibbon — fires when user clicks a function name in
   *  any category dropdown. Parent inserts `=<NAME>(` into the active cell. */
  onInsertFunction?: (name: string) => void;
}

export function RibbonBody({
  activeTab,
  activeFormat,
  caretStyle,
  usedBounds,
  nonEmptyCells,
  activeSheetId,
  defaultColWidthPx,
  workbookId,
  activeRow,
  activeCol,
  gridlines,
  headings,
  interlacedColor,
  onInterlacedChange,
  zoom,
  onZoomChange,
  eyeProtect,
  onEyeProtectChange,
  highlightColor,
  onHighlightChange,
  frozenRows,
  frozenCols,
  onFreeze,
  onFreezeFirstColumn,
  onFreezeFirstRow,
  onFreezePreview,
  ribbonCollapsed,
  onToggleCollapse,
  onNewComment,
  onAllComments,
  onDeleteComments,
  canDeleteComments,
  onPrevComment,
  onNextComment,
  onRecentChangesToCell,
  onChangesToday,
  onChangesIn3Days,
  onChangesIn7Days,
  onNotYetAvailable,
  selection,
  onUndo,
  onRedo,
  canUndo,
  canRedo,
  onClearFormat,
  onFontFamily,
  onFontSize,
  onFontSizeIncrease,
  onFontSizeDecrease,
  onOpenFormatCells,
  onRowHeight,
  onColumnWidth,
  onVAlign,
  onPercent,
  onDecreaseDecimal,
  onIncreaseDecimal,
  onAutoSum,
  onOpenFilter,
  filterMenu,
  onOpenSort,
  onSortAsc,
  onSortDesc,
  onSortMain,
  onInsertChart,
  onFormatPainter,
  isFormatPainterActive,
  onInsertImage,
  onFreezePanes,
  onOpenFind,
  onPrint,
  onBold,
  onItalic,
  onUnderline,
  onStrikethrough,
  onFillColor,
  onHighlightCells,
  onTextColor,
  onBorder,
  onAlignLeft,
  onAlignCenter,
  onAlignRight,
  onOverflowMode,
  onMergeCenter,
  onMergeSame,
  onMergeContent,
  onMergeByRow,
  onUnmerge,
  onSplitFill,
  mergeMultiCell,
  mergeMultiCol,
  mergeHasMerge,
  mergeSameMergeable,
  onNumberFormat,
  onInsertPivot,
  onSymbolInsert,
  onDataValidation,
  onConditionalFormat,
  onSort,
  onToggleFilter,
  onDataImport,
  onDuplicates,
  onDataMore,
  onApplyTableStyle,
  onInsertFunction,
}: RibbonBodyProps) {
  switch (activeTab) {
    case "home":
      return (
        <HomeRibbon
          activeFormat={activeFormat}
          caretStyle={caretStyle}
          activeSheetId={activeSheetId}
          selection={selection}
          onUndo={onUndo}
          onRedo={onRedo}
          canUndo={canUndo}
          canRedo={canRedo}
          onClearFormat={onClearFormat}
          onFontFamily={onFontFamily}
          onFontSize={onFontSize}
          onFontSizeIncrease={onFontSizeIncrease}
          onFontSizeDecrease={onFontSizeDecrease}
          onOpenFormatCells={onOpenFormatCells}
          onRowHeight={onRowHeight}
          onColumnWidth={onColumnWidth}
          onVAlign={onVAlign}
          onPercent={onPercent}
          onDecreaseDecimal={onDecreaseDecimal}
          onIncreaseDecimal={onIncreaseDecimal}
          onAutoSum={onAutoSum}
          onOpenFilter={onOpenFilter}
          filterMenu={filterMenu}
          onOpenSort={onOpenSort}
          onSortAsc={onSortAsc}
          onSortDesc={onSortDesc}
          onSortMain={onSortMain}
          onInsertChart={onInsertChart}
          onFormatPainter={onFormatPainter}
          isFormatPainterActive={isFormatPainterActive}
          onInsertImage={onInsertImage}
          onFreezePanes={onFreezePanes}
          onFreeze={onFreeze}
          onFreezeFirstColumn={onFreezeFirstColumn}
          onFreezeFirstRow={onFreezeFirstRow}
          onFreezePreview={onFreezePreview}
          activeRow={activeRow}
          activeCol={activeCol}
          frozenRows={frozenRows}
          frozenCols={frozenCols}
          onOpenFind={onOpenFind}
          onPrint={onPrint}
          onBold={onBold}
          onItalic={onItalic}
          onUnderline={onUnderline}
          onStrikethrough={onStrikethrough}
          onFillColor={onFillColor}
          onHighlightCells={onHighlightCells}
          onTextColor={onTextColor}
          onBorder={onBorder}
          onAlignLeft={onAlignLeft}
          onAlignCenter={onAlignCenter}
          onAlignRight={onAlignRight}
          onOverflowMode={onOverflowMode}
          onMergeCenter={onMergeCenter}
          onMergeSame={onMergeSame}
          onMergeContent={onMergeContent}
          onMergeByRow={onMergeByRow}
          onUnmerge={onUnmerge}
          onSplitFill={onSplitFill}
          mergeMultiCell={mergeMultiCell}
          mergeMultiCol={mergeMultiCol}
          mergeHasMerge={mergeHasMerge}
          mergeSameMergeable={mergeSameMergeable}
          onNumberFormat={onNumberFormat}
          onApplyTableStyle={onApplyTableStyle}
        />
      );
    case "insert":
      return (
        <InsertRibbon
          workbookId={workbookId}
          activeSheetId={activeSheetId}
          defaultColWidthPx={defaultColWidthPx}
          usedBounds={usedBounds}
          nonEmptyCells={nonEmptyCells}
          selection={selection}
          onInsertSymbol={onSymbolInsert}
          onInsertPivot={onInsertPivot}
        />
      );
    case "data":
      return (
        <DataRibbon
          onInsertPivot={onInsertPivot}
          onDataValidation={onDataValidation}
          onConditionalFormat={onConditionalFormat}
          onSort={onSort}
          onToggleFilter={onToggleFilter}
          onDataImport={onDataImport}
          onDuplicates={onDuplicates}
          onDataMore={onDataMore}
        />
      );
    case "formulas":
      return <FormulasRibbon onInsertFunction={onInsertFunction} />;
    case "collaboration":
      return (
        <CollaborationRibbon
          onNewComment={onNewComment}
          onAllComments={onAllComments}
          onDeleteComments={onDeleteComments}
          canDeleteComments={canDeleteComments}
          onPrevComment={onPrevComment}
          onNextComment={onNextComment}
          onRecentChangesToCell={onRecentChangesToCell}
          onChangesToday={onChangesToday}
          onChangesIn3Days={onChangesIn3Days}
          onChangesIn7Days={onChangesIn7Days}
          onNotYetAvailable={onNotYetAvailable}
        />
      );
    case "view":
      return (
        <ViewRibbon
          activeSheetId={activeSheetId}
          activeRow={activeRow}
          activeCol={activeCol}
          initialGridlines={gridlines}
          initialHeadings={headings}
          interlacedColor={interlacedColor}
          onInterlacedChange={onInterlacedChange}
          zoom={zoom}
          onZoomChange={onZoomChange}
          eyeProtect={eyeProtect}
          onEyeProtectChange={onEyeProtectChange}
          highlightColor={highlightColor}
          onHighlightChange={onHighlightChange}
          frozenRows={frozenRows}
          frozenCols={frozenCols}
          onFreeze={onFreeze}
          onFreezeFirstColumn={onFreezeFirstColumn}
          onFreezeFirstRow={onFreezeFirstRow}
          onFreezePreview={onFreezePreview}
          ribbonCollapsed={ribbonCollapsed}
          onToggleCollapse={onToggleCollapse}
        />
      );
    case "efficiency":
      return <EfficiencyRibbon />;
    default:
      return <HomeRibbon activeFormat={activeFormat} />;
  }
}

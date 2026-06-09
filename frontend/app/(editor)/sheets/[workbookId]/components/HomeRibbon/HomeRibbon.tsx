"use client";

// WPS Sheets Home ribbon — pixel-close clone of the WPS reference toolbar.
// Layout order (left → right) matches the reference screenshot exactly:
//   ◀  Undo Redo  │  Paste Clear Brush  │  Font ▾ Size ▾ A+ A-  │  B I U S  │
//   A▾ Borders▾ Fill▾  │  Format▾  │  L C R V▾  │  Merge▾ Wrap  │
//   General▾ % .0- .0+  │  Σ▾  │  Filter Sort▾  │  Chart Image  │
//   Freeze Find▾ Print▾  │  ▶ ^

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { NumberFormatModal } from "../NumberFormatModal/NumberFormatModal";
import type { CellFormat, TextOverflowMode } from "@/sheets/types/CellFormat";
import {
  UndoIcon,
  RedoIcon,
  ClearFormatIcon,
  ChevronDownIcon,
  ChevronUpIcon,
  AlignLeftIcon,
  AlignCenterIcon,
  AlignRightIcon,
  WrapTextIcon,
  OverflowIcon,
  TruncateIcon,
  ChartIcon,
  ImageIcon,
  SearchIcon,
  FillBucketIcon,
  VAlignMiddleIcon,
  VAlignTopIcon,
  VAlignBottomIcon,
  AutoSumIcon,
  DecimalIncreaseIcon,
  DecimalDecreaseIcon,
  PercentIcon,
  FontSizeIncreaseIcon,
  FontSizeDecreaseIcon,
  PrinterIcon,
  FormatPainterIcon,
  SortAZIcon,
  SortZAIcon,
  SortCustomIcon,
  FilterFunnelIcon,
} from "@/sheets/ui/icons/AppIcons";
import {
  FreezePanesIcon,
  UnfreezeIcon,
  FreezeUpToRowIcon,
  FreezeUpToColumnIcon,
  FreezeTopRowIcon,
  FreezeFirstColumnIcon,
} from "@/sheets/ui/icons/RibbonIcons";
// Number-format menu glyphs — Fluent/Excel set copied from rl_ms_excel.
import {
  GeneralFmtIcon,
  NumberFmtIcon,
  CurrencyFmtIcon,
  AccountingFmtIcon,
  ShortDateFmtIcon,
  LongDateFmtIcon,
  TimeFmtIcon,
  PercentageFmtIcon,
  CommaFmtIcon,
  FractionFmtIcon,
  ScientificFmtIcon,
  TextFmtIcon,
} from "@/sheets/ui/icons/NumberFormatMenuIcons";
import { RibbonDropdown } from "../RibbonDropdown";
import { MergeMenu } from "../MergeMenu";
import { ColorPicker } from "../ColorPicker";
import { BorderPicker, type BorderConfig } from "../BorderPicker";
import type {
  TableStyle,
  TableStyleOptions,
} from "../FormatAsTableDropdown";
import { FontPicker } from "./FontPicker";
import { FontSizePicker } from "./FontSizePicker";
import { FormatButton } from "./FormatButton";
import { ChartTypeMenu } from "./ChartTypeMenu";
import type { SelectionRange } from "../../types";

// ── Constants ────────────────────────────────────────────────────────────────

interface NumberFormatOption {
  label: string;
  key: string;
  /** Excel-style pattern stored alongside the key (drives the renderer). */
  pattern?: string;
  /** Right-aligned sample shown in the dropdown row. */
  sample?: string;
  /** Leading glyph (WPS reference icon set). */
  Icon: (props: { className?: string }) => React.ReactNode;
}

const NUMBER_FORMATS: NumberFormatOption[] = [
  { label: "General", key: "general", sample: "", Icon: GeneralFmtIcon },
  { label: "Number", key: "number", pattern: "0.00", sample: "1234.56", Icon: NumberFmtIcon },
  { label: "Currency", key: "currency", pattern: "#,##0.00", sample: "$1,234.56", Icon: CurrencyFmtIcon },
  { label: "Accounting", key: "accounting", pattern: "#,##0.00", sample: "$ 1,234.56", Icon: AccountingFmtIcon },
  { label: "Short Date", key: "date", pattern: "m/d/yyyy", sample: "1/15/2026", Icon: ShortDateFmtIcon },
  { label: "Long Date", key: "date", pattern: "mmmm d, yyyy", sample: "January 15, 2026", Icon: LongDateFmtIcon },
  { label: "Time", key: "time", pattern: "h:mm AM/PM", sample: "1:30 PM", Icon: TimeFmtIcon },
  { label: "Percentage", key: "percentage", pattern: "0.00", sample: "12.34%", Icon: PercentageFmtIcon },
  { label: "Comma Style", key: "number", pattern: "#,##0.00", sample: "1,234.56", Icon: CommaFmtIcon },
  { label: "Fraction", key: "fraction", sample: "1/2", Icon: FractionFmtIcon },
  { label: "Scientific", key: "scientific", pattern: "0.00E+00", sample: "1.23E+04", Icon: ScientificFmtIcon },
  { label: "Text", key: "text", sample: "abc", Icon: TextFmtIcon },
];

interface HomeRibbonProps {
  activeFormat?: CellFormat | null;
  /** While rich-editing a cell, the live style at the caret/selection. Lets the
   *  Font / Font-size pickers reflect the cursor's font instead of the cell's
   *  stale base format (which a mid-edit ribbon change never touches). */
  caretStyle?: { fontFamily: string | null; fontSize: number | null } | null;
  /** Active sheet + selection — the Chart button's type menu inserts a chart
   *  scoped to the current selection through the backend (useCreateChart). */
  activeSheetId?: number | null;
  selection?: SelectionRange | null;
  onUndo?: () => void;
  onRedo?: () => void;
  canUndo?: boolean;
  canRedo?: boolean;
  onClearFormat?: () => void;
  onFontFamily?: (font: string) => void;
  onFontSize?: (size: number) => void;
  onFontSizeIncrease?: () => void;
  onFontSizeDecrease?: () => void;
  onOpenFormatCells?: () => void;
  onRowHeight?: () => void;
  onColumnWidth?: () => void;
  onVAlign?: (align: "top" | "middle" | "bottom") => void;
  onPercent?: () => void;
  onDecreaseDecimal?: () => void;
  onIncreaseDecimal?: () => void;
  onAutoSum?: (op?: "sum" | "average" | "count" | "max" | "min") => void;
  onOpenFilter?: () => void;
  filterMenu?: FilterMenuConfig;
  onOpenSort?: () => void;
  onSortAsc?: () => void;
  onSortDesc?: () => void;
  /** Primary Sort-button action (clicking the icon, not the chevron). Mirrors
   *  the Filter split-button: guards the data range and shows the alert on an
   *  invalid selection. The chevron still opens the asc/desc/custom menu. */
  onSortMain?: () => void;
  onInsertChart?: () => void;
  onInsertImage?: () => void;
  /** @deprecated superseded by the context-aware `onFreeze` dropdown. */
  onFreezePanes?: (action: "panes" | "first-row" | "first-col" | "unfreeze") => void;
  /** Freeze panes (rows, cols). Context-aware dropdown computes the amounts. */
  onFreeze?: (rows: number, cols: number) => void;
  /** Freeze the leftmost visible column ("First Column"). commit=false previews
   *  on hover, commit=true applies. */
  onFreezeFirstColumn?: (commit: boolean) => void;
  onFreezeFirstRow?: (commit: boolean) => void;
  /** Live grid preview of a pending freeze on hover (View-ribbon parity). */
  onFreezePreview?: (preview: { rows: number; cols: number } | null) => void;
  /** 1-based active cell row/col — drives the context-aware Freeze labels. */
  activeRow?: number;
  activeCol?: number;
  frozenRows?: number;
  frozenCols?: number;
  onOpenFind?: (tab?: "find" | "replace") => void;
  onPrint?: () => void;
  onFormatPainter?: () => void;
  isFormatPainterActive?: boolean;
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
  /** Selection spans >1 cell — gates the three whole-selection merges. */
  mergeMultiCell?: boolean;
  /** Selection spans >1 column — gates Merge by Row. */
  mergeMultiCol?: boolean;
  /** Selection overlaps a merged range — gates Unmerge / Split and Fill. */
  mergeHasMerge?: boolean;
  /** All selected (non-blank) cells share one data type — gates "Merge the
   *  Same Cells" (heterogeneous types fade it out). */
  mergeSameMergeable?: boolean;
  onNumberFormat?: (fmt: string, pattern?: string | null) => void;
  /** Apply a Format-as-Table style across the current selection. */
  onApplyTableStyle?: (style: TableStyle, options: TableStyleOptions) => void;
}

// ── Sub-components ─────────────────────────────────────────────────────────

function Divider() {
  return <div className="mx-1.5 h-[18px] w-px shrink-0 bg-wps-border" />;
}

function Group({ children }: { children: React.ReactNode }) {
  return <div className="flex items-center gap-0.5 shrink-0">{children}</div>;
}

interface ToolBtnProps {
  icon: React.ReactNode;
  title: string;
  /** Optional richer tooltip body (e.g. shortcut + description). */
  tooltip?: React.ReactNode;
  active?: boolean;
  disabled?: boolean;
  onClick?: () => void;
  ariaLabel?: string;
}

function ToolBtn({ icon, title, tooltip, active, disabled, onClick, ariaLabel }: ToolBtnProps) {
  const TIP_MAX_WIDTH = 280;
  const TIP_MARGIN = 8;

  const btnRef = useRef<HTMLButtonElement>(null);
  const tipRef = useRef<HTMLDivElement>(null);
  const timerRef = useRef<number | null>(null);
  // `top`/`centerX` come straight from the button; `left` is the clamped
  // absolute left edge computed after we can measure the rendered tooltip.
  const [tipPos, setTipPos] = useState<{ top: number; centerX: number } | null>(null);
  const [left, setLeft] = useState<number | null>(null);

  const showTip = () => {
    if (timerRef.current) window.clearTimeout(timerRef.current);
    timerRef.current = window.setTimeout(() => {
      if (!btnRef.current) return;
      const r = btnRef.current.getBoundingClientRect();
      setLeft(null);
      setTipPos({ top: r.bottom + 6, centerX: r.left + r.width / 2 });
    }, 400);
  };
  const hideTip = () => {
    if (timerRef.current) window.clearTimeout(timerRef.current);
    setTipPos(null);
    setLeft(null);
  };

  useEffect(() => () => { if (timerRef.current) window.clearTimeout(timerRef.current); }, []);

  // Position by clamped LEFT EDGE (no translateX): buttons near the viewport
  // edge with a wide tooltip would otherwise overflow off-screen. We measure
  // the actual rendered width, then keep the box within [margin, vw - margin].
  useLayoutEffect(() => {
    if (!tipPos || !tipRef.current) return;
    const w = tipRef.current.offsetWidth;
    const desired = tipPos.centerX - w / 2;
    const maxLeft = window.innerWidth - TIP_MARGIN - w;
    const next = Math.min(Math.max(desired, TIP_MARGIN), Math.max(TIP_MARGIN, maxLeft));
    setLeft(next);
  }, [tipPos]);

  return (
    <>
      <button
        ref={btnRef}
        type="button"
        aria-label={ariaLabel ?? title}
        aria-pressed={active}
        aria-disabled={disabled}
        disabled={disabled}
        onClick={disabled ? undefined : onClick}
        onMouseEnter={disabled ? undefined : showTip}
        onMouseLeave={hideTip}
        onMouseDown={hideTip}
        className={[
          "flex h-8 w-8 items-center justify-center rounded transition-colors",
          active
            ? "bg-wps-border-strong text-wps-text-primary"
            : disabled
              // Disabled: no hover background + cursor-not-allowed so it reads
              // as inert (was still lighting up + showing a tooltip on hover).
              ? "text-wps-text-primary"
              : "text-wps-text-primary hover:bg-wps-border",
          disabled ? "cursor-not-allowed opacity-40" : "cursor-pointer",
        ].join(" ")}
      >
        <span className="flex h-[18px] w-[18px] items-center justify-center">{icon}</span>
      </button>
      {tipPos && typeof document !== "undefined" &&
        createPortal(
          <div
            ref={tipRef}
            style={{
              position: "fixed",
              top: tipPos.top,
              left: left ?? tipPos.centerX,
              maxWidth: TIP_MAX_WIDTH,
              visibility: left === null ? "hidden" : "visible",
              zIndex: 1100,
            }}
            className="pointer-events-none rounded-md bg-white px-3 py-2 text-[12px] leading-[18px] text-[#1F2329] shadow-[0_4px_14px_rgba(0,0,0,0.18)] border border-[#e5e7eb]"
            role="tooltip"
          >
            {tooltip ?? title}
          </div>,
          document.body,
        )}
    </>
  );
}

// Dropdown menu item — matches WPS style: small text, subtle hover, dense rows.
function MenuItem({
  onClick,
  onMouseEnter,
  disabled,
  icon,
  wrap,
  children,
}: {
  onClick?: () => void;
  /** Hover handler — used by the Freeze menu to preview the pending freeze. */
  onMouseEnter?: () => void;
  disabled?: boolean;
  icon?: React.ReactNode;
  /** Allow the label to wrap (for long menu items in a width-capped menu). */
  wrap?: boolean;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={disabled ? undefined : onClick}
      onMouseEnter={onMouseEnter}
      disabled={disabled}
      className={[
        "flex w-full items-center gap-2.5 px-4 py-1.5 text-left text-[12px] leading-[18px]",
        wrap ? "whitespace-normal" : "whitespace-nowrap",
        disabled
          ? "cursor-default text-[#bcc0c7]"
          : "text-wps-text-primary hover:bg-[#f3f4f6]",
      ].join(" ")}
    >
      {icon !== undefined && (
        <span className="flex h-4 w-4 items-center justify-center shrink-0">{icon}</span>
      )}
      {children}
    </button>
  );
}

// ── HEAD: AutoFilter ribbon icons + FilterMenuConfig interface ─────────────
function FilterClearMiniIcon() {
  return (
    <svg viewBox="0 0 16 16" width={14} height={14} fill="none" stroke="currentColor" strokeWidth="1.2">
      <path d="M2.5 3h11l-4.2 5v4l-2.6 1.3V8L2.5 3Z" strokeLinejoin="round" />
      <path d="M11 11.5l3 3M14 11.5l-3 3" stroke="#E5484D" strokeLinecap="round" />
    </svg>
  );
}
function FilterReapplyMiniIcon() {
  return (
    <svg viewBox="0 0 16 16" width={14} height={14} fill="none" stroke="currentColor" strokeWidth="1.2">
      <path d="M2.5 3h11l-4.2 5v4l-2.6 1.3V8L2.5 3Z" strokeLinejoin="round" />
      <path d="M11 13.8a2.4 2.4 0 1 0-.7-2.1m-.1-1.7v1.8h1.8" stroke="#1F69E0" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
function CheckMiniIcon() {
  return (
    <svg viewBox="0 0 16 16" width={13} height={13} fill="none" stroke="#1F69E0" strokeWidth="1.8">
      <path d="M3.5 8.5l3 3 6-7" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

// Config for the Filter ribbon split-dropdown (Filter / Clear All / Reapply /
// Include Data Below Blank Rows). Threaded page → RibbonBody → HomeRibbon.
export interface FilterMenuConfig {
  /** AutoFilter currently on for a range. */
  active: boolean;
  /** At least one column condition applied (enables Clear/Reapply). */
  hasConditions: boolean;
  includeBlankRows: boolean;
  onToggle: () => void;
  onClearAll: () => void;
  onReapply: () => void;
  onToggleIncludeBlank: () => void;
}

// ── origin: Freeze / Overflow / V-Align helpers ────────────────────────────
// 1-based column index → spreadsheet letter (1→A, 27→AA).
function columnLetter(col1: number): string {
  let n = Math.max(1, col1);
  let s = "";
  while (n > 0) {
    const r = (n - 1) % 26;
    s = String.fromCharCode(65 + r) + s;
    n = Math.floor((n - 1) / 26);
  }
  return s || "A";
}

// Freeze dropdown body — pixel/behaviour match to the WPS reference:
//   • "Up to Cell (Row N Column X)" — ALWAYS present; the label clamps to a
//     minimum of "Row 1 Column A" even though the freeze amount may be 0.
//   • "Up to Row N"    — only when the cursor is below row 1.
//   • "Up to Column X" — only when the cursor is right of column A.
//   • "Top Row" / "First Column" — always.
//   • "Unfreeze" — only when something is currently frozen (reference hides it
//     entirely otherwise, rather than showing a disabled row).
function FreezeMenuItems({
  activeRow = 1,
  activeCol = 1,
  frozenRows = 0,
  frozenCols = 0,
  onFreeze,
  onFreezeFirstColumn,
  onFreezeFirstRow,
  onFreezePreview,
}: {
  activeRow?: number;
  activeCol?: number;
  frozenRows?: number;
  frozenCols?: number;
  onFreeze?: (rows: number, cols: number) => void;
  /** Freeze the leftmost visible column ("First Column"). commit=false previews
   *  on hover, commit=true applies. */
  onFreezeFirstColumn?: (commit: boolean) => void;
  onFreezeFirstRow?: (commit: boolean) => void;
  /** Live grid preview of the pending freeze on hover (View-ribbon parity). */
  onFreezePreview?: (preview: { rows: number; cols: number } | null) => void;
}) {
  // Mirror the View ribbon's FreezePanesDropdown logic 1:1 so both freeze tools
  // behave identically (option set, labels, and the hover preview).
  const upToRow = Math.max(0, activeRow - 1);
  const upToColIdx = Math.max(0, activeCol - 1);
  const upToColLetter = upToColIdx > 0 ? columnLetter(upToColIdx) : "";
  const showUpToRow = activeRow > 1;
  const showUpToCol = activeCol > 1;
  // "Up to Cell" only when BOTH axes can freeze — otherwise the dedicated
  // "Up to Row"/"Up to Column" item already covers it (no duplicate row).
  const showUpToCell = upToRow > 0 && upToColIdx > 0;
  const hasUpToBlock = showUpToCell || showUpToRow || showUpToCol;
  const isFrozen = frozenRows > 0 || frozenCols > 0;

  const preview = (rows: number, cols: number) => onFreezePreview?.({ rows, cols });
  const clearPreview = () => onFreezePreview?.(null);
  const apply = (rows: number, cols: number) => {
    clearPreview();
    onFreeze?.(rows, cols);
  };
  const divider = (
    <div className="my-1 h-px" style={{ backgroundColor: "rgba(13,13,13,0.08)" }} />
  );
  return (
    // Clearing on mouse-leave mirrors the View popup so the grid tint never
    // sticks after the pointer leaves the menu.
    <div onMouseLeave={clearPreview}>
      {isFrozen && (
        <MenuItem onClick={() => apply(0, 0)} onMouseEnter={clearPreview}>
          <UnfreezeIcon className="h-4 w-4" />
          Unfreeze
        </MenuItem>
      )}
      {isFrozen && divider}
      {showUpToCell && (
        <MenuItem
          onClick={() => apply(upToRow, upToColIdx)}
          onMouseEnter={() => preview(upToRow, upToColIdx)}
        >
          <FreezePanesIcon className="h-4 w-4" />
          Up to Cell (Row {upToRow} Column {upToColLetter})
        </MenuItem>
      )}
      {showUpToRow && (
        <MenuItem
          onClick={() => apply(upToRow, 0)}
          onMouseEnter={() => preview(upToRow, 0)}
        >
          <FreezeUpToRowIcon className="h-4 w-4" />
          Up to Row {upToRow}
        </MenuItem>
      )}
      {showUpToCol && (
        <MenuItem
          onClick={() => apply(0, upToColIdx)}
          onMouseEnter={() => preview(0, upToColIdx)}
        >
          <FreezeUpToColumnIcon className="h-4 w-4" />
          Up to Column {upToColLetter}
        </MenuItem>
      )}
      {hasUpToBlock && divider}
      {/* Freeze Header — same behaviour as "Top Row" (freezes the topmost
          visible row), wired to share the handler with no extra state. */}
      <MenuItem
        onClick={() => onFreezeFirstRow?.(true)}
        onMouseEnter={() => onFreezeFirstRow?.(false)}
      >
        <FreezePanesIcon className="h-4 w-4" />
        Freeze Header
      </MenuItem>
      <MenuItem
        onClick={() => onFreezeFirstRow?.(true)}
        onMouseEnter={() => onFreezeFirstRow?.(false)}
      >
        <FreezeTopRowIcon className="h-4 w-4" />
        Top Row
      </MenuItem>
      <MenuItem
        onClick={() => onFreezeFirstColumn?.(true)}
        onMouseEnter={() => onFreezeFirstColumn?.(false)}
      >
        <FreezeFirstColumnIcon className="h-4 w-4" />
        First Column
      </MenuItem>
    </div>
  );
}

// One row in the Wrap (text-overflow) dropdown: leading ✓ slot + icon + label.
// The ✓ marks the currently-applied mode (WPS parity); inactive rows reserve
// the same slot width so labels stay vertically aligned.
function OverflowModeItem({
  active,
  icon,
  label,
  onClick,
}: {
  active: boolean;
  icon: React.ReactNode;
  label: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={[
        "flex w-full items-center gap-2.5 whitespace-nowrap px-3 py-1.5 text-left text-[13px] leading-[18px] hover:bg-[#f3f4f6]",
        active ? "text-wps-success font-medium" : "text-wps-text-primary",
      ].join(" ")}
    >
      <span className="flex h-[14px] w-[14px] items-center justify-center text-wps-success">
        {active ? (
          <svg viewBox="0 0 14 14" width={12} height={12} fill="none" stroke="currentColor" strokeWidth={1.8}>
            <path d="M2.5 7.5l3 3 6-7" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        ) : null}
      </span>
      <span className="flex h-[18px] w-[18px] items-center justify-center">{icon}</span>
      <span>{label}</span>
    </button>
  );
}

// The V-align trigger icon reflects the active cell's vertical alignment so
// the toolbar shows the current choice (defaults to middle).
function VAlignIcon({ align, className }: { align?: string | null; className?: string }) {
  if (align === "top") return <VAlignTopIcon className={className} />;
  if (align === "bottom") return <VAlignBottomIcon className={className} />;
  return <VAlignMiddleIcon className={className} />;
}

export function HomeRibbon({
  activeFormat,
  caretStyle,
  activeSheetId,
  selection,
  onUndo,
  onRedo,
  canUndo = false,
  canRedo = false,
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
  onFreeze,
  onFreezeFirstColumn,
  onFreezeFirstRow,
  onFreezePreview,
  activeRow,
  activeCol,
  frozenRows,
  frozenCols,
  onOpenFind,
  onFormatPainter,
  isFormatPainterActive = false,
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
  onApplyTableStyle,
}: HomeRibbonProps) {
  const [customFmtOpen, setCustomFmtOpen] = useState(false);
  // Chart-type dropdown (anchored to the Chart button).
  const [chartMenuOpen, setChartMenuOpen] = useState(false);
  const chartBtnRef = useRef<HTMLDivElement>(null);
  const isBold = activeFormat?.bold ?? false;
  const isItalic = activeFormat?.italic ?? false;
  const isUnderline = activeFormat?.underline ?? false;
  const isStrikethrough = activeFormat?.strikethrough ?? false;
  const fillColor = activeFormat?.fill_color ?? "";
  const textColor = activeFormat?.text_color ?? "";
  // Existing border state of the active cell, to preload into the BorderPicker.
  const borderColor = activeFormat?.border_color ?? null;
  const borderStyle =
    [activeFormat?.border_top, activeFormat?.border_right, activeFormat?.border_bottom, activeFormat?.border_left]
      .find((s) => s && s !== "none") ?? null;
  // While rich-editing, the caret's font wins over the cell's base format —
  // mid-edit ribbon changes route to the editor selection, not the base format.
  const fontFamily = caretStyle?.fontFamily ?? activeFormat?.font_family ?? "宋体";
  const fontSize = caretStyle?.fontSize ?? activeFormat?.font_size ?? 11;
  const numberLabel =
    NUMBER_FORMATS.find(
      (o) =>
        o.key === activeFormat?.number_format &&
        (o.pattern ?? null) === (activeFormat?.number_format_pattern ?? null),
    )?.label ??
    NUMBER_FORMATS.find((o) => o.key === activeFormat?.number_format)?.label ??
    (activeFormat?.number_format === "custom" ? "Custom" : "General");
  // Current text-overflow mode (tolerates legacy rows that only have `wrap`).
  const overflowMode: TextOverflowMode =
    activeFormat?.text_overflow ?? (activeFormat?.wrap ? "wrap" : "overflow");

  const scrollRef = useRef<HTMLDivElement>(null);
  const scrollBy = (dx: number) => {
    scrollRef.current?.scrollBy({ left: dx, behavior: "smooth" });
  };

  return (
    <div className="flex h-[44px] items-center bg-wps-bg-ribbon">
      {/* Left scroll cap */}
      <button
        type="button"
        aria-label="Scroll left"
        onClick={() => scrollBy(-200)}
        className="flex h-7 w-5 items-center justify-center text-wps-text-secondary hover:text-wps-text-primary cursor-pointer"
      >
        <svg viewBox="0 0 24 24" className="h-3 w-3" fill="currentColor"><path d="M15 6l-6 6 6 6V6z" /></svg>
      </button>

      <div ref={scrollRef} className="flex flex-1 items-center justify-start overflow-x-auto scrollbar-hide px-1">
        {/* 1-4. Undo / Redo / Format Painter / Clear Formatting */}
        <Group>
          <ToolBtn
            icon={<UndoIcon className="h-[18px] w-[18px]" />}
            title="Undo (Ctrl+Z)"
            disabled={!canUndo}
            onClick={onUndo}
          />
          <ToolBtn
            icon={<RedoIcon className="h-[18px] w-[18px]" />}
            title="Redo (Ctrl+Y)"
            disabled={!canRedo}
            onClick={onRedo}
          />
          <ToolBtn
            icon={<FormatPainterIcon className="h-[18px] w-[18px]" />}
            title="Format Painter"
            tooltip={
              <span>Copy format (⌥⇧C)<br />(can be used sequentially by double-clicking)</span>
            }
            active={isFormatPainterActive}
            disabled
            onClick={onFormatPainter}
          />
          <ToolBtn
            icon={<ClearFormatIcon className="h-[18px] w-[18px]" />}
            title="Clear formatting"
            tooltip="Clear formatting"
            onClick={onClearFormat}
          />
        </Group>

        <Divider />

        {/* 6-9. Font family / size / A+ / A- */}
        <Group>
          <FontPicker value={fontFamily} onChange={(f) => onFontFamily?.(f)} />
          <FontSizePicker value={fontSize} onChange={(s) => onFontSize?.(s)} />
          <ToolBtn
            icon={<FontSizeIncreaseIcon className="h-[18px] w-[18px]" />}
            title="Increase Font Size"
            onClick={onFontSizeIncrease}
          />
          <ToolBtn
            icon={<FontSizeDecreaseIcon className="h-[18px] w-[18px]" />}
            title="Decrease Font Size"
            onClick={onFontSizeDecrease}
          />
        </Group>

        <Divider />

        {/* 10-13. B I U S */}
        <Group>
          <ToolBtn
            icon={<span className="text-[17px] font-bold leading-none">B</span>}
            title="Bold (Ctrl+B)"
            active={isBold}
            onClick={onBold}
          />
          <ToolBtn
            icon={<span className="text-[17px] italic font-semibold leading-none" style={{ fontFamily: "serif" }}>I</span>}
            title="Italic (Ctrl+I)"
            active={isItalic}
            onClick={onItalic}
          />
          <ToolBtn
            icon={<span className="text-[17px] underline leading-none">U</span>}
            title="Underline (Ctrl+U)"
            active={isUnderline}
            onClick={onUnderline}
          />
          <ToolBtn
            icon={<span className="text-[15px] line-through leading-none">ab</span>}
            title="Strikethrough"
            active={isStrikethrough}
            onClick={onStrikethrough}
          />
        </Group>

        <Divider />

        {/* 14-16. Font color / Borders / Fill */}
        <Group>
          {/* Split button: the "A" applies the current font colour directly
              (so it shows live while typing); the chevron opens the palette. */}
          <div className="flex h-8 items-center rounded hover:bg-wps-border">
            <button
              type="button"
              aria-label="Apply font color"
              title="Font color"
              onClick={() => onTextColor?.(textColor || "#1F2329")}
              className="flex h-8 items-center px-1 cursor-pointer"
            >
              <span className="flex h-[18px] w-[18px] flex-col items-center justify-center">
                <span className="text-[14px] font-semibold leading-none text-wps-text-primary">A</span>
                <span
                  className="mt-[2px] h-[3px] w-[15px] rounded-[1px]"
                  style={{ backgroundColor: textColor || "#1F2329" }}
                />
              </span>
            </button>
            <ColorPicker
              value={textColor}
              onChange={onTextColor ?? (() => undefined)}
              ariaLabel="Font color options"
              mode="font"
              trigger={
                <div className="flex h-8 items-center px-0.5 cursor-pointer">
                  <ChevronDownIcon className="h-3 w-3 text-wps-text-secondary" />
                </div>
              }
            />
          </div>
          <BorderPicker
            title="Borders"
            onApply={onBorder ?? (() => undefined)}
            currentColor={borderColor}
            currentStyle={borderStyle}
          />
          <ColorPicker
            value={fillColor}
            onChange={onFillColor ?? (() => undefined)}
            onHighlightRules={onHighlightCells}
            ariaLabel="Fill color"
            trigger={
              <div className="flex h-7 items-center gap-0.5 rounded px-1 hover:bg-wps-border cursor-pointer">
                <FillBucketIcon className="h-4 w-4 text-wps-text-primary" fill={fillColor || "currentColor"} />
                <ChevronDownIcon className="h-2.5 w-2.5 text-wps-text-secondary" />
              </div>
            }
          />
        </Group>

        <Divider />

        {/* 17. Format dropdown — opens the Format-as-Table picker (20 styles +
            Head Row / First Column / Banded toggles). */}
        <Group>
          <FormatButton
            onApplyTableStyle={onApplyTableStyle}
            onOpenFormatCells={onOpenFormatCells}
            onRowHeight={onRowHeight}
            onColumnWidth={onColumnWidth}
          />
        </Group>

        <Divider />

        {/* 18-21. Align L / C / R + V-align */}
        <Group>
          <ToolBtn
            icon={<AlignLeftIcon className="h-[18px] w-[18px]" />}
            title="Align Left"
            active={activeFormat?.h_align === "left"}
            onClick={onAlignLeft}
          />
          <ToolBtn
            icon={<AlignCenterIcon className="h-[18px] w-[18px]" />}
            title="Align Center"
            active={activeFormat?.h_align === "center"}
            onClick={onAlignCenter}
          />
          <ToolBtn
            icon={<AlignRightIcon className="h-[18px] w-[18px]" />}
            title="Align Right"
            active={activeFormat?.h_align === "right"}
            onClick={onAlignRight}
          />
          <RibbonDropdown
            label=""
            icon={<VAlignIcon align={activeFormat?.v_align} className="h-[18px] w-[18px]" />}
            triggerClassName="h-8"
          >
            <OverflowModeItem
              active={activeFormat?.v_align === "top"}
              icon={<VAlignTopIcon className="h-[18px] w-[18px]" />}
              label="Align Top"
              onClick={() => onVAlign?.("top")}
            />
            <OverflowModeItem
              active={(activeFormat?.v_align ?? "middle") === "middle"}
              icon={<VAlignMiddleIcon className="h-[18px] w-[18px]" />}
              label="Align Middle"
              onClick={() => onVAlign?.("middle")}
            />
            <OverflowModeItem
              active={activeFormat?.v_align === "bottom"}
              icon={<VAlignBottomIcon className="h-[18px] w-[18px]" />}
              label="Align Bottom"
              onClick={() => onVAlign?.("bottom")}
            />
          </RibbonDropdown>
        </Group>

        <Divider />

        {/* 22-23. Merge / Wrap */}
        <Group>
          <MergeMenu
            onMergeCenter={onMergeCenter}
            onMergeSame={onMergeSame}
            onMergeContent={onMergeContent}
            onMergeByRow={onMergeByRow}
            onUnmerge={onUnmerge}
            onSplitFill={onSplitFill}
            multiCell={mergeMultiCell}
            multiCol={mergeMultiCol}
            hasMerge={mergeHasMerge}
            sameMergeable={mergeSameMergeable}
          />

          <RibbonDropdown
            label="Wrap"
            icon={<WrapTextIcon className="h-[18px] w-[18px] text-wps-success" />}
            triggerClassName="h-8 text-[12px]"
          >
            <OverflowModeItem
              active={overflowMode === "overflow"}
              icon={<OverflowIcon className="h-[18px] w-[18px]" />}
              label="Overflow"
              onClick={() => onOverflowMode?.("overflow")}
            />
            <OverflowModeItem
              active={overflowMode === "wrap"}
              icon={<WrapTextIcon className="h-[18px] w-[18px]" />}
              label="Wrap"
              onClick={() => onOverflowMode?.("wrap")}
            />
            <OverflowModeItem
              active={overflowMode === "truncate"}
              icon={<TruncateIcon className="h-[18px] w-[18px]" />}
              label="Truncate"
              onClick={() => onOverflowMode?.("truncate")}
            />
          </RibbonDropdown>
        </Group>

        <Divider />

        {/* 24-27. Number format / % / Dec- / Dec+ */}
        <Group>
          <RibbonDropdown label={numberLabel} triggerClassName="w-[88px] h-8 text-[12px]">
            {/* Number-format menu — matches the rl_ms_excel reference: Fluent
                glyph + label rows (no sample column), selected row highlighted
                (no checkmark), and a disabled "More Number Formats…" (the
                Format Cells dialog isn't available yet). */}
            <div
              className="w-[153px]"
              style={{ fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", "Noto Sans", Helvetica, Arial, sans-serif' }}
            >
              {NUMBER_FORMATS.map((o, i) => {
                const selected = o.label === numberLabel;
                return (
                  <button
                    key={`${o.key}-${i}`}
                    type="button"
                    aria-label={o.label}
                    aria-pressed={selected}
                    onClick={() => onNumberFormat?.(o.key, o.pattern ?? null)}
                    className={`flex w-full items-center gap-2 whitespace-nowrap px-2 py-1 text-left text-[12px] text-[#323130] hover:bg-[#f3f2f1] ${selected ? "bg-[#edebe9]" : ""}`}
                    style={{ minHeight: 26 }}
                  >
                    <span className="flex h-5 w-5 shrink-0 items-center justify-center">
                      <o.Icon />
                    </span>
                    <span className="flex-1 text-[#252423]">{o.label}</span>
                  </button>
                );
              })}
              <div className="mx-2 my-1 h-px bg-[#d1d1d1]" />
              {/* Format Cells dialog not yet available — shown disabled. */}
              <button
                type="button"
                aria-label="More Number Formats..."
                disabled
                aria-disabled="true"
                className="flex w-full cursor-not-allowed items-center whitespace-nowrap px-2 py-1 text-left text-[12px] text-[#a19f9d] opacity-60"
                style={{ minHeight: 26 }}
              >
                More Number Formats...
              </button>
            </div>
          </RibbonDropdown>
          <ToolBtn
            icon={<PercentIcon className="h-[18px] w-[18px]" />}
            title="Percent Style"
            onClick={onPercent}
          />
          <ToolBtn
            icon={<DecimalIncreaseIcon className="h-[18px] w-[18px]" />}
            title="Increase Decimal"
            onClick={onIncreaseDecimal}
          />
          <ToolBtn
            icon={<DecimalDecreaseIcon className="h-[18px] w-[18px]" />}
            title="Decrease Decimal"
            onClick={onDecreaseDecimal}
          />
        </Group>

        <Divider />

        {/* 28. AutoSum */}
        <Group>
          <RibbonDropdown
            label=""
            icon={<AutoSumIcon className="h-[18px] w-[18px]" />}
            triggerClassName="h-8"
          >
            <MenuItem onClick={() => onAutoSum?.("sum")}>Sum</MenuItem>
            <MenuItem onClick={() => onAutoSum?.("average")}>Average</MenuItem>
            <MenuItem onClick={() => onAutoSum?.("count")}>Count Numbers</MenuItem>
            <MenuItem onClick={() => onAutoSum?.("max")}>Max</MenuItem>
            <MenuItem onClick={() => onAutoSum?.("min")}>Min</MenuItem>
          </RibbonDropdown>
        </Group>

        <Divider />

        {/* 29-30. Filter / Sort */}
        <Group>
          {filterMenu ? (
            <RibbonDropdown
              label=""
              icon={<FilterFunnelIcon className="h-[18px] w-[18px]" />}
              menuWidth={244}
              triggerClassName={`filter-menu-trigger h-8 ${filterMenu.active ? "bg-wps-border-strong" : ""}`}
              // Clicking the funnel toggles filter mode directly (and shows the
              // invalid-range alert when applicable). The menu opens only from
              // the chevron — matching WPS.
              onMainClick={filterMenu.onToggle}
            >
              <MenuItem
                icon={<FilterFunnelIcon className="h-3.5 w-3.5" />}
                onClick={filterMenu.onToggle}
              >
                Filter
              </MenuItem>
              <MenuItem
                icon={<FilterClearMiniIcon />}
                disabled={!filterMenu.hasConditions}
                onClick={filterMenu.onClearAll}
              >
                Clear All Filter Conditions
              </MenuItem>
              <MenuItem
                icon={<FilterReapplyMiniIcon />}
                disabled={!filterMenu.active}
                onClick={filterMenu.onReapply}
              >
                Reapply All Filter Conditions
              </MenuItem>
              <div className="my-1 h-px bg-[#eceef1]" />
              <MenuItem
                wrap
                icon={
                  filterMenu.includeBlankRows ? (
                    <CheckMiniIcon />
                  ) : (
                    <span className="h-3.5 w-3.5" />
                  )
                }
                disabled={!filterMenu.active}
                onClick={filterMenu.onToggleIncludeBlank}
              >
                Include Data Below Blank Rows in Filtering Range
              </MenuItem>
            </RibbonDropdown>
          ) : (
            <ToolBtn
              icon={<FilterFunnelIcon className="h-[18px] w-[18px]" />}
              title="Filter"
              onClick={onOpenFilter}
            />
          )}
          <RibbonDropdown
            label=""
            icon={<SortAZIcon className="h-[18px] w-[18px]" />}
            menuWidth={232}
            triggerClassName="h-8"
            // Clicking the icon runs the guarded primary sort (shows the
            // invalid-range alert when applicable); the menu opens only from
            // the chevron — matching WPS and the Filter split-button.
            onMainClick={onSortMain}
          >
            <MenuItem
              icon={<SortAZIcon className="h-4 w-4" />}
              onClick={onSortAsc}
            >
              Sort Smallest to Largest
            </MenuItem>
            <MenuItem
              icon={<SortZAIcon className="h-4 w-4" />}
              onClick={onSortDesc}
            >
              Sort Largest to Smallest
            </MenuItem>
            <MenuItem
              icon={<SortCustomIcon className="h-4 w-4" />}
              onClick={onOpenSort}
            >
              Custom Sort
            </MenuItem>
          </RibbonDropdown>
        </Group>

        <Divider />

        {/* 31-32. Chart / Image */}
        <Group>
          <div ref={chartBtnRef} className="relative">
            <ToolBtn
              icon={<ChartIcon className="h-[18px] w-[18px]" />}
              title="Insert Chart"
              active={chartMenuOpen}
              onClick={() => setChartMenuOpen((o) => !o)}
            />
            <ChartTypeMenu
              isOpen={chartMenuOpen}
              onClose={() => setChartMenuOpen(false)}
              anchorRef={chartBtnRef}
              activeSheetId={activeSheetId ?? null}
              selection={selection ?? null}
            />
          </div>
          <ToolBtn
            icon={<ImageIcon className="h-[18px] w-[18px]" />}
            title="Insert Image is not available"
            disabled
          />
        </Group>

        <Divider />

        {/* 33-35. Freeze / Find / Print */}
        <Group>
          <RibbonDropdown
            label="Freeze"
            icon={<FreezePanesIcon className="h-[18px] w-[18px]" />}
            triggerClassName="h-8 text-[12px]"
          >
            <FreezeMenuItems
              activeRow={activeRow}
              activeCol={activeCol}
              frozenRows={frozenRows}
              frozenCols={frozenCols}
              onFreeze={onFreeze}
              onFreezeFirstColumn={onFreezeFirstColumn}
              onFreezeFirstRow={onFreezeFirstRow}
              onFreezePreview={onFreezePreview}
            />
          </RibbonDropdown>
          {/* Search — opens the Find/Replace/Go To dialog directly (WPS parity:
              clicking the magnifier shows the tabbed panel, not a dropdown). */}
          <ToolBtn
            icon={<SearchIcon className="h-[18px] w-[18px]" />}
            title="Find and Replace"
            onClick={() => onOpenFind?.("find")}
          />
          <ToolBtn
            icon={<PrinterIcon className="h-[18px] w-[18px]" />}
            title="Print is not available"
            disabled
          />
        </Group>
      </div>

      {/* Right side: scroll right + collapse */}
      <button
        type="button"
        aria-label="Scroll right"
        onClick={() => scrollBy(200)}
        className="flex h-7 w-5 items-center justify-center text-wps-text-secondary hover:text-wps-text-primary cursor-pointer"
      >
        <svg viewBox="0 0 24 24" className="h-3 w-3" fill="currentColor"><path d="M9 6l6 6-6 6V6z" /></svg>
      </button>
      <button
        type="button"
        disabled
        aria-disabled="true"
        title="Not available"
        aria-label="Collapse ribbon"
        className="flex h-7 w-5 cursor-not-allowed items-center justify-center text-wps-text-secondary opacity-40"
      >
        <ChevronUpIcon className="h-3 w-3" />
      </button>

      <NumberFormatModal
        open={customFmtOpen}
        initialPattern={activeFormat?.number_format_pattern ?? "0.00"}
        onApply={(p) => onNumberFormat?.("custom", p)}
        onClose={() => setCustomFmtOpen(false)}
      />
    </div>
  );
}

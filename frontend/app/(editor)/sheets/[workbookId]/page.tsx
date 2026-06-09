"use client";

import { use, useEffect, useCallback, useRef, useState, useMemo } from "react";
import { useWorkbook } from "@/sheets/hooks/useWorkbooks";
import { useSheets } from "@/sheets/hooks/useSheets";
import { useCells, usePatchCells, useFormatCells, useApplyBorder, useClearCells, useMergeCells, useUnmergeCells, useSplitAndFill, useInsertRow, useDeleteRow, useInsertColumn, useDeleteColumn, useMoveColumns, useMoveRows } from "@/sheets/hooks/useCells";
import {
  useFilterState,
  usePutFilterRange,
  useClearFilterState,
  usePutColumnFilter,
  useClearColumnFilter,
} from "@/sheets/hooks/useFilterState";
import type { ColumnConditionWire } from "@/sheets/types/FilterState";
import { useCreateSheet, useUpdateSheet } from "@/sheets/hooks/useSheets";
import { usePivotTables, useCreatePivotTable } from "@/sheets/hooks/usePivotTables";
import { useSheetCharts } from "@/sheets/hooks/useSheetCharts";
import { useImages } from "@/sheets/hooks/useImages";
import { useCheckboxes } from "@/sheets/hooks/useCheckboxes";
import { mutationFetcher } from "@/sheets/fetcher";
import { computeHiddenRows } from "@/sheets/utils/computeHiddenRows";
import { normalizeDateInput } from "@/sheets/utils/normalizeDateInput";
import { fillValueAt } from "@/sheets/utils/fillSeries";
import { formatCellDisplay } from "@/sheets/utils/formatCellDisplay";
import { validateDataValidationValue } from "@/sheets/dataValidation/validateValue";
import {
  evaluateFormulaForCell,
  type CellValueGetter,
  type FormulaValue,
} from "@/sheets/conditionalFormatting/formulaEval";
import {
  parseNumberPattern,
  decimalsOfValue,
  buildNumberPattern,
  numberFormatKeyFor,
  MAX_DECIMALS,
} from "@/sheets/format/formatNumber";
import { buildCellFontString, getCellDisplayText } from "@/sheets/format/cellDisplay";
import { useSWRConfig } from "swr";
import type { Chart as SheetChart } from "@/sheets/types/Chart";
import { useUndoRedo } from "@/sheets/hooks/useUndoRedo";
import { useRowHeights, useUpsertRowHeight } from "@/sheets/hooks/useRowHeights";
import { useColumnWidths, useUpsertColumnWidth } from "@/sheets/hooks/useColumnWidths";
import {
  useRibbonTab,
  useActiveSheet,
  useCellSelection,
  useEditMode,
  useZoom,
} from "@/sheets/hooks/useSpreadsheetEditor";
import { a1ToCellRef, cellRefToA1, selectionToA1, VIEWPORT_RANGE } from "./types";
import type { SelectionRange } from "./types";
import type { CellRef } from "./types";
import type { CellFormat, CellFormatCreate, TextOverflowMode } from "@/sheets/types/CellFormat";
import type { Cell, CellPatch, MergeKind } from "@/sheets/types/Cell";
import { wrapTextLines } from "@/sheets/utils/wrapText";
import type { EditCommitReason, CellEditorHandle, EditorStylePatch } from "./components/CellGrid/CellEditor";
import { serializeRuns, parseRuns } from "@/sheets/utils/richText";
import type { BorderConfig } from "./components/BorderPicker";
import {
  buildTableStylePatches,
  type TableStyle,
  type TableStyleOptions,
} from "./components/FormatAsTableDropdown";
import defaultFormatRaw from "@/sheets/constants/defaultFormat.json";
import {
  expandToDataRegion,
  parseA1Range,
  regionToA1,
  type DataRegion,
} from "@/sheets/utils/expandToDataRegion";
import {
  copyRangeToClipboard,
  readClipboardMatrix,
} from "@/sheets/utils/clipboardService";

const DEFAULT_FORMAT = defaultFormatRaw as CellFormatCreate;

// Grid defaults (match CellGrid constants) — used for row/col auto-fit math.
const DEFAULT_ROW_PX = 20;
const DEFAULT_COL_PX = 70;
// Cell horizontal padding (matches CellCanvas: 4px each side).
const CELL_X_PADDING = 8;

// Lazy offscreen 2D context for measuring rendered text width (column auto-fit).
let _measureCanvas: HTMLCanvasElement | null = null;
function getMeasureCtx(): CanvasRenderingContext2D | null {
  if (typeof document === "undefined") return null;
  if (!_measureCanvas) _measureCanvas = document.createElement("canvas");
  return _measureCanvas.getContext("2d");
}

import { WarningCircleIcon } from "@/sheets/ui/icons/AppIcons";
import { TopBarSheets } from "./components/TopBarSheets";
import { RibbonTabs } from "./components/RibbonTabs";
import { RibbonBody } from "./components/RibbonBody";
import { FormulaBar } from "./components/FormulaBar";
import { CellGrid } from "./components/CellGrid";
import {
  CommentLayer,
  type CommentLayerHandle,
  ResolvedBlinkOverlay,
} from "./components/CommentLayer";
import { CommentsSidebar } from "./components/CommentLayer/CommentsSidebar";
import {
  useComments,
  useCommentThreadActions,
} from "@/sheets/hooks/useComments";
import { useInfoToast } from "@/sheets/hooks/useInfoToast";
import { useGridKeyboard } from "@/sheets/hooks/useGridKeyboard";
import { InfoToast } from "./components/InfoToast";
import { PromptModal } from "./components/PromptModal";
import type { CopyRange } from "./components/CellGrid/CopyMarchingAnts";
import { RecentChangesPanel } from "./components/RecentChangesPanel";
import type { ChangesFilter } from "@/sheets/types/CellChange";
import { StatusBar } from "./components/StatusBar";
import { SheetTabBar } from "./components/SheetTabBar";
import { CreatePivotTableDialog } from "./components/CreatePivotTableDialog";
import { PivotTableFieldsPanelHost } from "./components/PivotTableFieldsPanel";
import { DataValidationModal } from "./components/DataValidationDialog";
import { DataValidationToast } from "./components/DataValidationToast";
import { useDataValidations } from "@/sheets/hooks/useDataValidation";
import { DuplicatesToast } from "./components/DuplicatesToast";
import { useDataTools } from "@/sheets/hooks/useDataTools";
import FilterDialog from "./components/FilterDialog";
import FindReplaceDialog, { type ActiveTab } from "./components/FindReplaceDialog";
import { TipsDialog } from "./components/TipsDialog";
import type { CellImage } from "./components/CellImageOverlay";
import type { Chart } from "./components/ChartRenderer";
import {
  EditChartSidebar,
  type StyleSectionKey,
} from "./components/ChartRenderer/ChartEditorSidebar";
import { MiniToolbar } from "./components/MiniToolbar";
import { CellContextMenu } from "./components/CellContextMenu";
import {
  ConditionalFormattingPanel,
  type RuleCategory,
  type ConditionType as CFConditionType,
} from "./components/ConditionalFormattingPanel";
import { ManageCFDialog } from "./components/ManageCFDialog";
import type {
  ConditionalFormattingRule,
  ConditionalFormattingRuleCreate,
  ConditionalFormattingRuleUpdate,
} from "@/sheets/conditionalFormatting/types";
import { evaluateRules } from "@/sheets/conditionalFormatting/evaluator";
import {
  useConditionalFormatting,
  useCreateCFRule,
  useUpdateCFRuleDynamic,
  useClearCFRules,
} from "@/sheets/hooks/useConditionalFormatting";
import type { CFAction } from "./components/ConditionalFormatDropdown";
import {
  buildColorScaleRule,
  buildDataBarRule,
  defaultIconThresholds,
} from "./components/ConditionalFormattingPanel/panelOptions";
import { clearSelectionFromRule } from "@/sheets/utils/rangeMath";
import {
  buildSortUpdates,
  buildCustomSortUpdates,
  detectHasHeaderRow,
  type CustomSortLevel,
  type CustomSortOptions,
  type RangeBounds,
} from "@/sheets/utils/sortAlgo";
import type { SortAction } from "./components/SortDropdown";
import { CustomSortDialog } from "./components/CustomSortDialog";
import { SortReminderModal } from "./components/SortReminderModal";
import { MergeConfirmDialog } from "./components/MergeMenu";
import { HeaderFilterPopover } from "./components/HeaderFilterPopover";
import { HeaderActionMenu, type HeaderAction } from "./components/HeaderActionMenu";
import { ImportFileDataDialog } from "./components/ImportFileDataDialog";

interface PageParams {
  params: Promise<{ workbookId: string }>;
}

const CF_FLAT_BASE = "/api/sheets/conditional-formatting";

// Map a CF rule resource → its create payload (to recreate it on undo).
function cfRuleToCreate(r: ConditionalFormattingRule): ConditionalFormattingRuleCreate {
  return {
    rule_type: r.rule_type,
    operator: r.operator,
    values: r.values,
    ranges: r.ranges,
    format_style: r.format_style,
    priority: r.priority,
    stop_if_true: r.stop_if_true,
  };
}

// Map a CF rule resource → a full PATCH body (to restore its prior state on
// undo of an edit). Every mutable field is carried so the rule reverts exactly.
function cfRuleToUpdate(r: ConditionalFormattingRule): ConditionalFormattingRuleUpdate {
  return {
    rule_type: r.rule_type,
    operator: r.operator,
    values: r.values,
    ranges: r.ranges,
    format_style: r.format_style,
    priority: r.priority,
    stop_if_true: r.stop_if_true,
    enabled: r.enabled,
  };
}

export default function SpreadsheetEditorPage({ params }: PageParams) {
  // The URL segment is the workbook's public slug (or a legacy numeric id).
  const { workbookId: workbookRef } = use(params);

  // ── Data hooks (from lib/hooks/) ─────────────────────────────────────────
  const { workbook, isLoading: wbLoading, error: wbError } = useWorkbook(workbookRef);
  // Numeric DB id for the child hooks. A legacy numeric URL is known
  // immediately; a slug URL resolves once the workbook loads.
  const workbookId =
    workbook?.id ?? (/^\d+$/.test(workbookRef) ? parseInt(workbookRef, 10) : null);
  const { sheets, isLoading: sheetsLoading } = useSheets(workbookId);
  const { trigger: createSheet } = useCreateSheet(workbookId);
  // Persists freeze_rows/freeze_cols when freeze actions fire from page-level
  // handlers (ribbon-level view settings persist inside ViewRibbon itself).
  // Bound below once activeSheetId is known.

  // ── Local UI state (from hooks.ts) ──────────────────────────────────────
  const { activeTab, switchTab } = useRibbonTab();
  const { activeSheetId, setActiveSheetId, switchSheet } = useActiveSheet(null);
const { selection, setSelection, selectCell } = useCellSelection(activeSheetId);
const { editMode, editValue, enterEdit, exitEdit, setEditValue } =
  useEditMode();

// Drop any in-progress cell editor when the active sheet changes — leaving
// edit mode on would point the editor input at coords that belong to a
// different sheet's selection.
useEffect(() => {
  exitEdit();
  // eslint-disable-next-line react-hooks/exhaustive-deps
}, [activeSheetId]);

  const { zoom, setZoom } = useZoom(100);
  // Document mode (top-bar toggle): "edit" = editable, "read" = read/comment only.
  const [docMode, setDocMode] = useState<"edit" | "read">("edit");
  // Green success toast shown on a real mode switch (auto-dismiss).
  const [modeToast, setModeToast] = useState<string | null>(null);
  const handleDocModeChange = useCallback(
    (mode: "edit" | "read") => {
      setDocMode((prev) => {
        if (prev !== mode) {
          setModeToast(
            mode === "read" ? "Switched to reading mode" : "Switched to edit mode",
          );
        }
        return mode;
      });
    },
    [],
  );
  useEffect(() => {
    if (!modeToast) return;
    const t = setTimeout(() => setModeToast(null), 2000);
    return () => clearTimeout(t);
  }, [modeToast]);

  // Set initial active sheet once sheets load. Prefer the sheet the user was
  // last on (persisted per-tab) so a refresh returns to the same sheet rather
  // than snapping back to the first one.
  useEffect(() => {
    if (sheets.length > 0 && activeSheetId === null) {
      let initial = sheets[0].id;
      if (typeof window !== "undefined") {
        const raw = sessionStorage.getItem(`sheets:activeSheet:${workbookId}`);
        const savedId = raw ? parseInt(raw, 10) : NaN;
        if (!Number.isNaN(savedId) && sheets.some((s) => s.id === savedId)) {
          initial = savedId;
        }
      }
      setActiveSheetId(initial);
    }
  }, [sheets, activeSheetId, setActiveSheetId, workbookId]);

  // ── Persist & restore active cell / sheet across refresh ──────────────────
  // The active cell used to reset to A1 on reload. We persist the selection
  // (per workbook+sheet) and the active sheet (per workbook) to sessionStorage
  // — per-tab, survives refresh — and restore on mount. Restore runs at most
  // once per (workbook, sheet) so it never clobbers a live in-session change.
  const selRestoredRef = useRef<Set<string>>(new Set());

  useEffect(() => {
    if (activeSheetId === null || typeof window === "undefined") return;
    sessionStorage.setItem(
      `sheets:activeSheet:${workbookId}`,
      String(activeSheetId),
    );
  }, [activeSheetId, workbookId]);

  useEffect(() => {
    if (activeSheetId === null || typeof window === "undefined") return;
    const key = `${workbookId}:${activeSheetId}`;
    if (selRestoredRef.current.has(key)) return;
    selRestoredRef.current.add(key);
    const raw = sessionStorage.getItem(`sheets:sel:${key}`);
    if (!raw) return;
    try {
      const parsed = JSON.parse(raw) as SelectionRange;
      if (parsed?.anchor && parsed?.focus) setSelection(parsed);
    } catch {
      /* ignore malformed persisted selection */
    }
  }, [activeSheetId, workbookId, setSelection]);

  useEffect(() => {
    if (activeSheetId === null || typeof window === "undefined") return;
    sessionStorage.setItem(
      `sheets:sel:${workbookId}:${activeSheetId}`,
      JSON.stringify(selection),
    );
  }, [selection, activeSheetId, workbookId]);

  // Active sheet object — source of truth for view toggles (gridlines, headings).
  const activeSheet = sheets.find((s) => s.id === activeSheetId) ?? null;
  const showGridlines = activeSheet?.view_grid_lines ?? true;
  const showHeadings = activeSheet?.view_headings ?? true;

  // Interlaced-row colour — persisted on the sheet (DB column view_interlaced_color).
  const [interlacedColor, setInterlacedColor] = useState<string | null>(null);

  // WPS "Eye Protection Mode" — soft-green grid tint, persisted (DB column view_eye_protect).
  const [eyeProtect, setEyeProtect] = useState(false);

  // Highlight Row & Column — crosshair tint of the active row/col,
  // persisted (DB column view_highlight_color).
  const [highlightColor, setHighlightColor] = useState<string | null>(null);

  // Hydrate local view-state mirrors from the active sheet whenever it
  // changes (sheet switch, SWR refresh, fresh page load).
  useEffect(() => {
    if (!activeSheet) return;
    setInterlacedColor(activeSheet.view_interlaced_color);
    setEyeProtect(activeSheet.view_eye_protect);
    setHighlightColor(activeSheet.view_highlight_color);
  }, [activeSheet]);

  // ── Cell data ────────────────────────────────────────────────────────────
  const { cells, merges, isLoading: cellsLoading } = useCells(
    activeSheetId,
    VIEWPORT_RANGE,
  );
  const { trigger: patchCells } = usePatchCells(activeSheetId);
  const { trigger: formatCells } = useFormatCells(activeSheetId);
  const { trigger: applyBorder } = useApplyBorder(activeSheetId);
  const { trigger: clearCells } = useClearCells(activeSheetId);
  const { trigger: mergeCells } = useMergeCells(activeSheetId);
  const { trigger: unmergeCells } = useUnmergeCells(activeSheetId);
  const { trigger: splitAndFill } = useSplitAndFill(activeSheetId);
  const { trigger: upsertRowHeight } = useUpsertRowHeight(activeSheetId);
  const { trigger: upsertColumnWidth } = useUpsertColumnWidth(activeSheetId);
  const { trigger: insertRows } = useInsertRow(activeSheetId);
  const { trigger: deleteRows } = useDeleteRow(activeSheetId);
  const { trigger: insertColumns } = useInsertColumn(activeSheetId);
  const { trigger: deleteColumns } = useDeleteColumn(activeSheetId);
  const { trigger: moveColumns } = useMoveColumns(activeSheetId);
  const { trigger: moveRows } = useMoveRows(activeSheetId);
  const { trigger: persistSheet } = useUpdateSheet(activeSheetId ?? null);
  const { rowHeights: rowHeightRows } = useRowHeights(activeSheetId ?? null);
  const { columnWidths: colWidthRows } = useColumnWidths(activeSheetId ?? null);

  // ── Conditional formatting: persisted rules → live per-cell overlay map ──
  const { rules: cfRules, refresh: cfRulesMutate } = useConditionalFormatting(activeSheetId);
  const { trigger: createCFRule } = useCreateCFRule(activeSheetId);
  const { trigger: updateCFRule } = useUpdateCFRuleDynamic();
  const { trigger: clearCFRules } = useClearCFRules(activeSheetId);
  const cfOverlays = useMemo(
    () => evaluateRules(cfRules, cells),
    [cfRules, cells],
  );

  // ── Undo/Redo stack ──────────────────────────────────────────────────────
  const undoRedo = useUndoRedo();

  // ── Batch 4: Format Cells dialog state (dialog removed; setters retained as no-ops) ──
  const [, setFormatCellsOpen] = useState(false);

  // ── Data Validation modal state (Data ribbon → Data Validation) ──────────
  // Data Validation opens the same drop-down modal as Insert ribbon → Custom
  // Drop-Down List, anchored at the active cell (matches incoming #41).
  const [dataValidationOpen, setDataValidationOpen] = useState(false);
  // True while a PivotTable modal (Create dialog or Fields builder) is open.
  // Synced from those states (declared later) via an effect; read through a ref
  // so the modal-opener handlers defined here can guard without depending on a
  // later-declared variable. Other ribbon modals won't open while a pivot modal
  // is up (the grid stays clickable for range-picking).
  const pivotModalOpenRef = useRef(false);
  const handleDataValidation = useCallback(() => {
    if (pivotModalOpenRef.current) return;
    setDataValidationOpen(true);
  }, []);

  // Data-validation rules for the active sheet — drives commit-time enforcement
  // (reject / warning / info) and the transient error toast below.
  const { items: dataValidationRules } = useDataValidations(activeSheetId ?? null);
  // "row:col" → option list + parallel colors for cells whose drop-down rule
  // has Color on — drives the in-cell colored chip rendering in CellCanvas.
  const dvColorChips = useMemo(() => {
    const map = new Map<string, { options: string[]; colors: string[] }>();
    for (const rule of dataValidationRules) {
      if (rule.option_color && rule.options.length > 0) {
        map.set(`${rule.row}:${rule.col}`, {
          options: rule.options,
          colors: rule.option_colors ?? [],
        });
      }
    }
    return map;
  }, [dataValidationRules]);
  const [dvToast, setDvToast] = useState<{
    row: number;
    col: number;
    title: string;
    message: string;
    seq: number;
  } | null>(null);

  // ── Data ribbon: Duplicates pill (incoming #41) ──────────────────────────
  // Highlight/delete duplicate values in the selection; "highlight" surfaces a
  // toast offering "View distribution" → builds a Statistical Charts sheet.
  const [dupToastOpen, setDupToastOpen] = useState(false);
  const [dupSummary, setDupSummary] = useState<{ value: string; count: number }[]>([]);
  const [dupErrorOpen, setDupErrorOpen] = useState(false);
  const handleDuplicates = useCallback(
    async (action: import("./components/DuplicatesDropdown").DuplicatesAction) => {
      if (!activeSheetId || !selection) return;
      const r1 = Math.min(selection.anchor.row, selection.focus.row);
      const r2 = Math.max(selection.anchor.row, selection.focus.row);
      const c1 = Math.min(selection.anchor.col, selection.focus.col);
      const c2 = Math.max(selection.anchor.col, selection.focus.col);
      const isSingleCell = r1 === r2 && c1 === c2;
      if (isSingleCell) {
        setDupErrorOpen(true);
        return;
      }
      const inRange = cells.filter(
        (c) => c.row >= r1 && c.row <= r2 && c.col >= c1 && c.col <= c2,
      );
      const buckets = new Map<string, { row: number; col: number }[]>();
      for (const cell of inRange) {
        const v = (cell.computed_value ?? cell.value ?? "").toString().trim();
        if (!v) continue;
        if (!buckets.has(v)) buckets.set(v, []);
        buckets.get(v)!.push({ row: cell.row, col: cell.col });
      }
      const dupCells: { row: number; col: number }[] = [];
      const distribution: { value: string; count: number }[] = [];
      for (const [val, arr] of buckets.entries()) {
        distribution.push({ value: val, count: arr.length });
        if (arr.length > 1) dupCells.push(...arr);
      }
      if (dupCells.length === 0) {
        setDupErrorOpen(true);
        return;
      }
      if (action.kind === "highlight") {
        const color = action.color;
        for (const c of dupCells) {
          const a1 = cellRefToA1({ row: c.row, col: c.col });
          await formatCells({ range: a1, format: { fill_color: color ?? null } }).catch(
            () => {},
          );
        }
        if (color != null) {
          distribution.sort((a, b) => b.count - a.count);
          setDupSummary(distribution);
          setDupToastOpen(true);
        }
      } else {
        await patchCells({
          updates: dupCells.map((c) => ({ row: c.row, col: c.col, value: "" })),
        }).catch(() => {});
      }
    },
    [activeSheetId, selection, cells, formatCells, patchCells],
  );

  // "View distribution" toast → new "Statistical Charts" sheet + table + chart.
  const handleViewDuplicateDistribution = useCallback(async () => {
    if (!workbookId || dupSummary.length === 0) {
      setDupErrorOpen(true);
      setDupToastOpen(false);
      return;
    }
    setDupToastOpen(false);
    const newSheet = await createSheet({ name: "Statistical Charts" });
    if (!newSheet) return;
    const newSheetId = newSheet.id;
    const tableUpdates: { row: number; col: number; value: string }[] = [
      { row: 1, col: 1, value: "Value" },
      { row: 1, col: 2, value: "Count" },
    ];
    dupSummary.forEach((entry, idx) => {
      tableUpdates.push({ row: 2 + idx, col: 1, value: entry.value });
      tableUpdates.push({ row: 2 + idx, col: 2, value: String(entry.count) });
    });
    await mutationFetcher(`/api/sheets/sheets/${newSheetId}/cells`, {
      arg: { method: "PATCH", body: { updates: tableUpdates } },
    }).catch(() => {});
    const lastRow = 1 + dupSummary.length;
    const dataRange = `A1:B${lastRow}`;
    await mutationFetcher(`/api/sheets/sheets/${newSheetId}/charts`, {
      arg: {
        method: "POST",
        body: {
          anchor_row: 2,
          anchor_col: 4,
          width_px: 480,
          height_px: 320,
          chart_type: "column",
          chart_subtype: "clustered",
          title: "Duplicate distribution",
          data_range: dataRange,
        },
      },
    }).catch(() => {});
    setActiveSheetId(newSheetId);
  }, [workbookId, dupSummary, createSheet, setActiveSheetId]);

  // ── Data ribbon: "More" pill (Text→Number, Text→Columns, Smart Fill, etc.) ─
  const { run: runDataTool } = useDataTools({
    workbookId,
    activeSheetId,
    sheets,
    cells,
    onSwitchSheet: setActiveSheetId,
  });
  const [dataToolMsg, setDataToolMsg] = useState<string | null>(null);
  const handleDataMore = useCallback(
    async (action: import("./components/DataMoreDropdown").DataMoreAction) => {
      if (activeSheetId == null || !selection) return;
      const rect = {
        r1: Math.min(selection.anchor.row, selection.focus.row),
        r2: Math.max(selection.anchor.row, selection.focus.row),
        c1: Math.min(selection.anchor.col, selection.focus.col),
        c2: Math.max(selection.anchor.col, selection.focus.col),
      };
      setDataToolMsg(await runDataTool(action, rect));
    },
    [activeSheetId, selection, runDataTool],
  );
  useEffect(() => {
    if (!dataToolMsg) return;
    const t = setTimeout(() => setDataToolMsg(null), 4000);
    return () => clearTimeout(t);
  }, [dataToolMsg]);

  // WPS-style top-center warning toast — used for PivotTable source validation
  // (e.g. "first row of the selection cannot contain blank or merged cells").
  const [pivotWarning, setPivotWarning] = useState<string | null>(null);
  useEffect(() => {
    if (!pivotWarning) return;
    const t = setTimeout(() => setPivotWarning(null), 5000);
    return () => clearTimeout(t);
  }, [pivotWarning]);

  // ── Edit Chart sidebar (incoming #41) ────────────────────────────────────
  // Docked flex sibling that contracts the grid; opened by clicking a chart
  // element via CellGrid's onOpenChartSidebar.
  const [chartSidebar, setChartSidebar] = useState<{
    chartId: number;
    section?: StyleSectionKey;
    seq: number;
    /** True when the target chart has lost focus — the sidebar stays open but
     *  renders greyed (matches WPS: deselecting a chart dims, never closes,
     *  its editor; only the X closes it). */
    inactive?: boolean;
  } | null>(null);
  const handleOpenChartSidebar = useCallback(
    (chartId: number, section?: StyleSectionKey) => {
      setChartSidebar((prev) => ({ chartId, section, seq: (prev?.seq ?? 0) + 1, inactive: false }));
    },
    [],
  );

  // Chart "Select data range" picker — mirrors the live grid selection into
  // the chart's Data Range field while active.
  const [chartRangePick, setChartRangePick] = useState<number | null>(null);
  const [chartRangeDraft, setChartRangeDraft] = useState("");
  const handleEnterChartRangePick = useCallback(
    (chartId: number) => {
      setChartRangePick(chartId);
      setChartRangeDraft(selectionToA1(selection));
    },
    [selection],
  );
  const handleExitChartRangePick = useCallback(() => setChartRangePick(null), []);
  useEffect(() => {
    if (chartRangePick == null) return;
    setChartRangeDraft(selectionToA1(selection));
  }, [chartRangePick, selection]);
  useEffect(() => {
    if (chartRangePick == null) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setChartRangePick(null);
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [chartRangePick]);
  // The sidebar no longer closes on chart deselect (it greys instead), so its
  // previous teardown via close-on-deselect is gone. Tear it down explicitly
  // when the active sheet changes — its chart belongs to the old sheet.
  useEffect(() => {
    setChartSidebar(null);
    setChartRangePick(null);
    setChartRangeDraft("");
  }, [activeSheetId]);

  // ── Batch 6: Filter + Sort dialog state ──────────────────────────────────
  const [filterOpen, setFilterOpen] = useState(false);
  // "Select a range with data" warning when AutoFilter is clicked on no data.
  const [filterAlertOpen, setFilterAlertOpen] = useState(false);
  // AutoFilter "on" range (header row = startRow). null = filter off.
  // Persisted server-side via /api/sheets/sheets/{sheet_id}/filter-state.
  // The hooks revalidate the GET key on every mutation, so the local
  // `filterRange` / `columnFilters` / `includeBlankRows` derived values stay
  // in sync with the DB across reloads + tabs.
  const { state: persistedFilterState, refresh: refreshFilterState } =
    useFilterState(activeSheetId);
  const { trigger: putFilterRange } = usePutFilterRange(activeSheetId);
  const { trigger: clearFilterStateOnServer } =
    useClearFilterState(activeSheetId);
  const { trigger: putColumnFilter } = usePutColumnFilter(activeSheetId);
  const { trigger: clearColumnFilterOnServer } =
    useClearColumnFilter(activeSheetId);

  const filterRange: DataRegion | null = useMemo(() => {
    const r = persistedFilterState?.range;
    if (!r) return null;
    return {
      startRow: r.start_row,
      endRow: r.end_row,
      startCol: r.start_col,
      endCol: r.end_col,
    };
  }, [persistedFilterState]);
  const includeBlankRows = persistedFilterState?.range?.include_blank_rows ?? false;
  // Custom Sort multi-level dialog state. `sortRange` is the range the dialog
  // operates on (resolved from the selection ± the Sort Reminder choice).
  const [customSortOpen, setCustomSortOpen] = useState(false);
  const [sortRange, setSortRange] = useState<RangeBounds | null>(null);
  const [sortReminderOpen, setSortReminderOpen] = useState(false);
  const [sortReminderPair, setSortReminderPair] = useState<{
    sel: RangeBounds;
    region: RangeBounds;
  } | null>(null);
  // Import File Data dialog state
  const [importOpen, setImportOpen] = useState(false);
  // Per-column applied filters, derived from the persisted state so the funnel
  // UI + row-hiding both read from the DB. A column carries EITHER a By-Item
  // allowed-values list OR a By-Condition filter (mutually exclusive) — keep
  // them in separate maps so a condition column never lands in the allow-list
  // path with an empty array (which would hide every row).
  const columnFilters = useMemo(() => {
    const m = new Map<number, string[]>();
    for (const c of persistedFilterState?.columns ?? []) {
      if (!c.condition) m.set(c.col_idx, c.allowed_values);
    }
    return m;
  }, [persistedFilterState]);
  const columnConditions = useMemo(() => {
    const m = new Map<number, ColumnConditionWire>();
    for (const c of persistedFilterState?.columns ?? []) {
      if (c.condition) m.set(c.col_idx, c.condition);
    }
    return m;
  }, [persistedFilterState]);
  // Every column with ANY active filter (item or condition) — drives the funnel
  // indicator and "clear all".
  const filteredColumns = useMemo(
    () => new Set<number>([...columnFilters.keys(), ...columnConditions.keys()]),
    [columnFilters, columnConditions],
  );

  // Effective filter range — auto-extends the user's original `filterRange`
  // downward so any new non-blank value typed BELOW the range (in ANY column
  // that sits inside the filter's column scope) becomes part of the filter
  // automatically. The cell stays at its real row (`cell.row` is unchanged);
  // we only widen the row window that's considered "data" for the filter pass
  // — both for hiding (computeHiddenRows) and the popover's value list.
  const effectiveFilterRange = useMemo(() => {
    if (!filterRange) return undefined;
    let endRow = filterRange.endRow;
    for (const c of cells) {
      if (c.col < filterRange.startCol || c.col > filterRange.endCol) continue;
      if (c.row <= endRow) continue;
      const raw = c.computed_value ?? c.value;
      if (raw == null || raw === "") continue;
      if (c.row > endRow) endRow = c.row;
    }
    return {
      startRow: filterRange.startRow,
      startCol: filterRange.startCol,
      endRow,
      endCol: filterRange.endCol,
    };
  }, [cells, filterRange]);

  // Rows collapsed by the active "By Item" filter — shared by the grid render
  // (via CellGrid) and keyboard nav (so arrows step over hidden rows). The
  // filter range is passed so rows OUTSIDE that range are never hidden, even
  // if they happen to be blank in the filtered column.
  const hiddenRows = useMemo(
    () =>
      computeHiddenRows(
        cells,
        columnFilters,
        effectiveFilterRange?.startRow ?? 1,
        effectiveFilterRange,
        columnConditions,
      ),
    [cells, columnFilters, columnConditions, effectiveFilterRange],
  );

  // Distinct display values of the selection's column, keyed exactly like
  // computeHiddenRows / HeaderFilterPopover (String(computed_value ?? value),
  // blanks → "(Blanks)"). The Data ▸ Filter dialog consumes this so its OK
  // writes a `columnFilters` entry the row-hiding path understands.
  const filterColumnValues = useMemo(() => {
    const seen = new Set<string>();
    const out: string[] = [];
    let hasBlank = false;
    for (const c of cells) {
      if (c.col !== selection.anchor.col) continue;
      const raw = c.computed_value ?? c.value;
      if (raw == null || raw === "") {
        hasBlank = true;
        continue;
      }
      const key = String(raw);
      if (!seen.has(key)) {
        seen.add(key);
        out.push(key);
      }
    }
    return hasBlank ? ["(Blanks)", ...out] : out;
  }, [cells, selection.anchor.col]);
  // A column's persisted filter is one of: a By-Item allowed-values list, a
  // By-Condition filter, or none. Snapshotting it lets undo/redo restore the
  // exact prior state by re-PUT-ing it (filters live server-side).
  type ColFilterSnapshot =
    | { kind: "items"; allowed: string[] }
    | { kind: "condition"; condition: ColumnConditionWire }
    | { kind: "none" };

  const captureColFilter = useCallback(
    (col: number): ColFilterSnapshot => {
      const cond = columnConditions.get(col);
      if (cond) return { kind: "condition", condition: cond };
      const items = columnFilters.get(col);
      if (items) return { kind: "items", allowed: items };
      return { kind: "none" };
    },
    [columnFilters, columnConditions],
  );

  const applyColFilter = useCallback(
    (col: number, snap: ColFilterSnapshot) => {
      if (snap.kind === "none") {
        void clearColumnFilterOnServer({ colIdx: col });
      } else if (snap.kind === "condition") {
        void putColumnFilter({ colIdx: col, payload: { condition: snap.condition } });
      } else {
        void putColumnFilter({ colIdx: col, payload: { allowed_values: snap.allowed } });
      }
    },
    [clearColumnFilterOnServer, putColumnFilter],
  );

  // Apply a per-column filter AND record it as ONE undo step. Without this the
  // filter change pushed nothing, so a later Cmd+Z popped the PREVIOUS entry
  // (e.g. a merge) — making merge/unmerge/filter all look like "undo broken".
  const setColumnFilterUndoable = useCallback(
    (col: number, next: ColFilterSnapshot) => {
      const prior = captureColFilter(col);
      applyColFilter(col, next);
      undoRedo.push({
        do: () => applyColFilter(col, next),
        undo: () => applyColFilter(col, prior),
      });
    },
    [captureColFilter, applyColFilter, undoRedo],
  );

  // Snapshot the FULL filter state (range + every column condition/items +
  // include_blank_rows) so an undo can put it back as one atomic step. Used
  // by the AutoFilter toggle, Clear All, and Include-Blanks paths — without
  // it those operations push nothing and a later Cmd+Z pops a different
  // entry (e.g. a merge), making "undo filter" look broken.
  type FullFilterSnapshot = {
    range: {
      start_row: number;
      end_row: number;
      start_col: number;
      end_col: number;
      include_blank_rows: boolean;
    } | null;
    cols: { col: number; snap: ColFilterSnapshot }[];
  };
  const captureFullFilterState = useCallback((): FullFilterSnapshot => {
    const r = persistedFilterState?.range;
    const cols: { col: number; snap: ColFilterSnapshot }[] = [];
    const all = new Set<number>([
      ...columnFilters.keys(),
      ...columnConditions.keys(),
    ]);
    for (const c of all) cols.push({ col: c, snap: captureColFilter(c) });
    return {
      range: r
        ? {
            start_row: r.start_row,
            end_row: r.end_row,
            start_col: r.start_col,
            end_col: r.end_col,
            include_blank_rows: r.include_blank_rows,
          }
        : null,
      cols,
    };
  }, [persistedFilterState, columnFilters, columnConditions, captureColFilter]);

  const applyFullFilterState = useCallback(
    (snap: FullFilterSnapshot) => {
      // Wipe the current server state, then reapply the snapshot. The order
      // matters: clearing first guarantees no stale column entries survive
      // when the snapshot has fewer columns than the current state.
      void clearFilterStateOnServer();
      if (snap.range) {
        void putFilterRange(snap.range);
        for (const c of snap.cols) applyColFilter(c.col, c.snap);
      }
    },
    [clearFilterStateOnServer, putFilterRange, applyColFilter],
  );

  // OK in the Data ▸ Filter dialog: write the checked values into columnFilters
  // for the active column (or clear the filter when everything is checked).
  const handleApplyColumnFilter = useCallback(
    (checkedValues: string[]) => {
      const col = selection.anchor.col;
      const next: ColFilterSnapshot =
        checkedValues.length >= filterColumnValues.length
          ? { kind: "none" }
          : { kind: "items", allowed: checkedValues };
      setColumnFilterUndoable(col, next);
      setFilterOpen(false);
    },
    [selection.anchor.col, filterColumnValues.length, setColumnFilterUndoable],
  );
  // Checkbox cells are toggle-only — typing/editing text in them is blocked
  // (clicking the box flips 1/0). Track which cells are checkboxes so the
  // edit-entry handlers below can refuse to open the inline editor there.
  const { checkboxes: sheetCheckboxes } = useCheckboxes(activeSheetId);
  const isCheckboxCell = useCallback(
    (row: number, col: number) =>
      sheetCheckboxes.some((cb) => cb.row === row && cb.col === col),
    [sheetCheckboxes],
  );
  // Active header-filter popover state (which column + its anchor rect)
  const [headerFilter, setHeaderFilter] = useState<{
    columnIdx: number;
    rect: DOMRect;
  } | null>(null);
  // The filter popover is scoped to one column; if the selection moves to a
  // different column it would show stale values, so dismiss it. (Re-selecting
  // within the same column keeps it open.)
  // The filter popover/dialog is pinned to the cell it was opened from. Moving
  // the active cell AT ALL (mouse OR keyboard) must dismiss it — otherwise it
  // lingers, detached, showing the previous column's values. (Mouse click-away
  // is also caught by the popover's own capture-phase outside-click; this
  // covers keyboard navigation, which fires no mousedown.)
  const activeCellRow = selection.anchor.row;
  const activeCellCol = selection.anchor.col;
  useEffect(() => {
    setHeaderFilter(null);
    setFilterOpen(false);
  }, [activeCellRow, activeCellCol]);
  // ColumnHeader / RowHeader kebab dropdown state.
  const [headerMenu, setHeaderMenu] = useState<{
    axis: "column" | "row";
    index: number;
    rect: DOMRect;
  } | null>(null);
  // Tracks WHERE the current edit was initiated — cell click / keystroke
  // ("cell") or the formula-bar input ("formula"). When "formula", the
  // CellEditor must NOT auto-focus on mount (otherwise it steals the
  // cursor from the formula bar input and the user can't type there).
  // Reset to "cell" automatically whenever edit mode ends so the next
  // cell-initiated edit (typing, F2, Enter, double-click) gets the
  // normal autoFocus behaviour.
  const [editOrigin, setEditOrigin] = useState<"cell" | "formula">("cell");
  useEffect(() => {
    if (editMode === "idle" && editOrigin !== "cell") {
      setEditOrigin("cell");
    }
  }, [editMode, editOrigin]);

  // ── Batch 7: Find dialog state ───────────────────────────────────────────
  const [findOpen, setFindOpen] = useState(false);
  const [findTab, setFindTab] = useState<ActiveTab>("find");
  // Find/Replace matches highlighted ON THE SHEET (no results list in the
  // dialog). `searchHits` are 1-based {row,col}; the active one gets a border.
  const [searchHits, setSearchHits] = useState<{ row: number; col: number }[]>([]);
  const [searchActiveIdx, setSearchActiveIdx] = useState(-1);
  const searchHighlightSet = useMemo(
    () => new Set(searchHits.map((h) => `${h.row}:${h.col}`)),
    [searchHits],
  );
  const searchActiveKey =
    searchActiveIdx >= 0 && searchHits[searchActiveIdx]
      ? `${searchHits[searchActiveIdx].row}:${searchHits[searchActiveIdx].col}`
      : null;

  // ── Format Painter (brush): stores the captured format until next click ──
  const [paintFormat, setPaintFormat] = useState<CellFormatCreate | null>(null);

  // ── Freeze Panes state (rl_excel parity) — persisted on the sheet ──────
  const [frozenRows, setFrozenRows] = useState(0);
  const [frozenCols, setFrozenCols] = useState(0);
  // Leading columns clipped to zero width by "Freeze First Column" while
  // scrolled — the leftmost visible column becomes the lone frozen column and
  // the columns before it are clipped away (WPS parity).
  const [clippedCols, setClippedCols] = useState(0);
  const [clippedRows, setClippedRows] = useState(0);
  // Hover preview of a pending freeze (Freeze Panes menu) — grid tints the
  // rows/cols that would be frozen so the user can verify before applying.
  const [freezePreview, setFreezePreview] = useState<{
    rows: number;
    cols: number;
  } | null>(null);

  // ── Ribbon collapse — hides RibbonTabs + RibbonBody, shows a green
  //    "expand" chevron on the FormulaBar's right side instead. ────────────
  const [ribbonCollapsed, setRibbonCollapsed] = useState(false);
  const toggleRibbonCollapse = useCallback(
    () => setRibbonCollapsed((v) => !v),
    [],
  );

  // ── Comment system — imperative handle so the Collaboration ribbon's
  //    "New Comment" / "All Comments" can open the floating tile on the
  //    currently-active cell without prop drilling through RibbonBody.
  const commentLayerRef = useRef<CommentLayerHandle | null>(null);
  // Sidebar lives in-flow alongside the grid (NOT a fixed overlay) so it
  // pushes the grid narrower instead of covering the toolbar + canvas.
  const [commentsSidebarOpen, setCommentsSidebarOpen] = useState(false);
  // Bumped whenever the panel is (re)invoked via "All Comments" / a marker, so
  // the sidebar resets its filters to All Sheets / All Comments — even when it
  // is ALREADY open (re-clicking the dropdown is otherwise a no-op).
  const [commentFilterResetNonce, setCommentFilterResetNonce] = useState(0);
  const handleNewComment = useCallback(() => {
    commentLayerRef.current?.openCreateOnActive();
  }, []);
  const handleAllComments = useCallback(() => {
    setCommentsSidebarOpen(true);
    setCommentFilterResetNonce((n) => n + 1);
  }, []);
  const openCommentsSidebar = useCallback(() => {
    setCommentsSidebarOpen(true);
    setCommentFilterResetNonce((n) => n + 1);
  }, []);
  const closeCommentsSidebar = useCallback(() => setCommentsSidebarOpen(false), []);

  // Active All Comments card — single source of truth shared by the sidebar
  // (which card is expanded) and the canvas (a sticky comment tile on that
  // cell). Cleared when the card is deselected or the selection moves away,
  // which collapses the card AND closes the canvas tile together.
  const [activeComment, setActiveComment] = useState<{
    key: string;
    row: number;
    col: number;
  } | null>(null);
  // Tracks whether the canvas comment tile is currently mounted for the active
  // card. The card stays sidebar-active even after the tile auto-closes when
  // the selection moves away — this lets us gate a re-click on the active card
  // to re-open the tile (without disturbing inline tile interactions when it's
  // still open).
  const [activeTileOpen, setActiveTileOpen] = useState(false);
  // Resolved-card blink: clicking a resolved thread in the sidebar still
  // navigates to its cell (switch sheet + scroll into view) but doesn't open
  // the canvas tile — instead the cell pulses white/green so the user sees
  // where it lives. `nonce` re-triggers the animation when the same resolved
  // card is clicked again.
  const [blinkCell, setBlinkCell] = useState<{
    row: number;
    col: number;
    nonce: number;
  } | null>(null);

  // "Thread resolved · View Comments" toast — shown whenever a thread is
  // resolved, whether from the floating tile or from inside the All Comments
  // sidebar (the panel staying open doesn't suppress the confirmation).
  const [resolveToastOpen, setResolveToastOpen] = useState(false);
  // Bump to force the sidebar's status filter to "Resolved" (View Comments).
  const [resolvedViewNonce, setResolvedViewNonce] = useState(0);
  const handleThreadResolved = useCallback(() => {
    setResolveToastOpen(true);
    // Resolving a thread must also dismiss its floating canvas tile — otherwise
    // the comment box stays open on the cell after "Thread resolved".
    setActiveComment(null);
    setActiveTileOpen(false);
    commentLayerRef.current?.closeTile();
  }, []);
  const viewResolvedComments = useCallback(() => {
    setResolveToastOpen(false);
    setCommentsSidebarOpen(true);
    setResolvedViewNonce((n) => n + 1);
  }, []);
  useEffect(() => {
    if (!resolveToastOpen) return;
    const t = setTimeout(() => setResolveToastOpen(false), 6000);
    return () => clearTimeout(t);
  }, [resolveToastOpen]);

  // ── Recent Changes panel — driven by the History Record submenu. ────────
  const [changesPanelFilter, setChangesPanelFilter] =
    useState<ChangesFilter | null>(null);
  const closeChangesPanel = useCallback(
    () => setChangesPanelFilter(null),
    [],
  );
  const handleRecentChangesToCell = useCallback(() => {
    setChangesPanelFilter({
      kind: "cell",
      row: selection.anchor.row,
      col: selection.anchor.col,
    });
  }, [selection.anchor.row, selection.anchor.col]);
  const handleChangesToday = useCallback(
    () => setChangesPanelFilter({ kind: "today" }),
    [],
  );
  const handleChangesIn3Days = useCallback(
    () => setChangesPanelFilter({ kind: "lastNDays", days: 3 }),
    [],
  );
  const handleChangesIn7Days = useCallback(
    () => setChangesPanelFilter({ kind: "lastNDays", days: 7 }),
    [],
  );
  // Dedicated toast for "coming soon" feedback (declared here so the handler
  // below can reference it without a TDZ on the later clipboard toast).
  const { message: comingSoonMsg, show: showComingSoon } = useInfoToast();
  const handleNotYetAvailable = useCallback((feature: string) => {
    // "Coming soon" feedback via the in-app toast (no native alert).
    showComingSoon(`${feature} is coming soon.`);
  }, [showComingSoon]);
  // Cell-rect resolver — computed from the scroller's bounding rect plus
  // cumulative row heights + column widths. The grid uses a canvas painter
  // (CellCanvas) so there are no per-cell DOM elements to query.
  // Constants match CellGrid's defaults; if a sheet has custom widths/heights
  // for a given row/col, the row/col overrides are looked up from SWR data.
  const GRID_DEFAULT_COL_W = 70;
  const GRID_DEFAULT_ROW_H = 20;
  const GRID_ROW_HEADER_W = 40;
  const GRID_COL_HEADER_H = 17;
  const getCellRect = useCallback(
    (row: number, col: number) => {
      // SSR guard — CommentLayer calls this during render (not only in
      // effects), so `document` may be undefined on the server.
      if (typeof document === "undefined") return null;
      const scroller = document.querySelector<HTMLElement>(
        "[data-cellgrid-scroller]",
      );
      if (!scroller) return null;
      const sRect = scroller.getBoundingClientRect();

      // The grid's inner content is CSS-zoomed (CellGrid applies
      // `zoom: zoomFactor`). `sRect` and `scrollLeft/Top` are already in
      // viewport (post-zoom) pixels, so every offset measured in the cell
      // model's LOGICAL pixels (col widths, row heights, header sizes) must be
      // multiplied by the zoom factor before being added to viewport coords.
      const zoomFactor = (zoom ?? 100) / 100;

      // Per-col / per-row overrides → fast lookup maps.
      const colW = new Map<number, number>();
      for (const cw of colWidthRows ?? []) {
        if (!cw.hidden) colW.set(cw.col_index, cw.width_px);
      }
      const rowH = new Map<number, number>();
      for (const rh of rowHeightRows ?? []) {
        if (!rh.hidden) rowH.set(rh.row_index, rh.height_px);
      }

      // "Freeze First Column/Row" collapses clipped leading cols/rows to zero
      // (mirrors CellGrid) — the tile must anchor to the clipped position too.
      const wOf = (c: number) => (c <= clippedCols ? 0 : colW.get(c) ?? GRID_DEFAULT_COL_W);
      const hOf = (r: number) => (r <= clippedRows ? 0 : rowH.get(r) ?? GRID_DEFAULT_ROW_H);
      // Sum widths of columns 1..(col-1) for the X offset; same for rows.
      // Sum in LOGICAL pixels; we apply zoom once at the end.
      let xWithinCellArea = 0;
      for (let c = 1; c < col; c++) xWithinCellArea += wOf(c);
      let yWithinCellArea = 0;
      for (let r = 1; r < row; r++) yWithinCellArea += hOf(r);
      const cellW = wOf(col);
      const cellH = hOf(row);

      // Final viewport-space coords. Headers + cell-area offset + cell w/h
      // are all logical pixels, so multiply by zoom before adding to the
      // (already-zoomed) scroller rect. scrollLeft/Top are also in viewport
      // pixels, so they subtract directly without scaling.
      const left =
        sRect.left +
        (GRID_ROW_HEADER_W + xWithinCellArea) * zoomFactor -
        scroller.scrollLeft;
      const top =
        sRect.top +
        (GRID_COL_HEADER_H + yWithinCellArea) * zoomFactor -
        scroller.scrollTop;
      return {
        top,
        left,
        width: cellW * zoomFactor,
        height: cellH * zoomFactor,
      };
    },
    [colWidthRows, rowHeightRows, zoom, clippedCols, clippedRows],
  );

  // Logical (pre-zoom, pre-scroll) rect of a cell within the grid's inner
  // content div — used by CommentLayer when it portals markers INTO that div,
  // so they ride scroll + CSS zoom natively without JS layout math.
  const getCellLogicalRect = useCallback(
    (row: number, col: number) => {
      const colW = new Map<number, number>();
      for (const cw of colWidthRows ?? []) {
        if (!cw.hidden) colW.set(cw.col_index, cw.width_px);
      }
      const rowH = new Map<number, number>();
      for (const rh of rowHeightRows ?? []) {
        if (!rh.hidden) rowH.set(rh.row_index, rh.height_px);
      }
      // "Freeze First Column/Row" collapses the clipped leading cols/rows to
      // zero size (CellGrid.getColWidth/getRowHeight do the same). Markers are
      // portaled into that clipped content, so they MUST use the clipped
      // geometry — otherwise they land at the un-clipped position and vanish
      // off the visible area (the H14 "comment not showing when frozen" bug).
      const wOf = (c: number) => (c <= clippedCols ? 0 : colW.get(c) ?? GRID_DEFAULT_COL_W);
      const hOf = (r: number) => (r <= clippedRows ? 0 : rowH.get(r) ?? GRID_DEFAULT_ROW_H);
      let xWithinCellArea = 0;
      for (let c = 1; c < col; c++) xWithinCellArea += wOf(c);
      let yWithinCellArea = 0;
      for (let r = 1; r < row; r++) yWithinCellArea += hOf(r);
      return {
        left: GRID_ROW_HEADER_W + xWithinCellArea,
        top: GRID_COL_HEADER_H + yWithinCellArea,
        width: wOf(col),
        height: hOf(row),
      };
    },
    [colWidthRows, rowHeightRows, clippedCols, clippedRows],
  );

  // Visible cell-area bounds (viewport coords) — used to clip comment markers
  // so they don't float over the headers / ribbon when their cell scrolls out.
  const getCellAreaBounds = useCallback(() => {
    // Guard SSR: `document` only exists in the browser. During server render
    // there's no layout to measure, so skip clipping (re-runs on the client).
    if (typeof document === "undefined") return null;
    const scroller = document.querySelector<HTMLElement>(
      "[data-cellgrid-scroller]",
    );
    if (!scroller) return null;
    const sRect = scroller.getBoundingClientRect();
    // Header sizes are LOGICAL pixels; scale with the grid's CSS zoom so the
    // clip rect matches the actual visible cell-area boundary on screen.
    const zoomFactor = (zoom ?? 100) / 100;
    return {
      top: sRect.top + GRID_COL_HEADER_H * zoomFactor,
      left: sRect.left + GRID_ROW_HEADER_W * zoomFactor,
      right: sRect.right,
      bottom: sRect.bottom,
    };
  }, [zoom]);

  // ── Comment navigation (Delete Comments / Previous / Next in the ribbon) ──
  const { comments: sheetComments } = useComments(activeSheetId);
  const { deleteThread: deleteCommentThread } = useCommentThreadActions();

  // Unique commented cells, ordered row-major (row first, then column).
  const commentedCells = useMemo(() => {
    const seen = new Set<string>();
    const cells: { row: number; col: number }[] = [];
    for (const c of sheetComments) {
      const key = `${c.row_start}:${c.col_start}`;
      if (!seen.has(key)) {
        seen.add(key);
        cells.push({ row: c.row_start, col: c.col_start });
      }
    }
    cells.sort((a, b) => a.row - b.row || a.col - b.col);
    return cells;
  }, [sheetComments]);

  // Comment hover-preview disabled (per request): hovering a commented cell no
  // longer pops a preview tile. Comments still open on CLICK (openStickyOn) and
  // via the Collaboration ribbon's Previous/Next navigation. Kept as a no-op so
  // the grid's onCellHover wiring (and any future hover use) stays in place.
  const handleCellHover = useCallback(
    (_ref: { row: number; col: number }) => {
      /* hover-preview removed */
    },
    [],
  );

  // Comment ids on the currently-active cell (for "Delete Comments").
  const activeCellCommentIds = useMemo(
    () =>
      sheetComments
        .filter(
          (c) =>
            c.row_start === selection.anchor.row &&
            c.col_start === selection.anchor.col,
        )
        .map((c) => c.id),
    [sheetComments, selection.anchor.row, selection.anchor.col],
  );
  const canDeleteComments = activeCellCommentIds.length > 0;
  const { message: commentToastMsg, show: showCommentToast } = useInfoToast();
  // Clipboard feedback: marching-ants outline over the copied/cut range + a
  // transient toast on cut & paste (WPS parity).
  const { message: clipboardToastMsg, show: showClipboardToast } = useInfoToast();
  // In-app input modal (replaces the native browser input dialog for row
  // height, column width, symbol, link). Null = closed.
  const [promptModal, setPromptModal] = useState<{
    title: string;
    defaultValue: string;
    placeholder?: string;
    onSubmit: (value: string) => void;
  } | null>(null);
  const [clipboardRange, setClipboardRange] = useState<CopyRange | null>(null);
  // Sheet the copy/cut marquee belongs to. The marching-ants outline must only
  // render on its OWN sheet — without this it leaks onto other sheets (e.g. the
  // fresh worksheet created by "Insert → PivotTable → New Worksheet"), painting
  // a stray green dashed rectangle at the copied coordinates.
  const [clipboardSheetId, setClipboardSheetId] = useState<number | null>(null);
  // When set, the clipboard holds a CUT (move) — the source range stays intact
  // (pending) until a paste completes, then the source is cleared. Null = copy.
  const [cutSource, setCutSource] = useState<CopyRange | null>(null);

  const handleDeleteComments = useCallback(() => {
    if (activeCellCommentIds.length === 0) return;
    void deleteCommentThread(activeCellCommentIds);
  }, [activeCellCommentIds, deleteCommentThread]);

  const scrollCellIntoView = useCallback(
    (row: number, col: number) => {
      const scroller = document.querySelector<HTMLElement>(
        "[data-cellgrid-scroller]",
      );
      if (!scroller) return;
      const colW = new Map<number, number>();
      for (const cw of colWidthRows ?? [])
        if (!cw.hidden) colW.set(cw.col_index, cw.width_px);
      const rowH = new Map<number, number>();
      for (const rh of rowHeightRows ?? [])
        if (!rh.hidden) rowH.set(rh.row_index, rh.height_px);
      let x = 0;
      for (let c = 1; c < col; c++) x += colW.get(c) ?? GRID_DEFAULT_COL_W;
      let y = 0;
      for (let r = 1; r < row; r++) y += rowH.get(r) ?? GRID_DEFAULT_ROW_H;
      const cellW = colW.get(col) ?? GRID_DEFAULT_COL_W;
      const cellH = rowH.get(row) ?? GRID_DEFAULT_ROW_H;
      const viewW = scroller.clientWidth - GRID_ROW_HEADER_W;
      const viewH = scroller.clientHeight - GRID_COL_HEADER_H;
      // Frozen panes pin the top `frozenH` / left `frozenW` of the viewport, so
      // the scrollable region for NON-frozen cells starts after them. Without
      // accounting for this, hitting Enter near the freeze line scrolled the
      // next cell UP behind the frozen rows — it vanished under the pinned
      // header and the gutter showed a stray row number. Frozen cells are
      // always visible, so they never need a scroll.
      let frozenH = 0;
      for (let r = 1; r <= frozenRows; r++) frozenH += rowH.get(r) ?? GRID_DEFAULT_ROW_H;
      let frozenW = 0;
      for (let c = 1; c <= frozenCols; c++) frozenW += colW.get(c) ?? GRID_DEFAULT_COL_W;
      if (col > frozenCols) {
        if (x < scroller.scrollLeft + frozenW)
          scroller.scrollLeft = Math.max(0, x - frozenW - 8);
        else if (x + cellW > scroller.scrollLeft + viewW)
          scroller.scrollLeft = x + cellW - viewW + 8;
      }
      if (row > frozenRows) {
        if (y < scroller.scrollTop + frozenH)
          scroller.scrollTop = Math.max(0, y - frozenH - 8);
        else if (y + cellH > scroller.scrollTop + viewH)
          scroller.scrollTop = y + cellH - viewH + 8;
      }
    },
    [colWidthRows, rowHeightRows, frozenRows, frozenCols],
  );

  const goToCommentCell = useCallback(
    (dir: "prev" | "next") => {
      // Previous/Next are never disabled — show a centered info toast at the
      // boundaries (and when the sheet has no comments) instead.
      if (commentedCells.length === 0) {
        showCommentToast("There are no comments on the current worksheet");
        return;
      }
      const cur = { row: selection.anchor.row, col: selection.anchor.col };
      const cmp = (
        a: { row: number; col: number },
        b: { row: number; col: number },
      ) => a.row - b.row || a.col - b.col;
      let target: { row: number; col: number } | undefined;
      if (dir === "next") {
        target = commentedCells.find((c) => cmp(c, cur) > 0);
        if (!target) {
          showCommentToast("The current comment is the last comment");
          return;
        }
      } else {
        const before = commentedCells.filter((c) => cmp(c, cur) < 0);
        target = before.length ? before[before.length - 1] : undefined;
        if (!target) {
          showCommentToast("This is the first comment");
          return;
        }
      }
      selectCell({ row: target.row, col: target.col });
      scrollCellIntoView(target.row, target.col);
      const t = target;
      requestAnimationFrame(() =>
        commentLayerRef.current?.openViewOn(t.row, t.col),
      );
    },
    [
      commentedCells,
      selection.anchor.row,
      selection.anchor.col,
      selectCell,
      scrollCellIntoView,
      showCommentToast,
    ],
  );

  const handlePrevComment = useCallback(
    () => goToCommentCell("prev"),
    [goToCommentCell],
  );
  const handleNextComment = useCallback(
    () => goToCommentCell("next"),
    [goToCommentCell],
  );

  // Clicking a card in the All Comments sidebar jumps the canvas to that cell
  // (switching sheets first for "All Sheets" scope) and opens a STICKY comment
  // tile there. The tile stays open while the card is active — it's the page,
  // not the tile's own outside-click, that closes it (see the selection effect
  // below + handleDeactivateThread), so clicking the card/sidebar won't dismiss it.
  const handleActivateThread = useCallback(
    (
      key: string,
      cellSheetId: number,
      row: number,
      col: number,
      resolved: boolean,
    ) => {
      setActiveComment({ key, row, col });
      if (cellSheetId !== activeSheetId) switchSheet(cellSheetId);
      selectCell({ row, col });
      scrollCellIntoView(row, col);
      // Resolved threads navigate to the cell but DON'T open the canvas tile —
      // instead the cell pulses white/green so the user sees its location.
      // Reopening the thread restores the regular sticky-tile flow.
      if (resolved) {
        setActiveTileOpen(false);
        setBlinkCell({ row, col, nonce: Date.now() });
        return;
      }
      requestAnimationFrame(() => {
        commentLayerRef.current?.openStickyOn(row, col);
        setActiveTileOpen(true);
      });
    },
    [activeSheetId, switchSheet, selectCell, scrollCellIntoView],
  );
  const handleDeactivateThread = useCallback(() => {
    setActiveComment(null);
    setActiveTileOpen(false);
    commentLayerRef.current?.closeTile();
  }, []);

  // Moving the selection to another cell closes the canvas comment tile, but
  // KEEPS the sidebar card selected (its form stays visible below) — the card
  // is only deselected by picking another card or closing it explicitly. This
  // decouples the two so grid clicks (and the cross-sheet selection transient)
  // never collapse the card's form. Selection-driven close is the reliable path
  // for the canvas tile — the canvas swallows mousedown, so the tile's own
  // outside-click can't catch a cell click.
  useEffect(() => {
    if (!activeComment) return;
    if (
      selection.anchor.row !== activeComment.row ||
      selection.anchor.col !== activeComment.col
    ) {
      commentLayerRef.current?.closeTile();
      setActiveTileOpen(false);
    }
  }, [selection.anchor.row, selection.anchor.col, activeComment]);

  // Hydrate freeze + clip + zoom from the active sheet whenever it changes.
  // clipped_rows/cols are persisted alongside freeze_rows/cols so "Freeze First
  // Row/Column" layouts (where leading rows/cols are visually collapsed) survive
  // reloads — without restoring them, the freeze counts alone would render a
  // different layout than the user set.
  useEffect(() => {
    if (!activeSheet) return;
    setFrozenRows(activeSheet.freeze_rows);
    setFrozenCols(activeSheet.freeze_cols);
    setClippedRows(activeSheet.clipped_rows);
    setClippedCols(activeSheet.clipped_cols);
    setZoom(activeSheet.view_zoom);
  }, [activeSheet, setZoom]);

  // Ctrl/Cmd + wheel zooms the SHEET (CSS zoom on the grid), not the browser
  // page. Without intercepting it, the browser's native page-zoom kicks in and
  // scales the whole UI — the ribbon, status bar, and the Edit Chart sidebar —
  // which must stay a fixed size. Non-passive so preventDefault works.
  useEffect(() => {
    const onWheel = (e: WheelEvent) => {
      if (!(e.ctrlKey || e.metaKey)) return;
      e.preventDefault();
      setZoom((z) => {
        const step = e.deltaY < 0 ? 10 : -10;
        return Math.max(10, Math.min(400, Math.round((z + step) / 10) * 10));
      });
    };
    window.addEventListener("wheel", onWheel, { passive: false });
    return () => window.removeEventListener("wheel", onWheel);
  }, [setZoom]);

  // ── Inserted images (frontend-only, per-session) ─────────────────────────
  const [cellImages, setCellImages] = useState<CellImage[]>([]);
  const imageInputRef = useRef<HTMLInputElement | null>(null);

  // ── Inserted charts (frontend-only, per-session) ─────────────────────────
  const [localCharts, setLocalCharts] = useState<Chart[]>([]);

  // Pending format for an EMPTY active cell. The backend orphans a format
  // applied to a cell with no value (it returns no cell row, and a later value
  // patch drops the format). So we hold the chosen format locally, show it in
  // the ribbon, and re-apply it right after the value is committed.
  const [pendingFormat, setPendingFormat] = useState<
    { row: number; col: number; format: CellFormatCreate } | null
  >(null);

  // Imperative handle to the active in-cell editor — lets format actions during
  // an edit apply to the selection / caret (rich text) instead of the whole cell.
  const editorApiRef = useRef<CellEditorHandle | null>(null);

  // Live style at the editor caret/selection while rich-editing. The ribbon's
  // font pickers reflect THIS instead of the cell's base format — a mid-edit
  // font change routes to the editor selection and never touches the base
  // format, so reading the base format alone left the picker stuck on the old
  // font. Null when not rich-editing (ribbon falls back to the base format).
  const [editorCaret, setEditorCaret] = useState<{
    fontFamily: string | null;
    fontSize: number | null;
  } | null>(null);

  /** Route a format change to the editor while editing rich text. Returns true
   *  if it was consumed (caller should then skip the whole-cell format).
   *
   *  A highlighted selection restyles those characters; a collapsed caret arms
   *  the style for the NEXT typed letters (WPS in-cell editing applies a font
   *  pick to subsequent text, not the text already typed). */
  const routeFormatToEditor = useCallback(
    (patch: EditorStylePatch): boolean => {
      if (editMode === "editing" && editorApiRef.current?.isRich()) {
        editorApiRef.current.applyStyle(patch);
        // Reflect the pick immediately: a collapsed-caret pending style doesn't
        // move the selection, so `selectionchange` won't fire and getCaretStyle
        // would still read the OLD computed font.
        if (patch.font_family != null || patch.font_size != null) {
          setEditorCaret((prev) => ({
            fontFamily: patch.font_family ?? prev?.fontFamily ?? null,
            fontSize: patch.font_size ?? prev?.fontSize ?? null,
          }));
        }
        return true;
      }
      return false;
    },
    // editMode referenced via closure; recreated when it changes.
    [editMode],
  );

  // Track the caret's font while rich-editing so the ribbon pickers follow the
  // cursor. Clears on exit so a plain selection reads the base format again.
  useEffect(() => {
    if (editMode !== "editing") {
      setEditorCaret(null);
      return;
    }
    const sync = () => {
      if (!editorApiRef.current?.isRich()) return;
      const cs = editorApiRef.current.getCaretStyle();
      if (cs) setEditorCaret({ fontFamily: cs.fontFamily, fontSize: cs.fontSize });
    };
    sync();
    document.addEventListener("selectionchange", sync);
    return () => document.removeEventListener("selectionchange", sync);
  }, [editMode]);

  // ── Mini toolbar (right-click / two-finger click) state ──────────────────
  const [miniToolbar, setMiniToolbar] = useState<{
    x: number;
    y: number;
    /** WPS parity: while EDITING a cell the toolbar shows a reduced "edit"
     *  variant with no context menu; a selected (non-editing) cell shows the
     *  FULL toolbar + the context menu list. */
    editing: boolean;
    /** Caret style at open (rich edit) so the toolbar shows the font at the
     *  cursor, not the cell's base format. */
    caret?: {
      fontFamily: string | null;
      fontSize: number | null;
      bold: boolean;
      italic: boolean;
    } | null;
  } | null>(null);

  const handleCellContextMenu = useCallback(
    (ref: CellRef, clientX: number, clientY: number) => {
      // Select the right-clicked cell (unless it's already inside a multi-cell
      // selection) so the mini toolbar's format actions target it.
      const r1 = Math.min(selection.anchor.row, selection.focus.row);
      const r2 = Math.max(selection.anchor.row, selection.focus.row);
      const c1 = Math.min(selection.anchor.col, selection.focus.col);
      const c2 = Math.max(selection.anchor.col, selection.focus.col);
      const inSelection =
        ref.row >= r1 && ref.row <= r2 && ref.col >= c1 && ref.col <= c2;
      if (!inSelection) {
        // Merge-aware: a right-click that lands inside a merge should select
        // the whole merge (anchor on top-left), never a single inner cell.
        const m = merges.find(
          (mm) =>
            ref.row >= mm.top_row &&
            ref.row <= mm.bottom_row &&
            ref.col >= mm.left_col &&
            ref.col <= mm.right_col,
        );
        if (m) {
          setSelection({
            anchor: { row: m.top_row, col: m.left_col },
            focus: { row: m.bottom_row, col: m.right_col },
          });
        } else {
          selectCell(ref);
        }
      }
      // Caret style for rich-text edits (incoming) + editing flag that drives
      // the reduced "edit" toolbar variant vs the full toolbar + menu (ours).
      const caret =
        editMode === "editing" && editorApiRef.current?.isRich()
          ? editorApiRef.current.getCaretStyle()
          : null;
      setMiniToolbar({ x: clientX, y: clientY, editing: editMode === "editing", caret });
    },
    [selection, selectCell, editMode, merges, setSelection],
  );

  const handleMiniClose = useCallback(() => setMiniToolbar(null), []);

  // ── Header-drag column / row resize → push undo entry ────────────────────
  const handleColResizeCommit = useCallback(
    (colIndex: number, prevWidth: number, nextWidth: number) => {
      undoRedo.push({
        do: () => { void upsertColumnWidth({ col_index: colIndex, width_px: nextWidth }); },
        undo: () => { void upsertColumnWidth({ col_index: colIndex, width_px: prevWidth }); },
      });
    },
    [upsertColumnWidth, undoRedo],
  );

  const handleRowResizeCommit = useCallback(
    (rowIndex: number, prevHeight: number, nextHeight: number) => {
      undoRedo.push({
        do: () => { void upsertRowHeight({ row_index: rowIndex, height_px: nextHeight }); },
        undo: () => { void upsertRowHeight({ row_index: rowIndex, height_px: prevHeight }); },
      });
    },
    [upsertRowHeight, undoRedo],
  );

  // ── Pivot state ───────────────────────────────────────────────────────────
  const [pivotBuilderOpen, setPivotBuilderOpen] = useState(false);
  const { items: pivotTables, mutate: pivotsMutate } = usePivotTables(activeSheetId);
  const { trigger: triggerCreatePivot } = useCreatePivotTable(activeSheetId ?? 0);
  const { items: sheetCharts } = useSheetCharts(activeSheetId);
  const { images: persistedImagesRaw, refresh: refreshImages } = useImages(activeSheetId);
  const { mutate: swrMutate } = useSWRConfig();
  // Optimistic per-srv-image overrides (drag/resize/placeInCell) used while
  // a server PATCH is in flight. Declared up here so the persistedImages memo
  // below can consume it. Mutated by handleImagePatch / handleImageCommit.
  const [serverImageOverrides, setServerImageOverrides] = useState<Record<string, Partial<CellImage>>>({});

  // Server-backed images (POSTed by PicturePopover) mapped to the local
  // CellImage shape so CellImageOverlay can render them alongside the local
  // session-only entries.
  const persistedImages = useMemo<CellImage[]>(
    () =>
      persistedImagesRaw.map((im) => {
        const key = `srv:${im.id}`;
        const ov = serverImageOverrides[key];
        // PicturePopover marks "place in cell" inserts with a #placeInCell=1
        // suffix on src_url so the mode survives reloads. Strip + read it here.
        const isPlacedFromUrl = /#placeInCell=1$/.test(im.src_url);
        return {
          id: key,
          dataUrl: im.src_url,
          anchorRow: im.anchor_row,
          anchorCol: im.anchor_col,
          offsetX: ov?.offsetX ?? im.offset_x_px,
          offsetY: ov?.offsetY ?? im.offset_y_px,
          width: ov?.width ?? im.width_px,
          height: ov?.height ?? im.height_px,
          placedInCell: ov?.placedInCell ?? isPlacedFromUrl,
        };
      }),
    [persistedImagesRaw, serverImageOverrides],
  );

  // Server-backed sheet charts mapped to the shape ChartRenderer expects.
  // chart_type → type (renderer accepts both family + subtype-flagged forms);
  // chart_subtype → subtype so renderers can branch on variant.
  const persistedCharts = useMemo<Chart[]>(
    () =>
      sheetCharts.map((c: SheetChart): Chart => ({
        id: c.id,
        sheet_id: c.sheet_id,
        anchor_row: c.anchor_row,
        anchor_col: c.anchor_col,
        width_px: c.width_px,
        height_px: c.height_px,
        type: c.chart_type,
        subtype: c.chart_subtype,
        title: c.title,
        data_range: c.data_range,
        series_json: c.series_json,
      })),
    [sheetCharts],
  );

  // pivotId of the currently-edited pivot. Set by handlePivotCreateConfirm
  // (after a synchronous create) or by handleCellClick (when re-opening an
  // existing pivot from a cell click). Cleared on handlePivotBuilderClose.
  const [pivotBuilderPivotId, setPivotBuilderPivotId] = useState<number | null>(null);

  // ── Pivot creation flow ─────────────────────────────────────────────────
  // Three-state dialog chain matching WPS / Excel:
  //   1. User clicks "PivotTable" in Insert ribbon → opens CreatePivotTableDialog
  //   2. User picks source range + destination (new sheet OR existing cell)
  //   3. On OK → CreatePivotTableDialog closes → PivotBuilderPanel opens with
  //      the chosen source range and anchor cell, pre-filled.
  const [pivotCreateDialogOpen, setPivotCreateDialogOpen] = useState(false);
  // Keep the guard ref in sync — other ribbon modals check this to stay closed
  // while a pivot modal (Create dialog or Fields builder) is open.
  useEffect(() => {
    pivotModalOpenRef.current = pivotCreateDialogOpen || pivotBuilderOpen;
  }, [pivotCreateDialogOpen, pivotBuilderOpen]);
  const [pivotBuilderSourceRange, setPivotBuilderSourceRange] = useState<string | null>(null);
  const [pivotBuilderAnchor, setPivotBuilderAnchor] = useState<{ row: number; col: number } | null>(null);
  // Origin sheet of the builder's source data. Non-null only for a pivot placed
  // on a NEW worksheet (WPS "New Worksheet"): the builder must read fields from
  // this sheet, not the new (empty) one it now lives on.
  const [pivotBuilderSourceSheetId, setPivotBuilderSourceSheetId] = useState<number | null>(null);
  // Green source outline drawn on the grid while the "Modify PivotTable" dialog
  // is open (Excel/WPS parity) — set by the Fields-panel host, scoped to the
  // sheet that actually holds the source data.
  const [pivotSourceHighlight, setPivotSourceHighlight] = useState<CopyRange | null>(null);
  // True while the "Modify PivotTable" dialog is open — lets grid selections
  // re-pick the source range (the green box follows the selection live).
  const [pivotModifyOpen, setPivotModifyOpen] = useState(false);
  // Sheet the pivot LIVES on (where its table renders). Editing the data source
  // may navigate us to the source sheet to pick a range; after Update we return
  // here so the user lands back on the pivot.
  const [pivotHomeSheetId, setPivotHomeSheetId] = useState<number | null>(null);
  // One-shot scroll target — set after editing a pivot's source so the grid
  // jumps to the pivot's anchor (so the user sees the table, not the raw data).
  const [pivotScrollTarget, setPivotScrollTarget] = useState<{ row: number; col: number } | null>(null);
  // When the builder is editing a cross-sheet pivot, fetch its source sheet's
  // cells so the field list reflects the real data (no-ops for same-sheet).
  // Fetch a GENEROUS span (not just the stored range): if the stored range is
  // wrong/stale (e.g. a leftover cursor "Q5:R5"), fetching only that range
  // returns no data and the panel can't self-heal to the real data block. A
  // wide window lets expandToDataRegion find the actual table — mirroring the
  // same-sheet case, which already has the grid's full cell set.
  const pivotBuilderSourceRangeBare =
    pivotBuilderSourceSheetId != null ? "A1:AZ500" : null;
  const { cells: pivotBuilderSourceCells } = useCells(
    pivotBuilderSourceSheetId,
    pivotBuilderSourceRangeBare,
  );

  const handleInsertPivot = useCallback(() => {
    setPivotCreateDialogOpen(true);
  }, []);

  const handlePivotCreateConfirm = useCallback(
    (range: string, destination: "new" | "existing", location?: string) => {
      // ── Step 1: Auto-expand source range ───────────────────────────────
      // WPS/Excel parity: when the user enters a single cell (or a tiny
      // range with no data inside), auto-expand to the surrounding
      // contiguous data region (Excel's "Current Region"). This is what
      // makes Insert → PivotTable "just work" without forcing the user to
      // hand-select the entire data block first.
      //
      // Ported from rl_ms_excel/frontend/app/workbook/[id]/page.tsx
      // (`expandToDataRegion` / Insert ribbon pivot handler).
      let effectiveRange = range.trim();
      const parsed = parseA1Range(effectiveRange);
      const isSingleCell =
        !!parsed &&
        parsed.startRow === parsed.endRow &&
        parsed.startCol === parsed.endCol;
      // Count filled cells inside the requested range — if zero, definitely
      // expand. If the user explicitly chose a multi-cell range that has
      // data, respect their choice.
      const filledCount =
        parsed != null
          ? cells.filter(
              (c) =>
                c.row >= parsed.startRow &&
                c.row <= parsed.endRow &&
                c.col >= parsed.startCol &&
                c.col <= parsed.endCol &&
                (c.formula?.trim() ||
                  (c.computed_value != null && c.computed_value !== "") ||
                  (c.value != null && c.value !== "")),
            ).length
          : 0;
      if (parsed && (isSingleCell || filledCount === 0)) {
        const region = expandToDataRegion(cells, parsed.startRow, parsed.startCol);
        // Only adopt the expanded region if it actually CONTAINS the seed
        // cell. expandToDataRegion jumps to the nearest filled cell when the
        // seed is empty — for a genuinely blank/isolated selection that jump
        // lands on unrelated data far away. Requiring containment makes a
        // blank seed fall through to the "must contain data" rejection below
        // instead of silently building a pivot from stray cells (WPS parity).
        const contains =
          region != null &&
          parsed.startRow >= region.startRow &&
          parsed.startRow <= region.endRow &&
          parsed.startCol >= region.startCol &&
          parsed.startCol <= region.endCol;
        if (region && contains) effectiveRange = regionToA1(region);
      }

      // ── Step 2: Compute anchor position ────────────────────────────────
      //   "New Worksheet"     — place pivot TO THE RIGHT of source w/ 2-col gap
      //   "Existing Worksheet"— use explicit location
      let anchorRow = 1;
      let anchorCol = 1;

      const effParsed = parseA1Range(effectiveRange);

      // ── Validate the (post-expansion) source — WPS rule ────────────────
      // WPS requires the FIRST ROW of the selection (the header row) to be
      // fully populated: "The first row of the selection cannot contain blank
      // or merged cells." A single blank cell, an all-blank range, or a range
      // with a gap in its header row all fail this. Auto-expansion above
      // already grew a lone cell sitting inside data to its region (whose
      // first row is the real header), so legit selections pass here.
      const firstRowFilledCols = new Set<number>();
      if (effParsed) {
        for (const c of cells) {
          if (c.row !== effParsed.startRow) continue;
          if (c.col < effParsed.startCol || c.col > effParsed.endCol) continue;
          if (
            c.formula?.trim() ||
            (c.computed_value != null && c.computed_value !== "") ||
            (c.value != null && c.value !== "")
          ) {
            firstRowFilledCols.add(c.col);
          }
        }
      }
      let firstRowHasBlank = !effParsed;
      if (effParsed) {
        for (let col = effParsed.startCol; col <= effParsed.endCol; col++) {
          if (!firstRowFilledCols.has(col)) {
            firstRowHasBlank = true;
            break;
          }
        }
      }
      if (firstRowHasBlank) {
        setPivotWarning(
          "The first row of the selection cannot contain blank or merged cells. Pay attention to the hidden columns.",
        );
        return;
      }

      if (effParsed) {
        anchorRow = effParsed.startRow;
        anchorCol = effParsed.endCol + 2;
      }

      if (destination === "existing" && location) {
        // Location may be sheet-qualified + absolute, e.g. "Sheet1!$L$17".
        const locBody = location.trim().toUpperCase().split("!").pop() ?? "";
        const m = locBody.match(/^\$?([A-Z]+)\$?(\d+)$/);
        if (m) {
          const letters = m[1];
          const row = parseInt(m[2], 10);
          let col = 0;
          for (const ch of letters) col = col * 26 + (ch.charCodeAt(0) - 64);
          if (row > 0 && col > 0) {
            anchorRow = row;
            anchorCol = col;
          }
        }
      }

      setPivotBuilderSourceRange(effectiveRange);
      setPivotBuilderAnchor({ row: anchorRow, col: anchorCol });

      if (activeSheetId == null) {
        setPivotBuilderOpen(true);
        return;
      }

      // ── "New Worksheet" ────────────────────────────────────────────────
      // WPS creates a fresh sheet and drops the pivot at A3, with the pivot
      // still referencing the SOURCE data on the original sheet. We capture
      // that origin in source_sheet_id so the renderer/builder aggregate the
      // real data instead of the new (empty) sheet.
      if (destination === "new") {
        const originSheetId = activeSheetId;
        setPivotBuilderSourceSheetId(originSheetId);
        const newName = `Sheet${sheets.length + 1}`;
        void createSheet({ name: newName })
          .then(async (newSheet) => {
            if (!newSheet?.id) {
              setPivotBuilderOpen(true);
              return;
            }
            const newSheetId = newSheet.id;
            // Pivot lands at A3 on the new sheet (WPS parity).
            setPivotBuilderAnchor({ row: 3, col: 1 });
            const created = await mutationFetcher<{ id: number }>(
              `/api/sheets/sheets/${newSheetId}/pivot-tables`,
              {
                arg: {
                  method: "POST",
                  body: {
                    anchor_row: 3,
                    anchor_col: 1,
                    source_range: effectiveRange,
                    source_sheet_id: originSheetId,
                    rows_json: "[]",
                    cols_json: "[]",
                    values_json: "[]",
                    filters_json: "[]",
                  },
                },
              },
            ).catch(() => null);
            setActiveSheetId(newSheetId);
            // Reset the cursor to a single cell at the pivot anchor (A3). The
            // global `selection` still holds the SOURCE range the user dragged
            // on the origin sheet; without this it carries over and renders as
            // a stray range marquee on the fresh worksheet. WPS lands the
            // cursor on the pivot's top-left as a single cell.
            setSelection({
              anchor: { row: 3, col: 1 },
              focus: { row: 3, col: 1 },
            });
            if (created?.id) setPivotBuilderPivotId(created.id);
            setPivotBuilderOpen(true);
          })
          .catch(() => {
            setPivotBuilderOpen(true);
          });
        return;
      }

      // ── "Existing Worksheet" (same sheet) — synchronous create ──────────
      setPivotBuilderSourceSheetId(null);
      void triggerCreatePivot({
        anchor_row: anchorRow,
        anchor_col: anchorCol,
        source_range: effectiveRange,
        rows_json: "[]",
        cols_json: "[]",
        values_json: "[]",
        filters_json: "[]",
      })
        .then((created) => {
          if (created?.id) setPivotBuilderPivotId(created.id);
          setPivotBuilderOpen(true);
        })
        .catch(() => {
          setPivotBuilderOpen(true);
        });
    },
    [activeSheetId, triggerCreatePivot, cells, sheets, createSheet, setActiveSheetId, setSelection],
  );

  const handlePivotCreateClose = useCallback(() => {
    setPivotCreateDialogOpen(false);
  }, []);

  const handlePivotBuilderClose = useCallback(() => {
    setPivotBuilderOpen(false);
    setPivotBuilderSourceRange(null);
    setPivotBuilderAnchor(null);
    setPivotBuilderPivotId(null);
    setPivotBuilderSourceSheetId(null);
  }, []);

  // ── Derived state ────────────────────────────────────────────────────────
  // Keep the loader up until a sheet is actually active too: `activeSheetId` is
  // picked by an effect AFTER `sheets` loads, so for one render wb/sheets are
  // done but activeSheetId is still null — without this the real (cell-less)
  // grid paints blank for a frame on reload. (Guarded by !wbError so a failed
  // load doesn't spin forever.)
  const isLoading =
    wbLoading || sheetsLoading || (activeSheetId === null && !wbError);
  const activeCellRef = selection.anchor;
  const activeCellA1 = cellRefToA1(activeCellRef);

  // ── PivotTable dialog ranges (WPS shows sheet-qualified ABSOLUTE refs) ────
  // e.g. "Sheet1!$A$6:$C$11". The source field also auto-expands a single-cell
  // selection to its surrounding data region (the green-box the reference draws
  // on open); an explicit multi-cell drag is used as-is.
  const pivotSheetName = activeSheet?.name ?? "Sheet1";
  const toAbsCell = useCallback((row: number, col: number) => {
    const a1 = cellRefToA1({ row, col });
    return a1.replace(/^([A-Za-z]+)(\d+)$/, "$$$1$$$2"); // A1 → $A$1
  }, []);
  const pivotSourceDisplayRange = useMemo(() => {
    const r1 = Math.min(selection.anchor.row, selection.focus.row);
    const r2 = Math.max(selection.anchor.row, selection.focus.row);
    const c1 = Math.min(selection.anchor.col, selection.focus.col);
    const c2 = Math.max(selection.anchor.col, selection.focus.col);
    let region = { startRow: r1, startCol: c1, endRow: r2, endCol: c2 };
    if (r1 === r2 && c1 === c2) {
      const expanded = expandToDataRegion(cells, r1, c1);
      if (expanded) region = expanded;
    }
    const start = toAbsCell(region.startRow, region.startCol);
    const end = toAbsCell(region.endRow, region.endCol);
    const body = start === end ? start : `${start}:${end}`;
    return `${pivotSheetName}!${body}`;
  }, [selection, cells, pivotSheetName, toAbsCell]);
  const pivotAnchorDisplay = useMemo(
    () => `${pivotSheetName}!${toAbsCell(activeCellRef.row, activeCellRef.col)}`,
    [pivotSheetName, activeCellRef, toAbsCell],
  );

  // Name box: while the user is typing a cell reference we show their draft;
  // null means "mirror the active cell". On Enter we jump to that cell.
  const [nameBoxDraft, setNameBoxDraft] = useState<string | null>(null);
  // Shown when the Name Box entry can't be parsed as a cell reference (WPS
  // "Tips" dialog). The invalid draft is kept so the user can correct it.
  const [nameBoxTipOpen, setNameBoxTipOpen] = useState(false);
  const handleNameBoxCommit = useCallback(() => {
    if (nameBoxDraft == null) return; // nothing typed — keep the active cell
    const trimmed = nameBoxDraft.trim();
    if (trimmed === "") {
      setNameBoxDraft(null); // empty entry → just snap back, no warning
      return;
    }
    const ref = a1ToCellRef(trimmed);
    if (!ref) {
      // Invalid reference → WPS shows a "Tips" dialog; keep the draft so the
      // user can fix it after dismissing.
      setNameBoxTipOpen(true);
      return;
    }
    const row = Math.min(ref.row, 1000);
    const col = Math.min(ref.col, 52);
    // Merge-aware: when the typed cell lands inside a merged range (e.g. user
    // types "D9" inside merged C8:D9), the SELECTION should cover the whole
    // merge — but the anchor (which drives the name-box display) stays on the
    // user's typed cell so the name box echoes "D9" rather than snapping back
    // to the merge's top-left. We achieve that by setting focus to the
    // diagonally-opposite corner of the merge.
    const m = merges.find(
      (mm) =>
        row >= mm.top_row &&
        row <= mm.bottom_row &&
        col >= mm.left_col &&
        col <= mm.right_col,
    );
    if (m) {
      const oppositeRow = row === m.top_row ? m.bottom_row : m.top_row;
      const oppositeCol = col === m.left_col ? m.right_col : m.left_col;
      setSelection({
        anchor: { row, col },
        focus: { row: oppositeRow, col: oppositeCol },
      });
    } else {
      selectCell({ row, col });
    }
    scrollCellIntoView(row, col); // jump the viewport to the target cell
    setNameBoxDraft(null); // snap back to the (now-updated) active cell
  }, [nameBoxDraft, selectCell, scrollCellIntoView, merges, setSelection]);

  // Used-range bounds (last row/col that actually holds content). Lets a
  // full-column/row "Set Checkbox" apply only to the meaningful area instead
  // of all 1000 rows — keeps the op instant and avoids 1000 overlay divs.
  const usedBounds = useMemo(() => {
    let maxRow = 1;
    let maxCol = 1;
    for (const c of cells) {
      const hasContent =
        (c.value != null && c.value !== "") || c.formula != null;
      if (!hasContent) continue;
      if (c.row > maxRow) maxRow = c.row;
      if (c.col > maxCol) maxCol = c.col;
    }
    return { maxRow, maxCol };
  }, [cells]);

  // Keys ("row:col") of every cell that already holds content. "Set Checkbox"
  // skips these — a checkbox may only be placed on an empty cell (WPS parity:
  // a cell that already has a value/formula can't be turned into a checkbox).
  const nonEmptyCells = useMemo(() => {
    const s = new Set<string>();
    for (const c of cells) {
      if ((c.value != null && c.value !== "") || c.formula != null) {
        s.add(`${c.row}:${c.col}`);
      }
    }
    return s;
  }, [cells]);

  // Current cell's value for formula bar
  const activeCellData = cells.find(
    (c) => c.row === activeCellRef.row && c.col === activeCellRef.col,
  );
  const formulaBarValue =
    editMode === "editing"
      ? editValue
      : (activeCellData?.formula ?? formatCellDisplay(activeCellData?.value));

  // Active format: prefer the server format; fall back to a locally-pending
  // format if it targets the current cell (empty-cell formatting case).
  const pendingForActive =
    pendingFormat &&
    pendingFormat.row === activeCellRef.row &&
    pendingFormat.col === activeCellRef.col
      ? pendingFormat.format
      : null;
  const activeFormat =
    activeCellData?.format ?? (pendingForActive as CellFormat | null) ?? null;

  // ── Mini-toolbar tool handlers (use activeCellData, declared above) ──────
  // Multi-cell copy — ported from rl_ms_excel/services/clipboardService.ts.
  // Pulls every cell in the active selection rectangle, builds a TSV grid,
  // and writes BOTH text/plain (TSV) + text/html (table) to the system
  // clipboard so external apps (Excel, Sheets, Numbers, Notion…) accept
  // the paste. Also caches an internal copy so in-app paste preserves
  // formulas.

  // Explicit target passed by handleHeaderAction to avoid reading stale
  // selection state when selectCell hasn't flushed yet.
  type HeaderActionTarget = { kind: "col"; col: number } | { kind: "row"; row: number };

  const handleCopy = useCallback(async (target?: HeaderActionTarget) => {
    let r1: number, r2: number, c1: number, c2: number;
    if (target) {
      if (target.kind === "col") {
        c1 = target.col; c2 = target.col; r1 = 1; r2 = 1000;
      } else {
        r1 = target.row; r2 = target.row; c1 = 1; c2 = 52;
      }
    } else {
      r1 = Math.min(selection.anchor.row, selection.focus.row);
      r2 = Math.max(selection.anchor.row, selection.focus.row);
      c1 = Math.min(selection.anchor.col, selection.focus.col);
      c2 = Math.max(selection.anchor.col, selection.focus.col);
    }
    try {
      await copyRangeToClipboard(cells, {
        startRow: r1,
        startCol: c1,
        endRow: r2,
        endCol: c2,
      });
    } catch {
      // ignore — internal clipboard is still populated by copyRangeToClipboard
    }
    // Marching-ants outline over the copied range. A fresh copy clears any
    // pending cut so a subsequent paste doesn't also wipe the old cut source.
    setClipboardRange({ r1, r2, c1, c2 });
    setClipboardSheetId(activeSheetId ?? null);
    setCutSource(null);
  }, [cells, selection, activeSheetId]);

  // Inline undoable patch — used by handlers declared before patchWithUndo.
  const pushPatchUndo = useCallback(
    (row: number, col: number, newValue: string | null, newFormula: string | null) => {
      const prev = cells.find((c) => c.row === row && c.col === col);
      const before = {
        row,
        col,
        value: prev?.value == null ? "" : String(prev.value),
        formula: prev?.formula ?? null,
      };
      // Coerce to string — backend `CellUpdate.value` is Optional[str].
      const after = {
        row,
        col,
        value: newValue === null ? null : String(newValue),
        formula: newFormula === null ? null : String(newFormula),
      };
      void patchCells({ updates: [after] });
      undoRedo.push({
        do: () => { void patchCells({ updates: [after] }); },
        undo: () => { void patchCells({ updates: [before] }); },
      });
    },
    [cells, patchCells, undoRedo],
  );

  const handleCut = useCallback(async (target?: HeaderActionTarget) => {
    if (activeSheetId == null) return;
    // Cut = copy + mark the range as a PENDING cut. WPS/Excel keep the source
    // content visible (with a marching-ants outline) until the user pastes; the
    // source is cleared only when the paste lands. Clearing on cut (the old
    // behavior) lost the data permanently if the user never pasted.
    await handleCopy(target);
    let r1: number, r2: number, c1: number, c2: number;
    if (target) {
      if (target.kind === "col") {
        c1 = target.col; c2 = target.col; r1 = 1; r2 = 1000;
      } else {
        r1 = target.row; r2 = target.row; c1 = 1; c2 = 52;
      }
    } else {
      r1 = Math.min(selection.anchor.row, selection.focus.row);
      r2 = Math.max(selection.anchor.row, selection.focus.row);
      c1 = Math.min(selection.anchor.col, selection.focus.col);
      c2 = Math.max(selection.anchor.col, selection.focus.col);
    }
    const range = { r1, r2, c1, c2 };
    setClipboardRange(range);
    setClipboardSheetId(activeSheetId);
    setCutSource(range);
  }, [activeSheetId, handleCopy, selection]);

  const handleInsertSymbol = useCallback(() => {
    if (activeSheetId == null) return;
    setPromptModal({
      title: "Insert symbol (paste a character):",
      defaultValue: "",
      onSubmit: (sym) => {
        if (!sym) return;
        const current = String(activeCellData?.value ?? "");
        pushPatchUndo(selection.anchor.row, selection.anchor.col, current + sym, null);
      },
    });
  }, [activeSheetId, activeCellData, pushPatchUndo, selection.anchor.row, selection.anchor.col]);

  const handleInsertLink = useCallback(() => {
    if (activeSheetId == null) return;
    setPromptModal({
      title: "Enter URL:",
      defaultValue: "",
      placeholder: "Paste or type a link",
      onSubmit: (url) => {
        if (!url) return;
        pushPatchUndo(selection.anchor.row, selection.anchor.col, url, null);
      },
    });
  }, [activeSheetId, pushPatchUndo, selection.anchor.row, selection.anchor.col]);

  // Insert ▸ Symbol picker: APPEND the glyph to the active cell and enter edit
  // mode (caret after the symbol) so the user can keep typing letters/numbers
  // without overwriting it. The picker closes after one insert (see SymbolPopover).
  const handleSymbolInsert = useCallback(
    (ch: string) => {
      if (docMode === "read") return;
      if (editMode === "editing") {
        setEditValue(editValue + ch);
      } else {
        setEditOrigin("cell"); // keep focus in the cell editor, not the formula bar
        enterEdit(String(activeCellData?.value ?? "") + ch);
      }
    },
    [docMode, editMode, editValue, setEditValue, enterEdit, activeCellData],
  );

  // Cells in the current selection (for StatusBar stats)
  const selectedCells = useMemo(() => {
    const r1 = Math.min(selection.anchor.row, selection.focus.row);
    const r2 = Math.max(selection.anchor.row, selection.focus.row);
    const c1 = Math.min(selection.anchor.col, selection.focus.col);
    const c2 = Math.max(selection.anchor.col, selection.focus.col);
    return cells
      .filter((c) => c.row >= r1 && c.row <= r2 && c.col >= c1 && c.col <= c2)
      .map((c) => ({ value: String(c.value ?? ""), data_type: c.data_type ?? "text" }));
  }, [selection, cells]);

  // ── Excel-style keyboard shortcuts ───────────────────────────────────────
  // When NOT already editing, pressing:
  //   • F2                → enter edit mode keeping existing value
  //   • Enter             → enter edit mode keeping existing value
  //   • Any printable key → enter edit mode with that key as initial buffer
  //                         (replaces the cell value — Excel behavior)
  // Delete/Backspace are handled by the separate range-clear effect below
  // (which clears every cell in the active selection, matching real Excel
  // for multi-cell selections).
  // Ignored when focus is already inside an <input>, <textarea>, or [contenteditable].
  useEffect(() => {
    function isTypingTarget(target: EventTarget | null): boolean {
      if (!(target instanceof HTMLElement)) return false;
      const tag = target.tagName;
      return (
        tag === "INPUT" ||
        tag === "TEXTAREA" ||
        target.isContentEditable === true
      );
    }

    function onKeyDown(e: KeyboardEvent) {
      if (docMode === "read") return; // read mode — no cell editing
      if (editMode === "editing") return; // already editing — input handles it
      if (isTypingTarget(e.target)) return; // someone else is typing

      // Escape clears the copy/cut marching-ants outline + cancels a pending
      // cut (the source stays intact — Excel parity).
      if (e.key === "Escape") {
        setClipboardRange(null);
        setClipboardSheetId(null);
        setCutSource(null);
        return;
      }
      if (e.metaKey || e.ctrlKey || e.altKey) return; // skip cmd/ctrl/alt combos

      // Checkbox cells are toggle-only — never open the text editor on them.
      if (isCheckboxCell(selection.anchor.row, selection.anchor.col)) return;

      // F2 → enter edit, keep existing value
      if (e.key === "F2") {
        e.preventDefault();
        const existing = activeCellData?.formula ?? formatCellDisplay(activeCellData?.value);
        setEditOrigin("cell"); // cell-initiated → editor must auto-focus (caret)
        enterEdit(existing);
        return;
      }

      // NOTE: Enter is intentionally NOT handled here — useGridKeyboard owns it
      // (Enter = move down, Shift+Enter = move up), matching Excel/WPS. To edit
      // an existing cell use F2, double-click, or just start typing.

      // Printable single character → start editing with that char as buffer
      if (e.key.length === 1) {
        e.preventDefault();
        setEditOrigin("cell"); // cell-initiated → editor must auto-focus (caret)
        enterEdit(e.key);
      }
    }

    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [
    editMode,
    activeCellData,
    enterEdit,
    docMode,
    isCheckboxCell,
    selection.anchor.row,
    selection.anchor.col,
  ]);

  // ── Cell interactions ────────────────────────────────────────────────────
  // patchWithUndo: snapshots the affected cells' current state, applies the
  // patch, and pushes a reversible entry onto the undo stack. Use this for
  // any value/formula change that the user should be able to undo (typing,
  // paste, fill-handle drag, sort, autosum, etc.).
  const patchWithUndo = useCallback(
    async (
      updates: {
        row: number;
        col: number;
        value?: string | null;
        formula?: string | null;
        /** Optional format record to re-point the cell at (e.g. paste keeps the
         *  source's formatting). Omit to leave the cell's format untouched. */
        format_id?: number | null;
        /** Strip the cell's formatting entirely (cut-move clears the source). */
        clear_format?: boolean;
        /** Rich-text runs JSON (or null to clear) — set on rich-text commits. */
        rich_runs?: string | null;
      }[],
    ) => {
      if (docMode === "read") return; // read mode — block all cell writes
      if (activeSheetId == null || updates.length === 0) return;
      type PatchUpdate = {
        row: number;
        col: number;
        value?: string | null;
        formula?: string | null;
        format_id?: number | null;
        clear_format?: boolean;
        rich_runs?: string | null;
      };
      // Snapshot current value/formula (+ format) for each target cell.
      const before = updates.map((u) => {
        const cur = cells.find((c) => c.row === u.row && c.col === u.col);
        const b: PatchUpdate = {
          row: u.row,
          col: u.col,
          value: cur?.value == null ? "" : String(cur.value),
          formula: cur?.formula ?? null,
        };
        // Only carry the prior format when one exists — the backend ignores a
        // null format_id (so undo can restore a real prior format, but a paste
        // onto a previously-unformatted cell leaves its new format on undo).
        if (cur?.format_id != null) b.format_id = cur.format_id;
        // Carry prior runs so undo restores the cell's previous rich text
        // (null clears any runs the redo added).
        b.rich_runs = cur?.rich_runs ?? null;
        return b;
      });
      // Defensive normalization — backend's CellUpdate requires `value:
      // Optional[str]`. If any caller accidentally hands us a number
      // (e.g. from `cell.computed_value` which can be a number for
      // numeric cells) the API responds 422/500. Coerce to string here
      // so every caller is safe.
      const after = updates.map((u) => {
        const out: PatchUpdate = {
          row: u.row,
          col: u.col,
        };
        if (u.value !== undefined) {
          out.value = u.value === null ? null : String(u.value);
        }
        if (u.formula !== undefined) {
          out.formula = u.formula === null ? null : String(u.formula);
        }
        if (u.format_id !== undefined) {
          out.format_id = u.format_id;
        }
        if (u.clear_format) {
          out.clear_format = true;
        }
        if (u.rich_runs !== undefined) {
          out.rich_runs = u.rich_runs;
        }
        return out;
      });
      await patchCells({ updates: after });
      undoRedo.push({
        do: () => { void patchCells({ updates: after }); },
        undo: () => { void patchCells({ updates: before }); },
      });
    },
    [activeSheetId, cells, patchCells, undoRedo, docMode],
  );

  // Snapshot the current format_id of every loaded cell, keyed "row:col". Taken
  // BEFORE a format op runs so we can restore each affected cell's prior format
  // on undo. (Cells absent from the map had no row yet → treated as no-format.)
  const snapshotFormatIds = useCallback(() => {
    const m = new Map<string, number | null>();
    for (const c of cells) m.set(`${c.row}:${c.col}`, c.format_id);
    return m;
  }, [cells]);

  // Push a reversible format-op entry. `affected` is the EXACT set of cells the
  // backend reports it changed (border/format-table responses return them), so
  // we restore precisely those — no full-box iteration, no spurious empty rows.
  // Both directions are pure format_id re-pointing: undo restores each cell's
  // prior format_id (or strips it when there was none), redo re-points to the
  // op's resulting format_id. Safe because CellFormat rows are append-only —
  // the prior rows are never mutated/deleted, so their ids stay resolvable.
  const pushFormatOpUndo = useCallback(
    (priorMap: Map<string, number | null>, affected: Cell[]) => {
      if (affected.length === 0) return;
      const before: CellPatch[] = affected.map((c) => {
        const prior = priorMap.get(`${c.row}:${c.col}`);
        return prior != null
          ? { row: c.row, col: c.col, format_id: prior }
          : { row: c.row, col: c.col, clear_format: true };
      });
      const after: CellPatch[] = affected.map((c) =>
        c.format_id != null
          ? { row: c.row, col: c.col, format_id: c.format_id }
          : { row: c.row, col: c.col, clear_format: true },
      );
      undoRedo.push({
        do: () => {
          void patchCells({ updates: after });
        },
        undo: () => {
          void patchCells({ updates: before });
        },
      });
    },
    [patchCells, undoRedo],
  );

  // ── Grid keyboard navigation (Batch B) ────────────────────────────────────
  // Arrow keys move the active cell (Excel/WPS parity) instead of scrolling
  // the viewport; Tab/Enter and their Shift variants step right/left/down/up;
  // Ctrl/Cmd+Arrow jumps to the data-region edge; Ctrl/Cmd+D clears contents.
  const GRID_ROWS = 1000;
  const GRID_COLS = 52;

  // Non-empty cell keys — drives Ctrl/Cmd+Arrow jump (O(1) lookup per step).
  const nonEmptyKeys = useMemo(() => {
    const s = new Set<string>();
    for (const c of cells) {
      const v = c.value ?? c.computed_value;
      if (v !== null && v !== undefined && v !== "") s.add(`${c.row}:${c.col}`);
    }
    return s;
  }, [cells]);

  const findDataEdge = useCallback(
    (from: CellRef, dRow: number, dCol: number): CellRef => {
      const inBounds = (r: number, c: number) =>
        r >= 1 && r <= GRID_ROWS && c >= 1 && c <= GRID_COLS;
      const hasVal = (r: number, c: number) => nonEmptyKeys.has(`${r}:${c}`);
      let r = from.row;
      let c = from.col;
      if (!inBounds(r + dRow, c + dCol)) return from;
      const firstHas = hasVal(r + dRow, c + dCol);
      r += dRow;
      c += dCol;
      if (firstHas) {
        // On data → walk to the last contiguous non-empty cell.
        while (inBounds(r + dRow, c + dCol) && hasVal(r + dRow, c + dCol)) {
          r += dRow;
          c += dCol;
        }
      } else {
        // On a gap → skip empties to the next non-empty cell (or the edge).
        while (inBounds(r + dRow, c + dCol) && !hasVal(r + dRow, c + dCol)) {
          r += dRow;
          c += dCol;
        }
        if (inBounds(r + dRow, c + dCol)) {
          r += dRow;
          c += dCol;
        }
      }
      return { row: r, col: c };
    },
    [nonEmptyKeys],
  );

  // Remove every checkbox whose cell falls inside a (cleared) range — checkboxes
  // are a separate `sheets_checkbox` entity, so clearing cell values leaves them
  // rendered unless we also delete the records. Used by Delete/Backspace and the
  // Clear-contents paths so deleting a cell removes its checkbox too (WPS parity).
  const deleteCheckboxesInRange = useCallback(
    async (r1: number, r2: number, c1: number, c2: number) => {
      if (activeSheetId == null) return;
      const hits = sheetCheckboxes.filter(
        (cb) => cb.row >= r1 && cb.row <= r2 && cb.col >= c1 && cb.col <= c2,
      );
      if (hits.length === 0) return;
      await Promise.all(
        hits.map((cb) =>
          mutationFetcher(`/api/sheets/checkboxes/${cb.id}`, {
            arg: { method: "DELETE" },
          }).catch(() => undefined),
        ),
      );
      void swrMutate(`/api/sheets/sheets/${activeSheetId}/checkboxes`);
    },
    [activeSheetId, sheetCheckboxes, swrMutate],
  );

  // Clear-updates for ONLY the populated cells inside a rectangle. Iterating the
  // full r1..r2 × c1..c2 grid would emit one write per cell — Cmd+A selects the
  // whole 1000×52 sheet (52,000 cells), blowing past the backend's 50,000-cell
  // range cap (→ FetchError) and writing tens of thousands of no-op blanks.
  // Excel only needs to clear cells that actually hold content.
  const clearUpdatesForRange = useCallback(
    (r1: number, r2: number, c1: number, c2: number) =>
      cells
        .filter(
          (cell) =>
            cell.row >= r1 &&
            cell.row <= r2 &&
            cell.col >= c1 &&
            cell.col <= c2 &&
            ((cell.value != null && cell.value !== "") || cell.formula != null),
        )
        .map((cell) => ({
          row: cell.row,
          col: cell.col,
          value: "",
          formula: null as null,
        })),
    [cells],
  );

  const clearSelectionContents = useCallback(() => {
    if (docMode === "read" || activeSheetId == null) return;
    const r1 = Math.min(selection.anchor.row, selection.focus.row);
    const r2 = Math.max(selection.anchor.row, selection.focus.row);
    const c1 = Math.min(selection.anchor.col, selection.focus.col);
    const c2 = Math.max(selection.anchor.col, selection.focus.col);
    const updates = clearUpdatesForRange(r1, r2, c1, c2);
    if (updates.length > 0) void patchWithUndo(updates);
    void deleteCheckboxesInRange(r1, r2, c1, c2);
  }, [docMode, activeSheetId, selection, clearUpdatesForRange, patchWithUndo, deleteCheckboxesInRange]);

  // The merged range containing (row,col), if any. Defined here (before the
  // keyboard hook) so navigation can treat merges as single units.
  const mergeAt = useCallback(
    (row: number, col: number) =>
      merges.find(
        (m) =>
          row >= m.top_row &&
          row <= m.bottom_row &&
          col >= m.left_col &&
          col <= m.right_col,
      ) ?? null,
    [merges],
  );

  // A selection can never cover PART of a merge — Excel/WPS grow the rectangle
  // to swallow any merge it touches (iterated to a fixpoint, since swallowing
  // one merge can reach another). Anchor stays on the corner nearest the
  // original anchor so further drag/extend keeps its direction.
  const expandRangeToMerges = useCallback(
    (a: CellRef, f: CellRef): SelectionRange => {
      let r1 = Math.min(a.row, f.row);
      let r2 = Math.max(a.row, f.row);
      let c1 = Math.min(a.col, f.col);
      let c2 = Math.max(a.col, f.col);
      let changed = true;
      while (changed) {
        changed = false;
        for (const m of merges) {
          if (
            m.top_row <= r2 &&
            m.bottom_row >= r1 &&
            m.left_col <= c2 &&
            m.right_col >= c1
          ) {
            if (m.top_row < r1) { r1 = m.top_row; changed = true; }
            if (m.bottom_row > r2) { r2 = m.bottom_row; changed = true; }
            if (m.left_col < c1) { c1 = m.left_col; changed = true; }
            if (m.right_col > c2) { c2 = m.right_col; changed = true; }
          }
        }
      }
      const top = a.row <= f.row;
      const left = a.col <= f.col;
      return {
        anchor: { row: top ? r1 : r2, col: left ? c1 : c2 },
        focus: { row: top ? r2 : r1, col: left ? c2 : c1 },
      };
    },
    [merges],
  );

  // Merge-aware extend (drag, Shift+click, Shift+Arrow): extend the focus, then
  // expand so the rectangle always contains whole merges (never a partial one).
  const extendSelectionMergeAware = useCallback(
    (ref: CellRef) => {
      setSelection((cur) => expandRangeToMerges(cur.anchor, ref));
    },
    [setSelection, expandRangeToMerges],
  );

  useGridKeyboard({
    enabled: editMode !== "editing" && docMode !== "read",
    selection,
    rowCount: GRID_ROWS,
    colCount: GRID_COLS,
    selectCell,
    extendSelection: extendSelectionMergeAware,
    findDataEdge,
    clearSelection: clearSelectionContents,
    isRowHidden: (row) => hiddenRows.has(row),
    mergeAt,
    selectRange: (a, c) => setSelection(expandRangeToMerges(a, c)),
  });

  // Data-validation check: does `value` satisfy the rule (if any) on the cell?
  // Returns the matched rule so callers can read its alert config. Formulas and
  // unvalidated cells always pass.
  const dvSeqRef = useRef(0);
  const checkDataValidation = useCallback(
    (row: number, col: number, value: string) => {
      const rule = dataValidationRules.find(
        (r) => r.row === row && r.col === col,
      );
      if (!rule) return { ok: true as const, rule: null };

      // Custom formula: evaluate `formula1` with the typed value injected at
      // this cell, using the shared (CF) formula evaluator. A non-formula or
      // blank formula1 imposes no constraint.
      if (rule.allow_type === "custom") {
        const f = (rule.formula1 ?? "").trim();
        if (!f.startsWith("=")) return { ok: true as const, rule };
        const toFV = (raw: unknown): FormulaValue => {
          if (raw == null || raw === "") return "";
          const n = Number(raw);
          return Number.isFinite(n) && String(raw).trim() !== "" ? n : String(raw);
        };
        const t = value.trim();
        const u = t.toUpperCase();
        const candidate: FormulaValue =
          t === "" ? "" : u === "TRUE" ? true : u === "FALSE" ? false
            : Number.isFinite(Number(t)) ? Number(t) : value;
        const get: CellValueGetter = (r, c) => {
          if (r === row && c === col) return candidate;
          const cc = cells.find((x) => x.row === r && x.col === c);
          return cc ? toFV(cc.computed_value ?? cc.value) : null;
        };
        const ok = evaluateFormulaForCell(f, row, col, row, col, get);
        return { ok, rule };
      }

      // Resolve a single-cell A1 operand (e.g. formula1="A1") to its display
      // value so numeric/date/time rules can compare against live cell data.
      const resolveRef = (ref: string): string | null => {
        const b = parseA1Range(ref);
        if (!b || b.startRow !== b.endRow || b.startCol !== b.endCol) return null;
        const c = cells.find((cc) => cc.row === b.startRow && cc.col === b.startCol);
        if (!c) return "";
        return formatCellDisplay(c.computed_value ?? c.value);
      };
      const ok = validateDataValidationValue(rule, value, resolveRef);
      return { ok, rule };
    },
    [dataValidationRules, cells],
  );

  const commitEdit = useCallback(
    (nextSelection?: CellRef) => {
      // Merge-aware navigation: Enter/Tab post-edit, formula-bar Enter/Tab,
      // and any other commitEdit caller pass a single-cell target. If that
      // target lands INSIDE a merged range, expand to the whole merge so the
      // user never sits on a non-anchor cell of a merge.
      const moveSelection = (ref: CellRef) => {
        const m = merges.find(
          (mm) =>
            ref.row >= mm.top_row &&
            ref.row <= mm.bottom_row &&
            ref.col >= mm.left_col &&
            ref.col <= mm.right_col,
        );
        if (m) {
          setSelection({
            anchor: { row: m.top_row, col: m.left_col },
            focus: { row: m.bottom_row, col: m.right_col },
          });
        } else {
          selectCell(ref);
        }
      };
      if (editMode !== "editing" || activeSheetId == null) {
        exitEdit();
        if (nextSelection) moveSelection(nextSelection);
        return;
      }
      // Capture the edited cell + value BEFORE any state change. The grid
      // renders the editor input on (isEditing && isSelected); if selection
      // moves while editMode is still on, the input — and its value — would
      // leak onto the newly-clicked cell. So flip editMode off synchronously
      // first, then move selection, then persist to the captured cell.
      const targetRow = activeCellRef.row;
      const targetCol = activeCellRef.col;
      // Only trim for formula DETECTION ("  =SUM(...)" should still be a
      // formula). Preserve the raw value so intentional whitespace survives.
      const isFormula = editValue.trimStart().startsWith("=");
      // The contenteditable is uncontrolled — its DOM text is the source of
      // truth (editValue can lag). Read text + runs straight from it WHILE it's
      // still mounted (exitEdit unmounts it). serializeRuns returns null for
      // single-style text, so a normal entry stays a plain cell.
      const richEditing = !isFormula && (editorApiRef.current?.isRich() ?? false);
      const rawText = richEditing
        ? editorApiRef.current?.getText() ?? editValue
        : editValue;
      const payloadValue = isFormula ? editValue.trim() : normalizeDateInput(rawText);
      const runs = richEditing ? editorApiRef.current!.getRuns() : [];
      const richRunsJson = richEditing ? serializeRuns(runs) : null;

      // A whole-cell (uniform) style applied DURING the edit collapses to a
      // single run, so serializeRuns returns null and the commit payload below
      // carries only {value, rich_runs} — the font/size/colour never reaches the
      // cell's base CellFormat and is silently dropped. Detect that case and
      // fold the run's explicit style into the base format so it persists (and
      // the ribbon's font pickers reflect it on reselect).
      let uniformFormat: CellFormatCreate | null = null;
      if (richEditing && richRunsJson === null) {
        const textRuns = runs.filter((r) => r.text.length > 0);
        if (textRuns.length === 1) {
          const s = textRuns[0];
          const patch: Partial<CellFormatCreate> = {};
          if (s.fontFamily != null) patch.font_family = s.fontFamily;
          if (s.fontSize != null) patch.font_size = s.fontSize;
          if (s.color != null) patch.text_color = s.color;
          // Truthy guards (not `!== undefined`): domToRuns only ever sets these
          // to true, so a uniform commit must never write `false` and wipe the
          // cell's existing base bold/italic/etc.
          if (s.bold) patch.bold = true;
          if (s.italic) patch.italic = true;
          if (s.underline) patch.underline = true;
          if (s.strikethrough) patch.strikethrough = true;
          if (Object.keys(patch).length > 0) {
            uniformFormat = {
              ...(activeFormat ?? DEFAULT_FORMAT),
              h_align: activeFormat?.h_align ?? null,
              ...patch,
            };
          }
        }
      }

      // Enforce data validation on literal (non-formula) input. Reject discards
      // the value; warning/info still write but surface the alert toast.
      if (!isFormula) {
        const { ok, rule } = checkDataValidation(targetRow, targetCol, payloadValue);
        if (!ok && rule) {
          dvSeqRef.current += 1;
          setDvToast({
            row: targetRow,
            col: targetCol,
            title: rule.alert_title,
            message: rule.alert_message,
            seq: dvSeqRef.current,
          });
          if (rule.alert_style === "reject") {
            // Discard the invalid input entirely.
            exitEdit();
            if (nextSelection) moveSelection(nextSelection);
            return;
          }
          // warning / info → fall through and write the value.
        }
      }

      exitEdit();
      if (nextSelection) moveSelection(nextSelection);

      const performPatch = async () => {
        await patchWithUndo([
          {
            row: targetRow,
            col: targetCol,
            ...(isFormula
              ? { formula: payloadValue }
              : { value: payloadValue, rich_runs: richRunsJson }),
          },
        ]);
        // Typing real text into a checkbox cell removes the checkbox — the cell
        // becomes a normal text cell. Blank / "0" / "1" keep it (those are the
        // checkbox's own states), as does a formula result.
        const v = isFormula ? "" : payloadValue.trim();
        if (v !== "" && v !== "0" && v !== "1") {
          const cb = sheetCheckboxes.find(
            (c) => c.row === targetRow && c.col === targetCol,
          );
          if (cb && activeSheetId != null) {
            await mutationFetcher(`/api/sheets/checkboxes/${cb.id}`, {
              arg: { method: "DELETE" },
            }).catch(() => undefined);
            void swrMutate(`/api/sheets/sheets/${activeSheetId}/checkboxes`);
          }
        }
        // Persist a uniform whole-cell style folded out of the rich edit (see
        // above) — runs AFTER the value patch so the cell row already exists.
        if (uniformFormat) {
          const a1 = cellRefToA1({ row: targetRow, col: targetCol });
          await formatCells({ range: a1, format: uniformFormat });
        }
        // Re-apply a pending (empty-cell) format now that the cell has a value
        // — the backend can link the format once the cell row exists.
        if (
          pendingFormat &&
          pendingFormat.row === targetRow &&
          pendingFormat.col === targetCol
        ) {
          const a1 = cellRefToA1({ row: targetRow, col: targetCol });
          await formatCells({ range: a1, format: pendingFormat.format });
          setPendingFormat(null);
        }
      };

      void performPatch();
    },
    [editMode, editValue, activeSheetId, activeCellRef, activeFormat, patchWithUndo, exitEdit, selectCell, pendingFormat, formatCells, checkDataValidation, sheetCheckboxes, swrMutate, merges, setSelection],
  );

  // Merge-aware select: clicking any cell inside a merged range selects the
  // whole range as one unit, with the anchor on the top-left cell so the Name
  // Box / formula bar shows the first cell (e.g. B11 for a merged B11:B12).
  const selectCellMergeAware = useCallback(
    (ref: CellRef) => {
      const m = mergeAt(ref.row, ref.col);
      if (m) {
        setSelection({
          anchor: { row: m.top_row, col: m.left_col },
          focus: { row: m.bottom_row, col: m.right_col },
        });
      } else {
        selectCell(ref);
      }
    },
    [mergeAt, setSelection, selectCell],
  );

  const handleCellClick = useCallback(
    (ref: CellRef) => {
      // Only commit if the click lands on a DIFFERENT cell than the one being
      // edited — clicking inside the active editor must not exit edit mode
      // (that would kill an in-progress text selection).
      const sameCell =
        ref.row === activeCellRef.row && ref.col === activeCellRef.col;
      if (editMode === "editing" && !sameCell) {
        commitEdit(ref);
      }
      if (editMode === "editing" && sameCell) return; // keep editing
      selectCellMergeAware(ref);
      // Format Painter: if armed, apply captured format to the clicked cell.
      if (paintFormat && activeSheetId != null) {
        const a1 = cellRefToA1(ref);
        void formatCells({ range: a1, format: paintFormat });
        setPaintFormat(null);
      }
      // Excel parity: clicking inside an existing pivot's footprint reopens
      // the fields-panel host for that pivot. Footprint = anchor + ~12 rows
      // × ~6 cols (good-enough; the panel re-runs the source-fields
      // derivation, so accuracy of the bound box doesn't have to be perfect).
      for (const p of pivotTables) {
        if (
          ref.row >= p.anchor_row &&
          ref.row < p.anchor_row + 12 &&
          ref.col >= p.anchor_col &&
          ref.col < p.anchor_col + 6
        ) {
          setPivotBuilderSourceRange(p.source_range);
          setPivotBuilderAnchor({ row: p.anchor_row, col: p.anchor_col });
          // Must set the source-sheet id too — otherwise a cross-sheet pivot
          // (created on a New Worksheet) reads the empty active sheet's cells
          // and the field list degrades to "Field1/Field2".
          setPivotBuilderSourceSheetId(p.source_sheet_id ?? null);
          setPivotBuilderPivotId(p.id);
          setPivotHomeSheetId(activeSheetId);
          setPivotBuilderOpen(true);
          break;
        }
      }
    },
    [editMode, selectCellMergeAware, commitEdit, paintFormat, activeSheetId, formatCells, activeCellRef.row, activeCellRef.col, pivotTables],
  );

  // Clicking the rendered pivot table itself opens its Fields panel. The
  // PivotRenderer overlay sits above the grid canvas (pointer-events:auto for
  // its dropdowns), so a click on the table never reaches handleCellClick's
  // footprint detection — the overlay forwards it here directly.
  const handlePivotActivate = useCallback(
    (pivotId: number) => {
      const p = pivotTables.find((pt) => pt.id === pivotId);
      if (!p) return;
      setPivotBuilderSourceRange(p.source_range);
      setPivotBuilderAnchor({ row: p.anchor_row, col: p.anchor_col });
      setPivotBuilderSourceSheetId(p.source_sheet_id ?? null);
      setPivotBuilderPivotId(p.id);
      setPivotHomeSheetId(activeSheetId);
      setPivotBuilderOpen(true);
    },
    [pivotTables, activeSheetId],
  );

  // Show/hide the green source outline on the grid. The host calls this with
  // the pivot's source range + the sheet that holds it while the Modify dialog
  // is open; we only draw the box when that sheet is the one being viewed.
  const handlePivotSourceHighlight = useCallback(
    (range: string | null, sourceSheetId: number | null) => {
      if (!range) {
        setPivotSourceHighlight(null);
        return;
      }
      // The data may live on a different sheet than the pivot. Resolve the
      // source sheet from the range's "Sheet!" prefix (falling back to the
      // passed sourceSheetId). When it isn't the sheet being viewed, NAVIGATE
      // to it (WPS/Excel parity: editing the data source jumps to its sheet) —
      // which also makes the field list read the real headers and lets the
      // green source box render here.
      const bang = range.indexOf("!");
      let targetSheetId = sourceSheetId ?? activeSheetId;
      if (bang >= 0) {
        const rawName = range
          .slice(0, bang)
          .trim()
          .replace(/^'(.*)'$/, "$1")
          .replace(/''/g, "'");
        const named = sheets.find((s) => s.name === rawName);
        if (named) targetSheetId = named.id;
      }
      if (targetSheetId !== activeSheetId) {
        setActiveSheetId(targetSheetId);
      }
      // The green box itself is driven by the live grid selection (see the
      // pivotModifyOpen effect) so the user can re-pick the range by selecting
      // cells; this handler only owns navigation + clearing.
    },
    [activeSheetId, sheets],
  );

  // Retarget a pivot's data source to a (possibly different) sheet — fired by
  // the "Modify PivotTable" dialog's Update. Resolving the sheet NAME in the
  // range to a sheet id is the missing piece: persisting source_range alone
  // leaves source_sheet_id stale, so the pivot keeps reading the old sheet.
  const handlePivotSourceRetarget = useCallback(
    (range: string) => {
      // Resolve WHICH sheet the source data lives on:
      //   • explicit "Sheet!" prefix → that named sheet
      //   • bare range → the sheet currently being VIEWED, i.e. where the user
      //     just picked the cells (we navigated to the source sheet to pick).
      // A bare range previously defaulted to the pivot's own sheet, so picking
      // a range on another sheet stored source_sheet_id=null → the pivot read
      // its own (empty) sheet → "Field1, Field2…". Qualify it instead.
      const bang = range.indexOf("!");
      const bareRange = bang >= 0 ? range.slice(bang + 1) : range;
      let resolvedSheetId = activeSheetId;
      if (bang >= 0) {
        const rawName = range
          .slice(0, bang)
          .trim()
          .replace(/^'(.*)'$/, "$1")
          .replace(/''/g, "'");
        const named = sheets.find((s) => s.name === rawName);
        if (named) resolvedSheetId = named.id;
      }
      // Always record the ACTUAL data sheet (never null) — the renderer treats
      // source_sheet_id === the viewed sheet as same-sheet anyway, so this is
      // unambiguous and never reads the wrong (empty) sheet.
      const targetSheetId = resolvedSheetId;
      // Store the range qualified with the resolved sheet name so the Data
      // Source reads "Sheet2!A1:G25" and resolves unambiguously.
      const resolvedName = sheets.find((s) => s.id === resolvedSheetId)?.name;
      const qualifiedRange = resolvedName ? `${resolvedName}!${bareRange}` : range;

      setPivotBuilderSourceRange(qualifiedRange);
      setPivotBuilderSourceSheetId(targetSheetId);
      if (pivotBuilderPivotId != null) {
        void mutationFetcher(`/api/sheets/pivot-tables/${pivotBuilderPivotId}`, {
          arg: {
            method: "PATCH",
            body: { source_range: qualifiedRange, source_sheet_id: targetSheetId },
          },
        })
          .then(() => pivotsMutate())
          .catch(() => undefined);
      }
      // After Update: return to the sheet the pivot lives on (we may have
      // navigated to the source sheet to pick the range) and land on it, so the
      // user sees the refreshed pivot table.
      if (pivotHomeSheetId != null && pivotHomeSheetId !== activeSheetId) {
        setActiveSheetId(pivotHomeSheetId);
      }
      if (pivotBuilderAnchor) {
        setSelection({
          anchor: { row: pivotBuilderAnchor.row, col: pivotBuilderAnchor.col },
          focus: { row: pivotBuilderAnchor.row, col: pivotBuilderAnchor.col },
        });
        // New object each call so the grid's one-shot scroll effect re-fires —
        // jumps the viewport to the pivot table (not the raw source data).
        setPivotScrollTarget({ row: pivotBuilderAnchor.row, col: pivotBuilderAnchor.col });
      }
    },
    [sheets, activeSheetId, pivotBuilderPivotId, pivotsMutate, pivotHomeSheetId, pivotBuilderAnchor],
  );

  // When the Modify dialog opens, seed the grid selection to the pivot's current
  // source range so the green box starts on the real data; the user can then
  // drag a new selection to change it.
  useEffect(() => {
    if (!pivotModifyOpen || !pivotBuilderSourceRange) return;
    const b = parseA1Range(pivotBuilderSourceRange);
    if (b) {
      setSelection({
        anchor: { row: b.startRow, col: b.startCol },
        focus: { row: b.endRow, col: b.endCol },
      });
    }
    // Only when the dialog transitions open — not on every selection change.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pivotModifyOpen]);

  // While the Modify dialog is open, the green source box tracks the grid
  // selection so re-picking the range is just selecting cells.
  useEffect(() => {
    if (!pivotModifyOpen) return;
    const r1 = Math.min(selection.anchor.row, selection.focus.row);
    const r2 = Math.max(selection.anchor.row, selection.focus.row);
    const c1 = Math.min(selection.anchor.col, selection.focus.col);
    const c2 = Math.max(selection.anchor.col, selection.focus.col);
    setPivotSourceHighlight({ r1, r2, c1, c2 });
  }, [pivotModifyOpen, selection]);

  const handleCellDoubleClick = useCallback(
    (ref: CellRef) => {
      // Merge-aware: double-clicking inside a merge selects the whole merge
      // first, so the editor opens on the merge's top-left (the only "real"
      // backing cell) rather than orphaning the edit on a hidden inner cell.
      const m = merges.find(
        (mm) =>
          ref.row >= mm.top_row &&
          ref.row <= mm.bottom_row &&
          ref.col >= mm.left_col &&
          ref.col <= mm.right_col,
      );
      if (m) {
        setSelection({
          anchor: { row: m.top_row, col: m.left_col },
          focus: { row: m.bottom_row, col: m.right_col },
        });
      } else {
        selectCell(ref);
      }
      if (docMode === "read") return; // read mode — selecting only, no edit
      // Checkbox cells are toggle-only — double-click selects but never edits.
      if (isCheckboxCell(ref.row, ref.col)) return;
      // For merged ranges, the value lives on the merge's top-left cell —
      // edit that one, not the (data-less) inner cell the user clicked.
      const editRow = m ? m.top_row : ref.row;
      const editCol = m ? m.left_col : ref.col;
      const cellData = cells.find((c) => c.row === editRow && c.col === editCol);
      const initVal = cellData?.formula ?? String(cellData?.value ?? "");
      // Cell-initiated edit → editor must auto-focus. Set origin SYNCHRONOUSLY
      // (not via the idle-reset effect) so the editor never mounts with a stale
      // "formula" origin, which would leave it unfocused (no caret).
      setEditOrigin("cell");
      enterEdit(initVal);
    },
    [selectCell, cells, enterEdit, docMode, isCheckboxCell, merges, setSelection],
  );

  const handleFormulaKeyDown = useCallback(
    (e: React.KeyboardEvent<HTMLInputElement>) => {
      if (e.key === "Enter") {
        e.preventDefault();
        void commitEdit({
          row: activeCellRef.row + 1,
          col: activeCellRef.col,
        });
      } else if (e.key === "Escape") {
        exitEdit();
      } else if (e.key === "Tab") {
        e.preventDefault();
        void commitEdit({
          row: activeCellRef.row,
          col: activeCellRef.col + 1,
        });
      }
    },
    [commitEdit, exitEdit, activeCellRef],
  );

  // Excel/WPS parity: where the active cell goes after committing an edit.
  // Enter → down, Shift+Enter → up, Tab → right, Shift+Tab → left, blur → stay,
  // Escape → discard the edit (no commit, no move). Bounds match the grid.
  const handleEditCommit = useCallback(
    (reason: EditCommitReason = "blur") => {
      if (reason === "escape") {
        exitEdit();
        return;
      }
      const GRID_ROWS = 1000;
      const GRID_COLS = 52;
      const { row, col } = activeCellRef;
      let next: CellRef | undefined;
      if (reason === "enter") next = { row: Math.min(row + 1, GRID_ROWS), col };
      else if (reason === "shift-enter") next = { row: Math.max(row - 1, 1), col };
      else if (reason === "tab") next = { row, col: Math.min(col + 1, GRID_COLS) };
      else if (reason === "shift-tab") next = { row, col: Math.max(col - 1, 1) };
      void commitEdit(next);
    },
    [commitEdit, exitEdit, activeCellRef],
  );

  // Toggle a checkbox cell: the checked state IS the cell value (1/0), so we
  // write it through the undoable cell patch — Ctrl+Z reverts the toggle and
  // the formula bar reflects the number, matching WPS.
  const handleToggleCheckbox = useCallback(
    (row: number, col: number, nextChecked: boolean) => {
      void patchWithUndo([{ row, col, value: nextChecked ? "1" : "0", formula: null }]);
    },
    [patchWithUndo],
  );

  // Drag-reorder: move a contiguous block of whole columns to sit before `dest`.
  // Undo is the inverse move (back to the original leading index). Cell contents
  // move; formula refs / merges / CF do NOT follow (v1 — see cell_move_service).
  const handleMoveColumns = useCallback(
    (srcStart: number, srcEnd: number, dest: number) => {
      if (docMode === "read") return;
      // Dropping inside or immediately adjacent to the block is a no-op.
      if (dest >= srcStart && dest <= srcEnd + 1) return;
      const n = srcEnd - srcStart + 1;
      const finalStart = dest > srcEnd ? dest - n : dest;
      const undoDest = finalStart > srcStart ? srcStart : srcStart + n;
      const doIt = async () => {
        await moveColumns({ src_start: srcStart, src_end: srcEnd, dest });
      };
      const undoIt = async () => {
        await moveColumns({
          src_start: finalStart,
          src_end: finalStart + n - 1,
          dest: undoDest,
        });
      };
      void doIt();
      undoRedo.push({ do: () => void doIt(), undo: () => void undoIt() });
      // Keep the moved columns selected at their new home.
      setSelection({
        anchor: { row: 1, col: finalStart },
        focus: { row: 1000, col: finalStart + n - 1 },
      });
    },
    [docMode, moveColumns, undoRedo, setSelection],
  );

  // Same for a contiguous block of whole rows.
  const handleMoveRows = useCallback(
    (srcStart: number, srcEnd: number, dest: number) => {
      if (docMode === "read") return;
      if (dest >= srcStart && dest <= srcEnd + 1) return;
      const n = srcEnd - srcStart + 1;
      const finalStart = dest > srcEnd ? dest - n : dest;
      const undoDest = finalStart > srcStart ? srcStart : srcStart + n;
      const doIt = async () => {
        await moveRows({ src_start: srcStart, src_end: srcEnd, dest });
      };
      const undoIt = async () => {
        await moveRows({
          src_start: finalStart,
          src_end: finalStart + n - 1,
          dest: undoDest,
        });
      };
      void doIt();
      undoRedo.push({ do: () => void doIt(), undo: () => void undoIt() });
      setSelection({
        anchor: { row: finalStart, col: 1 },
        focus: { row: finalStart + n - 1, col: 52 },
      });
    },
    [docMode, moveRows, undoRedo, setSelection],
  );

  // ── Format actions ───────────────────────────────────────────────────────
  // applyFormat MERGES the partial patch into the current active format so we
  // never wipe other properties when toggling a single attribute. Both the
  // forward and undo entries store a full snapshot to keep history reversible.
  const applyFormat = useCallback(
    (patch: Partial<CellFormatCreate>) => {
      if (activeSheetId == null) return;
      // While editing rich text, character-level styles apply to the
      // selection/caret instead of the whole cell — so a change only affects
      // letters typed after it.
      const richKeys: (keyof EditorStylePatch)[] = [
        "bold", "italic", "underline", "strikethrough", "text_color", "font_family", "font_size",
      ];
      if (
        richKeys.some((k) => k in patch) &&
        routeFormatToEditor({
          bold: patch.bold,
          italic: patch.italic,
          underline: patch.underline,
          strikethrough: patch.strikethrough,
          text_color: patch.text_color,
          font_family: patch.font_family,
          font_size: patch.font_size,
        })
      ) {
        return;
      }
      const range = selectionToA1(selection);
      // Base the new format on the cell's CURRENT format. Critically, do NOT
      // inherit DEFAULT_FORMAT's h_align ("left") when the cell has no explicit
      // alignment — that would clobber type-based auto-alignment (numbers/dates
      // align right by default). Keep h_align null unless the cell already set
      // one or the user is changing it via `patch`.
      const prev: CellFormatCreate = {
        ...(activeFormat ?? DEFAULT_FORMAT),
        h_align: activeFormat?.h_align ?? null,
      };
      const next: CellFormatCreate = { ...prev, ...patch };
      void formatCells({ range, format: next });
      // If the active cell is currently empty, the backend orphans this format
      // (a later value-patch drops it). Remember it so the ribbon reflects the
      // choice and we can re-apply it on commit.
      const anchorEmpty =
        !activeCellData ||
        (activeCellData.value == null && activeCellData.formula == null);
      if (anchorEmpty) {
        setPendingFormat({ row: selection.anchor.row, col: selection.anchor.col, format: next });
      }
      // Excel parity (rl_excel autoFitRowHeightForSelection): a font-size change
      // re-fits each affected row to the TALLEST cell in that row. So it grows
      // on increase AND shrinks on decrease — unless another cell in the row
      // still needs a taller height. Row px ≈ round(maxFontPt * 1.33) + 2,
      // floored at the default (so size 11 stays at the default 20px).
      // Row-height autofit side-effects captured here so undo/redo replays them
      // too — otherwise cmd+z restored the font size but left the row at its
      // grown height (it never re-shrank).
      const rowHeightChanges: { row: number; prev: number; next: number }[] = [];
      if (patch.font_size != null) {
        const newSize = patch.font_size;
        const r1 = Math.min(selection.anchor.row, selection.focus.row);
        const r2 = Math.max(selection.anchor.row, selection.focus.row);
        const c1 = Math.min(selection.anchor.col, selection.focus.col);
        const c2 = Math.max(selection.anchor.col, selection.focus.col);
        const rhMap = new Map(rowHeightRows.map((rh) => [rh.row_index, rh.height_px]));
        const fitPx = (pt: number) => Math.max(DEFAULT_ROW_PX, Math.round(pt * 1.33) + 2);
        for (let r = r1; r <= r2; r++) {
          // tallest font in this row: selected cols take the new size; other
          // cells keep their own size.
          let maxFont = newSize; // changed cells in this row
          for (const c of cells) {
            if (c.row !== r) continue;
            const inSel = c.col >= c1 && c.col <= c2;
            const sz = inSel ? newSize : (c.format?.font_size ?? 11);
            if (sz > maxFont) maxFont = sz;
          }
          const needed = fitPx(maxFont);
          const cur = rhMap.get(r) ?? DEFAULT_ROW_PX;
          if (needed !== cur) {
            rowHeightChanges.push({ row: r, prev: cur, next: needed });
            void upsertRowHeight({ row_index: r, height_px: needed });
          }
        }
      }
      // Wrap / text-overflow change re-fits each affected row to its wrapped
      // content — grows when wrap turns on, shrinks back when off. Captured in
      // rowHeightChanges so undo/redo restores the prior heights (otherwise
      // undoing a wrap left the row stuck at its grown height).
      //
      // Merge-aware: if a wrapped cell belongs to a merged range, the merge
      // already provides extra visual width (sum of spanned cols) AND extra
      // height (sum of spanned rows). Measure the wrap against the merge's
      // full width and skip the row-grow if the wrapped content already fits
      // inside the merge's existing visual height — the merged area "absorbs"
      // the wrap without the user's row heights needing to change. Only grow
      // if even the merged area can't hold the wrapped content.
      if (patch.text_overflow != null || patch.wrap != null) {
        const ctx = getMeasureCtx();
        if (ctx) {
          const r1 = Math.min(selection.anchor.row, selection.focus.row);
          const r2 = Math.max(selection.anchor.row, selection.focus.row);
          const c1 = Math.min(selection.anchor.col, selection.focus.col);
          const c2 = Math.max(selection.anchor.col, selection.focus.col);
          const rhMap = new Map(rowHeightRows.map((rh) => [rh.row_index, rh.height_px]));
          const cwMap = new Map((colWidthRows ?? []).map((cw) => [cw.col_index, cw.width_px]));
          const fitPx = (pt: number) => Math.max(DEFAULT_ROW_PX, Math.round(pt * 1.33) + 2);
          const selMode = (patch.text_overflow ??
            (patch.wrap ? "wrap" : "overflow")) as TextOverflowMode;
          const rowsToCheck = new Set<number>();
          for (const c of cells) {
            if (c.row >= r1 && c.row <= r2 && c.col >= c1 && c.col <= c2) rowsToCheck.add(c.row);
          }
          // Helper: returns the merge containing (row,col), or null.
          const mergeForCell = (row: number, col: number) =>
            merges.find(
              (m) =>
                row >= m.top_row &&
                row <= m.bottom_row &&
                col >= m.left_col &&
                col <= m.right_col,
            ) ?? null;
          for (const r of rowsToCheck) {
            let needed = DEFAULT_ROW_PX;
            for (const c of cells) {
              if (c.row !== r) continue;
              const fontSize = c.format?.font_size ?? 11;
              let cellNeeded = fitPx(fontSize);
              const inSel = c.row >= r1 && c.row <= r2 && c.col >= c1 && c.col <= c2;
              const effMode: TextOverflowMode = inSel
                ? selMode
                : ((c.format?.text_overflow ?? (c.format?.wrap ? "wrap" : "overflow")) as TextOverflowMode);
              const text = String(c.computed_value ?? c.value ?? "");
              if (effMode === "wrap" && text !== "") {
                // Detect merge containing this cell so wrap width spans the
                // whole merge, and the existing merge height counts as "free
                // headroom" (no grow needed unless content exceeds it).
                const m = mergeForCell(c.row, c.col);
                let width = cwMap.get(c.col) ?? DEFAULT_COL_PX;
                let mergedAreaPx: number | null = null;
                if (m) {
                  let w = 0;
                  for (let cc = m.left_col; cc <= m.right_col; cc++) {
                    w += cwMap.get(cc) ?? DEFAULT_COL_PX;
                  }
                  width = w;
                  // Sum heights of all rows the merge spans — this is the
                  // visual headroom available to the wrapped text inside
                  // the merged cell.
                  let h = 0;
                  for (let rr = m.top_row; rr <= m.bottom_row; rr++) {
                    h += rhMap.get(rr) ?? DEFAULT_ROW_PX;
                  }
                  mergedAreaPx = h;
                }
                const maxWidth = width - 8; // 4px padding each side
                const bold = c.format?.bold ? "bold " : "";
                const italic = c.format?.italic ? "italic " : "";
                const family = c.format?.font_family ?? "宋体";
                ctx.font = `${italic}${bold}${fontSize}px "${family}", -apple-system, sans-serif`;
                // Merge-aware wrap MUST mirror what the canvas does: in a merged
                // cell, wrap mode flattens `\n` separators (from Merge Content)
                // to spaces and re-wraps. Measuring the raw text would count
                // each `\n` paragraph as its own line — overcounting heights
                // and growing the row when the canvas would actually fit it.
                const measureText = m ? text.replace(/\n+/g, " ") : text;
                const lines = wrapTextLines(measureText, maxWidth, (s) => ctx.measureText(s).width);
                const lineH = fontSize * 1.2;
                const contentPx = Math.ceil(lines.length * lineH) + 4;
                if (mergedAreaPx != null) {
                  // Wrapped content fits inside the merge's existing visual
                  // height → row stays put. Otherwise grow the TOP row of
                  // the merge by the overflow amount so the merge as a whole
                  // becomes tall enough.
                  if (contentPx > mergedAreaPx && c.row === m!.top_row) {
                    const topRowCur = rhMap.get(m!.top_row) ?? DEFAULT_ROW_PX;
                    const overflow = contentPx - mergedAreaPx;
                    cellNeeded = Math.max(cellNeeded, topRowCur + overflow);
                  }
                  // If this cell isn't the merge's top row, ignore it for
                  // row-grow (only the top row's height drives the merge).
                } else {
                  cellNeeded = Math.max(cellNeeded, contentPx);
                }
              }
              if (cellNeeded > needed) needed = cellNeeded;
            }
            const cur = rhMap.get(r) ?? DEFAULT_ROW_PX;
            if (needed !== cur) {
              rowHeightChanges.push({ row: r, prev: cur, next: needed });
              void upsertRowHeight({ row_index: r, height_px: needed });
            }
          }
        }
      }
      // A number-format change (named format OR custom pattern, %, dec±) can
      // widen the rendered text (e.g. "2345678" → "2,345,678.00"). GROW the
      // affected columns so the content stays inside its own cell — never shrink
      // (matches rl_excel auto-fit-up behavior). We measure via the SAME helpers
      // the grid paints with (getCellDisplayText + buildCellFontString) so the
      // width matches exactly what the user sees — a font-family mismatch here
      // (the grid renders in 宋体, wider than a Western UI font) silently sized
      // columns for a narrower string than was drawn, so they never grew.
      if (patch.number_format != null || patch.number_format_pattern != null) {
        const ctx = getMeasureCtx();
        if (ctx) {
          const r1 = Math.min(selection.anchor.row, selection.focus.row);
          const r2 = Math.max(selection.anchor.row, selection.focus.row);
          const c1 = Math.min(selection.anchor.col, selection.focus.col);
          const c2 = Math.max(selection.anchor.col, selection.focus.col);
          const cwMap = new Map(colWidthRows.map((cw) => [cw.col_index, cw.width_px]));
          for (let c = c1; c <= c2; c++) {
            let needed = 0;
            for (const cell of cells) {
              if (cell.col !== c || cell.row < r1 || cell.row > r2) continue;
              const value = cell.computed_value ?? cell.value;
              if (value == null || value === "") continue;
              const display = getCellDisplayText(value, cell.data_type, next);
              ctx.font = buildCellFontString(cell.format);
              const w = Math.ceil(ctx.measureText(display).width) + CELL_X_PADDING + 1;
              if (w > needed) needed = w;
            }
            const cur = cwMap.get(c) ?? DEFAULT_COL_PX;
            if (needed > cur) void upsertColumnWidth({ col_index: c, width_px: needed });
          }
        }
      }
      undoRedo.push({
        do: () => {
          void formatCells({ range, format: next });
          for (const ch of rowHeightChanges) {
            void upsertRowHeight({ row_index: ch.row, height_px: ch.next });
          }
        },
        undo: () => {
          void formatCells({ range, format: prev });
          // Restore the prior row heights so undo of a font-size change also
          // un-does the autofit grow/shrink.
          for (const ch of rowHeightChanges) {
            void upsertRowHeight({ row_index: ch.row, height_px: ch.prev });
          }
        },
      });
    },
    [activeSheetId, selection, activeFormat, activeCellData, formatCells, undoRedo, rowHeightRows, upsertRowHeight, colWidthRows, upsertColumnWidth, cells, routeFormatToEditor],
  );

  // ── Global keyboard shortcuts (Excel-parity) ─────────────────────────────
  // Cmd/Ctrl + Z/Y      → undo / redo
  // Cmd/Ctrl + B/I/U    → toggle bold / italic / underline on the selection
  // Delete / Backspace  → clear value of all cells in the active selection
  // Suppressed when an input/textarea/contentEditable has focus.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const tag = target?.tagName?.toLowerCase();
      const isField =
        tag === "input" || tag === "textarea" || target?.isContentEditable;
      if (isField) return;
      if (docMode === "read") return; // read mode — no clear/format/undo shortcuts
      const meta = e.metaKey || e.ctrlKey;
      const k = e.key.toLowerCase();

      if (meta && k === "z" && !e.shiftKey) { e.preventDefault(); undoRedo.undo(); return; }
      if (meta && (k === "y" || (k === "z" && e.shiftKey))) { e.preventDefault(); undoRedo.redo(); return; }
      if (meta && k === "b") { e.preventDefault(); applyFormat({ bold: !activeFormat?.bold }); return; }
      if (meta && k === "i") { e.preventDefault(); applyFormat({ italic: !activeFormat?.italic }); return; }
      if (meta && k === "u") { e.preventDefault(); applyFormat({ underline: !activeFormat?.underline }); return; }
      // Cmd/Ctrl+A → select the whole sheet (A1 .. last row/col). Excel parity.
      if (meta && k === "a" && !e.shiftKey) {
        e.preventDefault();
        setSelection({
          anchor: { row: 1, col: 1 },
          focus: { row: GRID_ROWS, col: GRID_COLS },
        });
        return;
      }

      if ((e.key === "Delete" || e.key === "Backspace") && !meta) {
        e.preventDefault();
        const r1 = Math.min(selection.anchor.row, selection.focus.row);
        const r2 = Math.max(selection.anchor.row, selection.focus.row);
        const c1 = Math.min(selection.anchor.col, selection.focus.col);
        const c2 = Math.max(selection.anchor.col, selection.focus.col);

        // Pivot-table delete: if the selection overlaps ANY pivot's footprint
        // (anchor + 12×6 cells — same bound box used elsewhere for click-to-
        // edit), delete that pivot via the existing endpoint and bail out
        // BEFORE clearing cell values. Excel parity: pressing Delete on a
        // pivot removes it entirely.
        const pivotsToDelete = pivotTables.filter((p) => {
          const pr1 = p.anchor_row;
          const pr2 = p.anchor_row + 12;
          const pc1 = p.anchor_col;
          const pc2 = p.anchor_col + 6;
          // Overlap test: not (selection entirely above/below/left/right of pivot box)
          return !(r2 < pr1 || r1 >= pr2 || c2 < pc1 || c1 >= pc2);
        });
        if (pivotsToDelete.length > 0) {
          // Fire DELETE for each overlapping pivot. Using mutationFetcher
          // (instead of raw fetch) so auth headers and error handling are
          // consistent with the rest of the app.  SWR list invalidation
          // handled via `pivotsMutate` (the same `mutate` that
          // `useDeletePivotTable.onSuccess` uses internally).
          Promise.all(
            pivotsToDelete.map((p) =>
              mutationFetcher(`/api/sheets/pivot-tables/${p.id}`, {
                arg: { method: "DELETE" },
              }).catch(() => undefined),
            ),
          ).then(() => {
            void pivotsMutate();
          });
          // Close the panel if it was open for any of the deleted pivots.
          handlePivotBuilderClose();
          return;
        }

        // Clear only the populated cells in the selection — clearing the whole
        // rectangle would exceed the backend's range cap on a Cmd+A select-all.
        const updates = clearUpdatesForRange(r1, r2, c1, c2);
        if (updates.length > 0) void patchWithUndo(updates);
        // Also drop any checkboxes in the range — clearing values alone leaves
        // the checkbox controls rendered (WPS removes them on Delete).
        void deleteCheckboxesInRange(r1, r2, c1, c2);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
    // Union of deps from both branches:
    //   • docMode (HEAD)  — read-mode guard at top of handler
    //   • pivotTables / pivotsMutate / handlePivotBuilderClose (main-sheets)
    //     — pivot-delete on Delete/Backspace
  }, [undoRedo, applyFormat, activeFormat, selection, patchWithUndo, docMode, pivotTables, pivotsMutate, handlePivotBuilderClose, deleteCheckboxesInRange, clearUpdatesForRange, setSelection]);

  // ── Batch 1: Undo / Redo / Paste / Clear formatting / Font family ────────
  // Multi-cell paste — ported from rl_ms_excel/services/clipboardService.ts.
  // Reads the clipboard via readClipboardMatrix (internal-first, then TSV
  // from text/plain) and writes EVERY destination cell in a single
  // patchWithUndo call so the whole paste is one undo step.
  const handlePaste = useCallback(async (target?: HeaderActionTarget) => {
    if (activeSheetId == null) return;
    try {
      const matrix = await readClipboardMatrix();
      if (!matrix || matrix.rows === 0 || matrix.cols === 0) return;

      let baseRow: number, baseCol: number;
      if (target) {
        baseRow = target.kind === "col" ? 1 : target.row;
        baseCol = target.kind === "col" ? target.col : 1;
      } else {
        baseRow = Math.min(selection.anchor.row, selection.focus.row);
        baseCol = Math.min(selection.anchor.col, selection.focus.col);
      }
      const updates: {
        row: number;
        col: number;
        value?: string;
        formula: string | null;
        format_id?: number | null;
        clear_format?: boolean;
      }[] = [];
      for (let r = 0; r < matrix.rows; r++) {
        for (let c = 0; c < matrix.cols; c++) {
          const cell = matrix.grid[r]?.[c] ?? { value: "", formula: null };
          // A pasted string that starts with "=" is a formula — even when it
          // arrives as plain text (external clipboard, or an internal cell with
          // no carried formula). Detect it so it EVALUATES instead of being
          // stored as the literal "=..." text. Mirrors the typed-commit path.
          const looksLikeFormula =
            typeof cell.value === "string" && cell.value.trimStart().startsWith("=");
          const formula = matrix.isInternal
            ? cell.formula
            : looksLikeFormula
              ? cell.value
              : null;
          // For an external formula paste, omit `value` so the engine derives
          // the display from the formula (sending the literal "=..." as value
          // would otherwise show the formula text instead of its result).
          const omitValue = !matrix.isInternal && formula != null;
          updates.push({
            row: baseRow + r,
            col: baseCol + c,
            ...(omitValue ? {} : { value: cell.value }),
            formula,
            // Re-point the destination at the source cell's format record so
            // pasted cells keep their formatting (preserves colors, borders,
            // number formats, fonts — fixes "formatting lost on paste").
            ...(matrix.isInternal && cell.format_id != null
              ? { format_id: cell.format_id }
              : {}),
          });
        }
      }
      // Destination rectangle (used to avoid re-clearing cells we just wrote).
      const destR2 = baseRow + matrix.rows - 1;
      const destC2 = baseCol + matrix.cols - 1;

      // Pasting onto the exact original copied/cut top-left is a no-op move:
      // suppress the misleading "N cells pasted" toast (and skip the cut-clear).
      const ontoSelf =
        clipboardRange != null &&
        baseRow === clipboardRange.r1 &&
        baseCol === clipboardRange.c1;

      // A CUT means MOVE: after writing the destination, clear the source cells
      // that aren't overwritten by the paste — folded into the same undo step.
      if (cutSource && !ontoSelf) {
        for (let r = cutSource.r1; r <= cutSource.r2; r++) {
          for (let c = cutSource.c1; c <= cutSource.c2; c++) {
            const insideDest =
              r >= baseRow && r <= destR2 && c >= baseCol && c <= destC2;
            // Cut = MOVE: vacated source cells lose their value AND formatting.
            if (!insideDest)
              updates.push({ row: r, col: c, value: "", formula: null, clear_format: true });
          }
        }
      }

      if (updates.length > 0) {
        await patchWithUndo(updates);
        if (!ontoSelf) {
          // Count ONLY the cells actually pasted (the clipboard rectangle).
          // `updates` can also include cut-source clears (a CUT = move), which
          // must not inflate the "N cells pasted" count.
          const pastedCount = matrix.rows * matrix.cols;
          showClipboardToast(
            `${pastedCount} cell${pastedCount > 1 ? "s" : ""} pasted`,
          );
        }
      }

      // Propagate drop-down (data-validation) rules WITH the paste (WPS parity).
      // Without this, a pasted dropdown cell keeps its text but loses the rule,
      // so it renders as plain text instead of its colored chip. Internal paste
      // only — TSV from an external app carries no validation. These run outside
      // patchWithUndo (same as the fill-handle path).
      if (matrix.isInternal && clipboardRange) {
        const dvBase = `/api/sheets/sheets/${activeSheetId}/data-validations`;
        const dvOps: Promise<unknown>[] = [];
        for (let r = 0; r < matrix.rows; r++) {
          for (let c = 0; c < matrix.cols; c++) {
            const destRow = baseRow + r;
            const destCol = baseCol + c;
            const srcDv = dataValidationRules.find(
              (d) => d.row === clipboardRange.r1 + r && d.col === clipboardRange.c1 + c,
            );
            if (srcDv) {
              dvOps.push(
                mutationFetcher(dvBase, {
                  arg: {
                    method: "POST",
                    body: {
                      sheet_id: activeSheetId,
                      row: destRow,
                      col: destCol,
                      options: srcDv.options,
                      rule_type: srcDv.rule_type,
                      source: "manual",
                      multi_choice: srcDv.multi_choice,
                      option_color: srcDv.option_color,
                      option_colors: srcDv.option_colors ?? [],
                    },
                  },
                }).catch(() => undefined),
              );
            } else if (
              dataValidationRules.some((d) => d.row === destRow && d.col === destCol)
            ) {
              // Source cell has no rule → paste replaces, so clear any rule the
              // destination cell already had.
              dvOps.push(
                mutationFetcher(`${dvBase}/cell?row=${destRow}&col=${destCol}`, {
                  arg: { method: "DELETE" },
                }).catch(() => undefined),
              );
            }
          }
        }
        // CUT = MOVE: remove the rule from vacated source cells (those not
        // overwritten by the destination rectangle).
        if (cutSource && !ontoSelf) {
          for (let r = cutSource.r1; r <= cutSource.r2; r++) {
            for (let c = cutSource.c1; c <= cutSource.c2; c++) {
              const insideDest =
                r >= baseRow && r <= destR2 && c >= baseCol && c <= destC2;
              if (insideDest) continue;
              if (dataValidationRules.some((d) => d.row === r && d.col === c)) {
                dvOps.push(
                  mutationFetcher(`${dvBase}/cell?row=${r}&col=${c}`, {
                    arg: { method: "DELETE" },
                  }).catch(() => undefined),
                );
              }
            }
          }
        }
        if (dvOps.length > 0) {
          await Promise.all(dvOps);
          void swrMutate(dvBase);
        }
      }

      // A paste consumes a cut — clear the marching-ants outline + pending cut.
      setClipboardRange(null);
      setClipboardSheetId(null);
      setCutSource(null);
    } catch (err) {
      console.warn("Paste failed:", err);
    }
  }, [activeSheetId, selection, patchWithUndo, showClipboardToast, clipboardRange, cutSource, dataValidationRules, swrMutate]);

  const handleClearFormat = useCallback(() => {
    applyFormat(DEFAULT_FORMAT);
  }, [applyFormat]);

  // ── Wrap dropdown: Overflow / Wrap / Truncate ────────────────────────────
  // Applies the text-overflow mode to the selection (keeping the legacy `wrap`
  // boolean in sync) AND re-fits each affected row's height. Wrap grows the
  // row to fit the wrapped content (fixes the "layout breaks" bug); switching
  // back to Overflow/Truncate shrinks the row to its font-fit height.
  // Rows are derived from real cells so a full-column/row selection doesn't
  // iterate millions of empty rows.
  const handleOverflowMode = useCallback(
    (mode: TextOverflowMode) => {
      // Row-height auto-fit + undo tracking live inside applyFormat (it grows
      // on wrap and shrinks back on un-wrap, all captured in one undo entry).
      applyFormat({ text_overflow: mode, wrap: mode === "wrap" } as CellFormatCreate);
    },
    [applyFormat],
  );

  const handleFontFamily = useCallback(
    (font: string) => {
      applyFormat({ font_family: font } as CellFormatCreate);
    },
    [applyFormat],
  );

  // ── Batch 2: Font size + A+ / A- ─────────────────────────────────────────
  const FONT_SIZE_PRESETS = useMemo(
    () => [6, 7, 8, 9, 10, 11, 12, 14, 16, 18, 20, 22, 24, 26, 28, 36, 48, 72],
    [],
  );

  const handleFontSize = useCallback(
    (size: number) => {
      applyFormat({ font_size: size } as CellFormatCreate);
    },
    [applyFormat],
  );

  const handleFontSizeIncrease = useCallback(() => {
    const current = activeFormat?.font_size ?? 11;
    const next =
      FONT_SIZE_PRESETS.find((s) => s > current) ??
      FONT_SIZE_PRESETS[FONT_SIZE_PRESETS.length - 1];
    applyFormat({ font_size: next } as CellFormatCreate);
  }, [activeFormat, applyFormat, FONT_SIZE_PRESETS]);

  const handleFontSizeDecrease = useCallback(() => {
    const current = activeFormat?.font_size ?? 11;
    const smaller = [...FONT_SIZE_PRESETS].reverse().find((s) => s < current);
    const next = smaller ?? FONT_SIZE_PRESETS[0];
    applyFormat({ font_size: next } as CellFormatCreate);
  }, [activeFormat, applyFormat, FONT_SIZE_PRESETS]);

  // ── Batch 4: Format modal + Row Height + Column Width + VAlign ───────────
  const handleOpenFormatCells = useCallback(() => {
    setFormatCellsOpen(true);
  }, []);


  const handleRowHeight = useCallback(() => {
    if (activeSheetId == null) return;
    setPromptModal({
      title: "Row height in pixels:",
      defaultValue: "21",
      onSubmit: (value) => {
        const height_px = Number(value);
        if (!Number.isFinite(height_px) || height_px <= 0) return;
        void (async () => {
          const minRow = Math.min(selection.anchor.row, selection.focus.row);
          const maxRow = Math.max(selection.anchor.row, selection.focus.row);
          const rhMap = new Map(rowHeightRows.map((r) => [r.row_index, r.height_px]));
          const prevSizes: { row_index: number; height_px: number }[] = [];
          for (let r = minRow; r <= maxRow; r++) {
            prevSizes.push({ row_index: r, height_px: rhMap.get(r) ?? DEFAULT_ROW_PX });
            await upsertRowHeight({ row_index: r, height_px });
          }
          const newSizes = prevSizes.map((p) => ({ row_index: p.row_index, height_px }));
          undoRedo.push({
            do: () => { newSizes.forEach((s) => { void upsertRowHeight(s); }); },
            undo: () => { prevSizes.forEach((s) => { void upsertRowHeight(s); }); },
          });
        })();
      },
    });
  }, [activeSheetId, selection, rowHeightRows, upsertRowHeight, undoRedo]);

  const handleColumnWidth = useCallback(() => {
    if (activeSheetId == null) return;
    setPromptModal({
      title: "Column width in pixels:",
      defaultValue: "80",
      onSubmit: (value) => {
        const width_px = Number(value);
        if (!Number.isFinite(width_px) || width_px <= 0) return;
        void (async () => {
          const minCol = Math.min(selection.anchor.col, selection.focus.col);
          const maxCol = Math.max(selection.anchor.col, selection.focus.col);
          const cwMap = new Map(colWidthRows.map((c) => [c.col_index, c.width_px]));
          const prevSizes: { col_index: number; width_px: number }[] = [];
          for (let c = minCol; c <= maxCol; c++) {
            prevSizes.push({ col_index: c, width_px: cwMap.get(c) ?? DEFAULT_COL_PX });
            await upsertColumnWidth({ col_index: c, width_px });
          }
          const newSizes = prevSizes.map((p) => ({ col_index: p.col_index, width_px }));
          undoRedo.push({
            do: () => { newSizes.forEach((s) => { void upsertColumnWidth(s); }); },
            undo: () => { prevSizes.forEach((s) => { void upsertColumnWidth(s); }); },
          });
        })();
      },
    });
  }, [activeSheetId, selection, colWidthRows, upsertColumnWidth, undoRedo]);

  const handleVAlign = useCallback(
    (align: "top" | "middle" | "bottom") => {
      applyFormat({ v_align: align } as CellFormatCreate);
    },
    [applyFormat],
  );

  // ── Batch 5: % + Decrease/Increase decimal ───────────────────────────────
  // Percent Style → multiply-by-100 + "%" suffix, default 2 decimals
  // (rl_excel parity). Decimal places live encoded in the pattern.
  const handlePercent = useCallback(() => {
    applyFormat({
      number_format: "percentage" as CellFormatCreate["number_format"],
      number_format_pattern: "0.00%",
    } as CellFormatCreate);
  }, [applyFormat]);

  // Suffix-aware decimal adjust (rl_excel's adjustDecimalPlaces): bump a single
  // integer count, preserving percent/grouping style. Decimals always land
  // BEFORE the "%" suffix. From a General cell, infer the starting count from
  // the active value.
  const adjustDecimals = useCallback(
    (delta: number) => {
      const pattern = activeFormat?.number_format_pattern ?? "";
      const nf = activeFormat?.number_format ?? null;
      const percent = nf === "percentage" || pattern.includes("%");
      // WPS parity: the Home ▸ +.0 / -.0 buttons only act on cells that
      // already carry a percent format. A plain number with no format (or
      // General / Number / Currency / …) is left untouched — matching the
      // reference, which restricts decimal tweaks to the percent pattern.
      if (!percent) return;
      const grouping = pattern.includes(",");
      const current = pattern
        ? parseNumberPattern(pattern).decimals
        : decimalsOfValue(activeCellData?.value);
      const decimals = Math.max(0, Math.min(MAX_DECIMALS, current + delta));
      applyFormat({
        number_format: numberFormatKeyFor({
          percent,
        }) as CellFormatCreate["number_format"],
        number_format_pattern: buildNumberPattern({ percent, grouping, decimals }),
      } as CellFormatCreate);
    },
    [activeFormat, activeCellData, applyFormat],
  );

  const handleDecreaseDecimal = useCallback(() => adjustDecimals(-1), [adjustDecimals]);
  const handleIncreaseDecimal = useCallback(() => adjustDecimals(1), [adjustDecimals]);

  const handleAutoSum = useCallback(
    (op: "sum" | "average" | "count" | "max" | "min" = "sum") => {
      if (activeSheetId == null || docMode === "read") return;
      const fn = op.toUpperCase();
      const r1 = Math.min(selection.anchor.row, selection.focus.row);
      const r2 = Math.max(selection.anchor.row, selection.focus.row);
      const c1 = Math.min(selection.anchor.col, selection.focus.col);
      const c2 = Math.max(selection.anchor.col, selection.focus.col);
      const isMulti = r1 !== r2 || c1 !== c2;

      // WPS/Excel parity: AutoSum drops you into the cell EDITOR with the
      // formula shown — it does NOT auto-commit a result. The user confirms
      // with Enter or edits the arguments first. (Was: wrote a committed
      // `=SUM(range)` below the selection, so picking an option flashed the
      // answer with no chance to enter values.)
      if (isMulti) {
        // Sum the selected range into the cell directly below it.
        selectCell({ row: r2 + 1, col: c1 });
        enterEdit(`=${fn}(${selectionToA1(selection)})`);
        return;
      }

      // Single cell: guess the contiguous numeric run directly above (then to
      // the left). If found, pre-fill the closed formula ready to confirm;
      // otherwise leave the parens open so the user can type the range/values.
      const { row, col } = selection.anchor;
      const isNum = (r: number, cc: number): boolean => {
        const cell = cells.find((x) => x.row === r && x.col === cc);
        if (!cell) return false;
        const v = cell.computed_value ?? cell.value;
        return v != null && v !== "" && !Number.isNaN(Number(v));
      };
      let arg = "";
      if (row > 1 && isNum(row - 1, col)) {
        let top = row - 1;
        while (top > 1 && isNum(top - 1, col)) top--;
        arg = `${cellRefToA1({ row: top, col })}:${cellRefToA1({ row: row - 1, col })}`;
      } else if (col > 1 && isNum(row, col - 1)) {
        let left = col - 1;
        while (left > 1 && isNum(row, left - 1)) left--;
        arg = `${cellRefToA1({ row, col: left })}:${cellRefToA1({ row, col: col - 1 })}`;
      }
      enterEdit(arg ? `=${fn}(${arg})` : `=${fn}(`);
    },
    [activeSheetId, docMode, selection, cells, selectCell, enterEdit],
  );

  // WPS requires the active cell to sit on a data range before filtering.
  // Invalid when the sheet has no data at all, or a single isolated empty
  // cell is selected away from any data region.
  const filterRangeValid = useCallback(() => {
    const a = selection.anchor;
    const f = selection.focus;
    const region = expandToDataRegion(cells, a.row, a.col);
    const single = a.row === f.row && a.col === f.col;
    const inRegion =
      region != null &&
      a.row >= region.startRow &&
      a.row <= region.endRow &&
      a.col >= region.startCol &&
      a.col <= region.endCol;
    return region != null && (!single || inRegion);
  }, [selection, cells]);

  const handleOpenFilter = useCallback(() => {
    if (!filterRangeValid()) {
      setFilterAlertOpen(true);
      return;
    }
    setFilterOpen(true);
  }, [filterRangeValid]);

  // AutoFilter (header popover) — same data-range guard.
  const handleToggleFilter = useCallback(() => {
    if (!filterRangeValid()) {
      setFilterAlertOpen(true);
      return;
    }
    const anchorEl = document.activeElement as HTMLElement | null;
    const rect =
      anchorEl?.getBoundingClientRect() ??
      new DOMRect(window.innerWidth / 2 - 180, 120, 0, 0);
    setHeaderFilter({ columnIdx: selection.anchor.col, rect });
  }, [filterRangeValid, selection]);

  // ── AutoFilter mode (ribbon funnel "Filter" item) ────────────────────────
  // Toggle the filter on/off for the current data region. Turning off clears
  // every applied column condition. Invalid selection → "Select a range" alert.
  // Captures the full filter state pre-change so Cmd+Z restores the prior
  // range + every applied column filter as one undo step.
  const handleFilterMode = useCallback(() => {
    // Snapshot the FULL filter state so one Cmd+Z restores it atomically
    // (range + per-column conditions + include-blanks), matching Excel where
    // toggling AutoFilter is a single undoable step. The snapshot lives on
    // the server so reload + cross-tab undo work too.

    if (filterRange) {
      const prior = captureFullFilterState();
      void clearFilterStateOnServer();
      undoRedo.push({
        do: () => { void clearFilterStateOnServer(); },
        undo: () => applyFullFilterState(prior),
      });
      return;
    }
    // Same guard as the funnel: an empty sheet OR an isolated empty cell away
    // from any data → "Select a range with data" alert (no filter applied).
    if (!filterRangeValid()) {
      setFilterAlertOpen(true);
      return;
    }
    const a = selection.anchor;
    const f = selection.focus;
    const single = a.row === f.row && a.col === f.col;
    // Multi-cell selection: the selection IS the filter range — header row is
    // the selection's first row, with a dropdown on each selected column.
    // Single cell: auto-expand to the surrounding data region (Excel parity).
    let region: DataRegion | null;
    if (single) {
      region = expandToDataRegion(cells, a.row, a.col);
    } else {
      region = {
        startRow: Math.min(a.row, f.row),
        endRow: Math.max(a.row, f.row),
        startCol: Math.min(a.col, f.col),
        endCol: Math.max(a.col, f.col),
      };
    }
    if (region == null) {
      setFilterAlertOpen(true);
      return;
    }
    const prior = captureFullFilterState();
    const next = {
      start_row: region.startRow,
      end_row: region.endRow,
      start_col: region.startCol,
      end_col: region.endCol,
      include_blank_rows: false,
    };
    void putFilterRange(next);
    undoRedo.push({
      do: () => { void putFilterRange(next); },
      undo: () => applyFullFilterState(prior),
    });
  }, [
    filterRange,
    cells,
    selection,
    filterRangeValid,
    clearFilterStateOnServer,
    putFilterRange,
    captureFullFilterState,
    applyFullFilterState,
    undoRedo,
  ]);

  const handleClearAllFilters = useCallback(() => {
    // Per-column clears — leave the range itself intact so the funnel chevrons
    // stay visible (user can re-pick values without re-defining the range).
    const prior = captureFullFilterState();
    const targets = Array.from(filteredColumns);
    if (targets.length === 0) return;
    const clearAll = () => {
      for (const colIdx of targets) {
        void clearColumnFilterOnServer({ colIdx });
      }
    };
    clearAll();
    undoRedo.push({
      do: clearAll,
      undo: () => applyFullFilterState(prior),
    });
  }, [
    filteredColumns,
    clearColumnFilterOnServer,
    captureFullFilterState,
    applyFullFilterState,
    undoRedo,
  ]);

  // Reapply is reactive — refresh the SWR cache so the GET re-fires and any
  // server-side recomputation (or another tab's changes) gets picked up.
  const handleReapplyFilters = useCallback(() => {
    void refreshFilterState();
  }, [refreshFilterState]);

  // ON  → extend the filter range down to the LAST row that holds data in any
  //        filter column (pulls in data sitting below blank rows).
  // OFF → contract back to the contiguous region from the header (stops at the
  //        first blank row, per expandToDataRegion).
  const handleToggleIncludeBlankRows = useCallback(() => {
    if (!filterRange) return;
    const next = !includeBlankRows;
    let endRow = filterRange.endRow;
    if (next) {
      for (const c of cells) {
        if (c.col < filterRange.startCol || c.col > filterRange.endCol) continue;
        const v = c.computed_value ?? c.value;
        if (v == null || v === "") continue;
        if (c.row > endRow) endRow = c.row;
      }
    } else {
      const region = expandToDataRegion(cells, filterRange.startRow, filterRange.startCol);
      if (region) endRow = region.endRow;
    }
    const prior = captureFullFilterState();
    const nextRange = {
      start_row: filterRange.startRow,
      end_row: endRow,
      start_col: filterRange.startCol,
      end_col: filterRange.endCol,
      include_blank_rows: next,
    };
    void putFilterRange(nextRange);
    undoRedo.push({
      do: () => { void putFilterRange(nextRange); },
      undo: () => applyFullFilterState(prior),
    });
  }, [
    includeBlankRows,
    filterRange,
    cells,
    putFilterRange,
    captureFullFilterState,
    applyFullFilterState,
    undoRedo,
  ]);

  // Open the per-column filter popover from a header dropdown triangle.
  const handleOpenColumnFilter = useCallback((col: number, rect: DOMRect) => {
    setHeaderFilter({ columnIdx: col, rect });
  }, []);

  // Ascending/Descending inside the filter popover — sorts the WHOLE filter
  // range by the clicked column (entire rows move, header row stays fixed),
  // matching Excel/rl_excel. Falls back to the column's data region if the
  // filter range isn't set.
  const handleFilterSort = useCallback(
    async (col: number, dir: "asc" | "desc") => {
      if (activeSheetId == null) return;
      // Excel parity: Ascending / Descending in the popover sorts the WHOLE
      // data block — rows move as a unit so every column follows the sort
      // column. Steps:
      //   1. Prefer `filterRange` when it's multi-column (covers a real
      //      data block the user picked).
      //   2. Otherwise expand the data region from the first non-empty cell
      //      in `col` so we discover the natural multi-column block around it
      //      (a column-narrow filterRange would only move one column).
      //   3. Fall back to the narrow filterRange as a last resort.
      let range: { startRow: number; endRow: number; startCol: number; endCol: number } | null =
        null;
      if (filterRange && filterRange.startCol !== filterRange.endCol) {
        range = filterRange;
      }
      if (range == null) {
        let seedRow = 0;
        for (const c of cells) {
          if (c.col !== col) continue;
          const v = c.computed_value ?? c.value;
          if (v == null || v === "") continue;
          if (seedRow === 0 || c.row < seedRow) seedRow = c.row;
        }
        if (seedRow > 0) range = expandToDataRegion(cells, seedRow, col);
        if (range == null) range = expandToDataRegion(cells, 1, col);
      }
      if (range == null && filterRange) range = filterRange;
      if (range == null) return;
      const updates = buildSortUpdates(
        cells,
        range,
        [{ columnIdx: col, order: dir }],
        true,
      );
      if (updates.length > 0) await patchWithUndo(updates);
    },
    [activeSheetId, filterRange, cells, patchWithUndo],
  );

  // Custom Sort entry point. Resolves the range to sort:
  //   • no data near the cursor → "Select a range with data" alert (Filter parity)
  //   • single cell           → auto-expand to the surrounding data region
  //   • multi-cell w/ adjacent data → "Sort Reminder" (enlarge vs keep)
  //   • multi-cell, self-contained → sort the selection as-is
  // Open the Custom Sort dialog on a resolved range, and grow the on-grid
  // selection to cover it — so "Enlarge Selected Area" (and auto-expand) is
  // visible on the sheet, matching rl_excel / Excel.
  const openSortWithRange = useCallback(
    (r: RangeBounds) => {
      setSelection({
        anchor: { row: r.startRow, col: r.startCol },
        focus: { row: r.endRow, col: r.endCol },
      });
      setSortRange(r);
      setCustomSortOpen(true);
    },
    [setSelection],
  );

  const handleOpenSort = useCallback(() => {
    const rawSel: RangeBounds = {
      startRow: Math.min(selection.anchor.row, selection.focus.row),
      endRow: Math.max(selection.anchor.row, selection.focus.row),
      startCol: Math.min(selection.anchor.col, selection.focus.col),
      endCol: Math.max(selection.anchor.col, selection.focus.col),
    };
    // The sheet's used range (bounding box of filled cells). Selecting a whole
    // column/row spans to the grid's last line (~hundreds of empty rows); the
    // sort must clamp to real data so it never operates on those empty rows.
    let minR = Infinity, maxR = -Infinity, minC = Infinity, maxC = -Infinity;
    for (const c of cells) {
      const v = c.computed_value ?? c.value;
      const filled =
        (c.formula != null && c.formula.trim() !== "") ||
        (v != null && (typeof v !== "string" || v.trim() !== ""));
      if (!filled) continue;
      if (c.row < minR) minR = c.row;
      if (c.row > maxR) maxR = c.row;
      if (c.col < minC) minC = c.col;
      if (c.col > maxC) maxC = c.col;
    }
    if (maxR === -Infinity) {
      setFilterAlertOpen(true);
      return;
    }
    const clamp = (r: RangeBounds): RangeBounds | null => {
      const sR = Math.max(r.startRow, minR);
      const eR = Math.min(r.endRow, maxR);
      const sC = Math.max(r.startCol, minC);
      const eC = Math.min(r.endCol, maxC);
      return sR > eR || sC > eC ? null : { startRow: sR, endRow: eR, startCol: sC, endCol: eC };
    };

    const region = expandToDataRegion(cells, selection.anchor.row, selection.anchor.col);
    if (region == null) {
      setFilterAlertOpen(true);
      return;
    }
    const single = rawSel.startRow === rawSel.endRow && rawSel.startCol === rawSel.endCol;
    const sel = clamp(rawSel);
    // Single-cell parity with Filter: expandToDataRegion hops to the nearest
    // filled cell when the seed is empty, so a non-null region alone doesn't
    // prove the anchor sits on data. Require the anchor to be INSIDE the
    // resolved region; otherwise show the same "Select a range with data"
    // warning Filter shows. (WPS reference behaviour.)
    if (single) {
      const a = selection.anchor;
      const inRegion =
        a.row >= region.startRow &&
        a.row <= region.endRow &&
        a.col >= region.startCol &&
        a.col <= region.endCol;
      if (!inRegion) {
        setFilterAlertOpen(true);
        return;
      }
    }
    // Single cell (inside data), or a selection that doesn't overlap any data
    // → use the auto-detected data region.
    if (single || sel == null) {
      openSortWithRange(region);
      return;
    }
    const adjacent =
      region.startRow < sel.startRow ||
      region.endRow > sel.endRow ||
      region.startCol < sel.startCol ||
      region.endCol > sel.endCol;
    if (adjacent) {
      setSortReminderPair({ sel, region });
      setSortReminderOpen(true);
    } else {
      openSortWithRange(sel);
    }
  }, [selection, cells, openSortWithRange]);

  // When the user picks a function from any Formulas-ribbon category dropdown
  // (Financial / Logical / Text / …), drop the editor on the active cell and
  // seed it with `=<NAME>(`. Excel parity — the user is then dropped into
  // argument-typing mode and the FunctionSignatureTooltip lights up.
  const handleInsertFunction = useCallback(
    (name: string) => {
      const seed = `=${name}(`;
      if (editMode === "editing") {
        setEditValue(seed);
      } else {
        enterEdit(seed);
      }
    },
    [editMode, enterEdit, setEditValue],
  );

  const handleInsertChart = useCallback(() => {
    if (activeSheetId == null) return;
    const id = Date.now();
    const newChart = {
      id,
      sheet_id: activeSheetId,
      anchor_row: selection.anchor.row,
      anchor_col: Math.max(1, selection.anchor.col + 1),
      width_px: 320,
      height_px: 220,
      type: "bar" as const,
      subtype: null,
      title: "Chart",
      data_range: selectionToA1(selection),
      series_json: null,
    };
    setLocalCharts((prev) => [...prev, newChart]);
    undoRedo.push({
      do: () => setLocalCharts((prev) => [...prev, newChart]),
      undo: () => setLocalCharts((prev) => prev.filter((c) => c.id !== id)),
    });
  }, [activeSheetId, selection, undoRedo]);

  // ── Batch 7: Image / Freeze / Find / Print ───────────────────────────────
  const handleInsertImage = useCallback(() => {
    imageInputRef.current?.click();
  }, []);

  const handleImageFileChosen = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      e.target.value = ""; // allow re-selecting same file
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        const dataUrl = String(reader.result ?? "");
        if (!dataUrl) return;
        const img = new Image();
        img.onload = () => {
          const maxW = 300;
          const scale = img.width > maxW ? maxW / img.width : 1;
          const newImg: CellImage = {
            id: `img-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
            dataUrl,
            anchorRow: selection.anchor.row,
            anchorCol: selection.anchor.col,
            offsetX: 0,
            offsetY: 0,
            width: Math.round(img.width * scale),
            height: Math.round(img.height * scale),
          };
          setCellImages((prev) => [...prev, newImg]);
          undoRedo.push({
            do: () => setCellImages((prev) => [...prev, newImg]),
            undo: () => setCellImages((prev) => prev.filter((i) => i.id !== newImg.id)),
          });
        };
        img.src = dataUrl;
      };
      reader.readAsDataURL(file);
    },
    [selection.anchor.row, selection.anchor.col, undoRedo],
  );

  const handleImagePatch = useCallback(
    (id: string, patch: Partial<CellImage>) => {
      if (id.startsWith("srv:")) {
        setServerImageOverrides((prev) => ({
          ...prev,
          [id]: { ...(prev[id] ?? {}), ...patch },
        }));
      } else {
        setCellImages((prev) => prev.map((i) => (i.id === id ? { ...i, ...patch } : i)));
      }
    },
    [],
  );

  const handleImageDelete = useCallback(
    (id: string) => {
      if (id.startsWith("srv:")) {
        const dbId = parseInt(id.slice(4), 10);
        void mutationFetcher<{ deleted: boolean }>(
          `/api/sheets/images/${dbId}`,
          { arg: { method: "DELETE" } },
        ).then(() => refreshImages());
      } else {
        setCellImages((prev) => prev.filter((i) => i.id !== id));
      }
    },
    [refreshImages],
  );

  // Drag/resize end of an image overlay → push undo entry + persist server-side.
  const handleImageCommit = useCallback(
    (id: string, before: CellImage, after: CellImage) => {
      if (id.startsWith("srv:")) {
        const dbId = parseInt(id.slice(4), 10);
        const applyPatch = async (state: CellImage) => {
          await mutationFetcher(`/api/sheets/images/${dbId}`, {
            arg: {
              method: "PATCH",
              body: {
                anchor_row: state.anchorRow,
                anchor_col: state.anchorCol,
                offset_x_px: Math.round(state.offsetX),
                offset_y_px: Math.round(state.offsetY),
                width_px: Math.round(state.width),
                height_px: Math.round(state.height),
              },
            },
          });
          await swrMutate(
            (key: unknown) => typeof key === "string" && key.includes("/images"),
          );
          setServerImageOverrides((prev) => {
            const next = { ...prev };
            delete next[id];
            return next;
          });
        };
        undoRedo.push({
          do: () => { void applyPatch(after); },
          undo: () => { void applyPatch(before); },
        });
      } else {
        undoRedo.push({
          do: () => setCellImages((prev) => prev.map((i) => (i.id === id ? after : i))),
          undo: () => setCellImages((prev) => prev.map((i) => (i.id === id ? before : i))),
        });
      }
    },
    [undoRedo, swrMutate],
  );

  const handleImagePlaceInCell = useCallback(
    (id: string) => {
      if (id.startsWith("srv:")) {
        setServerImageOverrides((prev) => ({
          ...prev,
          [id]: { ...(prev[id] ?? {}), placedInCell: true, offsetX: 0, offsetY: 0 },
        }));
      } else {
        setCellImages((prev) =>
          prev.map((i) =>
            i.id === id ? { ...i, placedInCell: true, offsetX: 0, offsetY: 0 } : i,
          ),
        );
      }
    },
    [],
  );

  const handleImagePlaceAllInCells = useCallback(() => {
    setCellImages((prev) =>
      prev.map((i) => ({ ...i, placedInCell: true, offsetX: 0, offsetY: 0 })),
    );
    setServerImageOverrides((prev) => {
      const next = { ...prev };
      for (const im of persistedImagesRaw) {
        const key = `srv:${im.id}`;
        next[key] = { ...(next[key] ?? {}), placedInCell: true, offsetX: 0, offsetY: 0 };
      }
      return next;
    });
  }, [persistedImagesRaw]);

  // ── Fill-handle drag → extend the source into the dragged rectangle ──────
  // Dates advance by one day per cell along the drag axis (Excel/WPS); other
  // values copy. Formulas copy as-is.
  const handleFillRange = useCallback(
    async (source: CellRef, target: CellRef) => {
      if (activeSheetId == null) return;
      if (source.row === target.row && source.col === target.col) return;
      const srcCell = cells.find((c) => c.row === source.row && c.col === source.col);
      const srcValue = srcCell?.value;
      const srcFormula = srcCell?.formula;
      if (srcValue == null && srcFormula == null) return;

      // ── Merge-aware vertical fill ──────────────────────────────────────────
      // When the source cell is a MERGED block and the drag is vertical, each
      // step replicates the WHOLE merge block (same shape) and increments by ONE
      // PER BLOCK (not per row). E.g. merged A1:A2 = 5, drag down → A3:A4 = 6,
      // A5:A6 = 7. Backend (verified): merge keeps the anchor's value + drops
      // body, overlapping merge replaces, unmerge round-trips.
      const srcMerge = merges.find(
        (m) =>
          source.row >= m.top_row &&
          source.row <= m.bottom_row &&
          source.col >= m.left_col &&
          source.col <= m.right_col,
      );
      const fillVertical =
        Math.abs(target.row - source.row) >= Math.abs(target.col - source.col);
      if (srcMerge && fillVertical) {
        const H = srcMerge.bottom_row - srcMerge.top_row + 1;
        const left = srcMerge.left_col;
        const right = srcMerge.right_col;
        const top0 = srcMerge.top_row;
        const rangeA1 = (t: number, b: number) =>
          `${cellRefToA1({ row: t, col: left })}:${cellRefToA1({ row: b, col: right })}`;

        // New block tops (excluding the source block), with a per-block index k
        // for the +k increment. Snap: whole blocks only, none past the drag row.
        const blocks: { top: number; bottom: number; k: number }[] = [];
        if (target.row > srcMerge.bottom_row) {
          for (let t = srcMerge.bottom_row + 1; t <= target.row; t += H) {
            blocks.push({ top: t, bottom: t + H - 1, k: (t - top0) / H });
          }
        } else if (target.row < top0) {
          for (let b = top0 - 1; b >= target.row; b -= H) {
            const t = b - H + 1;
            blocks.push({ top: t, bottom: b, k: (t - top0) / H });
          }
        }
        if (blocks.length === 0) return;

        // Snapshot prior state (cells + merges) inside the affected blocks for a
        // single-step undo (NOT patchWithUndo — it would self-push a 2nd entry).
        const minTop = Math.min(...blocks.map((b) => b.top));
        const maxBottom = Math.max(...blocks.map((b) => b.bottom));
        const prevCells = cells
          .filter(
            (c) =>
              c.row >= minTop &&
              c.row <= maxBottom &&
              c.col >= left &&
              c.col <= right,
          )
          .map((c) => ({
            row: c.row,
            col: c.col,
            value: c.value == null ? "" : String(c.value),
            formula: c.formula ?? null,
            format_id: c.format_id ?? null,
          }));
        const prevMerges = merges.filter(
          (m) =>
            m.top_row <= maxBottom &&
            m.bottom_row >= minTop &&
            m.left_col <= right &&
            m.right_col >= left,
        );

        const anchorUpdates = blocks.map((b) => ({
          row: b.top,
          col: left,
          value: srcFormula ? null : fillValueAt(srcCell, srcValue, b.k),
          formula: srcFormula ?? null,
          // Carry the source block's format so each new block keeps the same
          // alignment/fill/etc. (e.g. Merge & Center stays centered).
          format_id: srcCell?.format_id ?? null,
        }));
        // Blank each new block's body cells (merge drops them, but be explicit
        // so a re-fill over old content starts clean).
        const bodyClears = blocks.flatMap((b) =>
          Array.from({ length: H }, (_, i) => b.top + i)
            .filter((r) => r !== b.top)
            .map((r) => ({ row: r, col: left, value: "", formula: null as string | null })),
        );

        const doIt = async () => {
          await patchCells({ updates: [...anchorUpdates, ...bodyClears] });
          for (const b of blocks) {
            await mergeCells({ range: rangeA1(b.top, b.bottom), kind: "merge_all" });
          }
        };
        const undoIt = async () => {
          for (const b of blocks) {
            await unmergeCells({ range: rangeA1(b.top, b.bottom) }).catch(() => undefined);
          }
          const restore = [
            ...blocks.flatMap((b) =>
              Array.from({ length: H }, (_, i) => ({
                row: b.top + i,
                col: left,
                value: "",
                formula: null as string | null,
              })),
            ),
            ...prevCells,
          ];
          await patchCells({ updates: restore });
          for (const m of prevMerges) {
            await mergeCells({
              range: rangeA1(m.top_row, m.bottom_row),
              kind: "merge_all",
            }).catch(() => undefined);
          }
        };
        await doIt();
        undoRedo.push({ do: () => void doIt(), undo: () => void undoIt() });
        return;
      }

      // ── Merge-aware HORIZONTAL fill (mirror of the vertical case) ──────────
      // Source is a merged block and the drag is horizontal → replicate the
      // WHOLE block sideways (W columns wide each), +1 per block, re-merging
      // each. Without this, a horizontal drag from a merged cell fell through to
      // the per-cell fill below and never replicated the merge (vertical worked,
      // horizontal didn't).
      if (srcMerge && !fillVertical) {
        const W = srcMerge.right_col - srcMerge.left_col + 1;
        const top = srcMerge.top_row;
        const bottom = srcMerge.bottom_row;
        const left0 = srcMerge.left_col;
        const rangeA1 = (l: number, r: number) =>
          `${cellRefToA1({ row: top, col: l })}:${cellRefToA1({ row: bottom, col: r })}`;

        const blocks: { left: number; right: number; k: number }[] = [];
        if (target.col > srcMerge.right_col) {
          for (let l = srcMerge.right_col + 1; l <= target.col; l += W) {
            blocks.push({ left: l, right: l + W - 1, k: (l - left0) / W });
          }
        } else if (target.col < left0) {
          for (let r = left0 - 1; r >= target.col; r -= W) {
            const l = r - W + 1;
            blocks.push({ left: l, right: r, k: (l - left0) / W });
          }
        }
        if (blocks.length === 0) return;

        const minLeft = Math.min(...blocks.map((b) => b.left));
        const maxRight = Math.max(...blocks.map((b) => b.right));
        const prevCells = cells
          .filter(
            (c) => c.row >= top && c.row <= bottom && c.col >= minLeft && c.col <= maxRight,
          )
          .map((c) => ({
            row: c.row,
            col: c.col,
            value: c.value == null ? "" : String(c.value),
            formula: c.formula ?? null,
            format_id: c.format_id ?? null,
          }));
        const prevMerges = merges.filter(
          (m) =>
            m.top_row <= bottom &&
            m.bottom_row >= top &&
            m.left_col <= maxRight &&
            m.right_col >= minLeft,
        );

        const anchorUpdates = blocks.map((b) => ({
          row: top,
          col: b.left,
          value: srcFormula ? null : fillValueAt(srcCell, srcValue, b.k),
          formula: srcFormula ?? null,
          format_id: srcCell?.format_id ?? null,
        }));
        // Blank every non-anchor cell of each new block (merge drops them, but be
        // explicit so a re-fill over old content starts clean).
        const blockBodyClears = (b: { left: number; right: number }) => {
          const out: { row: number; col: number; value: string; formula: string | null }[] = [];
          for (let r = top; r <= bottom; r++) {
            for (let c = b.left; c <= b.right; c++) {
              if (r === top && c === b.left) continue;
              out.push({ row: r, col: c, value: "", formula: null });
            }
          }
          return out;
        };
        const bodyClears = blocks.flatMap(blockBodyClears);

        const doIt = async () => {
          await patchCells({ updates: [...anchorUpdates, ...bodyClears] });
          for (const b of blocks) {
            await mergeCells({ range: rangeA1(b.left, b.right), kind: "merge_all" });
          }
        };
        const undoIt = async () => {
          for (const b of blocks) {
            await unmergeCells({ range: rangeA1(b.left, b.right) }).catch(() => undefined);
          }
          const restore = [
            ...blocks.flatMap((b) =>
              Array.from({ length: W }, (_, i) => ({
                row: top,
                col: b.left + i,
                value: "",
                formula: null as string | null,
              })),
            ),
            ...prevCells,
          ];
          await patchCells({ updates: restore });
          for (const m of prevMerges) {
            await mergeCells({
              range: `${cellRefToA1({ row: m.top_row, col: m.left_col })}:${cellRefToA1({ row: m.bottom_row, col: m.right_col })}`,
              kind: "merge_all",
            }).catch(() => undefined);
          }
        };
        await doIt();
        undoRedo.push({ do: () => void doIt(), undo: () => void undoIt() });
        return;
      }

      const r1 = Math.min(source.row, target.row);
      const r2 = Math.max(source.row, target.row);
      const c1 = Math.min(source.col, target.col);
      const c2 = Math.max(source.col, target.col);
      // Step along the dominant drag axis (vertical when taller than wide).
      const vertical = r2 - r1 >= c2 - c1;

      const updates: { row: number; col: number; value: string | null; formula: string | null }[] = [];
      for (let r = r1; r <= r2; r++) {
        for (let c = c1; c <= c2; c++) {
          if (r === source.row && c === source.col) continue;
          const step = vertical ? r - source.row : c - source.col;
          updates.push({
            row: r,
            col: c,
            value: srcFormula ? null : fillValueAt(srcCell, srcValue, step),
            formula: srcFormula ?? null,
          });
        }
      }
      if (updates.length > 0) {
        await patchWithUndo(updates);
      }

      // Propagate the source cell's drop-down (data-validation) rule to every
      // filled target so the dropdown — incl. its colored chips — extends with
      // the fill (WPS parity). Without this, filled cells keep the text value
      // but lose the dropdown, so they render as plain text.
      const srcDv = dataValidationRules.find(
        (d) => d.row === source.row && d.col === source.col,
      );
      if (srcDv && updates.length > 0) {
        await Promise.all(
          updates.map((u) =>
            mutationFetcher(`/api/sheets/sheets/${activeSheetId}/data-validations`, {
              arg: {
                method: "POST",
                body: {
                  sheet_id: activeSheetId,
                  row: u.row,
                  col: u.col,
                  options: srcDv.options,
                  rule_type: srcDv.rule_type,
                  source: "manual",
                  multi_choice: srcDv.multi_choice,
                  option_color: srcDv.option_color,
                  option_colors: srcDv.option_colors ?? [],
                },
              },
            }).catch(() => undefined),
          ),
        );
        void swrMutate(`/api/sheets/sheets/${activeSheetId}/data-validations`);
      }
    },
    [
      activeSheetId,
      cells,
      merges,
      patchWithUndo,
      patchCells,
      mergeCells,
      unmergeCells,
      undoRedo,
      dataValidationRules,
      swrMutate,
    ],
  );

  // Drag-the-selection-border move: relocate a range to a new top-left. Moves
  // value + formula + format_id (formats travel for free by re-pointing the
  // cell at the same CellFormat record) and clears the source — all in ONE
  // undoable patch. NOTE (v1): formula references are NOT rewritten and the
  // source's checkboxes are not migrated; values/formulas/formats move verbatim.
  const handleCellsMove = useCallback(
    (source: SelectionRange, destTopRow: number, destTopCol: number) => {
      if (activeSheetId == null) return;
      const sr1 = Math.min(source.anchor.row, source.focus.row);
      const sr2 = Math.max(source.anchor.row, source.focus.row);
      const sc1 = Math.min(source.anchor.col, source.focus.col);
      const sc2 = Math.max(source.anchor.col, source.focus.col);
      const dRow = destTopRow - sr1;
      const dCol = destTopCol - sc1;
      if (dRow === 0 && dCol === 0) return;

      // Final state per cell, keyed so a cell that is both cleared (source) and
      // written (destination, on overlap) keeps only the destination write.
      type MoveUpdate = { row: number; col: number; value: string | null; formula: string | null; format_id: number | null };
      const final = new Map<string, MoveUpdate>();
      const key = (r: number, c: number) => `${r}:${c}`;

      // 1. Clear every source cell.
      for (let r = sr1; r <= sr2; r++) {
        for (let c = sc1; c <= sc2; c++) {
          final.set(key(r, c), { row: r, col: c, value: "", formula: null, format_id: null });
        }
      }
      // 2. Write each source cell's content at its destination (overwrites the
      //    clear where destination overlaps source). Empty source cells write a
      //    blank so the destination is cleared too.
      for (let r = sr1; r <= sr2; r++) {
        for (let c = sc1; c <= sc2; c++) {
          const cur = cells.find((x) => x.row === r && x.col === c);
          final.set(key(r + dRow, c + dCol), {
            row: r + dRow,
            col: c + dCol,
            value: cur?.formula ? null : cur?.value == null ? "" : String(cur.value),
            formula: cur?.formula ?? null,
            format_id: cur?.format_id ?? null,
          });
        }
      }

      void patchWithUndo([...final.values()]);
      // Select the moved block at its new location (WPS keeps it selected).
      setSelection({
        anchor: { row: destTopRow, col: destTopCol },
        focus: { row: destTopRow + (sr2 - sr1), col: destTopCol + (sc2 - sc1) },
      });
    },
    [activeSheetId, cells, patchWithUndo, setSelection],
  );

  type FreezeAction = "panes" | "first-row" | "first-col" | "unfreeze";
  const handleFreezePanes = useCallback(
    (action: FreezeAction = "panes") => {
      const prevR = frozenRows;
      const prevC = frozenCols;
      let nextR = prevR;
      let nextC = prevC;
      switch (action) {
        case "panes": {
          nextR = Math.max(0, selection.anchor.row - 1);
          nextC = Math.max(0, selection.anchor.col - 1);
          break;
        }
        case "first-row":
          nextR = 1; nextC = 0; break;
        case "first-col":
          nextR = 0; nextC = 1; break;
        case "unfreeze":
          nextR = 0; nextC = 0; break;
      }
      if (nextR === prevR && nextC === prevC) return;
      setFrozenRows(nextR);
      setFrozenCols(nextC);
      if (activeSheetId != null) {
        void persistSheet({ freeze_rows: nextR, freeze_cols: nextC });
      }
      undoRedo.push({
        do: () => {
          setFrozenRows(nextR);
          setFrozenCols(nextC);
          if (activeSheetId != null) {
            void persistSheet({ freeze_rows: nextR, freeze_cols: nextC });
          }
        },
        undo: () => {
          setFrozenRows(prevR);
          setFrozenCols(prevC);
          if (activeSheetId != null) {
            void persistSheet({ freeze_rows: prevR, freeze_cols: prevC });
          }
        },
      });
    },
    [
      selection.anchor.row,
      selection.anchor.col,
      frozenRows,
      frozenCols,
      undoRedo,
      activeSheetId,
      persistSheet,
    ],
  );

  // Generic freeze-panes handler used by the View ribbon's dropdown. Sets
  // both axes at once (so a single click can change rows + cols atomically)
  // and pushes a single undo entry for the whole transition.
  const handleFreeze = useCallback(
    (nextR: number, nextC: number, nextClip = 0, nextClipRows = 0) => {
      const prevR = frozenRows;
      const prevC = frozenCols;
      const prevClip = clippedCols;
      const prevClipRows = clippedRows;
      if (
        nextR === prevR &&
        nextC === prevC &&
        nextClip === prevClip &&
        nextClipRows === prevClipRows
      )
        return;
      const apply = (r: number, c: number, clip: number, clipRows: number) => {
        setFrozenRows(r);
        setFrozenCols(c);
        setClippedCols(clip);
        setClippedRows(clipRows);
        if (activeSheetId != null) {
          // Persist clipped_* alongside freeze_* so the "Freeze First
          // Row/Column" layout (which collapses leading rows/cols to zero)
          // survives reloads. Without these, hydration would restore only the
          // freeze counts and the layout semantics would shift.
          void persistSheet({
            freeze_rows: r,
            freeze_cols: c,
            clipped_rows: clipRows,
            clipped_cols: clip,
          });
        }
      };
      apply(nextR, nextC, nextClip, nextClipRows);
      undoRedo.push({
        do: () => apply(nextR, nextC, nextClip, nextClipRows),
        undo: () => apply(prevR, prevC, prevClip, prevClipRows),
      });
    },
    [frozenRows, frozenCols, clippedCols, clippedRows, undoRedo, activeSheetId, persistSheet],
  );

  // "First Column" (WPS parity): freeze the leftmost VISIBLE column as the lone
  // frozen column, clipping the scrolled-off columns to its left. e.g. scrolled
  // so F is leftmost → F is frozen, A–E are clipped away (not brought back).
  // Implemented by clipping cols 1..L-1 to zero width and freezing 1..L (only L
  // has width), then resetting the scroll so the body starts just after L.
  // commit=false → preview only (tint the column that would freeze, on hover);
  // commit=true → apply the freeze. The leftmost visible column is computed
  // from the live horizontal scroll either way.
  const handleFreezeFirstColumn = useCallback(
    (commit: boolean) => {
      const scroller = document.querySelector<HTMLElement>("[data-cellgrid-scroller]");
      const scrollLeft = scroller?.scrollLeft ?? 0;
      const cwMap = new Map(colWidthRows.map((cw) => [cw.col_index, cw.width_px]));
      let acc = 0;
      let firstCol = 1;
      for (let c = 1; c <= 52; c++) {
        const w = cwMap.get(c) ?? DEFAULT_COL_PX;
        if (acc + w > scrollLeft) {
          firstCol = c; // column c straddles the viewport left edge
          break;
        }
        acc += w;
      }
      if (!commit) {
        // Tint cols 1..firstCol; the off-screen ones aren't visible, so only
        // the leftmost-visible column shows highlighted in the viewport.
        setFreezePreview({ rows: 0, cols: firstCol });
        return;
      }
      setFreezePreview(null);
      handleFreeze(0, firstCol, firstCol - 1);
      // The clipped columns just lost their width; reset horizontal scroll so
      // the scrollable body begins at the column right after the frozen one.
      if (scroller) scroller.scrollLeft = 0;
    },
    [colWidthRows, handleFreeze, setFreezePreview],
  );

  // "Top Row" (WPS parity): freeze the topmost VISIBLE row as the lone frozen
  // row, clipping the rows scrolled off above it. Mirrors handleFreezeFirstColumn
  // on the vertical axis (rows 1..R-1 → zero height, freeze rows 1..R, reset
  // vertical scroll so the body starts just below R).
  const handleFreezeFirstRow = useCallback(
    (commit: boolean) => {
      const scroller = document.querySelector<HTMLElement>("[data-cellgrid-scroller]");
      const scrollTop = scroller?.scrollTop ?? 0;
      const rhMap = new Map((rowHeightRows ?? []).map((rh) => [rh.row_index, rh.height_px]));
      let acc = 0;
      let firstRow = 1;
      for (let r = 1; r <= 1000; r++) {
        const h = rhMap.get(r) ?? DEFAULT_ROW_PX;
        if (acc + h > scrollTop) {
          firstRow = r; // row r straddles the viewport top edge
          break;
        }
        acc += h;
      }
      if (!commit) {
        setFreezePreview({ rows: firstRow, cols: 0 });
        return;
      }
      setFreezePreview(null);
      handleFreeze(firstRow, 0, 0, firstRow - 1);
      // The clipped rows just lost their height; reset vertical scroll so the
      // scrollable body begins at the row right after the frozen one.
      if (scroller) scroller.scrollTop = 0;
    },
    [rowHeightRows, handleFreeze, setFreezePreview],
  );

  const handleOpenFind = useCallback((tab?: "find" | "replace") => {
    // May be invoked directly as a click handler — only honour an explicit tab.
    setFindTab(tab === "replace" ? "replace" : "find");
    setFindOpen(true);
  }, []);

  const nameBoxRef = useRef<HTMLInputElement>(null);

  // Navigate to a cell/range typed into the Go To tab.
  const handleGoToRef = useCallback(
    (ref: string, targetSheetId?: number) => {
      const parsed = a1ToCellRef(ref);
      if (!parsed) return;
      const row = Math.min(Math.max(parsed.row, 1), 1000);
      const col = Math.min(Math.max(parsed.col, 1), 52);
      // Workbook-scope match on another sheet — switch first, then select once
      // the new sheet's grid has mounted (offsets/cells load on switch).
      if (targetSheetId != null && targetSheetId !== activeSheetId) {
        setActiveSheetId(targetSheetId);
        setTimeout(() => {
          selectCell({ row, col });
          scrollCellIntoView(row, col);
        }, 120);
        return;
      }
      selectCell({ row, col });
      scrollCellIntoView(row, col);
    },
    [selectCell, scrollCellIntoView, activeSheetId, setActiveSheetId],
  );

  const handlePrint = useCallback(() => {
    window.print();
  }, []);

  // ── Frequently-used Cmd/Ctrl shortcuts (clipboard / find / print / save) ──
  // Copy/Cut/Paste, Find, Replace, Print and Save. Undo/Redo and the B/I/U
  // formatting toggles are handled by the earlier global-shortcuts effect.
  // Suppressed while a cell is being edited or focus is in a text field, so
  // the browser's native editing clipboard keeps working there.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (!(e.metaKey || e.ctrlKey)) return;
      if (editMode === "editing") return;
      const target = e.target as HTMLElement | null;
      const tag = target?.tagName?.toLowerCase();
      if (tag === "input" || tag === "textarea" || target?.isContentEditable) return;

      const k = e.key.toLowerCase();
      switch (k) {
        case "c":
          e.preventDefault();
          void handleCopy();
          break;
        case "x":
          e.preventDefault();
          void handleCut();
          break;
        case "v":
          if (e.shiftKey || e.altKey) return; // Paste Special variants not yet supported
          e.preventDefault();
          void handlePaste();
          break;
        case "f":
          e.preventDefault();
          handleOpenFind("find");
          break;
        case "h":
          e.preventDefault();
          handleOpenFind("replace");
          break;
        case "p":
          e.preventDefault();
          handlePrint();
          break;
        case "s":
          // Cells persist on every edit — block the browser's Save dialog.
          e.preventDefault();
          break;
        default:
          break;
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [editMode, handleCopy, handleCut, handlePaste, handleOpenFind, handlePrint]);

  // Format painter: capture the active cell's format. Next click on a cell
  // applies that format and disarms the painter.
  const handleFormatPainter = useCallback(() => {
    if (paintFormat) {
      setPaintFormat(null);
      return;
    }
    const captured: CellFormatCreate = { ...(activeFormat ?? DEFAULT_FORMAT) };
    setPaintFormat(captured);
  }, [activeFormat, paintFormat]);

  // Sort by current column.
  //
  // WPS/Excel parity: a quick-sort reorders WHOLE ROWS of the surrounding
  // data region keyed on the active column — every sibling column moves with
  // its row so cross-column alignment is preserved. (The previous version
  // reordered only the active column's cells, which scrambled the table.)
  // When the user has a single cell / single column selected we expand to the
  // contiguous data region (Excel "Current Region"); a genuine multi-cell
  // marquee selection is sorted in place. The topmost row of the region is the
  // header and stays pinned.
  const handleSort = useCallback(
    async (direction: "asc" | "desc", target?: HeaderActionTarget) => {
      if (activeSheetId == null) return;
      const keyCol = target?.kind === "col" ? target.col : selection.anchor.col;

      const selStartRow = Math.min(selection.anchor.row, selection.focus.row);
      const selEndRow = Math.max(selection.anchor.row, selection.focus.row);
      const selStartCol = Math.min(selection.anchor.col, selection.focus.col);
      const selEndCol = Math.max(selection.anchor.col, selection.focus.col);
      const isPoint =
        target?.kind === "col" ||
        (selStartRow === selEndRow && selStartCol === selEndCol);

      let region: {
        startRow: number;
        endRow: number;
        startCol: number;
        endCol: number;
      } | null;
      if (isPoint) {
        const seedRow = target?.kind === "col" ? selStartRow : selection.anchor.row;
        const expanded = expandToDataRegion(cells, seedRow, keyCol);
        region = expanded
          ? {
              startRow: expanded.startRow,
              endRow: expanded.endRow,
              startCol: expanded.startCol,
              endCol: expanded.endCol,
            }
          : null;
      } else {
        region = {
          startRow: selStartRow,
          endRow: selEndRow,
          startCol: selStartCol,
          endCol: selEndCol,
        };
      }
      if (!region || region.endRow - region.startRow < 1) return;
      if (keyCol < region.startCol || keyCol > region.endCol) return;

      // Auto-detect a header row (Excel/WPS quick-sort): a header is pinned by
      // default, EXCEPT when the key column is uniformly numeric including the
      // first row (a column of plain numbers with no label) — then every row is
      // sorted, so a quick A→Z really goes smallest-to-largest.
      const hasHeader = detectHasHeaderRow(cells, region, keyCol);
      const updates = buildSortUpdates(
        cells,
        region,
        [{ columnIdx: keyCol, order: direction }],
        hasHeader,
      );
      if (updates.length > 0) await patchWithUndo(updates);
    },
    [activeSheetId, selection, cells, patchWithUndo],
  );

  // Primary Sort-button action (the ribbon icon, not the chevron). Same
  // data-range guard as the Filter funnel: an invalid selection raises the
  // shared "Select a range with data" alert; a valid one runs an ascending
  // sort. The chevron still opens the asc/desc/custom menu.
  const handleSortMain = useCallback(() => {
    if (!filterRangeValid()) {
      setFilterAlertOpen(true);
      return;
    }
    void handleSort("asc");
  }, [filterRangeValid, handleSort]);

  // Multi-level Custom Sort handler — uses buildSortUpdates (ported from
  // rl_ms_excel) to compute the patch list for an N-level sort over the
  // current selection.
  const handleMultiLevelSort = useCallback(
    async (
      levels: CustomSortLevel[],
      hasHeader: boolean,
      options: CustomSortOptions,
    ) => {
      if (activeSheetId == null || levels.length === 0 || sortRange == null) return;
      const updates = buildCustomSortUpdates(cells, sortRange, levels, hasHeader, options);
      if (updates.length > 0) await patchWithUndo(updates);
    },
    [activeSheetId, sortRange, cells, patchWithUndo],
  );

  // Dispatcher for the column/row header kebab menu.
  const handleHeaderAction = useCallback(
    (action: HeaderAction) => {
      if (!headerMenu) return;
      // Read mode: the row/column context menu must not mutate the sheet.
      // Only read-safe actions pass (Copy, and Filter which just hides rows in
      // the view). The menu also greys these out (readOnly), but this guard is
      // the authoritative block — defence-in-depth against any other entry.
      if (docMode === "read" && action.kind !== "copy" && action.kind !== "filter") {
        return;
      }
      const { axis, index, rect } = headerMenu;
      // Build an explicit target from the menu state so action handlers
      // don't need to read potentially-stale selection state.
      const target: HeaderActionTarget =
        axis === "column" ? { kind: "col", col: index } : { kind: "row", row: index };
      switch (action.kind) {
        case "sortAsc":
          void handleSort("asc", target);
          break;
        case "sortDesc":
          void handleSort("desc", target);
          break;
        case "filter":
          setHeaderFilter({ columnIdx: index, rect });
          break;
        case "cut":
          void handleCut(target);
          break;
        case "copy":
          void handleCopy(target);
          break;
        case "paste":
          void handlePaste(target);
          break;
        case "clear": {
          // Clear only the cells that actually exist in the target column/row,
          // not a fixed 1000-/52-row blast (which hammered the DB and skipped
          // formats). "what" picks contents / formats / both (WPS parity).
          const what = action.what;
          const targets = cells.filter((c) =>
            axis === "column" ? c.col === index : c.row === index,
          );
          if (what === "contents" || what === "all") {
            const updates = targets
              .filter((c) => c.value != null || c.formula != null)
              .map((c) => ({ row: c.row, col: c.col, value: "", formula: null }));
            if (updates.length > 0) void patchWithUndo(updates);
          }
          if (what === "formats" || what === "all") {
            const formatted = targets.filter((c) => c.format_id != null);
            if (formatted.length > 0) {
              const axisVals = formatted.map((c) => (axis === "column" ? c.row : c.col));
              const lo = Math.min(...axisVals);
              const hi = Math.max(...axisVals);
              const range =
                axis === "column"
                  ? `${cellRefToA1({ row: lo, col: index })}:${cellRefToA1({ row: hi, col: index })}`
                  : `${cellRefToA1({ row: index, col: lo })}:${cellRefToA1({ row: index, col: hi })}`;
              // Empty format object → backend stamps a fresh default CellFormat,
              // clearing all existing formatting on the range.
              void formatCells({ range, format: {} });
            }
          }
          break;
        }
        case "resize": {
          // Size comes from the menu's inline input (WPS parity) — no popup.
          // 0 is allowed (collapses the column/row so left+right borders
          // superimpose, matching WPS "hide" behaviour); negatives are still
          // rejected as nonsense.
          const n = action.size;
          if (Number.isFinite(n) && n >= 0) {
            if (axis === "column") {
              const prev =
                colWidthRows?.find((w) => w.col_index === index)?.width_px ?? DEFAULT_COL_PX;
              const doIt = () => { void upsertColumnWidth({ col_index: index, width_px: n }); };
              const undoIt = () => { void upsertColumnWidth({ col_index: index, width_px: prev }); };
              doIt();
              undoRedo.push({ do: doIt, undo: undoIt });
            } else {
              const prev =
                rowHeightRows?.find((h) => h.row_index === index)?.height_px ?? DEFAULT_ROW_PX;
              const doIt = () => { void upsertRowHeight({ row_index: index, height_px: n }); };
              const undoIt = () => { void upsertRowHeight({ row_index: index, height_px: prev }); };
              doIt();
              undoRedo.push({ do: doIt, undo: undoIt });
            }
          }
          break;
        }
        case "insert": {
          // direction before=left/above, after=right/below. Backend takes
          // `direction: "above"|"below"` for both axes ("above"=before).
          const direction = action.direction === "before" ? "above" : "below";
          const count = action.count;
          // First inserted index (matches backend pivot): at for "above",
          // at+1 for "below". Undo = delete that blank inserted block.
          const pivot = direction === "above" ? index : index + 1;
          if (axis === "column") {
            const doIt = async () => { await insertColumns({ at: index, count, direction }); };
            const undoIt = async () => { await deleteColumns({ start: pivot, count }); };
            void doIt();
            undoRedo.push({ do: () => void doIt(), undo: () => void undoIt() });
            // Select the freshly-inserted column block (whole columns), matching
            // WPS — the new column(s) become the active selection.
            setSelection({
              anchor: { row: 1, col: pivot },
              focus: { row: 1000, col: pivot + count - 1 },
            });
          } else {
            const doIt = async () => { await insertRows({ at: index, count, direction }); };
            const undoIt = async () => { await deleteRows({ start: pivot, count }); };
            void doIt();
            undoRedo.push({ do: () => void doIt(), undo: () => void undoIt() });
            // Select the freshly-inserted row block (whole rows).
            setSelection({
              anchor: { row: pivot, col: 1 },
              focus: { row: pivot + count - 1, col: 52 },
            });
          }
          break;
        }
        case "delete": {
          // Capture the deleted line's cells (value/formula/format) + size so
          // undo can re-insert the column/row and restore everything (Cmd+Z /
          // toolbar Undo). Formats survive deletion server-side, so restoring
          // format_id re-points the cells at their original CellFormat.
          if (axis === "column") {
            const snapshot = cells
              .filter((c) => c.col === index)
              .map((c) => ({
                row: c.row,
                col: c.col,
                value: c.value == null ? null : String(c.value),
                formula: c.formula ?? null,
                format_id: c.format_id ?? null,
              }));
            const widthPx = colWidthRows?.find((w) => w.col_index === index)?.width_px ?? null;
            const doIt = async () => { await deleteColumns({ start: index, count: 1 }); };
            const undoIt = async () => {
              await insertColumns({ at: index, count: 1, direction: "above" });
              if (snapshot.length > 0) await patchCells({ updates: snapshot });
              if (widthPx != null) await upsertColumnWidth({ col_index: index, width_px: widthPx });
            };
            void doIt();
            undoRedo.push({ do: () => void doIt(), undo: () => void undoIt() });
          } else {
            const snapshot = cells
              .filter((c) => c.row === index)
              .map((c) => ({
                row: c.row,
                col: c.col,
                value: c.value == null ? null : String(c.value),
                formula: c.formula ?? null,
                format_id: c.format_id ?? null,
              }));
            const heightPx = rowHeightRows?.find((h) => h.row_index === index)?.height_px ?? null;
            const doIt = async () => { await deleteRows({ start: index, count: 1 }); };
            const undoIt = async () => {
              await insertRows({ at: index, count: 1, direction: "above" });
              if (snapshot.length > 0) await patchCells({ updates: snapshot });
              if (heightPx != null) await upsertRowHeight({ row_index: index, height_px: heightPx });
            };
            void doIt();
            undoRedo.push({ do: () => void doIt(), undo: () => void undoIt() });
          }
          break;
        }
        case "autofit": {
          // Fit column to its widest cell text, or row to its tallest font.
          if (axis === "column") {
            let maxLen = 2;
            for (const c of cells) {
              if (c.col !== index) continue;
              const v = c.computed_value ?? c.value;
              if (v != null) maxLen = Math.max(maxLen, String(v).length);
            }
            const width = Math.max(40, Math.min(400, maxLen * 7 + 14));
            const prev =
              colWidthRows?.find((w) => w.col_index === index)?.width_px ?? DEFAULT_COL_PX;
            const doIt = () => { void upsertColumnWidth({ col_index: index, width_px: width }); };
            const undoIt = () => { void upsertColumnWidth({ col_index: index, width_px: prev }); };
            doIt();
            undoRedo.push({ do: doIt, undo: undoIt });
          } else {
            let maxFont = 11;
            for (const c of cells) {
              if (c.row !== index) continue;
              maxFont = Math.max(maxFont, c.format?.font_size ?? 11);
            }
            const height = Math.round(maxFont * 1.33) + 6;
            const prev =
              rowHeightRows?.find((h) => h.row_index === index)?.height_px ?? DEFAULT_ROW_PX;
            const doIt = () => { void upsertRowHeight({ row_index: index, height_px: height }); };
            const undoIt = () => { void upsertRowHeight({ row_index: index, height_px: prev }); };
            doIt();
            undoRedo.push({ do: doIt, undo: undoIt });
          }
          break;
        }
        case "formatCells": {
          // Target the whole column/row, then open the dialog.
          if (axis === "column")
            setSelection({ anchor: { row: 1, col: index }, focus: { row: 1000, col: index } });
          else setSelection({ anchor: { row: index, col: 1 }, focus: { row: index, col: 52 } });
          setFormatCellsOpen(true);
          break;
        }
      }
    },
    [
      headerMenu,
      docMode,
      handleSort,
      handleCut,
      handleCopy,
      handlePaste,
      patchWithUndo,
      patchCells,
      formatCells,
      upsertColumnWidth,
      upsertRowHeight,
      insertColumns,
      insertRows,
      deleteColumns,
      deleteRows,
      undoRedo,
      colWidthRows,
      rowHeightRows,
      cells,
      setSelection,
    ],
  );

  // Dispatcher for the Sort dropdown — asc/desc reuse the existing
  // single-column path; custom opens the multi-level dialog.
  const handleSortAction = useCallback(
    (action: SortAction) => {
      if (action.kind === "asc" || action.kind === "desc") {
        void handleSort(action.kind);
      } else if (action.kind === "custom") {
        handleOpenSort();
      }
    },
    [handleSort, handleOpenSort],
  );

  // A discarding merge (merge_center / merge_by_row) awaiting the user's
  // confirmation in the data-loss warning dialog. null = no dialog open.
  const [pendingMerge, setPendingMerge] = useState<MergeKind | null>(null);

  // ── Undoable merge / unmerge / split ──────────────────────────────────────
  // Every merge behaviour is LOSSY server-side: it blanks or rewrites cell
  // values (merge_center/by_row discard, merge_content concatenates, split_fill
  // backfills) and deletes overlapping merges. So undo can't just unmerge — it
  // must restore the pre-op snapshot. Mirrors the row/column delete-undo idiom
  // (capture cells before, replay via patchCells), extended to also restore the
  // merge rectangles.
  type MergeRegion = {
    regionRange: string;
    snapshot: Array<{
      row: number;
      col: number;
      value: string | null;
      formula: string | null;
      format_id: number | null;
      rich_runs: string | null;
    }>;
    priorRects: Array<{
      top_row: number;
      left_col: number;
      bottom_row: number;
      right_col: number;
    }>;
  };

  // Snapshot the affected region BEFORE a merge op. Region = bounding box of the
  // selection UNION every merge overlapping it — split_fill writes across whole
  // merge rects and merge clears pre-existing overlaps, both of which can extend
  // past the selection.
  const captureMergeRegion = useCallback((): MergeRegion => {
    const sr1 = Math.min(selection.anchor.row, selection.focus.row);
    const sr2 = Math.max(selection.anchor.row, selection.focus.row);
    const sc1 = Math.min(selection.anchor.col, selection.focus.col);
    const sc2 = Math.max(selection.anchor.col, selection.focus.col);
    const priorMerges = merges.filter(
      (m) =>
        m.top_row <= sr2 &&
        m.bottom_row >= sr1 &&
        m.left_col <= sc2 &&
        m.right_col >= sc1,
    );
    let r1 = sr1,
      r2 = sr2,
      c1 = sc1,
      c2 = sc2;
    for (const m of priorMerges) {
      r1 = Math.min(r1, m.top_row);
      r2 = Math.max(r2, m.bottom_row);
      c1 = Math.min(c1, m.left_col);
      c2 = Math.max(c2, m.right_col);
    }
    const regionRange = `${cellRefToA1({ row: r1, col: c1 })}:${cellRefToA1({ row: r2, col: c2 })}`;
    const snapshot = cells
      .filter((c) => c.row >= r1 && c.row <= r2 && c.col >= c1 && c.col <= c2)
      .map((c) => ({
        row: c.row,
        col: c.col,
        value: c.value == null ? null : String(c.value),
        formula: c.formula ?? null,
        format_id: c.format_id ?? null,
        rich_runs: c.rich_runs ?? null,
      }));
    const priorRects = priorMerges.map((m) => ({
      top_row: m.top_row,
      left_col: m.left_col,
      bottom_row: m.bottom_row,
      right_col: m.right_col,
    }));
    return { regionRange, snapshot, priorRects };
  }, [selection, merges, cells]);

  // Restore a captured region exactly: drop current merges, wipe values+formats
  // to a clean slate, re-create the pre-op merge rectangles, then replay the
  // snapshot (values + formats + rich runs). Sequential awaits keep it ordered.
  const restoreMergeRegion = useCallback(
    async (region: MergeRegion) => {
      await unmergeCells({ range: region.regionRange });
      await clearCells({ range: region.regionRange, scope: "all" });
      for (const m of region.priorRects) {
        await mergeCells({
          range: `${cellRefToA1({ row: m.top_row, col: m.left_col })}:${cellRefToA1({ row: m.bottom_row, col: m.right_col })}`,
          kind: "merge_center",
        });
      }
      if (region.snapshot.length > 0) {
        await patchCells({ updates: region.snapshot });
      }
    },
    [unmergeCells, clearCells, mergeCells, patchCells],
  );

  const doMerge = useCallback(
    (kind: MergeKind) => {
      if (activeSheetId == null) return;
      const range = selectionToA1(selection);
      const region = captureMergeRegion();
      // Bounds of the selection — needed for both the post-merge selection
      // set AND the merge_content autofit heuristic.
      const r1 = Math.min(selection.anchor.row, selection.focus.row);
      const c1 = Math.min(selection.anchor.col, selection.focus.col);
      const r2 = Math.max(selection.anchor.row, selection.focus.row);
      const c2 = Math.max(selection.anchor.col, selection.focus.col);
      // merge_center also centres the surviving cell (WPS parity). Folded into
      // the same action so Merge & Center is a single undo step; the centering
      // is reverted by the snapshot restore (which carries the prior format_id).
      const applyMerge = async () => {
        await mergeCells({ range, kind });
        if (kind === "merge_center") {
          await formatCells({ range, format: { h_align: "center" } });
        }
        // merge_content: just lets the backend concatenate values into the
        // top-left cell. The merged area is normally large enough to absorb
        // the joined text via the existing Wrap / Overflow toolbar buttons —
        // we deliberately do NOT auto-toggle wrap or grow the row height
        // here. If the user wants those, they invoke them explicitly (and
        // even then row height only changes when they choose to).
      };
      void applyMerge();
      // Select the merged area as one unit, anchored top-left so the Name Box
      // shows the first cell (WPS parity). r1/c1/r2/c2 already computed at the
      // top of doMerge.
      setSelection({ anchor: { row: r1, col: c1 }, focus: { row: r2, col: c2 } });
      undoRedo.push({
        do: () => { void applyMerge(); },
        undo: () => { void restoreMergeRegion(region); },
      });
    },
    [
      activeSheetId,
      selection,
      mergeCells,
      formatCells,
      undoRedo,
      setSelection,
      captureMergeRegion,
      restoreMergeRegion,
    ],
  );

  // merge_center / merge_by_row discard data; the confirm dialog gates them.
  // Both reach the grid through doMerge (centering folded in for merge_center).
  const performMerge = useCallback((kind: MergeKind) => doMerge(kind), [doMerge]);

  // How many cells in the current selection actually hold data — drives the
  // "you'll lose data" warning before a discarding merge.
  const countSelectionData = useCallback(() => {
    const r1 = Math.min(selection.anchor.row, selection.focus.row);
    const r2 = Math.max(selection.anchor.row, selection.focus.row);
    const c1 = Math.min(selection.anchor.col, selection.focus.col);
    const c2 = Math.max(selection.anchor.col, selection.focus.col);
    return cells.filter(
      (c) =>
        c.row >= r1 &&
        c.row <= r2 &&
        c.col >= c1 &&
        c.col <= c2 &&
        (c.computed_value ?? c.value ?? "").toString().trim() !== "",
    ).length;
  }, [cells, selection]);

  // merge_center / merge_by_row discard the non-surviving cells. WPS warns
  // first when 2+ selected cells contain data; otherwise apply immediately.
  const requestDiscardingMerge = useCallback(
    (kind: MergeKind) => {
      if (countSelectionData() >= 2) setPendingMerge(kind);
      else performMerge(kind);
    },
    [countSelectionData, performMerge],
  );

  const handleMergeCenter = useCallback(
    () => requestDiscardingMerge("merge_center"),
    [requestDiscardingMerge],
  );
  const handleMergeByRow = useCallback(
    () => requestDiscardingMerge("merge_by_row"),
    [requestDiscardingMerge],
  );
  // merge_same (equal values) and merge_content (concatenates) never lose
  // data, so they apply directly with no warning.
  const handleMergeSame = useCallback(() => doMerge("merge_same"), [doMerge]);
  const handleMergeContent = useCallback(() => doMerge("merge_content"), [doMerge]);

  const handleUnmerge = useCallback(() => {
    if (activeSheetId == null) return;
    const range = selectionToA1(selection);
    const region = captureMergeRegion();
    void unmergeCells({ range });
    undoRedo.push({
      do: () => { void unmergeCells({ range }); },
      undo: () => { void restoreMergeRegion(region); },
    });
  }, [activeSheetId, selection, unmergeCells, undoRedo, captureMergeRegion, restoreMergeRegion]);

  const handleSplitFill = useCallback(() => {
    if (activeSheetId == null) return;
    const range = selectionToA1(selection);
    const region = captureMergeRegion();
    void splitAndFill({ range });
    undoRedo.push({
      do: () => { void splitAndFill({ range }); },
      undo: () => { void restoreMergeRegion(region); },
    });
  }, [activeSheetId, selection, splitAndFill, undoRedo, captureMergeRegion, restoreMergeRegion]);

  // Contextual enable/disable for the Merge dropdown. multiCell gates the three
  // whole-selection merges; multiCol gates Merge by Row; hasMergeInSelection
  // gates Unmerge / Split and Fill.
  const mergeMultiCell =
    selection.anchor.row !== selection.focus.row ||
    selection.anchor.col !== selection.focus.col;
  const mergeMultiCol = selection.anchor.col !== selection.focus.col;
  const mergeHasMerge = useMemo(() => {
    const r1 = Math.min(selection.anchor.row, selection.focus.row);
    const r2 = Math.max(selection.anchor.row, selection.focus.row);
    const c1 = Math.min(selection.anchor.col, selection.focus.col);
    const c2 = Math.max(selection.anchor.col, selection.focus.col);
    return merges.some(
      (m) =>
        m.top_row <= r2 &&
        m.bottom_row >= r1 &&
        m.left_col <= c2 &&
        m.right_col >= c1,
    );
  }, [merges, selection]);
  // "Merge the Same Cells" only makes sense when the selected (non-blank) cells
  // share ONE data type — merging heterogeneous types has no single value to
  // keep, so the option fades out when ≥2 distinct types are selected.
  const mergeSameAllowed = useMemo(() => {
    const r1 = Math.min(selection.anchor.row, selection.focus.row);
    const r2 = Math.max(selection.anchor.row, selection.focus.row);
    const c1 = Math.min(selection.anchor.col, selection.focus.col);
    const c2 = Math.max(selection.anchor.col, selection.focus.col);
    const types = new Set<string>();
    for (const cell of cells) {
      if (cell.row < r1 || cell.row > r2 || cell.col < c1 || cell.col > c2) continue;
      if (cell.data_type && cell.data_type !== "blank") types.add(cell.data_type);
      if (types.size > 1) return false;
    }
    return true;
  }, [cells, selection]);

  const handleNumberFormat = useCallback(
    (fmt: string, pattern?: string | null) => {
      applyFormat({
        number_format: fmt as CellFormatCreate["number_format"],
        number_format_pattern: pattern ?? null,
      });
    },
    [applyFormat],
  );

  const handleFillColor = useCallback(
    (color: string) => {
      // Route through applyFormat so the change is recorded on the undo stack
      // (Cmd+Z). applyFormat merges {fill_color} into the active format exactly
      // as the previous inline path did — but pushes a reversible entry.
      applyFormat({ fill_color: color });
    },
    [applyFormat],
  );

  // ── Highlight Cells Rules (conditional formatting) ───────────────────────
  // Right-side Conditional Formatting panel state. A submenu item pre-selects
  // the condition/date-period; "More" opens it fully editable.
  const [cfPanel, setCfPanel] = useState<{
    category: RuleCategory;
    condition: CFConditionType;
    datePeriod: string;
    /** Pre-selected operator for cell-value / specific-text conditions. */
    operator?: string;
    /** Pre-selected Top/Bottom mode (top10 / bottom10Percent / aboveAverage / …). */
    topBottomMode?:
      | "top10"
      | "top10Percent"
      | "bottom10"
      | "bottom10Percent"
      | "aboveAverage"
      | "belowAverage";
    editingRule?: ConditionalFormattingRule;
  } | null>(null);
  const [manageCFOpen, setManageCFOpen] = useState(false);

  // Close the Edit Chart sidebar when its target chart loses focus — EXCEPT
  // while a sidebar field is picking a data range on the grid (the chart
  // deliberately yields selection then, so the sidebar must stay open). The
  // sidebar + range-picker state is declared near the top.
  const handleChartSelectionChange = useCallback((chartId: number | null) => {
    if (chartRangePick != null) return; // selecting data → keep open
    setChartSidebar((prev) => {
      if (!prev) return prev;
      // Same chart still selected → keep open; focus moved away (null or a
      // different chart) → close the sidebar.
      return chartId === prev.chartId ? prev : null;
    });
  }, [chartRangePick]);

  const handleOpenHighlight = useCallback((ruleId: string) => {
    const DATE_IDS: Record<string, string> = {
      today: "today",
      tomorrow: "tomorrow",
      yesterday: "yesterday",
      "last-7-days": "last7Days",
    };
    if (ruleId in DATE_IDS) {
      setCfPanel({ category: "highlight", condition: "date-occurring", datePeriod: DATE_IDS[ruleId] });
    } else if (ruleId === "duplicate-values") {
      setCfPanel({ category: "highlight", condition: "duplicate-values", datePeriod: "today" });
    } else if (ruleId === "unique-values") {
      setCfPanel({ category: "highlight", condition: "unique-values", datePeriod: "today" });
    } else if (ruleId === "blanks") {
      setCfPanel({ category: "highlight", condition: "blanks", datePeriod: "today" });
    } else {
      // "more" or value rules → fully editable, default Cell value
      setCfPanel({ category: "highlight", condition: "cell-value", datePeriod: "today" });
    }
  }, []);

  // Create a CF rule + push a reversible entry. The create returns the new id;
  // undo DELETEs it. Redo re-creates (a NEW id) and re-captures it into the
  // same mutable ref so a second undo still targets the live rule (the
  // undo→redo→undo id-swap case). All paths that hit mutationFetcher directly
  // must manually revalidate the CF list so the grid repaints.
  const createCFRuleUndoable = useCallback(
    async (payload: ConditionalFormattingRuleCreate) => {
      const created = await createCFRule(payload);
      if (!created?.id) return;
      let liveId = created.id;
      undoRedo.push({
        do: async () => {
          const re = await createCFRule(payload);
          if (re?.id != null) liveId = re.id;
        },
        undo: async () => {
          await mutationFetcher(`${CF_FLAT_BASE}/${liveId}`, { arg: { method: "DELETE" } });
          await cfRulesMutate();
        },
      });
    },
    [createCFRule, undoRedo, cfRulesMutate],
  );

  // Persist the rule built by the panel. The list cache invalidates on success,
  // which re-runs evaluateRules over the live cells → grid updates and survives
  // reload (rules are stored, not baked into cells). Editing restores the prior
  // rule body on undo; creating deletes the new rule on undo (id-swap safe).
  const handleApplyCF = useCallback(
    (payload: ConditionalFormattingRuleCreate, editingId?: number) => {
      if (activeSheetId == null) return;
      if (editingId != null) {
        const prior = cfRules.find((r) => r.id === editingId);
        const priorBody = prior ? cfRuleToUpdate(prior) : null;
        void updateCFRule({ id: editingId, body: payload });
        if (priorBody) {
          undoRedo.push({
            do: () => {
              void updateCFRule({ id: editingId, body: payload });
            },
            undo: () => {
              void updateCFRule({ id: editingId, body: priorBody });
            },
          });
        }
      } else {
        void createCFRuleUndoable(payload);
      }
      setCfPanel(null);
    },
    [activeSheetId, createCFRuleUndoable, updateCFRule, cfRules, undoRedo],
  );

  // Single dispatcher for every action emitted by the Conditional Formatting
  // dropdown. Routes data-bar / color-scale / icon-set picks directly to
  // createCFRule (instant-apply), and routes "open panel" picks to the
  // existing right-side ConditionalFormattingPanel.
  const handleCFDispatch = useCallback(
    (action: CFAction) => {
      if (activeSheetId == null) return;
      const applyTo = selectionToA1(selection);
      switch (action.kind) {
        case "openPanel": {
          // Don't open the CF panel on top of an active pivot modal.
          if (pivotModalOpenRef.current) return;
          setCfPanel({
            category: action.category,
            condition: (action.condition as CFConditionType) ?? "cell-value",
            datePeriod: "today",
            operator: action.operator,
            topBottomMode: action.topBottomMode,
          });
          break;
        }
        case "applyDataBar":
          void createCFRuleUndoable(
            buildDataBarRule({ fill: action.fill, colorId: action.colorId }, applyTo, false),
          );
          break;
        case "applyColorScale":
          void createCFRuleUndoable(buildColorScaleRule(action.scaleId, applyTo));
          break;
        case "applyIconSet": {
          const thresholds = defaultIconThresholds(action.setId);
          // Store the SAME [setId, JSON config] shape the panel uses + the
          // evaluator expects (CF-085) — the old positional shape made
          // dropdown-created rules un-editable in Manage and dropped flags.
          const values = [
            action.setId,
            JSON.stringify({ reversed: false, showIconOnly: false, thresholds }),
          ];
          void createCFRuleUndoable({
            rule_type: "iconSet",
            operator: null,
            values,
            ranges: applyTo,
            format_style: {},
            stop_if_true: false,
          });
          break;
        }
        case "openManage":
          setManageCFOpen(true);
          break;
        case "clear":
          if (action.scope === "sheet") {
            // Snapshot every rule BEFORE clearing so undo can recreate them.
            const snapshot = cfRules.map(cfRuleToCreate);
            void clearCFRules().then(() => {
              if (snapshot.length === 0) return;
              undoRedo.push({
                do: async () => {
                  await clearCFRules();
                  await cfRulesMutate();
                },
                undo: async () => {
                  for (const p of snapshot) await createCFRule(p);
                  await cfRulesMutate();
                },
              });
            });
          } else {
            // Selection-scoped clear — full WPS / Excel parity:
            //   - rule fully covered by selection  → DELETE
            //   - rule partially overlapped         → PATCH `ranges` to the
            //     surviving rectangles (rectangle subtraction joined with
            //     commas, same shape Excel uses for disjoint rule ranges)
            //   - rule not touching selection       → leave alone
            // NOTE: not currently undoable — reversing this requires recreating
            // the deleted rules AND restoring the patched `ranges` across N
            // rules with id-swap, which is fragile. Sheet-wide clear IS
            // undoable (above); selection-scoped clear is a known gap.
            const selRect = {
              startRow: Math.min(selection.anchor.row, selection.focus.row),
              endRow: Math.max(selection.anchor.row, selection.focus.row),
              startCol: Math.min(selection.anchor.col, selection.focus.col),
              endCol: Math.max(selection.anchor.col, selection.focus.col),
            };
            const mutations: Promise<unknown>[] = [];
            for (const rule of cfRules) {
              const result = clearSelectionFromRule(rule.ranges, selRect);
              if (result === "keep") continue;
              if (result === null) {
                mutations.push(
                  mutationFetcher(
                    `/api/sheets/conditional-formatting/${rule.id}`,
                    { arg: { method: "DELETE" } },
                  ),
                );
              } else {
                mutations.push(
                  mutationFetcher(
                    `/api/sheets/conditional-formatting/${rule.id}`,
                    { arg: { method: "PATCH", body: { ranges: result.ranges } } },
                  ),
                );
              }
            }
            if (mutations.length > 0) {
              void Promise.all(mutations).then(() => cfRulesMutate());
            }
          }
          break;
      }
    },
    [activeSheetId, selection, createCFRule, createCFRuleUndoable, clearCFRules, cfRules, cfRulesMutate, undoRedo],
  );

  const handleTextColor = useCallback(
    (color: string) => {
      if (activeSheetId == null) return;
      // Editing rich text → recolor only the selection/caret-forward letters.
      if (routeFormatToEditor({ text_color: color })) return;
      // Otherwise route through applyFormat for undo support. Passing fill_color
      // explicitly reproduces the "no background paint" behaviour: when the cell
      // is unformatted, fill resolves to null (not DEFAULT's white).
      applyFormat({ text_color: color, fill_color: activeFormat?.fill_color ?? null });
    },
    [activeSheetId, applyFormat, activeFormat, routeFormatToEditor],
  );

  const handleBorder = useCallback(
    (cfg: BorderConfig) => {
      if (activeSheetId == null) return;
      // One atomic backend call computes the position-aware per-cell borders
      // (perimeter / edges / all / clear) and returns the full updated set, so
      // there's a single SWR revalidation — no per-cell race or apply lag.
      // Snapshot prior format_ids first, then push a reversible entry built from
      // the exact cells the backend reports it touched (Cmd+Z support).
      const priorMap = snapshotFormatIds();
      void (async () => {
        const res = await applyBorder({
          range: selectionToA1(selection),
          kind: cfg.kind,
          style: cfg.style,
          color: cfg.color,
        });
        pushFormatOpUndo(priorMap, res?.cells ?? []);
      })();
    },
    [activeSheetId, selection, applyBorder, snapshotFormatIds, pushFormatOpUndo],
  );

  // ── Format-as-Table ──────────────────────────────────────────────────────
  // Build per-cell formats off the selected style + 4 toggles, then group
  // patches that share the SAME serialized format and submit one formatCells
  // call per group. That keeps backend traffic to O(unique-formats) (typically
  // 2-5: header / body-odd / body-even / first-col / first-col-header) instead
  // of O(cells), and still preserves the position-aware paint.
  const handleApplyTableStyle = useCallback(
    (style: TableStyle, options: TableStyleOptions) => {
      if (activeSheetId == null) return;
      const r1 = Math.min(selection.anchor.row, selection.focus.row);
      const r2 = Math.max(selection.anchor.row, selection.focus.row);
      const c1 = Math.min(selection.anchor.col, selection.focus.col);
      const c2 = Math.max(selection.anchor.col, selection.focus.col);
      const patches = buildTableStylePatches(
        style,
        options,
        { r1, r2, c1, c2 },
        activeFormat ?? null,
      );
      // Group cells by identical format payload (JSON key).
      const groups = new Map<string, { format: CellFormatCreate; cells: { row: number; col: number }[] }>();
      for (const p of patches) {
        const key = JSON.stringify(p.format);
        const g = groups.get(key);
        if (g) g.cells.push({ row: p.row, col: p.col });
        else groups.set(key, { format: p.format, cells: [{ row: p.row, col: p.col }] });
      }
      // A group's cells are NOT necessarily contiguous — banded rows land on
      // alternating rows (2,4,6…) and banded columns on alternating columns.
      // The `/cells/format` endpoint stamps the WHOLE bounding box of the A1
      // range it's given, so collapsing a banded group to its bounding box
      // overwrites the cells of the *other* bands sitting inside that box (the
      // alternating pattern gets clobbered — the reported "format not applying
      // properly"). Instead, decompose each group into maximal horizontal runs
      // (same row, contiguous columns) and emit one range per run. Every run is
      // disjoint from every other group, so nothing is ever overwritten.
      const calls: { range: string; format: CellFormatCreate }[] = [];
      for (const { format, cells: cellList } of groups.values()) {
        const byRow = new Map<number, number[]>();
        for (const { row, col } of cellList) {
          const cols = byRow.get(row);
          if (cols) cols.push(col);
          else byRow.set(row, [col]);
        }
        for (const [row, cols] of byRow) {
          cols.sort((a, b) => a - b);
          let runStart = cols[0];
          let prev = cols[0];
          for (let i = 1; i <= cols.length; i++) {
            const c = cols[i];
            if (i < cols.length && c === prev + 1) {
              prev = c;
              continue;
            }
            calls.push({
              range: selectionToA1({
                anchor: { row, col: runStart },
                focus: { row, col: prev },
              }),
              format,
            });
            if (i < cols.length) {
              runStart = c;
              prev = c;
            }
          }
        }
      }
      // Submit SEQUENTIALLY. SQLite serializes writes, so firing every range
      // concurrently (void formatCells in a loop) makes parallel write txns
      // contend → intermittent "database is locked" → HTTP 500. Awaiting each
      // call in turn keeps it to one in-flight write at a time.
      // Snapshot prior format_ids up-front, aggregate the affected cells from
      // every call's response, then push ONE reversible entry for the whole
      // table-style apply (Cmd+Z restores all cells in a single step).
      const priorMap = snapshotFormatIds();
      void (async () => {
        const lastByKey = new Map<string, Cell>();
        for (const call of calls) {
          const res = await formatCells(call);
          for (const c of res?.cells ?? []) lastByKey.set(`${c.row}:${c.col}`, c);
        }
        pushFormatOpUndo(priorMap, [...lastByKey.values()]);
      })();
    },
    [activeSheetId, selection, activeFormat, formatCells, snapshotFormatIds, pushFormatOpUndo],
  );

  // ── Add sheet ────────────────────────────────────────────────────────────
  const handleAddSheet = useCallback(async () => {
    const n = sheets.length + 1;
    const newSheet = await createSheet({ name: `Sheet${n}` });
    if (newSheet) {
      setActiveSheetId(newSheet.id);
    }
  }, [sheets.length, createSheet, setActiveSheetId]);

  // ── Error state ─────────────────────────────────────────────────────────
  if (wbError) {
    return (
      <div className="flex h-screen flex-col items-center justify-center gap-4 bg-white">
        <div className="flex items-center gap-2 text-red-500">
          <WarningCircleIcon className="h-6 w-6" />
          <span className="text-sm font-medium">Failed to load workbook</span>
        </div>
        <button
          className="rounded-md bg-wps-sheets-green px-4 py-2 text-sm text-white hover:opacity-90"
          onClick={() => window.location.reload()}
        >
          Retry
        </button>
      </div>
    );
  }

  return (
    <div className="flex h-screen flex-col overflow-hidden bg-white font-wps">
      {/* Top header — WPS-style single-row layout: title bar + ribbon tabs
          are merged into ONE strip (tabs render in the middle section with
          ◀ ▶ scroll arrows). Title bar also hosts the Edit/Read mode toggle
          (collaboration feature). Hidden when the ribbon is collapsed so
          the user gets a near-fullscreen view of the grid. */}
      {!ribbonCollapsed && (
        <TopBarSheets
          workbook={workbook ?? null}
          docMode={docMode}
          onDocModeChange={handleDocModeChange}
          tabsSlot={
            <RibbonTabs activeTab={activeTab} onTabChange={switchTab} />
          }
        />
      )}

      {/* Ribbon body — hidden when the ribbon is collapsed. In Read mode the
          toolbar fades + is non-interactive (WPS reading-mode parity). */}
      {!ribbonCollapsed && (
      <div
        className={`transition-opacity ${
          docMode === "read"
            ? "pointer-events-none opacity-50"
            : // While a PivotTable modal (Create dialog / Fields builder) is open,
              // the ribbon is inert so its dropdowns (Conditional Formatting,
              // Data Validation, …) can't be opened over it. The grid stays
              // interactive for range-picking.
              pivotCreateDialogOpen || pivotBuilderOpen
              ? "pointer-events-none"
              : ""
        }`}
        aria-disabled={docMode === "read" || pivotCreateDialogOpen || pivotBuilderOpen}
      >
      <RibbonBody
        activeTab={activeTab}
        activeFormat={activeFormat}
        caretStyle={editorCaret}
        activeSheetId={activeSheetId}
        defaultColWidthPx={activeSheet?.default_column_width_px ?? 70}
        usedBounds={usedBounds}
        nonEmptyCells={nonEmptyCells}
        workbookId={workbookId}
        onSymbolInsert={handleSymbolInsert}
        activeRow={selection.anchor.row}
        activeCol={selection.anchor.col}
        gridlines={showGridlines}
        headings={showHeadings}
        interlacedColor={interlacedColor}
        onInterlacedChange={setInterlacedColor}
        zoom={zoom}
        onZoomChange={setZoom}
        eyeProtect={eyeProtect}
        onEyeProtectChange={setEyeProtect}
        highlightColor={highlightColor}
        onHighlightChange={setHighlightColor}
        frozenRows={frozenRows}
        frozenCols={frozenCols}
        onFreeze={handleFreeze}
        onFreezeFirstColumn={handleFreezeFirstColumn}
        onFreezeFirstRow={handleFreezeFirstRow}
        onFreezePreview={setFreezePreview}
        selection={selection}
        onUndo={undoRedo.undo}
        onRedo={undoRedo.redo}
        canUndo={undoRedo.canUndo}
        canRedo={undoRedo.canRedo}
        onClearFormat={handleClearFormat}
        onFontFamily={handleFontFamily}
        onFontSize={handleFontSize}
        onFontSizeIncrease={handleFontSizeIncrease}
        onFontSizeDecrease={handleFontSizeDecrease}
        onOpenFormatCells={handleOpenFormatCells}
        onRowHeight={handleRowHeight}
        onColumnWidth={handleColumnWidth}
        onVAlign={handleVAlign}
        onPercent={handlePercent}
        onDecreaseDecimal={handleDecreaseDecimal}
        onIncreaseDecimal={handleIncreaseDecimal}
        onAutoSum={handleAutoSum}
        onOpenFilter={handleOpenFilter}
        filterMenu={{
          active: filterRange != null,
          hasConditions: filteredColumns.size > 0,
          includeBlankRows,
          onToggle: handleFilterMode,
          onClearAll: handleClearAllFilters,
          onReapply: handleReapplyFilters,
          onToggleIncludeBlank: handleToggleIncludeBlankRows,
        }}
        onOpenSort={handleOpenSort}
        onSortAsc={() => handleSort("asc")}
        onSortDesc={() => handleSort("desc")}
        onSortMain={handleSortMain}
        onInsertChart={handleInsertChart}
        onFormatPainter={handleFormatPainter}
        isFormatPainterActive={paintFormat !== null}
        onInsertImage={handleInsertImage}
        onFreezePanes={handleFreezePanes}
        onOpenFind={handleOpenFind}
        onPrint={handlePrint}
        onBold={() => applyFormat({ bold: !activeFormat?.bold })}
        onItalic={() => applyFormat({ italic: !activeFormat?.italic })}
        onUnderline={() => applyFormat({ underline: !activeFormat?.underline })}
        onStrikethrough={() =>
          applyFormat({ strikethrough: !activeFormat?.strikethrough })
        }
        onFillColor={handleFillColor}
        onHighlightCells={handleOpenHighlight}
        onTextColor={handleTextColor}
        onBorder={handleBorder}
        onAlignLeft={() => applyFormat({ h_align: "left" })}
        onAlignCenter={() => applyFormat({ h_align: "center" })}
        onAlignRight={() => applyFormat({ h_align: "right" })}
        onOverflowMode={handleOverflowMode}
        onMergeCenter={handleMergeCenter}
        onMergeSame={handleMergeSame}
        onMergeContent={handleMergeContent}
        onMergeByRow={handleMergeByRow}
        onUnmerge={handleUnmerge}
        onSplitFill={handleSplitFill}
        mergeMultiCell={mergeMultiCell}
        mergeMultiCol={mergeMultiCol}
        mergeHasMerge={mergeHasMerge}
        mergeSameMergeable={mergeSameAllowed}
        onNumberFormat={handleNumberFormat}
        onInsertPivot={handleInsertPivot}
        onDataValidation={handleDataValidation}
        onConditionalFormat={handleCFDispatch}
        onSort={handleSortAction}
        onDataImport={() => setImportOpen(true)}
        onDuplicates={handleDuplicates}
        onDataMore={handleDataMore}
        onToggleFilter={handleToggleFilter}
        onApplyTableStyle={handleApplyTableStyle}
        onInsertFunction={handleInsertFunction}
        ribbonCollapsed={ribbonCollapsed}
        onToggleCollapse={toggleRibbonCollapse}
        onNewComment={handleNewComment}
        onAllComments={handleAllComments}
        onDeleteComments={handleDeleteComments}
        canDeleteComments={canDeleteComments}
        onPrevComment={handlePrevComment}
        onNextComment={handleNextComment}
        onRecentChangesToCell={handleRecentChangesToCell}
        onChangesToday={handleChangesToday}
        onChangesIn3Days={handleChangesIn3Days}
        onChangesIn7Days={handleChangesIn7Days}
        onNotYetAvailable={handleNotYetAvailable}
      />
      </div>
      )}

      {/* Horizontal split: left = formula bar + grid + status + tabs;
          right = Conditional Formatting panel (full height, contracts left). */}
      <div className="flex min-h-0 flex-1">
      <div className="flex min-w-0 flex-1 flex-col">

      {/* Formula bar */}
      <FormulaBar
        cellRef={nameBoxDraft ?? activeCellA1}
        formulaValue={formulaBarValue}
        isEditing={editMode === "editing"}
        onCellRefChange={setNameBoxDraft}
        onCellRefCommit={handleNameBoxCommit}
        onFormulaChange={(v) => {
          if (docMode === "read") return; // read mode — block formula-bar writes
          // Anytime the user types/edits IN the formula bar, mark origin
          // as "formula" so CellEditor doesn't steal focus on subsequent
          // mounts. setEditValue alone doesn't remount CellEditor, but
          // enterEdit does — guard there.
          setEditOrigin("formula");
          if (editMode !== "editing") enterEdit(v);
          else setEditValue(v);
        }}
        onFormulaKeyDown={handleFormulaKeyDown}
        onFormulaFocus={() => {
          if (docMode === "read") return; // read mode — no formula-bar edit
          // Click into the formula bar → start editing FROM the formula
          // bar. Critical: set editOrigin BEFORE enterEdit, since
          // enterEdit flips editMode synchronously which causes
          // CellEditor to mount on the next render — it reads editOrigin
          // at mount time to decide whether to auto-focus.
          setEditOrigin("formula");
          if (editMode !== "editing") {
            enterEdit(formulaBarValue);
          }
        }}
        onFormulaBlur={() => {
          void commitEdit();
          setEditOrigin("cell");
        }}
        ribbonCollapsed={ribbonCollapsed}
        onToggleRibbonCollapse={toggleRibbonCollapse}
        nameBoxRef={nameBoxRef}
      />

      {/* Hidden file input for Insert Image */}
      <input
        ref={imageInputRef}
        type="file"
        accept="image/*"
        style={{ display: "none" }}
        onChange={handleImageFileChosen}
      />

      {/* Cell grid — fills the left column, contracts when panel opens. */}
      <CellGrid
        cells={cells}
        defaultColWidth={activeSheet?.default_column_width_px ?? 70}
        columnFilters={columnFilters}
        selection={selection}
        isEditing={editMode === "editing"}
        editValue={editValue}
        onCellClick={handleCellClick}
        onCellDoubleClick={handleCellDoubleClick}
        onExtendSelection={extendSelectionMergeAware}
        onCellHover={handleCellHover}
        onFillRange={handleFillRange}
        onCellsMove={handleCellsMove}
        onCellContextMenu={handleCellContextMenu}
        contextMenuOpen={miniToolbar != null}
        onColResizeCommit={handleColResizeCommit}
        onRowResizeCommit={handleRowResizeCommit}
        onEditValueChange={setEditValue}
        onEditCommit={handleEditCommit}
        onToggleCheckbox={handleToggleCheckbox}
        onMoveColumns={handleMoveColumns}
        onMoveRows={handleMoveRows}
        editFormat={activeFormat}
        editorRef={editorApiRef}
        editorInitialRuns={parseRuns(activeCellData?.rich_runs)}
        isLoading={isLoading || cellsLoading}
        sheetId={activeSheetId}
        pivots={pivotTables}
        onPivotActivate={handlePivotActivate}
        frozenRows={frozenRows}
        frozenCols={frozenCols}
        clippedCols={clippedCols}
        clippedRows={clippedRows}
        freezePreview={freezePreview}
        charts={[...persistedCharts, ...localCharts]}
        onOpenChartSidebar={handleOpenChartSidebar}
        onChartSelectionChange={handleChartSelectionChange}
        chartRangePicking={chartRangePick != null}
        images={[...persistedImages, ...cellImages]}
        onImagePatch={handleImagePatch}
        onImageDelete={handleImageDelete}
        onImageCommit={handleImageCommit}
        onImagePlaceInCell={handleImagePlaceInCell}
        onImagePlaceAllInCells={handleImagePlaceAllInCells}
        cfOverlays={cfOverlays}
        onOpenColumnMenu={(colIdx, rect) =>
          setHeaderMenu({ axis: "column", index: colIdx, rect })
        }
        onOpenRowMenu={(rowIdx, rect) =>
          setHeaderMenu({ axis: "row", index: rowIdx, rect })
        }
        editOrigin={editOrigin}
        showGridlines={showGridlines}
        showHeadings={showHeadings}
        interlacedColor={interlacedColor}
        zoom={zoom}
        eyeProtect={eyeProtect}
        highlightColor={highlightColor}
        highlightRow={selection.anchor.row}
        highlightCol={selection.anchor.col}
        searchHighlights={searchHighlightSet}
        searchActiveKey={searchActiveKey}
        hiddenRows={hiddenRows}
        filterHeader={
          filterRange
            ? {
                row: filterRange.startRow,
                startCol: filterRange.startCol,
                endCol: filterRange.endCol,
              }
            : null
        }
        activeFilterCols={filteredColumns}
        onOpenColumnFilter={handleOpenColumnFilter}
        copyRange={clipboardSheetId === activeSheetId ? clipboardRange : null}
        pivotSourceHighlight={pivotSourceHighlight}
        scrollToCell={pivotScrollTarget}
        onPivotSourceRangeChange={
          pivotModifyOpen
            ? (r) =>
                setSelection({
                  anchor: { row: r.r1, col: r.c1 },
                  focus: { row: r.r2, col: r.c2 },
                })
            : undefined
        }
        merges={merges}
        dvColorChips={dvColorChips}
      />

      {/* Comment markers + floating tile — fixed/portal overlay on top of the
          CellGrid. The All Comments sidebar renders below as an in-flow
          sibling of the left column so it pushes the grid narrower. */}
      <CommentLayer
        ref={commentLayerRef}
        sheetId={activeSheetId ?? null}
        activeRow={selection.anchor.row}
        activeCol={selection.anchor.col}
        getCellRect={getCellRect}
        getCellLogicalRect={getCellLogicalRect}
        getCellAreaBounds={getCellAreaBounds}
        onOpenSidebar={openCommentsSidebar}
        onResolved={handleThreadResolved}
        frozenRows={frozenRows}
        frozenCols={frozenCols}
        clippedCols={clippedCols}
        clippedRows={clippedRows}
        // Content-coord far edge of the frozen band (incl. header offset) — the
        // x/y where the scrollable area begins; lets CommentLayer hide a marker
        // whose scrollable cell scrolls under the frozen pane.
        frozenColsWidth={getCellLogicalRect(1, frozenCols + 1).left}
        frozenRowsHeight={getCellLogicalRect(frozenRows + 1, 1).top}
        zoom={zoom}
        pushUndo={undoRedo.push}
      />

      <ResolvedBlinkOverlay
        target={blinkCell}
        getCellRect={getCellRect}
        onDone={() => setBlinkCell(null)}
      />

      {/* Recent Changes side panel (driven by History Record submenu).
          (HEAD — collaboration) */}
      <RecentChangesPanel
        open={changesPanelFilter !== null}
        sheetId={activeSheetId ?? null}
        filter={changesPanelFilter}
        onClose={closeChangesPanel}
      />

      {/* Step 1: WPS/Excel-style "Create PivotTable" dialog. The modal has no
          backdrop, so dragging on the grid behind it updates `selection`,
          which streams into `currentSelectionRange` and lights up the range
          input live (Excel/WPS parity). (main-sheets — formula engine PR) */}
      <CreatePivotTableDialog
        isOpen={pivotCreateDialogOpen}
        onClose={handlePivotCreateClose}
        onConfirm={handlePivotCreateConfirm}
        initialRange={pivotSourceDisplayRange}
        currentSelectionRange={pivotSourceDisplayRange}
        activeCellNotation={pivotAnchorDisplay}
      />

      {/* Step 2: PivotTable fields panel (ported from rl_ms_excel — drag-drop
          rows/cols/values/filters zones). Opens AFTER CreatePivotTableDialog
          confirms, with the chosen range/anchor + the just-created pivotId
          pre-filled (so the host doesn't fire its own eager-create). */}
      {activeSheetId != null && (
        <PivotTableFieldsPanelHost
          open={pivotBuilderOpen}
          onClose={handlePivotBuilderClose}
          sheetId={activeSheetId}
          anchorRow={pivotBuilderAnchor?.row ?? selection.anchor.row}
          anchorCol={pivotBuilderAnchor?.col ?? selection.anchor.col}
          sourceRange={pivotBuilderSourceRange ?? selectionToA1(selection)}
          cells={pivotBuilderSourceSheetId != null ? pivotBuilderSourceCells : cells}
          initialPivotId={pivotBuilderPivotId}
          onRetargetSource={handlePivotSourceRetarget}
          sourceSheetId={pivotBuilderSourceSheetId}
          onSourceHighlight={handlePivotSourceHighlight}
          onModifyOpenChange={setPivotModifyOpen}
          liveSelectionRange={selectionToA1(selection)}
          pushUndo={undoRedo.push}
        />
      )}

      {/* Format Cells dialog — temporarily not mounted. Our modal diverges
          from the WPS reference; keep the state/callers intact (no-op) so
          re-enabling later is just a matter of restoring this block. */}

      {/* Mode-switch success toast (Edit / Read) — centered top, auto-dismiss */}
      {modeToast && (
        <div className="pointer-events-none fixed left-1/2 top-[120px] z-[2000] -translate-x-1/2">
          <div
            className="flex items-center gap-2.5 rounded-lg border px-4 py-2.5 text-[14px] font-medium text-wps-text-primary shadow-[0_6px_20px_0_rgba(13,13,13,0.12)]"
            style={{ background: "#EAF7EF", borderColor: "#A9D9BC" }}
          >
            <span className="flex h-[18px] w-[18px] items-center justify-center rounded-full bg-[#1A9F62]">
              <svg viewBox="0 0 16 16" width={11} height={11} fill="none" stroke="white" strokeWidth="2">
                <path d="M4 8.4l2.6 2.6L12 5" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </span>
            {modeToast}
          </div>
        </div>
      )}

      {/* Filter dialog (Batch 6) */}
      {activeSheetId != null && (
        <FilterDialog
          // Remount on each open (and per column) so the dialog's checkbox state
          // re-seeds from the CURRENT column's values via its lazy initializer,
          // instead of staying frozen to whatever values existed at first mount.
          key={`${selection.anchor.col}-${filterOpen}`}
          open={filterOpen}
          onClose={() => setFilterOpen(false)}
          sheetId={activeSheetId}
          columnIndex={selection.anchor.col}
          values={filterColumnValues}
          // Pre-check the values currently allowed by an existing filter on this
          // column; undefined → no filter yet → everything starts checked.
          selectedValues={columnFilters.get(selection.anchor.col)}
          onApply={handleApplyColumnFilter}
        />
      )}

      {/* Sort Reminder — shown when data sits adjacent to a sub-range selection. */}
      <MergeConfirmDialog
        open={pendingMerge != null}
        onConfirm={() => {
          if (pendingMerge) performMerge(pendingMerge);
          setPendingMerge(null);
        }}
        onCancel={() => setPendingMerge(null)}
      />

      <SortReminderModal
        open={sortReminderOpen}
        onClose={() => setSortReminderOpen(false)}
        onSort={(choice) => {
          setSortReminderOpen(false);
          if (sortReminderPair) {
            openSortWithRange(
              choice === "enlarge" ? sortReminderPair.region : sortReminderPair.sel,
            );
          }
        }}
      />

      {/* Custom Sort multi-level dialog */}
      {activeSheetId != null && customSortOpen && sortRange != null && (
        <CustomSortDialog
          open={customSortOpen}
          range={sortRange}
          cells={cells}
          onClose={() => setCustomSortOpen(false)}
          onApply={(levels, hasHeader, options) => {
            void handleMultiLevelSort(levels, hasHeader, options);
          }}
        />
      )}

      {/* Data Validation dialog — opens from the Data ribbon's Data Validation
          pill, anchored at the active cell. Distinct from the Insert ribbon's
          "Custom Drop-Down List" (which has its own self-contained popover). */}
      <DataValidationModal
        open={dataValidationOpen}
        onClose={() => setDataValidationOpen(false)}
        sheetId={activeSheetId}
        cell={
          selection
            ? { row: selection.anchor.row, col: selection.anchor.col }
            : null
        }
        pushUndo={undoRedo.push}
      />

      {/* Transient data-validation alert — fired when an invalid value is
          entered into a validated cell (reject discards it, warning/info keep
          it). Auto-dismisses after ~2s. */}
      {dvToast && (
        <DataValidationToast
          row={dvToast.row}
          col={dvToast.col}
          title={dvToast.title}
          message={dvToast.message}
          seq={dvToast.seq}
          getCellRect={getCellRect}
          onClose={() => setDvToast(null)}
        />
      )}

      {/* Duplicates: success toast offering "View distribution" → new sheet. */}
      <DuplicatesToast
        open={dupToastOpen}
        variant="view"
        onView={handleViewDuplicateDistribution}
        onClose={() => setDupToastOpen(false)}
      />
      {/* Duplicates: error toast for invalid range / no duplicates. */}
      <DuplicatesToast
        open={dupErrorOpen}
        variant="error"
        onClose={() => setDupErrorOpen(false)}
      />

      {/* AutoFilter on an empty/invalid range → WPS "Select a range with data". */}
      <DuplicatesToast
        open={filterAlertOpen}
        variant="warning"
        onClose={() => setFilterAlertOpen(false)}
      />

      {/* Data-ribbon "More" tool result (error / guidance). */}
      {dataToolMsg && (
        <div
          role="status"
          onClick={() => setDataToolMsg(null)}
          style={{
            position: "fixed",
            bottom: 56,
            left: "50%",
            transform: "translateX(-50%)",
            zIndex: 2000,
            maxWidth: 420,
            padding: "10px 16px",
            background: "#323232",
            color: "#fff",
            fontSize: 13,
            lineHeight: "18px",
            borderRadius: 6,
            boxShadow: "0 4px 16px rgba(0,0,0,0.24)",
            cursor: "pointer",
          }}
        >
          {dataToolMsg}
        </div>
      )}

      {/* WPS-style PivotTable warning toast — top-center, orange-bordered card
          with a warning glyph (matches the WPS reference). */}
      {pivotWarning && (
        <div
          role="alert"
          onClick={() => setPivotWarning(null)}
          style={{
            position: "fixed",
            top: 16,
            left: "50%",
            transform: "translateX(-50%)",
            zIndex: 2000,
            maxWidth: 760,
            display: "flex",
            alignItems: "center",
            gap: 12,
            padding: "14px 24px",
            background: "#fff7ef",
            border: "1px solid #e8954f",
            color: "#1f2329",
            fontSize: 15,
            lineHeight: "20px",
            borderRadius: 10,
            boxShadow: "0 6px 24px rgba(0,0,0,0.12)",
            cursor: "pointer",
          }}
        >
          <svg width="20" height="20" viewBox="0 0 20 20" fill="none" aria-hidden style={{ flexShrink: 0 }}>
            <path
              d="M10 2.5L18.5 17.5H1.5L10 2.5Z"
              fill="#f59e0b"
              stroke="#e8954f"
              strokeWidth="0.8"
              strokeLinejoin="round"
            />
            <rect x="9.1" y="8" width="1.8" height="5" rx="0.9" fill="#fff" />
            <rect x="9.1" y="14" width="1.8" height="1.8" rx="0.9" fill="#fff" />
          </svg>
          <span>{pivotWarning}</span>
        </div>
      )}

      {/* Import File Data dialog — opens from the Data Import pill in
          the Data ribbon. CSV is parsed natively; pasted/dropped grid
          writes starting at the active selection anchor. */}
      <ImportFileDataDialog
        open={importOpen}
        onClose={() => setImportOpen(false)}
        onImport={(grid) => {
          if (activeSheetId == null || grid.length === 0) return;
          const baseRow = Math.min(selection.anchor.row, selection.focus.row);
          const baseCol = Math.min(selection.anchor.col, selection.focus.col);
          const updates: {
            row: number;
            col: number;
            value: string;
            formula: string | null;
          }[] = [];
          for (let r = 0; r < grid.length; r++) {
            for (let c = 0; c < grid[r].length; c++) {
              updates.push({
                row: baseRow + r,
                col: baseCol + c,
                value: grid[r][c],
                formula: null,
              });
            }
          }
          if (updates.length > 0) void patchWithUndo(updates);
        }}
      />

      {/* Column / row header kebab menu — opens from the ··· button on
          any column or row header. */}
      <HeaderActionMenu
        open={headerMenu != null}
        anchorRect={headerMenu?.rect ?? null}
        axis={headerMenu?.axis ?? null}
        currentSize={
          headerMenu == null
            ? undefined
            : headerMenu.axis === "column"
              ? colWidthRows?.find((c) => c.col_index === headerMenu.index)?.width_px ??
                DEFAULT_COL_PX
              : rowHeightRows?.find((r) => r.row_index === headerMenu.index)?.height_px ??
                DEFAULT_ROW_PX
        }
        readOnly={docMode === "read"}
        onClose={() => setHeaderMenu(null)}
        onAction={handleHeaderAction}
      />

      {/* WPS-style header filter popover — opens when a header chevron
          is clicked in filter mode. Persists per-column allowed-value
          arrays in `columnFilters` and applies them via row-hiding. */}
      {activeSheetId != null && headerFilter && (
        <HeaderFilterPopover
          key={headerFilter.columnIdx}
          open={true}
          anchorRect={headerFilter.rect}
          cells={cells}
          columnIdx={headerFilter.columnIdx}
          rowRange={
            effectiveFilterRange
              ? {
                  startRow: effectiveFilterRange.startRow + 1,
                  endRow: effectiveFilterRange.endRow,
                }
              : undefined
          }
          currentFilter={
            columnConditions.has(headerFilter.columnIdx)
              ? { condition: columnConditions.get(headerFilter.columnIdx)! }
              : columnFilters.has(headerFilter.columnIdx)
                ? { allowedValues: columnFilters.get(headerFilter.columnIdx)! }
                : null
          }
          onClose={() => setHeaderFilter(null)}
          onApply={(filter) => {
            const next: ColFilterSnapshot =
              filter == null
                ? { kind: "none" }
                : "condition" in filter
                  ? { kind: "condition", condition: filter.condition }
                  : { kind: "items", allowed: filter.allowedValues };
            setColumnFilterUndoable(headerFilter.columnIdx, next);
          }}
          onSort={(dir) => void handleFilterSort(headerFilter.columnIdx, dir)}
        />
      )}

      {/* Find/Replace dialog (Batch 7) */}
      {activeSheetId != null && (
        <FindReplaceDialog
          open={findOpen}
          onClose={() => {
            setFindOpen(false);
            setSearchHits([]);
            setSearchActiveIdx(-1);
          }}
          sheetId={activeSheetId}
          initialTab={findTab}
          onGoTo={handleGoToRef}
          onHighlight={(matches, activeIdx) => {
            setSearchHits(matches);
            setSearchActiveIdx(activeIdx);
          }}
          onReplaceCells={(updates) =>
            patchWithUndo(updates.map((u) => ({ ...u, formula: null })))
          }
        />
      )}

      {/* Invalid Name Box reference → WPS "Tips" dialog. OK keeps the draft so
          the user can correct it; Cancel reverts to the active cell. */}
      <TipsDialog
        open={nameBoxTipOpen}
        message="Enter a valid reference location or a valid name for the selected area"
        onOk={() => setNameBoxTipOpen(false)}
        onCancel={() => {
          setNameBoxTipOpen(false);
          setNameBoxDraft(null);
        }}
      />

      {/* Mini floating toolbar (right-click / two-finger click) — edit mode only;
          read mode shows just the context menu (no formatting). */}
      {miniToolbar && docMode !== "read" && (
        <MiniToolbar
          x={miniToolbar.x}
          y={miniToolbar.y}
          variant={miniToolbar.editing ? "edit" : "full"}
          fontFamily={miniToolbar.caret?.fontFamily ?? activeFormat?.font_family ?? "宋体"}
          fontSize={miniToolbar.caret?.fontSize ?? activeFormat?.font_size ?? 11}
          isBold={miniToolbar.caret?.bold ?? activeFormat?.bold ?? false}
          isItalic={miniToolbar.caret?.italic ?? activeFormat?.italic ?? false}
          textColor={activeFormat?.text_color ?? ""}
          fillColor={activeFormat?.fill_color ?? ""}
          hAlign={activeFormat?.h_align ?? null}
          wrapOn={activeFormat?.wrap ?? false}
          borderColor={activeFormat?.border_color ?? undefined}
          borderStyle={activeFormat?.border_top ?? undefined}
          onClose={handleMiniClose}
          onCopy={handleCopy}
          onCut={handleCut}
          onPaste={handlePaste}
          // Style picks close the toolbar afterwards (so the cell update is
          // visible and typing resumes); A+/A- stay open for repeated nudges.
          onBold={() => { applyFormat({ bold: !(miniToolbar.caret?.bold ?? activeFormat?.bold) }); handleMiniClose(); }}
          onItalic={() => { applyFormat({ italic: !(miniToolbar.caret?.italic ?? activeFormat?.italic) }); handleMiniClose(); }}
          onFontFamily={(f) => { handleFontFamily(f); handleMiniClose(); }}
          onFontSize={(s) => { handleFontSize(s); handleMiniClose(); }}
          onFontSizeIncrease={handleFontSizeIncrease}
          onFontSizeDecrease={handleFontSizeDecrease}
          onTextColor={(c) => { applyFormat({ text_color: c } as CellFormatCreate); handleMiniClose(); }}
          onFillColor={(c) => applyFormat({ fill_color: c } as CellFormatCreate)}
          onAlign={(a) => applyFormat({ h_align: a } as CellFormatCreate)}
          onBorder={handleBorder}
          onWrapToggle={() => applyFormat({ wrap: !activeFormat?.wrap } as CellFormatCreate)}
          onMergeAll={handleMergeCenter}
          onMergeAcross={handleMergeByRow}
          onMergeVertical={handleMergeContent}
          onUnmerge={handleUnmerge}
          onAutoSum={handleAutoSum}
          onInsertSymbol={handleInsertSymbol}
          onInsertLink={handleInsertLink}
        />
      )}

      {/* Cell right-click context menu — opens below the toolbar. Hidden while
          editing (cursor in cell): WPS shows only the reduced toolbar then. */}
      {miniToolbar && !miniToolbar.editing && (
        <CellContextMenu
          x={miniToolbar.x}
          y={miniToolbar.y}
          onClose={handleMiniClose}
          onCopy={handleCopy}
          onCut={handleCut}
          onPaste={handlePaste}
          onInsert={(where) => {
            const row = selection.anchor.row;
            const col = selection.anchor.col;
            if (where === "rowAbove") void insertRows({ at: row, count: 1, direction: "above" });
            else if (where === "rowBelow") void insertRows({ at: row, count: 1, direction: "below" });
            else if (where === "colLeft") void insertColumns({ at: col, count: 1, direction: "above" });
            else void insertColumns({ at: col, count: 1, direction: "below" });
          }}
          onDelete={(what) => {
            if (what === "row") void deleteRows({ start: selection.anchor.row, count: 1 });
            else void deleteColumns({ start: selection.anchor.col, count: 1 });
          }}
          onClear={(what) => {
            if (what === "contents" || what === "all") clearSelectionContents();
            if (what === "formats" || what === "all") {
              void formatCells({ range: selectionToA1(selection), format: DEFAULT_FORMAT });
            }
          }}
          onSortAsc={() => void handleSort("asc")}
          onSortDesc={() => void handleSort("desc")}
          onNewComment={handleNewComment}
          onInsertLink={handleInsertLink}
          onFormatCells={() => setFormatCellsOpen(true)}
          onShowChanges={handleRecentChangesToCell}
          readOnly={docMode === "read"}
        />
      )}

      {/* Footer: single row — sheet tabs (left) + status controls (right) */}
      <div className="flex h-[32px] items-stretch border-t border-wps-border bg-wps-bg-grid-header">
        <SheetTabBar
          sheets={sheets}
          activeSheetId={activeSheetId}
          workbookId={workbookId}
          onSheetClick={switchSheet}
          onAddSheet={handleAddSheet}
          onActivateSheet={setActiveSheetId}
        />
        <StatusBar
          zoom={zoom}
          onZoomChange={setZoom}
          selectedCells={selectedCells}
          showHeadings={showHeadings}
          showGridlines={showGridlines}
          onToggleHeadings={(next) => void persistSheet({ view_headings: next })}
          onToggleGridlines={(next) => void persistSheet({ view_grid_lines: next })}
          eyeProtect={eyeProtect}
          onToggleEyeProtect={() => {
            const next = !eyeProtect;
            setEyeProtect(next);
            if (activeSheetId != null) void persistSheet({ view_eye_protect: next });
          }}
          highlightColor={highlightColor}
          onHighlightChange={(color) => {
            setHighlightColor(color);
            if (activeSheetId != null) void persistSheet({ view_highlight_color: color });
          }}
        />
      </div>

      </div>{/* end left column */}

      {/* 10px gutter between the grid and the comments panel — uses the grid
          chrome gray (not white) so it reads as part of the spreadsheet shell. */}
      {commentsSidebarOpen && (
        <div className="w-2.5 shrink-0 bg-wps-bg-grid-header" aria-hidden />
      )}

      {/* All Comments sidebar — in-flow sibling of the grid column so it
          pushes the grid narrower instead of overlaying the toolbar/canvas.
          Mirrors the WPS reference layout (et-component-task-pane sibling). */}
      <CommentsSidebar
        open={commentsSidebarOpen}
        sheetId={activeSheetId ?? null}
        workbookId={workbookId}
        resolvedViewNonce={resolvedViewNonce}
        filterResetNonce={commentFilterResetNonce}
        onNewComment={handleNewComment}
        onResolved={handleThreadResolved}
        activeKey={activeComment?.key ?? null}
        activeTileOpen={activeTileOpen}
        onActivateThread={handleActivateThread}
        onDeactivateThread={handleDeactivateThread}
        onClose={closeCommentsSidebar}
      />

      {/* Centered comment-navigation toast (no comments / first / last). */}
      <InfoToast message={commentToastMsg} />
      <InfoToast message={clipboardToastMsg} />
      <InfoToast message={comingSoonMsg} />

      {/* In-app input modal (replaces the native browser input dialog) */}
      <PromptModal
        open={promptModal != null}
        title={promptModal?.title ?? ""}
        defaultValue={promptModal?.defaultValue ?? ""}
        placeholder={promptModal?.placeholder}
        onSubmit={(v) => promptModal?.onSubmit(v)}
        onClose={() => setPromptModal(null)}
      />

      {/* "Thread resolved · View Comments" toast (resolve while sidebar closed). */}
      {resolveToastOpen && (
        <div className="pointer-events-auto fixed left-1/2 top-[118px] z-[2000] -translate-x-1/2">
          <div
            className="flex items-center gap-3 rounded-lg border px-4 py-2.5 text-[14px] text-wps-text-primary shadow-[0_6px_20px_0_rgba(13,13,13,0.12)]"
            style={{ background: "#EAF7EF", borderColor: "#A9D9BC" }}
          >
            <span className="flex h-[18px] w-[18px] shrink-0 items-center justify-center rounded-full bg-[#1A9F62]">
              <svg viewBox="0 0 16 16" width={11} height={11} fill="none" stroke="white" strokeWidth="2">
                <path d="M4 8.4l2.6 2.6L12 5" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </span>
            <span className="whitespace-nowrap">Thread resolved. View it in All Comments</span>
            <button
              type="button"
              onClick={viewResolvedComments}
              className="font-medium text-[#1F69E0] hover:underline"
            >
              View Comments
            </button>
            <button
              type="button"
              aria-label="Close"
              onClick={() => setResolveToastOpen(false)}
              className="flex h-5 w-5 items-center justify-center rounded text-wps-text-muted hover:bg-black/5"
            >
              <svg viewBox="0 0 16 16" width={11} height={11} fill="none" stroke="currentColor" strokeWidth="1.6">
                <path d="M4 4l8 8M12 4l-8 8" strokeLinecap="round" />
              </svg>
            </button>
          </div>
        </div>
      )}

      {/* Edit Chart sidebar — docked flex sibling, full height, contracts the
          grid to its left (instead of floating over it). */}
      {chartSidebar && activeSheetId != null && (() => {
        const c = [...persistedCharts, ...localCharts].find(
          (x) => x.id === chartSidebar.chartId,
        );
        if (!c) return null;
        return (
          <EditChartSidebar
            key={c.id}
            chartId={c.id}
            sheetId={c.sheet_id}
            chartType={c.type}
            chartSubtype={c.subtype ?? null}
            cells={cells}
            sheetName={activeSheet?.name ?? "Sheet1"}
            initialDataRange={c.data_range ?? null}
            initialTitle={c.title ?? null}
            initialSeriesJson={c.series_json ?? null}
            initialStyleSection={chartSidebar.section}
            sectionSeq={chartSidebar.seq}
            onClose={() => setChartSidebar(null)}
            inactive={chartSidebar.inactive ?? false}
            rangePicking={chartRangePick === c.id}
            rangeDraft={chartRangeDraft}
            onEnterRangePick={() => handleEnterChartRangePick(c.id)}
            onExitRangePick={handleExitChartRangePick}
          />
        );
      })()}

      {/* Right-side Conditional Formatting panel — full height, contracts left. */}
      {cfPanel && (
        <ConditionalFormattingPanel
          open={cfPanel !== null}
          initialCategory={cfPanel.category}
          initialCondition={cfPanel.condition}
          initialDatePeriod={cfPanel.datePeriod}
          initialOperator={cfPanel.operator}
          initialTopBottomMode={cfPanel.topBottomMode}
          editingRule={cfPanel.editingRule ?? null}
          selectionRange={selectionToA1(selection)}
          onClose={() => setCfPanel(null)}
          onApply={handleApplyCF}
          onManage={() => setManageCFOpen(true)}
        />
      )}

      {/* Manage Conditional Formatting dialog */}
      <ManageCFDialog
        open={manageCFOpen}
        sheetId={activeSheetId}
        onClose={() => setManageCFOpen(false)}
        onNewRule={() => {
          setManageCFOpen(false);
          setCfPanel({ category: "highlight", condition: "cell-value", datePeriod: "today" });
        }}
        onEditRule={(rule) => {
          setManageCFOpen(false);
          setCfPanel({ category: "highlight", condition: "cell-value", datePeriod: "today", editingRule: rule });
        }}
      />
      </div>{/* end horizontal split */}
    </div>
  );
}

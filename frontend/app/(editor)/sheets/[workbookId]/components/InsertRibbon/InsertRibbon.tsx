"use client";

/**
 * InsertRibbon — WPS Sheets Insert tab ribbon.
 *
 * 22 buttons (left-to-right):
 *   PivotTable | Cell | Row&Column | Checkbox | Drop-Down List | Picture | Link | Symbol
 *   Local Files | Comment | Document watermark | Dashboard
 *   [10 chart icons: column, line, pie, bar, area, scatter, stock, radar, combination, sparkline]
 *
 * Based on docs/reference/InsertRibbon/ribbon/* reference captures.
 * Mirrors HomeRibbon's outer container styling exactly.
 */

import { useRef, useEffect, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { useSWRConfig } from "swr";
import { useCreateChart } from "@/sheets/hooks/useSheetCharts";
import { useCheckboxes, useCreateCheckbox } from "@/sheets/hooks/useCheckboxes";
import { usePatchCells } from "@/sheets/hooks/useCells";
import { mutationFetcher } from "@/sheets/fetcher";
import type { SelectionRange } from "../../types";
import { buildChartCreatePayload } from "./chartInsert";
import {
  PivotTableInsertIcon,
  CellInsertIcon,
  RowColIcon,
  CheckboxInsertIcon,
  DropDownListIcon,
  PictureInsertIcon,
  LinkInsertIcon,
  SymbolInsertIcon,
  LocalFileIcon,
  CommentInsertIcon,
  WatermarkInsertIcon,
  DashboardInsertIcon,
  ChartColumnIcon,
  ChartLineIcon,
  ChartPieIcon,
  ChartBarIcon,
  ChartAreaIcon,
  ChartScatterIcon,
  ChartStockIcon,
  ChartRadarIcon,
  ChartCombinationIcon,
  ChartSparklineIcon,
  CaretDownIcon,
} from "@/sheets/ui/icons/InsertRibbonIcons";
import { CellInsertMenu } from "./CellInsertMenu";
import { RowColMenu } from "./RowColMenu";
import { CheckboxStyleMenu } from "./CheckboxStyleMenu";
import { DropDownListDialog } from "./DropDownListDialog";
import { SymbolPopover } from "./SymbolPopover";
import { ChartFlyout } from "./ChartFlyout";
import { useInsertRibbonState } from "./hooks";
import type { PopoverKey, ChartType } from "./types";

// ── Divider ───────────────────────────────────────────────────────────────────
function GroupDivider() {
  return <div className="mx-1 h-5 w-px shrink-0 self-center bg-wps-border" />;
}

// ── Popover anchor wrapper ────────────────────────────────────────────────────
interface PopoverAnchorProps {
  children: ReactNode;
  popover: ReactNode;
  isOpen: boolean;
  onClickOutside: () => void;
}

function PopoverAnchor({ children, popover, isOpen, onClickOutside }: PopoverAnchorProps) {
  const ref = useRef<HTMLDivElement>(null);
  const popoverRef = useRef<HTMLDivElement>(null);
  const [pos, setPos] = useState<{ left: number; top: number } | null>(null);

  // Compute the popover's viewport position from the anchor's rect so we can
  // render it via a portal at fixed coords. This bypasses the ribbon's
  // `overflow-x-auto` clipping (which forces overflow-y to compute to `auto`,
  // chopping any flyout that extends below the 38px-tall ribbon row).
  useEffect(() => {
    if (!isOpen || !ref.current) return;
    const rect = ref.current.getBoundingClientRect();
    setPos({ left: rect.left, top: rect.bottom + 2 });
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const handler = (e: MouseEvent) => {
      if (ref.current?.contains(e.target as Node)) return;
      if (popoverRef.current?.contains(e.target as Node)) return;
      const inDialog = e.composedPath().some(
        (el) => el instanceof Element && el.getAttribute("role") === "dialog",
      );
      if (inDialog) return;
      onClickOutside();
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, [isOpen, onClickOutside]);

  return (
    <div ref={ref} className="relative shrink-0">
      {children}
      {isOpen && pos && typeof document !== "undefined"
        ? createPortal(
            <div
              ref={popoverRef}
              style={{ position: "fixed", left: pos.left, top: pos.top, zIndex: 1000 }}
            >
              {popover}
            </div>,
            document.body,
          )
        : null}
    </div>
  );
}

// ── Simple ribbon button (icon + label + optional caret) ──────────────────────
interface RibbonItemButtonProps {
  label: string;
  icon: ReactNode;
  onClick?: () => void;
  active?: boolean;
  title?: string;
}

function RibbonItemButton({ label, icon, onClick, active, title }: RibbonItemButtonProps) {
  return (
    <button
      type="button"
      className={[
        "flex h-7 shrink-0 items-center gap-1 rounded px-1.5 text-[11px] transition-colors whitespace-nowrap",
        active
          ? "bg-gray-100 text-wps-text-primary"
          : "text-wps-text-secondary hover:bg-gray-100 hover:text-wps-text-primary",
        "cursor-pointer",
      ].join(" ")}
      onClick={onClick}
      title={title ?? label}
      aria-pressed={active}
    >
      <span className="flex h-4 w-4 shrink-0 items-center justify-center">
        {icon}
      </span>
      <span>{label}</span>
    </button>
  );
}

// ── Split button (main action + caret opens popover) ──────────────────────────
interface SplitButtonProps {
  label: string;
  icon: ReactNode;
  onMain?: () => void;
  onCaret: () => void;
  isCaretActive?: boolean;
  title?: string;
}

function SplitButton({ label, icon, onMain, onCaret, isCaretActive, title }: SplitButtonProps) {
  return (
    <div
      className={[
        "flex h-7 shrink-0 items-center rounded transition-colors",
        isCaretActive ? "bg-gray-100" : "hover:bg-gray-100",
      ].join(" ")}
    >
      {/* Main action part */}
      <button
        type="button"
        className="flex h-full items-center gap-1 rounded-l px-1.5 text-[11px] text-wps-text-secondary transition-colors hover:text-wps-text-primary whitespace-nowrap cursor-pointer"
        onClick={onMain}
        title={title ?? label}
      >
        <span className="flex h-4 w-4 shrink-0 items-center justify-center">
          {icon}
        </span>
        <span>{label}</span>
      </button>
      {/* Caret */}
      <button
        type="button"
        className="flex h-full items-center rounded-r px-0.5 text-wps-text-secondary transition-colors hover:text-wps-text-primary cursor-pointer"
        onClick={onCaret}
        title={`${label} options`}
        aria-haspopup="true"
        aria-expanded={isCaretActive}
      >
        <CaretDownIcon className="h-3 w-3" />
      </button>
    </div>
  );
}

// ── Single-icon chart button with caret ───────────────────────────────────────
interface ChartButtonProps {
  icon: ReactNode;
  label: string;
  onCaret: () => void;
  isCaretActive?: boolean;
  disabled?: boolean;
}

function ChartButton({ icon, label, onCaret, isCaretActive, disabled }: ChartButtonProps) {
  if (disabled) {
    return (
      <button
        type="button"
        disabled
        aria-disabled="true"
        title={`${label} (not yet available)`}
        className="flex h-7 w-[38px] shrink-0 items-center justify-center gap-0.5 rounded text-wps-text-secondary opacity-40 cursor-not-allowed"
      >
        <span className="flex h-4 w-4 shrink-0 items-center justify-center">{icon}</span>
        <CaretDownIcon className="h-2.5 w-2.5 shrink-0" />
      </button>
    );
  }
  return (
    <button
      type="button"
      className={[
        "flex h-7 w-[38px] shrink-0 items-center justify-center gap-0.5 rounded text-wps-text-secondary transition-colors hover:bg-gray-100 hover:text-wps-text-primary cursor-pointer",
        isCaretActive ? "bg-gray-100 text-wps-text-primary" : "",
      ].join(" ")}
      onClick={onCaret}
      title={label}
      aria-haspopup="true"
      aria-expanded={isCaretActive}
    >
      <span className="flex h-4 w-4 shrink-0 items-center justify-center">
        {icon}
      </span>
      <CaretDownIcon className="h-2.5 w-2.5 shrink-0" />
    </button>
  );
}

// ── Main component ────────────────────────────────────────────────────────────

/**
 * InsertRibbon props.
 * workbookId and activeSheetId are optional — passed from RibbonBody context.
 * They're needed to scope mutations (local-files upload, dashboard create).
 */
interface InsertRibbonProps {
  workbookId?: number | null;
  activeSheetId?: number | null;
  /** Sheet-wide default column width (px) — prefills the "Standard Column
   *  Width" field in the Row & Column menu with the true current default. */
  defaultColWidthPx?: number;
  /** Current cell selection on the active sheet — used to scope the chart's data. */
  selection?: SelectionRange | null;
  /** Last row/col with content — bounds full-row/col "Set Checkbox". */
  usedBounds?: { maxRow: number; maxCol: number };
  /** Keys ("row:col") of cells that already hold content. "Set Checkbox"
   *  skips these — a checkbox can only be placed on an empty cell. */
  nonEmptyCells?: Set<string>;
  /** Open the Create-Pivot dialog. Accepted from RibbonBody; the PivotTable
   *  button in this ribbon is currently disabled, so it's not wired yet. */
  onInsertPivot?: () => void;
  /** Insert a Unicode symbol at the active cell — appends + enters edit mode. */
  onInsertSymbol?: (ch: string) => void;
}

export function InsertRibbon({ activeSheetId, defaultColWidthPx, selection, usedBounds, nonEmptyCells, onInsertSymbol, onInsertPivot }: InsertRibbonProps) {
  const { openPopover, openMenu, closeAll } = useInsertRibbonState();

  // Active cell — the anchor of the current selection. Popovers that insert
  // a single thing (hyperlink, checkbox, symbol) target this cell.
  const activeCell = selection
    ? { row: selection.anchor.row, col: selection.anchor.col }
    : null;

  // Full selection rectangle (normalised corners) — Insert/Delete-cell shift
  // ops act on the whole selected range, not just the anchor.
  const cellRange = selection
    ? {
        r1: Math.min(selection.anchor.row, selection.focus.row),
        c1: Math.min(selection.anchor.col, selection.focus.col),
        r2: Math.max(selection.anchor.row, selection.focus.row),
        c2: Math.max(selection.anchor.col, selection.focus.col),
      }
    : null;

  // Data-layer mutations
  const { trigger: createChart } = useCreateChart(activeSheetId ?? 0);

  // ── Checkbox: Set / Clear over the selection (matches WPS). The entity marks
  // a cell AS a checkbox; the checked state is the cell value (1/0), set via a
  // normal cell patch so the formula bar shows the number. ────────────────────
  const { checkboxes } = useCheckboxes(activeSheetId ?? null);
  const { trigger: createCheckbox } = useCreateCheckbox(activeSheetId ?? 0);
  const { trigger: patchCells } = usePatchCells(activeSheetId ?? null);
  const { mutate } = useSWRConfig();

  async function handleSetCheckbox() {
    if (!activeSheetId || !cellRange) return closeAll();
    const { r1, c1 } = cellRange;
    let { r2, c2 } = cellRange;
    // A full-column header click selects rows 1..GRID_ROWS (and full-row =
    // cols 1..GRID_COLS). Setting checkboxes on all 1000 rows would fire ~1000
    // requests and render 1000 boxes — so bound a full col/row to the sheet's
    // used range (anchor cell as a floor, so an empty sheet still sets one).
    const GRID_ROWS = 1000;
    const GRID_COLS = 52;
    if (r2 >= GRID_ROWS) r2 = Math.max(usedBounds?.maxRow ?? r1, r1);
    if (c2 >= GRID_COLS) c2 = Math.max(usedBounds?.maxCol ?? c1, c1);
    // Hard safety cap so a huge used range (e.g. a 10k-row import) can't hang.
    const MAX_CELLS = 500;
    if ((r2 - r1 + 1) * (c2 - c1 + 1) > MAX_CELLS) {
      r2 = Math.min(r2, r1 + MAX_CELLS - 1);
      c2 = Math.min(c2, c1 + Math.max(0, Math.floor(MAX_CELLS / (r2 - r1 + 1)) - 1));
    }

    const existing = new Set(checkboxes.map((cb) => `${cb.row}:${cb.col}`));
    const creates: Promise<unknown>[] = [];
    const updates: { row: number; col: number; value: string; formula: null }[] = [];
    for (let r = r1; r <= r2; r++) {
      for (let c = c1; c <= c2; c++) {
        if (existing.has(`${r}:${c}`)) continue; // already a checkbox — keep its value
        if (nonEmptyCells?.has(`${r}:${c}`)) continue; // cell has content — no checkbox
        creates.push(
          createCheckbox({ sheet_id: activeSheetId, row: r, col: c, value: false, style: "default" }).catch(
            () => undefined,
          ),
        );
        updates.push({ row: r, col: c, value: "0", formula: null });
      }
    }
    await Promise.all(creates);
    if (updates.length) await patchCells({ updates }).catch(() => undefined);
    closeAll();
  }

  async function handleClearCheckbox() {
    if (!activeSheetId || !cellRange) return closeAll();
    const { r1, c1, r2, c2 } = cellRange;
    const toDelete = checkboxes.filter(
      (cb) => cb.row >= r1 && cb.row <= r2 && cb.col >= c1 && cb.col <= c2,
    );
    await Promise.all(
      toDelete.map((cb) =>
        mutationFetcher(`/api/sheets/checkboxes/${cb.id}`, { arg: { method: "DELETE" } }).catch(
          () => undefined,
        ),
      ),
    );
    const updates: { row: number; col: number; value: string; formula: null }[] = [];
    for (const cb of toDelete) updates.push({ row: cb.row, col: cb.col, value: "", formula: null });
    if (updates.length) await patchCells({ updates }).catch(() => undefined);
    mutate(`/api/sheets/sheets/${activeSheetId}/checkboxes`);
    closeAll();
  }

  // ── Insert-chart handler (selection-aware) ───────────────────────────────
  // Inserts a 480×300 chart anchored to the right of the current selection,
  // with `data_range` set to the selection's A1 notation so the renderer can
  // scope its data extraction to just those cells. Without an active selection,
  // falls back to anchoring at C2 with no data range (renderer uses viewport).
  function handleInsertChart(type: ChartType, subtypeKey: string) {
    if (!activeSheetId) return;
    // Selection-aware payload (anchor + data_range) — shared with the Home
    // ribbon's chart menu via buildChartCreatePayload so both render identically.
    createChart(buildChartCreatePayload(type, subtypeKey, selection ?? null)).catch(console.error);
  }


  // ── Popover toggle helper ─────────────────────────────────────────────────
  function toggle(key: PopoverKey) {
    openMenu(key);
  }

  const chartTypes: Array<{ type: ChartType; label: string; icon: ReactNode; popKey: PopoverKey }> = [
    { type: "column",      label: "Column",      icon: <ChartColumnIcon className="h-4 w-4" />,      popKey: "chart-column" },
    { type: "line",        label: "Line",        icon: <ChartLineIcon className="h-4 w-4" />,        popKey: "chart-line" },
    { type: "pie",         label: "Pie",         icon: <ChartPieIcon className="h-4 w-4" />,         popKey: "chart-pie" },
    { type: "bar",         label: "Bar",         icon: <ChartBarIcon className="h-4 w-4" />,         popKey: "chart-bar" },
    { type: "area",        label: "Area",        icon: <ChartAreaIcon className="h-4 w-4" />,        popKey: "chart-area" },
    { type: "scatter",     label: "Scatter",     icon: <ChartScatterIcon className="h-4 w-4" />,     popKey: "chart-scatter" },
    { type: "stock",       label: "Stock",       icon: <ChartStockIcon className="h-4 w-4" />,       popKey: "chart-stock" },
    { type: "radar",       label: "Radar",       icon: <ChartRadarIcon className="h-4 w-4" />,       popKey: "chart-radar" },
    { type: "combination", label: "Combination", icon: <ChartCombinationIcon className="h-4 w-4" />, popKey: "chart-combination" },
    { type: "sparkline",   label: "Sparkline",   icon: <ChartSparklineIcon className="h-4 w-4" />,   popKey: "chart-sparkline" },
  ];

  const scrollRef = useRef<HTMLDivElement>(null);
  const scrollBy = (dx: number) => {
    scrollRef.current?.scrollBy({ left: dx, behavior: "smooth" });
  };

  return (
    <div className="flex h-[38px] items-center bg-wps-bg-ribbon">
      <button
        type="button"
        aria-label="Scroll left"
        onClick={() => scrollBy(-200)}
        className="flex h-7 w-5 shrink-0 items-center justify-center text-wps-text-secondary hover:text-wps-text-primary cursor-pointer"
      >
        <svg viewBox="0 0 24 24" className="h-3 w-3" fill="currentColor"><path d="M15 6l-6 6 6 6V6z" /></svg>
      </button>

      <div
        ref={scrollRef}
        className="flex h-full flex-1 items-center overflow-x-auto px-1 scrollbar-hide"
      >

      {/* ── 1. PivotTable split button ──────────────────────────────────────── */}
      <SplitButton
        label="PivotTable"
        icon={<PivotTableInsertIcon className="h-4 w-4" />}
        onMain={() => onInsertPivot?.()}
        onCaret={() => onInsertPivot?.()}
      />

      {/* ── 2. Cell dropdown button ────────────────────────────────────────── */}
      <PopoverAnchor
        isOpen={openPopover === "cell"}
        onClickOutside={closeAll}
        popover={<CellInsertMenu onClose={closeAll} sheetId={activeSheetId ?? null} range={cellRange} />}
      >
        <SplitButton
          label="Cell"
          icon={<CellInsertIcon className="h-4 w-4" />}
          onMain={() => toggle("cell")}
          onCaret={() => toggle("cell")}
          isCaretActive={openPopover === "cell"}
        />
      </PopoverAnchor>

      {/* ── 3. Row & Column dropdown button ────────────────────────────────── */}
      <PopoverAnchor
        isOpen={openPopover === "row-col"}
        onClickOutside={closeAll}
        popover={<RowColMenu onClose={closeAll} sheetId={activeSheetId ?? null} cell={activeCell} selection={selection ?? null} defaultColWidthPx={defaultColWidthPx} />}
      >
        <SplitButton
          label="Row & Column"
          icon={<RowColIcon className="h-4 w-4" />}
          onMain={() => toggle("row-col")}
          onCaret={() => toggle("row-col")}
          isCaretActive={openPopover === "row-col"}
        />
      </PopoverAnchor>

      {/* ── 4. Checkbox split button ──────────────────────────────────────── */}
      <PopoverAnchor
        isOpen={openPopover === "checkbox"}
        onClickOutside={closeAll}
        popover={<CheckboxStyleMenu onSet={handleSetCheckbox} onClear={handleClearCheckbox} />}
      >
        <SplitButton
          label="Checkbox"
          icon={<CheckboxInsertIcon className="h-4 w-4" />}
          onMain={() => toggle("checkbox")}
          onCaret={() => toggle("checkbox")}
          isCaretActive={openPopover === "checkbox"}
        />
      </PopoverAnchor>

      {/* ── 5. Drop-Down List (single button, opens dialog) ──────────────── */}
      <PopoverAnchor
        isOpen={openPopover === "drop-down-list"}
        onClickOutside={closeAll}
        popover={<DropDownListDialog onClose={closeAll} sheetId={activeSheetId ?? null} cell={activeCell} range={cellRange} />}
      >
        <RibbonItemButton
          label="Drop-Down List"
          icon={<DropDownListIcon className="h-4 w-4" />}
          onClick={() => toggle("drop-down-list")}
          active={openPopover === "drop-down-list"}
        />
      </PopoverAnchor>

      <GroupDivider />

      {/* ── 6. Picture (DISABLED per user request) ───────────────────────── */}
      <button
        type="button"
        title="Picture (not yet available)"
        disabled
        aria-disabled="true"
        className="flex h-7 shrink-0 items-center gap-1 rounded px-2 text-[11px] text-wps-text-secondary opacity-40 cursor-not-allowed whitespace-nowrap"
      >
        <span className="flex h-4 w-4 shrink-0 items-center justify-center">
          <PictureInsertIcon className="h-4 w-4" />
        </span>
        <span>Picture</span>
        <CaretDownIcon className="h-2.5 w-2.5 shrink-0" />
      </button>

      {/* ── 7. Link (DISABLED per user request) ────────────────────────── */}
      <button
        type="button"
        title="Link (not yet available)"
        disabled
        aria-disabled="true"
        className="flex h-7 shrink-0 items-center gap-1 rounded px-2 text-[11px] text-wps-text-secondary opacity-40 cursor-not-allowed whitespace-nowrap"
      >
        <span className="flex h-4 w-4 shrink-0 items-center justify-center">
          <LinkInsertIcon className="h-4 w-4" />
        </span>
        <span>Link</span>
      </button>

      {/* ── 8. Symbol dropdown ────────────────────────────────────────────── */}
      <PopoverAnchor
        isOpen={openPopover === "symbol"}
        onClickOutside={closeAll}
        popover={<SymbolPopover onClose={closeAll} onInsert={onInsertSymbol} sheetId={activeSheetId ?? null} cell={activeCell} />}
      >
        <SplitButton
          label="Symbol"
          icon={<SymbolInsertIcon className="h-4 w-4" />}
          onMain={() => toggle("symbol")}
          onCaret={() => toggle("symbol")}
          isCaretActive={openPopover === "symbol"}
        />
      </PopoverAnchor>

      {/* ── 9. Local Files (DISABLED per user request) ─────────────────── */}
      <button
        type="button"
        title="Local Files (not yet available)"
        disabled
        aria-disabled="true"
        className="flex h-7 shrink-0 items-center gap-1 rounded px-2 text-[11px] text-wps-text-secondary opacity-40 cursor-not-allowed whitespace-nowrap"
      >
        <span className="flex h-4 w-4 shrink-0 items-center justify-center">
          <LocalFileIcon className="h-4 w-4" />
        </span>
        <span>Local Files</span>
      </button>

      {/* ── 10. Comment (DISABLED) ─────────────────────────────────────────── */}
      <button
        type="button"
        title="Comment (not yet available)"
        disabled
        aria-disabled="true"
        className="flex h-7 shrink-0 items-center gap-1 rounded px-2 text-wps-text-secondary opacity-40 cursor-not-allowed"
      >
        <span className="flex h-4 w-4 shrink-0 items-center justify-center">
          <CommentInsertIcon className="h-4 w-4" />
        </span>
        <span className="text-[13px] leading-none">Comment</span>
      </button>

      {/* ── 11. Document watermark (DISABLED per user request) ───────────── */}
      <button
        type="button"
        title="Document watermark (not yet available)"
        disabled
        aria-disabled="true"
        className="flex h-7 shrink-0 items-center gap-1 rounded px-2 text-[11px] text-wps-text-secondary opacity-40 cursor-not-allowed whitespace-nowrap"
      >
        <span className="flex h-4 w-4 shrink-0 items-center justify-center">
          <WatermarkInsertIcon className="h-4 w-4" />
        </span>
        <span>Document watermark</span>
      </button>

      <GroupDivider />

      {/* ── 12. Dashboard (DISABLED — not yet available) ────────────────────── */}
      <button
        type="button"
        title="Dashboard (not yet available)"
        disabled
        aria-disabled="true"
        className="flex h-8 shrink-0 items-center gap-1 rounded border border-wps-border px-2 text-[11px] text-wps-text-secondary opacity-40 cursor-not-allowed whitespace-nowrap"
      >
        <span className="flex h-4 w-4 shrink-0 items-center justify-center">
          <DashboardInsertIcon className="h-4 w-4" />
        </span>
        <span>Dashboard</span>
      </button>

      <GroupDivider />

      {/* ── 13-22. Chart family icons ──────────────────────────────────────── */}
      {/* Combination, Stock and Sparkline charts are disabled per product
          decision — render the icon greyed out with no flyout, matching the
          other disabled ribbon entries. */}
      {chartTypes.map(({ type, label, icon, popKey }) =>
        type === "combination" || type === "stock" || type === "sparkline" ? (
          <ChartButton
            key={type}
            icon={icon}
            label={label}
            onCaret={() => {}}
            disabled
          />
        ) : (
        <PopoverAnchor
          key={type}
          isOpen={openPopover === popKey}
          onClickOutside={closeAll}
          popover={
            <ChartFlyout
              chartType={type}
              onPick={handleInsertChart}
              onClose={closeAll}
            />
          }
        >
          <ChartButton
            icon={icon}
            label={label}
            onCaret={() => toggle(popKey)}
            isCaretActive={openPopover === popKey}
          />
        </PopoverAnchor>
        )
      )}

      {/* Spacer */}
      <div className="flex-1 shrink-0" />
      </div>

      <button
        type="button"
        aria-label="Scroll right"
        onClick={() => scrollBy(200)}
        className="flex h-7 w-5 shrink-0 items-center justify-center text-wps-text-secondary hover:text-wps-text-primary cursor-pointer"
      >
        <svg viewBox="0 0 24 24" className="h-3 w-3" fill="currentColor"><path d="M9 6l6 6-6 6V6z" /></svg>
      </button>
    </div>
  );
}

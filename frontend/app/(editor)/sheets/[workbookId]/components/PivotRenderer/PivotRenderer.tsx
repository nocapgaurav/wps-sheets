"use client";

/**
 * PivotRenderer — renders a saved PivotTable as an absolutely-positioned
 * overlay on the CellGrid, using the multi-field engine (computePivotModel).
 *
 * Supports any combination of N row fields (nested compact groups with
 * subtotals), N column fields (nested headers), and N value measures
 * (interleaved under each column tuple), plus the Display-tab settings
 * (layout, grand totals, subtotals, item-label repeat, blank rows, empty-cell
 * text). The row-field caret opens the Sort/By-Item dropdown; Filter-zone
 * fields render as Report Filters above the body.
 */

import { useMemo, useState } from "react";
import type { Cell } from "@/sheets/types/Cell";
import type { PivotTable } from "@/sheets/types/PivotTable";
import { deriveHeaderRow } from "@/sheets/utils/computePivot";
import {
  computePivotModel,
  type PivotModelCell,
  type PivotModelRow,
} from "@/sheets/utils/computePivotModel";
import { parseA1Range } from "@/sheets/utils/expandToDataRegion";
import { useUpdatePivotTable } from "@/sheets/hooks/usePivotTables";
import {
  getPivotRowItems,
  buildPivotFieldUpdate,
  buildReportFilterJson,
  reportFilterDisplay,
} from "@/sheets/utils/pivotFieldFilter";
import { PivotFieldDropdown, ReportFilterDropdown } from "../PivotFieldDropdown";
import type {
  PivotRowConfig,
  PivotColConfig,
  PivotValueConfig,
  PivotFilterConfig,
} from "@/sheets/types/PivotTable";
import { PivotTablePlaceholder } from "./PivotTablePlaceholder";
import { THEME_COLOR_PALETTE } from "../PivotTableFieldsPanel/pivotPanelTokens";

/** Theme styling derived from a pivot's theme_color_index (Display tab). Index
 *  0 = plain (white header, gridlines); >0 = colored header + banded rows. */
interface PivotTheme {
  headerBg: string;
  headerText: string;
  bandBg: string | null;
  totalBg: string | null;
  border: string;
}
function pivotTheme(index: number | null | undefined): PivotTheme {
  const c = index && index > 0 ? THEME_COLOR_PALETTE[index] : null;
  if (!c) {
    return { headerBg: HEADER_BG, headerText: TEXT, bandBg: null, totalBg: null, border: CELL_BORDER };
  }
  return {
    headerBg: c,
    headerText: "#ffffff",
    bandBg: `${c}14`, // ~8% tint — banded data rows
    totalBg: `${c}33`, // ~20% tint — grand total / subtotal rows
    border: `${c}66`,
  };
}

const DEFAULT_COL_WIDTH = 70;
const DEFAULT_ROW_HEIGHT = 20;
const ROW_HEADER_WIDTH = 40;
const COL_HEADER_HEIGHT = 17;

const CELL_BORDER = "rgba(13, 13, 13, 0.35)";
const ACCENT_BORDER = "#20804E";
const HEADER_BG = "#ffffff";
const TEXT = "rgba(13, 13, 13, 0.9)";

const ROW_LABEL_W = 90;
const VALUE_COL_W = 95;

interface PivotRendererProps {
  pivot: PivotTable;
  sourceCells: Cell[];
  cellWidthMap: Map<number, number>;
  rowHeightMap: Map<number, number>;
  rowHeaderWidth?: number;
  colHeaderHeight?: number;
  displayIndex?: number;
  /** Clicking the rendered pivot opens its Fields panel (WPS/Excel parity). */
  onActivate?: () => void;
}

function safeParseJson<T>(json: string | null | undefined, fallback: T): T {
  if (!json) return fallback;
  try {
    return JSON.parse(json) as T;
  } catch {
    return fallback;
  }
}

export function PivotRenderer({
  pivot,
  sourceCells,
  cellWidthMap,
  rowHeightMap,
  rowHeaderWidth = ROW_HEADER_WIDTH,
  colHeaderHeight = COL_HEADER_HEIGHT,
  displayIndex,
  onActivate,
}: PivotRendererProps) {
  // ── Position ─────────────────────────────────────────────────────────────
  const top = useMemo(() => {
    let y = colHeaderHeight;
    for (let r = 1; r < pivot.anchor_row; r++) y += rowHeightMap.get(r) ?? DEFAULT_ROW_HEIGHT;
    return y;
  }, [pivot.anchor_row, rowHeightMap, colHeaderHeight]);

  const left = useMemo(() => {
    let x = rowHeaderWidth;
    for (let c = 1; c < pivot.anchor_col; c++) x += cellWidthMap.get(c) ?? DEFAULT_COL_WIDTH;
    return x;
  }, [pivot.anchor_col, cellWidthMap, rowHeaderWidth]);

  // ── Config ────────────────────────────────────────────────────────────────
  const rowsCfg = useMemo(() => safeParseJson<PivotRowConfig[]>(pivot.rows_json, []), [pivot.rows_json]);
  const colsCfg = useMemo(() => safeParseJson<PivotColConfig[]>(pivot.cols_json, []), [pivot.cols_json]);
  const valuesCfg = useMemo(() => safeParseJson<PivotValueConfig[]>(pivot.values_json, []), [pivot.values_json]);
  const filtersCfg = useMemo(() => safeParseJson<PivotFilterConfig[]>(pivot.filters_json, []), [pivot.filters_json]);

  // CRITICAL: limit sourceCells to the pivot's source_range before computing,
  // else stray cells elsewhere on the sheet become phantom "(blank)" rows.
  const rangeFilteredCells = useMemo(() => {
    const bounds = parseA1Range(pivot.source_range);
    if (!bounds) return sourceCells;
    return sourceCells.filter(
      (c) =>
        c.row >= bounds.startRow &&
        c.row <= bounds.endRow &&
        c.col >= bounds.startCol &&
        c.col <= bounds.endCol,
    );
  }, [sourceCells, pivot.source_range]);

  const headerRow = useMemo(() => deriveHeaderRow(rangeFilteredCells), [rangeFilteredCells]);

  const model = useMemo(
    () =>
      computePivotModel(
        rangeFilteredCells,
        headerRow,
        { rows: rowsCfg, cols: colsCfg, values: valuesCfg, filters: filtersCfg },
        {
          layout: pivot.layout,
          showGrandTotalRows: pivot.show_grand_total_rows,
          showGrandTotalCols: pivot.show_grand_total_cols,
          showSubtotals: pivot.show_subtotals,
          itemLabelRepeat: pivot.item_label_repeat,
          insertBlankRow: pivot.insert_blank_row,
          emptyCellEnabled: pivot.empty_cell_enabled,
          emptyCellText: pivot.empty_cell_text,
          errorValueEnabled: pivot.error_value_enabled,
          errorValueText: pivot.error_value_text,
        },
      ),
    [
      rangeFilteredCells,
      headerRow,
      rowsCfg,
      colsCfg,
      valuesCfg,
      filtersCfg,
      pivot.layout,
      pivot.show_grand_total_rows,
      pivot.show_grand_total_cols,
      pivot.show_subtotals,
      pivot.item_label_repeat,
      pivot.insert_blank_row,
      pivot.empty_cell_enabled,
      pivot.empty_cell_text,
      pivot.error_value_enabled,
      pivot.error_value_text,
    ],
  );

  // ── Row-field dropdown (Sort + By Item) — on the first row field ──────────
  const { trigger: updatePivot } = useUpdatePivotTable(pivot.id);
  const [fieldMenuRect, setFieldMenuRect] = useState<DOMRect | null>(null);
  // Collapsed row-group keys (expand/collapse) — transient UI state.
  const [collapsed, setCollapsed] = useState<Set<string>>(new Set());
  const rowField = rowsCfg[0]?.field ?? "";
  const rowItems = useMemo(
    () => (rowField ? getPivotRowItems(rangeFilteredCells, headerRow, rowField) : []),
    [rangeFilteredCells, headerRow, rowField],
  );
  const currentSort: "ascending" | "descending" =
    rowsCfg[0]?.sort === "descending" ? "descending" : "ascending";
  const currentInclude = filtersCfg.find((f) => f.field === rowField)?.include_values ?? null;

  const handleFieldApply = (sort: "ascending" | "descending", includeKeys: string[]) => {
    void updatePivot(
      buildPivotFieldUpdate({
        rowsJson: pivot.rows_json,
        filtersJson: pivot.filters_json,
        rowField,
        sort,
        includeKeys,
        totalItemCount: rowItems.length,
      }),
    );
  };

  // ── Report Filter area ─────────────────────────────────────────────────
  const fieldRoleSet = useMemo(() => {
    const s = new Set<string>();
    rowsCfg.forEach((r) => s.add(r.field));
    colsCfg.forEach((c) => s.add(c.field));
    valuesCfg.forEach((v) => s.add(v.field));
    return s;
  }, [rowsCfg, colsCfg, valuesCfg]);

  const reportFilters = useMemo(
    () =>
      filtersCfg
        .filter((f) => !fieldRoleSet.has(f.field))
        .map((f) => {
          const items = getPivotRowItems(rangeFilteredCells, headerRow, f.field);
          return {
            field: f.field,
            items,
            include: f.include_values,
            display: reportFilterDisplay(items, f.include_values),
          };
        }),
    [filtersCfg, fieldRoleSet, rangeFilteredCells, headerRow],
  );

  const [reportMenu, setReportMenu] = useState<{ field: string; rect: DOMRect } | null>(null);
  const handleReportApply = (field: string, includeKeys: string[]) => {
    const items = getPivotRowItems(rangeFilteredCells, headerRow, field);
    void updatePivot({
      filters_json: buildReportFilterJson(pivot.filters_json, field, includeKeys, items.length),
    });
  };

  if (model.isEmpty || (!model.bodyRows.length && !model.headerRows.length)) {
    return (
      <PivotTablePlaceholder title={`PivotTable${displayIndex ?? pivot.id}`} left={left} top={top} />
    );
  }

  const totalCols = model.labelColCount + model.dataColCount;
  const theme = pivotTheme(pivot.theme_color_index);

  // ── Autofit column widths (Display "Autofit column width on update") ──────
  const colWidths = ((): number[] => {
    const n = model.labelColCount + model.dataColCount;
    if (!pivot.autofit_column_width) {
      return Array.from({ length: n }, (_, i) =>
        i < model.labelColCount ? ROW_LABEL_W : VALUE_COL_W,
      );
    }
    const maxChars = new Array<number>(n).fill(0);
    const consider = (ci: number, chars: number) => {
      if (ci >= 0 && ci < n) maxChars[ci] = Math.max(maxChars[ci], chars);
    };
    for (const br of model.bodyRows) br.cells.forEach((c, ci) => consider(ci, (c.text ?? "").length));
    // Header: distribute spanning-cell text across the columns it covers.
    for (const hr of model.headerRows) {
      let col = 0;
      for (const cell of hr) {
        const span = cell.span ?? 1;
        const per = Math.ceil((cell.text ?? "").length / span);
        for (let s = 0; s < span; s++) consider(col + s, per);
        col += span;
      }
    }
    return maxChars.map((ch, i) => {
      const min = i < model.labelColCount ? 60 : 50;
      return Math.min(240, Math.max(min, ch * 7 + 16));
    });
  })();
  const totalWidth = colWidths.reduce((a, b) => a + b, 0);

  // ── Expand / collapse (Display "Show expand/collapse buttons") ────────────
  const keyOf = (path: string[]) => path.join(" ");
  const isHidden = (row: PivotModelRow): boolean => {
    const p = row.rowPath;
    if (!p || p.length <= 1) return false;
    for (let k = 1; k < p.length; k++) {
      if (collapsed.has(keyOf(p.slice(0, k)))) return true;
    }
    return false;
  };
  const visibleRows = model.bodyRows.filter((r) => !isHidden(r));
  const toggleCollapse = (path: string[]) =>
    setCollapsed((prev) => {
      const next = new Set(prev);
      const k = keyOf(path);
      if (next.has(k)) next.delete(k);
      else next.add(k);
      return next;
    });

  return (
    <div
      className="absolute z-[5] pointer-events-auto"
      style={{ top, left, cursor: onActivate ? "pointer" : undefined }}
      onClick={onActivate}
    >
      {reportFilters.length > 0 && (
        <div style={{ marginBottom: 6, fontFamily: "'Times New Roman', Times, serif", fontSize: 12 }}>
          {reportFilters.map((rf) => (
            <div key={rf.field} style={{ display: "flex", marginBottom: 2 }}>
              <div
                style={{
                  width: ROW_LABEL_W,
                  height: 20,
                  display: "flex",
                  alignItems: "center",
                  padding: "0 4px",
                  background: HEADER_BG,
                  boxShadow: `inset 0 0 0 1px ${ACCENT_BORDER}`,
                  color: TEXT,
                  overflow: "hidden",
                  textOverflow: "ellipsis",
                  whiteSpace: "nowrap",
                }}
              >
                {rf.field}
              </div>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setReportMenu({ field: rf.field, rect: e.currentTarget.getBoundingClientRect() });
                }}
                style={{
                  width: 130,
                  height: 20,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  gap: 4,
                  padding: "0 4px",
                  background: HEADER_BG,
                  boxShadow: `inset 0 0 0 1px ${ACCENT_BORDER}`,
                  color: TEXT,
                  cursor: "pointer",
                  font: "inherit",
                }}
              >
                <span style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                  {rf.display}
                </span>
                <Caret />
              </button>
            </div>
          ))}
        </div>
      )}

      <table
        style={{
          borderCollapse: "collapse",
          tableLayout: "fixed",
          fontFamily: "'Times New Roman', Times, serif",
          fontSize: 12,
          color: TEXT,
          background: HEADER_BG,
          width: totalWidth,
          boxShadow: `0 0 0 1px ${ACCENT_BORDER}`,
        }}
      >
        <colgroup>
          {colWidths.map((w, i) => (
            <col key={`c-${i}`} style={{ width: w }} />
          ))}
        </colgroup>
        <thead>
          {model.headerRows.map((hr, ri) => (
            <tr key={`h-${ri}`}>
              {hr.map((cell, ci) => (
                <ThCell key={ci} cell={cell} firstCol={ci === 0 && ri === 0} theme={theme}>
                  {cell.caret ? (
                    <HeaderLabel
                      label={cell.text}
                      caretColor={theme.headerText === "#ffffff" ? "#ffffff" : ACCENT_BORDER}
                      onCaretClick={rowField ? (rect) => setFieldMenuRect(rect) : undefined}
                    />
                  ) : (
                    cell.text
                  )}
                </ThCell>
              ))}
            </tr>
          ))}
        </thead>
        <tbody>
          {visibleRows.map((br, ri) => (
            <tr key={`b-${ri}`}>
              {br.cells.map((cell, ci) => (
                <TdCell
                  key={ci}
                  cell={cell}
                  firstCol={ci === 0}
                  theme={theme}
                  rowKind={br.kind}
                  band={ri % 2 === 1}
                  toggle={
                    ci === 0 && pivot.show_expand_collapse && br.collapsible && br.rowPath
                      ? {
                          collapsed: collapsed.has(keyOf(br.rowPath)),
                          onToggle: () => toggleCollapse(br.rowPath!),
                        }
                      : undefined
                  }
                />
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      <span style={{ display: "none" }}>{totalCols}</span>

      <PivotFieldDropdown
        open={fieldMenuRect != null}
        anchorRect={fieldMenuRect}
        fieldName={rowField}
        items={rowItems}
        currentSort={currentSort}
        currentIncludeKeys={currentInclude}
        onClose={() => setFieldMenuRect(null)}
        onApply={handleFieldApply}
      />

      {reportMenu && (
        <ReportFilterDropdown
          open
          anchorRect={reportMenu.rect}
          fieldName={reportMenu.field}
          items={reportFilters.find((rf) => rf.field === reportMenu.field)?.items ?? []}
          currentIncludeKeys={reportFilters.find((rf) => rf.field === reportMenu.field)?.include ?? null}
          onClose={() => setReportMenu(null)}
          onApply={(keys) => handleReportApply(reportMenu.field, keys)}
        />
      )}
    </div>
  );
}

// ── Sub-components ─────────────────────────────────────────────────────────

function ThCell({
  cell,
  firstCol,
  theme,
  children,
}: {
  cell: PivotModelCell;
  firstCol?: boolean;
  theme: PivotTheme;
  children: React.ReactNode;
}) {
  return (
    <th
      colSpan={cell.span}
      rowSpan={cell.rowSpan}
      style={{
        height: 19,
        padding: "0 3px",
        background: theme.headerBg,
        color: theme.headerText,
        textAlign: cell.align ?? "left",
        verticalAlign: "middle",
        fontWeight: 700,
        fontSize: 12,
        lineHeight: "19px",
        borderTop: `1px solid ${theme.border}`,
        borderBottom: `1px solid ${theme.border}`,
        borderRight: `1px solid ${theme.border}`,
        borderLeft: firstCol ? `1px solid ${theme.border}` : "none",
        whiteSpace: "nowrap",
        overflow: "hidden",
        textOverflow: "ellipsis",
      }}
    >
      {children}
    </th>
  );
}

function TdCell({
  cell,
  firstCol,
  theme,
  rowKind,
  band,
  toggle,
}: {
  cell: PivotModelCell;
  firstCol?: boolean;
  theme: PivotTheme;
  rowKind: string;
  band?: boolean;
  toggle?: { collapsed: boolean; onToggle: () => void };
}) {
  const bg =
    rowKind === "grand" || rowKind === "subtotal"
      ? theme.totalBg ?? undefined
      : band
        ? theme.bandBg ?? undefined
        : undefined;
  return (
    <td
      style={{
        height: 19,
        padding: "0 3px",
        paddingLeft: firstCol ? 3 + (cell.indent ?? 0) * 12 : 3,
        textAlign: cell.align ?? "left",
        fontWeight: cell.bold ? 700 : 400,
        fontSize: 12,
        lineHeight: "19px",
        background: bg,
        borderBottom: `1px solid ${theme.border}`,
        borderRight: `1px solid ${theme.border}`,
        borderLeft: firstCol ? `1px solid ${theme.border}` : "none",
        whiteSpace: "nowrap",
        overflow: "hidden",
        textOverflow: "ellipsis",
      }}
    >
      {toggle && (
        <button
          type="button"
          aria-label={toggle.collapsed ? "Expand" : "Collapse"}
          onClick={(e) => {
            e.stopPropagation();
            toggle.onToggle();
          }}
          style={{
            display: "inline-flex",
            alignItems: "center",
            justifyContent: "center",
            width: 11,
            height: 11,
            marginRight: 3,
            border: "1px solid rgba(13,13,13,0.45)",
            borderRadius: 2,
            background: "#fff",
            font: "700 10px/9px monospace",
            color: "rgba(13,13,13,0.8)",
            cursor: "pointer",
            verticalAlign: "middle",
          }}
        >
          {toggle.collapsed ? "+" : "−"}
        </button>
      )}
      {cell.text}
    </td>
  );
}

function Caret({ color = ACCENT_BORDER }: { color?: string }) {
  return (
    <svg width="9" height="9" viewBox="0 0 10 10" fill="none" aria-hidden>
      <path d="M2 4L5 7L8 4" stroke={color} strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" fill="none" />
    </svg>
  );
}

function HeaderLabel({
  label,
  onCaretClick,
  caretColor,
}: {
  label: string;
  onCaretClick?: (rect: DOMRect) => void;
  caretColor?: string;
}) {
  return (
    <span style={{ display: "inline-flex", alignItems: "center", gap: 4, width: "100%" }}>
      <span style={{ flex: 1, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
        {label}
      </span>
      {onCaretClick ? (
        <button
          type="button"
          aria-label={`Sort and filter ${label}`}
          onClick={(e) => {
            e.stopPropagation();
            onCaretClick(e.currentTarget.getBoundingClientRect());
          }}
          style={{
            display: "inline-flex",
            alignItems: "center",
            justifyContent: "center",
            border: "none",
            background: "transparent",
            padding: 0,
            cursor: "pointer",
          }}
        >
          <Caret color={caretColor} />
        </button>
      ) : (
        <Caret color={caretColor} />
      )}
    </span>
  );
}

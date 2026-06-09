"use client";

// Bridge between our app's create-pivot flow and the rl_ms_excel-ported
// PivotTableFieldsPanel. Responsibilities:
//   - Derive `sourceFields: PivotField[]` from the source range's header row
//     (row 1 of the range).
//   - Hold the in-memory PivotTableConfig (4-zone: filters/rows/cols/values).
//   - Persist EVERY change to backend — both zone config (rows_json,
//     cols_json, values_json, filters_json) and the full Display-tab state
//     (theme_color_index, layout, show_subtotals, show_row_headers,
//     show_column_headers, item_label_repeat, show_expand_collapse,
//     insert_blank_row, empty_cell_*, error_value_*, autofit_column_width,
//     preserve_cell_formatting).
//   - On re-open (initialPivotId or matching pivot in usePivotTables), seed
//     the local state from the server row so the panel reflects DB truth.

import { useEffect, useMemo, useRef, useState } from "react";
import type { Cell } from "@/sheets/types/Cell";
import {
  useCreatePivotTable,
  useUpdatePivotTable,
  useDeletePivotTable,
  usePivotTables,
} from "@/sheets/hooks/usePivotTables";
import { mutationFetcher } from "@/sheets/fetcher";
import type { UndoEntry } from "@/sheets/hooks/useUndoRedo";
import type { PivotTable, PivotTableCreate } from "@/sheets/types/PivotTable";
import { PivotFieldsPanelWPS } from "./PivotFieldsPanelWPS";
import { ModifyPivotSourceDialog } from "../ModifyPivotSourceDialog";
import {
  DEFAULT_DISPLAY_SETTINGS,
  type PivotDisplaySettings,
} from "./pivotPanelTypes";
import type { PivotField, PivotTableConfig } from "@/sheets/pivot/types";
import {
  expandToDataRegion,
  parseA1Range,
  regionToA1,
} from "@/sheets/utils/expandToDataRegion";

interface PivotTableFieldsPanelHostProps {
  open: boolean;
  onClose: () => void;
  sheetId: number;
  anchorRow: number;
  anchorCol: number;
  /** Source range in A1 notation (e.g. "A1:E20" or "Sheet1!A1:E20"). */
  sourceRange: string;
  /** All cells in the active sheet — used to read source field headers. */
  cells: Cell[];
  /** If provided, the host edits this existing pivot instead of creating one. */
  initialPivotId?: number | null;
  /** Retarget the data source to a (possibly different) sheet — the parent
   *  resolves the sheet NAME in the range to a sheet id, persists both
   *  source_range + source_sheet_id, and re-points the panel's cells at the
   *  new sheet. Without this the Modify dialog can't switch sheets. */
  onRetargetSource?: (range: string) => void;
  /** Sheet that holds the source data (null = same sheet as the pivot). Used to
   *  scope the green source outline to the correct sheet. */
  sourceSheetId?: number | null;
  /** Show/hide the green source outline on the grid while the Modify dialog is
   *  open. Called with the current range + source sheet, or (null, _) to hide. */
  onSourceHighlight?: (range: string | null, sourceSheetId: number | null) => void;
  /** Notifies the parent when the Modify dialog opens/closes, so it can let the
   *  user re-pick the source range by selecting on the grid. */
  onModifyOpenChange?: (open: boolean) => void;
  /** Live grid selection (A1) — mirrored into the Modify dialog's range input
   *  so dragging on the grid changes the source range. */
  liveSelectionRange?: string;
  /** Push a reversible entry onto the editor's undo stack (Cmd+Z support).
   *  Pivot undo is scoped to create↔delete only — undoing right after the
   *  pivot is created removes it; deleting it can be undone to bring it back.
   *  Within-panel field drags PATCH the pivot and are NOT granularly undoable
   *  (a single Cmd+Z reverses the whole create/delete, not individual drags). */
  pushUndo?: (entry: UndoEntry) => void;
}

/** Map a saved pivot row → its create payload (to recreate it on undo). */
function pivotRowToCreate(r: PivotTable): PivotTableCreate {
  return {
    anchor_row: r.anchor_row,
    anchor_col: r.anchor_col,
    source_range: r.source_range,
    source_sheet_id: r.source_sheet_id,
    rows_json: r.rows_json,
    cols_json: r.cols_json,
    values_json: r.values_json,
    filters_json: r.filters_json,
    layout: r.layout,
    show_grand_total_rows: r.show_grand_total_rows,
    show_grand_total_cols: r.show_grand_total_cols,
    theme_color_index: r.theme_color_index,
    show_subtotals: r.show_subtotals,
    show_row_headers: r.show_row_headers,
    show_column_headers: r.show_column_headers,
    item_label_repeat: r.item_label_repeat,
    show_expand_collapse: r.show_expand_collapse,
    insert_blank_row: r.insert_blank_row,
    empty_cell_enabled: r.empty_cell_enabled,
    empty_cell_text: r.empty_cell_text,
    error_value_enabled: r.error_value_enabled,
    error_value_text: r.error_value_text,
    autofit_column_width: r.autofit_column_width,
    preserve_cell_formatting: r.preserve_cell_formatting,
  };
}

const PIVOT_FLAT_BASE = "/api/sheets/pivot-tables";

/** Strip sheet prefix from a range string. "Sheet1!A1:E20" → "A1:E20". */
function stripSheetPrefix(range: string): string {
  const bang = range.indexOf("!");
  return bang >= 0 ? range.slice(bang + 1) : range;
}

/** A1 letters → 1-indexed column. "A" → 1, "AA" → 27. */
function colLettersToIndex(letters: string): number {
  let n = 0;
  for (const ch of letters.toUpperCase()) {
    const c = ch.charCodeAt(0);
    if (c < 65 || c > 90) return 0;
    n = n * 26 + (c - 64);
  }
  return n;
}

/** Parse `A1:E20` or `$A$1:$E$20` into 1-indexed bounds. */
function parseRange(range: string): {
  startRow: number;
  startCol: number;
  endRow: number;
  endCol: number;
} | null {
  const m = stripSheetPrefix(range)
    .toUpperCase()
    .replace(/\$/g, "")
    .match(/^([A-Z]+)(\d+):([A-Z]+)(\d+)$/);
  if (!m) return null;
  const startCol = colLettersToIndex(m[1]);
  const startRow = parseInt(m[2], 10);
  const endCol = colLettersToIndex(m[3]);
  const endRow = parseInt(m[4], 10);
  if (!startCol || !endCol) return null;
  return { startRow, startCol, endRow, endCol };
}

// Value "Show As" mode ↔ backend show_as enum.
const SHOWAS_TO_BACKEND: Record<string, string> = {
  "No Calculation": "normal",
  "% of Column Total": "percent_of_col",
  "% of Row Total": "percent_of_row",
  "% of Grand Total": "percent_of_total",
  Index: "index",
};
const BACKEND_TO_SHOWAS: Record<string, NonNullable<PivotField["showAs"]>> = {
  normal: "No Calculation",
  percent_of_col: "% of Column Total",
  percent_of_row: "% of Row Total",
  percent_of_total: "% of Grand Total",
  index: "Index",
};

/** Rebuild the in-memory PivotTableConfig (4 zones) from a saved pivot row. */
function configFromRow(
  row: {
    rows_json: string;
    cols_json: string;
    values_json: string;
    filters_json: string;
  },
  sourceFields: PivotField[],
): PivotTableConfig {
  const byName = new Map(sourceFields.map((f) => [f.name, f]));
  const safe = <T,>(json: string): T[] => {
    try {
      const v = JSON.parse(json);
      return Array.isArray(v) ? (v as T[]) : [];
    } catch {
      return [];
    }
  };
  const base = (name: string): PivotField => ({
    index: byName.get(name)?.index ?? 0,
    name,
    isNumeric: byName.get(name)?.isNumeric,
  });
  const sortOrder = (s: string): "asc" | "desc" | undefined =>
    s === "descending" ? "desc" : s === "ascending" ? "asc" : undefined;

  const rows = safe<{ field: string; sort: string; show_subtotals?: boolean }>(row.rows_json).map(
    (r) => ({
      ...base(r.field),
      sortOrder: sortOrder(r.sort),
      summary: r.show_subtotals === false ? "no summary" : "Auto",
    }),
  );
  const columns = safe<{ field: string; sort: string; show_subtotals?: boolean }>(row.cols_json).map(
    (c) => ({
      ...base(c.field),
      sortOrder: sortOrder(c.sort),
      summary: c.show_subtotals === false ? "no summary" : "Auto",
    }),
  );
  const values = safe<{ field: string; summarize_by: string; show_as?: string }>(row.values_json).map(
    (v) => ({
      ...base(v.field),
      sumtype: (v.summarize_by || "sum").toUpperCase() as PivotField["sumtype"],
      showAs: BACKEND_TO_SHOWAS[v.show_as ?? "normal"] ?? "No Calculation",
    }),
  );
  const filters = safe<{ field: string; include_values: string[] }>(row.filters_json).map((f) => ({
    ...base(f.field),
    selectedValues: f.include_values ?? [],
  }));
  return { filters, rows, columns, values };
}

export function PivotTableFieldsPanelHost({
  open,
  onClose,
  sheetId,
  anchorRow,
  anchorCol,
  sourceRange,
  cells,
  initialPivotId,
  onRetargetSource,
  sourceSheetId,
  onSourceHighlight,
  onModifyOpenChange,
  liveSelectionRange,
  pushUndo,
}: PivotTableFieldsPanelHostProps) {
  // Resolve the effective source range. Same WPS / Excel "Current Region"
  // logic the page applies on create — but we also run it on RE-OPEN as a
  // safety net: if the stored source_range is a single cell, or if it
  // points to a region with zero filled cells, expand to the surrounding
  // contiguous data block. This makes the host self-heal old pivot rows
  // that were saved before the auto-expansion fix landed.
  // The user can change the data source via the "Modify PivotTable" dialog;
  // that override takes precedence over the range the panel was opened with.
  const [sourceOverride, setSourceOverride] = useState<string | null>(null);
  const [modifyOpen, setModifyOpen] = useState(false);
  const baseSourceRange = sourceOverride ?? sourceRange;

  const effectiveRange = useMemo(() => {
    const initial = parseA1Range(baseSourceRange);
    if (!initial) return baseSourceRange;
    // Count filled cells inside the requested range.
    let filled = 0;
    for (const c of cells) {
      if (
        c.row >= initial.startRow &&
        c.row <= initial.endRow &&
        c.col >= initial.startCol &&
        c.col <= initial.endCol &&
        (c.formula?.trim() ||
          (c.computed_value != null && c.computed_value !== "") ||
          (c.value != null && c.value !== ""))
      ) {
        filled += 1;
      }
    }
    const isSingleCell =
      initial.startRow === initial.endRow && initial.startCol === initial.endCol;
    if (!isSingleCell && filled > 0) return baseSourceRange;
    const region = expandToDataRegion(cells, initial.startRow, initial.startCol);
    if (!region) return baseSourceRange;
    // Containment guard: when the seed cell ITSELF has data we only adopt the
    // expanded region if it still covers the seed (refining a real pick). But
    // when the requested range is ENTIRELY EMPTY (e.g. the Data Source defaulted
    // to the cursor at Q5:R5), expandToDataRegion jumps to the sheet's real data
    // block — that IS the "Recommended" range, so adopt it unconditionally.
    // Without this, an empty cursor range stuck as the Data Source and the field
    // list came up blank.
    const contains =
      initial.startRow >= region.startRow &&
      initial.startRow <= region.endRow &&
      initial.startCol >= region.startCol &&
      initial.startCol <= region.endCol;
    if (filled > 0 && !contains) return baseSourceRange;
    // Preserve "Sheet1!" prefix if the caller had one.
    const prefix = baseSourceRange.includes("!") ? baseSourceRange.split("!")[0] + "!" : "";
    return prefix + regionToA1(region);
  }, [cells, baseSourceRange]);

  // Derive source fields from row 1 of the EFFECTIVE source range.
  const sourceFields = useMemo<PivotField[]>(() => {
    const bounds = parseRange(effectiveRange);
    if (!bounds) return [];
    const cellByKey = new Map<string, Cell>();
    for (const c of cells) cellByKey.set(`${c.row}:${c.col}`, c);
    const out: PivotField[] = [];
    for (let c = bounds.startCol; c <= bounds.endCol; c++) {
      const header = cellByKey.get(`${bounds.startRow}:${c}`);
      const sampleNext = cellByKey.get(`${bounds.startRow + 1}:${c}`);
      const name =
        (header?.computed_value ?? header?.value ?? "")?.toString().trim() ||
        `Field${c - bounds.startCol + 1}`;
      const sample = sampleNext?.computed_value ?? sampleNext?.value;
      const isNumeric =
        typeof sample === "number" ||
        (typeof sample === "string" && sample !== "" && !isNaN(Number(sample)));
      out.push({ index: c - bounds.startCol, name, isNumeric });
    }
    return out;
  }, [cells, effectiveRange]);

  const emptyConfig = useMemo<PivotTableConfig>(
    () => ({ filters: [], rows: [], columns: [], values: [] }),
    [],
  );
  const [config, setConfig] = useState<PivotTableConfig>(emptyConfig);
  const [display, setDisplayState] = useState<PivotDisplaySettings>(DEFAULT_DISPLAY_SETTINGS);
  useEffect(() => {
    if (open) {
      setConfig(emptyConfig);
      setDisplayState(DEFAULT_DISPLAY_SETTINGS);
      setSourceOverride(null);
      setModifyOpen(false);
    }
  }, [open, emptyConfig]);
  // Drop any source override when switching to a different pivot.
  useEffect(() => {
    setSourceOverride(null);
  }, [initialPivotId]);

  // Drive the grid's green source outline: visible only while the Modify dialog
  // is open, tracking the current effective range. Always hide on close/unmount.
  useEffect(() => {
    if (modifyOpen) onSourceHighlight?.(effectiveRange, sourceSheetId ?? null);
    else onSourceHighlight?.(null, sourceSheetId ?? null);
    return () => onSourceHighlight?.(null, sourceSheetId ?? null);
  }, [modifyOpen, effectiveRange, sourceSheetId, onSourceHighlight]);

  // Tell the parent when the Modify dialog opens/closes so it can route grid
  // selections into the dialog (re-pick the source range by dragging).
  useEffect(() => {
    onModifyOpenChange?.(modifyOpen);
    return () => onModifyOpenChange?.(false);
  }, [modifyOpen, onModifyOpenChange]);

  const { trigger: createPivot } = useCreatePivotTable(sheetId);
  const [pivotId, setPivotId] = useState<number | null>(initialPivotId ?? null);
  useEffect(() => {
    setPivotId(initialPivotId ?? null);
  }, [initialPivotId]);
  const { trigger: updatePivot } = useUpdatePivotTable(pivotId ?? 0);
  const { trigger: deletePivot } = useDeletePivotTable(pivotId ?? 0);

  // Sheet-scoped index used for the title ("PivotTable1", "PivotTable2"…).
  const { items: sheetPivots, mutate: pivotsRefresh } = usePivotTables(sheetId);

  // Latest full row for the active pivot — kept fresh so undo/redo can recreate
  // the pivot with its current config (field drags PATCH the row in place and
  // aren't individually undoable, so we snapshot the live state at undo time).
  const latestRowRef = useRef<PivotTable | null>(null);
  useEffect(() => {
    if (pivotId == null) {
      latestRowRef.current = null;
      return;
    }
    const row = sheetPivots.find((p) => p.id === pivotId);
    if (row) latestRowRef.current = row;
  }, [sheetPivots, pivotId]);

  // Register a create↔delete undo entry the first time a pivot is created in
  // this panel session. Undo deletes the pivot (snapshotting its latest state
  // first); redo recreates it and re-captures the new id (id-swap safe across
  // repeated undo→redo→undo). Guarded so it fires once per created pivot.
  const createUndoFor = useRef<number | null>(null);
  const pendingRecreateRef = useRef<PivotTableCreate | null>(null);
  const registerCreateUndo = (createdId: number) => {
    if (!pushUndo || createUndoFor.current === createdId) return;
    createUndoFor.current = createdId;
    let liveId = createdId;
    pushUndo({
      undo: async () => {
        const snap = latestRowRef.current;
        if (snap) pendingRecreateRef.current = pivotRowToCreate(snap);
        await mutationFetcher(`${PIVOT_FLAT_BASE}/${liveId}`, { arg: { method: "DELETE" } });
        await pivotsRefresh();
      },
      do: async () => {
        const payload = pendingRecreateRef.current;
        if (!payload) return;
        const re = await createPivot(payload);
        if (re?.id != null) {
          liveId = re.id;
          setPivotId(re.id);
        }
        await pivotsRefresh();
      },
    });
  };
  const sheetIndex = useMemo(() => {
    if (pivotId == null) return sheetPivots.length + 1;
    const i = sheetPivots.findIndex((p) => p.id === pivotId);
    return i >= 0 ? i + 1 : sheetPivots.length + 1;
  }, [sheetPivots, pivotId]);

  // Self-heal: if the effective range differs from the stored one (i.e. we
  // auto-expanded a stale single-cell range), write the corrected range
  // back to the DB on the first open. Without this the user would see the
  // right fields in the panel but the DB row would still hold "O12".
  const healedIdRef = useRef<number | null>(null);
  useEffect(() => {
    if (!open || pivotId == null) return;
    if (healedIdRef.current === pivotId) return;
    if (effectiveRange === sourceRange) return;
    healedIdRef.current = pivotId;
    void updatePivot({ source_range: effectiveRange });
  }, [open, pivotId, effectiveRange, sourceRange, updatePivot]);

  // Seed local state from server row whenever we land on an existing pivot.
  // Without this, opening the panel for a saved pivot would briefly show
  // DEFAULT_DISPLAY_SETTINGS instead of what the user previously persisted —
  // AND the four zones (rows/cols/values/filters) would appear EMPTY, which is
  // exactly the "only the first value field is recognised" symptom: the panel
  // was being reset to a blank config on every open instead of reflecting the
  // saved pivot. We rebuild the in-memory PivotTableConfig from the JSON
  // columns here so re-selecting a pivot shows all its placed fields.
  const seededIdRef = useRef<number | null>(null);
  useEffect(() => {
    if (!open || pivotId == null) return;
    if (seededIdRef.current === pivotId) return;
    const row = sheetPivots.find((p) => p.id === pivotId);
    if (!row) return;
    seededIdRef.current = pivotId;
    setConfig(configFromRow(row, sourceFields));
    setDisplayState({
      themeColorIndex: row.theme_color_index ?? 0,
      layout: row.layout,
      showGrandTotalRows: row.show_grand_total_rows,
      showGrandTotalCols: row.show_grand_total_cols,
      showSubtotals: row.show_subtotals,
      showRowHeaders: row.show_row_headers,
      showColumnHeaders: row.show_column_headers,
      itemLabelRepeat: row.item_label_repeat,
      showExpandCollapse: row.show_expand_collapse,
      insertBlankRow: row.insert_blank_row,
      emptyCellEnabled: row.empty_cell_enabled,
      emptyCellText: row.empty_cell_text,
      errorValueEnabled: row.error_value_enabled,
      errorValueText: row.error_value_text,
      autofitColumnWidth: row.autofit_column_width,
      preserveCellFormatting: row.preserve_cell_formatting,
    });
  }, [open, pivotId, sheetPivots, sourceFields]);

  // ── Persistence helpers ─────────────────────────────────────────────────

  // Single-flight queue: if a request is in-flight, stash the latest payload
  // and flush it once the current request settles (so no change is silently
  // dropped when the user moves fields quickly).
  type ConfigPayload = {
    anchor_row: number;
    anchor_col: number;
    source_range: string;
    rows_json: string;
    cols_json: string;
    values_json: string;
    filters_json: string;
  };
  const inFlightRef = useRef(false);
  const pendingPayloadRef = useRef<ConfigPayload | null>(null);

  const flushPayload = (payload: ConfigPayload, currentPivotId: number | null) => {
    inFlightRef.current = true;
    pendingPayloadRef.current = null;
    const done = () => {
      inFlightRef.current = false;
      // If a newer payload arrived while we were in-flight, dispatch it now.
      const pending = pendingPayloadRef.current;
      if (pending) {
        // pivotId may have been set by a just-completed create — read from
        // the ref copy captured in the closure.
        flushPayload(pending, currentPivotId);
      }
    };
    if (currentPivotId == null) {
      void createPivot(payload).then(
        (created) => {
          if (created?.id) {
            currentPivotId = created.id;
            setPivotId(created.id);
            registerCreateUndo(created.id);
          }
          done();
        },
        done,
      );
    } else {
      void updatePivot(payload).then(done, done);
    }
  };

  const handleConfigChange = (next: PivotTableConfig) => {
    setConfig(next);
    const payload: ConfigPayload = {
      anchor_row: anchorRow,
      anchor_col: anchorCol,
      source_range: effectiveRange,
      rows_json: JSON.stringify(
        next.rows.map((f) => ({
          field: f.name,
          sort:
            f.sortOrder === "desc"
              ? "descending"
              : f.sortOrder === "asc"
                ? "ascending"
                : "none",
          show_subtotals: f.summary !== "no summary",
        })),
      ),
      cols_json: JSON.stringify(
        next.columns.map((f) => ({
          field: f.name,
          sort:
            f.sortOrder === "desc"
              ? "descending"
              : f.sortOrder === "asc"
                ? "ascending"
                : "none",
          show_subtotals: f.summary !== "no summary",
        })),
      ),
      values_json: JSON.stringify(
        next.values.map((f) => ({
          field: f.name,
          summarize_by: (f.sumtype ?? "SUM").toLowerCase(),
          show_as: SHOWAS_TO_BACKEND[f.showAs ?? "No Calculation"] ?? "normal",
        })),
      ),
      filters_json: JSON.stringify(
        next.filters.map((f) => ({
          field: f.name,
          include_values: f.selectedValues ?? [],
        })),
      ),
    };

    if (inFlightRef.current) {
      // Queue the latest payload — previous pending is discarded (last-write wins).
      pendingPayloadRef.current = payload;
      return;
    }
    flushPayload(payload, pivotId);
  };

  // Map UI camelCase keys → backend snake_case payload.
  const displayToPayload = (next: PivotDisplaySettings) => ({
    theme_color_index: next.themeColorIndex,
    layout: next.layout,
    show_grand_total_rows: next.showGrandTotalRows,
    show_grand_total_cols: next.showGrandTotalCols,
    show_subtotals: next.showSubtotals,
    show_row_headers: next.showRowHeaders,
    show_column_headers: next.showColumnHeaders,
    item_label_repeat: next.itemLabelRepeat,
    show_expand_collapse: next.showExpandCollapse,
    insert_blank_row: next.insertBlankRow,
    empty_cell_enabled: next.emptyCellEnabled,
    empty_cell_text: next.emptyCellText,
    error_value_enabled: next.errorValueEnabled,
    error_value_text: next.errorValueText,
    autofit_column_width: next.autofitColumnWidth,
    preserve_cell_formatting: next.preserveCellFormatting,
  });

  const handleDisplayChange = (next: PivotDisplaySettings) => {
    setDisplayState(next);
    const payload = displayToPayload(next);
    if (pivotId == null) {
      // No pivot yet — create one with the full display payload so settings
      // never get lost between first open and first field-drag.
      void createPivot({
        anchor_row: anchorRow,
        anchor_col: anchorCol,
        source_range: effectiveRange,
        rows_json: "[]",
        cols_json: "[]",
        values_json: "[]",
        filters_json: "[]",
        ...payload,
      }).then((created) => {
        if (created?.id) {
          setPivotId(created.id);
          registerCreateUndo(created.id);
        }
      });
    } else {
      void updatePivot(payload);
    }
  };

  const handleDelete = () => {
    if (pivotId == null) {
      onClose();
      return;
    }
    // Capture the full row BEFORE deleting so undo can recreate it exactly.
    const snap = latestRowRef.current ?? sheetPivots.find((p) => p.id === pivotId) ?? null;
    const recreatePayload = snap ? pivotRowToCreate(snap) : null;
    // `liveId` tracks the current id: undo recreates (NEW id), redo deletes the
    // live one — so undo→redo→undo stays consistent (id-swap safe).
    let liveId = pivotId;
    void deletePivot()
      .then(() => {
        if (pushUndo && recreatePayload) {
          // This pivot is now gone — drop any stale create-undo for its id so a
          // later Cmd+Z doesn't try to re-delete it.
          createUndoFor.current = null;
          pushUndo({
            do: async () => {
              await mutationFetcher(`${PIVOT_FLAT_BASE}/${liveId}`, { arg: { method: "DELETE" } });
              await pivotsRefresh();
            },
            undo: async () => {
              const re = await createPivot(recreatePayload);
              if (re?.id != null) liveId = re.id;
              await pivotsRefresh();
            },
          });
        }
        onClose();
      })
      .catch(() => onClose());
  };

  // Eager-create lock reset on close so reopening the panel for a brand new
  // selection can create a fresh pivot.
  useEffect(() => {
    if (!open) {
      seededIdRef.current = null;
    }
  }, [open]);

  // Apply a new data-source range chosen in the Modify dialog: override the
  // panel's range (re-derives fields) and persist it to the saved pivot.
  const handleSourceConfirm = (range: string) => {
    setSourceOverride(range);
    setModifyOpen(false);
    if (onRetargetSource) {
      // Parent owns the retarget: it resolves the sheet name → id, persists
      // source_range + source_sheet_id together, and re-points the panel's
      // cells at the new sheet (so the field list reflects the new data).
      onRetargetSource(range);
    } else if (pivotId != null) {
      void updatePivot({ source_range: range });
    }
  };

  if (!open) return null;

  return (
    <>
      <PivotFieldsPanelWPS
        title={`PivotTable${sheetIndex}`}
        sourceRangeLabel={effectiveRange}
        sourceFields={sourceFields}
        config={config}
        onConfigChange={handleConfigChange}
        display={display}
        onDisplayChange={handleDisplayChange}
        onClose={onClose}
        onDelete={handleDelete}
        cells={cells}
        onEditSource={() => setModifyOpen(true)}
      />
      <ModifyPivotSourceDialog
        isOpen={modifyOpen}
        initialRange={effectiveRange}
        currentSelectionRange={liveSelectionRange}
        onClose={() => setModifyOpen(false)}
        onConfirm={handleSourceConfirm}
      />
    </>
  );
}

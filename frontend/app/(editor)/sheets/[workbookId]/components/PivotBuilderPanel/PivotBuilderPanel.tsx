"use client";

/**
 * PivotBuilderPanel — modal dialog for creating a PivotTable.
 *
 * FOUNDATION: Adapted from rl_components/excel/components/CreatePivotTableDialog
 * and rl_components/excel/components/PivotTableFieldsPanel (drag-drop zone logic).
 * Layout customised to match the project's spec: 4-panel layout with live preview.
 */

import { useState, useCallback, useEffect, useMemo } from "react";
import { createPortal } from "react-dom";
import type {
  PivotLayout,
  PivotRowConfig,
  PivotColConfig,
  PivotValueConfig,
  PivotFilterConfig,
} from "@/sheets/types/PivotTable";
import { useCells } from "@/sheets/hooks/useCells";
import { useCreatePivotTable } from "@/sheets/hooks/usePivotTables";
import { deriveHeaderRow } from "@/sheets/utils/computePivot";
import { PivotPreviewTable } from "./PivotPreviewTable";

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

type ZoneKey = "rows" | "cols" | "values" | "filters";

interface ZoneField {
  field: string;
  /** For values: summarize_by */
  summarize_by?: string;
  sort?: "ascending" | "descending" | "none";
  show_subtotals?: boolean;
  include_values?: string[];
  show_as?: string;
}

interface PivotBuilderPanelProps {
  open: boolean;
  onClose: () => void;
  sheetId: number;
  anchorRow?: number;
  anchorCol?: number;
  defaultSourceRange?: string;
}

// ---------------------------------------------------------------------------
// Small helpers / sub-atoms
// ---------------------------------------------------------------------------

function CloseBtn({ onClick }: { onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      className="flex items-center justify-center w-6 h-6 rounded hover:bg-gray-100 text-gray-500 hover:text-gray-800 transition-colors"
      aria-label="Close"
    >
      ✕
    </button>
  );
}

function FieldPill({
  label,
  onRemove,
  draggable,
  onDragStart,
  onDragEnd,
  onDragOver,
  onDrop,
}: {
  label: string;
  onRemove: () => void;
  draggable?: boolean;
  onDragStart?: React.DragEventHandler;
  onDragEnd?: React.DragEventHandler;
  onDragOver?: React.DragEventHandler;
  onDrop?: React.DragEventHandler;
}) {
  return (
    <div
      className="flex items-center gap-1 bg-[#e8f0fe] border border-[#bcd0f7] rounded px-1.5 py-0.5 text-[11px] text-[#1a73e8] cursor-grab select-none"
      draggable={draggable}
      onDragStart={onDragStart}
      onDragEnd={onDragEnd}
      onDragOver={onDragOver}
      onDrop={onDrop}
    >
      <span className="text-gray-400 text-[10px]">⠿</span>
      <span className="truncate max-w-[90px]">{label}</span>
      <button
        onClick={onRemove}
        className="ml-0.5 text-gray-400 hover:text-red-500 text-[10px] leading-none"
        title={`Remove ${label}`}
      >
        ✕
      </button>
    </div>
  );
}

// ---------------------------------------------------------------------------
// DropZone
// ---------------------------------------------------------------------------

interface DropZoneProps {
  label: string;
  fields: ZoneField[];
  zone: ZoneKey;
  onDrop: (zone: ZoneKey, field: string) => void;
  onRemove: (zone: ZoneKey, field: string) => void;
}

function DropZone({ label, fields, zone, onDrop, onRemove }: DropZoneProps) {
  const [over, setOver] = useState(false);

  const handleDragOver: React.DragEventHandler = (e) => {
    e.preventDefault();
    setOver(true);
  };
  const handleDragLeave = () => setOver(false);
  const handleDrop: React.DragEventHandler = (e) => {
    e.preventDefault();
    setOver(false);
    const fieldName = e.dataTransfer.getData("text/plain");
    if (fieldName) onDrop(zone, fieldName);
  };

  return (
    <div className="flex flex-col gap-1">
      <span className="text-[10px] font-semibold uppercase tracking-wide text-gray-500">
        {label}
      </span>
      <div
        className={[
          "min-h-[48px] border rounded p-1 flex flex-wrap gap-1 transition-colors",
          over
            ? "border-[#1a73e8] bg-[#f0f5ff]"
            : "border-[#d0d7de] bg-[#fafbfc]",
        ].join(" ")}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
      >
        {fields.length === 0 && (
          <span className="text-[10px] text-gray-400 self-center w-full text-center">
            Drop fields here
          </span>
        )}
        {fields.map((f) => (
          <FieldPill
            key={f.field}
            label={
              zone === "values"
                ? `${(f.summarize_by ?? "sum").toUpperCase()} of ${f.field}`
                : f.field
            }
            onRemove={() => onRemove(zone, f.field)}
          />
        ))}
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Main component
// ---------------------------------------------------------------------------

export function PivotBuilderPanel({
  open,
  onClose,
  sheetId,
  anchorRow = 1,
  anchorCol = 1,
  defaultSourceRange = "",
}: PivotBuilderPanelProps) {
  // ── Source range + cell data ─────────────────────────────────────────────
  const [sourceRange, setSourceRange] = useState(defaultSourceRange);

  // Reset when dialog re-opens
  useEffect(() => {
    if (open) setSourceRange(defaultSourceRange);
  }, [open, defaultSourceRange]);

  const { cells: sourceCells } = useCells(
    sheetId,
    sourceRange || null,
  );

  const headerRow = useMemo(
    () => deriveHeaderRow(sourceCells),
    [sourceCells],
  );

  // ── Zone state ───────────────────────────────────────────────────────────
  const [rowFields, setRowFields] = useState<ZoneField[]>([]);
  const [colFields, setColFields] = useState<ZoneField[]>([]);
  const [valueFields, setValueFields] = useState<ZoneField[]>([]);
  const [filterFields, setFilterFields] = useState<ZoneField[]>([]);

  // ── Layout options ───────────────────────────────────────────────────────
  const [layout, setLayout] = useState<PivotLayout>("compact");
  const [showGrandTotalRows, setShowGrandTotalRows] = useState(true);
  const [showGrandTotalCols, setShowGrandTotalCols] = useState(true);

  // ── Mutation ─────────────────────────────────────────────────────────────
  const { trigger: createPivot, isMutating } = useCreatePivotTable(sheetId);

  // ── Drag from field list ─────────────────────────────────────────────────
  const handleFieldDragStart = useCallback(
    (e: React.DragEvent, fieldName: string) => {
      e.dataTransfer.setData("text/plain", fieldName);
      e.dataTransfer.effectAllowed = "copy";
    },
    [],
  );

  // ── Drop into zone ────────────────────────────────────────────────────────
  const handleZoneDrop = useCallback(
    (zone: ZoneKey, fieldName: string) => {
      const makeField = (name: string): ZoneField => ({
        field: name,
        sort: "ascending",
        show_subtotals: true,
        summarize_by: "sum",
        show_as: "normal",
        include_values: [],
      });

      const removeFn = (arr: ZoneField[]) =>
        arr.filter((f) => f.field !== fieldName);

      // Remove from all zones first (move semantics)
      setRowFields((p) => removeFn(p));
      setColFields((p) => removeFn(p));
      setValueFields((p) => removeFn(p));
      setFilterFields((p) => removeFn(p));

      // Add to target zone
      switch (zone) {
        case "rows":
          setRowFields((p) => [...removeFn(p), makeField(fieldName)]);
          break;
        case "cols":
          setColFields((p) => [...removeFn(p), makeField(fieldName)]);
          break;
        case "values":
          setValueFields((p) => [...p, makeField(fieldName)]);
          break;
        case "filters":
          setFilterFields((p) => [...removeFn(p), makeField(fieldName)]);
          break;
      }
    },
    [],
  );

  // ── Remove from zone ──────────────────────────────────────────────────────
  const handleZoneRemove = useCallback(
    (zone: ZoneKey, fieldName: string) => {
      switch (zone) {
        case "rows":
          setRowFields((p) => p.filter((f) => f.field !== fieldName));
          break;
        case "cols":
          setColFields((p) => p.filter((f) => f.field !== fieldName));
          break;
        case "values":
          setValueFields((p) => p.filter((f) => f.field !== fieldName));
          break;
        case "filters":
          setFilterFields((p) => p.filter((f) => f.field !== fieldName));
          break;
      }
    },
    [],
  );

  // ── OK handler ────────────────────────────────────────────────────────────
  const handleOk = useCallback(async () => {
    const rowsJson: PivotRowConfig[] = rowFields.map((f) => ({
      field: f.field,
      sort: (f.sort as PivotRowConfig["sort"]) ?? "ascending",
      show_subtotals: f.show_subtotals ?? true,
    }));
    const colsJson: PivotColConfig[] = colFields.map((f) => ({
      field: f.field,
      sort: (f.sort as PivotColConfig["sort"]) ?? "ascending",
      show_subtotals: f.show_subtotals ?? true,
    }));
    const valuesJson: PivotValueConfig[] = valueFields.map((f) => ({
      field: f.field,
      summarize_by: (f.summarize_by as PivotValueConfig["summarize_by"]) ?? "sum",
      show_as: (f.show_as as PivotValueConfig["show_as"]) ?? "normal",
    }));
    const filtersJson: PivotFilterConfig[] = filterFields.map((f) => ({
      field: f.field,
      include_values: f.include_values ?? [],
    }));

    await createPivot({
      anchor_row: anchorRow,
      anchor_col: anchorCol,
      source_range: sourceRange,
      rows_json: JSON.stringify(rowsJson),
      cols_json: JSON.stringify(colsJson),
      values_json: JSON.stringify(valuesJson),
      filters_json: JSON.stringify(filtersJson),
      layout,
      show_grand_total_rows: showGrandTotalRows,
      show_grand_total_cols: showGrandTotalCols,
    });
    onClose();
  }, [
    rowFields, colFields, valueFields, filterFields,
    anchorRow, anchorCol, sourceRange, layout,
    showGrandTotalRows, showGrandTotalCols,
    createPivot, onClose,
  ]);

  // ── Derived preview props ─────────────────────────────────────────────────
  const previewRows: import("@/sheets/types/PivotTable").PivotRowConfig[] =
    rowFields.map((f) => ({
      field: f.field,
      sort: (f.sort as PivotRowConfig["sort"]) ?? "ascending",
      show_subtotals: f.show_subtotals ?? true,
    }));
  const previewCols: import("@/sheets/types/PivotTable").PivotColConfig[] =
    colFields.map((f) => ({
      field: f.field,
      sort: (f.sort as PivotColConfig["sort"]) ?? "ascending",
      show_subtotals: f.show_subtotals ?? true,
    }));
  const previewValues: import("@/sheets/types/PivotTable").PivotValueConfig[] =
    valueFields.map((f) => ({
      field: f.field,
      summarize_by: (f.summarize_by as PivotValueConfig["summarize_by"]) ?? "sum",
      show_as: (f.show_as as PivotValueConfig["show_as"]) ?? "normal",
    }));
  const previewFilters: import("@/sheets/types/PivotTable").PivotFilterConfig[] =
    filterFields.map((f) => ({
      field: f.field,
      include_values: f.include_values ?? [],
    }));

  if (!open) return null;

  return createPortal(
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30">
      <div className="bg-white rounded-lg shadow-2xl border border-[#107C41] w-[820px] max-h-[90vh] flex flex-col overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-4 py-2.5 border-b border-gray-200 bg-[#f5f5f5] flex-shrink-0">
          <span className="text-sm font-semibold text-gray-800">
            Create PivotTable
          </span>
          <CloseBtn onClick={onClose} />
        </div>

        {/* Body — 3 columns */}
        <div className="flex flex-1 overflow-hidden">
          {/* Left col: Source range + Field list */}
          <div className="w-[220px] flex-shrink-0 flex flex-col border-r border-gray-200 overflow-hidden">
            {/* Source range */}
            <div className="px-3 py-2 border-b border-gray-100 flex-shrink-0">
              <label className="block text-[10px] font-semibold text-gray-500 uppercase mb-1">
                Source Range
              </label>
              <input
                type="text"
                value={sourceRange}
                onChange={(e) => setSourceRange(e.target.value)}
                placeholder="e.g. A1:D100"
                className="w-full h-6 px-1.5 border border-gray-300 rounded text-xs text-gray-800 outline-none focus:border-[#1a73e8]"
                spellCheck={false}
              />
            </div>

            {/* Field list */}
            <div className="flex flex-col flex-1 overflow-hidden">
              <div className="px-3 pt-2 pb-1 flex-shrink-0">
                <span className="text-[10px] font-semibold uppercase text-gray-500">
                  Available Fields
                </span>
              </div>
              <div className="flex-1 overflow-y-auto px-2 pb-2">
                {headerRow.length === 0 && (
                  <p className="text-[11px] text-gray-400 px-1 pt-1">
                    Enter a source range to see fields.
                  </p>
                )}
                {headerRow.map((name) => (
                  <div
                    key={name}
                    draggable
                    onDragStart={(e) => handleFieldDragStart(e, name)}
                    className="flex items-center gap-1.5 px-2 py-1 rounded hover:bg-[#f0f5ff] cursor-grab text-[12px] text-gray-700 select-none"
                    title={`Drag "${name}" to a zone`}
                  >
                    <span className="text-gray-300 text-[10px]">⠿</span>
                    <span className="truncate">{name}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Middle col: Drop zones */}
          <div className="w-[240px] flex-shrink-0 flex flex-col gap-3 px-3 py-3 border-r border-gray-200 overflow-y-auto">
            <DropZone
              label="Filters"
              fields={filterFields}
              zone="filters"
              onDrop={handleZoneDrop}
              onRemove={handleZoneRemove}
            />
            <DropZone
              label="Rows"
              fields={rowFields}
              zone="rows"
              onDrop={handleZoneDrop}
              onRemove={handleZoneRemove}
            />
            <DropZone
              label="Columns"
              fields={colFields}
              zone="cols"
              onDrop={handleZoneDrop}
              onRemove={handleZoneRemove}
            />
            <DropZone
              label="Values"
              fields={valueFields}
              zone="values"
              onDrop={handleZoneDrop}
              onRemove={handleZoneRemove}
            />
          </div>

          {/* Right col: Layout + preview */}
          <div className="flex-1 flex flex-col overflow-hidden">
            {/* Layout options */}
            <div className="px-3 py-3 border-b border-gray-100 flex-shrink-0">
              <span className="text-[10px] font-semibold uppercase text-gray-500 block mb-2">
                Layout
              </span>
              <div className="flex gap-3 mb-2">
                {(["compact", "outline", "tabular"] as PivotLayout[]).map(
                  (l) => (
                    <label
                      key={l}
                      className="flex items-center gap-1 text-xs cursor-pointer"
                    >
                      <input
                        type="radio"
                        name="pivot-layout"
                        value={l}
                        checked={layout === l}
                        onChange={() => setLayout(l)}
                        className="accent-[#107C41]"
                      />
                      <span className="capitalize">{l}</span>
                    </label>
                  ),
                )}
              </div>
              <div className="flex flex-col gap-1">
                <label className="flex items-center gap-1.5 text-xs cursor-pointer">
                  <input
                    type="checkbox"
                    checked={showGrandTotalRows}
                    onChange={(e) => setShowGrandTotalRows(e.target.checked)}
                    className="accent-[#107C41]"
                  />
                  Show grand total rows
                </label>
                <label className="flex items-center gap-1.5 text-xs cursor-pointer">
                  <input
                    type="checkbox"
                    checked={showGrandTotalCols}
                    onChange={(e) => setShowGrandTotalCols(e.target.checked)}
                    className="accent-[#107C41]"
                  />
                  Show grand total columns
                </label>
              </div>
            </div>

            {/* Preview */}
            <div className="flex-1 flex flex-col overflow-hidden px-3 py-2">
              <span className="text-[10px] font-semibold uppercase text-gray-500 mb-1.5 flex-shrink-0">
                Preview (max 5×5)
              </span>
              <div className="flex-1 overflow-auto border border-gray-200 rounded bg-gray-50">
                <PivotPreviewTable
                  sourceCells={sourceCells}
                  rows={previewRows}
                  cols={previewCols}
                  values={previewValues}
                  filters={previewFilters}
                  showGrandTotalRows={showGrandTotalRows}
                  showGrandTotalCols={showGrandTotalCols}
                />
              </div>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="flex justify-end gap-2 px-4 py-2.5 border-t border-gray-200 bg-[#faf9f8] flex-shrink-0">
          <button
            onClick={onClose}
            className="min-w-[64px] h-[26px] px-3 border border-gray-300 rounded text-xs text-gray-700 bg-white hover:bg-gray-50 transition-colors"
          >
            Cancel
          </button>
          <button
            onClick={() => void handleOk()}
            disabled={isMutating || !sourceRange.trim()}
            className="min-w-[64px] h-[26px] px-3 border border-[#107C41] rounded text-xs text-white bg-[#107C41] hover:bg-[#0e6935] disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
          >
            {isMutating ? "Creating…" : "OK"}
          </button>
        </div>
      </div>
    </div>,
    document.body,
  );
}

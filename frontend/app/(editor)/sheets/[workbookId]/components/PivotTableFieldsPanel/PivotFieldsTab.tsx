"use client";

/**
 * Fields tab of the WPS PivotTable panel — pixel target: captured HTML at
 * docs/reference/pivot_fields_panel.html (s1…s73 classes).
 *
 * Layout (top → bottom):
 *   1. "Data Source" + "Data refreshed" pill
 *   2. Range input box with green range-picker glyph
 *   3. "PivotTable Settings" + "+ Calculated Field" (blue link)
 *   4. Caption: "Drag and drop or select fields to the areas"
 *   5. Search input
 *   6. Source field list — grip + checkbox + name
 *   7. 2×2 drop zones (Filter / Column / Row / Value) with chips or
 *      placeholder illustrations.
 */

import { useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { PANEL } from "./pivotPanelTokens";
import {
  IconRefresh,
  IconRangePicker,
  IconSearch,
  IconGrip,
  IconPlus,
  IconZoneFilter,
  IconZoneColumn,
  IconZoneRow,
  IconZoneValue,
} from "./pivotPanelIcons";
import { PivotChipContextMenu } from "./PivotChipContextMenu";
import { ZoneCell } from "./PivotZoneCell";
import { WPSCheckbox } from "./WPSCheckbox";
import { PivotChipPopover, type ChipPopoverMode } from "./PivotChipPopover";
import type { Cell } from "@/sheets/types/Cell";
import type { PivotField, PivotTableConfig } from "@/sheets/pivot/types";
import type { ZoneKey } from "./pivotPanelTypes";

// Row/Column-field "Sort" options.
const SORT_OPTIONS: { label: string; value: "asc" | "desc" | undefined }[] = [
  { label: "Sort Smallest to Largest", value: "asc" },
  { label: "Sort Largest to Smallest", value: "desc" },
  { label: "Do Not Sort", value: undefined },
];

// Row/Column-field "Summary" (subtotal) options — "no summary" hides the
// field's subtotals; the rest enable them (WPS labels).
const SUMMARY_OPTIONS: string[] = [
  "Auto",
  "no summary",
  "Sum",
  "Count",
  "Average value",
  "Maximum value",
  "Minimum value",
  "Product",
  "Number count",
  "Standard Deviation",
  "Population Standard Deviation",
  "Variance",
  "Population Variance",
];

// Value-field "Summarize By" options (WPS labels → our PivotSumType).
const SUMMARIZE_OPTIONS: { label: string; value: NonNullable<PivotField["sumtype"]> }[] = [
  { label: "Average", value: "AVERAGE" },
  { label: "Count", value: "COUNTA" },
  { label: "Count Numbers", value: "COUNT" },
  { label: "Max", value: "MAX" },
  { label: "Min", value: "MIN" },
  { label: "Product", value: "PRODUCT" },
  { label: "Standard Deviation", value: "STDEV" },
  { label: "Population Standard Deviation", value: "STDEVP" },
  { label: "Sum", value: "SUM" },
  { label: "Variance", value: "VAR" },
  { label: "Population Variance", value: "VARP" },
  { label: "Non-repeated Count", value: "COUNTUNIQUE" },
];

// Value-field "Show As" options — the calculation modes our engine supports.
const SHOWAS_OPTIONS: NonNullable<PivotField["showAs"]>[] = [
  "No Calculation",
  "% of Column Total",
  "% of Row Total",
  "% of Grand Total",
  "Index",
];

interface PivotFieldsTabProps {
  sourceRangeLabel: string;
  sourceFields: PivotField[];
  config: PivotTableConfig;
  onConfigChange: (next: PivotTableConfig) => void;
  /** Live cells from the active sheet — needed by the Filter chip popover
   *  to populate its value picker. */
  cells: Cell[];
  /** Opens the "Modify PivotTable" dialog to change the data source range. */
  onEditSource?: () => void;
}

export function PivotFieldsTab({
  sourceRangeLabel,
  sourceFields,
  config,
  onConfigChange,
  cells,
  onEditSource,
}: PivotFieldsTabProps) {
  const [search, setSearch] = useState("");
  const [dragOverZone, setDragOverZone] = useState<ZoneKey | null>(null);
  const [addDropdownZone, setAddDropdownZone] = useState<ZoneKey | null>(null);
  const [contextMenu, setContextMenu] = useState<{
    x: number;
    y: number;
    zone: ZoneKey;
    index: number;
    field: PivotField;
  } | null>(null);
  // Chip dropdown popover state — anchored to a chip's bounding rect; the
  // popover dispatches by zone (filter values / aggregation / sort).
  const [chipPopover, setChipPopover] = useState<{
    rect: DOMRect;
    zone: ZoneKey;
    index: number;
    field: PivotField;
    mode?: ChipPopoverMode;
  } | null>(null);

  // In-place update of a single chip — used by the popover when the user
  // changes sort / aggregation / filter values.
  const updateChip = (zone: ZoneKey, index: number, next: PivotField) => {
    const arr = [...config[zone]];
    arr[index] = next;
    onConfigChange({ ...config, [zone]: arr });
  };

  // Set of "active" field names — i.e. fields placed in at least one zone.
  // Drives the source-list checkbox state.
  const usedFieldNames = useMemo(() => {
    const s = new Set<string>();
    for (const z of [config.filters, config.rows, config.columns, config.values]) {
      for (const f of z) s.add(f.name);
    }
    return s;
  }, [config]);

  const filteredSourceFields = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return sourceFields;
    return sourceFields.filter((f) => f.name.toLowerCase().includes(q));
  }, [search, sourceFields]);

  // ── Mutations ────────────────────────────────────────────────────────────
  // All zone mutations route through onConfigChange — the parent owns the
  // canonical state and persists it via SWR.

  const toggleFieldChecked = (field: PivotField) => {
    if (usedFieldNames.has(field.name)) {
      onConfigChange({
        filters: config.filters.filter((f) => f.name !== field.name),
        rows: config.rows.filter((f) => f.name !== field.name),
        columns: config.columns.filter((f) => f.name !== field.name),
        values: config.values.filter((f) => f.name !== field.name),
      });
    } else {
      const target: ZoneKey = field.isNumeric ? "values" : "rows";
      const next = { ...config };
      next[target] = [
        ...next[target],
        { ...field, sumtype: target === "values" ? "SUM" : undefined },
      ];
      onConfigChange(next);
    }
  };

  const addFieldToZone = (field: PivotField, zone: ZoneKey) => {
    // Strip the field from every zone first so duplicates can't pile up
    // (except Values — Excel allows N copies of a measure with different
    // aggregations, but we keep parity-1 for now).
    const next: PivotTableConfig = {
      filters: config.filters.filter((f) => f.name !== field.name),
      rows: config.rows.filter((f) => f.name !== field.name),
      columns: config.columns.filter((f) => f.name !== field.name),
      values: config.values.filter((f) => f.name !== field.name),
    };
    next[zone] = [
      ...next[zone],
      { ...field, sumtype: zone === "values" ? field.sumtype ?? "SUM" : undefined },
    ];
    onConfigChange(next);
  };

  const removeFieldFromZone = (zone: ZoneKey, name: string) => {
    onConfigChange({ ...config, [zone]: config[zone].filter((f) => f.name !== name) });
  };

  // Toggle a field's membership in a zone — used by the "+" add dropdown's
  // checklist (WPS shows a checkmark per placed field; clicking flips it).
  const toggleFieldInZone = (field: PivotField, zone: ZoneKey) => {
    if (config[zone].some((f) => f.name === field.name)) {
      removeFieldFromZone(zone, field.name);
    } else {
      addFieldToZone(field, zone);
    }
  };

  const moveChip = (zone: ZoneKey, idx: number, direction: "up" | "down" | "begin" | "end") => {
    const arr = [...config[zone]];
    const [item] = arr.splice(idx, 1);
    let newIdx = idx;
    if (direction === "up") newIdx = Math.max(0, idx - 1);
    else if (direction === "down") newIdx = Math.min(arr.length, idx + 1);
    else if (direction === "begin") newIdx = 0;
    else if (direction === "end") newIdx = arr.length;
    arr.splice(newIdx, 0, item);
    onConfigChange({ ...config, [zone]: arr });
  };

  const moveChipToZone = (fromZone: ZoneKey, field: PivotField, toZone: ZoneKey) => {
    if (fromZone === toZone) return;
    const next: PivotTableConfig = { ...config };
    next[fromZone] = next[fromZone].filter((f) => f.name !== field.name);
    next[toZone] = [
      ...next[toZone],
      { ...field, sumtype: toZone === "values" ? field.sumtype ?? "SUM" : undefined },
    ];
    onConfigChange(next);
  };

  // ── Pointer-based DnD ──────────────────────────────────────────────────────
  // Native HTML5 drag proved unreliable inside the editor shell (the drag never
  // initiated). We drive drag with pointer events instead: press a field/chip,
  // move past a small threshold to start dragging a floating ghost, hit-test the
  // drop zones via data-pivot-zone, and commit on release. Fully self-contained,
  // no dependency on the browser's native DnD.
  const [dragGhost, setDragGhost] = useState<{
    field: PivotField;
    fromZone: ZoneKey | "source";
    label: string;
    x: number;
    y: number;
  } | null>(null);
  const dragRef = useRef<{
    field: PivotField;
    fromZone: ZoneKey | "source";
    label: string;
    startX: number;
    startY: number;
    active: boolean;
  } | null>(null);

  const zoneAtPoint = (x: number, y: number): ZoneKey | null => {
    const el = document.elementFromPoint(x, y) as HTMLElement | null;
    const zoneEl = el?.closest?.("[data-pivot-zone]") as HTMLElement | null;
    return (zoneEl?.dataset.pivotZone as ZoneKey | undefined) ?? null;
  };

  const startPointerDrag = (
    field: PivotField,
    fromZone: ZoneKey | "source",
    label: string,
  ) => (e: React.PointerEvent) => {
    if (e.button !== 0) return; // left button only
    dragRef.current = {
      field,
      fromZone,
      label,
      startX: e.clientX,
      startY: e.clientY,
      active: false,
    };

    const onMove = (ev: PointerEvent) => {
      const d = dragRef.current;
      if (!d) return;
      if (!d.active) {
        // Start dragging only after moving past a small threshold (so a plain
        // click still toggles the checkbox / opens menus).
        if (Math.abs(ev.clientX - d.startX) + Math.abs(ev.clientY - d.startY) < 5) return;
        d.active = true;
        document.body.style.cursor = "grabbing";
      }
      const zone = zoneAtPoint(ev.clientX, ev.clientY);
      setDragOverZone(zone);
      setDragGhost({ field: d.field, fromZone: d.fromZone, label: d.label, x: ev.clientX, y: ev.clientY });
    };
    const onUp = (ev: PointerEvent) => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      document.body.style.cursor = "";
      const d = dragRef.current;
      dragRef.current = null;
      setDragGhost(null);
      setDragOverZone(null);
      if (!d || !d.active) return; // was a click, not a drag
      const zone = zoneAtPoint(ev.clientX, ev.clientY);
      if (!zone) return;
      if (d.fromZone === "source") addFieldToZone(d.field, zone);
      else if (d.fromZone !== zone) moveChipToZone(d.fromZone, d.field, zone);
    };
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
  };

  return (
    <div style={{ paddingTop: 12, paddingRight: 0, paddingBottom: 8 }}>
      {/* Data Source + refreshed pill */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", height: 28 }}>
        <span style={{ fontSize: 14, fontWeight: 600, color: PANEL.text }}>Data Source</span>
        <button
          type="button"
          disabled
          aria-disabled="true"
          title="Coming soon"
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: 4,
            padding: "2px 8px",
            background: "transparent",
            color: PANEL.textMuted,
            fontSize: 13,
            borderRadius: 6,
            cursor: "not-allowed",
            opacity: 0.5,
          }}
        >
          <IconRefresh size={16} />
          <span>Data refreshed</span>
        </button>
      </div>

      {/* Range input box with green range-picker icon */}
      <div
        style={{
          display: "flex",
          alignItems: "center",
          marginTop: 8,
          padding: "0 4px 0 8px",
          height: 28,
          background: PANEL.white,
          border: `1px solid ${PANEL.border}`,
          borderRadius: 6,
        }}
      >
        <input
          type="text"
          readOnly
          value={sourceRangeLabel}
          onClick={onEditSource}
          style={{
            flex: 1,
            padding: "0",
            fontSize: 13,
            color: PANEL.text,
            background: "transparent",
            border: "none",
            outline: "none",
            cursor: onEditSource ? "pointer" : "default",
          }}
        />
        <button
          type="button"
          title="Modify data source"
          onClick={onEditSource}
          disabled={!onEditSource}
          style={{
            width: 24,
            height: 24,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            borderRadius: 4,
            cursor: onEditSource ? "pointer" : "not-allowed",
            background: "transparent",
            opacity: onEditSource ? 1 : 0.5,
          }}
        >
          <IconRangePicker size={16} />
        </button>
      </div>

      {/* PivotTable Settings + Calculated Field row */}
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          marginTop: 18,
          height: 24,
        }}
      >
        <span style={{ fontSize: 14, fontWeight: 600, color: PANEL.text }}>PivotTable Settings</span>
        <button
          type="button"
          disabled
          aria-disabled="true"
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: 4,
            padding: "2px 6px",
            background: "transparent",
            color: PANEL.textMuted,
            fontSize: 13,
            borderRadius: 4,
            cursor: "not-allowed",
            opacity: 0.5,
          }}
          title="Coming soon"
        >
          <IconPlus size={14} />
          <span>Calculated Field</span>
        </button>
      </div>

      <div style={{ marginTop: 6, fontSize: 13, color: PANEL.textSubtle, lineHeight: "22px" }}>
        Drag and drop or select fields to the areas
      </div>

      {/* Combined Search + Field list card — matches WPS reference, where
          the search input sits inside the same bordered container as the
          field rows below. */}
      <div
        style={{
          marginTop: 8,
          background: PANEL.white,
          border: `1px solid ${PANEL.border}`,
          borderRadius: 8,
          display: "flex",
          flexDirection: "column",
          overflow: "hidden",
        }}
      >
        {/* Sticky search input row — bottom border separates it from list. */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            padding: "0 8px",
            height: 32,
            borderBottom: `1px solid ${PANEL.border}`,
            background: PANEL.white,
          }}
        >
          <IconSearch size={14} />
          <input
            type="text"
            placeholder="Search fields"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            style={{
              flex: 1,
              marginLeft: 8,
              padding: "2px 0",
              fontSize: 13,
              color: PANEL.text,
              background: "transparent",
              border: "none",
              outline: "none",
            }}
          />
        </div>

        {/* Field rows — scrolls when overflowing. Generous max-height so 7+
            rows are visible without needing to scroll. */}
        <div style={{ padding: "2px 4px", maxHeight: 224, overflowY: "auto" }}>
        {filteredSourceFields.length === 0 ? (
          <div style={{ padding: 6, fontSize: 12, color: PANEL.textMuted }}>
            No fields detected. Ensure row 1 of the source range contains
            column headers.
          </div>
        ) : (
          filteredSourceFields.map((f) => (
            <SourceFieldRow
              key={`${f.name}:${f.index}`}
              field={f}
              checked={usedFieldNames.has(f.name)}
              onToggle={() => toggleFieldChecked(f)}
              onPointerDown={startPointerDrag(f, "source", f.name)}
            />
          ))
        )}
        </div>
      </div>

      {/* 2×2 drop zones */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "1fr 1fr",
          gap: 16,
          marginTop: 16,
          marginBottom: 16,
        }}
      >
        <ZoneCell
          zone="filters"
          icon={<IconZoneFilter size={16} />}
          fields={config.filters}
          isOver={dragOverZone === "filters"}
          onChipPointerDown={(f) => startPointerDrag(f, "filters", f.name)}
          onRemove={(n) => removeFieldFromZone("filters", n)}
          onAddClick={() => setAddDropdownZone("filters")}
          addOpen={addDropdownZone === "filters"}
          onAddClose={() => setAddDropdownZone(null)}
          sourceFields={sourceFields}
          onAddPick={(f) => toggleFieldInZone(f, "filters")}
          onChipContextMenu={(e, field, index) => {
            e.preventDefault();
            setContextMenu({ x: e.clientX, y: e.clientY, zone: "filters", index, field });
          }}
          onChipCaretClick={(rect, field, index) =>
            setChipPopover({ rect, zone: "filters", index, field })
          }
          onChipMenuClick={(rect, field, index) =>
            setContextMenu({ x: rect.left, y: rect.bottom + 4, zone: "filters", index, field })
          }
          placeholderImg="page_field"
          placeholderText="Filter data according to fields"
        />
        <ZoneCell
          zone="columns"
          icon={<IconZoneColumn size={16} />}
          fields={config.columns}
          isOver={dragOverZone === "columns"}
          onChipPointerDown={(f) => startPointerDrag(f, "columns", f.name)}
          onRemove={(n) => removeFieldFromZone("columns", n)}
          onAddClick={() => setAddDropdownZone("columns")}
          addOpen={addDropdownZone === "columns"}
          onAddClose={() => setAddDropdownZone(null)}
          sourceFields={sourceFields}
          onAddPick={(f) => toggleFieldInZone(f, "columns")}
          onChipContextMenu={(e, field, index) => {
            e.preventDefault();
            setContextMenu({ x: e.clientX, y: e.clientY, zone: "columns", index, field });
          }}
          onChipCaretClick={(rect, field, index) =>
            setChipPopover({ rect, zone: "columns", index, field })
          }
          onChipMenuClick={(rect, field, index) =>
            setContextMenu({ x: rect.left, y: rect.bottom + 4, zone: "columns", index, field })
          }
          placeholderImg="col_field"
          placeholderText="Fill fields in as columns"
        />
        <ZoneCell
          zone="rows"
          icon={<IconZoneRow size={16} />}
          fields={config.rows}
          isOver={dragOverZone === "rows"}
          onChipPointerDown={(f) => startPointerDrag(f, "rows", f.name)}
          onRemove={(n) => removeFieldFromZone("rows", n)}
          onAddClick={() => setAddDropdownZone("rows")}
          addOpen={addDropdownZone === "rows"}
          onAddClose={() => setAddDropdownZone(null)}
          sourceFields={sourceFields}
          onAddPick={(f) => toggleFieldInZone(f, "rows")}
          onChipContextMenu={(e, field, index) => {
            e.preventDefault();
            setContextMenu({ x: e.clientX, y: e.clientY, zone: "rows", index, field });
          }}
          onChipCaretClick={(rect, field, index) =>
            setChipPopover({ rect, zone: "rows", index, field })
          }
          onChipMenuClick={(rect, field, index) =>
            setContextMenu({ x: rect.left, y: rect.bottom + 4, zone: "rows", index, field })
          }
          placeholderImg="row_field"
          placeholderText="Fill fields in as rows"
        />
        <ZoneCell
          zone="values"
          icon={<IconZoneValue size={16} />}
          fields={config.values}
          isOver={dragOverZone === "values"}
          onChipPointerDown={(f) => startPointerDrag(f, "values", f.name)}
          onRemove={(n) => removeFieldFromZone("values", n)}
          onAddClick={() => setAddDropdownZone("values")}
          addOpen={addDropdownZone === "values"}
          onAddClose={() => setAddDropdownZone(null)}
          sourceFields={sourceFields}
          onAddPick={(f) => toggleFieldInZone(f, "values")}
          onChipContextMenu={(e, field, index) => {
            e.preventDefault();
            setContextMenu({ x: e.clientX, y: e.clientY, zone: "values", index, field });
          }}
          onChipCaretClick={(rect, field, index) =>
            setChipPopover({ rect, zone: "values", index, field })
          }
          onChipMenuClick={(rect, field, index) =>
            setContextMenu({ x: rect.left, y: rect.bottom + 4, zone: "values", index, field })
          }
          placeholderImg="data_field"
          placeholderText="Values corresponding to the rows and columns"
        />
      </div>

      {contextMenu && (
        <PivotChipContextMenu
          x={contextMenu.x}
          y={contextMenu.y}
          fromZone={contextMenu.zone}
          index={contextMenu.index}
          zoneSize={config[contextMenu.zone].length}
          onClose={() => setContextMenu(null)}
          onRemove={() => removeFieldFromZone(contextMenu.zone, contextMenu.field.name)}
          onMove={(dir) => moveChip(contextMenu.zone, contextMenu.index, dir)}
          onMoveToZone={(z) => moveChipToZone(contextMenu.zone, contextMenu.field, z)}
          onGenerateReportFilter={
            contextMenu.zone === "filters"
              ? () => moveChipToZone(contextMenu.zone, contextMenu.field, "filters")
              : undefined
          }
          sortSubmenu={
            contextMenu.zone === "rows" || contextMenu.zone === "columns"
              ? SORT_OPTIONS.map((o) => ({
                  label: o.label,
                  checked: (contextMenu.field.sortOrder ?? undefined) === o.value,
                  action: () =>
                    updateChip(contextMenu.zone, contextMenu.index, {
                      ...contextMenu.field,
                      sortOrder: o.value,
                    }),
                }))
              : undefined
          }
          summarySubmenu={
            contextMenu.zone === "rows" || contextMenu.zone === "columns"
              ? SUMMARY_OPTIONS.map((label) => ({
                  label,
                  checked: (contextMenu.field.summary ?? "Auto") === label,
                  action: () =>
                    updateChip(contextMenu.zone, contextMenu.index, {
                      ...contextMenu.field,
                      summary: label,
                    }),
                }))
              : undefined
          }
          summarizeBySubmenu={
            contextMenu.zone === "values"
              ? SUMMARIZE_OPTIONS.map((o) => ({
                  label: o.label,
                  checked: (contextMenu.field.sumtype ?? "SUM") === o.value,
                  action: () =>
                    updateChip(contextMenu.zone, contextMenu.index, {
                      ...contextMenu.field,
                      sumtype: o.value,
                    }),
                }))
              : undefined
          }
          showAsSubmenu={
            contextMenu.zone === "values"
              ? SHOWAS_OPTIONS.map((label) => ({
                  label,
                  checked: (contextMenu.field.showAs ?? "No Calculation") === label,
                  action: () =>
                    updateChip(contextMenu.zone, contextMenu.index, {
                      ...contextMenu.field,
                      showAs: label,
                    }),
                }))
              : undefined
          }
        />
      )}

      {chipPopover && (
        <PivotChipPopover
          anchorRect={chipPopover.rect}
          zone={chipPopover.zone}
          field={chipPopover.field}
          mode={chipPopover.mode}
          cells={cells}
          sourceRange={sourceRangeLabel}
          onClose={() => setChipPopover(null)}
          onUpdate={(next) => updateChip(chipPopover.zone, chipPopover.index, next)}
        />
      )}

      {/* Floating drag ghost (pointer-based DnD) — follows the cursor. */}
      {dragGhost &&
        typeof document !== "undefined" &&
        createPortal(
          <div
            style={{
              position: "fixed",
              left: dragGhost.x + 12,
              top: dragGhost.y + 8,
              zIndex: 100000,
              pointerEvents: "none",
              padding: "4px 10px",
              background: PANEL.white,
              border: `1px solid ${PANEL.green}`,
              borderRadius: 4,
              fontSize: 12,
              color: PANEL.text,
              boxShadow: "0 4px 14px rgba(0,0,0,0.18)",
              whiteSpace: "nowrap",
            }}
          >
            {dragGhost.label}
          </div>,
          document.body,
        )}
    </div>
  );
}

// ── Sub-components ─────────────────────────────────────────────────────────

function SourceFieldRow({
  field,
  checked,
  onToggle,
  onPointerDown,
}: {
  field: PivotField;
  checked: boolean;
  onToggle: () => void;
  onPointerDown: (e: React.PointerEvent) => void;
}) {
  return (
    <div
      onPointerDown={onPointerDown}
      onClick={onToggle}
      style={{
        display: "flex",
        alignItems: "center",
        gap: 8,
        height: 28,
        padding: "0 6px 0 8px",
        borderRadius: 4,
        cursor: "grab",
        touchAction: "none",
      }}
      onMouseEnter={(e) => (e.currentTarget.style.background = "#f3f4f6")}
      onMouseLeave={(e) => (e.currentTarget.style.background = "transparent")}
    >
      <IconGrip size={12} />
      <WPSCheckbox checked={checked} onChange={onToggle} ariaLabel={field.name} />
      <span
        style={{
          flex: 1,
          fontSize: 13,
          color: PANEL.text,
          overflow: "hidden",
          textOverflow: "ellipsis",
          whiteSpace: "nowrap",
          userSelect: "none",
        }}
      >
        {field.name}
      </span>
    </div>
  );
}


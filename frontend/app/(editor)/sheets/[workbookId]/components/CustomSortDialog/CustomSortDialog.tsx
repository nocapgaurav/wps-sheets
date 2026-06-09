"use client";

/**
 * WPS "Custom Sort" dialog — multi-level sort matching the reference
 * screenshots. UI is WPS-styled; the level model + comparators come from
 * rl_excel (lib/sheets/utils/sortAlgo.ts).
 *
 *   ┌── Custom Sort ───────────────────────────────────────────── ✕ ┐
 *   │ [+ Add Level] [🗑 Delete Level] [⚙ More Settings]  ☐ Data Contains Title │
 *   │ ┌──────────────────────────────────────────────────────────┐ │
 *   │ │      Column        Sort On     Order                      │ │
 *   │ │ ⠿ Sort by [▾ ]     [▾ Value]   [▾ Smallest to Largest]    │ │
 *   │ │ ⠿ Then by [▾ ]     [▾ Value]   [▾ Smallest to Largest]    │ │
 *   │ └──────────────────────────────────────────────────────────┘ │
 *   │                                          [Cancel] [OK]        │
 *   └──────────────────────────────────────────────────────────────┘
 */

import { useState, useEffect, useMemo, useCallback } from "react";
import { createPortal } from "react-dom";
import type { Cell } from "@/sheets/types/Cell";
import {
  buildColorData,
  type CustomSortLevel,
  type CustomSortOptions,
  type SortOn,
  type RangeBounds,
} from "@/sheets/utils/sortAlgo";
import { CustomSelect } from "./CustomSelect";
import { ColorSwatchSelect } from "./ColorSwatchSelect";
import { SortOptionsModal } from "./SortOptionsModal";

interface CustomSortDialogProps {
  open: boolean;
  range: RangeBounds;
  cells: Cell[];
  onClose: () => void;
  onApply: (levels: CustomSortLevel[], hasHeader: boolean, options: CustomSortOptions) => void;
}

let _id = 0;
const newId = () => `lvl-${++_id}`;

function columnLetter(col: number): string {
  let s = "";
  let n = col;
  while (n > 0) {
    s = String.fromCharCode(65 + ((n - 1) % 26)) + s;
    n = Math.floor((n - 1) / 26);
  }
  return s || "A";
}

export function CustomSortDialog({ open, range, cells, onClose, onApply }: CustomSortDialogProps) {
  // "Data Contains Title" defaults ON — matching WPS/Excel (header detected) and
  // the quick Asc/Desc path (which always pins the first row). Without this the
  // header row sorts as data and lands in the middle/bottom of the range.
  const [hasHeader, setHasHeader] = useState(true);
  const [options, setOptions] = useState<CustomSortOptions>({ caseSensitive: false, byRow: false });
  const [levels, setLevels] = useState<CustomSortLevel[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [optionsOpen, setOptionsOpen] = useState(false);
  const [dragIndex, setDragIndex] = useState<number | null>(null);

  const byRow = options.byRow;

  // Axis indices the user can sort by (columns, or rows in by-row mode).
  const axisStart = byRow ? range.startRow : range.startCol;
  const axisEnd = byRow ? range.endRow : range.endCol;

  const colorData = useMemo(
    () => buildColorData(cells, range, hasHeader, byRow),
    [cells, range, hasHeader, byRow],
  );

  // Re-seed when opened.
  useEffect(() => {
    if (!open) return;
    setHasHeader(true);
    setOptions({ caseSensitive: false, byRow: false });
    const id = newId();
    setLevels([
      { id, columnIdx: axisStart, sortOn: "value", order: "asc", colorValue: "", colorPosition: "top" },
    ]);
    setSelectedId(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  // When orientation flips, reset to a single fresh level on the new axis.
  useEffect(() => {
    if (!open) return;
    const id = newId();
    setLevels([
      { id, columnIdx: byRow ? range.startRow : range.startCol, sortOn: "value", order: "asc", colorValue: "", colorPosition: "top" },
    ]);
    setSelectedId(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [byRow]);

  const axisLabel = useCallback(
    (idx: number): string => {
      if (hasHeader) {
        const headerCell = cells.find((c) =>
          byRow ? c.col === range.startCol && c.row === idx : c.row === range.startRow && c.col === idx,
        );
        const v = String(headerCell?.value ?? "").trim();
        if (v) return v;
      }
      return byRow ? `Row ${idx}` : `Column ${columnLetter(idx)}`;
    },
    [hasHeader, byRow, cells, range.startRow, range.startCol],
  );

  const axisChoices = useMemo(() => {
    const out: { value: number; label: string }[] = [];
    for (let i = axisStart; i <= axisEnd; i++) out.push({ value: i, label: axisLabel(i) });
    return out;
  }, [axisStart, axisEnd, axisLabel]);

  const update = (id: string, patch: Partial<CustomSortLevel>) =>
    setLevels((ls) => ls.map((l) => (l.id === id ? { ...l, ...patch } : l)));

  const addLevel = () => {
    const id = newId();
    // New level starts with an unselected column (matches WPS — shows blank).
    setLevels((ls) => [
      ...ls,
      { id, columnIdx: -1, sortOn: "value", order: "asc", colorValue: "", colorPosition: "top" },
    ]);
    setSelectedId(id);
  };

  const deleteLevel = () => {
    if (levels.length <= 1) return;
    setLevels((ls) => {
      const target = selectedId && ls.some((l) => l.id === selectedId) ? selectedId : ls[ls.length - 1].id;
      const next = ls.filter((l) => l.id !== target);
      setSelectedId(next[next.length - 1]?.id ?? null);
      return next;
    });
  };

  const reorder = (from: number, to: number) => {
    if (from === to) return;
    setLevels((ls) => {
      const next = [...ls];
      const [moved] = next.splice(from, 1);
      next.splice(to, 0, moved);
      return next;
    });
  };

  const apply = () => {
    // Levels with no column chosen are ignored by the sort algorithm, so OK
    // stays enabled (matches WPS) as long as at least one level is filled.
    if (levels.every((l) => l.columnIdx < 0)) return;
    onApply(levels, hasHeader, options);
    onClose();
  };

  if (!open || typeof document === "undefined") return null;

  return createPortal(
    <>
      <div
        className="fixed inset-0 z-[100030] flex items-center justify-center bg-black/30"
        onMouseDown={onClose}
      >
        <div
          onMouseDown={(e) => e.stopPropagation()}
          className="flex w-[860px] max-h-[86vh] flex-col rounded-xl bg-[#f5f6f7] shadow-[0_16px_48px_rgba(0,0,0,0.22)]"
        >
          {/* Header */}
          <div className="flex items-center justify-between px-5 pt-4 pb-2">
            <h2 className="text-[16px] font-semibold text-wps-text-primary">Custom Sort</h2>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close"
              className="flex h-7 w-7 items-center justify-center rounded text-wps-text-secondary hover:bg-gray-200"
            >
              <svg viewBox="0 0 16 16" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.4">
                <path d="M4 4l8 8M12 4l-8 8" strokeLinecap="round" />
              </svg>
            </button>
          </div>

          {/* Toolbar */}
          <div className="flex items-center justify-between px-5 pb-3">
            <div className="flex items-center gap-2.5">
              <ToolbarBtn onClick={addLevel} icon={<PlusIcon />} label="Add Level" />
              <ToolbarBtn onClick={deleteLevel} disabled={levels.length <= 1} icon={<TrashIcon />} label="Delete Level" />
              <ToolbarBtn onClick={() => setOptionsOpen(true)} icon={<GearIcon />} label="More Settings" />
            </div>
            <button
              type="button"
              onClick={() => setHasHeader((v) => !v)}
              className="flex items-center gap-2 text-[14px] text-wps-text-primary"
            >
              <span
                className={[
                  "flex h-[16px] w-[16px] items-center justify-center rounded-[3px]",
                  hasHeader ? "bg-[#2C72E0] text-white" : "border border-[#b5b5b5] bg-white",
                ].join(" ")}
              >
                {hasHeader && (
                  <svg viewBox="0 0 16 16" className="h-2.5 w-2.5" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M3.5 8.4l2.6 2.6L12.5 4.8" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                )}
              </span>
              <span>Data Contains Title</span>
            </button>
          </div>

          {/* Level table card */}
          <div className="mx-5 mb-4 flex-1 overflow-y-auto rounded-lg border border-[#e5e6eb] bg-white px-4 py-3">
            {/* Column header labels */}
            <div className="flex items-center gap-2.5 pb-1.5 pl-[100px] text-[13px] font-medium text-wps-text-secondary">
              <span className="w-[230px]">{byRow ? "Row" : "Column"}</span>
              <span className="w-[140px]">Sort On</span>
              <span className="flex-1">Order</span>
            </div>

            {levels.map((lvl, i) => {
              const isColor = lvl.sortOn !== "value";
              const swatches =
                lvl.columnIdx >= 0
                  ? lvl.sortOn === "cellColor"
                    ? colorData[lvl.columnIdx]?.bgColors ?? []
                    : colorData[lvl.columnIdx]?.fcColors ?? []
                  : [];
              return (
                <div
                  key={lvl.id}
                  onClick={() => setSelectedId(lvl.id)}
                  onDragOver={(e) => {
                    if (dragIndex === null) return;
                    e.preventDefault();
                  }}
                  onDrop={(e) => {
                    if (dragIndex === null) return;
                    e.preventDefault();
                    reorder(dragIndex, i);
                    setDragIndex(null);
                  }}
                  className={[
                    "flex items-center gap-2.5 rounded-md py-1.5",
                    selectedId === lvl.id ? "bg-[#f3f4f6]" : "",
                  ].join(" ")}
                >
                  {/* 6-dot drag handle */}
                  <span
                    draggable
                    onDragStart={() => setDragIndex(i)}
                    onDragEnd={() => setDragIndex(null)}
                    title="Drag to reorder"
                    className="flex h-6 w-6 shrink-0 cursor-grab items-center justify-center text-wps-text-secondary active:cursor-grabbing"
                  >
                    <DotsIcon />
                  </span>
                  <span className="w-[56px] shrink-0 text-[14px] text-wps-text-primary">
                    {i === 0 ? "Sort by" : "Then by"}
                  </span>
                  <div className="w-[230px] shrink-0">
                    <CustomSelect
                      value={lvl.columnIdx}
                      placeholder=""
                      options={axisChoices}
                      onChange={(v) => update(lvl.id, { columnIdx: Number(v), colorValue: "" })}
                      ariaLabel="Sort column"
                    />
                  </div>
                  <div className="w-[140px] shrink-0">
                    <CustomSelect
                      value={lvl.sortOn}
                      options={[
                        { value: "value", label: "Value" },
                        { value: "fontColor", label: "Font Color" },
                        { value: "cellColor", label: "Cell Color", disabled: true },
                      ]}
                      onChange={(v) => {
                        const sortOn = v as SortOn;
                        update(lvl.id, {
                          sortOn,
                          order: "asc",
                          colorValue: "",
                          colorPosition: "top",
                        });
                      }}
                      ariaLabel="Sort on"
                    />
                  </div>
                  {isColor ? (
                    <div className="flex flex-1 items-center gap-2.5">
                      <div className="flex-1">
                        <ColorSwatchSelect
                          value={lvl.colorValue}
                          colors={swatches}
                          variant={lvl.sortOn === "fontColor" ? "font" : "cell"}
                          onChange={(c) => update(lvl.id, { colorValue: c })}
                        />
                      </div>
                      <div className="w-[120px] shrink-0">
                        <CustomSelect
                          value={lvl.colorPosition}
                          options={[
                            { value: "top", label: "At top" },
                            { value: "bottom", label: "At bottom" },
                          ]}
                          onChange={(v) => update(lvl.id, { colorPosition: v as "top" | "bottom" })}
                          ariaLabel="Color position"
                        />
                      </div>
                    </div>
                  ) : (
                    <div className="flex-1">
                      <CustomSelect
                        value={lvl.order}
                        options={[
                          { value: "asc", label: "Sort Smallest to Largest" },
                          { value: "desc", label: "Sort Largest to Smallest" },
                        ]}
                        onChange={(v) => update(lvl.id, { order: v as "asc" | "desc" })}
                        ariaLabel="Sort order"
                      />
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {/* Footer */}
          <div className="flex justify-end gap-2 px-5 pb-4">
            <button
              type="button"
              onClick={onClose}
              className="h-9 rounded-md border border-[#dcdfe5] bg-white px-5 text-[13px] text-wps-text-primary hover:bg-gray-50"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={apply}
              className="h-9 rounded-md bg-[#2C72E0] px-6 text-[13px] font-medium text-white hover:bg-[#245fc0]"
            >
              OK
            </button>
          </div>
        </div>
      </div>

      <SortOptionsModal
        open={optionsOpen}
        initial={options}
        onCancel={() => setOptionsOpen(false)}
        onOk={(opts) => {
          setOptions(opts);
          setOptionsOpen(false);
        }}
      />
    </>,
    document.body,
  );
}

// ── Toolbar button + icons ──────────────────────────────────────────────────

function ToolbarBtn({
  icon,
  label,
  onClick,
  disabled,
}: {
  icon: React.ReactNode;
  label: string;
  onClick: () => void;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className={[
        "flex h-9 items-center gap-1.5 rounded-md border px-3 text-[13px] transition-colors",
        disabled
          ? "cursor-not-allowed border-[#ebedf0] bg-white text-[#bcc0c7]"
          : "border-[#dcdfe5] bg-white text-wps-text-primary hover:bg-gray-50",
      ].join(" ")}
    >
      <span className="flex h-4 w-4 items-center justify-center">{icon}</span>
      {label}
    </button>
  );
}

function PlusIcon() {
  return (
    <svg viewBox="0 0 16 16" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.5">
      <path d="M8 3v10M3 8h10" strokeLinecap="round" />
    </svg>
  );
}
function TrashIcon() {
  return (
    <svg viewBox="0 0 16 16" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.3">
      <path d="M3 4.5h10M6.5 4.5V3.5h3v1M5 4.5l.6 8.5h4.8L11 4.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
function GearIcon() {
  return (
    <svg viewBox="0 0 16 16" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.2">
      <circle cx="8" cy="8" r="2" />
      <path d="M8 1.5v2M8 12.5v2M14.5 8h-2M3.5 8h-2M12.6 3.4l-1.4 1.4M4.8 11.2l-1.4 1.4M12.6 12.6l-1.4-1.4M4.8 4.8L3.4 3.4" strokeLinecap="round" />
    </svg>
  );
}
function DotsIcon() {
  return (
    <svg viewBox="0 0 16 16" className="h-4 w-4" fill="currentColor">
      {[5, 8, 11].map((y) =>
        [5.5, 10.5].map((x) => <circle key={`${x}-${y}`} cx={x} cy={y} r="1" />),
      )}
    </svg>
  );
}

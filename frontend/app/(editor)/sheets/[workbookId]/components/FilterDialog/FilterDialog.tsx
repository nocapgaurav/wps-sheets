"use client";

import { useState, useMemo, useCallback } from "react";
import Modal from "@/app/(editor)/shared/components/Modal";

// ── Types ─────────────────────────────────────────────────────────────────

export interface FilterDialogProps {
  open: boolean;
  onClose: () => void;
  sheetId: number;
  columnIndex: number;
  values: string[];
  /** Values currently allowed by an existing filter on this column. When
   *  omitted, every value starts checked (no filter applied yet). */
  selectedValues?: string[];
  onApply: (checkedValues: string[]) => void;
}

// ── Component ─────────────────────────────────────────────────────────────

export default function FilterDialog({
  open,
  onClose,
  values,
  selectedValues,
  onApply,
}: FilterDialogProps) {
  const [search, setSearch] = useState("");
  const [checked, setChecked] = useState<Set<string>>(
    () => new Set(selectedValues ?? values),
  );

  const filtered = useMemo(() => {
    const q = search.toLowerCase().trim();
    return q ? values.filter((v) => v.toLowerCase().includes(q)) : values;
  }, [values, search]);

  const selectionState = useMemo<"all" | "partial" | "none">(() => {
    const cnt = filtered.filter((v) => checked.has(v)).length;
    if (cnt === 0) return "none";
    if (cnt === filtered.length) return "all";
    return "partial";
  }, [filtered, checked]);

  const toggleAll = useCallback(() => {
    setChecked((prev) => {
      const next = new Set(prev);
      if (selectionState === "all") {
        filtered.forEach((v) => next.delete(v));
      } else {
        filtered.forEach((v) => next.add(v));
      }
      return next;
    });
  }, [selectionState, filtered]);

  const toggleOne = useCallback((val: string) => {
    setChecked((prev) => {
      const next = new Set(prev);
      if (next.has(val)) next.delete(val);
      else next.add(val);
      return next;
    });
  }, []);

  const handleOK = () => {
    onApply(Array.from(checked));
    onClose();
  };

  const CheckIcon = () => (
    <svg height="10" width="10" viewBox="0 0 2048 2048" fill="currentColor">
      <path d="m704 1562-474-474 90-90 384 384 896-896 90 90z" />
    </svg>
  );

  const IndeterminateIcon = () => (
    <span className="block h-2 w-2 rounded-sm border-2 border-[#323130]" />
  );

  const checkboxSpan = (isChecked: boolean, partial = false) => (
    <span className="flex h-4 w-4 flex-shrink-0 items-center justify-center rounded border border-[#616161] bg-white">
      {isChecked && !partial && <CheckIcon />}
      {partial && <IndeterminateIcon />}
    </span>
  );

  const footer = (
    <>
      <button
        type="button"
        onClick={onClose}
        className="h-8 cursor-pointer rounded-sm border border-[#8a8886] bg-white px-4 text-sm font-semibold text-[#323130] hover:bg-[#f3f2f1]"
      >
        Cancel
      </button>
      <button
        type="button"
        onClick={handleOK}
        className="h-8 cursor-pointer rounded-sm border border-[#107c41] bg-[#107c41] px-4 text-sm font-semibold text-white hover:bg-[#0e6b38]"
      >
        OK
      </button>
    </>
  );

  return (
    <Modal open={open} onClose={onClose} title="Filter" width={360} footer={footer}>
      {/* Search */}
      <div className="mb-3 flex h-8 items-center gap-2 rounded-sm border border-[#8a8886] px-2 focus-within:border-[#107c41]">
        <svg height="14" width="14" viewBox="0 0 2048 2048" fill="#605e5c">
          <path d="M870 307q153 0 285 77 127 75 202 202 77 131 77 284 0 101-35 195-33 91-96 166l423 422q15 15 15 37 0 21-15 36-13 13-32 15-18 2-34-9l-7-6-422-423q-75 62-166 96-94 35-195 35-153 0-284-77-127-75-202-202-77-131-77-285 0-153 77-284 75-127 202-202 131-77 284-77z m0 103q-125 0-232 63-104 61-165 165-63 107-63 232 0 125 63 233 61 104 165 165 107 63 232 63 125 0 233-63 104-61 165-165 63-107 63-233 0-125-63-232-61-104-165-165-107-63-233-63z" />
        </svg>
        <input
          type="text"
          className="flex-1 border-0 bg-transparent text-sm text-[#323130] outline-none placeholder:text-[#a19f9d]"
          placeholder="Search values…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>

      {/* Select All / Clear */}
      <div className="mb-2 flex gap-2">
        <button
          type="button"
          onClick={toggleAll}
          className="text-xs text-[#107c41] hover:underline"
        >
          {selectionState === "all" ? "Clear all" : "Select all"}
        </button>
      </div>

      {/* Values list */}
      <div className="max-h-60 overflow-y-auto">
        {/* Select All row */}
        <label className="flex h-8 cursor-pointer items-center gap-2 px-1 hover:bg-[#f3f2f1]">
          <input
            type="checkbox"
            className="sr-only"
            checked={selectionState !== "none"}
            onChange={toggleAll}
          />
          {checkboxSpan(selectionState !== "none", selectionState === "partial")}
          <span className="text-sm text-[#323130]">
            {search.trim() ? "Select all search results" : "Select All"}
          </span>
        </label>

        {filtered.length === 0 && (
          <div className="py-3 text-center text-sm text-[#605e5c]">No matches</div>
        )}

        {filtered.map((val, i) => {
          const isChecked = checked.has(val);
          return (
            <label
              key={`${val}-${i}`}
              className="flex h-8 cursor-pointer items-center gap-2 px-1 hover:bg-[#f3f2f1]"
            >
              <input
                type="checkbox"
                className="sr-only"
                checked={isChecked}
                onChange={() => toggleOne(val)}
              />
              {checkboxSpan(isChecked)}
              <span className="flex-1 truncate text-sm text-[#323130]">
                {val === "" ? "(Blanks)" : val}
              </span>
            </label>
          );
        })}
      </div>
    </Modal>
  );
}

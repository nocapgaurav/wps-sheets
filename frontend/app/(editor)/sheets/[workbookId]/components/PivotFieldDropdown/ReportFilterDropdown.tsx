"use client";

/**
 * ReportFilterDropdown — the WPS PivotTable *Report Filter* popover, opened from
 * the "(All)▾" control of a Filter-area field shown above the pivot body. Unlike
 * the row-field dropdown it has no Sort / By-Label / By-Value — it's purely a
 * value tree-checkbox (Search + All + items + OK/Cancel) that restricts the
 * WHOLE pivot to the chosen values.
 */

import { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import type { PivotFieldItem } from "@/sheets/utils/pivotFieldFilter";

const W = 280;
const ACCENT = "#1768d0";

interface ReportFilterDropdownProps {
  open: boolean;
  anchorRect: DOMRect | null;
  fieldName: string;
  items: PivotFieldItem[];
  /** null ⇒ no filter (all values included). */
  currentIncludeKeys: string[] | null;
  onClose: () => void;
  onApply: (includeKeys: string[]) => void;
}

export function ReportFilterDropdown({
  open,
  anchorRect,
  fieldName,
  items,
  currentIncludeKeys,
  onClose,
  onApply,
}: ReportFilterDropdownProps) {
  const ref = useRef<HTMLDivElement | null>(null);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [search, setSearch] = useState("");
  const allKeys = useMemo(() => items.map((i) => i.key), [items]);

  useEffect(() => {
    if (!open) return;
    setSearch("");
    setSelected(new Set(currentIncludeKeys == null ? allKeys : currentIncludeKeys));
  }, [open, currentIncludeKeys, allKeys]);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (!ref.current?.contains(e.target as Node)) onClose();
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open, onClose]);

  const visible = useMemo(() => {
    const q = search.trim().toLowerCase();
    return q ? items.filter((i) => i.label.toLowerCase().includes(q)) : items;
  }, [items, search]);

  if (!open || !anchorRect) return null;

  const allChecked = selected.size === items.length && items.length > 0;
  const someChecked = selected.size > 0 && !allChecked;
  const top = Math.min(anchorRect.bottom + 2, window.innerHeight - 360);
  const left = Math.min(anchorRect.left, window.innerWidth - W - 8);

  const toggle = (key: string) => {
    const next = new Set(selected);
    if (next.has(key)) next.delete(key);
    else next.add(key);
    setSelected(next);
  };

  return createPortal(
    <div
      ref={ref}
      role="dialog"
      aria-label={`Filter ${fieldName}`}
      onMouseDown={(e) => e.stopPropagation()}
      style={{
        position: "fixed",
        top,
        left,
        width: W,
        background: "#fff",
        border: "1px solid rgba(13,13,13,0.12)",
        borderRadius: 8,
        boxShadow: "0 12px 40px rgba(0,0,0,0.2)",
        zIndex: 100000,
        display: "flex",
        flexDirection: "column",
        fontFamily: "-apple-system, system-ui, 'Segoe UI', Roboto, sans-serif",
        fontSize: 13,
        padding: 12,
        boxSizing: "border-box",
        color: "#1f2329",
      }}
    >
      <div
        style={{
          display: "flex", alignItems: "center", gap: 8, height: 34,
          padding: "0 10px", border: "1px solid #e5e6eb", borderRadius: 6,
        }}
      >
        <svg width="14" height="14" viewBox="0 0 16 16" fill="none" aria-hidden>
          <circle cx="7" cy="7" r="4.5" stroke="#86909c" strokeWidth="1.4" />
          <path d="M10.5 10.5L14 14" stroke="#86909c" strokeWidth="1.4" strokeLinecap="round" />
        </svg>
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search"
          style={{ border: "none", outline: "none", flex: 1, fontSize: 13, background: "transparent" }}
        />
      </div>

      <div style={{ marginTop: 8, maxHeight: 240, overflowY: "auto" }}>
        <Row
          label="(All)"
          checked={allChecked}
          indeterminate={someChecked}
          onToggle={() => setSelected(allChecked ? new Set() : new Set(allKeys))}
        />
        {visible.map((it) => (
          <Row
            key={it.key}
            label={it.label}
            checked={selected.has(it.key)}
            onToggle={() => toggle(it.key)}
            indent
          />
        ))}
      </div>

      <div style={{ display: "flex", justifyContent: "flex-end", gap: 8, marginTop: 12 }}>
        <button type="button" onClick={onClose}
          style={{
            height: 32, padding: "0 16px", border: "1px solid #e5e6eb",
            borderRadius: 6, background: "#fff", cursor: "pointer", fontSize: 13,
          }}>
          Cancel
        </button>
        <button type="button"
          disabled={selected.size === 0}
          onClick={() => { onApply([...selected]); onClose(); }}
          style={{
            height: 32, padding: "0 20px", border: "none", borderRadius: 6,
            background: selected.size === 0 ? "#a9c6ef" : ACCENT, color: "#fff",
            cursor: selected.size === 0 ? "not-allowed" : "pointer", fontSize: 13, fontWeight: 500,
          }}>
          OK
        </button>
      </div>
    </div>,
    document.body,
  );
}

function Row({ label, checked, indeterminate, indent, onToggle }: {
  label: string; checked: boolean; indeterminate?: boolean; indent?: boolean; onToggle: () => void;
}) {
  const ref = useRef<HTMLInputElement | null>(null);
  useEffect(() => {
    if (ref.current) ref.current.indeterminate = !!indeterminate && !checked;
  }, [indeterminate, checked]);
  return (
    <label
      style={{
        display: "flex", alignItems: "center", gap: 8, height: 30,
        paddingLeft: indent ? 18 : 0, cursor: "pointer", userSelect: "none",
      }}
    >
      <input
        ref={ref}
        type="checkbox"
        checked={checked}
        onChange={onToggle}
        style={{ width: 15, height: 15, accentColor: ACCENT, cursor: "pointer" }}
      />
      <span style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
        {label}
      </span>
    </label>
  );
}

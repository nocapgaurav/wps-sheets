"use client";

/**
 * PivotFieldDropdown — the WPS PivotTable row-field popover, opened from the
 * caret on a pivot's row-field header ("name ▼"). Matches the reference:
 *
 *   ┌───────────────────────────────┐
 *   │ Sort by 「name」            ▾ │
 *   │ [ A↓ Ascending ][ Z↓ Descend ]│
 *   │  By Item   By Label  By Value │   ← By Label / By Value disabled
 *   │  🔍 search                     │
 *   │  ☑ All                         │
 *   │  ☑ dhoni (1)  ☑ rohit (1) …    │
 *   │  ⊗ Clear      Cancel    OK     │
 *   └───────────────────────────────┘
 *
 * By Item (checklist) + Ascending/Descending are functional; they commit to
 * the pivot's rows_json (sort) + filters_json (include_values) on OK. By Label
 * / By Value are condition-builders and render disabled for now.
 */

import { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import type { PivotFieldItem } from "@/sheets/utils/pivotFieldFilter";

const W = 404;
const ACCENT = "#1768d0";

interface PivotFieldDropdownProps {
  open: boolean;
  anchorRect: DOMRect | null;
  fieldName: string;
  items: PivotFieldItem[];
  currentSort: "ascending" | "descending";
  /** null ⇒ no filter (all items shown). */
  currentIncludeKeys: string[] | null;
  onClose: () => void;
  onApply: (sort: "ascending" | "descending", includeKeys: string[]) => void;
}

export function PivotFieldDropdown({
  open,
  anchorRect,
  fieldName,
  items,
  currentSort,
  currentIncludeKeys,
  onClose,
  onApply,
}: PivotFieldDropdownProps) {
  const ref = useRef<HTMLDivElement | null>(null);
  const [sort, setSort] = useState<"ascending" | "descending">(currentSort);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [search, setSearch] = useState("");

  const allKeys = useMemo(() => items.map((i) => i.key), [items]);

  // Seed draft state each time the popover opens.
  useEffect(() => {
    if (!open) return;
    setSort(currentSort);
    setSearch("");
    setSelected(
      new Set(currentIncludeKeys == null ? allKeys : currentIncludeKeys),
    );
  }, [open, currentSort, currentIncludeKeys, allKeys]);

  // Outside-click / Escape dismiss.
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
  const top = Math.min(anchorRect.bottom + 4, window.innerHeight - 460);
  const left = Math.min(anchorRect.left, window.innerWidth - W - 8);

  const toggle = (key: string) => {
    const next = new Set(selected);
    if (next.has(key)) next.delete(key);
    else next.add(key);
    setSelected(next);
  };
  const toggleAll = () =>
    setSelected(allChecked ? new Set() : new Set(allKeys));

  return createPortal(
    <div
      ref={ref}
      role="dialog"
      onMouseDown={(e) => e.stopPropagation()}
      style={{
        position: "fixed",
        top,
        left,
        width: W,
        background: "#fff",
        border: "1px solid rgba(13,13,13,0.12)",
        borderRadius: 12,
        boxShadow: "0 16px 48px rgba(0,0,0,0.22)",
        zIndex: 100000,
        display: "flex",
        flexDirection: "column",
        fontFamily: "-apple-system, system-ui, 'Segoe UI', Roboto, sans-serif",
        fontSize: 14,
        padding: 16,
        boxSizing: "border-box",
        color: "#1f2329",
      }}
    >
      {/* Sort-by field (single row field → static label) */}
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          height: 40,
          padding: "0 12px",
          border: "1px solid #e5e6eb",
          borderRadius: 8,
        }}
      >
        <span>Sort by 「{fieldName}」</span>
        <svg width="12" height="12" viewBox="0 0 12 12" fill="none" aria-hidden>
          <path d="M3 4.5L6 7.5L9 4.5" stroke="#86909c" strokeWidth="1.4"
            strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </div>

      {/* Ascending / Descending */}
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8, marginTop: 10 }}>
        <SortBtn label="Ascending" icon="A↓" active={sort === "ascending"}
          onClick={() => setSort("ascending")} />
        <SortBtn label="Descending" icon="Z↓" active={sort === "descending"}
          onClick={() => setSort("descending")} />
      </div>

      {/* Tabs */}
      <div style={{ display: "flex", gap: 32, marginTop: 14 }}>
        <Tab active>By Item</Tab>
        <Tab disabled>By Label</Tab>
        <Tab disabled>By Value</Tab>
      </div>

      {/* Search */}
      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: 8,
          height: 40,
          marginTop: 12,
          padding: "0 12px",
          border: "1px solid #e5e6eb",
          borderRadius: 8,
        }}
      >
        <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden>
          <circle cx="7" cy="7" r="4.5" stroke="#86909c" strokeWidth="1.4" />
          <path d="M10.5 10.5L14 14" stroke="#86909c" strokeWidth="1.4" strokeLinecap="round" />
        </svg>
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder=""
          style={{ border: "none", outline: "none", flex: 1, fontSize: 14, background: "transparent" }}
        />
      </div>

      {/* Checklist */}
      <div style={{ marginTop: 12, maxHeight: 280, overflowY: "auto" }}>
        <CheckRow
          label="All"
          checked={allChecked}
          indeterminate={someChecked}
          onToggle={toggleAll}
        />
        {visible.map((it) => (
          <CheckRow
            key={it.key}
            label={`${it.label} (${it.count})`}
            checked={selected.has(it.key)}
            onToggle={() => toggle(it.key)}
          />
        ))}
      </div>

      {/* Footer */}
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          marginTop: 16,
        }}
      >
        <button
          type="button"
          onClick={() => setSelected(new Set(allKeys))}
          style={{
            display: "inline-flex", alignItems: "center", gap: 6,
            background: "transparent", border: "none",
            color: allChecked ? "#c9cdd4" : "#4e5969",
            cursor: allChecked ? "default" : "pointer", fontSize: 14, padding: 0,
          }}
        >
          <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden>
            <path d="M2 3h12l-4.5 5v4l-3 1.5V8L2 3z" stroke="currentColor" strokeWidth="1.2"
              strokeLinejoin="round" />
            <path d="M11 11l3 3M14 11l-3 3" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" />
          </svg>
          Clear
        </button>
        <div style={{ display: "flex", gap: 10 }}>
          <button type="button" onClick={onClose}
            style={{
              height: 36, padding: "0 18px", border: "1px solid #e5e6eb",
              borderRadius: 8, background: "#fff", cursor: "pointer", fontSize: 14,
            }}>
            Cancel
          </button>
          <button type="button"
            onClick={() => { onApply(sort, [...selected]); onClose(); }}
            style={{
              height: 36, padding: "0 22px", border: "none", borderRadius: 8,
              background: ACCENT, color: "#fff", cursor: "pointer", fontSize: 14, fontWeight: 500,
            }}>
            OK
          </button>
        </div>
      </div>
    </div>,
    document.body,
  );
}

function SortBtn({ label, icon, active, onClick }: {
  label: string; icon: string; active: boolean; onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      style={{
        display: "inline-flex", alignItems: "center", justifyContent: "center", gap: 8,
        height: 44, borderRadius: 8, fontSize: 14, cursor: "pointer",
        border: active ? `1px solid ${ACCENT}` : "1px solid #e5e6eb",
        background: active ? "rgba(23,104,208,0.06)" : "#fff",
        color: "#1f2329",
      }}
    >
      <span style={{ color: ACCENT, fontWeight: 600 }}>{icon}</span>
      {label}
    </button>
  );
}

function Tab({ active, disabled, children }: {
  active?: boolean; disabled?: boolean; children: React.ReactNode;
}) {
  return (
    <span
      style={{
        paddingBottom: 6,
        fontSize: 15,
        fontWeight: active ? 600 : 400,
        color: disabled ? "#c9cdd4" : active ? ACCENT : "#1f2329",
        borderBottom: active ? `2px solid ${ACCENT}` : "2px solid transparent",
        cursor: disabled ? "not-allowed" : "default",
      }}
      title={disabled ? "Not available" : undefined}
    >
      {children}
    </span>
  );
}

function CheckRow({ label, checked, indeterminate, onToggle }: {
  label: string; checked: boolean; indeterminate?: boolean; onToggle: () => void;
}) {
  const ref = useRef<HTMLInputElement | null>(null);
  useEffect(() => {
    if (ref.current) ref.current.indeterminate = !!indeterminate && !checked;
  }, [indeterminate, checked]);
  return (
    <label
      style={{
        display: "flex", alignItems: "center", gap: 10,
        height: 34, cursor: "pointer", userSelect: "none",
      }}
    >
      <input
        ref={ref}
        type="checkbox"
        checked={checked}
        onChange={onToggle}
        style={{ width: 16, height: 16, accentColor: ACCENT, cursor: "pointer" }}
      />
      <span>{label}</span>
    </label>
  );
}

"use client";

// Right-side slide-in panel listing recent cell mutations. Driven by the
// View ribbon's "Recent Changes" submenu (4 filters: per-cell, today,
// last-3-days, last-7-days).

import { useMemo } from "react";
import { useCellChanges } from "@/sheets/hooks/useCellChanges";
import type {
  CellChange,
  ChangesFilter,
} from "@/sheets/types/CellChange";

interface RecentChangesPanelProps {
  open: boolean;
  sheetId: number | null;
  filter: ChangesFilter | null;
  onClose: () => void;
}

export function RecentChangesPanel({
  open,
  sheetId,
  filter,
  onClose,
}: RecentChangesPanelProps) {
  const { changes, isLoading, error } = useCellChanges(sheetId, open ? filter : null);

  const title = useMemo(() => filterTitle(filter), [filter]);

  if (!open) return null;
  return (
    <aside
      className="fixed right-0 top-0 z-[900] flex h-screen w-[340px] flex-col border-l bg-white shadow-[-12px_0_32px_0_rgba(13,13,13,0.08)]"
      style={{ borderColor: "rgba(13,13,13,0.12)" }}
      aria-label="Recent changes panel"
    >
      <header
        className="flex items-center justify-between border-b px-3 py-2"
        style={{ borderColor: "rgba(13,13,13,0.08)" }}
      >
        <h2 className="text-[13px] font-semibold text-wps-text-primary">
          {title}
        </h2>
        <button
          type="button"
          onClick={onClose}
          title="Close"
          aria-label="Close"
          className="flex h-6 w-6 items-center justify-center rounded text-wps-text-secondary hover:bg-gray-100"
        >
          <svg viewBox="0 0 16 16" width={12} height={12} fill="none" stroke="currentColor" strokeWidth="1.4">
            <path d="M4 4l8 8M12 4l-8 8" strokeLinecap="round" />
          </svg>
        </button>
      </header>

      <div className="flex-1 overflow-y-auto">
        {isLoading ? (
          <p className="px-3 py-4 text-[12px] text-wps-text-secondary">Loading…</p>
        ) : error ? (
          <p className="px-3 py-4 text-[12px] text-red-500">
            Failed to load: {String(error)}
          </p>
        ) : changes.length === 0 ? (
          <p className="px-3 py-4 text-[12px] text-wps-text-secondary">
            No changes in this window.
          </p>
        ) : (
          <ul>
            {changes.map((c) => (
              <ChangeRow key={c.id} change={c} />
            ))}
          </ul>
        )}
      </div>
    </aside>
  );
}

function filterTitle(filter: ChangesFilter | null): string {
  if (!filter) return "Recent Changes";
  switch (filter.kind) {
    case "cell":
      return `Recent Changes to ${cellLabel(filter.row, filter.col)}`;
    case "today":
      return "Changes of Today";
    case "lastNDays":
      return `Changes in ${filter.days} Days`;
  }
}

function cellLabel(row: number, col: number): string {
  let out = "";
  let n = col;
  while (n > 0) {
    const rem = (n - 1) % 26;
    out = String.fromCharCode(65 + rem) + out;
    n = Math.floor((n - 1) / 26);
  }
  return `${out}${row}`;
}

// ── Row ─────────────────────────────────────────────────────────────────────

function ChangeRow({ change }: { change: CellChange }) {
  const prev = formatCellValue(change.prev_value, change.prev_formula);
  const next = formatCellValue(change.new_value, change.new_formula);
  return (
    <li
      className="border-b px-3 py-2 last:border-b-0"
      style={{ borderColor: "rgba(13,13,13,0.06)" }}
    >
      <div className="flex items-center justify-between gap-2">
        <span className="text-[11px] font-semibold text-wps-text-primary">
          {change.cell_ref}
        </span>
        <span
          className="text-[10px] font-medium uppercase tracking-wide"
          style={{ color: actionColor(change.action) }}
        >
          {change.action}
        </span>
      </div>
      <div className="mt-1 flex items-baseline gap-1 text-[12px]">
        <span className="break-words text-wps-text-muted line-through">
          {prev || "(blank)"}
        </span>
        <span className="text-wps-text-secondary">→</span>
        <span className="break-words text-wps-text-primary">
          {next || "(cleared)"}
        </span>
      </div>
      <div className="mt-1 text-[10px] text-wps-text-muted">
        {formatTimestamp(change.created_at)}
      </div>
    </li>
  );
}

function formatCellValue(
  value: string | null,
  formula: string | null,
): string {
  if (formula) return formula;
  if (value == null) return "";
  return value;
}

function actionColor(action: CellChange["action"]): string {
  switch (action) {
    case "create":
      return "#20804E"; // green
    case "clear":
      return "#E5484D"; // red
    case "update":
    default:
      return "#1F69E0"; // blue
  }
}

function formatTimestamp(iso: string): string {
  try {
    const d = new Date(iso);
    return d.toLocaleString(undefined, {
      month: "short",
      day: "numeric",
      hour: "numeric",
      minute: "2-digit",
    });
  } catch {
    return "";
  }
}

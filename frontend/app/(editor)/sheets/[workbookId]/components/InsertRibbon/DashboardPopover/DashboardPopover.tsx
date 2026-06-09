"use client";

/**
 * DashboardPopover — Insert ribbon ▸ Dashboard.
 *
 * Lists every dashboard on the current workbook, lets the user spawn a new one,
 * and surfaces a delete affordance per row. The popover is the user-facing
 * confirmation that the POST actually landed — the button alone gave no visual
 * feedback because the workbook editor has no dedicated dashboards surface yet.
 */

import { useState } from "react";
import {
  useDashboards,
  useCreateDashboard,
  useDeleteDashboard,
} from "@/sheets/hooks/useDashboards";

interface DashboardPopoverProps {
  workbookId: number | null;
  onClose: () => void;
}

export function DashboardPopover({ workbookId, onClose }: DashboardPopoverProps) {
  const { dashboards, isLoading } = useDashboards(workbookId);
  const { trigger: createDashboard, isMutating } = useCreateDashboard(workbookId ?? 0);
  const [name, setName] = useState("");

  const onCreate = async () => {
    if (!workbookId) return;
    await createDashboard({ name: name.trim() || `Dashboard ${dashboards.length + 1}` }).catch(
      console.error,
    );
    setName("");
  };

  return (
    <div
      className="rounded-md border border-wps-border bg-white py-2 shadow-wps-card"
      style={{ minWidth: 240 }}
    >
      <div className="px-3 pb-2 text-[11px] font-semibold uppercase tracking-wide text-wps-text-muted">
        Dashboards
      </div>

      {isLoading ? (
        <div className="px-3 py-2 text-xs text-wps-text-muted">Loading…</div>
      ) : dashboards.length === 0 ? (
        <div className="px-3 py-2 text-xs text-wps-text-muted">No dashboards yet.</div>
      ) : (
        <ul className="max-h-48 overflow-auto">
          {dashboards.map((d) => (
            <DashboardRow key={d.id} id={d.id} name={d.name} />
          ))}
        </ul>
      )}

      <div className="mt-1 flex items-center gap-1 border-t border-wps-border px-2 pt-2">
        <input
          type="text"
          value={name}
          onChange={(e) => setName(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              void onCreate();
              e.preventDefault();
            }
          }}
          placeholder="New dashboard name"
          className="h-7 flex-1 rounded border border-wps-border px-2 text-xs focus:border-wps-sheets-green focus:outline-none"
        />
        <button
          type="button"
          onClick={() => void onCreate()}
          disabled={!workbookId || isMutating}
          className="h-7 shrink-0 rounded bg-wps-sheets-green px-2 text-xs text-white disabled:opacity-50"
        >
          {isMutating ? "Adding…" : "Add"}
        </button>
      </div>

      <div className="flex justify-end px-2 pt-2">
        <button
          type="button"
          onClick={onClose}
          className="rounded px-2 py-1 text-xs text-wps-text-secondary hover:bg-gray-100"
        >
          Close
        </button>
      </div>
    </div>
  );
}

function DashboardRow({ id, name }: { id: number; name: string }) {
  const { trigger: deleteDashboard } = useDeleteDashboard(id);
  return (
    <li className="flex items-center justify-between px-3 py-1.5 text-xs text-wps-text-primary hover:bg-gray-50">
      <span className="truncate">{name}</span>
      <button
        type="button"
        onClick={() => deleteDashboard().catch(console.error)}
        title="Delete dashboard"
        className="ml-2 text-wps-text-muted hover:text-red-500"
        aria-label={`Delete ${name}`}
      >
        ×
      </button>
    </li>
  );
}

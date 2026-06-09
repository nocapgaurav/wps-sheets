"use client";

/**
 * LinkDialog — insert a hyperlink at the active cell.
 *
 * Mirrors WPS Sheets' "Hyperlink" modal: URL + display text inputs, OK saves
 * via useCreateHyperlink and patches the cell's value to the display label.
 */

import { useState } from "react";
import Modal from "@/app/(editor)/shared/components/Modal";
import { useCreateHyperlink } from "@/sheets/hooks/useHyperlinks";
import { usePatchCells } from "@/sheets/hooks/useCells";

interface LinkDialogProps {
  onClose: () => void;
  sheetId: number | null;
  cell: { row: number; col: number } | null;
}

export function LinkDialog({ onClose, sheetId, cell }: LinkDialogProps) {
  const [url, setUrl] = useState("");
  const [label, setLabel] = useState("");
  const [saving, setSaving] = useState(false);

  const { trigger: createLink } = useCreateHyperlink(sheetId ?? 0);
  const { trigger: patchCells } = usePatchCells(sheetId);

  async function handleSave() {
    if (!sheetId || !cell || !url.trim()) return;
    setSaving(true);
    try {
      const displayText = label.trim() || url.trim();
      await createLink({
        sheet_id: sheetId,
        row: cell.row,
        col: cell.col,
        url: url.trim(),
        label: displayText,
      });
      // Also write the label into the cell so users see it on the grid.
      await patchCells({
        updates: [{ row: cell.row, col: cell.col, value: displayText }],
      }).catch(() => {});
    } finally {
      setSaving(false);
      onClose();
    }
  }

  return (
    <Modal
      open
      onClose={onClose}
      title="Hyperlink"
      width={460}
      footer={
        <>
          <button
            type="button"
            className="rounded px-3 py-1 text-xs text-wps-text-secondary hover:bg-gray-100"
            onClick={onClose}
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={!url.trim() || saving || !cell}
            onClick={handleSave}
            className="rounded bg-wps-sheets-green px-3 py-1 text-xs text-white disabled:opacity-50"
          >
            {saving ? "Saving…" : "OK"}
          </button>
        </>
      }
    >
      <div className="flex flex-col gap-3 p-1">
        <label className="flex flex-col gap-1">
          <span className="text-xs text-wps-text-secondary">Address (URL)</span>
          <input
            type="url"
            autoFocus
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            placeholder="Paste or type a link"
            className="rounded border border-wps-border px-2 py-1 text-sm focus:border-wps-sheets-green focus:outline-none"
          />
        </label>
        <label className="flex flex-col gap-1">
          <span className="text-xs text-wps-text-secondary">Text to display</span>
          <input
            type="text"
            value={label}
            onChange={(e) => setLabel(e.target.value)}
            placeholder={url || "Link text"}
            className="rounded border border-wps-border px-2 py-1 text-sm focus:border-wps-sheets-green focus:outline-none"
          />
        </label>
        {cell ? (
          <p className="text-[11px] text-wps-text-muted">
            Will be added at row {cell.row}, column {cell.col}.
          </p>
        ) : (
          <p className="text-[11px] text-red-600">No active cell.</p>
        )}
      </div>
    </Modal>
  );
}

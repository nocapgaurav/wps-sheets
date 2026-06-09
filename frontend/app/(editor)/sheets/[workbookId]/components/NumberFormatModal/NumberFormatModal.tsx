"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";

import { formatCellValue } from "@/sheets/utils/formatCellValue";

interface NumberFormatModalProps {
  open: boolean;
  initialPattern?: string | null;
  onApply: (pattern: string) => void;
  onClose: () => void;
}

const PRESETS = [
  "0",
  "0.00",
  "#,##0",
  "#,##0.00",
  "0%",
  "0.00%",
  "$#,##0.00",
  "m/d/yyyy",
  "mmmm d, yyyy",
  "h:mm AM/PM",
  "0.00E+00",
];

// Sample value used for the live preview — a number for numeric patterns, a
// date string for date/time patterns.
function previewFor(pattern: string): string {
  const isDate = /[dy]|mmm/.test(pattern);
  if (isDate) return formatCellValue("2026/1/15", "custom", pattern);
  if (/h|AM\/PM|ss/.test(pattern)) return formatCellValue("2026/1/15", "time", pattern);
  return formatCellValue(1234.567, "custom", pattern);
}

/** WPS "Custom" number-format dialog — pattern input + presets + live preview. */
export function NumberFormatModal({
  open,
  initialPattern,
  onApply,
  onClose,
}: NumberFormatModalProps) {
  const [pattern, setPattern] = useState(initialPattern ?? "0.00");

  useEffect(() => {
    if (open) setPattern(initialPattern ?? "0.00");
  }, [open, initialPattern]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open || typeof document === "undefined") return null;

  return createPortal(
    <div
      className="fixed inset-0 z-[2000] flex items-center justify-center bg-black/30"
      onMouseDown={onClose}
    >
      <div
        role="dialog"
        aria-label="Custom number format"
        className="w-[360px] rounded-lg border border-wps-border bg-white p-4 shadow-[0_16px_40px_rgba(13,13,13,0.18)]"
        onMouseDown={(e) => e.stopPropagation()}
      >
        <h2 className="mb-3 text-[15px] font-semibold text-wps-text-primary">
          Custom number format
        </h2>

        <label className="mb-1 block text-[12px] text-wps-text-secondary">Format code</label>
        <input
          autoFocus
          value={pattern}
          onChange={(e) => setPattern(e.target.value)}
          className="h-9 w-full rounded-md border border-wps-border px-2.5 text-[13px] text-wps-text-primary outline-none focus:border-wps-sheets-green"
        />

        <div className="mt-2 rounded-md bg-wps-bg-page px-3 py-2 text-[13px]">
          <span className="text-wps-text-muted">Preview: </span>
          <span className="font-medium text-wps-text-primary">{previewFor(pattern)}</span>
        </div>

        <div className="mt-3 max-h-[160px] overflow-y-auto rounded-md border border-wps-border">
          {PRESETS.map((p) => (
            <button
              key={p}
              type="button"
              onClick={() => setPattern(p)}
              className={`flex w-full items-center justify-between px-3 py-1.5 text-left text-[12px] hover:bg-[#f3f4f6] ${
                p === pattern ? "bg-[#f3f4f6] font-medium" : ""
              }`}
            >
              <span className="font-mono text-wps-text-primary">{p}</span>
              <span className="text-wps-text-muted">{previewFor(p)}</span>
            </button>
          ))}
        </div>

        <div className="mt-4 flex justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="rounded-md border border-wps-border px-3 py-1.5 text-[13px] text-wps-text-primary hover:bg-gray-50"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={() => {
              onApply(pattern);
              onClose();
            }}
            className="rounded-md bg-wps-sheets-green px-3 py-1.5 text-[13px] font-medium text-white hover:opacity-90"
          >
            OK
          </button>
        </div>
      </div>
    </div>,
    document.body,
  );
}

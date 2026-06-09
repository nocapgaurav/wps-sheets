"use client";

// WPS "Tips" alert dialog — a small centered modal with a title, a single
// message line, and Cancel / OK buttons. Used for inline validation prompts
// such as an invalid Name Box reference. Self-contained (own portal + overlay),
// matching the per-dialog convention of the other sheets modals.

import { useEffect } from "react";
import { createPortal } from "react-dom";

interface TipsDialogProps {
  open: boolean;
  message: string;
  title?: string;
  /** Cancel / backdrop / X / Escape. */
  onCancel: () => void;
  /** Primary confirm. */
  onOk: () => void;
  /** Label for the confirm button (default "OK"). */
  okLabel?: string;
  /** Red confirm button for destructive actions (e.g. Delete Sheet). */
  danger?: boolean;
}

export function TipsDialog({
  open,
  message,
  title = "Tips",
  onCancel,
  onOk,
  okLabel = "OK",
  danger = false,
}: TipsDialogProps) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onCancel();
      else if (e.key === "Enter") onOk();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open, onCancel, onOk]);

  if (!open || typeof document === "undefined") return null;

  return createPortal(
    <div
      className="fixed inset-0 z-[3000] flex items-center justify-center bg-black/20"
      onMouseDown={onCancel}
    >
      <div
        className="w-[340px] rounded-lg bg-white shadow-[0_12px_48px_rgba(0,0,0,0.2)]"
        role="dialog"
        aria-modal="true"
        aria-label={title}
        onMouseDown={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-4 pt-3 pb-2">
          <span className="text-[13px] font-semibold text-wps-text-primary">
            {title}
          </span>
          <button
            type="button"
            onClick={onCancel}
            aria-label="Close"
            className="flex h-5 w-5 items-center justify-center rounded text-wps-text-muted hover:bg-gray-100"
          >
            ✕
          </button>
        </div>

        {/* Message */}
        <div className="px-4 pb-4 text-[13px] leading-5 text-wps-text-secondary">
          {message}
        </div>

        {/* Footer */}
        <div className="flex justify-end gap-2 border-t border-wps-border px-4 py-3">
          <button
            type="button"
            onClick={onCancel}
            className="h-7 rounded border border-wps-border bg-white px-4 text-[13px] text-wps-text-primary hover:bg-gray-50"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={onOk}
            className={[
              "h-7 rounded px-4 text-[13px] font-medium text-white hover:brightness-95",
              danger ? "bg-[#e5484d]" : "bg-wps-sheets-green",
            ].join(" ")}
          >
            {okLabel}
          </button>
        </div>
      </div>
    </div>,
    document.body,
  );
}

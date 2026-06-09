"use client";

// "Sort Reminder" — shown before Custom Sort when there is data adjacent to the
// selected range. Lets the user enlarge the selection to the full data region
// or keep the original selection. Matches the WPS reference (screenshot 5.10.25).

import { useState, useEffect } from "react";
import { createPortal } from "react-dom";

export type SortReminderChoice = "enlarge" | "keep";

interface SortReminderModalProps {
  open: boolean;
  onClose: () => void;
  onSort: (choice: SortReminderChoice) => void;
}

function Radio({ checked, label, onClick }: { checked: boolean; label: string; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex items-center gap-2.5 py-1 text-left text-[14px] text-wps-text-primary"
    >
      <span
        className={[
          "flex h-[18px] w-[18px] items-center justify-center rounded-full border",
          checked ? "border-[#2C72E0]" : "border-[#b5b5b5]",
        ].join(" ")}
      >
        {checked && <span className="h-[10px] w-[10px] rounded-full bg-[#2C72E0]" />}
      </span>
      <span>{label}</span>
    </button>
  );
}

export function SortReminderModal({ open, onClose, onSort }: SortReminderModalProps) {
  const [choice, setChoice] = useState<SortReminderChoice>("enlarge");

  useEffect(() => {
    if (open) setChoice("enlarge");
  }, [open]);

  if (!open || typeof document === "undefined") return null;

  return createPortal(
    <div
      className="fixed inset-0 z-[100040] flex items-center justify-center bg-black/30"
      onMouseDown={onClose}
    >
      <div
        onMouseDown={(e) => e.stopPropagation()}
        className="w-[460px] rounded-xl bg-white p-5 shadow-[0_16px_48px_rgba(0,0,0,0.2)]"
      >
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-[16px] font-semibold text-wps-text-primary">Sort Reminder</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="flex h-6 w-6 items-center justify-center rounded text-wps-text-secondary hover:bg-gray-100"
          >
            <svg viewBox="0 0 16 16" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="1.4">
              <path d="M4 4l8 8M12 4l-8 8" strokeLinecap="round" />
            </svg>
          </button>
        </div>

        <p className="text-[14px] leading-6 text-wps-text-primary">
          There is data next to the selected area to sort. Please decide how to operate:
        </p>

        <div className="mt-3">
          <Radio checked={choice === "enlarge"} label="Enlarge Selected Area" onClick={() => setChoice("enlarge")} />
          <Radio checked={choice === "keep"} label="Keep Selected Area" onClick={() => setChoice("keep")} />
        </div>

        <div className="mt-5 flex justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="h-8 rounded-md border border-[#dcdfe5] bg-white px-4 text-[13px] text-wps-text-primary hover:bg-gray-50"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={() => onSort(choice)}
            className="h-8 rounded-md bg-[#2C72E0] px-5 text-[13px] font-medium text-white hover:bg-[#245fc0]"
          >
            Sort
          </button>
        </div>
      </div>
    </div>,
    document.body,
  );
}

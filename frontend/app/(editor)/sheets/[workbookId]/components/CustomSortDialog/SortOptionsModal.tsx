"use client";

// "Sort Options" modal — opened from the Custom Sort dialog's "More Settings".
// Case-sensitive toggle + sort direction (By Column / By Row). Matches the WPS
// reference (screenshot 5.13.25).

import { useState, useEffect } from "react";
import { createPortal } from "react-dom";
import { CheckmarkIcon } from "@/sheets/ui/icons/AppIcons";
import type { CustomSortOptions } from "@/sheets/utils/sortAlgo";

interface SortOptionsModalProps {
  open: boolean;
  initial: CustomSortOptions;
  onCancel: () => void;
  onOk: (opts: CustomSortOptions) => void;
}

function Radio({ checked, label, onClick }: { checked: boolean; label: string; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex items-center gap-2.5 py-1.5 text-left text-[14px] text-wps-text-primary"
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

export function SortOptionsModal({ open, initial, onCancel, onOk }: SortOptionsModalProps) {
  const [caseSensitive, setCaseSensitive] = useState(initial.caseSensitive);
  const [byRow, setByRow] = useState(initial.byRow);

  useEffect(() => {
    if (open) {
      setCaseSensitive(initial.caseSensitive);
      setByRow(initial.byRow);
    }
  }, [open, initial.caseSensitive, initial.byRow]);

  if (!open || typeof document === "undefined") return null;

  return createPortal(
    <div
      className="fixed inset-0 z-[100050] flex items-center justify-center bg-black/30"
      onMouseDown={onCancel}
    >
      <div
        onMouseDown={(e) => e.stopPropagation()}
        className="w-[420px] rounded-xl bg-white p-5 shadow-[0_16px_48px_rgba(0,0,0,0.2)]"
      >
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-[15px] font-semibold text-wps-text-primary">Sort Options</h2>
          <button
            type="button"
            onClick={onCancel}
            aria-label="Close"
            className="flex h-6 w-6 items-center justify-center rounded text-wps-text-secondary hover:bg-gray-100"
          >
            <svg viewBox="0 0 16 16" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="1.4">
              <path d="M4 4l8 8M12 4l-8 8" strokeLinecap="round" />
            </svg>
          </button>
        </div>

        <button
          type="button"
          onClick={() => setCaseSensitive((v) => !v)}
          className="flex items-center gap-2.5 text-left text-[14px] text-wps-text-primary"
        >
          <span
            className={[
              "flex h-[18px] w-[18px] items-center justify-center rounded-[3px]",
              caseSensitive ? "bg-[#2C72E0] text-white" : "border border-[#b5b5b5] bg-white",
            ].join(" ")}
          >
            {caseSensitive && <CheckmarkIcon className="h-3 w-3" />}
          </span>
          <span>Case Sensitive</span>
        </button>

        <div className="mt-4">
          <div className="mb-1 text-[14px] text-wps-text-primary">Direction:</div>
          <Radio checked={!byRow} label="By Column" onClick={() => setByRow(false)} />
          <Radio checked={byRow} label="By Row" onClick={() => setByRow(true)} />
        </div>

        <div className="mt-5 flex justify-end gap-2">
          <button
            type="button"
            onClick={onCancel}
            className="h-8 rounded-md border border-[#dcdfe5] bg-white px-4 text-[13px] text-wps-text-primary hover:bg-gray-50"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={() => onOk({ caseSensitive, byRow })}
            className="h-8 rounded-md bg-[#2C72E0] px-5 text-[13px] font-medium text-white hover:bg-[#245fc0]"
          >
            OK
          </button>
        </div>
      </div>
    </div>,
    document.body,
  );
}

"use client";

// WPS "Modify PivotTable" modal — opened from the Data Source range-picker in
// the PivotTable Fields panel. Lets the user change the pivot's source range
// ("Choose the data you want to analyze") and Update. Styling/range-input row
// adapted from CreatePivotTableDialog.tsx (the create-flow modal).

import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";

const ACCENT = "#0a6cff";
const TEXT = "rgba(13, 13, 13, 0.9)";
const BORDER = "rgba(13, 13, 13, 0.12)";

interface ModifyPivotSourceDialogProps {
  isOpen: boolean;
  initialRange: string;
  onClose: () => void;
  onConfirm: (range: string) => void;
  /** Live A1 string from the grid selection — drives the input while the
   *  green range-picker toggle is on (drag-on-grid to pick). */
  currentSelectionRange?: string;
}

export function ModifyPivotSourceDialog({
  isOpen,
  initialRange,
  onClose,
  onConfirm,
  currentSelectionRange,
}: ModifyPivotSourceDialogProps) {
  const [range, setRange] = useState(initialRange);
  const [pickMode, setPickMode] = useState(false);
  const wasOpenRef = useRef(false);

  useEffect(() => {
    if (isOpen && !wasOpenRef.current) {
      setRange(initialRange);
      setPickMode(false);
    }
    wasOpenRef.current = isOpen;
  }, [isOpen, initialRange]);

  // Mirror the live grid selection into the range input while the dialog is
  // open — so the user can change the source range simply by selecting cells on
  // the grid (the green source box follows). Typing still overrides until the
  // next grid selection.
  useEffect(() => {
    if (!isOpen) return;
    if (currentSelectionRange && currentSelectionRange !== range) {
      setRange(currentSelectionRange);
    }
  }, [currentSelectionRange, isOpen, range]);

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [isOpen, onClose]);

  const handleUpdate = useCallback(() => {
    if (range.trim() === "") return;
    onConfirm(range.trim());
    onClose();
  }, [range, onConfirm, onClose]);

  if (!isOpen) return null;

  return createPortal(
    <div
      role="dialog"
      aria-labelledby="modify-pivot-title"
      aria-modal="false"
      className="fixed left-1/2 top-[28%] z-[1101] -translate-x-1/2"
      style={{
        width: 322,
        background: "#fafafa",
        border: `1px solid ${BORDER}`,
        borderRadius: 12,
        boxShadow: "0 12px 32px 0 rgba(13, 13, 13, 0.08)",
        color: TEXT,
        fontFamily:
          "-apple-system, system-ui, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif",
        padding: "10px 16px 16px 16px",
      }}
    >
      <div
        style={{
          margin: "0 -16px",
          padding: "10px 12px 10px 16px",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          borderBottom: `1px solid ${BORDER}`,
        }}
      >
        <div id="modify-pivot-title" style={{ fontSize: 13, fontWeight: 600, lineHeight: "24px", color: TEXT }}>
          Modify PivotTable
        </div>
        <button
          onClick={onClose}
          aria-label="Close"
          title="Close"
          style={{
            width: 24,
            height: 24,
            borderRadius: 4,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            color: "#757575",
            cursor: "pointer",
          }}
          onMouseEnter={(e) => (e.currentTarget.style.background = "rgba(0,0,0,0.04)")}
          onMouseLeave={(e) => (e.currentTarget.style.background = "transparent")}
        >
          <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
            <path d="M3.5 3.5L12.5 12.5M3.5 12.5L12.5 3.5" stroke="currentColor" strokeWidth="1" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </button>
      </div>

      <div style={{ paddingTop: 12 }}>
        <div style={{ marginBottom: 6, fontSize: 13, lineHeight: "22px", color: TEXT }}>
          Choose the data you want to analyze:
        </div>
        <div
          style={{
            display: "flex",
            alignItems: "center",
            height: 28,
            padding: "0 4px 0 8px",
            background: "#fff",
            border: `1px solid ${pickMode ? ACCENT : BORDER}`,
            borderRadius: 6,
          }}
        >
          <input
            type="text"
            value={range}
            onChange={(e) => {
              setPickMode(false);
              setRange(e.target.value);
            }}
            onKeyDown={(e) => {
              if (e.key === "Enter") handleUpdate();
            }}
            spellCheck={false}
            autoComplete="off"
            autoFocus
            style={{
              flex: 1,
              height: 24,
              fontSize: 13,
              color: TEXT,
              outline: "none",
              border: "none",
              background: "transparent",
              minWidth: 0,
            }}
          />
          <button
            onClick={() => setPickMode((m) => !m)}
            title={pickMode ? "Stop picking from the sheet" : "Pick range from the sheet"}
            aria-label="Pick range from the sheet"
            style={{
              width: 24,
              height: 24,
              marginLeft: 4,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              borderRadius: 4,
              cursor: "pointer",
              background: pickMode ? "rgba(10, 108, 255, 0.08)" : "transparent",
            }}
          >
            <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
              <g stroke="#20804E" strokeLinejoin="round" fill="#20804E">
                <path d="M9.7749 14.9747L7.50546 7.51794C7.50313 7.51028 7.51028 7.50313 7.51794 7.50546L14.9747 9.7749C14.9835 9.77758 14.9843 9.78975 14.9759 9.79357L11.413 11.413L9.79357 14.9759C9.78975 14.9843 9.77758 14.9835 9.7749 14.9747Z" />
              </g>
              <g stroke="#333" fill="none" strokeLinejoin="round">
                <path d="M14.5 8V2C14.5 1.72386 14.2761 1.5 14 1.5H2C1.72386 1.5 1.5 1.72386 1.5 2V13C1.5 13.2761 1.72386 13.5 2 13.5H7" />
                <path d="M1.5 9.5H6" />
                <path d="M1.5 5.5H14.5" />
              </g>
            </svg>
          </button>
        </div>
      </div>

      <div style={{ marginTop: 16, display: "flex", justifyContent: "flex-end", alignItems: "baseline" }}>
        <button
          onClick={onClose}
          style={{
            minWidth: 72,
            height: 28,
            padding: "2px 11px",
            background: "#fff",
            border: `1px solid ${BORDER}`,
            borderRadius: 6,
            fontSize: 13,
            color: TEXT,
            cursor: "pointer",
            marginRight: 8,
          }}
        >
          Cancel
        </button>
        <button
          onClick={handleUpdate}
          disabled={range.trim() === ""}
          style={{
            minWidth: 72,
            height: 28,
            padding: "2px 11px",
            background: range.trim() === "" ? "#bcd2fb" : ACCENT,
            border: "none",
            borderRadius: 6,
            fontSize: 13,
            color: "#fff",
            cursor: range.trim() === "" ? "not-allowed" : "pointer",
          }}
        >
          Update
        </button>
      </div>
    </div>,
    document.body,
  );
}

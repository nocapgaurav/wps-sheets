"use client";

// WPS "Create PivotTable" modal — visual reference: HTML/CSS supplied by the
// user (322×314 card, #fafafa bg, blue #0a6cff accent, range-picker glyph in
// both inputs, bordered title row). Pixel-targeted to that spec.
//
// Behavior:
//   - The backdrop is pointer-events: none so the user can drag on the GRID
//     to pick a range while the modal is open (WPS / Excel parity).
//   - Range input is in "range-pick mode" by default — every change to
//     `currentSelectionRange` (driven by the live grid selection) mirrors
//     into the input until the user types manually OR toggles off via the
//     picker icon.
//   - Location input has the same range-pick affordance for the destination
//     anchor, gated on the "Existing Worksheet" radio.

import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";

const ACCENT = "#0a6cff";
const TEXT = "rgba(13, 13, 13, 0.9)";
const BORDER = "rgba(13, 13, 13, 0.12)";

interface CreatePivotTableDialogProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: (
    tableRange: string,
    destination: "new" | "existing",
    location?: string,
  ) => void;
  initialRange?: string;
  /** Live A1 string from the grid selection — used to drive the range input
   *  while range-pick mode is on. */
  currentSelectionRange?: string;
  /** A1 of the active cell — auto-fills Location while "Existing Worksheet"
   *  + location-pick mode are both on. */
  activeCellNotation?: string;
}

export function CreatePivotTableDialog({
  isOpen,
  onClose,
  onConfirm,
  initialRange = "",
  currentSelectionRange,
  activeCellNotation,
}: CreatePivotTableDialogProps) {
  const [tableRange, setTableRange] = useState(initialRange);
  const [destination, setDestination] = useState<"new" | "existing">("new");
  const [location, setLocation] = useState("");
  // Range-pick mode = the range input mirrors live grid selection.
  // Defaults to ON when the dialog opens so the user can immediately drag.
  const [rangePickMode, setRangePickMode] = useState(true);
  const [locationPickMode, setLocationPickMode] = useState(true);
  const wasOpenRef = useRef(false);

  // Reset state only on the open edge.
  useEffect(() => {
    if (isOpen && !wasOpenRef.current) {
      setTableRange(initialRange);
      setDestination("new");
      setLocation("");
      // Default destination is "new" (no location), so the source range is the
      // active picker; the location picker is off until "Existing" is chosen.
      setRangePickMode(true);
      setLocationPickMode(false);
    }
    wasOpenRef.current = isOpen;
  }, [isOpen, initialRange]);

  // Mirror grid selection into the range input while pick mode is on.
  useEffect(() => {
    if (!isOpen || !rangePickMode) return;
    if (currentSelectionRange && currentSelectionRange !== tableRange) {
      setTableRange(currentSelectionRange);
    }
  }, [currentSelectionRange, isOpen, rangePickMode, tableRange]);

  // Mirror active cell into the location input — but ONLY while "Existing" is
  // selected and locationPickMode is on.
  useEffect(() => {
    if (!isOpen || destination !== "existing" || !locationPickMode) return;
    if (activeCellNotation && activeCellNotation !== location) {
      setLocation(activeCellNotation);
    }
  }, [activeCellNotation, isOpen, destination, locationPickMode, location]);

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [isOpen, onClose]);

  const handleConfirm = useCallback(() => {
    onConfirm(
      tableRange,
      destination,
      destination === "existing" ? location : undefined,
    );
    onClose();
  }, [tableRange, destination, location, onConfirm, onClose]);

  const isValid =
    tableRange.trim() !== "" &&
    (destination === "new" || location.trim() !== "");
  const locationDisabled = destination !== "existing";

  if (!isOpen) return null;

  return createPortal(
    // Note: NO backdrop. The user must be able to drag on the grid behind the
    // modal to pick a range. The modal floats; click outside ≠ dismiss.
    <div
      role="dialog"
      aria-labelledby="create-pivot-title"
      aria-modal="false"
      className="fixed left-1/2 top-[18%] z-[1101] -translate-x-1/2"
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
      {/* Title bar — negative side margins so its border line touches the
          card edges, then a bottom-border separator. */}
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
        <div
          id="create-pivot-title"
          style={{ fontSize: 13, fontWeight: 600, lineHeight: "24px", color: TEXT }}
        >
          Create PivotTable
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

      {/* Body */}
      <div style={{ marginLeft: -8, paddingLeft: 8, paddingTop: 12 }}>
        {/* Data label + input */}
        <div style={{ marginBottom: 4, fontSize: 13, lineHeight: "22px", color: TEXT }}>
          Choose the data you want to analyze:
        </div>
        <RangeInputRow
          value={tableRange}
          onChange={(v) => {
            setRangePickMode(false); // typing turns off the live-mirror
            setTableRange(v);
          }}
          onPickClick={() =>
            setRangePickMode((m) => {
              const next = !m;
              if (next) setLocationPickMode(false); // exclusive: one picker at a time
              return next;
            })
          }
          pickActive={rangePickMode}
          disabled={false}
        />

        {/* Location label */}
        <div style={{ marginTop: 16, marginBottom: 4, fontSize: 13, lineHeight: "22px", color: TEXT }}>
          Choose the location of the PivotTable:
        </div>

        {/* Radios */}
        <div style={{ display: "flex", flexDirection: "column", marginBottom: 8 }}>
          <RadioRow
            label="New Worksheet"
            checked={destination === "new"}
            onSelect={() => {
              setDestination("new");
              // No location field in play — let grid selection drive the source.
              setRangePickMode(true);
              setLocationPickMode(false);
            }}
          />
          <RadioRow
            label="Existing Worksheet"
            checked={destination === "existing"}
            onSelect={() => {
              setDestination("existing");
              // Switch the live grid-mirror to the LOCATION field — the source
              // range freezes so selecting a destination cell only changes the
              // second input, not the data range behind it.
              setRangePickMode(false);
              setLocationPickMode(true);
            }}
          />
        </div>

        {/* Location input — visually present always, but disabled-looking
            (opacity 0.3 + pointer-events none) until "Existing Worksheet"
            is picked. */}
        <div
          style={{
            opacity: locationDisabled ? 0.3 : 1,
            pointerEvents: locationDisabled ? "none" : "auto",
          }}
        >
          <RangeInputRow
            value={location}
            onChange={(v) => {
              setLocationPickMode(false);
              setLocation(v);
            }}
            onPickClick={() =>
              setLocationPickMode((m) => {
                const next = !m;
                if (next) setRangePickMode(false); // exclusive: one picker at a time
                return next;
              })
            }
            pickActive={locationPickMode && !locationDisabled}
            disabled={locationDisabled}
          />
        </div>
      </div>

      {/* Footer buttons */}
      <div
        style={{
          marginTop: 16,
          display: "flex",
          justifyContent: "flex-end",
          alignItems: "baseline",
        }}
      >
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
          onClick={handleConfirm}
          disabled={!isValid}
          style={{
            minWidth: 72,
            height: 28,
            padding: "2px 11px",
            background: isValid ? ACCENT : "#bcd2fb",
            border: "none",
            borderRadius: 6,
            fontSize: 13,
            color: "#fff",
            cursor: isValid ? "pointer" : "not-allowed",
          }}
        >
          OK
        </button>
      </div>
    </div>,
    document.body,
  );
}

/** Row containing a text input + the small range-picker glyph button. */
function RangeInputRow({
  value,
  onChange,
  onPickClick,
  pickActive,
  disabled,
}: {
  value: string;
  onChange: (v: string) => void;
  onPickClick: () => void;
  pickActive: boolean;
  disabled: boolean;
}) {
  return (
    <div
      style={{
        display: "flex",
        alignItems: "center",
        height: 28,
        padding: "0 4px 0 8px",
        background: "#fff",
        border: `1px solid ${pickActive ? ACCENT : BORDER}`,
        borderRadius: 6,
      }}
    >
      <input
        type="text"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        spellCheck={false}
        autoComplete="off"
        disabled={disabled}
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
        onClick={onPickClick}
        title={pickActive ? "Stop picking from the sheet" : "Pick range from the sheet"}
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
          background: pickActive ? "rgba(10, 108, 255, 0.08)" : "transparent",
        }}
      >
        <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
          {/* Pick-range glyph — pulled from user's reference HTML */}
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
  );
}

function RadioRow({
  label,
  checked,
  onSelect,
}: {
  label: string;
  checked: boolean;
  onSelect: () => void;
}) {
  return (
    <label
      onClick={onSelect}
      style={{
        display: "flex",
        alignItems: "center",
        cursor: "pointer",
        minHeight: 20,
        marginBottom: 4,
      }}
    >
      {/* Native radio input — visually hidden, provides keyboard focus and
          built-in aria semantics (checked/role="radio") for free. */}
      <input
        type="radio"
        name="pivot-target-location"
        checked={checked}
        onChange={onSelect}
        className="absolute h-0 w-0 opacity-0"
      />
      <span
        aria-hidden="true"
        style={{
          width: 16,
          height: 16,
          borderRadius: "50%",
          border: `1px solid ${checked ? ACCENT : "rgba(13, 13, 13, 0.24)"}`,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          flexShrink: 0,
        }}
      >
        {checked && (
          <span
            style={{
              width: 8,
              height: 8,
              borderRadius: "50%",
              background: ACCENT,
            }}
          />
        )}
      </span>
      <span style={{ marginLeft: 8, fontSize: 13, lineHeight: "20px", color: TEXT }}>
        {label}
      </span>
    </label>
  );
}

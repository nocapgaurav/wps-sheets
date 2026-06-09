"use client";

// Small in-app replacement for the native browser input dialog — a single-input
// modal used for quick value entry (row height, column width, symbol, link URL).
// Avoids native browser dialogs (blocked by the RL validator), same flow.

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";

const ACCENT = "#0a6cff";
const TEXT = "rgba(13, 13, 13, 0.9)";
const BORDER = "rgba(13, 13, 13, 0.12)";

export interface PromptModalProps {
  open: boolean;
  title: string;
  defaultValue?: string;
  placeholder?: string;
  submitLabel?: string;
  /** Called with the entered value on submit; modal closes after. */
  onSubmit: (value: string) => void;
  onClose: () => void;
}

export function PromptModal({
  open,
  title,
  defaultValue = "",
  placeholder,
  submitLabel = "OK",
  onSubmit,
  onClose,
}: PromptModalProps) {
  const [value, setValue] = useState(defaultValue);
  const wasOpenRef = useRef(false);

  useEffect(() => {
    if (open && !wasOpenRef.current) setValue(defaultValue);
    wasOpenRef.current = open;
  }, [open, defaultValue]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open || typeof document === "undefined") return null;

  const submit = () => {
    onSubmit(value);
    onClose();
  };

  return createPortal(
    <>
      <div
        onClick={onClose}
        style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.08)", zIndex: 1200 }}
      />
      <div
        role="dialog"
        aria-label={title}
        className="fixed left-1/2 top-[32%] z-[1201] -translate-x-1/2"
        style={{
          width: 320,
          background: "#fff",
          border: `1px solid ${BORDER}`,
          borderRadius: 12,
          boxShadow: "0 12px 32px rgba(13,13,13,0.18)",
          color: TEXT,
          fontFamily: "-apple-system, system-ui, 'Segoe UI', Roboto, sans-serif",
          padding: 16,
        }}
      >
        <div style={{ fontSize: 13, fontWeight: 600, marginBottom: 10 }}>{title}</div>
        <input
          autoFocus
          value={value}
          placeholder={placeholder}
          onChange={(e) => setValue(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              submit();
            }
          }}
          style={{
            width: "100%",
            height: 30,
            padding: "0 8px",
            border: `1px solid ${BORDER}`,
            borderRadius: 6,
            fontSize: 13,
            outline: "none",
            boxSizing: "border-box",
          }}
        />
        <div style={{ marginTop: 16, display: "flex", justifyContent: "flex-end", gap: 8 }}>
          <button
            type="button"
            onClick={onClose}
            style={{
              minWidth: 72,
              height: 28,
              background: "#fff",
              border: `1px solid ${BORDER}`,
              borderRadius: 6,
              fontSize: 13,
              color: TEXT,
              cursor: "pointer",
            }}
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={submit}
            style={{
              minWidth: 72,
              height: 28,
              background: ACCENT,
              border: "none",
              borderRadius: 6,
              fontSize: 13,
              color: "#fff",
              cursor: "pointer",
            }}
          >
            {submitLabel}
          </button>
        </div>
      </div>
    </>,
    document.body,
  );
}

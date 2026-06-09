"use client";

/**
 * Sort dropdown — opens from the Data ribbon's Sort SplitButton.
 * Three items matching WPS reference:
 *   - Sort Smallest to Largest
 *   - Sort Largest to Smallest
 *   - Custom Sort…  → opens the multi-level dialog
 *
 * Portal-rendered at z-index 100000 (above the Conditional Format
 * dropdown, sticky column headers, etc.).
 */

import { useEffect, useRef } from "react";
import { createPortal } from "react-dom";

export type SortAction =
  | { kind: "asc" }
  | { kind: "desc" }
  | { kind: "custom" };

interface SortDropdownProps {
  open: boolean;
  anchorRect: DOMRect | null;
  onClose: () => void;
  onAction: (action: SortAction) => void;
}

const ROW_H = 28;

export function SortDropdown({ open, anchorRect, onClose, onAction }: SortDropdownProps) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (!ref.current?.contains(e.target as Node)) onClose();
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    const t = setTimeout(() => document.addEventListener("mousedown", onDown), 0);
    document.addEventListener("keydown", onKey);
    return () => {
      clearTimeout(t);
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open, onClose]);

  if (!open || !anchorRect || typeof document === "undefined") return null;

  const dispatch = (action: SortAction) => {
    onAction(action);
    onClose();
  };

  return createPortal(
    <div
      ref={ref}
      role="menu"
      style={{
        position: "fixed",
        top: anchorRect.bottom + 2,
        left: anchorRect.left,
        width: 220,
        background: "#fff",
        border: "1px solid rgba(13,13,13,0.12)",
        borderRadius: 6,
        boxShadow: "0 6px 24px rgba(0,0,0,0.16)",
        padding: "4px 0",
        zIndex: 100000,
        fontFamily: "-apple-system, system-ui, 'Segoe UI', Roboto, sans-serif",
        fontSize: 13,
      }}
    >
      <Row
        icon={<AscIcon />}
        label="Sort Smallest to Largest"
        onClick={() => dispatch({ kind: "asc" })}
      />
      <Row
        icon={<DescIcon />}
        label="Sort Largest to Smallest"
        onClick={() => dispatch({ kind: "desc" })}
      />
      <div style={{ height: 1, background: "rgba(13,13,13,0.08)", margin: "4px 0" }} />
      <Row
        icon={<CustomIcon />}
        label="Custom Sort…"
        onClick={() => dispatch({ kind: "custom" })}
      />
    </div>,
    document.body,
  );
}

function Row({
  icon,
  label,
  onClick,
}: {
  icon: React.ReactNode;
  label: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      style={{
        display: "flex",
        alignItems: "center",
        width: "100%",
        height: ROW_H,
        padding: "0 12px",
        background: "transparent",
        border: "none",
        textAlign: "left",
        fontSize: 13,
        color: "rgba(13,13,13,0.9)",
        cursor: "pointer",
        gap: 8,
      }}
      onMouseOver={(e) => (e.currentTarget.style.background = "#f3f4f6")}
      onMouseOut={(e) => (e.currentTarget.style.background = "transparent")}
    >
      <span style={{ display: "inline-flex", width: 16, justifyContent: "center" }}>{icon}</span>
      <span>{label}</span>
    </button>
  );
}

function AscIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 16 16" fill="none">
      <text x="2" y="7" fontSize="6" fontWeight="700" fill="#1768d0">A</text>
      <text x="2" y="13" fontSize="6" fontWeight="700" fill="#1768d0">Z</text>
      <path d="M10 3v9M8 10l2 2 2-2" stroke="#1768d0" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" fill="none" />
    </svg>
  );
}

function DescIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 16 16" fill="none">
      <text x="2" y="7" fontSize="6" fontWeight="700" fill="#1768d0">Z</text>
      <text x="2" y="13" fontSize="6" fontWeight="700" fill="#1768d0">A</text>
      <path d="M10 3v9M8 10l2 2 2-2" stroke="#1768d0" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" fill="none" />
    </svg>
  );
}

function CustomIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 16 16" fill="none">
      <path d="M3 4h10M5 8h6M7 12h2" stroke="#1f2329" strokeWidth="1.2" strokeLinecap="round" />
    </svg>
  );
}

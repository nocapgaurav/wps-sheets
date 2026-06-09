"use client";

// WPS "Sheet view" display-options popover — opens from the table-with-gear
// status-bar icon. Toggles: row/column headings, gridlines, and the header
// row/column quick-action kebabs. "Group icons" is shown disabled (the row/
// column grouping feature is not implemented yet).

import { useEffect, useRef } from "react";
import { createPortal } from "react-dom";

interface SheetViewMenuProps {
  open: boolean;
  anchorRect: DOMRect | null;
  showHeadings: boolean;
  showGridlines: boolean;
  onToggleHeadings: (next: boolean) => void;
  onToggleGridlines: (next: boolean) => void;
  onClose: () => void;
}

const MENU_W = 268;

export function SheetViewMenu({
  open,
  anchorRect,
  showHeadings,
  showGridlines,
  onToggleHeadings,
  onToggleGridlines,
  onClose,
}: SheetViewMenuProps) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      const t = e.target as Element | null;
      if (ref.current?.contains(t as Node)) return;
      if (t?.closest?.("[data-sheet-view-trigger]")) return; // let the trigger toggle
      onClose();
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    const t = setTimeout(() => document.addEventListener("mousedown", onDown, true), 0);
    document.addEventListener("keydown", onKey);
    return () => {
      clearTimeout(t);
      document.removeEventListener("mousedown", onDown, true);
      document.removeEventListener("keydown", onKey);
    };
  }, [open, onClose]);

  if (!open || !anchorRect || typeof document === "undefined") return null;

  const MARGIN = 8;
  const vw = typeof window !== "undefined" ? window.innerWidth : 1280;
  const clamp = (v: number, lo: number, hi: number) => Math.min(Math.max(v, lo), hi);
  // The status bar sits at the bottom — open the menu ABOVE the trigger.
  const left = clamp(anchorRect.right - MENU_W, MARGIN, vw - MENU_W - MARGIN);
  const bottom = Math.max(MARGIN, (typeof window !== "undefined" ? window.innerHeight : 720) - anchorRect.top + 6);

  return createPortal(
    <div
      ref={ref}
      role="menu"
      style={{
        position: "fixed",
        bottom,
        left,
        width: MENU_W,
        background: "#fff",
        border: "1px solid rgba(13,13,13,0.12)",
        borderRadius: 10,
        boxShadow: "0 10px 30px rgba(0,0,0,0.18)",
        padding: "8px 0",
        zIndex: 100000,
        fontFamily: "-apple-system, system-ui, 'Segoe UI', Roboto, sans-serif",
        fontSize: 14,
      }}
    >
      <Item
        label="Row numbers & column letters"
        checked={showHeadings}
        onClick={() => onToggleHeadings(!showHeadings)}
      />
      <Item
        label="Gridlines"
        checked={showGridlines}
        onClick={() => onToggleGridlines(!showGridlines)}
      />
      <Item label="Group icons" checked disabled />
      <Item label="Row & column quick actions" showCheck={false} disabled />
    </div>,
    document.body,
  );
}

function Item({
  label,
  checked,
  disabled,
  showCheck = true,
  onClick,
}: {
  label: string;
  checked?: boolean;
  disabled?: boolean;
  showCheck?: boolean;
  onClick?: () => void;
}) {
  return (
    <button
      type="button"
      role="menuitemcheckbox"
      aria-checked={checked}
      disabled={disabled}
      onClick={onClick}
      style={{
        display: "flex",
        alignItems: "center",
        gap: 12,
        width: "100%",
        minHeight: 40,
        padding: "6px 22px 6px 18px",
        background: "transparent",
        border: "none",
        textAlign: "left",
        fontSize: 14,
        color: disabled ? "rgba(13,13,13,0.32)" : "rgba(13,13,13,0.9)",
        cursor: disabled ? "not-allowed" : "pointer",
      }}
      onMouseOver={(e) => {
        if (!disabled) e.currentTarget.style.background = "#f3f4f6";
      }}
      onMouseOut={(e) => (e.currentTarget.style.background = "transparent")}
    >
      <span style={{ width: 18, display: "inline-flex", justifyContent: "center" }}>
        {showCheck && checked && (
          <svg viewBox="0 0 16 16" width={15} height={15} fill="none" stroke={disabled ? "rgba(60,114,224,0.35)" : "#1a73e8"} strokeWidth={2}>
            <path d="M3 8.5l3.2 3.2L13 4.5" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        )}
      </span>
      <span style={{ flex: 1 }}>{label}</span>
    </button>
  );
}

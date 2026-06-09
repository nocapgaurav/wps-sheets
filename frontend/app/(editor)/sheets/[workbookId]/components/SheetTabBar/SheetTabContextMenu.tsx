"use client";

/**
 * SheetTabContextMenu — WPS sheet-tab right-click menu (opens UPWARD from the
 * footer). Positioning chrome (portal + outside-click + Escape + viewport flip)
 * adapted from rl_components/excel/.../SheetOpsContextMenu; the item set is the
 * full per-sheet WPS menu.
 *
 * Wired (backend-backed): Insert, Delete, Rename, Tab Color, Create a Copy,
 * Hide, Unhide. Disabled placeholders (no backend yet): Move to, Copy to New
 * Workbook, Protect Ranges, Protect Sheet, Split Sheet, More Features — greyed
 * with a not-allowed cursor, matching the rest of the app's unimplemented items.
 */

import { forwardRef, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import type { Sheet } from "@/sheets/types/Sheet";

const MENU_W = 240;

// Compact tab-colour swatches (WPS standard row).
const TAB_COLORS = [
  "#FF5252", "#FF9800", "#FFC107", "#4CAF50", "#009688",
  "#2196F3", "#3F51B5", "#9C27B0", "#607D8B", "#000000",
];

interface SheetTabContextMenuProps {
  open: boolean;
  /** Bounding rect of the right-clicked tab (menu opens above it). */
  anchorRect: DOMRect | null;
  sheet: Sheet | null;
  /** All sheets — drives state-conditional disabling + the Unhide list. */
  sheets: Sheet[];
  onInsert: () => void;
  onRename: () => void;
  onTabColor: (color: string | null) => void;
  onTabColorMore: (anchor: { top: number; left: number }) => void;
  onCreateCopy: () => void;
  onHide: () => void;
  onUnhide: (sheetId: number) => void;
  onDelete: () => void;
  onClose: () => void;
}

export function SheetTabContextMenu({
  open,
  anchorRect,
  sheet,
  sheets,
  onInsert,
  onRename,
  onTabColor,
  // onTabColorMore intentionally not destructured — "More Colors…" is disabled.
  onCreateCopy,
  onHide,
  onUnhide,
  onDelete,
  onClose,
}: SheetTabContextMenuProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const [sub, setSub] = useState<"color" | "unhide" | null>(null);
  const [subTop, setSubTop] = useState(0);
  const colorRowRef = useRef<HTMLButtonElement>(null);
  const unhideRowRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) setSub(null);
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (rootRef.current?.contains(e.target as Node)) return;
      if ((e.target as HTMLElement | null)?.closest?.("[data-sheet-sub]")) return;
      onClose();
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

  if (!open || !anchorRect || !sheet || typeof document === "undefined") return null;

  const visibleCount = sheets.filter((s) => !s.hidden).length;
  const hiddenSheets = sheets.filter((s) => s.hidden);
  // A workbook must keep at least one VISIBLE sheet — so Delete (and Hide) are
  // disabled when this is the only visible sheet, even if hidden ones exist.
  const canDelete = visibleCount > 1;
  const canHide = visibleCount > 1;
  const canUnhide = hiddenSheets.length > 0;

  // Anchor ABOVE the tab; clamp horizontally to the viewport.
  const left = Math.min(anchorRect.left, window.innerWidth - MENU_W - 8);
  const bottom = window.innerHeight - anchorRect.top + 4;

  const fire = (fn: () => void) => () => {
    fn();
    onClose();
  };

  const openSub = (which: "color" | "unhide", ref: HTMLButtonElement | null) => {
    if (ref) setSubTop(ref.getBoundingClientRect().top);
    setSub(which);
  };

  return createPortal(
    <>
      <div
        ref={rootRef}
        role="menu"
        onMouseDown={(e) => e.stopPropagation()}
        style={{
          position: "fixed",
          left,
          bottom,
          width: MENU_W,
          zIndex: 4000,
          background: "#fff",
          border: "1px solid rgba(13,13,13,0.12)",
          borderRadius: 8,
          boxShadow: "0 12px 32px rgba(13,13,13,0.16)",
          padding: 6,
          fontSize: 13,
          color: "#0d0d0d",
          userSelect: "none",
        }}
      >
        <Item label="Insert" onClick={fire(onInsert)} onHover={() => setSub(null)} />
        <Item label="Delete" disabled={!canDelete} onClick={fire(onDelete)} onHover={() => setSub(null)} />
        <Item label="Rename" onClick={fire(onRename)} onHover={() => setSub(null)} />
        <Item
          ref={colorRowRef}
          label="Tab Color"
          chevron
          active={sub === "color"}
          onClick={() => openSub("color", colorRowRef.current)}
          onHover={() => openSub("color", colorRowRef.current)}
        />
        <Item label="Move to" chevron disabled onHover={() => setSub(null)} />
        <Item label="Create a Copy" onClick={fire(onCreateCopy)} onHover={() => setSub(null)} />
        <Item label="Copy to New Workbook" disabled onHover={() => setSub(null)} />
        <Item label="Hide" disabled={!canHide} onClick={fire(onHide)} onHover={() => setSub(null)} />
        <Item
          ref={unhideRowRef}
          label="Unhide"
          chevron
          disabled={!canUnhide}
          active={sub === "unhide"}
          onClick={() => canUnhide && openSub("unhide", unhideRowRef.current)}
          onHover={() => (canUnhide ? openSub("unhide", unhideRowRef.current) : setSub(null))}
        />
        <div style={{ height: 1, margin: "5px 8px", background: "rgba(13,13,13,0.08)" }} />
        <Item label="Protect Ranges" disabled onHover={() => setSub(null)} />
        <Item label="Protect Sheet" disabled onHover={() => setSub(null)} />
        <Item label="Split Sheet" disabled onHover={() => setSub(null)} />
        <Item label="More Features" chevron disabled onHover={() => setSub(null)} />
      </div>

      {sub === "color" && (
        <div
          data-sheet-sub
          onMouseDown={(e) => e.stopPropagation()}
          style={{
            position: "fixed",
            left: left + MENU_W + 2,
            top: Math.min(subTop, window.innerHeight - 150),
            width: 184,
            zIndex: 4001,
            background: "#fff",
            border: "1px solid rgba(13,13,13,0.12)",
            borderRadius: 8,
            boxShadow: "0 12px 32px rgba(13,13,13,0.16)",
            padding: 10,
          }}
        >
          <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
            {TAB_COLORS.map((c) => (
              <button
                key={c}
                type="button"
                title={c}
                onClick={fire(() => onTabColor(c))}
                style={{
                  width: 18,
                  height: 18,
                  borderRadius: 4,
                  background: c,
                  border:
                    sheet.tab_color?.toLowerCase() === c.toLowerCase()
                      ? "2px solid #0d0d0d"
                      : "1px solid rgba(13,13,13,0.2)",
                  cursor: "pointer",
                }}
              />
            ))}
          </div>
          <button
            type="button"
            onClick={fire(() => onTabColor(null))}
            style={subTextBtn}
          >
            No Color
          </button>
          <button
            type="button"
            disabled
            aria-disabled="true"
            title="More Colors is not available"
            style={{ ...subTextBtn, color: "rgba(13,13,13,0.35)", cursor: "not-allowed" }}
          >
            More Colors…
          </button>
        </div>
      )}

      {sub === "unhide" && (
        <div
          data-sheet-sub
          onMouseDown={(e) => e.stopPropagation()}
          style={{
            position: "fixed",
            left: left + MENU_W + 2,
            top: Math.min(subTop, window.innerHeight - 40 - hiddenSheets.length * 30),
            width: 180,
            zIndex: 4001,
            background: "#fff",
            border: "1px solid rgba(13,13,13,0.12)",
            borderRadius: 8,
            boxShadow: "0 12px 32px rgba(13,13,13,0.16)",
            padding: 6,
            maxHeight: 240,
            overflowY: "auto",
          }}
        >
          {hiddenSheets.map((h) => (
            <Item key={h.id} label={h.name} onClick={fire(() => onUnhide(h.id))} onHover={() => {}} />
          ))}
        </div>
      )}
    </>,
    document.body,
  );
}

const subTextBtn: React.CSSProperties = {
  display: "block",
  width: "100%",
  marginTop: 8,
  padding: "5px 6px",
  textAlign: "left",
  fontSize: 13,
  color: "#0d0d0d",
  background: "transparent",
  border: "none",
  borderRadius: 4,
  cursor: "pointer",
};

interface ItemProps {
  label: string;
  chevron?: boolean;
  disabled?: boolean;
  active?: boolean;
  onClick?: () => void;
  onHover?: () => void;
}

const Item = forwardRef<HTMLButtonElement, ItemProps>(function SheetMenuItem(
  { label, chevron, disabled, active, onClick, onHover },
  ref,
) {
  return (
    <button
      ref={ref}
      type="button"
      role="menuitem"
      aria-disabled={disabled || undefined}
      disabled={disabled}
      onClick={disabled ? undefined : onClick}
      onMouseEnter={disabled ? undefined : onHover}
      style={{
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        width: "100%",
        height: 30,
        padding: "0 10px",
        background: active ? "rgba(13,13,13,0.06)" : "transparent",
        border: "none",
        borderRadius: 4,
        fontSize: 13,
        textAlign: "left",
        color: disabled ? "rgba(13,13,13,0.35)" : "#0d0d0d",
        cursor: disabled ? "not-allowed" : "pointer",
      }}
      onMouseOver={(e) => {
        if (!disabled && !active)
          (e.currentTarget as HTMLButtonElement).style.background = "rgba(13,13,13,0.06)";
      }}
      onMouseOut={(e) => {
        if (!active) (e.currentTarget as HTMLButtonElement).style.background = "transparent";
      }}
    >
      <span>{label}</span>
      {chevron && <span style={{ color: "#9aa0a6" }}>›</span>}
    </button>
  );
});

"use client";

/**
 * CellContextMenu — the WPS cell right-click context menu that appears BELOW
 * the MiniToolbar. Matches the reference: Copy/Cut/Paste icon row, Paste
 * Options, Insert / Delete / Clear, Sort, New Comment / Insert Link, Format
 * Cells / Show Changes, Share Selection, Mask / Protect.
 *
 * Items without backend support render disabled (cursor-not-allowed), matching
 * the project's established "disabled until built" convention.
 */

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";

/** Insert submenu targets. */
export type InsertWhere = "rowAbove" | "rowBelow" | "colLeft" | "colRight";
/** Delete submenu targets. */
export type DeleteWhat = "row" | "col";
/** Clear submenu targets. */
export type ClearWhat = "contents" | "formats" | "all";

export interface CellContextMenuProps {
  /** Anchor point (the MiniToolbar sits above this; the menu opens below it). */
  x: number;
  y: number;
  /** Read mode: no MiniToolbar above, and all mutating actions are disabled
   *  (only Copy / New Comment / Show Changes / Share Selection stay enabled). */
  readOnly?: boolean;
  onClose: () => void;
  onCopy: () => void;
  onCut: () => void;
  onPaste: () => void;
  onInsert: (where: InsertWhere) => void;
  onDelete: (what: DeleteWhat) => void;
  onClear: (what: ClearWhat) => void;
  onSortAsc: () => void;
  onSortDesc: () => void;
  onNewComment: () => void;
  onInsertLink: () => void;
  onFormatCells: () => void;
  onShowChanges: () => void;
}

const MENU_W = 296;

// ── Coordinated toolbar+menu stack layout ──────────────────────────────────
// The MiniToolbar and this menu are two independent body-portals that both
// receive the same click (x, y). To keep them adjacent (and never overlapping,
// even when right-clicking low in the viewport), BOTH compute this identical
// layout from `y`. Exported so MiniToolbar imports the exact same math.
export const TOOLBAR_H = 84; // full mini-toolbar height (px)
export const STACK_GAP = 12; // gap between toolbar and menu
const MENU_EST_H = 410; // typical full menu height — used for the flip decision

export function stackLayout(
  y: number,
  vh: number,
  hasToolbar: boolean,
): { toolbarTop: number; menuTop: number; menuMaxHeight: number } {
  const MARGIN = 8;
  const band = hasToolbar ? TOOLBAR_H + STACK_GAP : 0; // space reserved for the toolbar above the menu
  const roomBelow = vh - y - MARGIN - band;
  const roomAbove = y - MARGIN - band - STACK_GAP;
  // Place below the click unless it's genuinely cramped AND there's more room above.
  if (roomBelow >= 160 || roomBelow >= roomAbove) {
    const menuTop = y + band;
    return { toolbarTop: y, menuTop, menuMaxHeight: Math.max(120, vh - menuTop - MARGIN) };
  }
  // Flip the whole stack above the click: menu bottom just above y, toolbar above the menu.
  const menuBottom = y - STACK_GAP;
  const menuTop = Math.max(MARGIN + band, menuBottom - MENU_EST_H);
  return {
    toolbarTop: Math.max(MARGIN, menuTop - band),
    menuTop,
    menuMaxHeight: menuBottom - menuTop,
  };
}

export function CellContextMenu({
  x,
  y,
  readOnly = false,
  onClose,
  onCopy,
  onCut,
  onPaste,
  onInsert,
  onDelete,
  onClear,
  onSortAsc,
  onSortDesc,
  onNewComment,
  onInsertLink,
  // onFormatCells: intentionally unbound — the Format Cells action is disabled
  // until the WPS-parity modal is rebuilt. Kept in the props interface so
  // callers (page.tsx) don't have to change when it's wired back up.
  onShowChanges,
}: CellContextMenuProps) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onDown = (e: MouseEvent) => {
      const t = e.target as Element | null;
      // Ignore clicks on the menu itself, its submenu flyouts, or the
      // MiniToolbar above it. The MiniToolbar's own controls (font/size
      // RibbonDropdown menus, the color-picker dropdown + "More Colors" modal)
      // render in SEPARATE portals outside [data-mini-toolbar]; without
      // whitelisting them, clicking e.g. the font dropdown closes this menu
      // (shared onClose) on mousedown — before the option's click fires — so
      // the font never applied. Mirrors the MiniToolbar's own whitelist.
      if (ref.current?.contains(t as Node)) return;
      if (
        t?.closest?.(
          "[data-mini-toolbar],[data-cell-context-submenu],[data-ribbon-dropdown-menu],[data-colorpicker-dropdown],[data-colorpicker-modal],[data-highlight-flyout],[data-fontpicker-dropdown]",
        )
      ) {
        return;
      }
      onClose();
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    const tm = setTimeout(() => document.addEventListener("mousedown", onDown), 0);
    document.addEventListener("keydown", onKey);
    return () => {
      clearTimeout(tm);
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [onClose]);

  if (typeof document === "undefined") return null;

  const MARGIN = 8;
  const vw = typeof window !== "undefined" ? window.innerWidth : 1280;
  const vh = typeof window !== "undefined" ? window.innerHeight : 720;
  const clamp = (v: number, lo: number, hi: number) => Math.min(Math.max(v, lo), hi);
  const left = clamp(x, MARGIN, vw - MENU_W - MARGIN);
  // Shared stack layout: the menu sits directly below the MiniToolbar (or flips
  // above the click near the bottom edge) — never overlapping it. In read mode
  // there's no toolbar above, so the menu anchors at the click point.
  const { menuTop: top, menuMaxHeight: maxHeight } = stackLayout(y, vh, !readOnly);

  const run = (fn: () => void) => () => {
    fn();
    onClose();
  };

  return createPortal(
    <div
      ref={ref}
      role="menu"
      data-cell-context-menu
      onMouseDown={(e) => e.stopPropagation()}
      style={{
        position: "fixed",
        top,
        left,
        width: MENU_W,
        background: "#fff",
        border: "1px solid rgba(13,13,13,0.12)",
        borderRadius: 10,
        boxShadow: "0 12px 32px rgba(0,0,0,0.18)",
        padding: "8px 0",
        zIndex: 1499, // just under the MiniToolbar (1500)
        fontFamily: "-apple-system, system-ui, 'Segoe UI', Roboto, sans-serif",
        fontSize: 13,
        color: "rgba(13,13,13,0.9)",
        maxHeight,
        overflowY: "auto",
      }}
    >
      {/* Copy / Cut / Paste icon row — Copy works in read mode; Cut/Paste don't */}
      <div style={{ display: "flex", gap: 28, padding: "2px 20px 8px" }}>
        <IconAction label="Copy" onClick={run(onCopy)}><CopyGlyph /></IconAction>
        <IconAction label="Cut" onClick={run(onCut)} disabled={readOnly}><CutGlyph /></IconAction>
        <IconAction label="Paste" onClick={run(onPaste)} disabled={readOnly}><PasteGlyph /></IconAction>
      </div>
      <Divider />

      <Item label="Paste Options" submenu disabled icon={<PasteSmall />} />
      <SubmenuRow
        label="Insert"
        icon={<InsertGlyph />}
        disabled={readOnly}
        items={[
          { label: "Insert Rows Above", onClick: () => onInsert("rowAbove") },
          { label: "Insert Rows Below", onClick: () => onInsert("rowBelow") },
          { label: "Insert Columns Left", onClick: () => onInsert("colLeft") },
          { label: "Insert Columns Right", onClick: () => onInsert("colRight") },
        ]}
        onClose={onClose}
      />
      <SubmenuRow
        label="Delete"
        icon={<DeleteGlyph />}
        disabled={readOnly}
        items={[
          { label: "Delete Rows", onClick: () => onDelete("row") },
          { label: "Delete Columns", onClick: () => onDelete("col") },
        ]}
        onClose={onClose}
      />
      <SubmenuRow
        label="Clear"
        icon={<ClearGlyph />}
        disabled={readOnly}
        items={[
          { label: "Clear Contents", onClick: () => onClear("contents") },
          { label: "Clear Formats", onClick: () => onClear("formats") },
          { label: "Clear All", onClick: () => onClear("all") },
        ]}
        onClose={onClose}
      />
      <Divider />

      <Item label="Sort Smallest to Largest" onClick={run(onSortAsc)} disabled={readOnly} icon={<SortAscGlyph />} />
      <Item label="Sort Largest to Smallest" onClick={run(onSortDesc)} disabled={readOnly} icon={<SortDescGlyph />} />
      <Divider />

      <Item label="New Comment" shortcut="⌥⌘M" onClick={run(onNewComment)} />
      <Item label="Insert Link" shortcut="⌘K" onClick={run(onInsertLink)} disabled={readOnly} />
      <Divider />

      {/* Format Cells: disabled until the WPS-parity modal is rebuilt; the
          divergent dialog used to open here is no longer mounted. */}
      <Item label="Format Cells" disabled />
      <Item label="Show Changes" onClick={run(onShowChanges)} icon={<ClockGlyph />} />
      <Divider />

      <Item label="Share Selection" info disabled icon={<ShareGlyph />} />
      <Divider />

      <Item label="Mask Cell Contents" disabled />
      <Item label="Protect Selected Range (Only you can edit)" disabled small />
    </div>,
    document.body,
  );
}

function Item({
  label,
  onClick,
  disabled,
  submenu,
  info,
  small,
  shortcut,
  icon,
}: {
  label: string;
  onClick?: () => void;
  disabled?: boolean;
  submenu?: boolean;
  info?: boolean;
  small?: boolean;
  shortcut?: string;
  icon?: React.ReactNode;
}) {
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onClick}
      style={{
        display: "flex",
        alignItems: "center",
        gap: 10,
        width: "100%",
        minHeight: 30,
        padding: "4px 20px",
        background: "transparent",
        border: "none",
        textAlign: "left",
        fontSize: small ? 12 : 13,
        color: disabled ? "rgba(13,13,13,0.38)" : "rgba(13,13,13,0.9)",
        cursor: disabled ? "not-allowed" : "pointer",
      }}
      onMouseOver={(e) => {
        if (!disabled) e.currentTarget.style.background = "#f3f4f6";
      }}
      onMouseOut={(e) => (e.currentTarget.style.background = "transparent")}
    >
      {icon ? (
        <span style={{ width: 18, display: "inline-flex", justifyContent: "center", color: "rgba(13,13,13,0.6)" }}>
          {icon}
        </span>
      ) : (
        <span style={{ width: 18 }} />
      )}
      <span style={{ flex: 1 }}>{label}</span>
      {shortcut && <span style={{ color: "rgba(13,13,13,0.4)", fontSize: 12 }}>{shortcut}</span>}
      {info && <InfoGlyph />}
      {submenu && <Chevron />}
    </button>
  );
}

interface SubmenuItemSpec {
  label: string;
  onClick: () => void;
  disabled?: boolean;
}

/** A context-menu row that opens a flyout of sub-options to the right on hover.
 *  The flyout is portaled to the body (the menu clips overflow) and tagged so
 *  the menu's outside-click handler ignores clicks inside it. */
function SubmenuRow({
  label,
  icon,
  items,
  disabled,
  onClose,
}: {
  label: string;
  icon?: React.ReactNode;
  items: SubmenuItemSpec[];
  disabled?: boolean;
  onClose: () => void;
}) {
  const [open, setOpen] = useState(false);
  const [pos, setPos] = useState<{ left: number; top: number } | null>(null);
  const rowRef = useRef<HTMLButtonElement>(null);
  const closeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const cancelClose = () => {
    if (closeTimer.current) {
      clearTimeout(closeTimer.current);
      closeTimer.current = null;
    }
  };
  const openFlyout = () => {
    if (disabled) return;
    cancelClose();
    const r = rowRef.current?.getBoundingClientRect();
    if (r) {
      const vw = typeof window !== "undefined" ? window.innerWidth : 1280;
      const FLYOUT_W = 200;
      // Open to the right; flip to the left if it would overflow the viewport.
      const left = r.right + FLYOUT_W + 8 > vw ? r.left - FLYOUT_W : r.right - 4;
      setPos({ left, top: r.top - 6 });
    }
    setOpen(true);
  };
  const scheduleClose = () => {
    cancelClose();
    closeTimer.current = setTimeout(() => setOpen(false), 140);
  };

  return (
    <>
      <button
        ref={rowRef}
        type="button"
        disabled={disabled}
        onMouseEnter={openFlyout}
        onMouseLeave={scheduleClose}
        onClick={openFlyout}
        style={{
          display: "flex",
          alignItems: "center",
          gap: 10,
          width: "100%",
          minHeight: 30,
          padding: "4px 20px",
          background: open ? "#f3f4f6" : "transparent",
          border: "none",
          textAlign: "left",
          fontSize: 13,
          color: disabled ? "rgba(13,13,13,0.38)" : "rgba(13,13,13,0.9)",
          cursor: disabled ? "not-allowed" : "pointer",
        }}
        onMouseOver={(e) => {
          if (!disabled) e.currentTarget.style.background = "#f3f4f6";
        }}
        onMouseOut={(e) => {
          if (!open) e.currentTarget.style.background = "transparent";
        }}
      >
        <span style={{ width: 18, display: "inline-flex", justifyContent: "center", color: "rgba(13,13,13,0.6)" }}>
          {icon}
        </span>
        <span style={{ flex: 1 }}>{label}</span>
        <Chevron />
      </button>

      {open && pos && typeof document !== "undefined"
        ? createPortal(
            <div
              data-cell-context-submenu
              onMouseDown={(e) => e.stopPropagation()}
              onMouseEnter={cancelClose}
              onMouseLeave={scheduleClose}
              style={{
                position: "fixed",
                left: pos.left,
                top: pos.top,
                width: 200,
                background: "#fff",
                border: "1px solid rgba(13,13,13,0.12)",
                borderRadius: 10,
                boxShadow: "0 12px 32px rgba(0,0,0,0.18)",
                padding: "6px 0",
                zIndex: 1600,
                fontFamily: "-apple-system, system-ui, 'Segoe UI', Roboto, sans-serif",
                fontSize: 13,
                color: "rgba(13,13,13,0.9)",
              }}
            >
              {items.map((it) => (
                <button
                  key={it.label}
                  type="button"
                  disabled={it.disabled}
                  onClick={() => {
                    it.onClick();
                    onClose();
                  }}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    width: "100%",
                    minHeight: 30,
                    padding: "4px 20px",
                    background: "transparent",
                    border: "none",
                    textAlign: "left",
                    fontSize: 13,
                    color: it.disabled ? "rgba(13,13,13,0.38)" : "rgba(13,13,13,0.9)",
                    cursor: it.disabled ? "not-allowed" : "pointer",
                  }}
                  onMouseOver={(e) => {
                    if (!it.disabled) e.currentTarget.style.background = "#f3f4f6";
                  }}
                  onMouseOut={(e) => (e.currentTarget.style.background = "transparent")}
                >
                  {it.label}
                </button>
              ))}
            </div>,
            document.body,
          )
        : null}
    </>
  );
}

function IconAction({
  label,
  onClick,
  disabled,
  children,
}: {
  label: string;
  onClick: () => void;
  disabled?: boolean;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      title={label}
      disabled={disabled}
      onClick={onClick}
      style={{
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        gap: 4,
        background: "transparent",
        border: "none",
        cursor: disabled ? "not-allowed" : "pointer",
        color: disabled ? "rgba(13,13,13,0.32)" : "rgba(13,13,13,0.85)",
        fontSize: 12,
        padding: "4px 8px",
        borderRadius: 6,
      }}
      onMouseOver={(e) => {
        if (!disabled) e.currentTarget.style.background = "#f3f4f6";
      }}
      onMouseOut={(e) => (e.currentTarget.style.background = "transparent")}
    >
      {children}
      <span>{label}</span>
    </button>
  );
}

function Divider() {
  return <div style={{ height: 1, background: "rgba(13,13,13,0.08)", margin: "6px 0" }} />;
}

const S = { fill: "none", stroke: "currentColor", strokeWidth: 1.4 } as const;
function CopyGlyph() {
  return (
    <svg viewBox="0 0 18 18" width={20} height={20} {...S} style={{ color: "#107c41" }}>
      <rect x="5" y="3" width="8" height="10" rx="1.2" />
      <path d="M7 5.2H4.2A1.2 1.2 0 0 0 3 6.4v7A1.2 1.2 0 0 0 4.2 14.6h6A1.2 1.2 0 0 0 11.4 13.4" />
    </svg>
  );
}
function CutGlyph() {
  return (
    <svg viewBox="0 0 24 24" width={20} height={20} fill="none" stroke="#107c41" strokeWidth={1.5}>
      <circle cx="6" cy="18" r="3" />
      <circle cx="18" cy="18" r="3" />
      <path d="M8 16 19 4M16 16 5 4" />
    </svg>
  );
}
function PasteGlyph() {
  return (
    <svg viewBox="0 0 18 18" width={20} height={20} {...S} style={{ color: "#107c41" }}>
      <path d="M5.5 3.5h7a1 1 0 0 1 1 1V14a1 1 0 0 1-1 1h-7a1 1 0 0 1-1-1V4.5a1 1 0 0 1 1-1z" />
      <rect x="6.8" y="2" width="4.4" height="2.4" rx="0.8" />
    </svg>
  );
}
function PasteSmall() {
  return <svg viewBox="0 0 16 16" width={15} height={15} {...S}><rect x="4" y="3" width="8" height="10" rx="1" /></svg>;
}
function InsertGlyph() {
  return <svg viewBox="0 0 16 16" width={15} height={15} {...S}><path d="M8 3v10M3 8h10" strokeLinecap="round" /></svg>;
}
function DeleteGlyph() {
  return <svg viewBox="0 0 16 16" width={15} height={15} fill="none" stroke="#e5484d" strokeWidth={1.4}><path d="M4 4l8 8M12 4l-8 8" strokeLinecap="round" /></svg>;
}
function ClearGlyph() {
  return <svg viewBox="0 0 16 16" width={15} height={15} {...S}><path d="M3 11l5-5 4 4-3 3H5z" /></svg>;
}
function SortAscGlyph() {
  return <svg viewBox="0 0 16 16" width={15} height={15} fill="none" stroke="#1768d0" strokeWidth={1.4}><path d="M5 12V4M3 6l2-2 2 2M9 5h4M9 8h3M9 11h2" strokeLinecap="round" strokeLinejoin="round" /></svg>;
}
function SortDescGlyph() {
  return <svg viewBox="0 0 16 16" width={15} height={15} fill="none" stroke="#1768d0" strokeWidth={1.4}><path d="M5 4v8M3 10l2 2 2-2M9 5h2M9 8h3M9 11h4" strokeLinecap="round" strokeLinejoin="round" /></svg>;
}
function ClockGlyph() {
  return <svg viewBox="0 0 16 16" width={15} height={15} {...S}><circle cx="8" cy="8" r="6" /><path d="M8 5v3l2 1" strokeLinecap="round" /></svg>;
}
function ShareGlyph() {
  return <svg viewBox="0 0 16 16" width={15} height={15} {...S}><path d="M3 8v4a1 1 0 0 0 1 1h8a1 1 0 0 0 1-1V8M8 10V3M5 5l3-3 3 3" strokeLinecap="round" strokeLinejoin="round" /></svg>;
}
function Chevron() {
  return <svg viewBox="0 0 16 16" width={14} height={14} fill="none" stroke="rgba(13,13,13,0.45)" strokeWidth={1.4}><path d="M6 4l4 4-4 4" strokeLinecap="round" strokeLinejoin="round" /></svg>;
}
function InfoGlyph() {
  return <svg viewBox="0 0 16 16" width={14} height={14} fill="none" stroke="rgba(13,13,13,0.45)" strokeWidth={1.3}><circle cx="8" cy="8" r="6" /><path d="M8 7.2v3.4M8 5.2v.2" strokeLinecap="round" /></svg>;
}

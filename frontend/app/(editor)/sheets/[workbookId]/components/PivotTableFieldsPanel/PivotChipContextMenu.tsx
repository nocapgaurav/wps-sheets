"use client";

/**
 * Right-click context menu shown on a field chip in the WPS Fields panel.
 *
 * Layout matches the captured reference (screencap 4:40:56 AM):
 *   ─ Remove This Field
 *   ─ Move Up         / Move Down
 *   ─ Move to Beginning / Move to End
 *   ─ Move to Row Labels / Column Labels / Values / Filters
 *   ─ Generate Report Filter
 *
 * Disabled items are greyed but visible — that mirrors Excel behaviour and
 * keeps the menu height stable.
 */

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { PANEL } from "./pivotPanelTokens";
import type { ZoneKey } from "./pivotPanelTypes";

export interface SubMenuItem {
  label: string;
  checked?: boolean;
  action: () => void;
}

interface MenuItem {
  label: string;
  action?: () => void;
  disabled?: boolean;
  /** Adds a horizontal divider above this item. */
  separator?: boolean;
  /** Flyout submenu (e.g. Summarize By / Show As for value fields). */
  submenu?: SubMenuItem[];
}

export interface PivotChipContextMenuProps {
  /** Viewport position to anchor the menu at (mouse x/y). */
  x: number;
  y: number;
  fromZone: ZoneKey;
  /** Position in the zone (0-indexed). Drives Move Up/Down enable state. */
  index: number;
  /** Total chips in the zone. Drives Move Up/Down enable state. */
  zoneSize: number;
  onClose: () => void;
  onRemove: () => void;
  onMove: (direction: "up" | "down" | "begin" | "end") => void;
  onMoveToZone: (zone: ZoneKey) => void;
  onGenerateReportFilter?: () => void;
  /** Row/Column fields: "Sort" flyout (Smallest→Largest / Largest→Smallest / Do Not Sort). */
  sortSubmenu?: SubMenuItem[];
  /** Row/Column fields: "Summary" flyout (Auto / no summary / Sum / Count / …). */
  summarySubmenu?: SubMenuItem[];
  /** Value fields: "Summarize By" flyout (Sum / Count / Average / …). */
  summarizeBySubmenu?: SubMenuItem[];
  /** Value fields: "Show As" flyout (No Calculation / % of … / Index). */
  showAsSubmenu?: SubMenuItem[];
}

export function PivotChipContextMenu({
  x,
  y,
  fromZone,
  index,
  zoneSize,
  onClose,
  onRemove,
  onMove,
  onMoveToZone,
  onGenerateReportFilter,
  sortSubmenu,
  summarySubmenu,
  summarizeBySubmenu,
  showAsSubmenu,
}: PivotChipContextMenuProps) {
  const ref = useRef<HTMLDivElement | null>(null);
  const flyRef = useRef<HTMLDivElement | null>(null);
  // Open flyout submenu: the hovered item's rect + its items. The flyout is
  // rendered as a viewport-clamped fixed portal so it never spills off-screen.
  const [sub, setSub] = useState<{ rect: DOMRect; items: SubMenuItem[] } | null>(null);

  // Close on outside click / Escape — but a click inside the flyout (a
  // separate portal, not a child of `ref`) must NOT count as "outside".
  useEffect(() => {
    const onDown = (e: MouseEvent) => {
      const t = e.target as Node;
      if (!ref.current?.contains(t) && !flyRef.current?.contains(t)) onClose();
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [onClose]);

  const isFirst = index <= 0;
  const isLast = index >= zoneSize - 1;

  const items: MenuItem[] = [
    { label: "Remove This Field", action: onRemove },
    { label: "Move Up", action: () => onMove("up"), disabled: isFirst, separator: true },
    { label: "Move Down", action: () => onMove("down"), disabled: isLast },
    { label: "Move to Beginning", action: () => onMove("begin"), disabled: isFirst },
    { label: "Move to End", action: () => onMove("end"), disabled: isLast },
    {
      label: "Move to Row Labels",
      action: () => onMoveToZone("rows"),
      disabled: fromZone === "rows",
      separator: true,
    },
    {
      label: "Move to Column Labels",
      action: () => onMoveToZone("columns"),
      disabled: fromZone === "columns",
    },
    {
      label: "Move to Values",
      action: () => onMoveToZone("values"),
      disabled: fromZone === "values",
    },
    {
      label: "Move to Filters",
      action: () => onMoveToZone("filters"),
      disabled: fromZone === "filters",
    },
    ...(onGenerateReportFilter
      ? [{ label: "Generate Report Filter", action: onGenerateReportFilter, separator: true }]
      : []),
    ...(sortSubmenu ? [{ label: "Sort", submenu: sortSubmenu, separator: true }] : []),
    ...(summarySubmenu
      ? [{ label: "Summary", submenu: summarySubmenu, separator: !sortSubmenu }]
      : []),
    ...(summarizeBySubmenu
      ? [{ label: "Summarize By", submenu: summarizeBySubmenu, separator: true }]
      : []),
    ...(showAsSubmenu ? [{ label: "Show As", submenu: showAsSubmenu }] : []),
  ];

  // Clamp menu to viewport so it never spills off-screen. Account for each
  // row (~30px) plus the extra space separators add, else the last item (e.g.
  // "Show As" on a low value chip) gets clipped below the fold.
  const sepCount = items.filter((it) => it.separator).length;
  const MENU_W = 220;
  const MENU_H = 32 * items.length + 10 * sepCount + 8;
  const vw = typeof window !== "undefined" ? window.innerWidth : 1280;
  const vh = typeof window !== "undefined" ? window.innerHeight : 720;
  const clampedX = Math.min(x, vw - MENU_W - 4);
  const clampedY = Math.max(4, Math.min(y, vh - MENU_H - 4));

  if (typeof document === "undefined") return null;

  // Flyout geometry — fixed, clamped to the viewport. Opens to the LEFT of the
  // menu (the menu hugs the right-side panel); flips right only if there's no
  // room left. Vertically aligned to the item but lifted up if it'd overflow.
  const FLY_W = 220;
  let flyLeft = 0;
  let flyTop = 0;
  if (sub) {
    const flyH = 32 * sub.items.length + 8;
    flyLeft = sub.rect.left - FLY_W - 2;
    if (flyLeft < 4) flyLeft = sub.rect.right + 2;
    flyLeft = Math.min(flyLeft, vw - FLY_W - 4);
    flyTop = Math.max(4, Math.min(sub.rect.top, vh - flyH - 4));
  }

  return createPortal(
    <>
      <div
        ref={ref}
        role="menu"
        style={{
          position: "fixed",
          top: clampedY,
          left: clampedX,
          width: MENU_W,
          background: PANEL.white,
          border: `1px solid ${PANEL.border}`,
          borderRadius: 6,
          boxShadow: "0 6px 24px rgba(0,0,0,0.16)",
          padding: "4px 0",
          fontSize: 13,
          zIndex: 9999,
          color: PANEL.text,
        }}
      >
        {items.map((item, i) => (
          <div key={item.label}>
            {item.separator && i > 0 && (
              <div style={{ height: 1, background: PANEL.border, margin: "4px 0" }} />
            )}
            <button
              type="button"
              role="menuitem"
              disabled={item.disabled}
              onClick={(e) => {
                if (item.disabled) return;
                if (item.submenu) {
                  setSub({ rect: e.currentTarget.getBoundingClientRect(), items: item.submenu });
                  return;
                }
                item.action?.();
                onClose();
              }}
              onMouseEnter={(e) => {
                if (!item.disabled) e.currentTarget.style.background = "#f3f4f6";
                setSub(
                  item.submenu
                    ? { rect: e.currentTarget.getBoundingClientRect(), items: item.submenu }
                    : null,
                );
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.background = "transparent";
              }}
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                gap: 12,
                width: "100%",
                textAlign: "left",
                padding: "5px 14px",
                background: "transparent",
                border: "none",
                color: item.disabled ? "rgba(13,13,13,0.32)" : PANEL.text,
                cursor: item.disabled ? "default" : "pointer",
                fontSize: 13,
              }}
            >
              <span>{item.label}</span>
              {item.submenu && <span style={{ color: PANEL.textMuted, fontSize: 12 }}>›</span>}
            </button>
          </div>
        ))}
      </div>

      {sub && (
        <div
          ref={flyRef}
          role="menu"
          style={{
            position: "fixed",
            top: flyTop,
            left: flyLeft,
            width: FLY_W,
            maxHeight: vh - 8,
            overflowY: "auto",
            background: PANEL.white,
            border: `1px solid ${PANEL.border}`,
            borderRadius: 6,
            boxShadow: "0 6px 24px rgba(0,0,0,0.16)",
            padding: "4px 0",
            zIndex: 10000,
            fontSize: 13,
            color: PANEL.text,
          }}
        >
          {sub.items.map((s) => (
            <button
              key={s.label}
              type="button"
              role="menuitemradio"
              aria-checked={!!s.checked}
              onClick={() => {
                s.action();
                onClose();
              }}
              style={{
                display: "flex",
                alignItems: "center",
                gap: 8,
                width: "100%",
                textAlign: "left",
                padding: "5px 12px",
                background: "transparent",
                border: "none",
                color: PANEL.text,
                cursor: "pointer",
                fontSize: 13,
              }}
              onMouseEnter={(e) => (e.currentTarget.style.background = "#f3f4f6")}
              onMouseLeave={(e) => (e.currentTarget.style.background = "transparent")}
            >
              <span style={{ width: 12, color: "#1768d0", fontWeight: 700 }}>
                {s.checked ? "✓" : ""}
              </span>
              {s.label}
            </button>
          ))}
        </div>
      )}
    </>,
    document.body,
  );
}

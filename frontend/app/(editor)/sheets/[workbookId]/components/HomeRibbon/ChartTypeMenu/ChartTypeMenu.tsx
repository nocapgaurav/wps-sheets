"use client";

/**
 * ChartTypeMenu — WPS Sheets Home-ribbon "Chart" dropdown.
 *
 * Vertical list of chart families (matches the reference DOM: icon + label +
 * right chevron, rounded white panel with a soft shadow). Each enabled family
 * opens the shared ChartFlyout subtype gallery to its right; picking a subtype
 * creates the chart through the SAME backend path as the Insert ribbon
 * (useCreateChart + buildChartCreatePayload) so both entry points are identical.
 *
 * Disabled families (Stock, Combo, Mini Chart) mirror the Insert ribbon's
 * not-yet-available set — greyed, cursor: not-allowed, no submenu.
 *
 * Rendered via a portal at fixed coords so it isn't clipped by the ribbon's
 * overflow, and the subtype flyout is portalled the same way.
 */

import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type RefObject,
} from "react";
import { createPortal } from "react-dom";
import { useDropdownPosition } from "@/sheets/hooks/useDropdownPosition";
import { useCreateChart } from "@/sheets/hooks/useSheetCharts";
import type { SelectionRange } from "../../../types";
import type { ChartType } from "../../InsertRibbon/types";
import { buildChartCreatePayload } from "../../InsertRibbon/chartInsert";
import { ChartFlyout } from "../../InsertRibbon/ChartFlyout";
import {
  ColumnChartIcon,
  LineChartIcon,
  PieChartIcon,
  BarChartIcon,
  AreaChartIcon,
  ScatterChartIcon,
  StockChartIcon,
  RadarChartIcon,
  ComboChartIcon,
  MiniChartIcon,
  MenuChevronIcon,
} from "./ChartMenuIcons";

interface FamilyDef {
  type: ChartType;
  label: string;
  Icon: (props: { width?: number; height?: number }) => React.ReactElement;
  disabled?: boolean;
  /** Render a group separator above this row (before "Mini Chart"). */
  sepBefore?: boolean;
}

const FAMILIES: FamilyDef[] = [
  { type: "column", label: "Column Chart", Icon: ColumnChartIcon },
  { type: "line", label: "Line Chart", Icon: LineChartIcon },
  { type: "pie", label: "Pie Chart", Icon: PieChartIcon },
  { type: "bar", label: "Bar Chart", Icon: BarChartIcon },
  { type: "area", label: "Area Chart", Icon: AreaChartIcon },
  { type: "scatter", label: "X Y (Scatter)", Icon: ScatterChartIcon },
  { type: "stock", label: "Stock Chart", Icon: StockChartIcon, disabled: true },
  { type: "radar", label: "Radar Chart", Icon: RadarChartIcon },
  { type: "combination", label: "Combo Chart", Icon: ComboChartIcon, disabled: true },
  { type: "sparkline", label: "Mini Chart", Icon: MiniChartIcon, disabled: true, sepBefore: true },
];

const BORDER = "rgba(13,13,13,0.12)";

interface ChartTypeMenuProps {
  isOpen: boolean;
  onClose: () => void;
  anchorRef: RefObject<HTMLElement | null>;
  activeSheetId: number | null;
  selection: SelectionRange | null;
}

export function ChartTypeMenu({ isOpen, onClose, anchorRef, activeSheetId, selection }: ChartTypeMenuProps) {
  const menuRef = useRef<HTMLDivElement>(null);
  // Currently-hovered family + its row rect (viewport coords) so the subtype
  // flyout can be positioned flush to the right of that row.
  const [open, setOpen] = useState<{ type: ChartType; rect: DOMRect } | null>(null);
  const closeTimer = useRef<number | null>(null);

  // The subtype gallery opens flush to the RIGHT of the hovered family row, but
  // the Chart button sits at the far-right of the Home ribbon — so a rightward
  // flyout clips off-screen. Measure the gallery and flip it to the LEFT of the
  // row when there isn't room on the right, clamping vertically so the full
  // gallery stays in view. (useLayoutEffect → positioned before paint, no flash.)
  const flyRef = useRef<HTMLDivElement>(null);
  const [flyPos, setFlyPos] = useState<{ top: number; left: number } | null>(null);

  useLayoutEffect(() => {
    if (!open) {
      setFlyPos(null);
      return;
    }
    const fly = flyRef.current?.getBoundingClientRect();
    const w = fly?.width ?? 58;
    const h = fly?.height ?? 200;
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    let left = open.rect.right + 2;
    if (left + w > vw - 8) left = open.rect.left - w - 2;
    left = Math.max(8, Math.min(left, vw - w - 8));
    let top = open.rect.top;
    if (top + h > vh - 8) top = Math.max(8, vh - h - 8);
    setFlyPos({ top, left });
  }, [open]);

  const { trigger: createChart } = useCreateChart(activeSheetId ?? 0);

  const pos = useDropdownPosition({
    triggerRef: anchorRef,
    menuRef,
    open: isOpen,
    offset: 4,
    width: 153,
  });

  // Reset the hovered-family subtype flyout whenever the menu closes.
  useEffect(() => {
    if (!isOpen) setOpen(null);
  }, [isOpen]);

  // Dismiss on outside click / Escape.
  useEffect(() => {
    if (!isOpen) return;
    const onDown = (e: MouseEvent) => {
      if (menuRef.current?.contains(e.target as Node)) return;
      if (anchorRef.current?.contains(e.target as Node)) return;
      // Clicks inside the portalled flyout carry this marker so they don't
      // dismiss the menu before the pick handler runs.
      if ((e.target as Element)?.closest?.("[data-chart-subtype-flyout]")) return;
      onClose();
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("mousedown", onDown, true);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown, true);
      document.removeEventListener("keydown", onKey);
    };
  }, [isOpen, onClose, anchorRef]);

  const clearCloseTimer = useCallback(() => {
    if (closeTimer.current) {
      window.clearTimeout(closeTimer.current);
      closeTimer.current = null;
    }
  }, []);

  // Hover bridge: brief delay before closing the submenu so the mouse can
  // travel from the row into the flyout without it collapsing.
  const scheduleSubmenuClose = useCallback(() => {
    clearCloseTimer();
    closeTimer.current = window.setTimeout(() => setOpen(null), 140);
  }, [clearCloseTimer]);

  const openSubmenu = useCallback((type: ChartType, el: HTMLElement) => {
    clearCloseTimer();
    setOpen({ type, rect: el.getBoundingClientRect() });
  }, [clearCloseTimer]);

  const handleInsert = useCallback(
    (type: ChartType, subtypeKey: string) => {
      if (activeSheetId == null) return;
      createChart(buildChartCreatePayload(type, subtypeKey, selection)).catch(console.error);
    },
    [activeSheetId, createChart, selection],
  );

  if (!isOpen) return null;

  return createPortal(
    <div
      ref={menuRef}
      role="menu"
      aria-label="Insert chart"
      style={{
        position: "fixed",
        top: pos.top,
        left: pos.left,
        width: 153,
        minWidth: 153,
        zIndex: 1000,
        display: "flex",
        flexDirection: "column",
        padding: "6px 2px 2px 2px",
        background: "#ffffff",
        color: "#0d0d0d",
        border: `1px solid ${BORDER}`,
        borderRadius: 8,
        boxShadow: "rgba(13,13,13,0.08) 0px 12px 32px 0px",
        fontSize: 14,
        overflow: "hidden",
      }}
    >
      {FAMILIES.map(({ type, label, Icon, disabled, sepBefore }) => (
        <div key={type}>
          {sepBefore && (
            <div style={{ height: 1, margin: "2px 6px 5px", background: BORDER }} />
          )}
          <button
            type="button"
            role="menuitem"
            aria-disabled={disabled || undefined}
            disabled={disabled}
            title={disabled ? `${label} (not yet available)` : label}
            onMouseEnter={(e) => {
              if (!disabled) openSubmenu(type, e.currentTarget);
            }}
            onMouseLeave={() => {
              if (!disabled) scheduleSubmenuClose();
            }}
            onClick={(e) => {
              if (!disabled) openSubmenu(type, e.currentTarget);
            }}
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              width: "100%",
              padding: "5px 8px",
              marginBottom: 4,
              border: "none",
              borderRadius: 4,
              background: open?.type === type && !disabled ? "#E8F5EE" : "transparent",
              fontSize: 13,
              lineHeight: "22px",
              color: "#0d0d0d",
              opacity: disabled ? 0.4 : 1,
              cursor: disabled ? "not-allowed" : "pointer",
              whiteSpace: "nowrap",
            }}
            onFocus={() => {}}
            onMouseOver={(e) => {
              if (!disabled && open?.type !== type) e.currentTarget.style.background = "#F2F2F2";
            }}
            onMouseOut={(e) => {
              if (open?.type !== type) e.currentTarget.style.background = "transparent";
            }}
          >
            <span style={{ display: "flex", alignItems: "center" }}>
              <span style={{ display: "flex", marginRight: 8 }}>
                <Icon width={16} height={16} />
              </span>
              <span>{label}</span>
            </span>
            <span style={{ display: "flex" }}>
              <MenuChevronIcon width={16} height={16} />
            </span>
          </button>
        </div>
      ))}

      {/* Subtype gallery — flush to the right of the hovered family row. */}
      {open && (
        <div
          ref={flyRef}
          data-chart-subtype-flyout=""
          style={{
            position: "fixed",
            top: flyPos?.top ?? open.rect.top,
            left: flyPos?.left ?? open.rect.right + 2,
            zIndex: 1001,
          }}
          onMouseEnter={clearCloseTimer}
          onMouseLeave={scheduleSubmenuClose}
        >
          <ChartFlyout chartType={open.type} onPick={handleInsert} onClose={onClose} />
        </div>
      )}
    </div>,
    document.body,
  );
}

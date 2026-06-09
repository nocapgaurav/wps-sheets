"use client";

// FOUNDATION: Adapted from rl_components/excel/components/StatusBar/StatusBar.tsx
// Restyled to the WPS reference footer: a single row whose RIGHT segment holds the
// selection summary value + view-toggle cluster + zoom (− 100% +) + fullscreen.

import { useCallback, useMemo, useRef, useState } from "react";
import {
  SelectionSummaryIcon,
  CheckboxStatusIcon,
  TableViewIcon,
  EyeProtectIcon,
  MoveCrosshairIcon,
  ChevronDownIcon,
  MinusIcon,
  PlusIcon,
  FooterFullscreenIcon,
} from "@/sheets/ui/icons/AppIcons";
import { SheetViewMenu } from "./SheetViewMenu";
import { SwatchPalette } from "../ViewRibbon/ViewRibbon";

interface SelectedCellData {
  value: string;
  data_type: string;
}

interface StatusBarProps {
  zoom: number;
  onZoomChange: (zoom: number) => void;
  selectedCells?: SelectedCellData[];
  /** "Sheet view" display toggles (WPS footer menu). */
  showHeadings?: boolean;
  showGridlines?: boolean;
  onToggleHeadings?: (next: boolean) => void;
  onToggleGridlines?: (next: boolean) => void;
  /** Eye-protection (soft-green grid tint) toggle — the footer eye icon. */
  eyeProtect?: boolean;
  onToggleEyeProtect?: () => void;
  /** Highlight Row & Column — the footer crosshair button + colour palette. */
  highlightColor?: string | null;
  onHighlightChange?: (color: string | null) => void;
}

const ZOOM_MIN = 25;
const ZOOM_MAX = 400;
const ZOOM_STEP = 10;
const fmt = new Intl.NumberFormat(undefined, { maximumFractionDigits: 2 });

/** Compact summary value WPS shows inline in the footer for a multi-cell numeric
 *  selection (clicking the summary icon expands the full breakdown). Single-cell
 *  selections show nothing, matching the reference. NOTE: the exact aggregate the
 *  reference uses is unconfirmed from the one capture available — sum is the
 *  conventional default; revisit if the reference proves otherwise. */
function selectionSummaryValue(selectedCells: SelectedCellData[]): number | null {
  const numerics = selectedCells
    .filter((c) => c.data_type === "number" && c.value.trim() !== "")
    .map((c) => parseFloat(c.value))
    .filter((v) => !isNaN(v));
  if (numerics.length < 2) return null; // single cell / no numerics → no inline value
  return numerics.reduce((a, b) => a + b, 0);
}

const ICON_BTN =
  "flex h-6 w-6 items-center justify-center rounded text-wps-text-secondary hover:bg-gray-200/70 transition-colors";
// Not-yet-implemented status controls — greyed, no hover, cursor-not-allowed.
const ICON_BTN_DISABLED =
  "flex h-6 w-6 items-center justify-center rounded text-wps-text-secondary opacity-40 cursor-not-allowed";

export function StatusBar({
  zoom,
  onZoomChange,
  selectedCells = [],
  showHeadings = true,
  showGridlines = true,
  onToggleHeadings,
  onToggleGridlines,
  eyeProtect = false,
  onToggleEyeProtect,
  highlightColor = null,
  onHighlightChange,
}: StatusBarProps) {
  const summaryValue = useMemo(
    () => selectionSummaryValue(selectedCells),
    [selectedCells],
  );

  // "Sheet view" display-options popover.
  const sheetViewBtnRef = useRef<HTMLButtonElement>(null);
  const [sheetViewOpen, setSheetViewOpen] = useState(false);

  // "Highlight Row & Column" crosshair button + colour palette.
  const highlightAnchorRef = useRef<HTMLDivElement>(null);
  const [highlightOpen, setHighlightOpen] = useState(false);

  // Transient toast shown when eye-protection mode is toggled (WPS parity).
  const [eyeToast, setEyeToast] = useState<string | null>(null);
  const eyeToastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const handleEyeClick = useCallback(() => {
    onToggleEyeProtect?.();
    setEyeToast(eyeProtect ? "Eye protection mode turned off" : "Eye protection mode turned on");
    if (eyeToastTimer.current) clearTimeout(eyeToastTimer.current);
    eyeToastTimer.current = setTimeout(() => setEyeToast(null), 1800);
  }, [eyeProtect, onToggleEyeProtect]);

  const decrease = useCallback(
    () => onZoomChange(Math.max(ZOOM_MIN, zoom - ZOOM_STEP)),
    [zoom, onZoomChange],
  );
  const increase = useCallback(
    () => onZoomChange(Math.min(ZOOM_MAX, zoom + ZOOM_STEP)),
    [zoom, onZoomChange],
  );

  const toggleFullscreen = useCallback(() => {
    if (typeof document === "undefined") return;
    if (!document.fullscreenElement) {
      void document.documentElement.requestFullscreen?.().catch(() => {});
    } else {
      void document.exitFullscreen?.().catch(() => {});
    }
  }, []);

  const Divider = () => <div className="mx-1 h-3.5 w-px bg-wps-border" />;

  return (
    <div className="flex shrink-0 items-center gap-0.5 pl-2 pr-3 text-wps-text-secondary select-none">
      {/* Selection summary value (sum) + expander */}
      {summaryValue != null && (
        <span className="px-1 text-[12px] tabular-nums text-wps-text-secondary">
          {fmt.format(summaryValue)}
        </span>
      )}
      <button className={ICON_BTN_DISABLED} disabled aria-disabled="true" title="Statistics" aria-label="Statistics">
        <SelectionSummaryIcon className="h-4 w-4" />
      </button>

      <Divider />

      <button className={ICON_BTN_DISABLED} disabled aria-disabled="true" title="Selection status" aria-label="Selection status">
        <CheckboxStatusIcon className="h-4 w-4" />
      </button>

      <Divider />

      <button
        ref={sheetViewBtnRef}
        data-sheet-view-trigger
        className={ICON_BTN}
        title="Sheet view"
        aria-label="Sheet view"
        aria-haspopup="menu"
        aria-expanded={sheetViewOpen}
        onClick={() => setSheetViewOpen((v) => !v)}
      >
        <TableViewIcon className="h-4 w-4" />
      </button>
      <SheetViewMenu
        open={sheetViewOpen}
        anchorRect={sheetViewBtnRef.current?.getBoundingClientRect() ?? null}
        showHeadings={showHeadings}
        showGridlines={showGridlines}
        onToggleHeadings={(n) => onToggleHeadings?.(n)}
        onToggleGridlines={(n) => onToggleGridlines?.(n)}
        onClose={() => setSheetViewOpen(false)}
      />
      <span className="relative flex">
        <button
          className={`${ICON_BTN} ${eyeProtect ? "bg-[#e6f4ea] text-[#107c41]" : ""}`}
          title="Eye protection mode"
          aria-label="Eye protection mode"
          aria-pressed={eyeProtect}
          onClick={handleEyeClick}
        >
          <EyeProtectIcon className="h-4 w-4" />
        </button>
        {eyeToast && (
          <span
            role="status"
            className="pointer-events-none absolute bottom-full left-1/2 mb-2 -translate-x-1/2 whitespace-nowrap rounded-md border border-wps-border bg-white px-3 py-1.5 text-[12px] text-wps-text-primary shadow-[0_4px_16px_rgba(0,0,0,0.16)]"
          >
            {eyeToast}
            <span className="absolute left-1/2 top-full h-2 w-2 -translate-x-1/2 -translate-y-1 rotate-45 border-b border-r border-wps-border bg-white" />
          </span>
        )}
      </span>
      <div ref={highlightAnchorRef} className="relative flex">
        <button
          className={[
            "flex h-6 items-center gap-0.5 rounded px-1 transition-colors",
            highlightColor !== null
              ? "bg-[#e6f4ea] text-[#107c41]"
              : "text-wps-text-secondary hover:bg-gray-200/70",
          ].join(" ")}
          title="Highlight Row & Column"
          aria-label="Highlight Row & Column"
          aria-haspopup="menu"
          aria-expanded={highlightOpen}
          onClick={() => setHighlightOpen((v) => !v)}
        >
          <MoveCrosshairIcon className="h-4 w-4" />
          <ChevronDownIcon
            className={`h-2.5 w-2.5 transition-transform ${highlightOpen ? "rotate-180" : ""}`}
          />
        </button>
        <SwatchPalette
          open={highlightOpen}
          anchorRef={highlightAnchorRef}
          selected={highlightColor}
          openUp
          onPick={(color) => {
            onHighlightChange?.(color);
            setHighlightOpen(false);
          }}
          onClose={() => setHighlightOpen(false)}
        />
      </div>

      <Divider />

      {/* Zoom: − 100% + */}
      <button className={ICON_BTN} onClick={decrease} title="Zoom out" aria-label="Zoom out">
        <MinusIcon className="h-3.5 w-3.5" />
      </button>
      <button
        className="min-w-[44px] rounded px-1 text-center text-[12px] tabular-nums text-wps-text-secondary hover:bg-gray-200/70 transition-colors"
        title="Zoom"
        aria-label="Zoom level"
      >
        {zoom}%
      </button>
      <button className={ICON_BTN} onClick={increase} title="Zoom in" aria-label="Zoom in">
        <PlusIcon className="h-3.5 w-3.5" />
      </button>

      <button
        className={`${ICON_BTN} ml-0.5`}
        onClick={toggleFullscreen}
        title="Full screen"
        aria-label="Full screen"
      >
        <FooterFullscreenIcon className="h-4 w-4" />
      </button>
    </div>
  );
}

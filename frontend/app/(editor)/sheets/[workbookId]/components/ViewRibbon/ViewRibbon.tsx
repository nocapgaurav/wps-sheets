"use client";

// WPS View ribbon — pixel layout matched to WPS reference screenshot.
// Single flat row: icon + label items, no group dividers, no group labels.
// Gridlines / Headings render as blue WPS-style checkboxes.

import { useState, useRef, useEffect } from "react";
import { createPortal } from "react-dom";
import {
  EyeProtectIcon,
  CrosshairIcon,
  FreezePanesIcon,
  UnfreezeIcon,
  FreezeUpToRowIcon,
  FreezeUpToColumnIcon,
  FreezeTopRowIcon,
  FreezeFirstColumnIcon,
  FullScreenIcon,
  ExitFullScreenIcon,
  ZoomIcon,
  InterlacedIcon,
  CheckmarkIcon,
  ChevronDownIcon,
  ChevronUpIcon,
} from "@/sheets/ui/icons/AppIcons";
import { useUpdateSheet } from "@/sheets/hooks/useSheets";
import { usePortalDropdown } from "@/sheets/hooks/usePortalDropdown";

// ── Atoms ────────────────────────────────────────────────────────────────────

/**
 * Compact icon+label button used for non-toggle and dropdown-trigger items.
 * When `hasChevron` is true, renders as a split-button: the label half and the
 * chevron half hover independently with a small visible gap between them.
 */
function ToolButton({
  icon,
  label,
  hasChevron = false,
  active = false,
  title,
  onClick,
  onChevronClick,
}: {
  icon: React.ReactNode;
  label: string;
  hasChevron?: boolean;
  active?: boolean;
  title?: string;
  onClick?: () => void;
  /** Chevron-half click (split-button). Defaults to `onClick` so existing
   *  dropdown triggers (Freeze Panes, etc.) keep opening from either half. */
  onChevronClick?: () => void;
}) {
  if (!hasChevron) {
    return (
      <button
        type="button"
        title={title ?? label}
        onClick={onClick}
        className={[
          "flex h-7 items-center gap-1 rounded px-1.5 text-[12px] font-normal whitespace-nowrap transition-colors",
          active
            ? "bg-gray-100 text-wps-text-primary"
            : "text-wps-text-primary hover:bg-gray-100",
        ].join(" ")}
      >
        <span className="flex h-4 w-4 items-center justify-center shrink-0 text-[#333333]">
          {icon}
        </span>
        <span>{label}</span>
      </button>
    );
  }

  return (
    <div className="flex h-7 items-center gap-0.5 text-[12px] font-normal text-wps-text-primary whitespace-nowrap">
      <button
        type="button"
        title={title ?? label}
        onClick={onClick}
        className={[
          "flex h-full items-center gap-1 rounded-l rounded-r-none px-1.5 transition-colors",
          active ? "bg-gray-100" : "hover:bg-gray-100",
        ].join(" ")}
      >
        <span className="flex h-4 w-4 items-center justify-center shrink-0 text-[#333333]">
          {icon}
        </span>
        <span>{label}</span>
      </button>
      <button
        type="button"
        aria-label={`${label} menu`}
        onClick={onChevronClick ?? onClick}
        className={[
          "flex h-full items-center justify-center rounded-r rounded-l-none px-1 transition-colors",
          active ? "bg-gray-100" : "hover:bg-gray-100",
        ].join(" ")}
      >
        <ChevronDownIcon className="h-3 w-3 text-wps-text-secondary" />
      </button>
    </div>
  );
}

/** WPS-style square checkbox + label. Blue fill + white tick when checked. */
function CheckboxItem({
  label,
  checked,
  title,
  onChange,
}: {
  label: string;
  checked: boolean;
  title?: string;
  onChange: (next: boolean) => void;
}) {
  return (
    <button
      type="button"
      title={title ?? label}
      onClick={() => onChange(!checked)}
      className="flex h-7 items-center gap-1.5 rounded px-1.5 text-[12px] font-normal whitespace-nowrap text-wps-text-primary transition-colors hover:bg-gray-100"
    >
      <span
        className={[
          "flex h-[14px] w-[14px] items-center justify-center rounded-[2px] shrink-0",
          checked
            ? "bg-[#2C72E0] text-white"
            : "border border-[#B5B5B5] bg-white text-transparent",
        ].join(" ")}
      >
        {checked && <CheckmarkIcon className="h-[10px] w-[10px]" />}
      </span>
      <span>{label}</span>
    </button>
  );
}

// ── Dropdowns (UI-only stubs for now) ────────────────────────────────────────

// WPS Highlight Row & Column swatch palette — rgb fill + border (light & medium rows).
const HIGHLIGHT_SWATCHES: { fill: string; border: string }[][] = [
  [
    { fill: "#ffe0e0", border: "#f9cccc" },
    { fill: "#ffffcc", border: "#e2e29f" },
    { fill: "#ccffd3", border: "#b4e9bb" },
    { fill: "#e6e9ff", border: "#ced2f1" },
    { fill: "#fff2e3", border: "#cdcdcd" },
    { fill: "#e0fcff", border: "#c5eaee" },
    { fill: "#fff2ff", border: "#ebd8eb" },
  ],
  [
    { fill: "#dddddd", border: "#c4c4c4" },
    { fill: "#ffbabb", border: "#efa1a2" },
    { fill: "#fffdba", border: "#e2e095" },
    { fill: "#a9ffb6", border: "#a0e2aa" },
    { fill: "#d6d7ff", border: "#b9bae9" },
    { fill: "#ffe5c9", border: "#f2cda4" },
    { fill: "#c1f9ff", border: "#9adce3" },
    { fill: "#ffd5ff", border: "#edbced" },
  ],
];

/** WPS "no highlight" tile — white square with red diagonal slash. */
function NoHighlightIcon({ className }: { className?: string }) {
  return (
    <svg
      className={className}
      viewBox="0 0 16 16"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
    >
      <path
        d="M12 4L4 12"
        stroke="#DD3332"
        strokeWidth="1.5"
        strokeLinecap="round"
        vectorEffect="non-scaling-stroke"
      />
    </svg>
  );
}

/**
 * Portaled 2-row WPS swatch palette. Shared by Highlight Row & Column and
 * Interlaced Mark — pixel-matched to the plucked WPS popup (18px tiles,
 * 10px gap, 9px row gap, rounded shadow card).
 */
export function SwatchPalette({
  open,
  anchorRef,
  selected,
  onPick,
  onClose,
  openUp = false,
}: {
  open: boolean;
  anchorRef: React.RefObject<HTMLDivElement | null>;
  selected: string | null;
  onPick: (color: string | null) => void;
  onClose: () => void;
  /** Open above the anchor (e.g. footer status bar) instead of below. */
  openUp?: boolean;
}) {
  const popupRef = useRef<HTMLDivElement>(null);
  const [pos, setPos] = useState<{ top?: number; bottom?: number; left: number }>({ top: 0, left: 0 });

  useEffect(() => {
    if (!open || !anchorRef.current) return;
    const rect = anchorRef.current.getBoundingClientRect();
    if (openUp) {
      const vh = typeof window !== "undefined" ? window.innerHeight : 720;
      setPos({ bottom: vh - rect.top + 6, left: rect.left + rect.width / 2 });
    } else {
      setPos({ top: rect.bottom + 6, left: rect.left + rect.width / 2 });
    }
  }, [open, anchorRef, openUp]);

  useEffect(() => {
    if (!open) return;
    const handleClickOutside = (e: MouseEvent) => {
      const target = e.target as Node;
      if (
        popupRef.current &&
        !popupRef.current.contains(target) &&
        anchorRef.current &&
        !anchorRef.current.contains(target)
      ) {
        onClose();
      }
    };
    document.addEventListener("mousedown", handleClickOutside, true);
    return () =>
      document.removeEventListener("mousedown", handleClickOutside, true);
  }, [open, anchorRef, onClose]);

  if (!open || typeof document === "undefined") return null;

  return createPortal(
    <div
      ref={popupRef}
      className="fixed z-[1000] rounded-lg border bg-white px-2 py-1.5 shadow-[0_12px_32px_0_rgba(13,13,13,0.08)]"
      style={{
        top: pos.top,
        bottom: pos.bottom,
        left: pos.left,
        transform: "translateX(-50%)",
        borderColor: "rgba(13,13,13,0.12)",
      }}
    >
      {/* Row 1: No-highlight tile + light swatches */}
      <div className="flex items-center">
        <button
          type="button"
          title="No highlight"
          onClick={() => onPick(null)}
          className={[
            "flex h-[18px] w-[18px] items-center justify-center rounded-[3px] border bg-white transition-shadow",
            selected === null
              ? "ring-1 ring-[#2C72E0]"
              : "hover:ring-1 hover:ring-[#2C72E0]",
          ].join(" ")}
          style={{ borderColor: "rgba(8,14,23,0.06)" }}
        >
          <NoHighlightIcon className="h-[14px] w-[14px]" />
        </button>
        {HIGHLIGHT_SWATCHES[0].map((sw) => (
          <button
            key={sw.fill}
            type="button"
            title={sw.fill}
            onClick={() => onPick(sw.fill)}
            className={[
              "ml-[10px] h-[18px] w-[18px] rounded-[3px] border transition-shadow",
              selected === sw.fill
                ? "ring-1 ring-[#2C72E0]"
                : "hover:ring-1 hover:ring-[#2C72E0]",
            ].join(" ")}
            style={{ backgroundColor: sw.fill, borderColor: sw.border }}
          />
        ))}
      </div>

      {/* Row 2: gray + medium swatches */}
      <div className="mt-[9px] flex items-center">
        {HIGHLIGHT_SWATCHES[1].map((sw, i) => (
          <button
            key={sw.fill}
            type="button"
            title={sw.fill}
            onClick={() => onPick(sw.fill)}
            className={[
              i === 0 ? "" : "ml-[10px]",
              "h-[18px] w-[18px] rounded-[3px] border transition-shadow",
              selected === sw.fill
                ? "ring-1 ring-[#2C72E0]"
                : "hover:ring-1 hover:ring-[#2C72E0]",
            ].join(" ")}
            style={{ backgroundColor: sw.fill, borderColor: sw.border }}
          />
        ))}
      </div>
    </div>,
    document.body
  );
}

// Default highlight tint = the first swatch in the palette (WPS default).
export const DEFAULT_HIGHLIGHT_COLOR = HIGHLIGHT_SWATCHES[0][0].fill;

function HighlightRowColDropdown({
  highlightColor,
  onHighlightChange,
}: {
  highlightColor: string | null;
  onHighlightChange: (color: string | null) => void;
}) {
  const [open, setOpen] = useState(false);
  const anchorRef = useRef<HTMLDivElement>(null);
  // Remember the last colour so toggling the mode off then on restores it
  // (falls back to the WPS default on first-ever enable).
  const lastColorRef = useRef<string>(highlightColor ?? DEFAULT_HIGHLIGHT_COLOR);

  return (
    <div ref={anchorRef} className="relative">
      <ToolButton
        icon={<CrosshairIcon className="h-4 w-4" />}
        label="Highlight Row & Column"
        hasChevron
        active={open || highlightColor !== null}
        title="Highlight active cell's row and column"
        // Label half toggles highlighting on/off (it does NOT open the palette):
        // ON applies the last/default colour to the active cell's row + column.
        onClick={() =>
          onHighlightChange(highlightColor ? null : lastColorRef.current)
        }
        // The colour palette opens only from the chevron half.
        onChevronClick={() => setOpen((v) => !v)}
      />
      <SwatchPalette
        open={open}
        anchorRef={anchorRef}
        selected={highlightColor}
        onPick={(c) => {
          if (c) lastColorRef.current = c;
          onHighlightChange(c);
          setOpen(false);
        }}
        onClose={() => setOpen(false)}
      />
    </div>
  );
}

/** Convert a 1-based column index to its A1 letter (1 → A, 26 → Z, 27 → AA…). */
function columnLetter(col: number): string {
  if (col < 1) return "A";
  let result = "";
  let n = col;
  while (n > 0) {
    const rem = (n - 1) % 26;
    result = String.fromCharCode(65 + rem) + result;
    n = Math.floor((n - 1) / 26);
  }
  return result;
}

// `usePortalDropdown` was inlined here; it now lives in
// `lib/sheets/hooks/usePortalDropdown.ts` per LLD rule F1 (hooks in
// hooks/ directory only).

interface FreezePanesDropdownProps {
  activeRow?: number; // 1-based
  activeCol?: number; // 1-based (A = 1)
  frozenRows?: number;
  frozenCols?: number;
  onFreeze?: (rows: number, cols: number) => void;
  /** Freeze the leftmost visible column ("First Column"). commit=false previews
   *  on hover, commit=true applies. */
  onFreezeFirstColumn?: (commit: boolean) => void;
  onFreezeFirstRow?: (commit: boolean) => void;
  onFreezePreview?: (preview: { rows: number; cols: number } | null) => void;
}

function FreezePanesDropdown({
  activeRow = 1,
  activeCol = 1,
  frozenRows = 0,
  frozenCols = 0,
  onFreeze,
  onFreezeFirstColumn,
  onFreezeFirstRow,
  onFreezePreview,
}: FreezePanesDropdownProps) {
  const anchorRef = useRef<HTMLDivElement>(null);
  const { open, setOpen, popupRef, pos } = usePortalDropdown(anchorRef);

  // Clear any lingering hover preview whenever the menu closes (outside-click,
  // apply, or chevron toggle) so the grid tint never gets stuck on.
  useEffect(() => {
    if (!open) onFreezePreview?.(null);
  }, [open, onFreezePreview]);
  const preview = (rows: number, cols: number) =>
    onFreezePreview?.({ rows, cols });
  const clearPreview = () => onFreezePreview?.(null);

  // "Up to ..." baselines must NOT clamp at 1 — Math.max(1, ...) made the
  // freeze-up-to-A1 case freeze row 1 + col A, which is wrong (there's
  // nothing above or left of A1). Use 0 so the action is a no-op there.
  const upToRow = Math.max(0, activeRow - 1);
  const upToColIdx = Math.max(0, activeCol - 1);
  const upToColLetter = upToColIdx > 0 ? columnLetter(upToColIdx) : "";
  const showUpToRow = activeRow > 1;
  const showUpToCol = activeCol > 1;
  // Show "Up to Cell" only when both axes have freeze potential. When only
  // one axis qualifies (e.g. cursor in column A but row 5), the dedicated
  // "Up to Row N" item already covers it — keeping "Up to Cell" then would
  // just be a duplicate row in the menu.
  const showUpToCell = upToRow > 0 && upToColIdx > 0;
  const hasUpToBlock = showUpToCell || showUpToRow || showUpToCol;
  const isFrozen = frozenRows > 0 || frozenCols > 0;

  const apply = (rows: number, cols: number) => {
    clearPreview();
    onFreeze?.(rows, cols);
    setOpen(false);
  };

  return (
    <div ref={anchorRef} className="relative">
      <ToolButton
        icon={<FreezePanesIcon className="h-4 w-4" />}
        label="Freeze Panes"
        hasChevron
        active={open}
        title="Freeze Panes"
        onClick={() => setOpen((v) => !v)}
      />
      {open &&
        typeof document !== "undefined" &&
        createPortal(
          <div
            ref={popupRef}
            onMouseLeave={clearPreview}
            className="fixed z-[1000] min-w-[220px] rounded-lg border bg-white py-1.5 shadow-[0_12px_32px_0_rgba(13,13,13,0.08)]"
            style={{
              top: pos.top,
              left: pos.left,
              borderColor: "rgba(13,13,13,0.12)",
            }}
          >
            {/* Unfreeze — shown only when an active freeze exists (matches the
                WPS reference, which hides it entirely when nothing is frozen). */}
            {isFrozen && (
              <>
                <MenuItem
                  icon={<UnfreezeIcon className="h-4 w-4" />}
                  label="Unfreeze"
                  onMouseEnter={clearPreview}
                  onClick={() => apply(0, 0)}
                />
                <div
                  className="my-1 h-px"
                  style={{ backgroundColor: "rgba(13,13,13,0.08)" }}
                />
              </>
            )}
            {showUpToCell && (
              <MenuItem
                icon={<FreezePanesIcon className="h-4 w-4" />}
                label={`Up to Cell (Row ${upToRow} Column ${upToColLetter})`}
                onMouseEnter={() => preview(upToRow, upToColIdx)}
                onClick={() => apply(upToRow, upToColIdx)}
              />
            )}
            {showUpToRow && (
              <MenuItem
                icon={<FreezeUpToRowIcon className="h-4 w-4" />}
                label={`Up to Row ${upToRow}`}
                onMouseEnter={() => preview(upToRow, 0)}
                onClick={() => apply(upToRow, 0)}
              />
            )}
            {showUpToCol && (
              <MenuItem
                icon={<FreezeUpToColumnIcon className="h-4 w-4" />}
                label={`Up to Column ${upToColLetter}`}
                onMouseEnter={() => preview(0, upToColIdx)}
                onClick={() => apply(0, upToColIdx)}
              />
            )}
            {hasUpToBlock && (
              <div
                className="my-1 h-px"
                style={{ backgroundColor: "rgba(13,13,13,0.08)" }}
              />
            )}
            {/* Freeze Header — same behaviour as "Top Row" (freezes the topmost
                visible row), wired to share the handler with no extra state. */}
            <MenuItem
              icon={<FreezePanesIcon className="h-4 w-4" />}
              label="Freeze Header"
              onMouseEnter={() => onFreezeFirstRow?.(false)}
              onClick={() => {
                onFreezeFirstRow?.(true);
                setOpen(false);
              }}
            />
            <MenuItem
              icon={<FreezeTopRowIcon className="h-4 w-4" />}
              label="Top Row"
              onMouseEnter={() => onFreezeFirstRow?.(false)}
              onClick={() => {
                onFreezeFirstRow?.(true);
                setOpen(false);
              }}
            />
            <MenuItem
              icon={<FreezeFirstColumnIcon className="h-4 w-4" />}
              label="First Column"
              onMouseEnter={() => onFreezeFirstColumn?.(false)}
              onClick={() => {
                onFreezeFirstColumn?.(true);
                setOpen(false);
              }}
            />
          </div>,
          document.body
        )}
    </div>
  );
}

/** Single row inside a Freeze Panes / Zoom menu. */
function MenuItem({
  icon,
  label,
  onClick,
  onMouseEnter,
  onMouseLeave,
  trailing,
  disabled = false,
}: {
  icon: React.ReactNode;
  label: string;
  onClick: () => void;
  onMouseEnter?: () => void;
  onMouseLeave?: () => void;
  trailing?: React.ReactNode;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      onMouseEnter={onMouseEnter}
      onMouseLeave={onMouseLeave}
      disabled={disabled}
      className={[
        "flex w-full items-center gap-2 px-3 py-1.5 text-left text-[12px]",
        disabled
          ? "text-wps-text-tertiary cursor-not-allowed opacity-60"
          : "text-wps-text-primary hover:bg-gray-100",
      ].join(" ")}
    >
      <span className="flex h-4 w-4 items-center justify-center shrink-0 text-[#333333]">
        {icon}
      </span>
      <span className="flex-1">{label}</span>
      {trailing}
    </button>
  );
}

const ZOOM_LEVELS = [200, 150, 120, 100, 80, 50, 20];
/** Hard floor for the actual zoom applied to the grid — anything lower clamps
 *  to this so the cells remain readable. (The "20" option still shows in the
 *  dropdown, but selecting it caps to MIN_EFFECTIVE_ZOOM.) */
const MIN_EFFECTIVE_ZOOM = 40;

interface ZoomDropdownProps {
  zoom?: number;
  onZoomChange?: (zoom: number) => void;
}

function ZoomDropdown({ zoom = 100, onZoomChange }: ZoomDropdownProps) {
  const anchorRef = useRef<HTMLDivElement>(null);
  const { open, setOpen, popupRef, pos } = usePortalDropdown(anchorRef);

  return (
    <div ref={anchorRef} className="relative">
      <ToolButton
        icon={<ZoomIcon className="h-4 w-4" />}
        label="Zoom"
        hasChevron
        active={open}
        title="Zoom"
        onClick={() => setOpen((v) => !v)}
      />
      {open &&
        typeof document !== "undefined" &&
        createPortal(
          <div
            ref={popupRef}
            className="fixed z-[1000] min-w-[150px] rounded-lg border bg-white py-1.5 shadow-[0_12px_32px_0_rgba(13,13,13,0.08)]"
            style={{
              top: pos.top,
              left: pos.left,
              borderColor: "rgba(13,13,13,0.12)",
            }}
          >
            {ZOOM_LEVELS.map((level) => {
              const isCurrent = level === zoom;
              return (
                <button
                  key={level}
                  type="button"
                  onClick={() => {
                    onZoomChange?.(Math.max(MIN_EFFECTIVE_ZOOM, level));
                    setOpen(false);
                  }}
                  className="flex w-full items-center gap-2 px-3 py-1.5 text-left text-[13px] text-wps-text-primary hover:bg-gray-100"
                >
                  <span className="flex h-3.5 w-3.5 items-center justify-center shrink-0">
                    {isCurrent && (
                      <CheckmarkIcon className="h-3.5 w-3.5 text-[#2C72E0]" />
                    )}
                  </span>
                  <span>{level}</span>
                </button>
              );
            })}
          </div>,
          document.body
        )}
    </div>
  );
}

function InterlacedMarkDropdown({
  interlacedColor,
  onInterlacedChange,
}: {
  interlacedColor: string | null;
  onInterlacedChange: (color: string | null) => void;
}) {
  const [open, setOpen] = useState(false);
  const anchorRef = useRef<HTMLDivElement>(null);
  // Remember the last colour so toggling the mode off then on restores it
  // (falls back to the WPS default on first-ever enable).
  const lastColorRef = useRef<string>(
    interlacedColor ?? DEFAULT_HIGHLIGHT_COLOR
  );

  return (
    <div ref={anchorRef} className="relative">
      <ToolButton
        icon={<InterlacedIcon className="h-4 w-4" />}
        label="Interlaced Mark"
        hasChevron
        active={open || interlacedColor !== null}
        title="Interlaced row coloring"
        // Label half toggles interlaced marking on/off (it does NOT open the
        // palette): ON applies the last/default colour to alternating rows.
        onClick={() =>
          onInterlacedChange(interlacedColor ? null : lastColorRef.current)
        }
        // The colour palette opens only from the chevron half.
        onChevronClick={() => setOpen((v) => !v)}
      />
      <SwatchPalette
        open={open}
        anchorRef={anchorRef}
        selected={interlacedColor}
        onPick={(c) => {
          if (c) lastColorRef.current = c;
          onInterlacedChange(c);
          setOpen(false);
        }}
        onClose={() => setOpen(false)}
      />
    </div>
  );
}

// ── Props ────────────────────────────────────────────────────────────────────

interface ViewRibbonProps {
  activeSheetId?: number | null;
  initialGridlines?: boolean;
  initialHeadings?: boolean;
  /** 1-based active row (defaults to 1). */
  activeRow?: number;
  /** 1-based active column index (defaults to 1 = A). */
  activeCol?: number;
  /** Currently selected interlaced-row colour (null = disabled). */
  interlacedColor?: string | null;
  onInterlacedChange?: (color: string | null) => void;
  /** Current zoom percentage (10-400). Sourced from page-level state so the
   *  ZoomDropdown and the spreadsheet canvas stay in lock-step. */
  zoom?: number;
  onZoomChange?: (zoom: number) => void;
  /** WPS "Eye Protection Mode" — when on, the grid background is tinted a
   *  soft green to reduce glare. */
  eyeProtect?: boolean;
  onEyeProtectChange?: (next: boolean) => void;
  /** Highlight Row & Column tint — fills the active row + column with this
   *  color so the active cell stands out. null = disabled. */
  highlightColor?: string | null;
  onHighlightChange?: (color: string | null) => void;
  /** Current freeze state — used by FreezePanesDropdown to decide whether to
   *  show the "Unfreeze Panes" option. */
  frozenRows?: number;
  frozenCols?: number;
  /** Atomic setter — Freeze Panes dropdown calls this with (rows, cols). */
  onFreeze?: (rows: number, cols: number) => void;
  /** Freeze the leftmost visible column ("First Column"). commit=false previews
   *  on hover, commit=true applies. */
  onFreezeFirstColumn?: (commit: boolean) => void;
  onFreezeFirstRow?: (commit: boolean) => void;
  /** Hover preview — Freeze Panes dropdown calls this with the rows/cols that
   *  WOULD be frozen by the hovered option (null clears the preview). */
  onFreezePreview?: (preview: { rows: number; cols: number } | null) => void;
  /** Page-level collapse state — when true, the parent hides RibbonTabs +
   *  RibbonBody (so the chevron-up button effectively collapses the whole
   *  ribbon strip). Falls back to a local state if the parent doesn't pass
   *  these (e.g. dev preview / standalone tests). */
  ribbonCollapsed?: boolean;
  onToggleCollapse?: () => void;
}

// ── Main component ───────────────────────────────────────────────────────────

export function ViewRibbon({
  activeSheetId,
  initialGridlines = true,
  initialHeadings = true,
  activeRow = 1,
  activeCol = 1,
  interlacedColor = null,
  onInterlacedChange,
  zoom = 100,
  onZoomChange,
  eyeProtect = false,
  onEyeProtectChange,
  highlightColor = null,
  onHighlightChange,
  frozenRows = 0,
  frozenCols = 0,
  onFreeze,
  onFreezeFirstColumn,
  onFreezeFirstRow,
  onFreezePreview,
  ribbonCollapsed,
  onToggleCollapse,
}: ViewRibbonProps) {
  // Native browser fullscreen — mirrors the rl_excel handler. The
  // `fullscreenchange` listener keeps the toggle button's active state in
  // sync when the user presses Escape (or F11 to exit).
  const [fullScreen, setFullScreen] = useState(false);
  useEffect(() => {
    if (typeof document === "undefined") return;
    const handle = () => setFullScreen(!!document.fullscreenElement);
    document.addEventListener("fullscreenchange", handle);
    return () => document.removeEventListener("fullscreenchange", handle);
  }, []);

  // Auto-collapse the ribbon strip whenever the browser enters fullscreen, and
  // expand back on exit — matches WPS behavior. Only sync when there is a
  // parent-controlled collapse handler (otherwise we'd be flipping the local
  // fallback for no visible effect, which is wasteful).
  useEffect(() => {
    if (onToggleCollapse == null) return;
    if (fullScreen && !ribbonCollapsed) {
      onToggleCollapse();
    } else if (!fullScreen && ribbonCollapsed) {
      onToggleCollapse();
    }
    // We intentionally depend on `fullScreen` only — re-triggering on every
    // ribbonCollapsed flip would cause an infinite toggle loop.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fullScreen]);
  const handleFullScreenToggle = async () => {
    if (typeof document === "undefined") return;
    try {
      if (!document.fullscreenElement) {
        await document.documentElement.requestFullscreen();
      } else {
        await document.exitFullscreen();
      }
    } catch (err) {
      console.error("Error toggling fullscreen:", err);
    }
  };
  const [gridlines, setGridlines] = useState(initialGridlines);
  const [headings, setHeadings] = useState(initialHeadings);

  // Keep local toggle state in sync when the parent re-derives from a fresh
  // active-sheet object (e.g. sheet switch, SWR cache refresh).
  useEffect(() => setGridlines(initialGridlines), [initialGridlines]);
  useEffect(() => setHeadings(initialHeadings), [initialHeadings]);

  const { trigger: updateSheet } = useUpdateSheet(activeSheetId ?? null);

  const handleGridlinesChange = (next: boolean) => {
    setGridlines(next);
    if (activeSheetId != null) {
      void updateSheet({ view_grid_lines: next });
    }
  };

  const handleHeadingsChange = (next: boolean) => {
    setHeadings(next);
    if (activeSheetId != null) {
      void updateSheet({ view_headings: next });
    }
  };

  // ── View setting persistence wrappers ───────────────────────────────────
  // page.tsx owns the local state for these (frozenRows/Cols are managed
  // there too because of undo/redo + selection-anchor logic). Each handler
  // fires the existing callback so local state updates immediately, then
  // PATCHes the change to the backend so it survives a page reload.
  const handleZoomChange = (next: number) => {
    onZoomChange?.(next);
    if (activeSheetId != null) {
      void updateSheet({ view_zoom: next });
    }
  };

  const handleEyeProtectChange = (next: boolean) => {
    onEyeProtectChange?.(next);
    if (activeSheetId != null) {
      void updateSheet({ view_eye_protect: next });
    }
  };

  const handleInterlacedChange = (next: string | null) => {
    onInterlacedChange?.(next);
    if (activeSheetId != null) {
      void updateSheet({ view_interlaced_color: next });
    }
  };

  const handleHighlightChange = (next: string | null) => {
    onHighlightChange?.(next);
    if (activeSheetId != null) {
      void updateSheet({ view_highlight_color: next });
    }
  };

  // Freeze persistence lives in page.tsx alongside the undo/redo entry so
  // a single PATCH covers both initial action and replays. ViewRibbon just
  // forwards the click to the parent callback.

  // Prefer page-level collapse state (so chevron-up actually hides the whole
  // ribbon strip from above). Fall back to local state for previews.
  const [localCollapsed, setLocalCollapsed] = useState(false);
  const collapsed = ribbonCollapsed ?? localCollapsed;
  const toggleCollapse = onToggleCollapse ?? (() => setLocalCollapsed((v) => !v));

  return (
    <div className="relative flex h-[44px] items-center justify-center overflow-x-auto bg-wps-bg-ribbon px-3 scrollbar-hide">
      <div className="flex items-center gap-3">
        <ToolButton
          icon={<EyeProtectIcon className="h-4 w-4" />}
          label="Eye Protection Mode"
          title="Eye Protection Mode"
          active={eyeProtect}
          onClick={() => handleEyeProtectChange(!eyeProtect)}
        />

        <HighlightRowColDropdown
          highlightColor={highlightColor}
          onHighlightChange={handleHighlightChange}
        />

        <FreezePanesDropdown
          activeRow={activeRow}
          activeCol={activeCol}
          frozenRows={frozenRows}
          frozenCols={frozenCols}
          onFreeze={onFreeze}
          onFreezeFirstColumn={onFreezeFirstColumn}
          onFreezeFirstRow={onFreezeFirstRow}
          onFreezePreview={onFreezePreview}
        />

        <ToolButton
          icon={
            fullScreen ? (
              <ExitFullScreenIcon className="h-4 w-4" />
            ) : (
              <FullScreenIcon className="h-4 w-4" />
            )
          }
          label={fullScreen ? "Exit Full Screen" : "Full Screen"}
          title={fullScreen ? "Exit Full Screen (Esc)" : "Full Screen (F11)"}
          active={fullScreen}
          onClick={handleFullScreenToggle}
        />

        <ZoomDropdown
          zoom={zoom}
          onZoomChange={handleZoomChange}
        />

        <CheckboxItem
          label="Gridlines"
          checked={gridlines}
          onChange={handleGridlinesChange}
        />

        <CheckboxItem
          label="Headings"
          checked={headings}
          onChange={handleHeadingsChange}
        />

        <InterlacedMarkDropdown
          interlacedColor={interlacedColor}
          onInterlacedChange={handleInterlacedChange}
        />
      </div>

      <button
        type="button"
        title={collapsed ? "Expand the Ribbon" : "Collapse the Ribbon"}
        onClick={toggleCollapse}
        className="absolute right-2 top-1/2 -translate-y-1/2 flex h-6 w-6 items-center justify-center rounded text-wps-text-secondary hover:bg-gray-100 hover:text-wps-text-primary"
      >
        {collapsed ? (
          <ChevronDownIcon className="h-3.5 w-3.5" />
        ) : (
          <ChevronUpIcon className="h-3.5 w-3.5" />
        )}
      </button>
    </div>
  );
}

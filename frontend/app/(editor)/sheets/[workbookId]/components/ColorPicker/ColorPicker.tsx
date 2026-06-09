"use client";

import { useEffect, useRef, useState } from "react";
import { useDropdownPosition } from "@/sheets/hooks/useDropdownPosition";
import { createPortal } from "react-dom";
import { ColorPickerModal } from "../ColorPickerModal";

// Classic Office theme palette (matches the WPS reference dropdown): 10 base
// theme colors, each with 5 tint/shade variations laid out under its column.
const THEME_COLORS: { label: string; color: string }[] = [
  { label: "White, Background 1", color: "#FFFFFF" },
  { label: "Black, Text 1", color: "#000000" },
  { label: "White, Background 2", color: "#E7E6E6" },
  { label: "Dark Blue, Text 2", color: "#44546A" },
  { label: "Blue, Accent 1", color: "#5B9BD5" },
  { label: "Orange, Accent 2", color: "#ED7D31" },
  { label: "Gray, Accent 3", color: "#A5A5A5" },
  { label: "Gold, Accent 4", color: "#FFC000" },
  { label: "Blue, Accent 5", color: "#4472C4" },
  { label: "Green, Accent 6", color: "#70AD47" },
];

// 50 variations, row-major (5 rows × 10 columns), aligned under each base color.
const THEME_VARIATIONS: string[] = [
  "#F2F2F2", "#7F7F7F", "#D0CECE", "#D6DCE4", "#DDEBF7", "#FBE5D6", "#EDEDED", "#FFF2CC", "#D9E1F2", "#E2EFDA",
  "#D9D9D9", "#595959", "#AEAAAA", "#ACB9CA", "#BDD7EE", "#F8CBAD", "#DBDBDB", "#FFE699", "#B4C6E7", "#C6E0B4",
  "#BFBFBF", "#404040", "#757171", "#8496B0", "#9DC3E6", "#F4B183", "#C9C9C9", "#FFD966", "#8EAADB", "#A9D08E",
  "#A6A6A6", "#262626", "#3B3838", "#333F4F", "#2E75B6", "#C55A11", "#7B7B7B", "#BF9000", "#2F5597", "#548235",
  "#808080", "#0D0D0D", "#161616", "#222A35", "#1F4E79", "#833C00", "#525252", "#7F6000", "#203864", "#375623",
];

const STANDARD_COLORS: { label: string; color: string }[] = [
  { label: "Dark Red", color: "#C00000" },
  { label: "Red", color: "#FF0000" },
  { label: "Orange", color: "#FFC000" },
  { label: "Yellow", color: "#FFFF00" },
  { label: "Light Green", color: "#92D050" },
  { label: "Green", color: "#00B050" },
  { label: "Light Blue", color: "#00B0F0" },
  { label: "Blue", color: "#0070C0" },
  { label: "Dark Blue", color: "#002060" },
  { label: "Purple", color: "#7030A0" },
];

const RECENT_KEY = "wps-recent-colors";

function getRecentColors(): string[] {
  try {
    const stored = localStorage.getItem(RECENT_KEY);
    return stored ? (JSON.parse(stored) as string[]) : [];
  } catch {
    return [];
  }
}

function addRecentColor(color: string): void {
  const recent = getRecentColors().filter((c) => c.toLowerCase() !== color.toLowerCase());
  const updated = [color, ...recent].slice(0, 20); // up to 2 rows of 10
  try {
    localStorage.setItem(RECENT_KEY, JSON.stringify(updated));
  } catch {
    // ignore
  }
}

interface ColorPickerProps {
  trigger: React.ReactNode;
  value: string;
  onChange: (color: string) => void;
  ariaLabel: string;
  /** "font" shows an "Automatic" reset row; "fill" shows "No Fill". */
  mode?: "font" | "fill";
  /** When provided (fill mode), shows an Excel-style "Highlight Cells Rules"
   *  section; clicking a rule type fires this with the rule id. */
  onHighlightRules?: (ruleType: string) => void;
}

// WPS "Highlight Cells Rules" flyout items (matches the reference). `divider`
// rows render a separator. Selecting any item opens the right-side panel.
const HIGHLIGHT_RULES: { id: string; label: string }[] = [
  { id: "duplicate-values", label: "Duplicate Values" },
  { id: "unique-values", label: "Unique Values" },
  { id: "blanks", label: "Blanks" },
  { id: "divider", label: "" },
  { id: "today", label: "Today" },
  { id: "tomorrow", label: "Tomorrow" },
  { id: "yesterday", label: "Yesterday" },
  { id: "last-7-days", label: "Last 7 Days" },
  { id: "divider", label: "" },
  { id: "more", label: "More" },
];

const PANEL_WIDTH = 324;

export function ColorPicker({ trigger, value, onChange, ariaLabel, mode = "fill", onHighlightRules }: ColorPickerProps) {
  const [open, setOpen] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [recentColors, setRecentColors] = useState<string[]>([]);
  const [modalAnchor, setModalAnchor] = useState<{ top: number; left: number } | null>(null);
  const [hlFlyout, setHlFlyout] = useState<{ top: number; left: number } | null>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const hlRowRef = useRef<HTMLButtonElement>(null);
  const moreBtnRef = useRef<HTMLButtonElement>(null);

  const openMoreColors = () => {
    const r = moreBtnRef.current?.getBoundingClientRect();
    const W = 317, H = 252, gap = 8;
    if (r) {
      let left = r.right + gap;
      if (left + W > window.innerWidth - 8) left = Math.max(8, r.left - W - gap);
      let top = r.top - 8;
      if (top + H > window.innerHeight - 8) top = Math.max(8, window.innerHeight - H - 8);
      setModalAnchor({ top, left });
    }
    setModalOpen(true);
  };

  useEffect(() => {
    if (open) setRecentColors(getRecentColors());
  }, [open]);

  const menuPos = useDropdownPosition({
    triggerRef,
    menuRef,
    open,
    offset: 4,
    width: PANEL_WIDTH,
  });

  useEffect(() => {
    if (!open) return;
    function handleClick(e: MouseEvent) {
      const target = e.target as Element;
      const inTrigger = triggerRef.current?.contains(target);
      const inMenu = menuRef.current?.contains(target);
      const inModal = target?.closest?.("[data-colorpicker-modal]");
      const inFlyout = target?.closest?.("[data-highlight-flyout]");
      // Clicking outside the trigger, dropdown, More Colors panel, and the
      // Highlight Cells Rules flyout closes everything. (The flyout lives in a
      // separate portal, so without this it would be treated as "outside" and
      // unmount on mousedown before its onClick could fire.)
      if (!inTrigger && !inMenu && !inModal && !inFlyout) {
        setOpen(false);
        setModalOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClick);
    return () => document.removeEventListener("mousedown", handleClick);
  }, [open]);

  function handleSelect(color: string) {
    // Persist to recents; the visible Recent row refreshes on next open.
    addRecentColor(color);
    onChange(color);
    setModalOpen(false);
    setOpen(false);
  }

  function handleReset() {
    // Font "Automatic" = black (selects the black swatch); Fill = no fill.
    onChange(mode === "font" ? "#000000" : "");
    setModalOpen(false);
    setOpen(false);
  }

  const panel = open && typeof document !== "undefined" ? (
    <div
      ref={menuRef}
      data-colorpicker-dropdown
      role="dialog"
      aria-label={ariaLabel}
      style={{ position: "fixed", top: menuPos.top, left: menuPos.left, width: PANEL_WIDTH, zIndex: 1600 }}
      className="rounded-lg border border-wps-border bg-white py-2 shadow-[0_6px_20px_rgba(0,0,0,0.16)]"
    >
      {/* Automatic / No Fill */}
      <button
        type="button"
        onClick={handleReset}
        className="flex w-full items-center gap-2 px-4 py-1.5 text-left text-[14px] text-wps-text-primary hover:bg-[#f3f4f6]"
      >
        {mode === "font" ? (
          <span className="h-4 w-4 shrink-0 rounded-[3px] border border-black/10 bg-black" />
        ) : (
          <span className="flex h-4 w-4 shrink-0 items-center justify-center rounded-[3px] border border-wps-border bg-white">
            <svg viewBox="0 0 16 16" className="h-4 w-4"><line x1="2" y1="14" x2="14" y2="2" stroke="#EE352F" strokeWidth="1.5" /></svg>
          </span>
        )}
        {mode === "font" ? "Automatic" : "No Fill"}
      </button>

      {/* Theme colors + 5 variation rows */}
      <div className="px-4 pb-1 pt-1.5">
        <div className="grid grid-cols-10 gap-[6px]">
          {THEME_COLORS.map((c) => (
            <ColorSwatch key={c.color} color={c.color} label={c.label} selected={value === c.color} onSelect={handleSelect} />
          ))}
        </div>
        <div className="mt-[6px] grid grid-cols-10 gap-[6px]">
          {THEME_VARIATIONS.map((c, i) => (
            <ColorSwatch key={`${c}-${i}`} color={c} label={c} selected={value === c} onSelect={handleSelect} />
          ))}
        </div>
      </div>

      {/* Standard colors */}
      <div className="px-4 pb-1 pt-3">
        <p className="mb-2 text-[15px] font-semibold text-wps-text-primary">Standard Colors</p>
        <div className="grid grid-cols-10 gap-[6px]">
          {STANDARD_COLORS.map((c) => (
            <ColorSwatch key={c.color} color={c.color} label={c.label} selected={value === c.color} onSelect={handleSelect} />
          ))}
        </div>
      </div>

      {/* Recent colors */}
      {recentColors.length > 0 && (
        <div className="px-4 pb-1 pt-3">
          <p className="mb-2 text-[15px] font-semibold text-wps-text-primary">Recent Colors</p>
          <div className="grid grid-cols-10 gap-[6px]">
            {recentColors.map((c, i) => (
              <ColorSwatch key={`${c}-${i}`} color={c} label={c} selected={value === c} onSelect={handleSelect} />
            ))}
          </div>
        </div>
      )}

      <div className="mx-4 my-2 border-t border-wps-border" />

      {/* More colors — disabled (custom color picker not available) */}
      <button
        ref={moreBtnRef}
        type="button"
        disabled
        onClick={openMoreColors}
        title="Not available"
        className="flex w-full items-center gap-3 px-4 py-1.5 text-left text-[15px] text-wps-text-muted opacity-50 cursor-not-allowed"
      >
        <span
          className="h-[22px] w-[22px] shrink-0 rounded-full"
          style={{
            background:
              "conic-gradient(#ff0000,#ff9900,#ffee00,#33dd00,#00cccc,#0066ff,#6633ff,#ff00cc,#ff0000)",
          }}
        />
        <span className="flex-1">More Colors</span>
        <svg viewBox="0 0 16 16" className="h-4 w-4 text-wps-text-secondary" fill="none" aria-hidden>
          <path d="M6 4l4 4-4 4" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </button>

      {/* Highlight Cells Rules — single row with a right flyout submenu (WPS) */}
      {onHighlightRules && (
        <>
          <div className="mx-4 my-2 border-t border-wps-border" />
          <button
            ref={hlRowRef}
            type="button"
            onMouseEnter={() => {
              const r = hlRowRef.current?.getBoundingClientRect();
              if (r) {
                const W = 220, H = 330, gap = 4;
                // Prefer opening to the right; flip left if it would clip.
                let left = r.right - gap;
                if (left + W > window.innerWidth - 8) left = Math.max(8, r.left - W + gap);
                // Clamp vertically so the full flyout stays on-screen.
                let top = r.top - 6;
                if (top + H > window.innerHeight - 8) top = Math.max(8, window.innerHeight - H - 8);
                setHlFlyout({ top, left });
              }
            }}
            className="flex w-full items-center gap-3 px-4 py-1.5 text-left text-[15px] text-wps-text-primary hover:bg-[#f3f4f6]"
          >
            <svg viewBox="0 0 16 16" className="h-[18px] w-[18px] shrink-0 text-wps-sheets-green" fill="none" stroke="currentColor" strokeWidth="1.2">
              <rect x="2" y="2" width="12" height="12" rx="1" />
              <path d="M2 6h12M2 10h12M6 2v12M10 2v12" />
            </svg>
            <span className="flex-1">Highlight Cells Rules</span>
            <svg viewBox="0 0 16 16" className="h-4 w-4 text-wps-text-secondary" fill="none" aria-hidden>
              <path d="M6 4l4 4-4 4" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </button>
        </>
      )}

      <ColorPickerModal
        isOpen={modalOpen}
        anchor={modalAnchor}
        onClose={() => {
          setModalOpen(false);
          setOpen(false);
        }}
        initialColor={value || recentColors[0] || "#000000"}
        onColorSelect={(color) => {
          // Persist to recents; the Recent row refreshes on next open.
          addRecentColor(color);
          onChange(color);
        }}
      />
    </div>
  ) : null;

  return (
    <div className="relative">
      <button
        ref={triggerRef}
        type="button"
        aria-label={ariaLabel}
        aria-expanded={open}
        onClick={() => {
          if (open) { setOpen(false); setModalOpen(false); }
          else setOpen(true);
        }}
        className="flex items-center focus:outline-none"
      >
        {trigger}
      </button>
      {panel && createPortal(panel, document.body)}
      {open && hlFlyout && onHighlightRules && typeof document !== "undefined" &&
        createPortal(
          <div
            data-highlight-flyout
            style={{ position: "fixed", top: hlFlyout.top, left: hlFlyout.left, zIndex: 1601, width: 220 }}
            className="rounded-[6px] border border-[#e5e7eb] bg-white py-1 shadow-[0_6px_20px_rgba(0,0,0,0.16)]"
            onMouseLeave={() => setHlFlyout(null)}
          >
            {HIGHLIGHT_RULES.map((r, i) =>
              r.id === "divider" ? (
                <div key={`d${i}`} className="mx-3 my-1 border-t border-wps-border" />
              ) : (
                <button
                  key={r.id}
                  type="button"
                  onClick={() => {
                    onHighlightRules(r.id);
                    setHlFlyout(null);
                    setOpen(false);
                  }}
                  className="flex w-full items-center px-4 py-1.5 text-left text-[15px] text-wps-text-primary hover:bg-[#f3f4f6]"
                >
                  {r.label}
                </button>
              ),
            )}
          </div>,
          document.body,
        )}
    </div>
  );
}

interface ColorSwatchProps {
  color: string;
  label: string;
  selected: boolean;
  onSelect: (color: string) => void;
}

function ColorSwatch({ color, label, selected, onSelect }: ColorSwatchProps) {
  return (
    <button
      type="button"
      title={label}
      aria-label={label}
      onClick={() => onSelect(color)}
      className={`aspect-square w-full rounded-[5px] border transition-transform hover:scale-110 ${
        selected ? "border-transparent ring-2 ring-[#2D7BFF] ring-offset-1" : "border-black/10"
      }`}
      style={{ backgroundColor: color }}
    />
  );
}

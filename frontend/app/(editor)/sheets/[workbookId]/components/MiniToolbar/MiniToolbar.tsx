"use client";

// Mini floating toolbar — shown on right-click / two-finger click on a cell.
// Matches WPS reference: font family + size + A+/A-, copy/cut/paste, B I,
// font color, special char, link. Rendered via portal so it escapes any
// `overflow:auto` ancestor.

import { useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import { ChevronDownIcon } from "@/sheets/ui/icons/AppIcons";
import { RibbonDropdown } from "../RibbonDropdown";
import { ColorPicker } from "../ColorPicker";
import { FontPicker } from "../HomeRibbon/FontPicker";
import { BorderPicker, type BorderConfig } from "../BorderPicker";
import { stackLayout } from "../CellContextMenu";

const FONT_SIZES = [6, 7, 8, 9, 10, 11, 12, 14, 16, 18, 20, 22, 24, 26, 28, 36, 48, 72];

export interface MiniToolbarProps {
  x: number;
  y: number;
  /** "edit" = reduced bar shown while editing a cell (copy/cut/paste/B/I/color/
   *  symbol/link). "full" = the selection bar (adds Merge / highlight / align /
   *  borders / wrap / Sum). Defaults to "edit". */
  variant?: "edit" | "full";
  fontFamily?: string;
  fontSize?: number;
  isBold?: boolean;
  isItalic?: boolean;
  textColor?: string;
  onClose: () => void;
  onCopy?: () => void;
  onCut?: () => void;
  onPaste?: () => void;
  onBold?: () => void;
  onItalic?: () => void;
  onFontFamily?: (font: string) => void;
  onFontSize?: (size: number) => void;
  onFontSizeIncrease?: () => void;
  onFontSizeDecrease?: () => void;
  onTextColor?: (c: string) => void;
  onInsertSymbol?: () => void;
  onInsertLink?: () => void;
  // ── "full" variant extras ────────────────────────────────────────────────
  fillColor?: string;
  hAlign?: "left" | "center" | "right" | null;
  wrapOn?: boolean;
  borderColor?: string;
  borderStyle?: string;
  onFillColor?: (c: string) => void;
  onAlign?: (a: "left" | "center" | "right") => void;
  onBorder?: (config: BorderConfig) => void;
  onWrapToggle?: () => void;
  onMergeAll?: () => void;
  onMergeAcross?: () => void;
  onMergeVertical?: () => void;
  onUnmerge?: () => void;
  onAutoSum?: (op: "sum" | "average" | "count" | "max" | "min") => void;
}

export function MiniToolbar(props: MiniToolbarProps) {
  const {
    x, y, variant = "edit", fontFamily = "宋体", fontSize = 11,
    isBold, isItalic, textColor = "",
    onClose,
    onCopy, onCut, onPaste,
    onBold, onItalic,
    onFontFamily, onFontSize, onFontSizeIncrease, onFontSizeDecrease,
    onTextColor, onInsertSymbol, onInsertLink,
    fillColor = "", hAlign, wrapOn, borderColor, borderStyle,
    onFillColor, onAlign, onBorder, onWrapToggle,
    onMergeAll, onMergeAcross, onMergeVertical, onUnmerge, onAutoSum,
  } = props;
  const isFull = variant === "full";

  const ref = useRef<HTMLDivElement>(null);

  // Dismiss on outside click OR Escape. Clicks inside the toolbar's own
  // portal'd sub-menus (font/size RibbonDropdown, the ColorPicker dropdown +
  // "More Colors" modal) must NOT dismiss — they render in separate portals
  // outside `ref`, so without this whitelist the toolbar closed on mousedown
  // before the menu item's click could fire (= "changing anything does nothing").
  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      const t = e.target as Element | null;
      if (ref.current && ref.current.contains(t as Node)) return;
      if (
        t?.closest?.(
          "[data-ribbon-dropdown-menu],[data-colorpicker-dropdown],[data-colorpicker-modal],[data-highlight-flyout],[data-cell-context-menu],[data-fontpicker-dropdown],[data-border-picker]",
        )
      ) {
        return;
      }
      onClose();
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("mousedown", onDocClick);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDocClick);
      document.removeEventListener("keydown", onKey);
    };
  }, [onClose]);

  if (typeof document === "undefined") return null;

  // Clamp so the (wider, in "full") bar never spills off the right/bottom edge
  // when the cell is right-clicked near a viewport boundary.
  const PANEL_W = isFull ? 600 : 470;
  const PANEL_H = 96;
  const MARGIN = 8;
  const vw = typeof window !== "undefined" ? window.innerWidth : 1280;
  const vh = typeof window !== "undefined" ? window.innerHeight : 720;
  const left = Math.min(Math.max(x, MARGIN), Math.max(MARGIN, vw - PANEL_W - MARGIN));
  // The "edit" bar must NOT sit on top of the cell being typed in (the caret
  // would slide under it). WPS floats it ABOVE the cell; if there's no room
  // above (cell near the top), drop it BELOW the cell row. The "full" bar
  // (right-click on a selected cell) stays anchored at the cursor.
  let top: number;
  if (isFull) {
    // "full" always coincides with the cell context menu below it — use the
    // shared stack layout so the two never overlap (incl. flipping above the
    // click near the bottom edge).
    top = stackLayout(y, vh, true).toolbarTop;
  } else {
    const above = y - PANEL_H - 12;
    top = above >= MARGIN ? above : Math.min(y + 28, vh - PANEL_H - MARGIN);
    top = Math.max(MARGIN, top);
  }

  const panel = (
    <div
      ref={ref}
      data-mini-toolbar
      style={{ position: "fixed", top, left, zIndex: 1500 }}
      className="flex flex-col gap-1 rounded-[10px] border border-[#e5e7eb] bg-white p-2 shadow-[0_8px_24px_rgba(0,0,0,0.18)]"
      onContextMenu={(e) => e.preventDefault()}
      // Keep focus on whatever is active (the cell editor input when this
      // toolbar opens mid-edit) — clicking a toolbar action must format the
      // text WITHOUT blurring the editor, so the caret keeps blinking and the
      // user can keep typing. preventDefault on mousedown suppresses only the
      // focus-steal; the click still fires. (Dropdown/color portals render
      // outside this root and keep their own handling.)
      onMouseDown={(e) => e.preventDefault()}
    >
      {/* Row 1: font family + size + A+/A- */}
      <div className="flex items-center gap-1">
        {/* Full font picker (search + Recently/Recommended/All + scroll) —
            same control as the Home ribbon so every font is available here. */}
        <div className="w-[120px]">
          <FontPicker value={fontFamily} onChange={(f) => onFontFamily?.(f)} />
        </div>
        <RibbonDropdown label={String(fontSize)} triggerClassName="w-[60px] h-7 text-[12px] px-2 border border-[#e5e7eb] justify-between">
          {FONT_SIZES.map((s) => (
            <button
              key={s}
              type="button"
              className="block w-full px-3 py-1 text-left text-[12px] hover:bg-[#f3f4f6]"
              onMouseDown={(e) => { e.preventDefault(); onFontSize?.(s); }}
            >
              {s}
            </button>
          ))}
        </RibbonDropdown>
        <IconBtn title="Increase font size" onClick={onFontSizeIncrease}>
          <span className="text-[14px] font-medium">A<sup className="text-[9px]">+</sup></span>
        </IconBtn>
        <IconBtn title="Decrease font size" onClick={onFontSizeDecrease}>
          <span className="text-[14px] font-medium">A<sup className="text-[9px]">-</sup></span>
        </IconBtn>
        {isFull && (
          <>
            <Divider />
            <RibbonDropdown
              label="Merge"
              icon={<MergeGlyph />}
              triggerClassName="h-7 text-[12px] px-2"
              menuWidth={184}
            >
              <MenuRow label="Merge & Center" onClick={onMergeAll} />
              <MenuRow label="Merge Across" onClick={onMergeAcross} />
              <MenuRow label="Merge Content" onClick={onMergeVertical} />
              <MenuRow label="Unmerge Cells" onClick={onUnmerge} />
            </RibbonDropdown>
          </>
        )}
      </div>

      {/* Row 2 — differs by variant: "full" = formatting bar, "edit" = clipboard bar */}
      {isFull ? (
        <div className="flex items-center gap-0.5">
          <IconBtn title="Bold (Ctrl+B)" active={isBold} onClick={onBold}>
            <span className="text-[14px] font-bold leading-none">B</span>
          </IconBtn>
          <IconBtn title="Italic (Ctrl+I)" active={isItalic} onClick={onItalic}>
            <span className="text-[14px] italic font-semibold leading-none" style={{ fontFamily: "serif" }}>I</span>
          </IconBtn>
          <Divider />
          {/* Highlight (cell fill) */}
          <ColorPicker
            value={fillColor}
            onChange={onFillColor ?? (() => undefined)}
            ariaLabel="Highlight color"
            mode="fill"
            trigger={
              <div className="flex h-7 items-center gap-0.5 rounded px-1 hover:bg-[#f3f4f6] cursor-pointer">
                <span className="relative inline-flex h-4 w-4 items-center justify-center">
                  <HighlightGlyph />
                  <span style={{ backgroundColor: fillColor || "#ffe14d" }} className="absolute bottom-0 left-0 right-0 h-[2px]" />
                </span>
                <ChevronDownIcon className="h-3 w-3 text-[#605e5c]" />
              </div>
            }
          />
          {/* Font color */}
          <ColorPicker
            value={textColor}
            onChange={onTextColor ?? (() => undefined)}
            ariaLabel="Font color"
            mode="font"
            trigger={
              <div className="flex h-7 items-center gap-0.5 rounded px-1 hover:bg-[#f3f4f6] cursor-pointer">
                <span className="relative inline-flex h-4 w-4 items-center justify-center text-[13px] font-semibold">
                  A
                  <span style={{ backgroundColor: textColor || "#1a73e8" }} className="absolute bottom-0 left-0 right-0 h-[2px]" />
                </span>
                <ChevronDownIcon className="h-3 w-3 text-[#605e5c]" />
              </div>
            }
          />
          <Divider />
          {/* Align */}
          <RibbonDropdown label="" icon={<AlignGlyph align={hAlign ?? "left"} />} triggerClassName="h-7 px-1" menuWidth={150}>
            <MenuRow label="Align Left" onClick={() => onAlign?.("left")} active={hAlign === "left"} />
            <MenuRow label="Align Center" onClick={() => onAlign?.("center")} active={hAlign === "center"} />
            <MenuRow label="Align Right" onClick={() => onAlign?.("right")} active={hAlign === "right"} />
          </RibbonDropdown>
          {/* Borders */}
          <BorderPicker
            title="Borders"
            onApply={onBorder ?? (() => undefined)}
            currentColor={borderColor}
            currentStyle={borderStyle}
          />
          {/* Wrap text */}
          <IconBtn title="Wrap Text" active={wrapOn} onClick={onWrapToggle}>
            <WrapGlyph />
          </IconBtn>
          <Divider />
          {/* AutoSum */}
          <RibbonDropdown label="Sum" icon={<SumGlyph />} triggerClassName="h-7 text-[12px] px-2" menuWidth={160}>
            <MenuRow label="Sum" onClick={() => onAutoSum?.("sum")} />
            <MenuRow label="Average" onClick={() => onAutoSum?.("average")} />
            <MenuRow label="Count Numbers" onClick={() => onAutoSum?.("count")} />
            <MenuRow label="Max" onClick={() => onAutoSum?.("max")} />
            <MenuRow label="Min" onClick={() => onAutoSum?.("min")} />
          </RibbonDropdown>
        </div>
      ) : (
      <div className="flex items-center gap-0.5">
        <IconBtn title="Copy (Ctrl+C)" onClick={onCopy}>
          <svg viewBox="0 0 16 16" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.4">
            <rect x="4.5" y="2.5" width="7" height="9" rx="1" />
            <path d="M6 4.5h-1.5A1.5 1.5 0 0 0 3 6v7A1.5 1.5 0 0 0 4.5 14.5h6a1.5 1.5 0 0 0 1.5-1.5v-1" />
          </svg>
        </IconBtn>
        <IconBtn title="Cut (Ctrl+X)" onClick={onCut}>
          <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.5">
            <circle cx="6" cy="18" r="3" />
            <circle cx="18" cy="18" r="3" />
            <path d="M8 16 19 4M16 16 5 4" />
          </svg>
        </IconBtn>
        <IconBtn title="Paste (Ctrl+V)" onClick={onPaste}>
          <svg viewBox="0 0 16 16" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.4">
            <path d="M5 2.5h6a1 1 0 0 1 1 1V4h1.5A1.5 1.5 0 0 1 15 5.5v8A1.5 1.5 0 0 1 13.5 15h-9A1.5 1.5 0 0 1 3 13.5v-8A1.5 1.5 0 0 1 4.5 4H6v-.5a1 1 0 0 1 1-1z" />
          </svg>
        </IconBtn>

        <Divider />

        <IconBtn title="Bold (Ctrl+B)" active={isBold} onClick={onBold}>
          <span className="text-[14px] font-bold leading-none">B</span>
        </IconBtn>
        <IconBtn title="Italic (Ctrl+I)" active={isItalic} onClick={onItalic}>
          <span className="text-[14px] italic font-semibold leading-none" style={{ fontFamily: "serif" }}>I</span>
        </IconBtn>

        <Divider />

        <ColorPicker
          value={textColor}
          onChange={onTextColor ?? (() => undefined)}
          ariaLabel="Font color"
          trigger={
            <div className="flex h-7 items-center gap-0.5 rounded px-1 hover:bg-[#f3f4f6] cursor-pointer">
              <span className="relative inline-flex h-4 w-4 items-center justify-center text-[13px] font-semibold">
                A
                <span style={{ backgroundColor: textColor || "#1a73e8" }} className="absolute bottom-0 left-0 right-0 h-[2px]" />
              </span>
              <ChevronDownIcon className="h-3 w-3 text-[#605e5c]" />
            </div>
          }
        />

        <Divider />

        <IconBtn title="Insert symbol" onClick={onInsertSymbol} disabled>
          <span className="text-[14px] leading-none">Ω</span>
        </IconBtn>
        <IconBtn title="Insert link" onClick={onInsertLink} disabled>
          <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.6">
            <path d="M10 14a4 4 0 0 0 5.66 0l3-3a4 4 0 1 0-5.66-5.66L11.5 6.84" />
            <path d="M14 10a4 4 0 0 0-5.66 0l-3 3a4 4 0 1 0 5.66 5.66l1.5-1.5" />
          </svg>
        </IconBtn>
      </div>
      )}
    </div>
  );

  return createPortal(panel, document.body);
}

function MenuRow({ label, onClick, active }: { label: string; onClick?: () => void; active?: boolean }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={[
        "block w-full px-3 py-1.5 text-left text-[12px] hover:bg-[#f3f4f6]",
        active ? "text-[#107c41] font-medium" : "text-[#1F2329]",
      ].join(" ")}
    >
      {label}
    </button>
  );
}

function MergeGlyph() {
  return (
    <svg viewBox="0 0 16 16" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.3">
      <rect x="2" y="3.5" width="12" height="9" rx="1" />
      <path d="M8 3.5v9" strokeDasharray="1.5 1.5" />
    </svg>
  );
}
function HighlightGlyph() {
  return (
    <svg viewBox="0 0 16 16" className="h-[14px] w-[14px]" fill="none" stroke="currentColor" strokeWidth="1.3">
      <path d="M3 11l5-5 3 3-5 5H3z" />
      <path d="M9 4l3 3" />
    </svg>
  );
}
function AlignGlyph({ align }: { align: "left" | "center" | "right" }) {
  const lines =
    align === "center"
      ? ["M4 4h8", "M3 8h10", "M4 12h8"]
      : align === "right"
        ? ["M4 4h10", "M7 8h7", "M4 12h10"]
        : ["M2 4h10", "M2 8h7", "M2 12h10"];
  return (
    <svg viewBox="0 0 16 16" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round">
      {lines.map((d, i) => <path key={i} d={d} />)}
    </svg>
  );
}
function WrapGlyph() {
  return (
    <svg viewBox="0 0 16 16" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round">
      <path d="M2 4h12M2 8h9a2.5 2.5 0 0 1 0 5h-2M2 12h4" />
      <path d="M5 10.5 3.5 12 5 13.5" />
    </svg>
  );
}
function SumGlyph() {
  return (
    <svg viewBox="0 0 16 16" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round">
      <path d="M11 3H4l4 5-4 5h7" />
    </svg>
  );
}

function Divider() {
  return <div className="mx-1 h-5 w-px bg-[#e5e7eb]" />;
}

function IconBtn({
  children, title, onClick, active, disabled,
}: {
  children: React.ReactNode;
  title: string;
  onClick?: () => void;
  active?: boolean;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      title={disabled ? "Not available" : title}
      aria-pressed={active}
      aria-disabled={disabled || undefined}
      disabled={disabled}
      onClick={disabled ? undefined : onClick}
      className={[
        "flex h-7 w-7 items-center justify-center rounded transition-colors",
        disabled
          ? "cursor-not-allowed text-[#bcc0c7] opacity-50"
          : active
            ? "cursor-pointer bg-[#e6f4ea] text-[#107c41]"
            : "cursor-pointer text-[#1F2329] hover:bg-[#f3f4f6]",
      ].join(" ")}
    >
      {children}
    </button>
  );
}

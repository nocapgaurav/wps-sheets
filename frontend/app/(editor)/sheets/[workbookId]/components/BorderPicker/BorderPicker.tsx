"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { useDropdownPosition } from "@/sheets/hooks/useDropdownPosition";
import { createPortal } from "react-dom";
import { ColorPicker } from "../ColorPicker";
import { ChevronDownIcon, ChevronUpIcon, BorderIcon } from "@/sheets/ui/icons/AppIcons";
import type { BorderLineStyle } from "@/sheets/types/CellFormat";

export type BorderKind = "none" | "all" | "outside" | "thick" | "top" | "bottom" | "left" | "right" | "recolor";

export interface BorderConfig {
  kind: BorderKind;
  style: BorderLineStyle;
  color: string;
}

// ── Border position presets (2×4 grid, matches the WPS reference) ───────────
const PRESETS: { kind: BorderKind; label: string; thick?: boolean }[] = [
  { kind: "none", label: "No Border" },
  { kind: "all", label: "All Borders" },
  { kind: "outside", label: "Outside Borders" },
  { kind: "thick", label: "Thick Box Border", thick: true },
  { kind: "bottom", label: "Bottom Border" },
  { kind: "top", label: "Top Border" },
  { kind: "left", label: "Left Border" },
  { kind: "right", label: "Right Border" },
];

const L = "#C4C7CC"; // light (inactive) line
const D = "#1F2329"; // dark (active) line

// Mini cell-border preview icon. Inactive sides render as fine round dots
// (clean, like the reference); active sides are crisp dark strokes.
function PresetIcon({ kind }: { kind: BorderKind }) {
  const e = {
    t: ["all", "outside", "thick", "top"].includes(kind),
    r: ["all", "outside", "thick", "right"].includes(kind),
    b: ["all", "outside", "thick", "bottom"].includes(kind),
    l: ["all", "outside", "thick", "left"].includes(kind),
    inner: kind === "all",
    thick: kind === "thick",
  };
  const seg = (active: boolean, x1: number, y1: number, x2: number, y2: number, key: string) => (
    <line
      key={key}
      x1={x1} y1={y1} x2={x2} y2={y2}
      stroke={active ? D : L}
      strokeWidth={active ? (e.thick ? 2.2 : 1.5) : 1}
      strokeDasharray={active ? undefined : "0.5 2.2"}
      strokeLinecap="round"
    />
  );
  return (
    <svg viewBox="0 0 20 20" className="h-[18px] w-[18px]">
      {seg(e.t, 3, 3, 17, 3, "t")}
      {seg(e.b, 3, 17, 17, 17, "b")}
      {seg(e.l, 3, 3, 3, 17, "l")}
      {seg(e.r, 17, 3, 17, 17, "r")}
      {seg(e.inner, 3, 10, 17, 10, "ih")}
      {seg(e.inner, 10, 3, 10, 17, "iv")}
    </svg>
  );
}

// ── Line styles (visual list maps to the 5 backend styles) ──────────────────
type LineStyle = { id: string; backend: BorderConfig["style"]; width: number; dash?: string; double?: boolean };
const LINE_STYLES: LineStyle[] = [
  { id: "thin", backend: "thin", width: 1 },
  { id: "dotted", backend: "dotted", width: 1, dash: "1 2" },
  { id: "dashed-sm", backend: "hair", width: 1, dash: "2 2" },
  { id: "dashed-md", backend: "dashed", width: 1, dash: "4 3" },
  { id: "dashed-lg", backend: "dashed", width: 1, dash: "7 4" },
  { id: "dash-dot", backend: "dashdot", width: 1, dash: "6 3 1 3" },
  { id: "double", backend: "double", width: 1, double: true },
  { id: "medium", backend: "medium", width: 2 },
  { id: "medium-dash", backend: "mdashed", width: 2, dash: "7 4" },
  { id: "medium-dashdot", backend: "mdashdot", width: 2, dash: "8 3 2 3" },
  { id: "medium-dashdotdot", backend: "mdashdotdot", width: 2, dash: "8 3 2 3 2 3" },
  { id: "slant-dashdot", backend: "slantdashdot", width: 2.4, dash: "7 3 2 3" },
  { id: "thick", backend: "thick", width: 3 },
];

function LinePreview({ ls, color = D }: { ls: LineStyle; color?: string }) {
  if (ls.double) {
    return (
      <svg viewBox="0 0 120 10" className="h-[10px] w-[120px]" preserveAspectRatio="none">
        <line x1="0" y1="3" x2="120" y2="3" stroke={color} strokeWidth="1" />
        <line x1="0" y1="7" x2="120" y2="7" stroke={color} strokeWidth="1" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 120 10" className="h-[10px] w-[120px]" preserveAspectRatio="none">
      <line x1="0" y1="5" x2="120" y2="5" stroke={color} strokeWidth={ls.width} strokeDasharray={ls.dash} />
    </svg>
  );
}

interface BorderPickerProps {
  title?: string;
  onApply: (config: BorderConfig) => void;
  /** Existing border state of the active cell, to preload the pen. */
  currentColor?: string | null;
  currentStyle?: string | null;
}

export function BorderPicker({ title = "Borders", onApply, currentColor, currentStyle }: BorderPickerProps) {
  const [open, setOpen] = useState(false);
  const [lineOpen, setLineOpen] = useState(false);
  const [lineStyleId, setLineStyleId] = useState("thin");
  const [color, setColor] = useState("#000000");
  // The last-applied border kind — drives the split-button icon and the
  // "apply again" action when the icon (not the arrow) is clicked.
  const [selectedKind, setSelectedKind] = useState<BorderKind>("all");
  const [linePos, setLinePos] = useState<{ top: number; left: number } | null>(null);

  const triggerRef = useRef<HTMLDivElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const lineBtnRef = useRef<HTMLButtonElement>(null);
  const lineMenuRef = useRef<HTMLDivElement>(null);

  const currentLine = LINE_STYLES.find((l) => l.id === lineStyleId) ?? LINE_STYLES[0];

  // Load the active cell's existing border state into the pen (color + line
  // style) when the selection changes, so the dropdown reflects what's applied
  // and changing the colour/style re-applies onto the same border.
  useEffect(() => {
    if (currentColor) setColor(currentColor);
    if (currentStyle) {
      const ls = LINE_STYLES.find((l) => l.backend === currentStyle);
      if (ls) setLineStyleId(ls.id);
    }
  }, [currentColor, currentStyle]);

  const menuPos = useDropdownPosition({
    triggerRef,
    menuRef,
    open,
    offset: 4,
    width: 208,
  });

  useLayoutEffect(() => {
    if (!lineOpen || !lineBtnRef.current) return;
    const r = lineBtnRef.current.getBoundingClientRect();
    let left = r.left;
    if (left + 220 > window.innerWidth - 8) left = window.innerWidth - 220 - 8;
    setLinePos({ top: r.bottom + 4, left });
  }, [lineOpen]);

  useEffect(() => {
    if (!open) return;
    function handleClick(e: MouseEvent) {
      const t = e.target as Element;
      const inside =
        triggerRef.current?.contains(t) ||
        menuRef.current?.contains(t) ||
        lineMenuRef.current?.contains(t) ||
        t?.closest?.("[data-colorpicker-dropdown]") ||
        t?.closest?.("[data-colorpicker-modal]");
      if (!inside) {
        setOpen(false);
        setLineOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClick);
    return () => document.removeEventListener("mousedown", handleClick);
  }, [open]);

  const applyKind = (kind: BorderKind) => {
    const p = PRESETS.find((x) => x.kind === kind) ?? PRESETS[1];
    const style = p.thick ? "thick" : currentLine.backend;
    onApply({ kind, style, color });
  };

  const applyPreset = (p: (typeof PRESETS)[number]) => {
    setSelectedKind(p.kind);
    applyKind(p.kind);
    setOpen(false);
    setLineOpen(false);
  };

  const lineMenu = lineOpen && linePos && typeof document !== "undefined"
    ? createPortal(
        <div
          ref={lineMenuRef}
          data-border-picker
          role="listbox"
          aria-label="Line Style"
          style={{ position: "fixed", top: linePos.top, left: linePos.left, zIndex: 1100 }}
          className="max-h-[420px] w-[220px] overflow-y-auto rounded-lg border border-wps-border bg-white py-2 shadow-[0_6px_20px_rgba(0,0,0,0.16)]"
        >
          {LINE_STYLES.map((ls) => {
            const sel = ls.id === lineStyleId;
            return (
              <button
                key={ls.id}
                type="button"
                role="option"
                aria-selected={sel}
                onClick={() => { setLineStyleId(ls.id); setLineOpen(false); }}
                className={`flex w-full items-center gap-2 px-3 py-1.5 hover:bg-[#f3f4f6] ${sel ? "bg-[#f3f4f6]" : ""}`}
              >
                <span className="flex w-4 justify-center">
                  {sel ? (
                    <svg viewBox="0 0 16 16" className="h-3.5 w-3.5" fill="none">
                      <path d="M3 8.5l3.5 3.5L13 4" stroke="#2D7BFF" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                  ) : null}
                </span>
                <span className="flex flex-1 items-center"><LinePreview ls={ls} /></span>
              </button>
            );
          })}
        </div>,
        document.body,
      )
    : null;

  const panel = open && typeof document !== "undefined"
    ? createPortal(
        <div
          ref={menuRef}
          data-border-picker
          role="dialog"
          aria-label="Borders"
          style={{ position: "fixed", top: menuPos.top, left: menuPos.left, zIndex: 1000 }}
          className="w-[208px] rounded-lg border border-wps-border bg-white p-2 shadow-[0_6px_20px_rgba(0,0,0,0.16)]"
        >
          <div className="grid grid-cols-4 gap-1">
            {PRESETS.map((p) => (
              <button
                key={p.kind}
                type="button"
                title={p.label}
                aria-label={p.label}
                onClick={() => applyPreset(p)}
                className={`flex h-8 items-center justify-center rounded ${
                  selectedKind === p.kind ? "bg-wps-border" : "hover:bg-[#f3f4f6]"
                }`}
              >
                <PresetIcon kind={p.kind} />
              </button>
            ))}
          </div>

          <div className="my-2 border-t border-wps-border" />

          <div className="flex items-center gap-2">
            {/* Border color — reuses the same ColorPicker as font color */}
            <ColorPicker
              value={color}
              onChange={(c) => {
                setColor(c);
                // If the selection already has a border, recolor it immediately
                // (no need to re-pick a position preset).
                if (currentStyle) onApply({ kind: "recolor", style: currentLine.backend, color: c });
              }}
              ariaLabel="Border color"
              mode="font"
              trigger={
                <div className="flex h-7 items-center gap-0.5 rounded px-1 hover:bg-wps-border cursor-pointer">
                  <BucketIcon color={color} />
                  <ChevronDownIcon className="h-2.5 w-2.5 text-wps-text-secondary" />
                </div>
              }
            />

            {/* Line style selector */}
            <button
              ref={lineBtnRef}
              type="button"
              aria-label="Line Style"
              title="Line Style"
              onClick={() => setLineOpen((v) => !v)}
              className="flex h-8 flex-1 items-center gap-2 rounded border border-wps-border px-2 hover:bg-wps-border"
            >
              <span className="flex flex-1 items-center"><LinePreview ls={currentLine} /></span>
              {lineOpen ? <ChevronUpIcon className="h-3 w-3 text-wps-text-secondary" /> : <ChevronDownIcon className="h-3 w-3 text-wps-text-secondary" />}
            </button>
          </div>
        </div>,
        document.body,
      )
    : null;

  return (
    <div className="relative">
      <div
        ref={triggerRef}
        className={`flex h-8 items-center rounded text-wps-text-primary ${open ? "bg-wps-border" : ""}`}
      >
        {/* Icon: applies the currently-selected border kind directly */}
        <button
          type="button"
          aria-label={`Apply ${selectedKind} border`}
          title={title}
          onClick={() => applyKind(selectedKind)}
          className="flex h-8 w-7 items-center justify-center rounded-l hover:bg-wps-border cursor-pointer"
        >
          <span className="flex h-[18px] w-[18px] items-center justify-center shrink-0">
            {selectedKind === "all"
              ? <BorderIcon className="h-[18px] w-[18px]" />
              : <PresetIcon kind={selectedKind} />}
          </span>
        </button>
        {/* Arrow: opens the dropdown */}
        <button
          type="button"
          aria-label="Border options"
          aria-expanded={open}
          onClick={() => setOpen((v) => !v)}
          className="flex h-8 w-4 items-center justify-center rounded-r hover:bg-wps-border cursor-pointer"
        >
          {open ? <ChevronUpIcon className="h-2.5 w-2.5 text-wps-text-secondary" /> : <ChevronDownIcon className="h-2.5 w-2.5 text-wps-text-secondary" />}
        </button>
      </div>
      {panel}
      {lineMenu}
    </div>
  );
}

// Paint-bucket icon for border color (SVG from the WPS reference); the bottom
// bar reflects the currently-selected border color.
function BucketIcon({ color }: { color: string }) {
  return (
    <svg viewBox="0 0 16 16" fill="none" width="16" height="16" className="h-4 w-4">
      <path d="M11.5 5H3.5L2.85355 5.64645C2.65829 5.84171 2.65829 6.15829 2.85355 6.35355L6.14645 9.64645C6.34171 9.84171 6.65829 9.84171 6.85355 9.64645L11.5 5Z" fill="#E6E6E6" />
      <path d="M13.5 8.48463C13.5 7.92668 13.3431 7.09848 12.5048 6C11.6664 7.09848 11.5 7.92668 11.5 8.48463C11.5 9.32155 11.8102 10 12.5048 10C13.1993 10 13.5 9.32155 13.5 8.48463Z" fill="#333333" />
      <path d="M2.5 2.5H8" stroke="#333333" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M6 2.5L7.64645 0.853553C7.84171 0.658291 8.15829 0.658291 8.35355 0.853553L11.6464 4.14645C11.8417 4.34171 11.8417 4.65829 11.6464 4.85355L6.85355 9.64645C6.65829 9.84171 6.34171 9.84171 6.14645 9.64645L2.85355 6.35355C2.65829 6.15829 2.65829 5.84171 2.85355 5.64645L4.5 4" stroke="#333333" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M0 13.5001C0 12.1194 1.11929 11.0001 2.5 11.0001H13.5C14.8807 11.0001 16 12.1194 16 13.5001C16 14.8808 14.8807 16.0001 13.5 16.0001H2.5C1.11929 16.0001 0 14.8808 0 13.5001Z" fill={color || "#1F2329"} />
    </svg>
  );
}

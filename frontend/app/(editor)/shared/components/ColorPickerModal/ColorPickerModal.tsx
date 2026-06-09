"use client";

// WPS "More Colors" picker — hue/saturation wheel + value slider on the left,
// Preview swatch + Hex/R/G/B steppers on the right. Matches the WPS reference
// (floating rounded card, live apply). Built fresh; candidate to upstream into
// rl_components as a generic color-wheel primitive.

import { useEffect, useRef, useState, useCallback } from "react";
import { createPortal } from "react-dom";

const SIZE = 156; // wheel diameter
const R = SIZE / 2;

interface ColorPickerModalProps {
  isOpen: boolean;
  onClose: () => void;
  /** Live apply — called on each committed change; does NOT close the panel. */
  onColorSelect?: (color: string) => void;
  initialColor?: string;
  /** Top-left anchor (viewport coords) for the floating card. */
  anchor?: { top: number; left: number } | null;
}

// ── color math ────────────────────────────────────────────────────────────
function hsvToRgb(h: number, s: number, v: number): { r: number; g: number; b: number } {
  const c = v * s;
  const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
  const m = v - c;
  let r = 0, g = 0, b = 0;
  if (h < 60) [r, g, b] = [c, x, 0];
  else if (h < 120) [r, g, b] = [x, c, 0];
  else if (h < 180) [r, g, b] = [0, c, x];
  else if (h < 240) [r, g, b] = [0, x, c];
  else if (h < 300) [r, g, b] = [x, 0, c];
  else [r, g, b] = [c, 0, x];
  return { r: Math.round((r + m) * 255), g: Math.round((g + m) * 255), b: Math.round((b + m) * 255) };
}

function rgbToHsv(r: number, g: number, b: number): { h: number; s: number; v: number } {
  r /= 255; g /= 255; b /= 255;
  const max = Math.max(r, g, b), min = Math.min(r, g, b), d = max - min;
  let h = 0;
  if (d !== 0) {
    if (max === r) h = ((g - b) / d) % 6;
    else if (max === g) h = (b - r) / d + 2;
    else h = (r - g) / d + 4;
    h *= 60;
    if (h < 0) h += 360;
  }
  const s = max === 0 ? 0 : d / max;
  return { h, s, v: max };
}

function hexToRgb(hex: string): { r: number; g: number; b: number } | null {
  const m = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
  return m ? { r: parseInt(m[1], 16), g: parseInt(m[2], 16), b: parseInt(m[3], 16) } : null;
}

function rgbToHex(r: number, g: number, b: number): string {
  return "#" + [r, g, b].map((x) => Math.max(0, Math.min(255, Math.round(x))).toString(16).padStart(2, "0")).join("");
}

export default function ColorPickerModal({
  isOpen,
  onClose,
  onColorSelect,
  initialColor = "#000000",
  anchor,
}: ColorPickerModalProps) {
  const [h, setH] = useState(0);
  const [s, setS] = useState(0);
  const [v, setV] = useState(0);

  const cardRef = useRef<HTMLDivElement>(null);
  const wheelRef = useRef<HTMLCanvasElement>(null);
  const sliderRef = useRef<HTMLDivElement>(null);
  const draggingWheel = useRef(false);
  const draggingSlider = useRef(false);

  const rgb = hsvToRgb(h, s, v);
  const hex = rgbToHex(rgb.r, rgb.g, rgb.b);

  const commit = useCallback(
    (nh: number, ns: number, nv: number) => {
      const c = hsvToRgb(nh, ns, nv);
      onColorSelect?.(rgbToHex(c.r, c.g, c.b));
    },
    [onColorSelect],
  );

  // Seed HSV from the incoming color when opened.
  useEffect(() => {
    if (!isOpen) return;
    const c = hexToRgb(initialColor);
    if (c) {
      const hsv = rgbToHsv(c.r, c.g, c.b);
      setH(hsv.h); setS(hsv.s); setV(hsv.v);
    }
  }, [isOpen, initialColor]);

  // Draw the static hue/saturation disc once (value is applied via overlay).
  useEffect(() => {
    if (!isOpen) return;
    const canvas = wheelRef.current;
    if (!canvas) return;
    const dpr = window.devicePixelRatio || 1;
    canvas.width = SIZE * dpr;
    canvas.height = SIZE * dpr;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const img = ctx.createImageData(SIZE * dpr, SIZE * dpr);
    const rPx = R * dpr;
    for (let y = 0; y < SIZE * dpr; y++) {
      for (let x = 0; x < SIZE * dpr; x++) {
        const dx = x - rPx, dy = y - rPx;
        const dist = Math.sqrt(dx * dx + dy * dy);
        const i = (y * SIZE * dpr + x) * 4;
        if (dist <= rPx) {
          let hue = (Math.atan2(dy, dx) * 180) / Math.PI;
          if (hue < 0) hue += 360;
          const sat = dist / rPx;
          const c = hsvToRgb(hue, sat, 1);
          img.data[i] = c.r; img.data[i + 1] = c.g; img.data[i + 2] = c.b;
          img.data[i + 3] = 255;
        } else {
          img.data[i + 3] = 0;
        }
      }
    }
    ctx.putImageData(img, 0, 0);
  }, [isOpen]);

  // ── wheel drag ──
  const pickWheel = useCallback((clientX: number, clientY: number) => {
    const canvas = wheelRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const dx = clientX - rect.left - R;
    const dy = clientY - rect.top - R;
    let hue = (Math.atan2(dy, dx) * 180) / Math.PI;
    if (hue < 0) hue += 360;
    const sat = Math.min(1, Math.sqrt(dx * dx + dy * dy) / R);
    setH(hue); setS(sat);
    return { hue, sat };
  }, []);

  // ── slider drag ──
  const pickSlider = useCallback((clientX: number) => {
    const el = sliderRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const ratio = Math.min(1, Math.max(0, (clientX - rect.left) / rect.width));
    const nv = 1 - ratio; // left = full value, right = black
    setV(nv);
    return nv;
  }, []);

  useEffect(() => {
    if (!isOpen) return;
    const move = (e: MouseEvent) => {
      if (draggingWheel.current) pickWheel(e.clientX, e.clientY);
      if (draggingSlider.current) pickSlider(e.clientX);
    };
    const up = (e: MouseEvent) => {
      if (draggingWheel.current) {
        const res = pickWheel(e.clientX, e.clientY);
        if (res) commit(res.hue, res.sat, v);
        draggingWheel.current = false;
      }
      if (draggingSlider.current) {
        const nv = pickSlider(e.clientX);
        if (nv != null) commit(h, s, nv);
        draggingSlider.current = false;
      }
    };
    document.addEventListener("mousemove", move);
    document.addEventListener("mouseup", up);
    return () => {
      document.removeEventListener("mousemove", move);
      document.removeEventListener("mouseup", up);
    };
  }, [isOpen, pickWheel, pickSlider, commit, h, s, v]);

  // No outside-click auto-close: the panel stays open while you click around
  // the worksheet (live coloring). It closes on Escape, the trigger toggle, or
  // when a dropdown swatch is picked (the latter two handled by ColorPicker).
  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [isOpen, onClose]);

  if (!isOpen || typeof document === "undefined") return null;

  const markerX = R + s * R * Math.cos((h * Math.PI) / 180);
  const markerY = R + s * R * Math.sin((h * Math.PI) / 180);
  const fullColor = hsvToRgb(h, s, 1);
  const sliderBg = `linear-gradient(to right, ${rgbToHex(fullColor.r, fullColor.g, fullColor.b)}, #000000)`;

  const setFromHex = (val: string) => {
    const c = hexToRgb(val);
    if (!c) return;
    const hsv = rgbToHsv(c.r, c.g, c.b);
    setH(hsv.h); setS(hsv.s); setV(hsv.v);
    commit(hsv.h, hsv.s, hsv.v);
  };

  const setChannel = (ch: "r" | "g" | "b", value: number) => {
    const next = { ...rgb, [ch]: Math.max(0, Math.min(255, value)) };
    const hsv = rgbToHsv(next.r, next.g, next.b);
    setH(hsv.h); setS(hsv.s); setV(hsv.v);
    commit(hsv.h, hsv.s, hsv.v);
  };

  // Plain render functions (NOT components) so the inputs keep focus on edit.
  const renderChannelRow = (ch: "r" | "g" | "b") => (
    <div key={ch} className="mt-[9px] flex h-8 items-center rounded-md border border-black/20 bg-white">
      <input
        className="h-full flex-1 pl-3 text-[14px] text-[#0d0d0d] outline-none"
        value={rgb[ch]}
        onChange={(e) => setChannel(ch, parseInt(e.target.value.replace(/\D/g, "") || "0", 10))}
        aria-label={ch.toUpperCase()}
      />
      <div className="flex w-5 flex-col items-center justify-around">
        <button type="button" onClick={() => setChannel(ch, rgb[ch] + 1)} className="text-[#757575] hover:text-[#0d0d0d]">
          <svg width="12" height="12" viewBox="0 0 16 16" fill="none"><path d="M12 9.5L8 6L4 9.5" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" /></svg>
        </button>
        <button type="button" onClick={() => setChannel(ch, rgb[ch] - 1)} className="text-[#757575] hover:text-[#0d0d0d] disabled:opacity-30" disabled={rgb[ch] <= 0}>
          <svg width="12" height="12" viewBox="0 0 16 16" fill="none"><path d="M12 6.5L8 10L4 6.5" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" /></svg>
        </button>
      </div>
    </div>
  );

  const card = (
    <div
      ref={cardRef}
      data-colorpicker-modal
      role="dialog"
      aria-label="Custom Colors"
      style={{
        position: "fixed",
        top: anchor?.top ?? Math.max(8, (window.innerHeight - 252) / 2),
        left: anchor?.left ?? Math.max(8, (window.innerWidth - 317) / 2),
        width: 317,
        zIndex: 1100,
      }}
      className="flex flex-col rounded-lg border border-black/[0.12] bg-white p-3 shadow-[0_12px_32px_rgba(13,13,13,0.08)]"
    >
      <div className="flex">
        {/* Wheel + value slider */}
        <div className="flex w-[162px] flex-col items-center justify-center px-1">
          <div className="relative" style={{ width: SIZE, height: SIZE }}>
            <canvas
              ref={wheelRef}
              style={{ width: SIZE, height: SIZE, display: "block", borderRadius: "50%", cursor: "crosshair" }}
              onMouseDown={(e) => { e.preventDefault(); draggingWheel.current = true; pickWheel(e.clientX, e.clientY); }}
            />
            {/* value (black) overlay */}
            <div className="pointer-events-none absolute inset-0 rounded-full bg-black" style={{ opacity: 1 - v }} />
            {/* marker */}
            <div
              className="pointer-events-none absolute h-3 w-3 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white"
              style={{ left: markerX, top: markerY, boxShadow: "0 0 0 1px #969696" }}
            />
          </div>
          <div
            ref={sliderRef}
            className="relative mt-[14px] cursor-pointer rounded-full"
            style={{ width: SIZE, height: 12, background: sliderBg, border: "1px solid #d1d1d1" }}
            onMouseDown={(e) => { e.preventDefault(); draggingSlider.current = true; pickSlider(e.clientX); }}
          >
            <div
              className="pointer-events-none absolute top-1/2 h-[14px] w-[14px] -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white"
              style={{ left: `${(1 - v) * 100}%`, boxShadow: "0 0 0 1px #969696" }}
            />
          </div>
        </div>

        {/* Preview + Hex + RGB */}
        <div className="ml-[25px] w-[96px]">
          <div className="mb-1 text-[12px] font-semibold leading-[22px] text-[#0d0d0d]">Preview</div>
          <div className="h-8 w-full rounded-[5px] border border-black/[0.06]" style={{ backgroundColor: hex }} />
          <div className="mt-[9px] flex h-7 items-center rounded-md border border-black/[0.12] bg-white pl-2 text-[13px]">
            <span className="text-[#757575]">#</span>
            <input
              className="h-full w-full pl-1 uppercase text-[#0d0d0d] outline-none"
              value={hex.replace("#", "").toUpperCase()}
              onChange={(e) => {
                const clean = e.target.value.replace(/[^0-9a-fA-F]/g, "").slice(0, 6);
                if (clean.length === 6) setFromHex(clean);
              }}
              aria-label="Hex"
            />
          </div>
          {renderChannelRow("r")}
          {renderChannelRow("g")}
          {renderChannelRow("b")}
        </div>
      </div>
    </div>
  );

  return createPortal(card, document.body);
}

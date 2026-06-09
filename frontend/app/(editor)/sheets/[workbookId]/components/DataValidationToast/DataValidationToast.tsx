"use client";

// Transient, non-blocking alert shown beside a cell the moment an invalid value
// is committed under an "info"-style rule. Displays the rule's saved title +
// message (red ✕), anchored to the right of the cell, and auto-dismisses after
// ~2s. The value is still written; the persistent ⓘ badge remains.

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";

type Rect = { top: number; left: number; width: number; height: number };

interface DataValidationToastProps {
  row: number;
  col: number;
  title: string;
  message: string;
  /** Bumped each time a new toast fires, so the auto-dismiss timer restarts. */
  seq: number;
  getCellRect: (row: number, col: number) => Rect | null;
  onClose: () => void;
}

export function DataValidationToast({
  row,
  col,
  title,
  message,
  seq,
  getCellRect,
  onClose,
}: DataValidationToastProps) {
  // Auto-dismiss after ~2s; restart whenever a new toast fires.
  useEffect(() => {
    const t = setTimeout(onClose, 2200);
    return () => clearTimeout(t);
  }, [seq, onClose]);

  // Re-pin on scroll / resize while visible.
  const [, setTick] = useState(0);
  useEffect(() => {
    const f = () => setTick((t) => t + 1);
    window.addEventListener("scroll", f, true);
    window.addEventListener("resize", f);
    return () => {
      window.removeEventListener("scroll", f, true);
      window.removeEventListener("resize", f);
    };
  }, []);

  if (typeof document === "undefined") return null;
  const rect = getCellRect(row, col);
  if (!rect) return null;

  const left = rect.left + rect.width + 8;
  const top = rect.top;

  return createPortal(
    <div
      role="alert"
      style={{ position: "fixed", top, left, width: 300, zIndex: 1500 }}
      className="rounded-xl bg-white p-3.5 shadow-[0_16px_40px_0_rgba(13,13,13,0.20)]"
    >
      <div className="flex items-center gap-2">
        <span
          className="flex h-[18px] w-[18px] shrink-0 items-center justify-center rounded-full bg-[#E5484D] text-white"
          aria-hidden
        >
          <svg viewBox="0 0 16 16" width={10} height={10} fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M4.5 4.5l7 7M11.5 4.5l-7 7" strokeLinecap="round" />
          </svg>
        </span>
        <span className="text-[15px] font-semibold text-wps-text-primary">
          {title}
        </span>
      </div>
      <p className="mt-2 whitespace-pre-wrap break-words text-[14px] leading-relaxed text-[#1F69E0]">
        {message}
      </p>
    </div>,
    document.body,
  );
}

export default DataValidationToast;

"use client";

import { useEffect, useRef } from "react";
import { createPortal } from "react-dom";

export interface ModalProps {
  open: boolean;
  onClose: () => void;
  title: string;
  children: React.ReactNode;
  footer?: React.ReactNode;
  width?: number;
}

export default function Modal({
  open,
  onClose,
  title,
  children,
  footer,
  width = 600,
}: ModalProps) {
  const dialogRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  // Modal layer sits above the chart sidebar (1000) and any popovers (1000)
  // so dialogs aren't covered by an open Edit Chart sidebar or chart-element
  // popover. Matches the rl_ms_excel `.colorPickerDropdown` tier (10000).
  const content = (
    <div
      className="fixed inset-0 flex items-center justify-center"
      style={{ zIndex: 10000 }}
      aria-modal="true"
      role="dialog"
    >
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-black/40"
        onClick={onClose}
        aria-hidden="true"
      />

      {/* Card */}
      <div
        ref={dialogRef}
        className="relative flex max-h-[90vh] flex-col rounded-md bg-white shadow-xl"
        style={{ width, zIndex: 10001 }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[#edebe9] px-5 py-3">
          <h2 className="text-lg font-semibold text-[#107c41]">{title}</h2>
          <button
            type="button"
            onClick={onClose}
            className="flex h-8 w-8 items-center justify-center rounded-sm border-0 bg-transparent text-[#605e5c] hover:bg-[#f3f2f1] hover:text-[#201f1e] focus:outline-none"
            aria-label="Close"
          >
            <svg height="16" width="16" viewBox="0 0 2048 2048" fill="currentColor">
              <path d="M334 334q19-19 45-19 27 0 46 19l535 535 535-535q19-19 46-19 27 0 45 19 19 19 19 45 0 27-19 46l-535 535 535 535q19 19 19 46 0 27-19 45-19 19-45 19-27 0-46-19l-535-535-535 535q-19 19-46 19-27 0-45-19-19-19-19-45 0-27 19-46l535-535-535-535q-19-19-19-46 0-27 19-45z" />
            </svg>
          </button>
        </div>

        {/* Body */}
        <div className="min-h-0 flex-1 overflow-y-auto px-5 py-4">{children}</div>

        {/* Footer */}
        {footer && (
          <div className="flex items-center justify-end gap-2 border-t border-[#edebe9] px-5 py-3">
            {footer}
          </div>
        )}
      </div>
    </div>
  );

  if (typeof window === "undefined") return null;
  return createPortal(content, document.body);
}

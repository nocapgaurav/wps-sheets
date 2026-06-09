"use client";

/**
 * DuplicatesDropdown — WPS Sheets "Duplicates" pill flyout.
 *
 *   186×72 white popover anchored to the Data ribbon's Duplicates pill.
 *   Two items:
 *     1. Highlight Duplicates  (chevron → opens "Format with" sub-popover)
 *     2. Delete Duplicates
 *
 * The "Format with" sub-popover (192×76) shows a "no fill" cross icon plus
 * five WPS-default colour swatches:
 *   #FF0C01 red · #FFC000 orange · #FFFC00 yellow · #5B9BD5 blue · #70AD47 green
 *
 * Pattern is lifted from ConditionalFormatDropdown.tsx — same portal-render,
 * outside-click close, Escape close, anchor-rect positioning.
 */

import { forwardRef, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";

export type DuplicatesAction =
  | { kind: "highlight"; color: string | null }
  | { kind: "delete" };

interface DuplicatesDropdownProps {
  open: boolean;
  anchorRect: DOMRect | null;
  onClose: () => void;
  onDispatch: (action: DuplicatesAction) => void;
}

const MENU_W = 186;
const SUB_W = 192;

const SWATCH_COLORS = ["#FF0C01", "#FFC000", "#FFFC00", "#5B9BD5", "#70AD47"];

export function DuplicatesDropdown({
  open,
  anchorRect,
  onClose,
  onDispatch,
}: DuplicatesDropdownProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const [subOpen, setSubOpen] = useState(false);
  const [subTop, setSubTop] = useState(0);
  const firstRowRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) setSubOpen(false);
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      const target = e.target as Node;
      if (!rootRef.current?.contains(target)) {
        const inSub = (e.target as HTMLElement | null)?.closest?.("[data-dup-sub]");
        if (!inSub) onClose();
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    const t = setTimeout(() => document.addEventListener("mousedown", onDown), 0);
    document.addEventListener("keydown", onKey);
    return () => {
      clearTimeout(t);
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open, onClose]);

  if (!open || !anchorRect || typeof document === "undefined") return null;

  const left = anchorRect.left;
  const top = anchorRect.bottom + 4;

  const handleHover = () => {
    if (!firstRowRef.current) return;
    const r = firstRowRef.current.getBoundingClientRect();
    setSubTop(r.top);
    setSubOpen(true);
  };

  const handlePickColor = (color: string | null) => {
    onDispatch({ kind: "highlight", color });
    onClose();
  };

  const subLeft = left + MENU_W + 4;

  const content = (
    <>
      <div
        ref={rootRef}
        role="menu"
        style={{
          position: "fixed",
          left,
          top,
          width: MENU_W,
          zIndex: 1000,
          background: "#ffffff",
          border: "1px solid rgba(13,13,13,0.12)",
          borderRadius: 8,
          boxShadow: "0 12px 32px rgba(13,13,13,0.08)",
          padding: 4,
          color: "#0d0d0d",
          fontSize: 13,
          lineHeight: "22px",
          userSelect: "none",
        }}
        onMouseDown={(e) => e.stopPropagation()}
      >
        <Row
          ref={firstRowRef}
          icon={<HighlightDuplicatesIcon />}
          label="Highlight Duplicates"
          active={subOpen}
          hasChevron
          onMouseEnter={handleHover}
          onClick={handleHover}
        />
        <Row
          icon={<DeleteDuplicatesIcon />}
          label="Delete Duplicates"
          disabled
          onMouseEnter={() => setSubOpen(false)}
          onClick={() => {
            onDispatch({ kind: "delete" });
            onClose();
          }}
        />
      </div>

      {subOpen && (
        <div
          data-dup-sub
          role="menu"
          style={{
            position: "fixed",
            left: subLeft,
            top: subTop,
            width: SUB_W,
            zIndex: 1001,
            background: "#ffffff",
            border: "1px solid rgba(13,13,13,0.12)",
            borderRadius: 8,
            boxShadow: "0 12px 32px rgba(13,13,13,0.08)",
            padding: 12,
            color: "#0d0d0d",
            fontSize: 14,
            userSelect: "none",
          }}
          onMouseDown={(e) => e.stopPropagation()}
        >
          <div style={{ marginBottom: 10, fontSize: 14, lineHeight: "22px" }}>Format with</div>
          <div style={{ display: "flex", alignItems: "center" }}>
            <button
              type="button"
              onClick={() => handlePickColor(null)}
              title="No fill"
              style={{
                display: "inline-flex",
                alignItems: "center",
                justifyContent: "center",
                width: 18,
                height: 18,
                padding: 0,
                background: "transparent",
                border: "none",
                borderRadius: 3,
                cursor: "pointer",
              }}
            >
              <NoFillGlyph />
            </button>
            {SWATCH_COLORS.map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => handlePickColor(c)}
                title={c}
                style={{
                  width: 18,
                  height: 18,
                  marginLeft: 10,
                  padding: 0,
                  background: c,
                  border: "none",
                  borderRadius: 3,
                  cursor: "pointer",
                }}
              />
            ))}
          </div>
        </div>
      )}
    </>
  );

  return createPortal(content, document.body);
}

interface RowProps {
  icon: React.ReactNode;
  label: string;
  active?: boolean;
  hasChevron?: boolean;
  /** When true, the row paints faded, ignores clicks, and shows a
   *  not-allowed cursor. Hover background is suppressed. */
  disabled?: boolean;
  onMouseEnter?: () => void;
  onClick?: () => void;
}

const Row = forwardRef<HTMLDivElement, RowProps>(function Row(
  { icon, label, active, hasChevron, disabled, onMouseEnter, onClick },
  ref,
) {
  return (
    <div
      ref={ref}
      role="menuitem"
      aria-disabled={disabled || undefined}
      onMouseEnter={disabled ? undefined : onMouseEnter}
      onClick={disabled ? undefined : onClick}
      style={{
        display: "flex",
        alignItems: "center",
        padding: "5px 8px",
        height: 32,
        marginBottom: 4,
        background: active ? "rgba(13,13,13,0.06)" : "transparent",
        borderRadius: 4,
        cursor: disabled ? "not-allowed" : "pointer",
        fontSize: 13,
        lineHeight: "22px",
        opacity: disabled ? 0.45 : 1,
      }}
      onMouseOver={(e) => {
        if (disabled || active) return;
        (e.currentTarget as HTMLDivElement).style.background = "rgba(13,13,13,0.06)";
      }}
      onMouseOut={(e) => {
        if (disabled) return;
        if (!active) (e.currentTarget as HTMLDivElement).style.background = "transparent";
      }}
    >
      <span style={{ display: "inline-flex", marginRight: 8 }}>{icon}</span>
      <span style={{
        flex: 1,
        overflow: "hidden",
        whiteSpace: "nowrap",
        textOverflow: "ellipsis",
      }}>
        {label}
      </span>
      {hasChevron && <ChevronRight />}
    </div>
  );
});

function ChevronRight() {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
      <path
        d="M6.5 4L10 8L6.5 12"
        stroke="#757575"
        strokeWidth="1.2"
        strokeLinecap="round"
        strokeLinejoin="round"
        fill="none"
      />
    </svg>
  );
}

function HighlightDuplicatesIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
      <g stroke="#333" strokeWidth="1" fill="none" strokeLinejoin="round" strokeLinecap="round">
        <path d="M8.5 4.5V2C8.5 1.72 8.28 1.5 8 1.5H2C1.72 1.5 1.5 1.72 1.5 2V8C1.5 8.28 1.72 8.5 2 8.5H4.5" />
        <path d="M8.5 4.5H14C14.28 4.5 14.5 4.72 14.5 5V6M4.5 8.5V14C4.5 14.28 4.72 14.5 5 14.5H7" />
        <path d="M13.5 7.5L10.5 10.5L13.5 13.5L14.5 12.5" />
        <path d="M10.5 10.5C10.5 12.32 9.62 13.41 8.5 14.5H10.73C11.16 14.1 12.01 13.5 13.5 13.5" />
      </g>
      <path d="M4.5 4.5H8.5V8.5H4.5V4.5Z" stroke="#20804E" strokeWidth="1" fill="none" strokeLinejoin="round" />
    </svg>
  );
}

function DeleteDuplicatesIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
      <g stroke="#333" strokeWidth="1" fill="none" strokeLinejoin="round">
        <path d="M8.5 7V2C8.5 1.72 8.28 1.5 8 1.5H2C1.72 1.5 1.5 1.72 1.5 2V8C1.5 8.28 1.72 8.5 2 8.5H7" />
        <path d="M14.5 7V5C14.5 4.72 14.28 4.5 14 4.5H5C4.72 4.5 4.5 4.72 4.5 5V14C4.5 14.28 4.72 14.5 5 14.5H7" />
      </g>
      <path
        d="M14.5 8.5L8.5 14.5M8.5 8.5L14.5 14.5"
        stroke="#BF3942"
        strokeWidth="1"
        strokeLinecap="round"
        strokeLinejoin="round"
        fill="none"
      />
    </svg>
  );
}

function NoFillGlyph() {
  return (
    <svg width="18" height="18" viewBox="0 0 16 16" fill="none">
      <rect x="1.5" y="1.5" width="13" height="13" stroke="#757575" strokeWidth="1" fill="none" />
      <path d="M3.5 12.5L12.5 3.5" stroke="#BF3942" strokeWidth="1.2" strokeLinecap="round" />
    </svg>
  );
}

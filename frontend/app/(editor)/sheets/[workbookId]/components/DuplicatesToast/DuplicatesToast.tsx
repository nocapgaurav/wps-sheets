"use client";

/**
 * DuplicatesToast — two variants matching WPS Sheets:
 *
 *   variant="view": after Highlight Duplicates with ≥1 dup found.
 *     "View distribution of duplicate items"  [View]  ✕
 *
 *   variant="error": shown when the selection is invalid (single cell, no
 *     data, etc.). Matches the WPS DOM "Cannot complete the command."
 *     "Cannot complete the command. Select a valid range."  ✕
 *
 *   Both variants share the same chrome: 376px wide, #edf4ff bg, #1f69e0
 *   border, 8px radius, info-circle icon on the left, close × on the right.
 */

import { useEffect } from "react";
import { createPortal } from "react-dom";

export type DuplicatesToastVariant = "view" | "error" | "warning";

interface DuplicatesToastProps {
  open: boolean;
  variant: DuplicatesToastVariant;
  onView?: () => void;
  onClose: () => void;
  /** Custom text override (variant defaults if omitted). */
  text?: string;
  /** Anchored top offset below the ribbon (px). Defaults to 88. */
  topOffset?: number;
}

const DEFAULT_TEXT: Record<DuplicatesToastVariant, string> = {
  view: "View distribution of duplicate items",
  error: "Cannot complete the command. Select a valid range.",
  warning: "Select a range with data",
};

export function DuplicatesToast({
  open,
  variant,
  onView,
  onClose,
  text,
  topOffset = 88,
}: DuplicatesToastProps) {
  const isWarning = variant === "warning";

  useEffect(() => {
    if (!open) return;
    // Warning (e.g. "Select a range with data") is transient like WPS;
    // duplicates view/error toasts linger longer.
    const t = setTimeout(() => onClose(), isWarning ? 2500 : 10_000);
    return () => clearTimeout(t);
  }, [open, onClose, isWarning]);

  if (!open || typeof document === "undefined") return null;

  const message = text ?? DEFAULT_TEXT[variant];

  const content = (
    <div
      role="status"
      aria-live="polite"
      style={{
        position: "fixed",
        top: topOffset,
        left: "50%",
        transform: "translateX(-50%)",
        display: "inline-block",
        padding: "9px 20px",
        background: isWarning ? "#ffffff" : "#edf4ff",
        border: isWarning ? "1px solid rgba(13,13,13,0.12)" : "1px solid #1f69e0",
        borderRadius: 8,
        boxShadow: "0 12px 32px rgba(13,13,13,0.08)",
        color: "#0d0d0d",
        fontSize: 14,
        zIndex: 2000,
        pointerEvents: "all",
      }}
    >
      <div style={{ display: "flex", alignItems: "flex-start" }}>
        <div style={{ display: "flex", paddingTop: 3 }}>
          {isWarning ? <WarningTriangleIcon /> : <InfoIcon />}
        </div>

        <div style={{ marginLeft: 8, display: "flex", alignItems: "center" }}>
          <span style={{ fontSize: 13, lineHeight: "22px", color: "#0d0d0d" }}>
            {message}
          </span>
          {variant === "view" && onView && (
            <button
              type="button"
              onClick={onView}
              style={{
                marginLeft: 16,
                padding: "0 5px",
                minWidth: 41,
                height: 24,
                display: "inline-flex",
                alignItems: "center",
                justifyContent: "center",
                background: "transparent",
                border: "none",
                borderRadius: 4,
                color: "#1e5fc7",
                fontSize: 13,
                lineHeight: "22px",
                cursor: "pointer",
              }}
              onMouseOver={(e) =>
                ((e.currentTarget as HTMLButtonElement).style.background = "rgba(30,95,199,0.08)")
              }
              onMouseOut={(e) =>
                ((e.currentTarget as HTMLButtonElement).style.background = "transparent")
              }
            >
              View
            </button>
          )}
        </div>

        {!isWarning && (
          <button
            type="button"
            aria-label="Close"
            onClick={onClose}
            style={{
              marginLeft: 16,
              width: 24,
              height: 24,
              display: "inline-flex",
              alignItems: "center",
              justifyContent: "center",
              background: "transparent",
              border: "none",
              borderRadius: 4,
              cursor: "pointer",
              padding: 3,
            }}
            onMouseOver={(e) =>
              ((e.currentTarget as HTMLButtonElement).style.background = "rgba(13,13,13,0.06)")
            }
            onMouseOut={(e) =>
              ((e.currentTarget as HTMLButtonElement).style.background = "transparent")
            }
          >
            <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
              <path
                d="M3.5 3.5L12.5 12.5M3.5 12.5L12.5 3.5"
                stroke="#757575"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </button>
        )}
      </div>
    </div>
  );

  return createPortal(content, document.body);
}

function WarningTriangleIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
      <path
        d="M8 1.6L15 14H1L8 1.6Z"
        fill="#FAAD14"
      />
      <path
        d="M8 6V9.5M8 11.6h.007"
        stroke="#FFFFFF"
        strokeWidth="1.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function InfoIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
      <circle cx="8" cy="8" r="8" fill="#1F69E0" />
      <path
        fillRule="evenodd"
        clipRule="evenodd"
        d="M8 13C8.55 13 9 12.55 9 12V7C9 6.45 8.55 6 8 6C7.45 6 7 6.45 7 7V12C7 12.55 7.45 13 8 13ZM7 4C7 4.55 7.45 5 8 5C8.55 5 9 4.55 9 4C9 3.45 8.55 3 8 3C7.45 3 7 3.45 7 4Z"
        fill="#FFFFFF"
      />
    </svg>
  );
}

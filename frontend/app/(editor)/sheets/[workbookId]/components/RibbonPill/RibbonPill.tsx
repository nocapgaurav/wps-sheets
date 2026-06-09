"use client";

/**
 * Shared WPS-style ribbon pill — `[icon] [label] [▾]`.
 * Used by Data / Home / Insert / Formulas / Collaboration ribbons so they
 * all share the same single-row layout the user wants.
 *
 *   • Hover = full-pill bg-gray-100 highlight.
 *   • Chevron is rendered when `onChevronClick` is passed; otherwise
 *     the pill is a flat button with no caret.
 *   • `disabled` greys the pill and shows the not-allowed cursor (the
 *     pill stays in the row to preserve WPS layout).
 *   • `innerRef` lets the caller anchor a portal-rendered dropdown.
 */

import type { RefObject } from "react";
import { ChevronDownIcon } from "@/sheets/ui/icons/AppIcons";

export interface RibbonPillProps {
  icon: React.ReactNode;
  label: string;
  onClick?: () => void;
  onChevronClick?: () => void;
  active?: boolean;
  disabled?: boolean;
  /** Tint applied to the icon container — keeps the WPS-style coloured glyphs. */
  iconColor?: string;
  innerRef?: RefObject<HTMLDivElement | null>;
}

export function RibbonPill({
  icon,
  label,
  onClick,
  onChevronClick,
  active,
  disabled,
  iconColor,
  innerRef,
}: RibbonPillProps) {
  return (
    <div ref={innerRef} className="relative flex items-center">
      <button
        type="button"
        disabled={disabled}
        className={[
          "flex items-center gap-1.5 rounded-l px-2 py-1 text-[13px] font-medium transition-colors whitespace-nowrap",
          disabled
            ? "text-wps-text-muted opacity-50 cursor-not-allowed select-none"
            : "text-wps-text-primary hover:bg-gray-100 cursor-pointer",
          active && !disabled ? "bg-gray-100" : "",
        ].join(" ")}
        onClick={() => {
          if (disabled) return;
          onClick?.();
        }}
        title={label}
      >
        <span
          className="flex h-4 w-4 items-center justify-center shrink-0"
          style={iconColor ? { color: iconColor } : undefined}
        >
          {icon}
        </span>
        <span>{label}</span>
      </button>
      {onChevronClick && (
        <button
          type="button"
          disabled={disabled}
          className={[
            "flex items-center rounded-r px-1 py-1 transition-colors",
            disabled
              ? "text-wps-text-muted opacity-50 cursor-not-allowed"
              : "text-wps-text-secondary hover:bg-gray-100 cursor-pointer",
          ].join(" ")}
          onClick={() => {
            if (disabled) return;
            onChevronClick();
          }}
          aria-haspopup="true"
          title={`${label} options`}
        >
          <ChevronDownIcon className="h-3 w-3" />
        </button>
      )}
    </div>
  );
}

export function RibbonPillDivider() {
  return <div className="mx-1.5 h-5 w-px bg-wps-border self-center shrink-0" />;
}

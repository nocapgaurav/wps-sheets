"use client";

import type { ButtonHTMLAttributes, ReactNode } from "react";

type Size = "sm" | "md" | "lg";

export interface ToolbarButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  icon?: ReactNode;
  label?: ReactNode;
  /** Adds a trailing chevron-down (for split / dropdown buttons). */
  withChevron?: boolean;
  /** Sticky pressed state — used for toggles like Bold/Italic. */
  active?: boolean;
  size?: Size;
  /** Optional label rendered to the right of the icon (e.g. "Text", "100%"). */
  text?: string;
}

const sizeMap: Record<Size, { box: string; iconBox: string }> = {
  sm: { box: "h-6 min-w-[24px] px-1", iconBox: "h-3 w-3" },
  md: { box: "h-7 min-w-[28px] px-1", iconBox: "h-4 w-4" },
  lg: { box: "h-8 min-w-[32px] px-1.5", iconBox: "h-4 w-4" },
};

/**
 * Generic icon/text button used across the editor's title bar, menu tabs,
 * ribbons and status bar. Visual treatment (rounded 6px, hover bg) matches the
 * WPS reference.
 */
export function ToolbarButton({
  icon,
  label,
  text,
  withChevron,
  active,
  size = "md",
  className = "",
  type = "button",
  children,
  ...rest
}: ToolbarButtonProps) {
  const { box, iconBox } = sizeMap[size];
  return (
    <button
      type={type}
      className={[
        "inline-flex items-center justify-center gap-1 rounded-md text-[13px] font-normal text-[#0d0d0d] transition-colors",
        "hover:bg-black/[0.06] active:bg-black/[0.1]",
        active ? "bg-black/[0.1]" : "",
        box,
        className,
      ].join(" ")}
      aria-pressed={active}
      aria-label={typeof label === "string" ? label : undefined}
      title={typeof label === "string" ? label : undefined}
      {...rest}
    >
      {icon ? <span className={`flex items-center justify-center ${iconBox}`}>{icon}</span> : null}
      {text ? <span className="px-1 leading-[22px]">{text}</span> : null}
      {children}
      {withChevron ? (
        <span className="ml-0.5 flex h-3 w-3 items-center justify-center text-[#6b6b6b]">
          <svg width="12" height="12" viewBox="0 0 16 16" fill="none">
            <path
              d="M12 6.5L8.00718 10H7.99262L4 6.5"
              stroke="currentColor"
              strokeWidth="1.2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </span>
      ) : null}
    </button>
  );
}

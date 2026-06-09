"use client";

import type { ButtonHTMLAttributes, ReactNode } from "react";
import { ChevronDownIcon } from "@/app/(editor)/docs/[documentId]/components/icons";

interface DropdownButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  label: ReactNode;
  /** Width in px — used to align the font / size pickers exactly. */
  width?: number;
  /** Optional leading icon (rendered before the label). */
  leadingIcon?: ReactNode;
}

/**
 * Borderless dropdown-style button (e.g. the "Arial" font picker, the "Text"
 * style picker). Hover background only — no border. Trailing chevron is shown
 * to indicate it opens a menu.
 */
export function DropdownButton({
  label,
  width,
  leadingIcon,
  className = "",
  type = "button",
  ...rest
}: DropdownButtonProps) {
  return (
    <button
      type={type}
      style={width ? { width } : undefined}
      className={[
        "inline-flex h-7 items-center justify-between rounded-md px-1.5 text-[13px] text-[#0d0d0d] transition-colors",
        "hover:bg-black/[0.06] active:bg-black/[0.08]",
        className,
      ].join(" ")}
      {...rest}
    >
      <span className="flex items-center gap-1 truncate">
        {leadingIcon}
        <span className="truncate">{label}</span>
      </span>
      <span className="ml-1 flex h-3 w-3 items-center justify-center text-[#6b6b6b]">
        <ChevronDownIcon size={12} />
      </span>
    </button>
  );
}

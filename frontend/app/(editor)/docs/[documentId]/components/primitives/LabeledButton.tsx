"use client";

import type { ButtonHTMLAttributes, ReactNode } from "react";
import { ChevronDownIcon } from "@/app/(editor)/docs/[documentId]/components/icons";

export interface LabeledButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  icon: ReactNode;
  label: string;
  /** Show a trailing chevron-down (dropdown affordance). */
  withChevron?: boolean;
  active?: boolean;
}

/**
 * Labelled toolbar button: icon + text label + optional caret. Used by the
 * Insert ribbon (Blank Page, Breaks, Table, Pictures, …) where every action
 * has a visible label rather than being icon-only.
 *
 * Visuals mirror the WPS reference exactly:
 *   • 28px tall pill (rounded-md, padding 8/12/14px depending on slot)
 *   • Hover bg rgba(13,13,13,0.06), pressed/active bg rgba(13,13,13,0.10)
 *   • Caret is gray (#757575), 12×12
 */
export function LabeledButton({
  icon,
  label,
  withChevron,
  active,
  type = "button",
  className = "",
  ...rest
}: LabeledButtonProps) {
  return (
    <button
      type={type}
      aria-label={label}
      aria-pressed={active}
      title={label}
      className={[
        "inline-flex h-7 shrink-0 items-center gap-1.5 rounded-md px-2 text-[13px] text-[#0d0d0d] transition-colors",
        "hover:bg-black/[0.06] active:bg-black/[0.1]",
        active ? "bg-black/[0.1]" : "",
        withChevron ? "pr-1.5" : "",
        className,
      ].join(" ")}
      {...rest}
    >
      <span className="flex h-4 w-4 items-center justify-center">{icon}</span>
      <span className="whitespace-nowrap">{label}</span>
      {withChevron ? (
        <span className="flex h-3 w-3 items-center justify-center text-[#757575]">
          <ChevronDownIcon size={12} />
        </span>
      ) : null}
    </button>
  );
}

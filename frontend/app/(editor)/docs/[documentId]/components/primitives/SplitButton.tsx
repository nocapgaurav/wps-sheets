"use client";

import type { ButtonHTMLAttributes, ReactNode } from "react";
import { ChevronDownIcon } from "@/app/(editor)/docs/[documentId]/components/icons";

interface SplitButtonProps extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, "children"> {
  icon: ReactNode;
  label?: string;
  /** Optional onClick for the dropdown caret (defaults to the primary onClick). */
  onCaretClick?: () => void;
  width?: number;
}

/**
 * Two-segment button: a primary action region on the left, a chevron caret on
 * the right that opens a menu. Both regions are visually fused into one
 * 6px-rounded pill — used for font-color, highlight, and similar pickers in the
 * ribbon.
 */
export function SplitButton({
  icon,
  label,
  onCaretClick,
  onClick,
  width = 44,
  className = "",
  ...rest
}: SplitButtonProps) {
  return (
    <div
      className={`inline-flex h-7 shrink-0 items-center overflow-hidden rounded-md ${className}`}
      style={{ width }}
    >
      <button
        type="button"
        onClick={onClick}
        aria-label={label}
        title={label}
        className="flex h-[26px] w-[28px] items-center justify-center text-[#0d0d0d] hover:bg-black/[0.06] active:bg-black/[0.08]"
        {...rest}
      >
        <span className="flex h-4 w-4 items-center justify-center">{icon}</span>
      </button>
      <button
        type="button"
        onClick={onCaretClick ?? onClick}
        aria-label={label ? `${label} — open menu` : "Open menu"}
        className="flex h-[26px] w-3.5 items-center justify-center text-[#6b6b6b] hover:bg-black/[0.06] active:bg-black/[0.08]"
      >
        <ChevronDownIcon size={12} />
      </button>
    </div>
  );
}

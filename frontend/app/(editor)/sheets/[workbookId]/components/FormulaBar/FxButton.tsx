"use client";

interface FxButtonProps {
  onClick?: () => void;
}

export function FxButton({ onClick }: FxButtonProps) {
  return (
    <button
      className="flex h-full w-7 shrink-0 items-center justify-center border-r border-wps-border bg-[#EEEEEE] text-wps-text-secondary hover:bg-gray-200 hover:text-wps-text-primary transition-colors"
      onClick={onClick}
      title="Insert Function"
      aria-label="Insert Function"
    >
      <span className="text-xs font-medium italic">fx</span>
    </button>
  );
}

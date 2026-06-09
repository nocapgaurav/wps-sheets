"use client";

import { PlusIcon } from "@/sheets/ui/icons/AppIcons";

interface AddSheetButtonProps {
  onClick: () => void;
}

export function AddSheetButton({ onClick }: AddSheetButtonProps) {
  return (
    <button
      className="flex h-full w-[34px] shrink-0 items-center justify-center text-wps-text-secondary hover:bg-gray-200 hover:text-wps-text-primary transition-colors"
      onClick={onClick}
      title="Add sheet"
      aria-label="Add sheet"
    >
      <PlusIcon className="h-4 w-4" />
    </button>
  );
}

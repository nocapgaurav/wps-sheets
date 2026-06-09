"use client";

import { useState } from "react";

import { RefreshIcon } from "@/launcher/ui/icons/AppIcons";

interface RefreshButtonProps {
  onRefresh: () => void | Promise<unknown>;
  className?: string;
}

/**
 * Refresh control with visible spin feedback. The underlying SWR `mutate`
 * re-hits the endpoint; on static seed data the rows are identical, so the
 * spin is what tells the user the action actually fired.
 */
export function RefreshButton({ onRefresh, className }: RefreshButtonProps) {
  const [spinning, setSpinning] = useState(false);

  async function handleClick() {
    if (spinning) return;
    setSpinning(true);
    try {
      await onRefresh();
    } finally {
      // Keep the spin visible briefly even when the response is instant.
      setTimeout(() => setSpinning(false), 500);
    }
  }

  return (
    <button
      type="button"
      onClick={handleClick}
      aria-label="Refresh"
      className={
        className ??
        "flex h-7 w-7 items-center justify-center rounded text-wps-text-secondary hover:bg-wps-bg-page hover:text-wps-link"
      }
    >
      <RefreshIcon className={`h-4 w-4 ${spinning ? "animate-spin" : ""}`} />
    </button>
  );
}

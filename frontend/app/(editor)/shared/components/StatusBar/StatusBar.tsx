"use client";

// FOUNDATION: Adapted from rl_components/excel/components/StatusBar/StatusBar.tsx
// Simplified to WPS design tokens + matches reference screenshot layout.

import { useMemo } from "react";
import type { ViewMode } from "@/app/(editor)/sheets/[workbookId]/types";
import { ViewModeToggle } from "./ViewModeToggle";
import { ZoomSlider } from "./ZoomSlider";

interface SelectedCellData {
  value: string;
  data_type: string;
}

interface StatusBarProps {
  sheetCount: number;
  viewMode: ViewMode;
  zoom: number;
  onViewModeChange: (mode: ViewMode) => void;
  onZoomChange: (zoom: number) => void;
  selectedCells?: SelectedCellData[];
}

const fmt = new Intl.NumberFormat(undefined, { maximumFractionDigits: 2 });

function computeStats(selectedCells: SelectedCellData[]) {
  const nonEmpty = selectedCells.filter((c) => c.value.trim() !== "");
  const numerics = nonEmpty
    .filter((c) => c.data_type === "number")
    .map((c) => parseFloat(c.value))
    .filter((v) => !isNaN(v));

  const count = nonEmpty.length;
  const numericalCount = numerics.length;
  const sum = numerics.reduce((a, b) => a + b, 0);
  const avg = numericalCount > 0 ? sum / numericalCount : null;
  const min = numericalCount > 0 ? Math.min(...numerics) : null;
  const max = numericalCount > 0 ? Math.max(...numerics) : null;

  return { count, numericalCount, sum, avg, min, max };
}

export function StatusBar({
  sheetCount,
  viewMode,
  zoom,
  onViewModeChange,
  onZoomChange,
  selectedCells = [],
}: StatusBarProps) {
  const stats = useMemo(() => computeStats(selectedCells), [selectedCells]);

  // Hide stats when nothing meaningful is selected
  const showStats =
    stats.count > 0 &&
    !(selectedCells.length === 1 && selectedCells[0].value.trim() === "");

  return (
    <div className="flex h-[26px] items-center justify-between border-t border-wps-border bg-wps-bg-grid-header px-3 select-none">
      {/* Left: sheet count or status info */}
      <div className="flex items-center gap-3">
        <span className="text-[11px] text-wps-text-muted">
          {sheetCount} sheet{sheetCount !== 1 ? "s" : ""}
        </span>
      </div>

      {/* Center: quick stats for selected range */}
      {showStats && (
        <div className="flex items-center gap-3 text-[11px] text-wps-text-muted">
          {stats.numericalCount > 0 && (
            <>
              <span>Sum: {fmt.format(stats.sum)}</span>
              <span>Avg: {fmt.format(stats.avg!)}</span>
            </>
          )}
          <span>Count: {stats.count}</span>
          {stats.numericalCount > 0 && (
            <>
              <span>Numerical Count: {stats.numericalCount}</span>
              <span>Min: {fmt.format(stats.min!)}</span>
              <span>Max: {fmt.format(stats.max!)}</span>
            </>
          )}
        </div>
      )}

      {/* Right: view mode + zoom */}
      <div className="flex items-center gap-3">
        <ViewModeToggle viewMode={viewMode} onViewModeChange={onViewModeChange} />
        <div className="h-3 w-px bg-wps-border" />
        <ZoomSlider zoom={zoom} onZoomChange={onZoomChange} />
      </div>
    </div>
  );
}

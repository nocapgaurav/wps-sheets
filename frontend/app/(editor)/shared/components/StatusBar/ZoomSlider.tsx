"use client";

import { MinusIcon, PlusIcon } from "@/launcher/ui/icons/AppIcons";

interface ZoomSliderProps {
  zoom: number;
  onZoomChange: (zoom: number) => void;
}

const ZOOM_STEP = 10;
const ZOOM_MIN = 25;
const ZOOM_MAX = 400;

export function ZoomSlider({ zoom, onZoomChange }: ZoomSliderProps) {
  const decrease = () => onZoomChange(Math.max(ZOOM_MIN, zoom - ZOOM_STEP));
  const increase = () => onZoomChange(Math.min(ZOOM_MAX, zoom + ZOOM_STEP));

  return (
    <div className="flex items-center gap-1.5">
      <button
        className="flex h-4 w-4 items-center justify-center rounded text-wps-text-secondary hover:bg-gray-100 transition-colors"
        onClick={decrease}
        aria-label="Zoom out"
        title="Zoom out"
      >
        <MinusIcon className="h-3 w-3" />
      </button>

      <input
        type="range"
        className="h-1 w-20 accent-wps-sheets-green cursor-pointer"
        min={ZOOM_MIN}
        max={ZOOM_MAX}
        step={ZOOM_STEP}
        value={zoom}
        onChange={(e) => onZoomChange(Number(e.target.value))}
        aria-label="Zoom slider"
      />

      <button
        className="flex h-4 w-4 items-center justify-center rounded text-wps-text-secondary hover:bg-gray-100 transition-colors"
        onClick={increase}
        aria-label="Zoom in"
        title="Zoom in"
      >
        <PlusIcon className="h-3 w-3" />
      </button>

      <span className="w-9 text-right text-[11px] text-wps-text-secondary tabular-nums">
        {zoom}%
      </span>
    </div>
  );
}

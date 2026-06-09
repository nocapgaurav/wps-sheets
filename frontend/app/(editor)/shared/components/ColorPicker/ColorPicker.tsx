"use client";

import { useEffect, useRef, useState } from "react";

const THEME_COLORS = [
  "#1F2329", "#646A73", "#8F959E", "#FFFFFF",
  "#EE352F", "#FF7D00", "#FFCB00", "#00B42A", "#1AB17C", "#2D7BFF",
];

const STANDARD_COLORS = [
  "#FF0000", "#FF6600", "#FFFF00", "#00FF00", "#00FFFF",
  "#0000FF", "#9933FF", "#FF00FF", "#000000", "#808080",
];

const RECENT_KEY = "wps-recent-colors";

function getRecentColors(): string[] {
  try {
    const stored = localStorage.getItem(RECENT_KEY);
    return stored ? (JSON.parse(stored) as string[]) : [];
  } catch {
    return [];
  }
}

function addRecentColor(color: string): void {
  const recent = getRecentColors().filter((c) => c !== color);
  const updated = [color, ...recent].slice(0, 4);
  try {
    localStorage.setItem(RECENT_KEY, JSON.stringify(updated));
  } catch {
    // ignore
  }
}

interface ColorPickerProps {
  trigger: React.ReactNode;
  value: string;
  onChange: (color: string) => void;
  ariaLabel: string;
}

export function ColorPicker({ trigger, value, onChange, ariaLabel }: ColorPickerProps) {
  const [open, setOpen] = useState(false);
  const [recentColors, setRecentColors] = useState<string[]>([]);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (open) {
      setRecentColors(getRecentColors());
    }
  }, [open]);

  useEffect(() => {
    if (!open) return;
    function handleClick(e: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClick);
    return () => document.removeEventListener("mousedown", handleClick);
  }, [open]);

  function handleSelect(color: string) {
    addRecentColor(color);
    setRecentColors(getRecentColors());
    onChange(color);
    setOpen(false);
  }

  function handleNoFill() {
    onChange("");
    setOpen(false);
  }

  return (
    <div ref={containerRef} className="relative">
      {/* role="button" instead of <button> — the consumer-supplied `trigger`
          is often itself a <button> (e.g. a swatch button), which would nest
          buttons (invalid HTML + hydration error). */}
      <span
        role="button"
        tabIndex={0}
        aria-label={ariaLabel}
        aria-expanded={open}
        onClick={() => setOpen((prev) => !prev)}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            setOpen((prev) => !prev);
          }
        }}
        className="inline-flex items-center focus:outline-none"
      >
        {trigger}
      </span>

      {open && (
        <div
          role="dialog"
          aria-label={ariaLabel}
          className="absolute left-0 top-full z-50 mt-1 w-[180px] rounded border border-wps-border bg-white p-2 shadow-lg"
        >
          <p className="mb-1 text-[10px] font-medium text-wps-text-secondary">Theme Colors</p>
          <div className="mb-2 flex flex-wrap gap-1">
            {THEME_COLORS.map((c) => (
              <ColorSwatch key={c} color={c} selected={value === c} onSelect={handleSelect} />
            ))}
          </div>

          <p className="mb-1 text-[10px] font-medium text-wps-text-secondary">Standard Colors</p>
          <div className="mb-2 flex flex-wrap gap-1">
            {STANDARD_COLORS.map((c) => (
              <ColorSwatch key={c} color={c} selected={value === c} onSelect={handleSelect} />
            ))}
          </div>

          {recentColors.length > 0 && (
            <>
              <p className="mb-1 text-[10px] font-medium text-wps-text-secondary">Recent Colors</p>
              <div className="mb-2 flex gap-1">
                {recentColors.map((c) => (
                  <ColorSwatch key={c} color={c} selected={value === c} onSelect={handleSelect} />
                ))}
              </div>
            </>
          )}

          <div className="mb-2 flex items-center gap-2">
            <label className="text-[10px] text-wps-text-secondary">Custom</label>
            <input
              type="color"
              value={value || "#000000"}
              onChange={(e) => handleSelect(e.target.value)}
              className="h-5 w-8 cursor-pointer rounded border border-wps-border p-0"
            />
          </div>

          <button
            type="button"
            onClick={handleNoFill}
            className="w-full rounded border border-wps-border px-2 py-0.5 text-[10px] text-wps-text-secondary hover:bg-wps-bg-hover"
          >
            No fill
          </button>
        </div>
      )}
    </div>
  );
}

interface ColorSwatchProps {
  color: string;
  selected: boolean;
  onSelect: (color: string) => void;
}

function ColorSwatch({ color, selected, onSelect }: ColorSwatchProps) {
  return (
    <button
      type="button"
      title={color}
      onClick={() => onSelect(color)}
      className={`h-4 w-4 rounded-sm border ${selected ? "ring-1 ring-wps-primary ring-offset-1" : "border-wps-border"} hover:scale-110 transition-transform`}
      style={{ backgroundColor: color }}
    />
  );
}

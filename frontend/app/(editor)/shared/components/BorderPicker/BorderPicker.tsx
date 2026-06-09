"use client";

import { useEffect, useRef, useState } from "react";

export interface BorderConfig {
  sides: ("top" | "right" | "bottom" | "left")[];
  style: "thin" | "medium" | "thick" | "dashed" | "dotted";
  color: string;
}

type BorderPreset = {
  label: string;
  sides: BorderConfig["sides"];
  icon: string;
};

const BORDER_PRESETS: BorderPreset[] = [
  { label: "All borders",     sides: ["top","right","bottom","left"], icon: "⊞" },
  { label: "Outside borders", sides: ["top","right","bottom","left"], icon: "□" },
  { label: "Inside borders",  sides: [],                              icon: "⊟" },
  { label: "No border",       sides: [],                              icon: "⬜" },
  { label: "Top border",      sides: ["top"],                         icon: "⊤" },
  { label: "Bottom border",   sides: ["bottom"],                      icon: "⊥" },
  { label: "Left border",     sides: ["left"],                        icon: "⊢" },
  { label: "Right border",    sides: ["right"],                       icon: "⊣" },
  { label: "Double bottom",   sides: ["bottom"],                      icon: "≡" },
];

const STYLES: BorderConfig["style"][] = ["thin", "medium", "thick", "dashed", "dotted"];

const STYLE_LABELS: Record<BorderConfig["style"], string> = {
  thin: "Thin",
  medium: "Medium",
  thick: "Thick",
  dashed: "Dashed",
  dotted: "Dotted",
};

interface BorderPickerProps {
  trigger: React.ReactNode;
  onApply: (config: BorderConfig) => void;
}

export function BorderPicker({ trigger, onApply }: BorderPickerProps) {
  const [open, setOpen] = useState(false);
  const [selectedPreset, setSelectedPreset] = useState<BorderPreset>(BORDER_PRESETS[0]);
  const [style, setStyle] = useState<BorderConfig["style"]>("thin");
  const [color, setColor] = useState("#000000");
  const containerRef = useRef<HTMLDivElement>(null);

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

  function handleApply() {
    onApply({ sides: selectedPreset.sides, style, color });
    setOpen(false);
  }

  return (
    <div ref={containerRef} className="relative">
      {/* Wrapper uses role="button" instead of <button> so the consumer-supplied
          `trigger` (often itself a <button>, e.g. RibbonButton) doesn't nest
          button-in-button (HTML invalid + hydration error). */}
      <span
        role="button"
        tabIndex={0}
        aria-label="Border picker"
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
          aria-label="Border picker"
          className="absolute left-0 top-full z-50 mt-1 w-[200px] rounded border border-wps-border bg-white p-2 shadow-lg"
        >
          <p className="mb-1 text-[10px] font-medium text-wps-text-secondary">Border Style</p>
          <div className="mb-2 grid grid-cols-3 gap-1">
            {BORDER_PRESETS.map((preset) => (
              <button
                key={preset.label}
                type="button"
                title={preset.label}
                onClick={() => setSelectedPreset(preset)}
                className={`flex h-8 flex-col items-center justify-center rounded border text-[14px] transition-colors ${
                  selectedPreset.label === preset.label
                    ? "border-wps-primary bg-wps-bg-active text-wps-primary"
                    : "border-wps-border hover:bg-wps-bg-hover text-wps-text-primary"
                }`}
              >
                <span className="leading-none">{preset.icon}</span>
              </button>
            ))}
          </div>

          <p className="mb-1 text-[10px] font-medium text-wps-text-secondary">Line Style</p>
          <div className="mb-2 flex flex-wrap gap-1">
            {STYLES.map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => setStyle(s)}
                className={`rounded border px-2 py-0.5 text-[10px] transition-colors ${
                  style === s
                    ? "border-wps-primary bg-wps-bg-active text-wps-primary"
                    : "border-wps-border text-wps-text-secondary hover:bg-wps-bg-hover"
                }`}
              >
                {STYLE_LABELS[s]}
              </button>
            ))}
          </div>

          <div className="mb-2 flex items-center gap-2">
            <label className="text-[10px] text-wps-text-secondary">Color</label>
            <input
              type="color"
              value={color}
              onChange={(e) => setColor(e.target.value)}
              className="h-5 w-8 cursor-pointer rounded border border-wps-border p-0"
            />
          </div>

          <button
            type="button"
            onClick={handleApply}
            className="w-full rounded bg-wps-primary px-2 py-1 text-[11px] font-medium text-white hover:opacity-90"
          >
            Apply
          </button>
        </div>
      )}
    </div>
  );
}

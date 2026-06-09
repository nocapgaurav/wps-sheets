"use client";

// Per-band threshold editor for Icon Sets (WPS "Icon | Rule | Value | Type").
// For an N-icon set there are N icons and N−1 editable bands; between bands a
// "When value < X and" connector shows the implied lower bound, matching WPS.

import { CFIconGlyph } from "../CFIconGlyph";
import { PanelSelect } from "./PanelSelect";
import type { IconThreshold, IconThresholdType } from "./panelOptions";

interface IconThresholdEditorProps {
  setId: string;
  iconCount: number;
  reversed: boolean;
  thresholds: IconThreshold[]; // length = iconCount - 1
  onChange: (thresholds: IconThreshold[]) => void;
}

const OP_OPTIONS = [
  { value: ">=", label: "≥" },
  { value: ">", label: ">" },
] as const;

const TYPE_OPTIONS = [
  { value: "percent", label: "Percent" },
  { value: "number", label: "Number" },
  { value: "percentile", label: "Percentile" },
] as const;

const HEAD = "text-[12px] font-medium text-[#646a73]";

export function IconThresholdEditor({
  setId,
  iconCount,
  reversed,
  thresholds,
  onChange,
}: IconThresholdEditorProps) {
  const glyphIndex = (band: number) => (reversed ? iconCount - 1 - band : band);

  const patch = (i: number, p: Partial<IconThreshold>) => {
    onChange(thresholds.map((t, idx) => (idx === i ? { ...t, ...p } : t)));
  };

  return (
    <div className="mt-3">
      {/* Column headers */}
      <div className="mb-1 grid grid-cols-[28px_56px_1fr_104px] items-center gap-2 px-0.5">
        <span className={HEAD}>Icon</span>
        <span className={HEAD}>Rule</span>
        <span className={HEAD}>Value</span>
        <span className={`${HEAD} text-right`}>Type</span>
      </div>

      {Array.from({ length: iconCount }, (_, i) => {
        const isBand = i < iconCount - 1;
        const t = thresholds[i];
        return (
          <div key={i}>
            <div className="grid grid-cols-[28px_56px_1fr_104px] items-center gap-2 py-1">
              <span className="flex h-5 items-center">
                <CFIconGlyph setId={setId} index={glyphIndex(i)} count={iconCount} size={16} />
              </span>
              {isBand && t && (
                <>
                  <PanelSelect
                    value={t.op}
                    options={OP_OPTIONS as unknown as { value: string; label: string }[]}
                    onChange={(v) => patch(i, { op: v as ">=" | ">" })}
                    ariaLabel={`Band ${i + 1} operator`}
                  />
                  <input
                    className="h-10 w-full rounded-md border border-[#dadce0] bg-white px-2 text-[14px] text-[#1f2329] outline-none focus:border-[#2563eb] focus:ring-1 focus:ring-[#2563eb]"
                    value={t.value}
                    onChange={(e) => patch(i, { value: e.target.value })}
                    aria-label={`Band ${i + 1} value`}
                  />
                  <PanelSelect
                    value={t.type}
                    options={TYPE_OPTIONS as unknown as { value: string; label: string }[]}
                    onChange={(v) => patch(i, { type: v as IconThresholdType })}
                    ariaLabel={`Band ${i + 1} type`}
                  />
                </>
              )}
            </div>
            {isBand && t && (
              <div className="px-0.5 pb-1 text-[13px] text-[#1f2329]">
                When value &lt; {t.value || "?"}{i < iconCount - 2 ? " and" : ""}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}

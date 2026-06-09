"use client";

import { useState, type ChangeEvent } from "react";
import { ChevronDownIcon } from "@/app/(editor)/docs/[documentId]/components/icons";

interface NumberStepperProps {
  value: number | string;
  onChange?: (value: number) => void;
  width?: number;
  min?: number;
  max?: number;
  step?: number;
}

/**
 * Editable number input with a trailing chevron caret. Matches the font-size
 * input in the ribbon (40px input + 14px caret = 54px total inside a 56px
 * wrapper).
 */
export function NumberStepper({
  value,
  onChange,
  width = 56,
  min = 1,
  max = 999,
  step = 0.5,
}: NumberStepperProps) {
  const [local, setLocal] = useState<string>(String(value));

  const handleInput = (event: ChangeEvent<HTMLInputElement>) => {
    setLocal(event.target.value);
    const parsed = Number(event.target.value);
    if (Number.isFinite(parsed) && onChange) onChange(parsed);
  };

  return (
    <div
      className="inline-flex h-7 items-center rounded-md hover:bg-black/[0.04]"
      style={{ width }}
    >
      <div className="flex h-[26px] flex-1 items-center justify-center">
        <input
          type="text"
          inputMode="decimal"
          value={local}
          onChange={handleInput}
          min={min}
          max={max}
          step={step}
          className="h-[26px] w-full bg-transparent text-center text-[13px] text-[#0d0d0d] focus:outline-none"
        />
      </div>
      <button
        type="button"
        aria-label="Pick size"
        className="flex h-[26px] w-3.5 items-center justify-center text-[#6b6b6b] hover:bg-black/[0.06]"
      >
        <ChevronDownIcon size={12} />
      </button>
    </div>
  );
}

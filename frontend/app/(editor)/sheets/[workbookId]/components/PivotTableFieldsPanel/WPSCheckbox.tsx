"use client";

/**
 * WPSCheckbox — pixel-matched to the green WPS checkbox used in the
 * PivotTable Fields panel. Native <input type="checkbox"> doesn't render
 * the right way across browsers (Safari ignores accent-color; Chrome's
 * built-in shape doesn't match WPS's rounded-square + white-check style),
 * so we draw it ourselves.
 *
 * Candidate to upstream into rl_components as `WPSCheckbox` — there is no
 * green-themed checkbox in the library today (the existing one in
 * rl_components/excel/.../PivotTableFieldsPanel uses Microsoft Office blue
 * `#0078d4` which is wrong for WPS).
 */

import { PANEL } from "./pivotPanelTokens";

interface WPSCheckboxProps {
  checked: boolean;
  onChange: (next: boolean) => void;
  size?: number;
  ariaLabel?: string;
  disabled?: boolean;
}

export function WPSCheckbox({
  checked,
  onChange,
  size = 14,
  ariaLabel,
  disabled = false,
}: WPSCheckboxProps) {
  return (
    <button
      type="button"
      role="checkbox"
      aria-checked={checked}
      aria-label={ariaLabel}
      disabled={disabled}
      onClick={(e) => {
        e.stopPropagation();
        if (!disabled) onChange(!checked);
      }}
      style={{
        width: size,
        height: size,
        minWidth: size,
        minHeight: size,
        display: "inline-flex",
        alignItems: "center",
        justifyContent: "center",
        padding: 0,
        background: checked ? PANEL.green : PANEL.white,
        border: `1px solid ${
          disabled
            ? "rgba(13,13,13,0.16)"
            : checked
              ? PANEL.green
              : "rgba(13,13,13,0.32)"
        }`,
        borderRadius: 2,
        cursor: disabled ? "default" : "pointer",
        boxSizing: "border-box",
      }}
    >
      {checked && (
        <svg
          width={size - 4}
          height={size - 4}
          viewBox="0 0 10 10"
          fill="none"
          aria-hidden
        >
          <path
            d="M1.5 5.2L4 7.5L8.5 2.5"
            stroke="#ffffff"
            strokeWidth="1.6"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      )}
    </button>
  );
}

/**
 * Inline SVG icons matching the WPS reference (s9, s47, s51, s66 etc.).
 * Paths copied verbatim from the captured panel HTML so the iconography
 * matches pixel-for-pixel.
 */
import { PANEL } from "./pivotPanelTokens";

const STROKE = "#333333";
const STROKE_SUBTLE = PANEL.iconSubtle;

export function IconTrash({ size = 16 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 16 16" fill="none">
      <g stroke={STROKE} strokeWidth="1" fill="none">
        <path d="M5.5 1.5H10.5" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M7 12.5H9" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M1.5 4.5H14.5" strokeLinecap="round" strokeLinejoin="round" />
        <path
          d="M3.5 4.5L4.455 14.05A0.5 0.5 0 0 0 4.95 14.5H11.05A0.5 0.5 0 0 0 11.545 14.05L12.5 4.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </g>
    </svg>
  );
}

export function IconClose({ size = 16 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 16 16" fill="none">
      <path
        d="M3 13L13 3M3 3L13 13"
        stroke="#6B6B6B"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="miter"
      />
    </svg>
  );
}

export function IconRefresh({ size = 16 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 16 16" fill="none">
      <g stroke={STROKE} strokeWidth="1" fill="none">
        <path
          d="M13.25 5.5C12.5 3.32 10.75 1.75 8 1.75C4.55 1.75 1.75 4.55 1.75 8C1.75 11.45 4.55 14.25 8 14.25C11.11 14.25 13.69 11.98 14.17 9"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M13.5 1.77V5.49C13.5 5.5 13.5 5.5 13.49 5.5H9.77"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </g>
    </svg>
  );
}

/** Green range-picker glyph from the data-source input. */
export function IconRangePicker({ size = 16 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 16 16" fill="none">
      <g stroke={PANEL.green} strokeWidth="1" fill="none">
        <path
          d="M9.77 14.97L7.5 7.52A0.01 0.01 0 0 1 7.52 7.5L14.97 9.77A0.01 0.01 0 0 1 14.98 9.79L11.41 11.41L9.79 14.98A0.01 0.01 0 0 1 9.77 14.97Z"
          strokeLinejoin="round"
        />
      </g>
      <g stroke={STROKE} strokeWidth="1" fill="none">
        <path
          d="M14.5 8V2C14.5 1.72 14.28 1.5 14 1.5H2C1.72 1.5 1.5 1.72 1.5 2V13C1.5 13.28 1.72 13.5 2 13.5H7"
          strokeLinejoin="round"
        />
        <path d="M1.5 9.5H6" strokeLinejoin="round" />
        <path d="M1.5 5.5H14.5" strokeLinejoin="round" />
      </g>
    </svg>
  );
}

export function IconPlus({ size = 16 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 16 16" fill="none">
      <path
        d="M2 8H14M8 2V14"
        stroke={STROKE}
        strokeWidth="1.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function IconSearch({ size = 16 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 16 16" fill="none">
      <g stroke={STROKE} strokeWidth="1" fill="none">
        <path d="M13 7C13 10.31 10.31 13 7 13C3.69 13 1 10.31 1 7C1 3.69 3.69 1 7 1C10.31 1 13 3.69 13 7Z" strokeLinejoin="round" />
        <path d="M11.5 11.5L15 15" strokeLinecap="round" strokeLinejoin="round" />
      </g>
    </svg>
  );
}

/** Six-dot grip used on every draggable field row. */
export function IconGrip({ size = 12 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 16 16" fill="none">
      <g fill={STROKE_SUBTLE}>
        <path d="M5.5 1C4.67 1 4 1.67 4 2.5C4 3.33 4.67 4 5.5 4C6.33 4 7 3.33 7 2.5C7 1.67 6.33 1 5.5 1Z" />
        <path d="M10.5 1C9.67 1 9 1.67 9 2.5C9 3.33 9.67 4 10.5 4C11.33 4 12 3.33 12 2.5C12 1.67 11.33 1 10.5 1Z" />
        <path d="M4 8C4 7.17 4.67 6.5 5.5 6.5C6.33 6.5 7 7.17 7 8C7 8.83 6.33 9.5 5.5 9.5C4.67 9.5 4 8.83 4 8Z" />
        <path d="M5.5 12C4.67 12 4 12.67 4 13.5C4 14.33 4.67 15 5.5 15C6.33 15 7 14.33 7 13.5C7 12.67 6.33 12 5.5 12Z" />
        <path d="M9 8C9 7.17 9.67 6.5 10.5 6.5C11.33 6.5 12 7.17 12 8C12 8.83 11.33 9.5 10.5 9.5C9.67 9.5 9 8.83 9 8Z" />
        <path d="M10.5 12C9.67 12 9 12.67 9 13.5C9 14.33 9.67 15 10.5 15C11.33 15 12 14.33 12 13.5C12 12.67 11.33 12 10.5 12Z" />
      </g>
    </svg>
  );
}

/** Zone header icon — Filter. */
export function IconZoneFilter({ size = 16 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 16 16" fill="none">
      <g stroke={STROKE} strokeWidth="1" fill="none">
        <path
          d="M13 1.5H2C1.72 1.5 1.5 1.72 1.5 2V3.79C1.5 3.93 1.55 4.05 1.65 4.15L5.5 8V14.49L9.18 13.12C9.37 13.05 9.5 12.86 9.5 12.65V8L13.35 4.15C13.45 4.05 13.5 3.93 13.5 3.79V2C13.5 1.72 13.28 1.5 13 1.5Z"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </g>
      <path
        d="M5.5 4.5H9.5"
        stroke={PANEL.green}
        strokeWidth="1"
        strokeLinecap="round"
        strokeLinejoin="round"
        fill="none"
      />
    </svg>
  );
}

/** Zone header icon — Column. */
export function IconZoneColumn({ size = 16 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 16 16" fill="none">
      <g stroke={STROKE} strokeWidth="1" fill="none">
        <path d="M6.5 1.5H14C14.28 1.5 14.5 1.72 14.5 2V6C14.5 6.28 14.28 6.5 14 6.5H6.5" strokeLinejoin="round" />
        <path d="M10.5 1.5V6.5" strokeLinejoin="round" />
      </g>
      <g stroke={STROKE} strokeWidth="1" fill="none">
        <path d="M6.5 6.5V14C6.5 14.28 6.28 14.5 6 14.5H2C1.72 14.5 1.5 14.28 1.5 14L1.5 6.5" strokeLinejoin="round" />
        <path d="M1.5 10.5H6.5" strokeLinejoin="round" />
      </g>
      <path
        d="M6.5 1.5H2C1.72 1.5 1.5 1.72 1.5 2V6.5H6.5V1.5Z"
        stroke={PANEL.green}
        strokeWidth="1"
        strokeLinecap="round"
        strokeLinejoin="round"
        fill="none"
      />
    </svg>
  );
}

/** Zone header icon — Row.  Same grid but with row-2 highlighted. */
export function IconZoneRow({ size = 16 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 16 16" fill="none">
      <g stroke={STROKE} strokeWidth="1" fill="none">
        <path d="M6.5 1.5H14C14.28 1.5 14.5 1.72 14.5 2V6C14.5 6.28 14.28 6.5 14 6.5H6.5" strokeLinejoin="round" />
        <path d="M10.5 1.5V6.5" strokeLinejoin="round" />
      </g>
      <g stroke={STROKE} strokeWidth="1" fill="none">
        <path d="M6.5 6.5V14C6.5 14.28 6.28 14.5 6 14.5H2C1.72 14.5 1.5 14.28 1.5 14L1.5 6.5" strokeLinejoin="round" />
        <path d="M1.5 10.5H6.5" strokeLinejoin="round" />
      </g>
      <path
        d="M1.5 6.5V14C1.5 14.28 1.72 14.5 2 14.5H6V6.5H1.5Z"
        stroke={PANEL.green}
        strokeWidth="1"
        strokeLinecap="round"
        strokeLinejoin="round"
        fill="none"
      />
    </svg>
  );
}

/** Zone header icon — Value (sigma). */
export function IconZoneValue({ size = 16 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 16 16" fill="none">
      <g stroke={STROKE} strokeWidth="1.2" fill="none">
        <path
          d="M11.5 3.6L13.48 1.62A0.01 0.01 0 0 0 13.48 1.6H1.52A0.01 0.01 0 0 0 1.51 1.62L5.31 7.22A0.5 0.5 0 0 1 5.31 7.78L1.51 13.38A0.01 0.01 0 0 0 1.52 13.4H13.48A0.01 0.01 0 0 0 13.48 13.38L11.5 11.4"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </g>
    </svg>
  );
}

/** Caret-down used on field chip dropdown control. */
export function IconCaretDown({ size = 10 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 10 10" fill="none">
      <path
        d="M2 4L5 7L8 4"
        stroke={STROKE_SUBTLE}
        strokeWidth="1.2"
        strokeLinecap="round"
        strokeLinejoin="round"
        fill="none"
      />
    </svg>
  );
}

/** Tiny filter-funnel used as the active-filter indicator on a chip. */
export function IconChipFilter({ size = 10 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 10 10" fill="none">
      <path
        d="M1 2H9L5.5 6V8L4.5 8.5V6L1 2Z"
        stroke={STROKE_SUBTLE}
        strokeWidth="0.8"
        strokeLinejoin="round"
        fill="none"
      />
    </svg>
  );
}

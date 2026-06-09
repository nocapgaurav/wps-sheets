import type { SVGProps } from "react";

type IconProps = SVGProps<SVGSVGElement> & { size?: number };

function baseProps(size: number, props: SVGProps<SVGSVGElement>) {
  const { width, height, ...rest } = props;
  return {
    width: width ?? size,
    height: height ?? size,
    viewBox: "0 0 16 16",
    fill: "none",
    xmlns: "http://www.w3.org/2000/svg",
    ...rest,
  };
}

/* ────────────────────────────────────────────────────────────
 * Icons for the Layout / Review / View / Efficiency ribbons.
 * All paths lifted verbatim from the WPS reference (kd-icon-*).
 * ──────────────────────────────────────────────────────────── */

const PRIMARY = "#333333";
const ACCENT_BLUE = "#2661BF";
const ACCENT_ORANGE = "#BF5513";
const ACCENT_GREEN = "#20804E";
const ACCENT_RED = "#BF3942";

// ── LAYOUT ribbon ──────────────────────────────────────────

/** Margins — page outline with inner column lines (blue accent) */
export function MarginsIcon({ size = 16, ...props }: IconProps) {
  return (
    <svg {...baseProps(size, props)}>
      <g stroke={ACCENT_BLUE} fill="none" strokeLinejoin="round">
        <path d="M5.5 1.5V14.5" />
        <path d="M10.5 1.5V14.5" />
        <path d="M2.5 4.5H13.5" />
        <path d="M2.5 11.5H13.5" />
      </g>
      <g stroke={PRIMARY} fill="none" strokeLinejoin="round" strokeLinecap="round">
        <path d="M13 1.5H3C2.72386 1.5 2.5 1.72386 2.5 2V14C2.5 14.2761 2.72386 14.5 3 14.5H13C13.2761 14.5 13.5 14.2761 13.5 14V2C13.5 1.72386 13.2761 1.5 13 1.5Z" />
      </g>
    </svg>
  );
}

/** Orientation — landscape rectangle with portrait L-shape behind */
export function OrientationIcon({ size = 16, ...props }: IconProps) {
  return (
    <svg {...baseProps(size, props)}>
      <g stroke={PRIMARY} fill="none" strokeLinejoin="round">
        <path d="M8.5 7.5V2C8.5 1.72386 8.27614 1.5 8 1.5L2 1.5C1.72386 1.5 1.5 1.72386 1.5 2L1.5 11C1.5 11.2761 1.72386 11.5 2 11.5H4.5" />
      </g>
      <g stroke={ACCENT_BLUE} fill="none" strokeLinejoin="round" strokeLinecap="round">
        <path d="M14.5 14V8C14.5 7.72386 14.2761 7.5 14 7.5H5C4.72386 7.5 4.5 7.72386 4.5 8V14C4.5 14.2761 4.72386 14.5 5 14.5H14C14.2761 14.5 14.5 14.2761 14.5 14Z" />
        <path d="M15 4L13.5071 5.49293C13.5032 5.49683 13.4968 5.49683 13.4929 5.49293L12 4" />
        <path d="M10.5 1.5H13C13.2761 1.5 13.5 1.72386 13.5 2V5.5" />
      </g>
    </svg>
  );
}

/** Paper Size — folded-page icon with crop marks (blue) */
export function PaperSizeIcon({ size = 16, ...props }: IconProps) {
  return (
    <svg {...baseProps(size, props)}>
      <g stroke={ACCENT_BLUE} fill="none" strokeLinejoin="round" strokeLinecap="round">
        <path d="M3.5 5.5H1.5" />
        <path d="M2.5 5.5V14.5" />
        <path d="M1.5 14.5H3.5" />
        <path d="M5.5 2.5H13.5" />
        <path d="M5.5 3.5V1.5" />
        <path d="M13.5 3.5V1.5" />
      </g>
      <g stroke={PRIMARY} fill="none" strokeLinejoin="round">
        <path d="M6 5.5H9.79289C9.9255 5.5 10.0527 5.55268 10.1464 5.64645L13.3536 8.85361C13.4473 8.94738 13.5 9.07456 13.5 9.20717V14C13.5 14.2761 13.2761 14.5 13 14.5H6C5.72386 14.5 5.5 14.2761 5.5 14V6C5.5 5.72386 5.72386 5.5 6 5.5Z" />
        <path d="M9.5 5.5V9C9.5 9.27614 9.72386 9.5 10 9.5H13.5" />
      </g>
    </svg>
  );
}

/** Columns — two columns of horizontal lines with blue center line */
export function ColumnsIcon({ size = 16, ...props }: IconProps) {
  return (
    <svg {...baseProps(size, props)}>
      <path d="M7.5 1V14" stroke={ACCENT_BLUE} fill="none" strokeLinecap="round" strokeLinejoin="round" />
      <g stroke={PRIMARY} fill="none" strokeLinejoin="round" strokeLinecap="round">
        <path d="M5.5 1.5H1.5" />
        <path d="M5.5 5.5H1.5" />
        <path d="M5.5 9.5H1.5" />
        <path d="M5.5 13.5H1.5" />
        <path d="M13.5 1.5H9.5" />
        <path d="M13.5 5.5H9.5" />
        <path d="M13.5 9.5H9.5" />
        <path d="M13.5 13.5H9.5" />
      </g>
    </svg>
  );
}

/** Background — square frame with diagonal hatching (blue) */
export function BackgroundIcon({ size = 16, ...props }: IconProps) {
  return (
    <svg {...baseProps(size, props)}>
      <g stroke={ACCENT_BLUE} fill="none" strokeLinejoin="round" strokeLinecap="round">
        <path d="M12 4L4 12" />
        <path d="M12 9L9 12" />
        <path d="M7 4L4 7" />
      </g>
      <g stroke={PRIMARY} fill="none" strokeLinejoin="round">
        <path d="M1.5 2C1.5 1.72386 1.72386 1.5 2 1.5H14C14.2761 1.5 14.5 1.72386 14.5 2V14C14.5 14.2761 14.2761 14.5 14 14.5H2C1.72386 14.5 1.5 14.2761 1.5 14V2Z" />
      </g>
    </svg>
  );
}

// ── REVIEW ribbon ──────────────────────────────────────────

/** Comments — speech bubble with two lines */
export function CommentsIcon({ size = 16, ...props }: IconProps) {
  return (
    <svg {...baseProps(size, props)}>
      <g stroke={PRIMARY} fill="none" strokeLinejoin="round" strokeLinecap="round">
        <path d="M2 1.5H14C14.2761 1.5 14.5 1.72386 14.5 2V12C14.5 12.2761 14.2761 12.5 14 12.5L4 12.5001L1.51625 14.4871C1.5097 14.4924 1.5 14.4877 1.5 14.4793V2C1.5 1.72386 1.72386 1.5 2 1.5Z" />
        <path d="M4.5 5.5H11.5" />
        <path d="M4.5 8.5H8.5" />
      </g>
    </svg>
  );
}

/** Track Changes — page with blue pencil overlay */
export function TrackChangesIcon({ size = 16, ...props }: IconProps) {
  return (
    <svg {...baseProps(size, props)}>
      <g stroke={PRIMARY} fill="none" strokeLinejoin="round" strokeLinecap="round">
        <path d="M5 14.5H3C2.72386 14.5 2.5 14.2761 2.5 14V2C2.5 1.72386 2.72386 1.5 3 1.5H9.79289C9.9255 1.5 10.0527 1.55268 10.1464 1.64645L13.3536 4.85355C13.4473 4.94732 13.5 5.0745 13.5 5.20711V7" />
        <path d="M9.5 1.5V5C9.5 5.27614 9.72386 5.5 10 5.5H13.5" />
      </g>
      <g stroke={ACCENT_BLUE} fill="none" strokeLinejoin="round" strokeLinecap="round">
        <path d="M11.1464 7.85355L6.64645 12.3536C6.55268 12.4473 6.5 12.5745 6.5 12.7071V14.4901C6.5 14.4956 6.50448 14.5001 6.51 14.5001H8.29289C8.4255 14.5001 8.55268 14.4474 8.64645 14.3537L13.1465 9.85355C13.3417 9.65829 13.3417 9.34171 13.1465 9.14645L11.8536 7.85355C11.6583 7.65829 11.3417 7.65829 11.1464 7.85355Z" />
        <path d="M8.5 14.5H13.5" />
      </g>
    </svg>
  );
}

/** Revision Settings — page with gear (cog) */
export function RevisionSettingsIcon({ size = 16, ...props }: IconProps) {
  return (
    <svg {...baseProps(size, props)}>
      <g stroke={PRIMARY} fill="none" strokeLinejoin="round" strokeLinecap="round">
        <path d="M5.5 4.5H10.5" />
        <path d="M13.5 7V2C13.5 1.72386 13.2761 1.5 13 1.5H3C2.72386 1.5 2.5 1.72386 2.5 2V14C2.5 14.2761 2.72386 14.5 3 14.5H7" />
      </g>
      <g stroke={PRIMARY} fill="none" strokeLinejoin="round">
        <path d="M10.4495 7.5H11.5615L12.0341 8.68259L12.4736 8.95297L13.7558 8.76807L14.3118 9.73195L13.4651 10.8089C13.4749 10.9369 13.4755 11.0654 13.467 11.1935L14.3118 12.2681L13.7558 13.2319L12.5043 13.0515C12.3553 13.17 12.193 13.2713 12.0201 13.3524L11.5615 14.5H10.4495L9.99096 13.3525C9.81802 13.2713 9.6557 13.17 9.50675 13.0515L8.25521 13.232L7.69924 12.2681L8.54401 11.1935C8.53556 11.0664 8.5362 10.9357 8.54586 10.8089L7.69922 9.73196L8.2552 8.76808L9.53736 8.95298L9.97691 8.68261L10.4495 7.5Z" />
        <path d="M11.5 11C11.5 11.2761 11.2761 11.5 11 11.5C10.7239 11.5 10.5 11.2761 10.5 11C10.5 10.7239 10.7239 10.5 11 10.5C11.2761 10.5 11.5 10.7239 11.5 11Z" />
      </g>
    </svg>
  );
}

/** Previous (filled triangle pointing up) */
export function PreviousIcon({ size = 16, ...props }: IconProps) {
  return (
    <svg {...baseProps(size, props)}>
      <path
        d="M7.01771 4.87283C7.6008 4.34508 8.41219 4.40733 8.90014 4.87285L13.7914 10.0744C14.4875 11.0467 13.3013 11.5 12.293 11.5L3.60562 11.4827C2.36382 11.4827 1.46578 10.9711 2.36381 9.82652L7.01771 4.87283Z"
        fill={PRIMARY}
      />
      <path
        d="M7.16812 4.88748C7.64863 4.37475 8.30769 4.36694 8.82459 4.88749L13.8344 10.2173C14.2716 10.7203 13.7905 11.5 13.0062 11.5H2.98654C2.18588 11.5 1.74394 10.7537 2.1583 10.2173L7.16812 4.88748Z"
        stroke={PRIMARY}
        fill="none"
        strokeLinejoin="round"
      />
    </svg>
  );
}

/** Next (filled triangle pointing down) */
export function NextIcon({ size = 16, ...props }: IconProps) {
  return (
    <svg {...baseProps(size, props)}>
      <path
        d="M7.01771 11.1272C7.6008 11.6549 8.41219 11.5927 8.90014 11.1271L13.7914 5.92564C14.4875 4.95334 13.3013 4.5 12.293 4.5L3.60562 4.5173C2.36382 4.5173 1.46578 5.0289 2.36381 6.17348L7.01771 11.1272Z"
        fill={PRIMARY}
      />
      <path
        d="M7.16812 11.1125C7.64863 11.6252 8.30769 11.6331 8.82459 11.1125L13.8344 5.78266C14.2716 5.27971 13.7905 4.5 13.0062 4.5H2.98654C2.18588 4.5 1.74394 5.24632 2.1583 5.78266L7.16812 11.1125Z"
        stroke={PRIMARY}
        fill="none"
        strokeLinejoin="round"
      />
    </svg>
  );
}

/** Restrict Editing — page with green lock badge */
export function RestrictEditingIcon({ size = 16, ...props }: IconProps) {
  return (
    <svg {...baseProps(size, props)}>
      <g stroke={ACCENT_GREEN} fill="none" strokeLinejoin="round">
        <path d="M7.5 11.0015C7.5 10.7253 7.72387 10.5015 8.00001 10.5015L13 10.5016C13.2762 10.5016 13.5 10.7255 13.5 11.0016V14.0015C13.5 14.2776 13.2761 14.5015 13 14.5015L7.99999 14.5013C7.72385 14.5013 7.5 14.2774 7.5 14.0013V11.0015Z" />
        <path d="M9 10.5001V9.00018C9 8.17182 9.67146 7.50028 10.4998 7.50018C11.3283 7.50008 12 8.17168 12 9.00018V10.4997" />
      </g>
      <g stroke={PRIMARY} fill="none" strokeLinejoin="round" strokeLinecap="round">
        <path d="M6 14.5H3C2.72386 14.5 2.5 14.2761 2.5 14V2C2.5 1.72386 2.72386 1.5 3 1.5H9.79289C9.9255 1.5 10.0527 1.55268 10.1464 1.64645L13.3536 4.85355C13.4473 4.94732 13.5 5.0745 13.5 5.20711V7" />
        <path d="M9.5 1.5V5C9.5 5.27614 9.72386 5.5 10 5.5H13.5" />
      </g>
    </svg>
  );
}

/** Spell Check — "abc" with green checkmark */
export function SpellCheckIcon({ size = 16, ...props }: IconProps) {
  return (
    <svg {...baseProps(size, props)}>
      <path
        d="M5 12L6.99335 14.4917C6.99695 14.4962 7.00361 14.4967 7.00788 14.4928L12.5 9.5"
        stroke={ACCENT_GREEN}
        fill="none"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <g stroke={PRIMARY} fill="none" strokeWidth="1.2" strokeLinejoin="round" strokeLinecap="round">
        <path d="M2.19922 5.5H4.29922" />
        <path d="M1.5 7.5L3.2404 1.53291C3.2432 1.52331 3.2568 1.52331 3.2596 1.53291L5 7.5" />
        <path d="M7.99922 4.5H8.19922C9.02765 4.5 9.69922 5.17157 9.69922 6C9.69922 6.82843 9.02765 7.5 8.19922 7.5H6.70922C6.7037 7.5 6.69922 7.49552 6.69922 7.49V4.5M7.99922 4.5C8.82765 4.5 9.49922 3.82843 9.49922 3C9.49922 2.17157 8.82765 1.5 7.99922 1.5H6.70922C6.7037 1.5 6.69922 1.50448 6.69922 1.51V4.5M7.99922 4.5H6.69922" />
        <path d="M14.5 3.5V3C14.5 2.17157 13.8284 1.5 13 1.5C12.1716 1.5 11.5 2.17157 11.5 3V6C11.5 6.82843 12.1716 7.5 13 7.5C13.8284 7.5 14.5 6.82843 14.5 6V5.5" />
      </g>
    </svg>
  );
}

// ── VIEW ribbon ────────────────────────────────────────────

/** Outline — left/right 3-line stack (already covered by Table of Contents shape) */
export const OutlineViewIcon = (props: IconProps) => {
  const { size = 16, ...rest } = props;
  return (
    <svg {...baseProps(size, rest)}>
      <g stroke={ACCENT_BLUE} fill="none" strokeLinejoin="round" strokeLinecap="round">
        <path d="M12.5 2.5H14.5" />
        <path d="M12.5 7.5H14.5" />
        <path d="M12.5 12.5H14.5" />
      </g>
      <g stroke={PRIMARY} fill="none" strokeLinejoin="round" strokeLinecap="round">
        <path d="M1.5 2.5H9.5" />
        <path d="M1.5 7.5H6.5" />
        <path d="M1.5 12.5H9.5" />
      </g>
    </svg>
  );
};

/** Full Page — same vertical-ruler shape as in editor icons */
export function FullPageIcon({ size = 16, ...props }: IconProps) {
  return (
    <svg {...baseProps(size, props)}>
      <g stroke={PRIMARY} fill={PRIMARY}>
        <path d="M2.5 1.5V13.5" stroke={PRIMARY} fill="none" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M13.5 1.5V13.5" stroke={PRIMARY} fill="none" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M9.43944 2H6.56056C6.32095 2 6.17803 2.26704 6.31094 2.46641L7.75038 4.62558C7.86913 4.8037 8.13087 4.8037 8.24961 4.62558L9.68906 2.46641C9.82197 2.26704 9.67905 2 9.43944 2Z" />
        <path d="M9.43944 14H6.56056C6.32095 14 6.17803 13.733 6.31094 13.5336L7.75038 11.3744C7.86913 11.1963 8.13087 11.1963 8.24961 11.3744L9.68906 13.5336C9.82197 13.733 9.67905 14 9.43944 14Z" />
        <path d="M2.5 7.5H13.5" stroke={PRIMARY} fill="none" strokeLinecap="round" strokeLinejoin="round" />
      </g>
    </svg>
  );
}

/** Highlight Collaborator Colors — highlighter pen with yellow bar (same as HighlightTextIcon) */
export function CollabHighlightIcon({ size = 16, ...props }: IconProps) {
  return (
    <svg {...baseProps(size, props)}>
      <path
        d="M5.85355 3.14645L7.64645 1.35355C7.84171 1.15829 8.15829 1.15829 8.35355 1.35355L12.1464 5.14645C12.3417 5.34171 12.3417 5.65829 12.1464 5.85355L10.3536 7.64645C10.1583 7.84171 9.84171 7.84171 9.64645 7.64645L5.85355 3.85355C5.65829 3.65829 5.65829 3.34171 5.85355 3.14645Z"
        fill="#E6E6E6"
      />
      <g stroke={PRIMARY} fill="none" strokeLinecap="round" strokeLinejoin="round">
        <path d="M8 1L5.5 3.5L10 8L12.5 5.5" />
        <path d="M5.5 3.5C5.5 5.5 4.5 8 2.5 9.5H5.5C6.16667 8.83333 8 7.6 10 8" />
      </g>
      <path
        d="M0 13.5001C0 12.1194 1.11929 11.0001 2.5 11.0001H13.5C14.8807 11.0001 16 12.1194 16 13.5001C16 14.8808 14.8807 16.0001 13.5 16.0001H2.5C1.11929 16.0001 0 14.8808 0 13.5001Z"
        fill="#FFFF00"
      />
      <path
        opacity="0.5"
        d="M13.5 11C14.8807 11 16 12.1193 16 13.5C16 14.8807 14.8807 16 13.5 16H2.5C1.11929 16 0 14.8807 0 13.5C0 12.1193 1.11929 11 2.5 11H13.5ZM2.5 12C1.67157 12 1 12.6716 1 13.5C1 14.3284 1.67157 15 2.5 15H13.5C14.3284 15 15 14.3284 15 13.5C15 12.6716 14.3284 12 13.5 12H2.5Z"
        fill={PRIMARY}
      />
    </svg>
  );
}

/** Mark — two reversing arrows */
export function MarkIcon({ size = 16, ...props }: IconProps) {
  return (
    <svg {...baseProps(size, props)}>
      <g stroke={PRIMARY} fill="none" strokeLinejoin="round" strokeLinecap="round">
        <path d="M3 11.5H13.5M13.5 11.5L10.5 8.5M13.5 11.5L10.5 14.5" />
        <path d="M12.5 1.5V3.5C12.5 4.60457 11.6046 5.5 10.5 5.5H2.5M2.5 5.5L5.5 2.5M2.5 5.5L5.5 8.5" />
      </g>
    </svg>
  );
}

/** Ruler — tape with notches */
export function RulerIcon({ size = 16, ...props }: IconProps) {
  return (
    <svg {...baseProps(size, props)}>
      <g stroke={PRIMARY} fill="none" strokeLinejoin="round">
        <path d="M3.5 8.5V12" />
        <path d="M6.5 8.5V11" />
        <path d="M12.5 8.5V11" />
        <path d="M9.5 8.5V12" />
        <path d="M1.5 14V9C1.5 8.72386 1.72386 8.5 2 8.5H14C14.2761 8.5 14.5 8.72386 14.5 9V14C14.5 14.2761 14.2761 14.5 14 14.5H2C1.72386 14.5 1.5 14.2761 1.5 14Z" strokeLinecap="round" />
        <path d="M1.5 5.5V1.5M2 3.5H14M14.5 1.5V5.5" strokeLinecap="round" />
      </g>
    </svg>
  );
}

/** Multiple Pages — two stacked pages */
export function MultiplePagesIcon({ size = 16, ...props }: IconProps) {
  return (
    <svg {...baseProps(size, props)}>
      <g stroke={PRIMARY} fill="none" strokeLinejoin="round">
        <path d="M3.79289 1.5H2C1.72386 1.5 1.5 1.72386 1.5 2V14C1.5 14.2761 1.72386 14.5 2 14.5H6C6.27614 14.5 6.5 14.2761 6.5 14V4.20722C6.5 4.07462 6.44733 3.94744 6.35356 3.85368L4.14645 1.64646C4.05268 1.55268 3.9255 1.5 3.79289 1.5Z" />
        <path d="M11.7929 1.5H10C9.72386 1.5 9.5 1.72386 9.5 2V14C9.5 14.2761 9.72386 14.5 10 14.5H14C14.2761 14.5 14.5 14.2761 14.5 14V4.20722C14.5 4.07462 14.4473 3.94744 14.3536 3.85368L12.1464 1.64646C12.0527 1.55268 11.9255 1.5 11.7929 1.5Z" />
        <path d="M3.5 6.5H4.5" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M3.5 9.5H4.5" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M11.5 6.5H12.5" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M11.5 9.5H12.5" strokeLinecap="round" strokeLinejoin="round" />
      </g>
    </svg>
  );
}

/** Eye Protection — same eye icon used in StatusBar */
export function EyeProtectionIcon({ size = 16, ...props }: IconProps) {
  return (
    <svg {...baseProps(size, props)}>
      <g stroke={PRIMARY} fill="none" strokeLinecap="round" strokeLinejoin="round">
        <path d="M1 7.99612C3.69231 1.53464 12.3077 1.53461 14.9998 7.99614" />
        <path d="M1 7.99612C3.69231 14.4577 12.3077 14.4577 15 7.99613" />
        <path d="M10.1534 7.99616C10.1534 9.18569 9.18909 10.15 7.99955 10.15C6.81001 10.15 5.8457 9.18569 5.8457 7.99616C5.8457 6.80663 6.81001 5.84232 7.99955 5.84232C9.18909 5.84232 10.1534 6.80663 10.1534 7.99616Z" />
      </g>
    </svg>
  );
}

// ── EFFICIENCY ribbon ──────────────────────────────────────

/** Export as PDF — page with "P" letter (red) + arrow right */
export function ExportPdfIcon({ size = 16, ...props }: IconProps) {
  return (
    <svg {...baseProps(size, props)}>
      <g stroke={ACCENT_RED} fill="none" strokeWidth="1.2" strokeLinejoin="round">
        <path d="M7.49 11.5004H6C5.17157 11.5004 4.5 10.8288 4.5 10.0004C4.5 9.17194 5.17157 8.50037 6 8.50037H9.5C10.6046 8.50037 11.5 7.60494 11.5 6.50037C11.5 5.3958 10.6046 4.50037 9.5 4.50037H7.51C7.50448 4.50037 7.5 4.50484 7.5 4.51037V11.4904C7.5 11.4959 7.49552 11.5004 7.49 11.5004Z" />
      </g>
      <g stroke={PRIMARY} fill="none" strokeLinejoin="round" strokeLinecap="round">
        <path d="M9.5 12.5H15.5004M15.5004 12.5L13.5 10.5M15.5004 12.5L13.5 14.5" />
        <path d="M14.5 9V2C14.5 1.72386 14.2761 1.5 14 1.5H2C1.72386 1.5 1.5 1.72386 1.5 2V14C1.5 14.2761 1.72386 14.5 2 14.5H8" />
      </g>
    </svg>
  );
}

/** Export as Image — picture frame with arrow right */
export function ExportImageIcon({ size = 16, ...props }: IconProps) {
  return (
    <svg {...baseProps(size, props)}>
      <g stroke={PRIMARY} fill="none" strokeLinejoin="round" strokeLinecap="round">
        <path d="M8 14.5H2C1.72386 14.5 1.5 14.2761 1.5 14V2C1.5 1.72386 1.72386 1.5 2 1.5H14C14.2761 1.5 14.5 1.72386 14.5 2V9" />
        <path d="M11.5 6C11.5 6.82843 10.8284 7.5 10 7.5C9.17157 7.5 8.5 6.82843 8.5 6C8.5 5.17157 9.17157 4.5 10 4.5C10.8284 4.5 11.5 5.17157 11.5 6Z" />
        <path d="M1.5 11.5L3.64645 9.35355C3.84171 9.15829 4.15829 9.15829 4.35355 9.35355L7 12" />
        <path d="M9.5 12.5H15.5004M15.5004 12.5L13.5 10.5M15.5004 12.5L13.5 14.5" />
      </g>
    </svg>
  );
}

/** Smart Rearrange — 3-line list with an orange star burst on right */
export function SmartRearrangeIcon({ size = 16, ...props }: IconProps) {
  return (
    <svg {...baseProps(size, props)}>
      <g stroke={PRIMARY} fill="none" strokeLinejoin="round" strokeLinecap="round">
        <path d="M1.5 2.5H14.5" />
        <path d="M1.5 7.5H4.5" />
        <path d="M1.5 12.5H4.5" />
        <path d="M2.5 7.5H6" />
        <path d="M2.5 12.5H6" />
      </g>
      <g stroke={ACCENT_ORANGE} fill="none" strokeLinejoin="round" strokeLinecap="round">
        <path d="M8.24539 7.12557C8.16615 7.09758 8.08982 7.17391 8.1178 7.25316L8.91253 9.50378L7.60928 11.3164C7.56261 11.3813 7.60719 11.472 7.68708 11.4747L9.90281 11.5497L11.316 13.4504C11.3647 13.5159 11.4672 13.4985 11.4917 13.4206L12.1884 11.1962L14.4128 10.4994C14.4908 10.475 14.5081 10.3725 14.4426 10.3237L12.542 8.91057L12.4741 6.68802C12.4716 6.60794 12.3807 6.5631 12.3157 6.60992L10.496 7.92029L8.24539 7.12557Z" />
        <path d="M12.5 11.5L15 14" />
      </g>
    </svg>
  );
}

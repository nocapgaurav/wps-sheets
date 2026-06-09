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
 * Pixel-perfect Insert-ribbon icons. Each path is lifted from
 * the reference HTML so the rendered icons match the WPS UI 1:1.
 * Accent paths: blue #1F69E0, orange #BF5513 / #E1691C.
 * ──────────────────────────────────────────────────────────── */

const PRIMARY = "#333333";
const ACCENT_BLUE = "#2661BF";
const ACCENT_ORANGE = "#BF5513";

/** Blank page — sheet with folded top-right corner */
export function BlankPageIcon({ size = 16, ...props }: IconProps) {
  return (
    <svg {...baseProps(size, props)}>
      <g stroke={PRIMARY} fill="none" strokeLinejoin="round">
        <path d="M3 1.5H8.79289C8.9255 1.5 9.05268 1.55268 9.14645 1.64645L13.3536 5.85355C13.4473 5.94732 13.5 6.0745 13.5 6.20711V14C13.5 14.2761 13.2761 14.5 13 14.5H3C2.72386 14.5 2.5 14.2761 2.5 14V2C2.5 1.72386 2.72386 1.5 3 1.5Z" />
        <path d="M8.5 1.5V6C8.5 6.27614 8.72386 6.5 9 6.5H13.5" />
      </g>
    </svg>
  );
}

/** Section break — two stacked rectangles split by a blue dashed line */
export function BreaksIcon({ size = 16, ...props }: IconProps) {
  return (
    <svg {...baseProps(size, props)}>
      <g stroke={PRIMARY} fill="none" strokeLinejoin="round" strokeLinecap="round">
        <path d="M2.5 14.5C2.5 13.3749 2.5 11.7954 2.5 10.9998C2.5 10.7236 2.72386 10.5 3 10.5H13C13.2761 10.5 13.5 10.7239 13.5 11V14.5" />
        <path d="M2.5 1.5C2.5 2.62512 2.5 4.20458 2.5 5.00021C2.5 5.27635 2.72386 5.5 3 5.5H13C13.2761 5.5 13.5 5.27614 13.5 5V1.5" />
      </g>
      <path d="M14.5 8H1.5" stroke={ACCENT_BLUE} fill="none" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

/** Page number — sheet with "###" in the middle */
export function PageNumberIcon({ size = 16, ...props }: IconProps) {
  return (
    <svg {...baseProps(size, props)}>
      <g stroke={ACCENT_BLUE} fill="none" strokeLinecap="round" strokeLinejoin="round">
        <path d="M5.5 10.5H10.5" />
        <path d="M5.5 13.5H10.5" />
        <path d="M6.5 9.5V14.5" />
        <path d="M9.5 9.5V14.5" />
      </g>
      <g stroke={PRIMARY} fill="none" strokeLinejoin="round">
        <path d="M4 14.5H3C2.72386 14.5 2.5 14.2761 2.5 14V2C2.5 1.72386 2.72386 1.5 3 1.5H10.2929C10.4255 1.5 10.5527 1.55268 10.6464 1.64645L13.3536 4.35355C13.4473 4.44732 13.5 4.5745 13.5 4.70711V14C13.5 14.2761 13.2761 14.5 13 14.5H12" />
        <path d="M10 1.5V4.5C10 4.77614 10.2239 5 10.5 5H13.5" />
      </g>
    </svg>
  );
}

/** Header & Footer — page with two blue bands */
export function HeaderFooterIcon({ size = 16, ...props }: IconProps) {
  return (
    <svg {...baseProps(size, props)}>
      <g stroke={ACCENT_BLUE} fill="none" strokeLinejoin="round">
        <path d="M11 10.5H5C4.72386 10.5 4.5 10.7239 4.5 11V12C4.5 12.2761 4.72386 12.5 5 12.5H11C11.2761 12.5 11.5 12.2761 11.5 12V11C11.5 10.7239 11.2761 10.5 11 10.5Z" />
        <path d="M11 3.5H5C4.72386 3.5 4.5 3.72386 4.5 4V5C4.5 5.27614 4.72386 5.5 5 5.5H11C11.2761 5.5 11.5 5.27614 11.5 5V4C11.5 3.72386 11.2761 3.5 11 3.5Z" />
      </g>
      <g stroke={PRIMARY} fill="none" strokeLinejoin="round" strokeLinecap="round">
        <path d="M13 1.5H3C2.72386 1.5 2.5 1.72386 2.5 2V14C2.5 14.2761 2.72386 14.5 3 14.5H13C13.2761 14.5 13.5 14.2761 13.5 14V2C13.5 1.72386 13.2761 1.5 13 1.5Z" />
      </g>
    </svg>
  );
}

/** Table — square split by cross */
export function TableIcon({ size = 16, ...props }: IconProps) {
  return (
    <svg {...baseProps(size, props)}>
      <g stroke={PRIMARY} fill="none" strokeLinejoin="round" strokeLinecap="round">
        <path d="M1.5 2V13C1.5 13.2761 1.72386 13.5 2 13.5H13C13.2761 13.5 13.5 13.2761 13.5 13V2C13.5 1.72386 13.2761 1.5 13 1.5H2C1.72386 1.5 1.5 1.72386 1.5 2Z" />
        <path d="M7.5 1.5V13.5" />
        <path d="M1.5 7.5H13.5" />
      </g>
    </svg>
  );
}

/** Picture — frame with sun and orange mountain inside */
export function PicturesIcon({ size = 16, ...props }: IconProps) {
  return (
    <svg {...baseProps(size, props)}>
      <g stroke={PRIMARY} fill="none" strokeLinejoin="round">
        <path d="M4.5 14.5H2C1.72386 14.5 1.5 14.2761 1.5 14V2C1.5 1.72386 1.72386 1.5 2 1.5H14C14.2761 1.5 14.5 1.72386 14.5 2V12.3662" />
      </g>
      <g stroke={ACCENT_ORANGE} fill="none" strokeLinejoin="round">
        <path d="M6.5 6C6.5 6.82843 5.82843 7.5 5 7.5C4.17157 7.5 3.5 6.82843 3.5 6C3.5 5.17157 4.17157 4.5 5 4.5C5.82843 4.5 6.5 5.17157 6.5 6Z" />
        <path d="M10.1464 8.85348L4.5 14.4999H14C14.2761 14.4999 14.5 14.2761 14.5 13.9999V12.4999L10.8536 8.85348C10.6583 8.65822 10.3417 8.65822 10.1464 8.85348Z" />
      </g>
    </svg>
  );
}

/** Shapes — square with circle overlapping (circle is orange-filled wedge) */
export function ShapesIcon({ size = 16, ...props }: IconProps) {
  return (
    <svg {...baseProps(size, props)}>
      <g stroke={PRIMARY} fill="none" strokeLinejoin="round">
        <path d="M5.5 10.5H2C1.72386 10.5 1.5 10.2761 1.5 10V2C1.5 1.72386 1.72386 1.5 2 1.5H10C10.2761 1.5 10.5 1.72386 10.5 2V5.50006" />
        <path d="M5.5 10.5837C5.67419 13.0518 7.7316 15 10.244 15C12.8707 15 15 12.8707 15 10.244C15 7.7316 13.0518 5.67419 10.5837 5.5" />
      </g>
      <g stroke={ACCENT_ORANGE} fill="none" strokeLinejoin="round">
        <path d="M10.1667 5.48828C7.58934 5.48828 5.5 7.57762 5.5 10.1549C5.5 10.267 5.50395 10.3782 5.51172 10.4883H10.5V5.5C10.3899 5.49223 10.2787 5.48828 10.1667 5.48828Z" />
      </g>
    </svg>
  );
}

/** Text Box — bracketed corners + "A" letter inside */
export function TextBoxIcon({ size = 16, ...props }: IconProps) {
  return (
    <svg {...baseProps(size, props)}>
      <g fill={ACCENT_BLUE} stroke={ACCENT_BLUE}>
        <path d="M1 1.5C1 1.22386 1.22386 1 1.5 1H2.5C2.77614 1 3 1.22386 3 1.5V2.5C3 2.77614 2.77614 3 2.5 3H1.5C1.22386 3 1 2.77614 1 2.5V1.5Z" stroke="none" />
        <path d="M1 13.5C1 13.2239 1.22386 13 1.5 13H2.5C2.77614 13 3 13.2239 3 13.5V14.5C3 14.7761 2.77614 15 2.5 15H1.5C1.22386 15 1 14.7761 1 14.5V13.5Z" stroke="none" />
        <path d="M13 1.5C13 1.22386 13.2239 1 13.5 1H14.5C14.7761 1 15 1.22386 15 1.5V2.5C15 2.77614 14.7761 3 14.5 3H13.5C13.2239 3 13 2.77614 13 2.5V1.5Z" stroke="none" />
        <path d="M13 13.5C13 13.2239 13.2239 13 13.5 13H14.5C14.7761 13 15 13.2239 15 13.5V14.5C15 14.7761 14.7761 15 14.5 15H13.5C13.2239 15 13 14.7761 13 14.5V13.5Z" stroke="none" />
      </g>
      <g stroke={PRIMARY} fill="none" strokeWidth="1.2" strokeLinejoin="round" strokeLinecap="round">
        <path d="M6.5 8.5H9.5" />
        <path d="M5.5 10.4992L7.99082 4.72052C7.99429 4.71247 8.00571 4.71247 8.00918 4.72052L10.5 10.4992" />
      </g>
      <g stroke={PRIMARY} fill="none" strokeLinejoin="round">
        <path d="M1.5 4V12" />
        <path d="M14.5 4V12" />
        <path d="M12 2.5H4" />
        <path d="M12 13.5H4" />
      </g>
    </svg>
  );
}

/** Symbols — Ω (omega) curve */
export function SymbolsIcon({ size = 16, ...props }: IconProps) {
  return (
    <svg {...baseProps(size, props)}>
      <g stroke={PRIMARY} fill="none" strokeWidth="1.2" strokeLinejoin="round" strokeLinecap="round">
        <path d="M1.5 13.2895V14C1.5 14.2761 1.72386 14.5 2 14.5H4.92107C5.19721 14.5 5.42107 14.2761 5.42107 14V13.795C5.42107 13.5986 5.30517 13.422 5.13067 13.3319C3.11494 12.2911 1.73686 10.1881 1.73686 7.76316C1.73686 4.30411 4.54097 1.5 8.00002 1.5C11.4591 1.5 14.2632 4.30411 14.2632 7.76316C14.2632 10.1881 12.8851 12.2911 10.8694 13.3319C10.6949 13.422 10.579 13.5986 10.579 13.795V14C10.579 14.2761 10.8028 14.5 11.079 14.5H14C14.2761 14.5 14.5 14.2761 14.5 14V13.2895" />
      </g>
    </svg>
  );
}

/** Equation — fancy stylized formula */
export function EquationIcon({ size = 16, ...props }: IconProps) {
  return (
    <svg {...baseProps(size, props)}>
      <g stroke={PRIMARY} fill="none" strokeWidth="1.2" strokeLinejoin="round" strokeLinecap="round">
        <path d="M11.4207 12.1444C11.8958 12.7383 12.5967 12.4254 12.8798 12.1444C13.1628 11.8633 13.2935 12.1991 12.6484 12.4358C12.3971 12.528 11.676 12.5932 11.3093 12.0977C10.8806 11.5186 10.0755 7.39644 9.44343 6.80949C9.02553 6.42144 8.53733 6.53221 8.2006 6.7855C8.05527 6.89481 7.93922 6.82529 8.12643 6.68962C8.31364 6.55396 9.07056 6.23352 9.64155 6.95094C10.2125 7.66836 10.9456 11.5504 11.4207 12.1444Z" />
        <path d="M14.2573 7.0265C14.2573 7.0265 13.9386 6.25022 13.1446 6.61699C12.3506 6.98376 8.45212 11.9765 7.65815 12.3432C6.86418 12.71 6.5 11.99 6.5 11.99" />
        <path d="M1 12L1.98928 11.0107C1.99435 11.0056 2.00297 11.0074 2.00563 11.0141L2.98892 13.4723C2.99248 13.4812 3.00533 13.4805 3.00785 13.4712L5.89952 2.86844C5.95884 2.65091 6.15642 2.5 6.3819 2.5H15" />
      </g>
    </svg>
  );
}

/** Link — two interlocked chain links */
export function LinkIcon({ size = 16, ...props }: IconProps) {
  return (
    <svg {...baseProps(size, props)}>
      <g stroke={PRIMARY} fill="none" strokeLinejoin="round" strokeLinecap="round">
        <path d="M8.66985 3.31093L9.33972 2.64107C10.6346 1.34621 12.734 1.34621 14.0288 2.64107C15.3237 3.93593 15.3237 6.03532 14.0288 7.33018L11.3493 10.0097C10.0545 11.3045 7.95509 11.3045 6.66023 10.0097C6.0128 9.36224 5.68908 8.51367 5.68909 7.66511M10.3109 8.33498C10.3109 7.48642 9.98717 6.63786 9.33975 5.99043C8.04488 4.69557 5.9455 4.69557 4.65064 5.99043L1.97115 8.66992C0.676286 9.96478 0.676283 12.0642 1.97115 13.359C3.26601 14.6539 5.36539 14.6539 6.66025 13.359L7.33012 12.6892" />
      </g>
    </svg>
  );
}

/** Bookmark — ribbon shape */
export function BookmarkIcon({ size = 16, ...props }: IconProps) {
  return (
    <svg {...baseProps(size, props)}>
      <g stroke={PRIMARY} fill="none" strokeLinejoin="round" strokeLinecap="round">
        <path d="M2.51573 14.989L7.5 11.5L12.4843 14.989C12.4909 14.9936 12.5 14.9889 12.5 14.9808V2C12.5 1.72386 12.2761 1.5 12 1.5H3C2.72386 1.5 2.5 1.72386 2.5 2V14.9808C2.5 14.9889 2.50911 14.9936 2.51573 14.989Z" />
      </g>
    </svg>
  );
}

/** Controls (form fields) — divided square with up/down chevrons in right cell */
export function ControlsIcon({ size = 16, ...props }: IconProps) {
  return (
    <svg {...baseProps(size, props)}>
      <g stroke={PRIMARY} fill="none" strokeLinejoin="round" strokeLinecap="round">
        <path d="M14 1.5H2C1.72386 1.5 1.5 1.72386 1.5 2V14C1.5 14.2761 1.72386 14.5 2 14.5H14C14.2761 14.5 14.5 14.2761 14.5 14V2C14.5 1.72386 14.2761 1.5 14 1.5Z" />
        <path d="M1.5 4.5H14.5" />
        <path d="M7.5 4.5V14.5" />
        <path d="M12.5 8L11.0071 6.50707C11.0032 6.50317 10.9968 6.50317 10.9929 6.50707L9.5 8" />
        <path d="M12.5 11L11.0071 12.4927C11.0032 12.4966 10.9968 12.4966 10.9929 12.4927L9.5 11" />
      </g>
    </svg>
  );
}

/** Date — calendar with header tabs */
export function DateIcon({ size = 16, ...props }: IconProps) {
  return (
    <svg {...baseProps(size, props)}>
      <g stroke={PRIMARY} fill="none" strokeLinejoin="round" strokeLinecap="round">
        <path d="M1.5 3C1.5 2.72386 1.72386 2.5 2 2.5H14C14.2761 2.5 14.5 2.72386 14.5 3V13C14.5 13.2761 14.2761 13.5 14 13.5H2C1.72386 13.5 1.5 13.2761 1.5 13V3Z" />
        <path d="M11.5 1.5V3.5" />
        <path d="M4.5 1.5V3.5" />
        <path d="M4.5 5.5H11.5" />
      </g>
    </svg>
  );
}

/** Table of Contents — 3 short lines + 3 blue index ticks on right */
export function TableOfContentsIcon({ size = 16, ...props }: IconProps) {
  return (
    <svg {...baseProps(size, props)}>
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
}

/** Dividers — top and bottom rows of short dashes + middle solid line */
export function DividersIcon({ size = 16, ...props }: IconProps) {
  return (
    <svg {...baseProps(size, props)}>
      <g stroke={PRIMARY} fill="none" strokeLinejoin="round" strokeLinecap="round">
        <path d="M1.5 7.5H14.5" />
        <path d="M1.5 2.5H4.5" />
        <path d="M6.5 2.5H9.5" />
        <path d="M11.5 2.5H14.5" />
        <path d="M1.5 12.5H4.5" />
        <path d="M6.5 12.5H9.5" />
        <path d="M11.5 12.5H14.5" />
      </g>
    </svg>
  );
}

/** Footnotes & Endnotes — "Sf" letters with a blue "1" superscript */
export function FootnotesIcon({ size = 16, ...props }: IconProps) {
  return (
    <svg {...baseProps(size, props)}>
      <g stroke={PRIMARY} fill="none" strokeWidth="1.2" strokeLinejoin="round" strokeLinecap="round">
        <path d="M2.3985 6.79165C3.5952 5.94335 4.98188 5.94606 5.66269 6.44266C6.38697 6.97096 6.50161 7.79425 6.50161 8.85066C6.50161 9.69579 6.50161 11.4642 6.50161 12.4999" />
        <path d="M6.46118 8.80017C5.07382 9.15475 2.50899 8.8665 2.03743 10.3648C1.63808 11.6337 2.69028 12.5175 3.56344 12.5175C4.42109 12.5175 5.73662 11.9582 6.48071 9.94476" />
        <path d="M8.5 3.50012V12.5001" />
        <path d="M13.7002 9.30022C13.7002 11.1972 12.6255 12.5002 11.1886 12.5002C9.62487 12.5002 8.7002 11.117 8.7002 9.30022C8.7002 7.44237 9.6951 6.10022 11.1886 6.10022C12.6066 6.10022 13.7002 7.35131 13.7002 9.30022Z" />
      </g>
      <g stroke={ACCENT_BLUE} fill="none" strokeWidth="1.2" strokeLinejoin="round" strokeLinecap="round">
        <path d="M13.5 2.5L14.5 1.5V5.5" />
      </g>
    </svg>
  );
}

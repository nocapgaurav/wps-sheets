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
 * Pixel-perfect WPS icons. Each path below is lifted verbatim
 * from the reference HTML (kd-icon-* classes), so the rendered
 * icons match the reference 1:1. The two-tone icons get their
 * accent path stroked in the reference accent color
 * (#1F69E0 blue, #E1691C orange, #65AB48 green).
 * ──────────────────────────────────────────────────────────── */

const PRIMARY = "#333333";
const ACCENT_BLUE = "#1F69E0";
const ACCENT_ORANGE = "#E1691C";
const ACCENT_GREEN = "#65AB48";

/** kd-icon-brush — format painter (basket-like silhouette + orange band) */
export function FormatPainterIcon({ size = 16, ...props }: IconProps) {
  return (
    <svg {...baseProps(size, props)}>
      <path
        d="M2.5 7.5H13.5"
        stroke={ACCENT_ORANGE}
        strokeLinejoin="round"
        fill="none"
      />
      <g stroke={PRIMARY} strokeLinejoin="round" fill="none">
        <path d="M9.5 11C9.5 11.6667 9.3 13.3 8.5 14.5" strokeLinecap="round" />
        <path d="M14.5 6V7.00002C14.5 7.27615 14.2762 7.50001 14 7.50002L13.5 7.50003V11.3436C13.5 12.4237 13.1803 13.4796 12.5812 14.3782C12.5305 14.4543 12.4451 14.5 12.3536 14.5H1.77781C1.64474 14.5 1.55376 14.3656 1.60317 14.2421C2.19562 12.761 2.5 11.1804 2.5 9.58525V7.5H2C1.72386 7.5 1.5 7.27614 1.5 7V6C1.5 5.17157 2.17157 4.5 3 4.5H6.5V4L6.29057 3.37171C5.90164 2.20492 6.7701 1 8 1C9.2299 1 10.0984 2.20492 9.70943 3.37171L9.5 4V4.5H13C13.8284 4.5 14.5 5.17157 14.5 6Z" />
      </g>
    </svg>
  );
}

/** kd-icon-eraser — rhombus pencil/eraser */
export function EraserIcon({ size = 16, ...props }: IconProps) {
  return (
    <svg {...baseProps(size, props)}>
      <g stroke={PRIMARY} fill="none" strokeLinejoin="round">
        <path d="M4 6.99997L9.5 12.5M5.70711 14.5H7.29289C7.4255 14.5 7.55268 14.4473 7.64645 14.3535L14.6464 7.35352C14.8417 7.15826 14.8417 6.84168 14.6464 6.64642L9.85355 1.85352C9.65829 1.65826 9.34171 1.65826 9.14645 1.85352L1.35355 9.64642C1.15829 9.84168 1.15829 10.1583 1.35355 10.3535L5.35355 14.3535C5.44732 14.4473 5.5745 14.5 5.70711 14.5Z" />
        <path d="M7.5 14.5H14" strokeLinecap="round" />
      </g>
    </svg>
  );
}

/** kd-icon-strikethrough — S letter with strike line */
export function StrikeV2Icon({ size = 16, ...props }: IconProps) {
  return (
    <svg {...baseProps(size, props)}>
      <g stroke={PRIMARY} fill="none">
        <path d="M1 9.40039H15" strokeLinecap="round" strokeLinejoin="round" />
        <g strokeWidth="1.2">
          <path d="M2.3985 6.79177C3.5952 5.94347 4.98188 5.94618 5.66269 6.44278C6.38697 6.97109 6.50161 7.79437 6.50161 8.85078C6.50161 9.69591 6.50161 11.4643 6.50161 12.5" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M6.46021 9.00684C5.07284 9.36141 2.50801 9.07317 2.03645 10.5715C1.6371 11.8403 2.68931 12.7242 3.56247 12.7242C4.42012 12.7242 5.73564 12.1649 6.47974 10.1514" strokeLinejoin="round" />
          <path d="M8.5 3.5V12.5" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M13.4992 9.6C13.4992 11.4377 12.4675 12.7 11.0881 12.7C9.58691 12.7 8.69922 11.36 8.69922 9.6C8.69922 7.80021 9.65433 6.5 11.0881 6.5C12.4494 6.5 13.4992 7.71199 13.4992 9.6Z" strokeLinecap="round" strokeLinejoin="round" />
        </g>
      </g>
    </svg>
  );
}

/** kd-icon-font_attribute — superscript A' with blue tick marks */
export function SuperscriptIcon({ size = 16, ...props }: IconProps) {
  return (
    <svg {...baseProps(size, props)}>
      <g stroke={ACCENT_BLUE} fill="none" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M13.9949 1.5L13.9049 1.69802M13.0362 3.60912L11.7695 6.3959" />
      </g>
      <g stroke={PRIMARY} fill="none" strokeWidth="1.2">
        <path d="M3.80078 9.59961H10.2" strokeLinejoin="round" />
        <path d="M2 13.5L6.99083 2.02109C6.99432 2.01308 7.00569 2.01308 7.00917 2.02109L12 13.5" strokeLinecap="round" strokeLinejoin="round" />
      </g>
    </svg>
  );
}

/** kd-icon-color_marker — highlighter pen with yellow underbar */
export function HighlightTextIcon({ size = 16, ...props }: IconProps) {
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

/** kd-icon-color_font — A triangle with blue underbar */
export function FontColorAIcon({ size = 16, ...props }: IconProps) {
  return (
    <svg {...baseProps(size, props)}>
      <g stroke={PRIMARY} fill="none" strokeWidth="1.2">
        <path d="M5.5 6.59998H10.5" strokeLinejoin="round" />
        <path d="M4 9.5L8 1L12 9.5" strokeLinecap="round" strokeLinejoin="round" />
      </g>
      <path
        d="M0 13.5001C0 12.1194 1.11929 11.0001 2.5 11.0001H13.5C14.8807 11.0001 16 12.1194 16 13.5001C16 14.8808 14.8807 16.0001 13.5 16.0001H2.5C1.11929 16.0001 0 14.8808 0 13.5001Z"
        fill="#417FF9"
      />
      <path
        opacity="0.5"
        d="M13.5 11C14.8807 11 16 12.1193 16 13.5C16 14.8807 14.8807 16 13.5 16H2.5C1.11929 16 0 14.8807 0 13.5C0 12.1193 1.11929 11 2.5 11H13.5ZM2.5 12C1.67157 12 1 12.6716 1 13.5C1 14.3284 1.67157 15 2.5 15H13.5C14.3284 15 15 14.3284 15 13.5C15 12.6716 14.3284 12 13.5 12H2.5Z"
        fill={PRIMARY}
      />
    </svg>
  );
}

/** kd-icon-tick_box — square with checkmark inside (task list) */
export function TaskCheckIcon({ size = 16, ...props }: IconProps) {
  return (
    <svg {...baseProps(size, props)}>
      <g stroke={PRIMARY} fill="none">
        <path d="M1.5 2C1.5 1.72386 1.72386 1.5 2 1.5H14C14.2761 1.5 14.5 1.72386 14.5 2V14C14.5 14.2761 14.2761 14.5 14 14.5H2C1.72386 14.5 1.5 14.2761 1.5 14V2Z" strokeLinejoin="round" />
        <path d="M4.5 7.5L6.99293 9.99293C6.99683 9.99683 7.00317 9.99683 7.00707 9.99293L11.5 5.5" strokeLinecap="round" strokeLinejoin="round" />
      </g>
    </svg>
  );
}

/** kd-icon-line_spacing — vertical double arrow (blue) + 3 lines */
export function LineHeightIcon({ size = 16, ...props }: IconProps) {
  return (
    <svg {...baseProps(size, props)}>
      <path
        d="M3.5 1.5V13.5M3.5 1.5L1.5 3.5M3.5 1.5L5.5 3.5M3.5 13.5L1.5 11.5M3.5 13.5L5.5 11.5"
        stroke={ACCENT_BLUE}
        fill="none"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <g stroke={PRIMARY} fill="none" strokeLinecap="round" strokeLinejoin="round">
        <path d="M8.5 2.5H14.5" />
        <path d="M8.5 7.5H14.5" />
        <path d="M8.5 12.5H14.5" />
      </g>
    </svg>
  );
}

/** kd-icon-align_distributed — vertical bars on edges with inward arrows on top */
export function AlignDistributedIcon({ size = 16, ...props }: IconProps) {
  return (
    <svg {...baseProps(size, props)}>
      <g stroke={ACCENT_BLUE} fill="none" strokeLinecap="round" strokeLinejoin="round">
        <path d="M6.5 1.5L4.50707 3.49293C4.50317 3.49683 4.50317 3.50317 4.50707 3.50707L6.5 5.5" />
        <path d="M9.5 1.5L11.4929 3.49293C11.4968 3.49683 11.4968 3.50317 11.4929 3.50707L9.5 5.5" />
      </g>
      <g stroke={PRIMARY} fill="none" strokeLinecap="round" strokeLinejoin="round">
        <path d="M1.5 1.5V13.5" />
        <path d="M4.5 8.5H11.5" />
        <path d="M4.5 12.5H11.5" />
        <path d="M14.5 1.5V13.5" />
      </g>
    </svg>
  );
}

/** kd-icon-indent_decrease — blue ← inside + parallel lines */
export function IndentDecreaseBlue({ size = 16, ...props }: IconProps) {
  return (
    <svg {...baseProps(size, props)}>
      <path
        d="M7.5 7.5H1.5M1.5 7.5L3.5 5.5M1.5 7.5L3.5 9.5"
        stroke={ACCENT_BLUE}
        fill="none"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <g stroke={PRIMARY} fill="none" strokeLinecap="round" strokeLinejoin="round">
        <path d="M1.5 1.5H13.5" />
        <path d="M1.5 13.5H13.5" />
        <path d="M10.5 5.5H13.5" />
        <path d="M10.5 9.5L13.5 9.5" />
      </g>
    </svg>
  );
}

/** kd-icon-indent_increase — blue → inside + parallel lines */
export function IndentIncreaseBlue({ size = 16, ...props }: IconProps) {
  return (
    <svg {...baseProps(size, props)}>
      <path
        d="M1.5 7.5H7.5M7.5 7.5L5.5 5.5M7.5 7.5L5.5 9.5"
        stroke={ACCENT_BLUE}
        fill="none"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <g stroke={PRIMARY} fill="none" strokeLinecap="round" strokeLinejoin="round">
        <path d="M1.5 1.5H13.5" />
        <path d="M1.5 13.5H13.5" />
        <path d="M10.5 5.5H13.5" />
        <path d="M10.5 9.5L13.5 9.5" />
      </g>
    </svg>
  );
}

/** kd-icon-magnifier — circle outline + diagonal tail */
export function MagnifierIcon({ size = 16, ...props }: IconProps) {
  return (
    <svg {...baseProps(size, props)}>
      <g stroke={PRIMARY} fill="none">
        <path d="M13 7C13 10.3137 10.3137 13 7 13C3.68629 13 1 10.3137 1 7C1 3.68629 3.68629 1 7 1C10.3137 1 13 3.68629 13 7Z" strokeLinejoin="round" />
        <path d="M11.5 11.5L15 15" strokeLinecap="round" strokeLinejoin="round" />
      </g>
    </svg>
  );
}

/** kd-icon-print — printer (top tray + body + paper feed) */
export function PrinterIcon({ size = 16, ...props }: IconProps) {
  return (
    <svg {...baseProps(size, props)}>
      <g stroke={PRIMARY} fill="none" strokeLinejoin="round">
        <path d="M3.5 9V14C3.5 14.2761 3.72386 14.5 4 14.5H12C12.2761 14.5 12.5 14.2761 12.5 14V9C12.5 8.72386 12.2761 8.5 12 8.5H4C3.72386 8.5 3.5 8.72386 3.5 9Z" />
        <path d="M3.5 10.5H2C1.72386 10.5 1.5 10.2761 1.5 10V6C1.5 5.17157 2.17157 4.5 3 4.5H13C13.8284 4.5 14.5 5.17157 14.5 6V10C14.5 10.2761 14.2761 10.5 14 10.5H12.5" />
        <path d="M3.5 4.5V2C3.5 1.72386 3.72386 1.5 4 1.5H12C12.2761 1.5 12.5 1.72386 12.5 2V4.5" />
        <path d="M12.5 6.5H10.5" strokeLinecap="round" />
      </g>
    </svg>
  );
}

/** kd-icon-insert_normal — green circle with white plus */
export function GreenInsertIcon({ size = 16, ...props }: IconProps) {
  return (
    <svg {...baseProps(size, props)}>
      <circle cx="8" cy="8" r="8" fill={ACCENT_GREEN} />
      <path
        d="M8.75 4.8033C8.75 4.3595 8.39023 3.99973 7.94643 3.99973C7.50263 3.99973 7.14286 4.3595 7.14286 4.8033V7.14258H4.80357C4.35977 7.14258 4 7.50235 4 7.94615C4 8.38995 4.35977 8.74972 4.80357 8.74972H7.14286V11.089C7.14286 11.5328 7.50263 11.8926 7.94643 11.8926C8.39023 11.8926 8.75 11.5328 8.75 11.089V8.74972H11.0893C11.5331 8.74972 11.8929 8.38995 11.8929 7.94615C11.8929 7.50235 11.5331 7.14258 11.0893 7.14258H8.75V4.8033Z"
        fill="#FFFFFF"
      />
    </svg>
  );
}

/** kd-icon-wrench — magic wand / smart helper */
export function MagicWandIcon({ size = 16, ...props }: IconProps) {
  return (
    <svg {...baseProps(size, props)}>
      <path
        d="M4.00059 6.99967L1.67158 4.67065C0.917808 6.24764 1.1939 8.1939 2.49999 9.50042C3.98674 10.9876 6.30277 11.1405 7.95994 9.95887L11.5013 13.5002C12.0536 14.0525 12.949 14.0525 13.5013 13.5002C14.0536 12.9479 14.0536 12.0525 13.5013 11.5002L9.95965 7.95858C11.1406 6.30131 10.9872 3.98572 9.49999 2.49945C8.19383 1.19413 6.24853 0.918033 4.67198 1.67106L7.00059 3.99967L6.5006 6.49967L4.00059 6.99967Z"
        stroke={PRIMARY}
        fill="none"
        strokeLinejoin="round"
      />
    </svg>
  );
}

/** kd-icon-list_unordered — 3 dots + 3 lines */
export function BulletListV2Icon({ size = 16, ...props }: IconProps) {
  return (
    <svg {...baseProps(size, props)}>
      <g fill={PRIMARY}>
        <path d="M3.79727 2.50068C3.79727 3.21865 3.21524 3.80068 2.49727 3.80068C1.7793 3.80068 1.19727 3.21865 1.19727 2.50068C1.19727 1.78271 1.7793 1.20068 2.49727 1.20068C3.21524 1.20068 3.79727 1.78271 3.79727 2.50068Z" />
        <path d="M3.79922 7.5002C3.79922 8.21817 3.21719 8.8002 2.49922 8.8002C1.78125 8.8002 1.19922 8.21817 1.19922 7.5002C1.19922 6.78223 1.78125 6.2002 2.49922 6.2002C3.21719 6.2002 3.79922 6.78223 3.79922 7.5002Z" />
        <path d="M3.79922 12.5002C3.79922 13.2182 3.21719 13.8002 2.49922 13.8002C1.78125 13.8002 1.19922 13.2182 1.19922 12.5002C1.19922 11.7822 1.78125 11.2002 2.49922 11.2002C3.21719 11.2002 3.79922 11.7822 3.79922 12.5002Z" />
      </g>
      <g stroke={PRIMARY} fill="none" strokeLinecap="round" strokeLinejoin="round">
        <path d="M6.5 2.5H14.5" />
        <path d="M6.5 7.5H14.5" />
        <path d="M6.5 12.5H14.5" />
      </g>
    </svg>
  );
}

/** kd-icon-list_ordered_number — "1" "2" + 3 lines */
export function NumberedListV2Icon({ size = 16, ...props }: IconProps) {
  return (
    <svg {...baseProps(size, props)}>
      <g stroke={PRIMARY} fill="none" strokeLinecap="round" strokeLinejoin="round">
        <path d="M7.5 2.5L14.5 2.5" />
        <path d="M7.5 7.5L14.5 7.5" />
        <path d="M7.5 12.5H14.5" />
        <path d="M2 2.5L3.5 1.5V5.5" />
        <path d="M4.75 13.5006H2C2.43805 12.3694 3.3549 12.3459 4.08333 11.7499C5 10.9998 4.5 9.50016 3.37642 9.5C2.73459 9.49991 2.16786 9.91443 2 10.4999" />
      </g>
    </svg>
  );
}

/** kd-icon-align_both_side — Justify (3 full lines) */
export function AlignJustifyV2Icon({ size = 16, ...props }: IconProps) {
  return (
    <svg {...baseProps(size, props)}>
      <g stroke={PRIMARY} fill="none" strokeLinecap="round" strokeLinejoin="round">
        <path d="M1.5 2.5H14.5" />
        <path d="M1.5 7.5H14.5" />
        <path d="M1.5 12.5H14.5" />
      </g>
    </svg>
  );
}

/** kd-icon-align_left — 3 lines (middle is short, left-aligned) */
export function AlignLeftV2Icon({ size = 16, ...props }: IconProps) {
  return (
    <svg {...baseProps(size, props)}>
      <g stroke={PRIMARY} fill="none" strokeLinecap="round" strokeLinejoin="round">
        <path d="M1.5 2.5H13.5" />
        <path d="M1.5 7.5H7.5" />
        <path d="M1.5 12.5H13.5" />
      </g>
    </svg>
  );
}

/** kd-icon-align_center — 3 lines (middle short, centered) */
export function AlignCenterV2Icon({ size = 16, ...props }: IconProps) {
  return (
    <svg {...baseProps(size, props)}>
      <g stroke={PRIMARY} fill="none" strokeLinecap="round" strokeLinejoin="round">
        <path d="M1.5 2.5H13.5" />
        <path d="M4.5 7.5H10.5" />
        <path d="M1.5 12.5H13.5" />
      </g>
    </svg>
  );
}

/** kd-icon-align_right — 3 lines (middle short, right-aligned) */
export function AlignRightV2Icon({ size = 16, ...props }: IconProps) {
  return (
    <svg {...baseProps(size, props)}>
      <g stroke={PRIMARY} fill="none" strokeLinecap="round" strokeLinejoin="round">
        <path d="M1.5 2.5H13.5" />
        <path d="M7.5 7.5H13.5" />
        <path d="M1.5 12.5H13.5" />
      </g>
    </svg>
  );
}

/** kd-icon-arrow_up_s — up chevron for collapse */
export function ChevronUpThinIcon({ size = 16, ...props }: IconProps) {
  return (
    <svg {...baseProps(size, props)}>
      <path
        d="M12 9.5L8.00718 6H7.99262L4 9.5"
        stroke={PRIMARY}
        strokeWidth="1.2"
        strokeLinecap="round"
        strokeLinejoin="round"
        fill="none"
      />
    </svg>
  );
}

/** Legacy alias — keeps backwards compat with anything still importing it */
export const ParagraphSpacingIcon = LineHeightIcon;

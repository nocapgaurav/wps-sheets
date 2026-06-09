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

// Title bar icons

export function HouseIcon({ size = 16, ...props }: IconProps) {
  return (
    <svg {...baseProps(size, props)}>
      <path
        d="M0.520525 7.48241L7.49349 1.50558C7.49724 1.50237 7.50276 1.50237 7.50651 1.50558L14.4795 7.48241C14.4865 7.48845 14.4823 7.5 14.473 7.5H13C12.7239 7.5 12.5 7.72386 12.5 8V13.49C12.5 13.4955 12.4955 13.5 12.49 13.5H8.51C8.50448 13.5 8.5 13.4955 8.5 13.49V9.51C8.5 9.50448 8.49552 9.5 8.49 9.5H6.51C6.50448 9.5 6.5 9.50448 6.5 9.51V13.49C6.5 13.4955 6.49552 13.5 6.49 13.5H2.51C2.50448 13.5 2.5 13.4955 2.5 13.49V8C2.5 7.72386 2.27614 7.5 2 7.5H0.527033C0.517749 7.5 0.513476 7.48845 0.520525 7.48241Z"
        stroke="currentColor"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function PlusIcon({ size = 16, ...props }: IconProps) {
  return (
    <svg {...baseProps(size, props)}>
      <path d="M2 8H14M8 2V14" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function HamburgerIcon({ size = 16, ...props }: IconProps) {
  return (
    <svg {...baseProps(size, props)}>
      <path d="M3 2.5H13" stroke="currentColor" strokeLinecap="round" />
      <path d="M3 7.5H13" stroke="currentColor" strokeLinecap="round" />
      <path d="M3 12.5H13" stroke="currentColor" strokeLinecap="round" />
    </svg>
  );
}

export function StarIcon({ size = 12, filled = false, ...props }: IconProps & { filled?: boolean }) {
  return (
    <svg {...baseProps(size, props)}>
      <path
        d="M5.5 5.5L7.99126 1.01573C7.99507 1.00888 8.00493 1.00888 8.00874 1.01573L10.5 5.5L14.9822 6.49605C14.9899 6.49776 14.9927 6.5073 14.9871 6.51288L11.5 10L12.4957 14.4806C12.4975 14.4887 12.4894 14.4953 12.4819 14.4919L8 12.5L3.51813 14.4919C3.51062 14.4953 3.50252 14.4887 3.5043 14.4806L4.5 10L1.01288 6.51288C1.0073 6.5073 1.01008 6.49776 1.01778 6.49605L5.5 5.5Z"
        stroke="currentColor"
        fill={filled ? "currentColor" : "none"}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function ChevronDownIcon({ size = 12, ...props }: IconProps) {
  return (
    <svg {...baseProps(size, props)}>
      <path
        d="M12 6.5L8.00718 10H7.99262L4 6.5"
        stroke="currentColor"
        strokeWidth="1.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function ChevronLeftIcon({ size = 16, ...props }: IconProps) {
  return (
    <svg {...baseProps(size, props)}>
      <path
        d="M9.97612 4.60262C10.4224 4.32371 11 4.64617 11 5.17425L11 10.8261C11 11.346 10.4377 11.6694 9.99104 11.4068C8.29358 10.4089 7.03806 9.67075 5.33181 8.66766C4.89652 8.41176 4.88772 7.78244 5.31598 7.51481L9.97612 4.60262Z"
        fill="currentColor"
      />
    </svg>
  );
}

export function ChevronRightIcon({ size = 16, ...props }: IconProps) {
  return (
    <svg {...baseProps(size, props)}>
      <path
        d="M6.02388 11.3974C5.57757 11.6763 5 11.3538 5 10.8257L5 5.1739C5 4.65395 5.5623 4.33063 6.00896 4.59322C7.70642 5.59114 8.96194 6.32925 10.6682 7.33234C11.1035 7.58824 11.1123 8.21756 10.684 8.48519L6.02388 11.3974Z"
        fill="currentColor"
      />
    </svg>
  );
}

export function HistoryIcon({ size = 16, ...props }: IconProps) {
  return (
    <svg {...baseProps(size, props)}>
      <g stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" fill="none">
        <path d="M12 6v.075a3.751 3.751 0 01-.75 7.425h-6.5A3.75 3.75 0 014 6.075V6a4 4 0 118 0z" />
        <path d="M5 9l1.788 1.788a.3.3 0 00.424 0L10.5 7.5" stroke="#20804E" />
      </g>
    </svg>
  );
}

export function ShareIcon({ size = 12, ...props }: IconProps) {
  return (
    <svg {...baseProps(size, props)}>
      <g stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" fill="none">
        <path d="M2.5 7.4995C3.66667 5.83283 7.7 2.6995 14.5 3.4995" />
        <path d="M1.5 9.5V13C1.5 13.2761 1.72386 13.5 2 13.5H14C14.2761 13.5 14.5 13.2761 14.5 13V9.5" />
        <path d="M12 6L14.4929 3.50703C14.4968 3.50313 14.4968 3.4968 14.4929 3.49289L12 1" />
      </g>
    </svg>
  );
}

export function EditPenIcon({ size = 16, ...props }: IconProps) {
  return (
    <svg {...baseProps(size, props)}>
      <g stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" fill="none">
        <path d="M9 4L12 7" />
        <path d="M11.1467 1.8344L2.71713 9.8132C2.63804 9.88806 2.58555 9.9867 2.56765 10.0941L2.06905 13.0857C2.03521 13.2888 2.21124 13.4648 2.41429 13.431L5.42155 12.9297C5.51926 12.9135 5.60994 12.8685 5.68207 12.8006L14.1248 4.85323C14.3301 4.65989 14.335 4.33505 14.1356 4.1356L11.844 1.84397C11.6525 1.65249 11.3434 1.64825 11.1467 1.8344Z" />
      </g>
    </svg>
  );
}

// Outline sidebar

export function CloseIcon({ size = 16, ...props }: IconProps) {
  return (
    <svg {...baseProps(size, props)}>
      <g stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" fill="none">
        <path d="M3.5 3.5L12.5 12.5" />
        <path d="M3.5 12.5L12.5 3.5" />
      </g>
    </svg>
  );
}

// Status bar

export function CheckCircleIcon({ size = 16, ...props }: IconProps) {
  return (
    <svg {...baseProps(size, props)}>
      <circle cx="11.5" cy="11.5" r="4" fill="#20804E" />
      <path
        d="M9.7002 11.5L10.9931 12.793C10.997 12.7969 11.0034 12.7969 11.0073 12.793L13.5002 10.3001"
        stroke="#FFFFFF"
        strokeLinecap="round"
        strokeLinejoin="round"
        fill="none"
      />
      <g stroke="currentColor" fill="none" strokeLinejoin="round">
        <path d="M14.4236 6.99997C13.9425 3.88488 11.2498 1.49997 8 1.49997C4.41015 1.49997 1.5 4.41012 1.5 7.99997C1.5 11.2078 3.82369 13.8729 6.87965 14.4038" />
        <path d="M7.04333 14.1625C5.85556 13.2972 5 10.8651 5 7.99997C5 4.41012 6.34315 1.49997 8 1.49997C9.44445 1.49997 10.6505 3.71181 10.9359 6.65758" />
        <path d="M2 10.5H6" />
        <path d="M2 5.49997H14" />
      </g>
    </svg>
  );
}

export function EyeIcon({ size = 16, ...props }: IconProps) {
  return (
    <svg {...baseProps(size, props)}>
      <g stroke="currentColor" fill="none" strokeLinecap="round" strokeLinejoin="round">
        <path d="M1 7.99612C3.69231 1.53464 12.3077 1.53461 14.9998 7.99614" />
        <path d="M1 7.99612C3.69231 14.4577 12.3077 14.4577 15 7.99613" />
        <path d="M10.1534 7.99616C10.1534 9.18569 9.18909 10.15 7.99955 10.15C6.81001 10.15 5.8457 9.18569 5.8457 7.99616C5.8457 6.80663 6.81001 5.84232 7.99955 5.84232C9.18909 5.84232 10.1534 6.80663 10.1534 7.99616Z" />
      </g>
    </svg>
  );
}

export function MinusIcon({ size = 16, ...props }: IconProps) {
  return (
    <svg {...baseProps(size, props)}>
      <path d="M2 8H14" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function FitWidthIcon({ size = 16, ...props }: IconProps) {
  return (
    <svg {...baseProps(size, props)}>
      <g stroke="currentColor" fill="none" strokeLinecap="round" strokeLinejoin="round">
        <path d="M1.5 4.5V2C1.5 1.72386 1.72386 1.5 2 1.5H4.5" />
        <path d="M11.5 1.5H14C14.2761 1.5 14.5 1.72386 14.5 2V4.5" />
        <path d="M1.5 11.5V14C1.5 14.2761 1.72386 14.5 2 14.5H4.5" />
        <path d="M14.5 11.5V14C14.5 14.2761 14.2761 14.5 14 14.5H11.5" />
        <path d="M11 4.5H5C4.72386 4.5 4.5 4.72386 4.5 5V11C4.5 11.2761 4.72386 11.5 5 11.5H11C11.2761 11.5 11.5 11.2761 11.5 11V5C11.5 4.72386 11.2761 4.5 11 4.5Z" />
      </g>
    </svg>
  );
}

export function FullscreenIcon({ size = 16, ...props }: IconProps) {
  return (
    <svg {...baseProps(size, props)}>
      <g stroke="currentColor" fill="none" strokeLinecap="round" strokeLinejoin="round">
        <path d="M10.5 1.5H14.49C14.4955 1.5 14.5 1.50448 14.5 1.51V5.5" stroke="#1F69E0" />
        <path d="M1.5 10.5V14.49C1.5 14.4955 1.50448 14.5 1.51 14.5H5.5" stroke="#1F69E0" />
        <path d="M14 2L10.5 5.5" stroke="#1F69E0" />
        <path d="M2 14L5.5 10.5" stroke="#1F69E0" />
        <path d="M5.5 1.5H2C1.72386 1.5 1.5 1.72386 1.5 2V5.5" />
        <path d="M14.5 10.5V14C14.5 14.2761 14.2761 14.5 14 14.5H10.5" />
      </g>
    </svg>
  );
}

export function PaginatedIcon({ size = 16, ...props }: IconProps) {
  return (
    <svg {...baseProps(size, props)}>
      <g stroke="currentColor" fill="none" strokeLinecap="round" strokeLinejoin="round">
        <path d="M12.5 2.5H14.5" stroke="#1F69E0" />
        <path d="M12.5 7.5H14.5" stroke="#1F69E0" />
        <path d="M12.5 12.5H14.5" stroke="#1F69E0" />
        <path d="M1.5 2.5H9.5" />
        <path d="M1.5 7.5H6.5" />
        <path d="M1.5 12.5H9.5" />
      </g>
    </svg>
  );
}

export function VerticalRulerIcon({ size = 16, ...props }: IconProps) {
  return (
    <svg {...baseProps(size, props)}>
      <g stroke="currentColor" fill="currentColor" strokeLinecap="round" strokeLinejoin="round">
        <path d="M2.5 1.5V13.5" fill="none" />
        <path d="M13.5 1.5V13.5" fill="none" />
        <path d="M9.43944 2H6.56056C6.32095 2 6.17803 2.26704 6.31094 2.46641L7.75038 4.62558C7.86913 4.8037 8.13087 4.8037 8.24961 4.62558L9.68906 2.46641C9.82197 2.26704 9.67905 2 9.43944 2Z" />
        <path d="M9.43944 14H6.56056C6.32095 14 6.17803 13.733 6.31094 13.5336L7.75038 11.3744C7.86913 11.1963 8.13087 11.1963 8.24961 11.3744L9.68906 13.5336C9.82197 13.733 9.67905 14 9.43944 14Z" />
        <path d="M2.5 7.5H13.5" fill="none" />
      </g>
    </svg>
  );
}

// Ribbon — Home

export function UndoIcon({ size = 16, ...props }: IconProps) {
  return (
    <svg {...baseProps(size, props)}>
      <g stroke="currentColor" strokeWidth="1.2" fill="none" strokeLinecap="round" strokeLinejoin="round">
        <path d="M2.5 2.52246V6.10206C2.5 6.10934 2.5059 6.11523 2.51317 6.11523H6.09277" />
        <path d="M2.92578 5.68784L5.9162 2.69742C7.59427 1.01935 10.2945 0.955099 12.0505 2.55145C13.9287 4.25896 13.9985 7.18986 12.2035 8.98478L6.51855 14.6698" />
      </g>
    </svg>
  );
}

export function RedoIcon({ size = 16, ...props }: IconProps) {
  return (
    <svg {...baseProps(size, props)}>
      <g stroke="currentColor" strokeWidth="1.2" fill="none" strokeLinecap="round" strokeLinejoin="round">
        <path d="M13.5 2.52197V6.10038C13.5 6.10765 13.4941 6.11355 13.4868 6.11355H9.90842" />
        <path d="M13.0686 5.68592L10.0792 2.6965C8.40166 1.01899 5.70236 0.954758 3.94695 2.55058C2.06932 4.25752 1.9996 7.18745 3.79392 8.98176L9.47702 14.6649" />
      </g>
    </svg>
  );
}

export function FontIncreaseIcon({ size = 16, ...props }: IconProps) {
  return (
    <svg {...baseProps(size, props)}>
      <g stroke="currentColor" strokeWidth="1.2" fill="none" strokeLinecap="round" strokeLinejoin="round">
        <path d="M10 3.5H15" stroke="#1F69E0" />
        <path d="M12.5 1V6" stroke="#1F69E0" />
        <path d="M3.80078 9.59961H10.2" />
        <path d="M2 13.5L6.99083 2.02109C6.99432 2.01308 7.00569 2.01308 7.00917 2.02109L12 13.5" />
      </g>
    </svg>
  );
}

export function FontDecreaseIcon({ size = 16, ...props }: IconProps) {
  return (
    <svg {...baseProps(size, props)}>
      <g stroke="currentColor" strokeWidth="1.2" fill="none" strokeLinecap="round" strokeLinejoin="round">
        <path d="M10 3.5H15" stroke="#1F69E0" />
        <path d="M3.80078 9.59961H10.2" />
        <path d="M2 13.5L6.99083 2.02109C6.99432 2.01308 7.00569 2.01308 7.00917 2.02109L12 13.5" />
      </g>
    </svg>
  );
}

export function BoldIcon({ size = 16, ...props }: IconProps) {
  return (
    <svg {...baseProps(size, props)}>
      <path
        fillRule="evenodd"
        clipRule="evenodd"
        d="M8.24707 1.98926C9.1963 1.98926 9.90333 2.0305 10.3672 2.1123C10.8363 2.18867 11.2546 2.35168 11.6201 2.60254C11.991 2.85345 12.2994 3.18948 12.5449 3.60938C12.7904 4.02401 12.914 4.4915 12.9141 5.00977C12.914 5.57156 12.7605 6.08753 12.4551 6.55664C12.155 7.02573 11.7457 7.37768 11.2275 7.6123C11.9586 7.82512 12.5212 8.18835 12.9141 8.70117C13.3068 9.21406 13.5029 9.81784 13.5029 10.5107C13.5029 11.0562 13.3745 11.5882 13.1182 12.1064C12.8672 12.6193 12.52 13.0308 12.0781 13.3418C11.6416 13.6473 11.1018 13.8363 10.458 13.9072C10.0542 13.9509 9.08009 13.9783 7.53613 13.9893H4V1.98926H8.24707ZM6 12H8.45215C9.34177 12 10.0147 11.9774 10.2549 11.9316C10.6223 11.8704 10.9211 11.7219 11.1494 11.4873C11.3832 11.2476 11.5 10.9281 11.5 10.5303C11.4999 10.194 11.4113 9.90833 11.2334 9.67383C11.0552 9.43914 10.7957 9.2673 10.4561 9.16016C10.1217 9.05308 9.28372 9 8.15918 9H6V12ZM6 4V7H8.10547C9.2425 7 9.11666 6.98554 9.39258 6.95605C9.89215 6.90294 10.2837 6.74877 10.5664 6.49512C10.8553 6.23571 10.9999 5.8969 11 5.47852C11 5.07744 10.8747 4.75264 10.625 4.50488C10.3817 4.25123 10.0168 4.09704 9.53027 4.04395C9.24129 4.01447 9.2418 4 7.86816 4H6Z"
        fill="currentColor"
      />
    </svg>
  );
}

export function ItalicIcon({ size = 16, ...props }: IconProps) {
  return (
    <svg {...baseProps(size, props)}>
      <path
        d="M7.5 2.6001H9M10.5 2.6001H9M4.5 13.4001H6M7.5 13.4001H6M9 2.6001L6 13.4001"
        stroke="currentColor"
        strokeWidth="1.2"
        strokeLinecap="round"
        strokeLinejoin="bevel"
      />
    </svg>
  );
}

export function UnderlineIcon({ size = 16, ...props }: IconProps) {
  return (
    <svg {...baseProps(size, props)}>
      <g stroke="currentColor" fill="none" strokeLinecap="round" strokeLinejoin="round">
        <path d="M3.5 13.5H12.5" />
        <path d="M4.40039 2.5V7.80019C4.40039 9.78831 6.01208 11.4 8.0002 11.4V11.4C9.98831 11.4 11.6 9.78831 11.6 7.80019V2.5" strokeWidth="1.2" />
      </g>
    </svg>
  );
}

export function StrikeIcon({ size = 16, ...props }: IconProps) {
  return (
    <svg {...baseProps(size, props)}>
      <g stroke="currentColor" fill="none" strokeLinecap="round" strokeLinejoin="round">
        <path d="M1 9.40039H15" />
        <path d="M2.3985 6.79177C3.5952 5.94347 4.98188 5.94618 5.66269 6.44278C6.38697 6.97109 6.50161 7.79437 6.50161 8.85078C6.50161 9.69591 6.50161 11.4643 6.50161 12.5" strokeWidth="1.2" />
        <path d="M6.46021 9.00684C5.07284 9.36141 2.50801 9.07317 2.03645 10.5715C1.6371 11.8403 2.68931 12.7242 3.56247 12.7242C4.42012 12.7242 5.73564 12.1649 6.47974 10.1514" strokeWidth="1.2" />
        <path d="M8.5 3.5V12.5" strokeWidth="1.2" />
        <path d="M13.4992 9.6C13.4992 11.4377 12.4675 12.7 11.0881 12.7C9.58691 12.7 8.69922 11.36 8.69922 9.6C8.69922 7.80021 9.65433 6.5 11.0881 6.5C12.4494 6.5 13.4992 7.71199 13.4992 9.6Z" strokeWidth="1.2" />
      </g>
    </svg>
  );
}

export function HighlighterIcon({ size = 16, ...props }: IconProps) {
  return (
    <svg {...baseProps(size, props)}>
      <path
        d="M5.85355 3.14645L7.64645 1.35355C7.84171 1.15829 8.15829 1.15829 8.35355 1.35355L12.1464 5.14645C12.3417 5.34171 12.3417 5.65829 12.1464 5.85355L10.3536 7.64645C10.1583 7.84171 9.84171 7.84171 9.64645 7.64645L5.85355 3.85355C5.65829 3.65829 5.65829 3.34171 5.85355 3.14645Z"
        fill="#E6E6E6"
      />
      <g stroke="currentColor" fill="none" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round">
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
        fill="currentColor"
      />
    </svg>
  );
}

export function FontColorIcon({ size = 16, ...props }: IconProps) {
  return (
    <svg {...baseProps(size, props)}>
      <g stroke="currentColor" strokeWidth="1.2" fill="none" strokeLinecap="round" strokeLinejoin="round">
        <path d="M5.5 6.59998H10.5" />
        <path d="M4 9.5L8 1L12 9.5" />
      </g>
      <path
        d="M0 13.5001C0 12.1194 1.11929 11.0001 2.5 11.0001H13.5C14.8807 11.0001 16 12.1194 16 13.5001C16 14.8808 14.8807 16.0001 13.5 16.0001H2.5C1.11929 16.0001 0 14.8808 0 13.5001Z"
        fill="#417FF9"
      />
      <path
        opacity="0.5"
        d="M13.5 11C14.8807 11 16 12.1193 16 13.5C16 14.8807 14.8807 16 13.5 16H2.5C1.11929 16 0 14.8807 0 13.5C0 12.1193 1.11929 11 2.5 11H13.5ZM2.5 12C1.67157 12 1 12.6716 1 13.5C1 14.3284 1.67157 15 2.5 15H13.5C14.3284 15 15 14.3284 15 13.5C15 12.6716 14.3284 12 13.5 12H2.5Z"
        fill="currentColor"
      />
    </svg>
  );
}

export function BulletListIcon({ size = 16, ...props }: IconProps) {
  return (
    <svg {...baseProps(size, props)}>
      <circle cx="2.5" cy="3.5" r="1" fill="currentColor" />
      <circle cx="2.5" cy="8" r="1" fill="currentColor" />
      <circle cx="2.5" cy="12.5" r="1" fill="currentColor" />
      <path d="M6 3.5h8M6 8h8M6 12.5h8" stroke="currentColor" strokeLinecap="round" />
    </svg>
  );
}

export function NumberedListIcon({ size = 16, ...props }: IconProps) {
  return (
    <svg {...baseProps(size, props)}>
      <text x="1" y="5" fontSize="4" fill="currentColor">1.</text>
      <text x="1" y="9.5" fontSize="4" fill="currentColor">2.</text>
      <text x="1" y="14" fontSize="4" fill="currentColor">3.</text>
      <path d="M6 3.5h8M6 8h8M6 12.5h8" stroke="currentColor" strokeLinecap="round" />
    </svg>
  );
}

export function MultilevelListIcon({ size = 16, ...props }: IconProps) {
  return (
    <svg {...baseProps(size, props)}>
      <path d="M2 3.5h2M2 8h2M5 12.5h2M5 8h-2M2 12.5h2" stroke="currentColor" strokeLinecap="round" />
      <path d="M6 3.5h8M6 8h6M9 12.5h5" stroke="currentColor" strokeLinecap="round" />
    </svg>
  );
}

export function AlignLeftIcon({ size = 16, ...props }: IconProps) {
  return (
    <svg {...baseProps(size, props)}>
      <path d="M2 3h12M2 6.5h8M2 10h12M2 13.5h8" stroke="currentColor" strokeLinecap="round" />
    </svg>
  );
}

export function AlignCenterIcon({ size = 16, ...props }: IconProps) {
  return (
    <svg {...baseProps(size, props)}>
      <path d="M2 3h12M4 6.5h8M2 10h12M4 13.5h8" stroke="currentColor" strokeLinecap="round" />
    </svg>
  );
}

export function AlignRightIcon({ size = 16, ...props }: IconProps) {
  return (
    <svg {...baseProps(size, props)}>
      <path d="M2 3h12M6 6.5h8M2 10h12M6 13.5h8" stroke="currentColor" strokeLinecap="round" />
    </svg>
  );
}

export function AlignJustifyIcon({ size = 16, ...props }: IconProps) {
  return (
    <svg {...baseProps(size, props)}>
      <path d="M2 3h12M2 6.5h12M2 10h12M2 13.5h12" stroke="currentColor" strokeLinecap="round" />
    </svg>
  );
}

export function LineSpacingIcon({ size = 16, ...props }: IconProps) {
  return (
    <svg {...baseProps(size, props)}>
      <g stroke="currentColor" fill="none" strokeLinecap="round" strokeLinejoin="round">
        <path d="M3 4l-1.5 1.5M3 4l1.5 1.5M3 4v8M3 12l-1.5-1.5M3 12l1.5-1.5" />
        <path d="M7 4h7M7 8h7M7 12h7" />
      </g>
    </svg>
  );
}

export function IndentDecreaseIcon({ size = 16, ...props }: IconProps) {
  return (
    <svg {...baseProps(size, props)}>
      <path d="M2 3h12M6 6.5h8M2 10h12M6 13.5h8" stroke="currentColor" strokeLinecap="round" />
      <path d="M4 6.5l-2 1.75L4 10" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" fill="none" />
    </svg>
  );
}

export function IndentIncreaseIcon({ size = 16, ...props }: IconProps) {
  return (
    <svg {...baseProps(size, props)}>
      <path d="M2 3h12M6 6.5h8M2 10h12M6 13.5h8" stroke="currentColor" strokeLinecap="round" />
      <path d="M2 6.5l2 1.75L2 10" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" fill="none" />
    </svg>
  );
}

export function BordersIcon({ size = 16, ...props }: IconProps) {
  return (
    <svg {...baseProps(size, props)}>
      <rect x="2" y="2" width="12" height="12" stroke="currentColor" fill="none" strokeDasharray="2 1" />
    </svg>
  );
}

export function FillIcon({ size = 16, ...props }: IconProps) {
  return (
    <svg {...baseProps(size, props)}>
      <path
        d="M3 8l5-5 5 5-5 5z"
        stroke="currentColor"
        fill="none"
        strokeLinejoin="round"
      />
      <path d="M0 13.5h16" stroke="#1F69E0" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}

export function FindIcon({ size = 16, ...props }: IconProps) {
  return (
    <svg {...baseProps(size, props)}>
      <circle cx="7" cy="7" r="4.5" stroke="currentColor" fill="none" />
      <path d="M10.5 10.5l3 3" stroke="currentColor" strokeLinecap="round" />
    </svg>
  );
}

export function ReplaceIcon({ size = 16, ...props }: IconProps) {
  return (
    <svg {...baseProps(size, props)}>
      <g stroke="currentColor" fill="none" strokeLinecap="round" strokeLinejoin="round">
        <path d="M2 4h6l-2-2M2 4l2 2" />
        <path d="M14 12h-6l2 2M14 12l-2-2" />
      </g>
    </svg>
  );
}

export function SelectIcon({ size = 16, ...props }: IconProps) {
  return (
    <svg {...baseProps(size, props)}>
      <path
        d="M3 2l8 8-3.5 0.5L9 14l-1.5 0.5-1.5-3.5L3 14V2z"
        stroke="currentColor"
        fill="none"
        strokeLinejoin="round"
      />
    </svg>
  );
}

// WPS brand logo (top-right of the page header in the canvas)
export function WpsDocsLogo({ size = 17, ...props }: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 17 16"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      {...props}
    >
      <path
        d="M4.61361 10.5143L8.72835 12.8V16L1.41406 12.3429L4.61361 10.5143ZM12.8426 10.9714L15.5855 12.8L9.18549 16V12.8L12.8426 10.9714ZM15.5855 4.57143V12.3429L12.8426 10.5143V6.21714L15.5855 4.57143ZM4.61589 6.39909L8.72835 8.68571V12.3429L1.41406 8.22857L4.61589 6.39909ZM8.72835 0L15.5855 4.11429L8.72835 8.22857L1.41406 4.11429L8.72835 0Z"
        fill="#0D0D0D"
        fillOpacity="0.46"
      />
    </svg>
  );
}

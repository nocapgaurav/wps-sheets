interface IconProps {
  className?: string;
}

export function PasteIcon({ className }: IconProps) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
      <path d="M8 4h8v2H8z" stroke="currentColor" strokeWidth="1.4" fill="currentColor" fillOpacity="0.1" />
      <rect x="5" y="5" width="14" height="15" rx="1.5" stroke="currentColor" strokeWidth="1.4" />
      <path d="M9 11h6M9 14h6M9 17h4" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" />
    </svg>
  );
}

// Clear formatting — exact WPS reference icon (eraser stroking across grid).
// SVG provided by the user from the WPS reference site.
export function ClearFormatIcon({ className }: IconProps) {
  return (
    <svg
      className={className}
      viewBox="0 0 16 16"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
    >
      <g stroke="currentColor" fill="none" strokeWidth="1.2">
        <path
          d="M4 6.99997L9.5 12.5M5.70711 14.5H7.29289C7.4255 14.5 7.55268 14.4473 7.64645 14.3535L14.6464 7.35352C14.8417 7.15826 14.8417 6.84168 14.6464 6.64642L9.85355 1.85352C9.65829 1.65826 9.34171 1.65826 9.14645 1.85352L1.35355 9.64642C1.15829 9.84168 1.15829 10.1583 1.35355 10.3535L5.35355 14.3535C5.44732 14.4473 5.5745 14.5 5.70711 14.5Z"
          strokeLinejoin="round"
        />
        <path
          d="M7.5 14.5H14"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </g>
    </svg>
  );
}

export function FontColorAIcon({ className, underline }: IconProps & { underline?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
      <path
        d="M5 17l5-11h4l5 11M8 13.5h8"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <rect x="4" y="20" width="16" height="3" rx="1" fill={underline ?? "currentColor"} />
    </svg>
  );
}

export function FillBucketIcon({ className, fill }: IconProps & { fill?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
      <path
        d="M5 10l7-7 7 7-7 7-7-7zm0 0l-1 1a2.5 2.5 0 003.5 3.5L9 13"
        stroke="currentColor"
        strokeWidth="1.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path d="M19 14c-1 2-1.5 3-1.5 3.5a1.5 1.5 0 003 0c0-.5-.5-1.5-1.5-3.5z" fill="currentColor" stroke="currentColor" strokeWidth="1.2" />
      <rect x="3" y="20" width="18" height="2" fill={fill ?? "currentColor"} />
    </svg>
  );
}

export function MergeCenterIcon({ className }: IconProps) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
      <rect x="3" y="4" width="18" height="16" rx="1" stroke="currentColor" strokeWidth="1.4" />
      <path d="M3 12h6M15 12h6M12 4v4M12 16v4" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
      <path d="M11 10l-2 2 2 2M13 10l2 2-2 2" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function VAlignMiddleIcon({ className }: IconProps) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
      <path d="M3 12h18" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
      <path d="M7 8h10M9 16h6" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
      <path d="M12 3v2M12 19v2M9 5l3-2 3 2M9 19l3 2 3-2" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function VAlignTopIcon({ className }: IconProps) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
      {/* Top bar + arrow pointing UP toward it (content aligns to the top). */}
      <path d="M3 4h18" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
      <path d="M12 20V9M8 13l4-4 4 4" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function VAlignBottomIcon({ className }: IconProps) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
      {/* Bottom bar + arrow pointing DOWN toward it (content aligns to bottom). */}
      <path d="M3 20h18" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
      <path d="M12 4v11M8 11l4 4 4-4" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function AutoSumIcon({ className }: IconProps) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
      <path d="M6 4h12L11 12l7 8H6" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" strokeLinecap="round" />
    </svg>
  );
}

export function DecimalIncreaseIcon({ className }: IconProps) {
  return (
    <svg className={className} viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg">
      <path d="M8 5C8 4.44772 8.44772 4 9 4C9.55228 4 10 4.44772 10 5C10 5.55228 9.55228 6 9 6C8.44772 6 8 5.55228 8 5Z" fill="currentColor" />
      <path d="M3 13C3 12.4477 3.44772 12 4 12C4.55228 12 5 12.4477 5 13C5 13.5523 4.55228 14 4 14C3.44772 14 3 13.5523 3 13Z" fill="currentColor" />
      <path d="M14.5 5V3C14.5 2.17157 13.8284 1.5 13 1.5C12.1716 1.5 11.5 2.17157 11.5 3V5C11.5 5.82843 12.1716 6.5 13 6.5C13.8284 6.5 14.5 5.82843 14.5 5Z" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
      <path d="M14.5 13V11C14.5 10.1716 13.8284 9.5 13 9.5C12.1716 9.5 11.5 10.1716 11.5 11V13C11.5 13.8284 12.1716 14.5 13 14.5C13.8284 14.5 14.5 13.8284 14.5 13Z" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
      <path d="M9.5 13V11C9.5 10.1716 8.82843 9.5 8 9.5C7.17157 9.5 6.5 10.1716 6.5 11V13C6.5 13.8284 7.17157 14.5 8 14.5C8.82843 14.5 9.5 13.8284 9.5 13Z" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
      <path d="M6.5 4.5H2" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
      <path d="M4.5 1.5L1.50707 4.49293C1.50317 4.49683 1.50317 4.50317 1.50707 4.50707L4.5 7.5" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
    </svg>
  );
}

export function DecimalDecreaseIcon({ className }: IconProps) {
  return (
    <svg className={className} viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg">
      <path d="M3 5C3 4.44772 3.44772 4 4 4C4.55228 4 5 4.44772 5 5C5 5.55228 4.55228 6 4 6C3.44772 6 3 5.55228 3 5Z" fill="currentColor" />
      <path d="M8 13C8 12.4477 8.44772 12 9 12C9.55228 12 10 12.4477 10 13C10 13.5523 9.55228 14 9 14C8.44772 14 8 13.5523 8 13Z" fill="currentColor" />
      <path d="M14.5 5V3C14.5 2.17157 13.8284 1.5 13 1.5C12.1716 1.5 11.5 2.17157 11.5 3V5C11.5 5.82843 12.1716 6.5 13 6.5C13.8284 6.5 14.5 5.82843 14.5 5Z" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
      <path d="M14.5 13V11C14.5 10.1716 13.8284 9.5 13 9.5C12.1716 9.5 11.5 10.1716 11.5 11V13C11.5 13.8284 12.1716 14.5 13 14.5C13.8284 14.5 14.5 13.8284 14.5 13Z" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
      <path d="M9.5 5V3C9.5 2.17157 8.82843 1.5 8 1.5C7.17157 1.5 6.5 2.17157 6.5 3V5C6.5 5.82843 7.17157 6.5 8 6.5C8.82843 6.5 9.5 5.82843 9.5 5Z" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
      <path d="M6 11.5H1.5" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
      <path d="M3.5 8.5L6.49293 11.4929C6.49683 11.4968 6.49683 11.5032 6.49293 11.5071L3.5 14.5" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
    </svg>
  );
}

export function PercentIcon({ className }: IconProps) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
      <circle cx="7" cy="7" r="2.5" stroke="currentColor" strokeWidth="1.6" />
      <circle cx="17" cy="17" r="2.5" stroke="currentColor" strokeWidth="1.6" />
      <path d="M6 18L18 6" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  );
}

export function FormatPencilIcon({ className }: IconProps) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
      <rect x="3" y="4" width="18" height="16" rx="1.5" stroke="currentColor" strokeWidth="1.4" />
      <path d="M15 8.5l3 3-4.5 4.5h-3v-3z" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" fill="currentColor" fillOpacity="0.08" />
      <path d="M14 9.5l3 3" stroke="currentColor" strokeWidth="1.2" />
    </svg>
  );
}

export function FontSizeIncreaseIcon({ className }: IconProps) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
      <text x="1" y="20" fontSize="20" fontFamily="serif" fontWeight="700" fill="currentColor">A</text>
      <path d="M18 5v8M14 9h8" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  );
}

export function FontSizeDecreaseIcon({ className }: IconProps) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
      <text x="3" y="20" fontSize="16" fontFamily="serif" fontWeight="700" fill="currentColor">A</text>
      <path d="M15 9h8" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  );
}

// Format Painter — matches WPS reference (clipboard + brush, orange underline).
// SVG provided by the user from the WPS reference site.
export function FormatPainterIcon({ className, color }: IconProps & { color?: string }) {
  const orange = color ?? "#E1691C";
  return (
    <svg
      className={className}
      viewBox="0 0 16 16"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
    >
      <g stroke={orange} fill={orange} strokeWidth="1.2">
        <path d="M2.5 7.5H13.5" fill="none" strokeLinejoin="round" />
      </g>
      <g stroke="currentColor" fill="currentColor" strokeWidth="1.2">
        <path
          d="M9.5 11C9.5 11.6667 9.3 13.3 8.5 14.5"
          strokeLinecap="round"
          fill="none"
          strokeLinejoin="round"
        />
        <path
          d="M14.5 6V7.00002C14.5 7.27615 14.2762 7.50001 14 7.50002L13.5 7.50003V11.3436C13.5 12.4237 13.1803 13.4796 12.5812 14.3782C12.5305 14.4543 12.4451 14.5 12.3536 14.5H1.77781C1.64474 14.5 1.55376 14.3656 1.60317 14.2421C2.19562 12.761 2.5 11.1804 2.5 9.58525V7.5H2C1.72386 7.5 1.5 7.27614 1.5 7V6C1.5 5.17157 2.17157 4.5 3 4.5H6.5V4L6.29057 3.37171C5.90164 2.20492 6.7701 1 8 1C9.2299 1 10.0984 2.20492 9.70943 3.37171L9.5 4V4.5H13C13.8284 4.5 14.5 5.17157 14.5 6Z"
          fill="none"
          strokeLinejoin="round"
        />
      </g>
    </svg>
  );
}

export function MergeCellsIcon({ className }: IconProps) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
      <rect x="3" y="5" width="18" height="14" rx="0.6" stroke="currentColor" strokeWidth="1.4" />
      <path d="M3 12h6M15 12h6" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
      <path d="M10 9l-3 3 3 3M14 9l3 3-3 3" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

// WPS sort/filter icons — multi-colour (blue glyph + dark arrow, green funnel
// accent) transcribed 1:1 from the reference SVGs. Colours are intentionally
// hardcoded (not currentColor) to match WPS.

/** Sort tool / "Sort Smallest to Largest": blue A over dark Z + down arrow. */
export function SortAZIcon({ className }: IconProps) {
  return (
    <svg className={className} viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg">
      <g stroke="#1F69E0" strokeWidth={1.2} fill="none">
        <path d="M3.5 5.5H6.5" strokeLinejoin="round" />
        <path d="M2.5 7.49988L4.99077 1.52215C4.99419 1.51395 5.00581 1.51395 5.00923 1.52215L7.5 7.49988" strokeLinecap="round" strokeLinejoin="round" />
      </g>
      <g stroke="#333333" strokeWidth={1.2} fill="none">
        <path d="M12.5 2.5V14M10 12L12.4929 14.4929C12.4968 14.4968 12.5032 14.4968 12.5071 14.4929L15 12" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M2.5 9.5H6.97755C6.9862 9.5 6.99077 9.51025 6.98498 9.51669L2.51502 14.4833C2.50923 14.4897 2.5138 14.5 2.52245 14.5H7" strokeLinecap="round" strokeLinejoin="round" />
      </g>
    </svg>
  );
}

/** "Sort Largest to Smallest": dark A under blue Z + down arrow (mirror of the
 *  ascending glyph — letters swapped via vertical translate). */
export function SortZAIcon({ className }: IconProps) {
  return (
    <svg className={className} viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg">
      {/* blue Z lifted into the top slot */}
      <g stroke="#1F69E0" strokeWidth={1.2} fill="none" transform="translate(0 -7.5)">
        <path d="M2.5 9.5H6.97755C6.9862 9.5 6.99077 9.51025 6.98498 9.51669L2.51502 14.4833C2.50923 14.4897 2.5138 14.5 2.52245 14.5H7" strokeLinecap="round" strokeLinejoin="round" />
      </g>
      <g stroke="#333333" strokeWidth={1.2} fill="none">
        <path d="M12.5 2.5V14M10 12L12.4929 14.4929C12.4968 14.4968 12.5032 14.4968 12.5071 14.4929L15 12" strokeLinecap="round" strokeLinejoin="round" />
      </g>
      {/* dark A dropped into the bottom slot */}
      <g stroke="#333333" strokeWidth={1.2} fill="none" transform="translate(0 7.5)">
        <path d="M3.5 5.5H6.5" strokeLinejoin="round" />
        <path d="M2.5 7.49988L4.99077 1.52215C4.99419 1.51395 5.00581 1.51395 5.00923 1.52215L7.5 7.49988" strokeLinecap="round" strokeLinejoin="round" />
      </g>
    </svg>
  );
}

/** "Custom Sort": dark A over dark Z + blue double-headed (up/down) arrow. */
export function SortCustomIcon({ className }: IconProps) {
  return (
    <svg className={className} viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg">
      <path d="M12.5 2V14M10 12L12.4929 14.4929C12.4968 14.4968 12.5032 14.4968 12.5071 14.4929L15 12M10 4L12.4929 1.50707C12.4968 1.50317 12.5032 1.50317 12.5071 1.50707L15 4" stroke="#1F69E0" strokeWidth={1} strokeLinecap="round" strokeLinejoin="round" fill="none" />
      <g stroke="#333333" strokeWidth={1.2} fill="none">
        <path d="M2.5 9.5H6.97755C6.9862 9.5 6.99077 9.51025 6.98498 9.51669L2.51502 14.4833C2.50923 14.4897 2.5138 14.5 2.52245 14.5H7" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M3.5 5.5H6.5" strokeLinejoin="round" />
        <path d="M2.5 7.49988L4.99077 1.52215C4.99419 1.51395 5.00581 1.51395 5.00923 1.52215L7.5 7.49988" strokeLinecap="round" strokeLinejoin="round" />
      </g>
    </svg>
  );
}

/** Filter tool: dark funnel with a green crossbar accent. */
export function FilterFunnelIcon({ className }: IconProps) {
  return (
    <svg className={className} viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg">
      <path d="M13 1.5H2C1.72386 1.5 1.5 1.72386 1.5 2V3.79289C1.5 3.9255 1.55268 4.05268 1.64645 4.14645L5.5 8V14.4856C5.5 14.4926 5.50697 14.4974 5.51351 14.4949L9.17556 13.1217C9.37071 13.0485 9.5 12.8619 9.5 12.6535V8L13.3536 4.14645C13.4473 4.05268 13.5 3.9255 13.5 3.79289V2C13.5 1.72386 13.2761 1.5 13 1.5Z" stroke="#333333" strokeWidth={1.2} strokeLinecap="round" strokeLinejoin="round" fill="none" />
      <path d="M5.5 4.5H9.5" stroke="#20804E" strokeWidth={1.2} strokeLinecap="round" strokeLinejoin="round" fill="none" />
    </svg>
  );
}

export function PrinterIcon({ className }: IconProps) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
      <rect x="6" y="3" width="12" height="6" stroke="currentColor" strokeWidth="1.5" />
      <rect x="3" y="9" width="18" height="9" rx="1" stroke="currentColor" strokeWidth="1.5" />
      <rect x="6" y="14" width="12" height="6" stroke="currentColor" strokeWidth="1.5" />
      <circle cx="17.5" cy="12.5" r="0.6" fill="currentColor" />
    </svg>
  );
}

export function HomeIcon({ className }: IconProps) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
      <path
        d="M4 11l8-6 8 6v8a1 1 0 01-1 1h-4v-6h-6v6H5a1 1 0 01-1-1v-8z"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function DriveIcon({ className }: IconProps) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
      <path
        d="M7 18h11a3 3 0 100-6h-.1A5 5 0 008 11.1a4 4 0 00-1 6.9z"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function AppsIcon({ className }: IconProps) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
      <rect x="4" y="4" width="6" height="6" rx="1.4" stroke="currentColor" strokeWidth="1.6" />
      <rect x="14" y="4" width="6" height="6" rx="1.4" stroke="currentColor" strokeWidth="1.6" />
      <rect x="4" y="14" width="6" height="6" rx="1.4" stroke="currentColor" strokeWidth="1.6" />
      <rect x="14" y="14" width="6" height="6" rx="1.4" stroke="currentColor" strokeWidth="1.6" />
    </svg>
  );
}

export function DocsAppTile({ className }: IconProps) {
  return (
    <div
      className={`flex h-7 w-7 items-center justify-center rounded-md bg-wps-docs-blue text-white ${className ?? ""}`}
    >
      <span className="text-[14px] font-bold leading-none">W</span>
    </div>
  );
}

export function SlidesAppTile({ className }: IconProps) {
  return (
    <div
      className={`flex h-7 w-7 items-center justify-center rounded-md bg-wps-slides-orange text-white ${className ?? ""}`}
    >
      <span className="text-[14px] font-bold leading-none">P</span>
    </div>
  );
}

export function SheetsAppTile({ className }: IconProps) {
  return (
    <div
      className={`flex h-7 w-7 items-center justify-center rounded-md bg-wps-sheets-green text-white ${className ?? ""}`}
    >
      <span className="text-[14px] font-bold leading-none">S</span>
    </div>
  );
}

export function SearchIcon({ className }: IconProps) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none">
      <circle cx="11" cy="11" r="6.5" stroke="currentColor" strokeWidth="1.6" />
      <path d="M20 20l-3.5-3.5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  );
}

export function MenuIcon({ className }: IconProps) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none">
      <path d="M5 7h14M5 12h14M5 17h14" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  );
}

export function RefreshIcon({ className }: IconProps) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none">
      <path
        d="M5 12a7 7 0 0112-4.9V5m0 2.1V8h-3M19 12a7 7 0 01-12 4.9V19m0-2.1V16h3"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function StarIcon({ className }: IconProps) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none">
      <path
        d="M12 4l2.4 5 5.6.6-4 4 1 5.4-5-2.7-5 2.7 1-5.4-4-4 5.6-.6 2.4-5z"
        stroke="currentColor"
        strokeWidth="1.4"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function ShareIcon({ className }: IconProps) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none">
      <circle cx="6" cy="12" r="2.4" stroke="currentColor" strokeWidth="1.4" />
      <circle cx="17" cy="6" r="2.4" stroke="currentColor" strokeWidth="1.4" />
      <circle cx="17" cy="18" r="2.4" stroke="currentColor" strokeWidth="1.4" />
      <path d="M8 11l7-4M8 13l7 4" stroke="currentColor" strokeWidth="1.4" />
    </svg>
  );
}

export function InboxIcon({ className }: IconProps) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none">
      <path
        d="M4 13l2-7h12l2 7v5a1 1 0 01-1 1H5a1 1 0 01-1-1v-5z"
        stroke="currentColor"
        strokeWidth="1.4"
        strokeLinejoin="round"
      />
      <path d="M4 13h5l1 2h4l1-2h5" stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round" />
    </svg>
  );
}

export function UploadIcon({ className }: IconProps) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none">
      <path
        d="M12 16V5m0 0l-4 4m4-4l4 4M5 19h14"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function ChevronUpIcon({ className }: IconProps) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none">
      <path d="M6 14l6-6 6 6" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function InfoIcon({ className }: IconProps) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none">
      <circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="1.4" />
      <path d="M12 10v6M12 7.5v.5" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
    </svg>
  );
}

// ── Ribbon formatting icons ───────────────────────────────────────────────

export function AlignLeftIcon({ className }: IconProps) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
      <line x1="3" y1="6" x2="21" y2="6" />
      <line x1="3" y1="10" x2="15" y2="10" />
      <line x1="3" y1="14" x2="21" y2="14" />
      <line x1="3" y1="18" x2="15" y2="18" />
    </svg>
  );
}

export function AlignCenterIcon({ className }: IconProps) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
      <line x1="3" y1="6" x2="21" y2="6" />
      <line x1="6" y1="10" x2="18" y2="10" />
      <line x1="3" y1="14" x2="21" y2="14" />
      <line x1="6" y1="18" x2="18" y2="18" />
    </svg>
  );
}

export function AlignRightIcon({ className }: IconProps) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
      <line x1="3" y1="6" x2="21" y2="6" />
      <line x1="9" y1="10" x2="21" y2="10" />
      <line x1="3" y1="14" x2="21" y2="14" />
      <line x1="9" y1="18" x2="21" y2="18" />
    </svg>
  );
}

export function WrapTextIcon({ className }: IconProps) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
      <path d="M3 6h18M3 10h12a3 3 0 010 6h-3" strokeLinecap="round" />
      <path d="M14 13l-2 3 2 3" strokeLinecap="round" />
      <path d="M3 20h7" strokeLinecap="round" />
    </svg>
  );
}

// WPS "Overflow" — content spills right past the cell edge (single line).
export function OverflowIcon({ className }: IconProps) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
      <path d="M3 5v14" strokeLinecap="round" />
      <path d="M6 8h13M6 12h9M6 16h13" strokeLinecap="round" />
      <path d="M17 9l3 3-3 3" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

// WPS "Truncate" — content stays in a single line, clipped at the cell edge.
export function TruncateIcon({ className }: IconProps) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
      <path d="M4 5v14" strokeLinecap="round" />
      <path d="M7 8h10M7 12h6M7 16h10" strokeLinecap="round" />
      <path d="M20 5v14" strokeLinecap="round" />
    </svg>
  );
}

export function BorderIcon({ className }: IconProps) {
  return (
    <svg className={className} viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth={1.2}>
      <path d="M1.5 2V13C1.5 13.2761 1.72386 13.5 2 13.5H13C13.2761 13.5 13.5 13.2761 13.5 13V2C13.5 1.72386 13.2761 1.5 13 1.5H2C1.72386 1.5 1.5 1.72386 1.5 2Z" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M7.5 1.5V13.5" strokeLinejoin="round" />
      <path d="M1.5 7.5H13.5" strokeLinejoin="round" />
    </svg>
  );
}

// ── Insert icons ─────────────────────────────────────────────────────────

export function ChartIcon({ className }: IconProps) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5}>
      <rect x="3" y="3" width="18" height="18" rx="2" />
      <path d="M7 14l3-3 3 3 4-5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function TableIcon({ className }: IconProps) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5}>
      <rect x="3" y="3" width="18" height="18" rx="2" />
      <path d="M3 9h18M9 9v12" />
    </svg>
  );
}

export function ImageIcon({ className }: IconProps) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5}>
      <rect x="3" y="3" width="18" height="18" rx="2" />
      <circle cx="8.5" cy="8.5" r="1.5" />
      <polyline points="21 15 16 10 5 21" />
    </svg>
  );
}

export function HyperlinkIcon({ className }: IconProps) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5}>
      <path d="M10 13a5 5 0 007.54.54l3-3a5 5 0 00-7.07-7.07l-1.72 1.71" strokeLinecap="round" />
      <path d="M14 11a5 5 0 00-7.54-.54l-3 3a5 5 0 007.07 7.07l1.71-1.71" strokeLinecap="round" />
    </svg>
  );
}

export function FormIcon({ className }: IconProps) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5}>
      <path d="M21 15a2 2 0 01-2 2H7l-4 4V5a2 2 0 012-2h14a2 2 0 012 2z" />
    </svg>
  );
}

export function ShapeIcon({ className }: IconProps) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5}>
      <path d="M12 3l9 18H3L12 3z" />
    </svg>
  );
}

// ── Editor chrome icons ──────────────────────────────────────────────────

export function UndoIcon({ className }: IconProps) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8}>
      <path d="M9 14L4 9l5-5" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M4 9h10a5 5 0 010 10h-1" strokeLinecap="round" />
    </svg>
  );
}

export function RedoIcon({ className }: IconProps) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8}>
      <path d="M15 14l5-5-5-5" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M20 9H10a5 5 0 000 10h1" strokeLinecap="round" />
    </svg>
  );
}

export function ShareUploadIcon({ className }: IconProps) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
      <path d="M4 12v8a2 2 0 002 2h12a2 2 0 002-2v-8" strokeLinecap="round" />
      <polyline points="16 6 12 2 8 6" strokeLinecap="round" strokeLinejoin="round" />
      <line x1="12" y1="2" x2="12" y2="15" strokeLinecap="round" />
    </svg>
  );
}

export function EditPencilIcon({ className }: IconProps) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
      <path d="M11 4H4a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2v-7" strokeLinecap="round" />
      <path d="M18.5 2.5a2.121 2.121 0 013 3L12 15l-4 1 1-4 9.5-9.5z" strokeLinecap="round" />
    </svg>
  );
}

// ── Status bar icons ─────────────────────────────────────────────────────

export function NormalViewIcon({ className }: IconProps) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5}>
      <rect x="3" y="3" width="18" height="18" rx="1" />
      <path d="M3 9h18M3 15h18M9 3v18" />
    </svg>
  );
}

export function PageLayoutIcon({ className }: IconProps) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5}>
      <rect x="4" y="2" width="16" height="20" rx="1" />
      <path d="M8 7h8M8 11h8M8 15h5" />
    </svg>
  );
}

export function PageBreakIcon({ className }: IconProps) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5}>
      <rect x="3" y="3" width="18" height="18" rx="1" />
      <path d="M3 12h18" strokeDasharray="3 2" />
      <path d="M12 3v18" strokeDasharray="3 2" />
    </svg>
  );
}

export function MinusIcon({ className }: IconProps) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.5}>
      <line x1="5" y1="12" x2="19" y2="12" />
    </svg>
  );
}

export function PlusIcon({ className }: IconProps) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.5}>
      <line x1="12" y1="5" x2="12" y2="19" />
      <line x1="5" y1="12" x2="19" y2="12" />
    </svg>
  );
}

export function ChevronDownIcon({ className }: IconProps) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
      <path d="M6 9l6 6 6-6" strokeLinecap="round" />
    </svg>
  );
}

// ── Other ────────────────────────────────────────────────────────────────

export function WarningCircleIcon({ className }: IconProps) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
      <circle cx="12" cy="12" r="10" />
      <line x1="12" y1="8" x2="12" y2="12" />
      <line x1="12" y1="16" x2="12.01" y2="16" />
    </svg>
  );
}

export function ArrowLeftNavIcon({ className }: IconProps) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="currentColor">
      <circle cx="5" cy="12" r="1.5" />
      <circle cx="12" cy="12" r="1.5" />
      <circle cx="19" cy="12" r="1.5" />
    </svg>
  );
}

// ── Footer / status-bar icons (WPS reference, hand-drawn line style) ─────────

/** Left edge of the footer: stacked-sheets "sheet list" menu trigger. */
export function SheetLayersIcon({ className }: IconProps) {
  return (
    <svg className={className} viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg">
      <g stroke="currentColor" strokeWidth="1.2" strokeLinejoin="round">
        <path d="M8 1.6 14.4 5 8 8.4 1.6 5 8 1.6Z" />
        <path d="M2 8 8 11.2 14 8" strokeLinecap="round" />
        <path d="M2 11 8 14.2 14 11" strokeLinecap="round" />
      </g>
    </svg>
  );
}

/** Selection calculation-summary panel expander (box + list lines). */
export function SelectionSummaryIcon({ className }: IconProps) {
  return (
    <svg className={className} viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg">
      <g stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round">
        <rect x="1.6" y="3" width="4.4" height="10" rx="0.6" />
        <path d="M8.4 4.5H14.4" />
        <path d="M8.4 8H14.4" />
        <path d="M8.4 11.5H12" />
      </g>
    </svg>
  );
}

/** Selected-cell "checkbox" status indicator — box with a green tick. */
export function CheckboxStatusIcon({ className }: IconProps) {
  return (
    <svg className={className} viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg">
      <path
        d="M11 2H3C2.44772 2 2 2.44772 2 3V13C2 13.5523 2.44772 14 3 14H13C13.5523 14 14 13.5523 14 13V6"
        stroke="currentColor"
        strokeWidth="1.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path d="M5.5 8.2 7.6 10.3 13 4.6" stroke="#1F9F5A" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

/** Sheet-view manager — table grid with a small badge. */
export function TableViewIcon({ className }: IconProps) {
  return (
    <svg className={className} viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg">
      <g stroke="currentColor" strokeWidth="1.2" strokeLinejoin="round">
        <path d="M2 4.5C2 3.67157 2.67157 3 3.5 3H12.5C13.3284 3 14 3.67157 14 4.5V9" />
        <path d="M2 4.5V11.5C2 12.3284 2.67157 13 3.5 13H8.5" strokeLinecap="round" />
        <path d="M2 6.5H14" />
        <path d="M6 3.2V9" />
      </g>
      {/* small gear badge at the bottom-right (sheet-view settings) */}
      <circle cx="11.9" cy="11.9" r="3.2" fill="white" />
      <g stroke="currentColor" strokeWidth="1" strokeLinejoin="round">
        <circle cx="11.9" cy="11.9" r="1.5" />
        <path
          d="M11.9 9.6V8.7M11.9 15.1V14.2M9.6 11.9H8.7M15.1 11.9H14.2M10.3 10.3L9.6 9.6M14.2 14.2L13.5 13.5M13.5 10.3L14.2 9.6M9.6 14.2L10.3 13.5"
          strokeLinecap="round"
        />
      </g>
    </svg>
  );
}

/** Pan / move-tool crosshair (four directional arrows). */
export function MoveCrosshairIcon({ className }: IconProps) {
  // WPS footer "navigation" glyph: a rounded plus-cross OUTLINE (two crossing
  // rounded bars) — not a 4-arrow move cursor.
  return (
    <svg className={className} viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg">
      <path
        d="M6 2.2H10V6H13.8V10H10V13.8H6V10H2.2V6H6Z"
        stroke="currentColor"
        strokeWidth="1.2"
        strokeLinejoin="round"
      />
    </svg>
  );
}

/** Footer fullscreen toggle — two outward diagonal expand arrows (↗ top-right,
 *  ↙ bottom-left), matching the WPS reference. */
export function FooterFullscreenIcon({ className }: IconProps) {
  return (
    <svg className={className} viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg">
      <g stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round">
        {/* arrow → top-right */}
        <path d="M6.5 9.5 13 3" />
        <path d="M9 3H13V7" />
        {/* arrow → bottom-left */}
        <path d="M9.5 6.5 3 13" />
        <path d="M7 13H3V9" />
      </g>
    </svg>
  );
}

// ── Ribbon icons (re-exported from RibbonIcons.tsx) ──────────────────────────
export {
  FilterIcon,
  SortIcon,
  ConditionalFormatIcon,
  DataValidationIcon,
  DuplicatesIcon,
  TextToColumnsIcon,
  SmartFillIcon,
  GroupRowsIcon,
  SplitSheetIcon,
  MergeSheetsIcon,
  PivotTableIcon,
  DataImportIcon,
  TextToNumberIcon,
  FunctionIcon,
  FinancialIcon,
  LogicalIcon,
  TextFunctionIcon,
  DateTimeIcon,
  LookupIcon,
  MathIcon,
  StatisticsIcon,
  EngineeringIcon,
  InfoFunctionIcon,
  DatabaseFunctionIcon,
  NameManagerIcon,
  CrossTableIcon,
  LocateRefIcon,
  RecalculateIcon,
  RecentlyUsedIcon,
  CommentIcon,
  NewCommentIcon,
  AllCommentsIcon,
  DeleteCommentsIcon,
  ArrowLeftIcon,
  ArrowRightIcon,
  ProtectRangeIcon,
  HistoryIcon,
  CollectFormIcon,
  EyeProtectIcon,
  CrosshairIcon,
  FreezePanesIcon,
  UnfreezeIcon,
  FreezeUpToRowIcon,
  FreezeUpToColumnIcon,
  FreezeTopRowIcon,
  FreezeFirstColumnIcon,
  FullScreenIcon,
  ExitFullScreenIcon,
  ZoomIcon,
  InterlacedIcon,
  CheckmarkIcon,
  OptimizeIcon,
  ExportPdfIcon,
  ExportImageIcon,
  ExportDbIcon,
  AutomateIcon,
  DeveloperIcon,
  ShortcutsIcon,
} from "./RibbonIcons";

/**
 * Ribbon-specific icons for the SpreadsheetEditor ribbon tabs.
 * Exported from AppIcons.tsx via re-export.
 */

interface IconProps {
  className?: string;
}

// ── Data Ribbon icons ────────────────────────────────────────────────────────

export function FilterIcon({ className }: IconProps) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.6}>
      <path d="M3 6h18M7 12h10M10 18h4" strokeLinecap="round" />
    </svg>
  );
}

export function SortIcon({ className }: IconProps) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.6}>
      <path d="M4 6h16M4 12h10M4 18h4" strokeLinecap="round" />
      <path d="M19 9l-3-3-3 3M16 6v12" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function ConditionalFormatIcon({ className }: IconProps) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.6}>
      <rect x="3" y="3" width="18" height="18" rx="2" />
      <path d="M3 9h18M3 15h18M9 3v18" strokeOpacity={0.5} />
      <circle cx="15" cy="12" r="2.5" fill="currentColor" stroke="none" />
    </svg>
  );
}

export function DataValidationIcon({ className }: IconProps) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.6}>
      <path d="M9 12l2 2 4-4" strokeLinecap="round" strokeLinejoin="round" />
      <rect x="3" y="3" width="18" height="18" rx="2" />
    </svg>
  );
}

export function DuplicatesIcon({ className }: IconProps) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.6}>
      <rect x="8" y="8" width="13" height="13" rx="1.5" />
      <path d="M5 15H4a1 1 0 01-1-1V4a1 1 0 011-1h10a1 1 0 011 1v1" />
      <path d="M14 12h-4M12 10v4" strokeLinecap="round" />
    </svg>
  );
}

export function TextToColumnsIcon({ className }: IconProps) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.6}>
      <path d="M4 6h16M4 10h16M4 14h16M4 18h16" strokeLinecap="round" strokeOpacity={0.4} />
      <path d="M12 4v16" strokeLinecap="round" strokeDasharray="3 2" />
    </svg>
  );
}

export function SmartFillIcon({ className }: IconProps) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.6}>
      <path d="M4 6h8M4 10h12M4 14h8M4 18h10" strokeLinecap="round" />
      <path d="M18 10l2 2-6 6-2-2 6-6z" strokeLinejoin="round" />
    </svg>
  );
}

export function GroupRowsIcon({ className }: IconProps) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.6}>
      <rect x="3" y="3" width="18" height="5" rx="1" />
      <rect x="3" y="10" width="18" height="5" rx="1" strokeOpacity={0.5} />
      <rect x="3" y="17" width="18" height="4" rx="1" strokeOpacity={0.3} />
      <path d="M21 5.5v5" strokeLinecap="round" />
    </svg>
  );
}

export function SplitSheetIcon({ className }: IconProps) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.6}>
      <rect x="3" y="3" width="18" height="18" rx="1.5" />
      <path d="M3 12h18M12 3v18" strokeDasharray="3 2" />
    </svg>
  );
}

export function MergeSheetsIcon({ className }: IconProps) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.6}>
      <rect x="3" y="4" width="7" height="16" rx="1" />
      <rect x="14" y="4" width="7" height="16" rx="1" />
      <path d="M10 12h4M12 9l3 3-3 3" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function PivotTableIcon({ className }: IconProps) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.6}>
      <rect x="3" y="3" width="18" height="18" rx="1.5" />
      <path d="M3 9h18M3 15h18M9 3v18" />
      <rect x="9" y="9" width="12" height="6" fill="currentColor" fillOpacity={0.1} />
    </svg>
  );
}

export function DataImportIcon({ className }: IconProps) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.6}>
      <path d="M4 16v2a2 2 0 002 2h12a2 2 0 002-2v-2" strokeLinecap="round" />
      <path d="M8 12l4 4 4-4M12 4v12" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function TextToNumberIcon({ className }: IconProps) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.6}>
      <path d="M4 7V5h8M8 5v14" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M16 8a2 2 0 012-2 2 2 0 012 2c0 3-4 3-4 5h4" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M16 18h4" strokeLinecap="round" />
    </svg>
  );
}

// ── Formulas Ribbon icons ────────────────────────────────────────────────────

export function FunctionIcon({ className }: IconProps) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8}>
      <path d="M18 4h-7a2 2 0 00-2 2v3H6l3 3-3 3h3v3a2 2 0 002 2h7" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function FinancialIcon({ className }: IconProps) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.6}>
      <path d="M12 2v2m0 16v2M7 7l1.5 1.5M15.5 15.5L17 17M5 12H3m18 0h-2M7 17l1.5-1.5M15.5 8.5L17 7" strokeLinecap="round" />
      <circle cx="12" cy="12" r="4" />
    </svg>
  );
}

export function LogicalIcon({ className }: IconProps) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.6}>
      <path d="M9 6H7a4 4 0 000 8h2M15 6h2a4 4 0 010 8h-2M9 10h6" strokeLinecap="round" />
    </svg>
  );
}

export function TextFunctionIcon({ className }: IconProps) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.6}>
      <path d="M4 7V5h16v2M10 5v14M14 19H8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function DateTimeIcon({ className }: IconProps) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.6}>
      <rect x="3" y="4" width="18" height="17" rx="2" />
      <path d="M16 2v4M8 2v4M3 10h18" strokeLinecap="round" />
      <path d="M8 14h.01M12 14h.01M16 14h.01M8 18h.01M12 18h.01" strokeLinecap="round" strokeWidth={2} />
    </svg>
  );
}

export function LookupIcon({ className }: IconProps) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.6}>
      <circle cx="11" cy="11" r="5" />
      <path d="M20 20l-3-3" strokeLinecap="round" />
      <path d="M9 11h4M11 9v4" strokeLinecap="round" />
    </svg>
  );
}

export function MathIcon({ className }: IconProps) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8}>
      <path d="M6 12h12M12 6v12" strokeLinecap="round" />
      <path d="M6 7l12 10M18 7L6 17" strokeLinecap="round" strokeOpacity={0.4} />
    </svg>
  );
}

export function StatisticsIcon({ className }: IconProps) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.6}>
      <path d="M3 20h18M6 20V10M10 20V6M14 20V13M18 20V4" strokeLinecap="round" />
    </svg>
  );
}

export function EngineeringIcon({ className }: IconProps) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.6}>
      <path d="M12 2a4 4 0 014 4v1h1a3 3 0 010 6h-1v1a4 4 0 01-8 0v-1H7a3 3 0 010-6h1V6a4 4 0 014-4z" strokeLinejoin="round" />
    </svg>
  );
}

export function InfoFunctionIcon({ className }: IconProps) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.6}>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 8v1M12 11v5" strokeLinecap="round" strokeWidth={2} />
    </svg>
  );
}

export function DatabaseFunctionIcon({ className }: IconProps) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.6}>
      <ellipse cx="12" cy="6" rx="8" ry="3" />
      <path d="M4 6v6c0 1.66 3.58 3 8 3s8-1.34 8-3V6" />
      <path d="M4 12v6c0 1.66 3.58 3 8 3s8-1.34 8-3v-6" />
    </svg>
  );
}

export function NameManagerIcon({ className }: IconProps) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.6}>
      <path d="M7 7h10M7 12h6M7 17h4" strokeLinecap="round" />
      <rect x="3" y="3" width="18" height="18" rx="2" />
    </svg>
  );
}

export function CrossTableIcon({ className }: IconProps) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.6}>
      <rect x="3" y="3" width="8" height="8" rx="1" />
      <rect x="13" y="13" width="8" height="8" rx="1" />
      <path d="M11 7h2a2 2 0 012 2v2" strokeLinecap="round" />
    </svg>
  );
}

export function LocateRefIcon({ className }: IconProps) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.6}>
      <circle cx="11" cy="11" r="6" />
      <path d="M20 20l-3.5-3.5" strokeLinecap="round" />
      <path d="M11 8v3l2 2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function RecalculateIcon({ className }: IconProps) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.6}>
      <path d="M4 4v5h5M20 20v-5h-5" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M20 9A8 8 0 006.93 5.93M4 15a8 8 0 0013.07 3.07" strokeLinecap="round" />
    </svg>
  );
}

export function RecentlyUsedIcon({ className }: IconProps) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.6}>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 7v5l3 3" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

// ── Collaboration Ribbon icons ────────────────────────────────────────────────

/** Comment / speech-bubble — WPS reference SVG (chat balloon with two lines). */
export function CommentIcon({ className }: IconProps) {
  return (
    <svg className={className} viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg">
      <g stroke="currentColor" strokeWidth="1.2" fill="none" strokeLinejoin="round">
        <path d="M2 1.5H14C14.2761 1.5 14.5 1.72386 14.5 2V12C14.5 12.2761 14.2761 12.5 14 12.5L4 12.5001L1.51625 14.4871C1.5097 14.4924 1.5 14.4877 1.5 14.4793V2C1.5 1.72386 1.72386 1.5 2 1.5Z" />
        <path d="M4.5 5.5H11.5" strokeLinecap="round" />
        <path d="M4.5 8.5H8.5" strokeLinecap="round" />
      </g>
    </svg>
  );
}

/** Protect Ranges — grid with a green lock badge in the bottom-right cell. */
export function ProtectRangeIcon({ className }: IconProps) {
  return (
    <svg className={className} viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg">
      <g stroke="#20804E" strokeWidth="1.2" fill="none" strokeLinejoin="round">
        <path d="M8.5 11C8.5 10.7239 8.72386 10.5 9 10.5H14C14.2761 10.5 14.5 10.7239 14.5 11V14C14.5 14.2761 14.2761 14.5 14 14.5H9C8.72386 14.5 8.5 14.2761 8.5 14V11Z" />
        <path d="M9.5 10.5V9.5C9.5 8.39543 10.3954 7.5 11.5 7.5V7.5C12.6046 7.5 13.5 8.39543 13.5 9.5V10.5" />
      </g>
      <g stroke="currentColor" strokeWidth="1.2" fill="none" strokeLinejoin="round">
        <path d="M14.5 7V2C14.5 1.72386 14.2761 1.5 14 1.5H2C1.72386 1.5 1.5 1.72386 1.5 2V14C1.5 14.2761 1.72386 14.5 2 14.5H7" />
        <path d="M5.5 1.5V14.5" />
        <path d="M1.5 5.5H14.5" />
      </g>
    </svg>
  );
}

/** History Record — clock face with a counter-clockwise rewind arrow. */
export function HistoryIcon({ className }: IconProps) {
  return (
    <svg className={className} viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg">
      <g stroke="currentColor" strokeWidth="1.2" fill="none" strokeLinejoin="round" strokeLinecap="round">
        <path d="M7.5 4.5V8.49382C7.5 8.49761 7.50214 8.50107 7.50553 8.50276L10.5 10" />
        <path d="M1.88864 5.25509C2.93705 2.9234 5.28015 1.2998 8.00246 1.2998C11.7028 1.2998 14.7025 4.2995 14.7025 7.9998C14.7025 11.7001 11.7028 14.6998 8.00246 14.6998C4.46792 14.6998 1.57263 11.9629 1.32031 8.49268" />
        <path d="M1.48242 2.5V5.49C1.48242 5.49552 1.4869 5.5 1.49242 5.5H4.48242" />
      </g>
    </svg>
  );
}

/** Comment + green "plus" badge — "New Comment" sub-item icon. */
export function NewCommentIcon({ className }: IconProps) {
  return (
    <svg className={className} viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg">
      <g stroke="currentColor" strokeWidth="1.2" fill="none" strokeLinejoin="round">
        <path d="M2 2H10.5C10.7761 2 11 2.22386 11 2.5V10.5C11 10.7761 10.7761 11 10.5 11L3.5 11L1.51625 12.4871C1.5097 12.4924 1.5 12.4877 1.5 12.4793V2.5C1.5 2.22386 1.72386 2 2 2" />
      </g>
      <g stroke="#20804E" strokeWidth="1.2" strokeLinecap="round">
        <path d="M13 4V8" />
        <path d="M11 6H15" />
      </g>
    </svg>
  );
}

/** Plain filled-style comment bubble — "All Comments" sub-item icon. */
export function AllCommentsIcon({ className }: IconProps) {
  return (
    <svg className={className} viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg">
      <g stroke="currentColor" strokeWidth="1.2" fill="none" strokeLinejoin="round">
        <path d="M2 1.5H14C14.2761 1.5 14.5 1.72386 14.5 2V12C14.5 12.2761 14.2761 12.5 14 12.5L4 12.5001L1.51625 14.4871C1.5097 14.4924 1.5 14.4877 1.5 14.4793V2C1.5 1.72386 1.72386 1.5 2 1.5Z" />
        <path d="M4.5 5.5H11.5" strokeLinecap="round" />
        <path d="M4.5 8.5H8.5" strokeLinecap="round" />
      </g>
    </svg>
  );
}

/** Comment + red "X" — "Delete Comments" sub-item icon. */
export function DeleteCommentsIcon({ className }: IconProps) {
  return (
    <svg className={className} viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg">
      <g stroke="currentColor" strokeWidth="1.2" fill="none" strokeLinejoin="round">
        <path d="M2 2H10.5C10.7761 2 11 2.22386 11 2.5V10.5C11 10.7761 10.7761 11 10.5 11L3.5 11L1.51625 12.4871C1.5097 12.4924 1.5 12.4877 1.5 12.4793V2.5C1.5 2.22386 1.72386 2 2 2" />
      </g>
      <g stroke="#E5484D" strokeWidth="1.3" strokeLinecap="round">
        <path d="M11 4L15 8" />
        <path d="M15 4L11 8" />
      </g>
    </svg>
  );
}

/** ← arrow for "Previous" / navigation. */
export function ArrowLeftIcon({ className }: IconProps) {
  return (
    <svg className={className} viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg">
      <g stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round">
        <path d="M14 8H2" />
        <path d="M6 4L2 8L6 12" />
      </g>
    </svg>
  );
}

/** → arrow for "Next" / navigation. */
export function ArrowRightIcon({ className }: IconProps) {
  return (
    <svg className={className} viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg">
      <g stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round">
        <path d="M2 8H14" />
        <path d="M10 4L14 8L10 12" />
      </g>
    </svg>
  );
}

/** Connect Collection Form — two overlapping cards/forms (front offset from
 *  back), matching the WPS reference. Drawn so the back card is visible
 *  through the top-left gap and the front card is the foreground rectangle. */
export function CollectFormIcon({ className }: IconProps) {
  return (
    <svg className={className} viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg">
      <g stroke="currentColor" strokeWidth="1.2" fill="none" strokeLinejoin="round">
        {/* Back card — anchored top-left. Bottom and right edges hidden behind
            the front card (drawn as an L-shape so the overlap reads cleanly). */}
        <path d="M3.5 1.5H10.5C10.7761 1.5 11 1.72386 11 2V5" />
        <path d="M5 5H3.5C3.22386 5 3 5.22386 3 5.5V12.5C3 12.7761 3.22386 13 3.5 13H5" />
        {/* Front card — full rectangle, offset to bottom-right. */}
        <rect x="5" y="3" width="8" height="11" rx="0.5" />
      </g>
    </svg>
  );
}

// ── View Ribbon icons (WPS reference SVGs, 16x16) ────────────────────────────

export function EyeProtectIcon({ className }: IconProps) {
  return (
    <svg
      className={className}
      viewBox="0 0 16 16"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
    >
      <g stroke="currentColor" strokeWidth="1.2" fill="none">
        <path
          d="M1 7.99612C3.69231 1.53464 12.3077 1.53461 14.9998 7.99614"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M1 7.99612C3.69231 14.4577 12.3077 14.4577 15 7.99613"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M10.1534 7.99616C10.1534 9.18569 9.18909 10.15 7.99955 10.15C6.81001 10.15 5.8457 9.18569 5.8457 7.99616C5.8457 6.80663 6.81001 5.84232 7.99955 5.84232C9.18909 5.84232 10.1534 6.80663 10.1534 7.99616Z"
          strokeLinejoin="round"
        />
      </g>
    </svg>
  );
}

export function CrosshairIcon({ className }: IconProps) {
  return (
    <svg
      className={className}
      viewBox="0 0 16 16"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
    >
      <g stroke="currentColor" strokeWidth="1.2" fill="none">
        <path
          d="M10 1.5H6C5.72386 1.5 5.5 1.72386 5.5 2V14C5.5 14.2761 5.72386 14.5 6 14.5H10C10.2761 14.5 10.5 14.2761 10.5 14V2C10.5 1.72386 10.2761 1.5 10 1.5Z"
          strokeLinecap="square"
          strokeLinejoin="round"
        />
        <path
          d="M1.5 6L1.5 10C1.5 10.2761 1.72386 10.5 2 10.5L14 10.5C14.2761 10.5 14.5 10.2761 14.5 10L14.5 6C14.5 5.72386 14.2761 5.5 14 5.5L2 5.5C1.72386 5.5 1.5 5.72386 1.5 6Z"
          strokeLinecap="square"
          strokeLinejoin="round"
        />
      </g>
    </svg>
  );
}

/** WPS "freeze up to row N" — middle green band + top/bottom grey caps. */
export function FreezeUpToRowIcon({ className }: IconProps) {
  return (
    <svg
      className={className}
      viewBox="0 0 16 16"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
    >
      <g stroke="#20804E" strokeWidth="1.2" fill="none">
        <path
          d="M7 10.4998L3.5 7.49976"
          strokeLinecap="round"
          strokeLinejoin="round"
          vectorEffect="non-scaling-stroke"
        />
        <path
          d="M13 10.4998L9.5 7.49976"
          strokeLinecap="round"
          strokeLinejoin="round"
          vectorEffect="non-scaling-stroke"
        />
        <path
          d="M1.5 9.99988L1.5 5.99988C1.5 5.72374 1.72386 5.49988 2 5.49988L13 5.49988C13.2761 5.49988 13.5 5.72374 13.5 5.99988L13.5 9.99988C13.5 10.276 13.2761 10.4999 13 10.4999L2 10.4999C1.72386 10.4999 1.5 10.276 1.5 9.99988Z"
          strokeLinejoin="round"
          vectorEffect="non-scaling-stroke"
        />
        <path
          d="M7.5 10.5L7.5 5.5"
          strokeLinejoin="round"
          vectorEffect="non-scaling-stroke"
        />
      </g>
      <g stroke="currentColor" strokeWidth="1.2" fill="none">
        <path
          d="M1.5 12L1.5 14C1.5 14.2761 1.72386 14.5 2 14.5L13 14.5C13.2761 14.5 13.5 14.2761 13.5 14L13.5 12M1.5 3.73611L1.5 2C1.5 1.72386 1.72386 1.5 2 1.5L13 1.5C13.2761 1.5 13.5 1.72386 13.5 2L13.5 4"
          strokeLinejoin="round"
          vectorEffect="non-scaling-stroke"
        />
      </g>
    </svg>
  );
}

/** WPS "freeze up to column N" — middle green band + left/right grey caps. */
export function FreezeUpToColumnIcon({ className }: IconProps) {
  return (
    <svg
      className={className}
      viewBox="0 0 16 16"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
    >
      <g stroke="#20804E" strokeWidth="1.2" fill="none">
        <path
          d="M10.5 7.00012L7.5 3.50012"
          strokeLinecap="round"
          strokeLinejoin="round"
          vectorEffect="non-scaling-stroke"
        />
        <path
          d="M10.5 13.0001L7.5 9.50012"
          strokeLinecap="round"
          strokeLinejoin="round"
          vectorEffect="non-scaling-stroke"
        />
        <path
          d="M10 1.5H6C5.72386 1.5 5.5 1.72386 5.5 2V13C5.5 13.2761 5.72386 13.5 6 13.5H10C10.2761 13.5 10.5 13.2761 10.5 13V2C10.5 1.72386 10.2761 1.5 10 1.5Z"
          strokeLinejoin="round"
          vectorEffect="non-scaling-stroke"
        />
        <path
          d="M10.5 7.5H5.5"
          strokeLinejoin="round"
          vectorEffect="non-scaling-stroke"
        />
      </g>
      <g stroke="currentColor" strokeWidth="1.2" fill="none">
        <path
          d="M4 1.5H2C1.72386 1.5 1.5 1.72386 1.5 2V13C1.5 13.2761 1.72386 13.5 2 13.5H4M12.2639 1.5H14C14.2761 1.5 14.5 1.72386 14.5 2V13C14.5 13.2761 14.2761 13.5 14 13.5H12"
          strokeLinejoin="round"
          vectorEffect="non-scaling-stroke"
        />
      </g>
    </svg>
  );
}

/** WPS "freeze top row" — green top half (frozen row) + grey bottom rest. */
export function FreezeTopRowIcon({ className }: IconProps) {
  return (
    <svg
      className={className}
      viewBox="0 0 16 16"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
    >
      <g stroke="currentColor" strokeWidth="1.2" fill="none">
        <path
          d="M1.5 7.5L1.5 12.9995C1.5 13.2757 1.72386 13.4995 2 13.4995L13 13.4995C13.2761 13.4995 13.5 13.2757 13.5 12.9995L13.5 7.5"
          strokeLinejoin="round"
          vectorEffect="non-scaling-stroke"
        />
        <path
          d="M7.5 7.49951L7.5 13.4995"
          strokeLinejoin="round"
          vectorEffect="non-scaling-stroke"
        />
      </g>
      <g stroke="#20804E" strokeWidth="1.2" fill="none">
        <path
          d="M7 6.99951L2 2"
          strokeLinejoin="round"
          vectorEffect="non-scaling-stroke"
        />
        <path
          d="M13 6.99951L8 2"
          strokeLinejoin="round"
          vectorEffect="non-scaling-stroke"
        />
        <path
          d="M1.5 7.49951L1.5 1.99951C1.5 1.72337 1.72386 1.49951 2 1.49951L13 1.49951C13.2761 1.49951 13.5 1.72337 13.5 1.99951L13.5 7.49951L1.5 7.49951Z"
          strokeLinejoin="round"
          vectorEffect="non-scaling-stroke"
        />
        <path
          d="M7.5 7.49951L7.5 1.49951"
          strokeLinejoin="round"
          vectorEffect="non-scaling-stroke"
        />
      </g>
    </svg>
  );
}

/** WPS "freeze first column" — green left half (frozen column) + grey right rest. */
export function FreezeFirstColumnIcon({ className }: IconProps) {
  return (
    <svg
      className={className}
      viewBox="0 0 16 16"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
    >
      <g stroke="currentColor" strokeWidth="1.2" fill="none">
        <path
          d="M7 13.4995H13C13.2761 13.4995 13.5 13.2757 13.5 12.9995V1.99951C13.5 1.72337 13.2761 1.49951 13 1.49951H7"
          strokeLinejoin="round"
          vectorEffect="non-scaling-stroke"
        />
        <path
          d="M7.5 7.49951H13.5"
          strokeLinejoin="round"
          vectorEffect="non-scaling-stroke"
        />
      </g>
      <g stroke="#20804E" strokeWidth="1.2" fill="none">
        <path
          d="M7 6.99951L2 2"
          strokeLinejoin="round"
          vectorEffect="non-scaling-stroke"
        />
        <path
          d="M7 12.9995L2 8"
          strokeLinejoin="round"
          vectorEffect="non-scaling-stroke"
        />
        <path
          d="M7.5 1.49951H2C1.72386 1.49951 1.5 1.72337 1.5 1.99951V12.9995C1.5 13.2757 1.72386 13.4995 2 13.4995H7.5V1.49951Z"
          strokeLinejoin="round"
          vectorEffect="non-scaling-stroke"
        />
        <path
          d="M7.5 7.49951H1.5"
          strokeLinejoin="round"
          vectorEffect="non-scaling-stroke"
        />
      </g>
    </svg>
  );
}

/** Unfreeze action — same 4-pane grid frame as FreezePanesIcon but stripped
 *  of the green sticky-quadrant accent, plus a small red X to signal "clear".
 *  Mirrors the WPS reference dropdown icon. */
export function UnfreezeIcon({ className }: IconProps) {
  return (
    <svg
      className={className}
      viewBox="0 0 16 16"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
    >
      <g stroke="currentColor" strokeWidth="1.2" fill="none">
        {/* Grid frame + center crosshair (neutral — no frozen quadrant) */}
        <rect x="1.5" y="1.5" width="12" height="12" rx="0.5" strokeLinejoin="round" />
        <path d="M1.5 7.5H13.5" strokeLinejoin="round" />
        <path d="M7.5 1.5V13.5" strokeLinejoin="round" />
      </g>
      {/* Red X badge at the lower-right cell to signal "unfreeze" */}
      <g stroke="#E5484D" strokeWidth="1.3" strokeLinecap="round">
        <path d="M10 10.5L13 13.5" />
        <path d="M13 10.5L10 13.5" />
      </g>
    </svg>
  );
}

export function FreezePanesIcon({ className }: IconProps) {
  return (
    <svg
      className={className}
      viewBox="0 0 16 16"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
    >
      <g stroke="currentColor" strokeWidth="1.2" fill="none">
        <path d="M13.5002 7.5H7.5" strokeLinejoin="round" />
        <path d="M7.5 13.5V7.5" strokeLinejoin="round" />
        <path
          d="M7.50017 1.5H13.0002C13.2763 1.5 13.5002 1.72386 13.5002 2V13C13.5002 13.2761 13.2763 13.5 13.0002 13.5H2.00001C1.72386 13.5 1.5 13.2761 1.50001 13L1.50008 7.5"
          strokeLinejoin="round"
        />
      </g>
      <g stroke="#20804E" strokeWidth="1.2" fill="none">
        <path d="M7 7L2 2" strokeLinejoin="round" />
        <path
          d="M7.50017 1.5H2.00016C1.72402 1.5 1.50016 1.72385 1.50016 1.99999L1.5 7.5H7.50017V1.5Z"
          strokeLinejoin="round"
        />
      </g>
    </svg>
  );
}

export function FullScreenIcon({ className }: IconProps) {
  return (
    <svg
      className={className}
      viewBox="0 0 16 16"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
    >
      <g stroke="#1F69E0" strokeWidth="1.2" fill="none">
        <path
          d="M10.5 1.5H14.49C14.4955 1.5 14.5 1.50448 14.5 1.51V5.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M1.5 10.5V14.49C1.5 14.4955 1.50448 14.5 1.51 14.5H5.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path d="M14 2L10.5 5.5" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M2 14L5.5 10.5" strokeLinecap="round" strokeLinejoin="round" />
      </g>
      <g stroke="currentColor" strokeWidth="1.2" fill="none">
        <path
          d="M5.5 1.5H2C1.72386 1.5 1.5 1.72386 1.5 2V5.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M14.5 10.5V14C14.5 14.2761 14.2761 14.5 14 14.5H10.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </g>
    </svg>
  );
}

/** WPS Exit-Full-Screen variant — 4 inward-pointing brackets with diagonal
 *  arrows converging from every corner to the centre. */
export function ExitFullScreenIcon({ className }: IconProps) {
  return (
    <svg
      className={className}
      viewBox="0 0 16 16"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
    >
      <g stroke="#1F69E0" strokeWidth="1.2" fill="none">
        <path
          d="M5.5 1.5V5.5H1.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M10.5 1.5V5.5H14.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M1.5 10.5H5.5V14.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M14.5 10.5H10.5V14.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path d="M2 2L5.5 5.5" strokeLinecap="round" />
        <path d="M14 2L10.5 5.5" strokeLinecap="round" />
        <path d="M2 14L5.5 10.5" strokeLinecap="round" />
        <path d="M14 14L10.5 10.5" strokeLinecap="round" />
      </g>
    </svg>
  );
}

export function ZoomIcon({ className }: IconProps) {
  return (
    <svg
      className={className}
      viewBox="0 0 16 16"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
    >
      <g stroke="currentColor" strokeWidth="1.2" fill="none">
        <path
          d="M1.5 4.5V2C1.5 1.72386 1.72386 1.5 2 1.5H4.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M11.5 1.5H14C14.2761 1.5 14.5 1.72386 14.5 2V4.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M1.5 11.5V14C1.5 14.2761 1.72386 14.5 2 14.5H4.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M14.5 11.5V14C14.5 14.2761 14.2761 14.5 14 14.5H11.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M11 4.5H5C4.72386 4.5 4.5 4.72386 4.5 5V11C4.5 11.2761 4.72386 11.5 5 11.5H11C11.2761 11.5 11.5 11.2761 11.5 11V5C11.5 4.72386 11.2761 4.5 11 4.5Z"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </g>
    </svg>
  );
}

export function InterlacedIcon({ className }: IconProps) {
  return (
    <svg
      className={className}
      viewBox="0 0 16 16"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
    >
      <g stroke="currentColor" strokeWidth="1.2" fill="none">
        <path
          d="M1.5 5V1.51C1.5 1.50448 1.50448 1.5 1.51 1.5H14.49C14.4955 1.5 14.5 1.50448 14.5 1.51V5"
          strokeLinejoin="round"
        />
        <path
          d="M1.5 11V14.49C1.5 14.4955 1.50448 14.5 1.51 14.5H14.49C14.4955 14.5 14.5 14.4955 14.5 14.49V11"
          strokeLinejoin="round"
        />
      </g>
      <g stroke="#418F1F" strokeWidth="1.2" fill="none">
        <path
          d="M14.5 5.5H1.5V10.5H14.5V5.5Z"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </g>
    </svg>
  );
}

/** Standalone tick / checkmark used inside the View ribbon's blue checkboxes. */
export function CheckmarkIcon({ className }: IconProps) {
  return (
    <svg
      className={className}
      viewBox="0 0 16 16"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
    >
      <path
        d="M3 8.5L6.5 12L13 5"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
        fill="none"
      />
    </svg>
  );
}

// ── Efficiency Ribbon icons ──────────────────────────────────────────────────

export function OptimizeIcon({ className }: IconProps) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.6}>
      <circle cx="12" cy="12" r="9" />
      <path d="M9 12l2 2 4-4" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M16 8l1-3 1 1-1 3-1-1z" strokeLinejoin="round" strokeWidth={1} />
    </svg>
  );
}

export function ExportPdfIcon({ className }: IconProps) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.6}>
      <path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z" strokeLinejoin="round" />
      <path d="M14 2v6h6" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M9 15h1.5a1.5 1.5 0 000-3H9v6M14 12v6M17 12h-3" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function ExportImageIcon({ className }: IconProps) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.6}>
      <rect x="3" y="3" width="18" height="18" rx="2" />
      <circle cx="8.5" cy="8.5" r="1.5" />
      <path d="M21 15l-5-5L5 21" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M16 21v-4M14 19h4" strokeLinecap="round" />
    </svg>
  );
}

export function ExportDbIcon({ className }: IconProps) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.6}>
      <ellipse cx="12" cy="6" rx="8" ry="3" />
      <path d="M4 6v4c0 1.66 3.58 3 8 3s8-1.34 8-3V6" />
      <path d="M4 10v4c0 1.66 3.58 3 8 3s8-1.34 8-3v-4" />
      <path d="M16 19l2 2 4-4" strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} />
    </svg>
  );
}

export function AutomateIcon({ className }: IconProps) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.6}>
      <path d="M12 2a10 10 0 100 20 10 10 0 000-20z" />
      <path d="M12 6v6l4 2" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M8 3.5l1.5 2.5M16 3.5L14.5 6" strokeLinecap="round" strokeOpacity={0.5} />
    </svg>
  );
}

export function DeveloperIcon({ className }: IconProps) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.6}>
      <polyline points="16 18 22 12 16 6" strokeLinecap="round" strokeLinejoin="round" />
      <polyline points="8 6 2 12 8 18" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function ShortcutsIcon({ className }: IconProps) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.6}>
      <rect x="2" y="6" width="5" height="5" rx="1" />
      <rect x="9" y="6" width="5" height="5" rx="1" />
      <rect x="16" y="6" width="6" height="5" rx="1" />
      <rect x="2" y="14" width="8" height="5" rx="1" />
      <rect x="12" y="14" width="10" height="5" rx="1" />
    </svg>
  );
}

/**
 * Insert Ribbon icons matching the kd-icon-* classes from WPS.
 * Each icon is a minimal SVG that visually matches the reference.
 */

interface IconProps {
  className?: string;
}

// kd-icon-sheet_pivot
export function PivotTableInsertIcon({ className }: IconProps) {
  return (
    <svg className={className} viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth={1}>
      <rect x="1.5" y="1.5" width="13" height="13" rx="1" />
      <path d="M1.5 5.5h13M5.5 1.5v13" />
      <rect x="5.5" y="5.5" width="9" height="9" fill="currentColor" fillOpacity={0.08} />
      <path d="M8 8l2 2M8 10l2-2" strokeLinecap="round" strokeWidth={0.9} />
    </svg>
  );
}

// kd-icon-cell_insert_right
export function CellInsertIcon({ className }: IconProps) {
  return (
    <svg className={className} viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth={1}>
      <rect x="1.5" y="2.5" width="7" height="11" rx="0.8" />
      <path d="M11 6l3 2.5-3 2.5M14 8.5h-5.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

// kd-icon-ranks
export function RowColIcon({ className }: IconProps) {
  return (
    <svg className={className} viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth={1}>
      <rect x="1.5" y="1.5" width="13" height="13" rx="1" />
      <path d="M1.5 5.5h13M1.5 10.5h13M5.5 1.5v13" />
    </svg>
  );
}

// kd-icon-tick_box (checkbox)
export function CheckboxInsertIcon({ className }: IconProps) {
  return (
    <svg className={className} viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth={1}>
      <rect x="2.5" y="2.5" width="11" height="11" rx="1.5" />
      <path d="M5 8l2.5 2.5L11 5.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

// kd-icon-drop_down_list
export function DropDownListIcon({ className }: IconProps) {
  return (
    <svg className={className} viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth={1}>
      <rect x="1.5" y="3.5" width="13" height="4" rx="0.8" />
      <path d="M3 10h10M3 13h7" strokeLinecap="round" />
      <path d="M11.5 5.5l1.5 1.5-1.5 1.5" strokeLinecap="round" strokeLinejoin="round" strokeWidth={0.9} />
    </svg>
  );
}

// kd-icon-pic (picture)
export function PictureInsertIcon({ className }: IconProps) {
  return (
    <svg className={className} viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth={1}>
      <rect x="1.5" y="2.5" width="13" height="11" rx="1" />
      <circle cx="5.5" cy="6" r="1.2" />
      <path d="M1.5 11l3.5-3.5 3 3 2-2 3.5 3.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

// kd-icon-chain (link)
export function LinkInsertIcon({ className }: IconProps) {
  return (
    <svg className={className} viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth={1}>
      <path d="M6.5 9.5a3.5 3.5 0 005 0l2-2a3.5 3.5 0 00-5-5L7.5 3.5" strokeLinecap="round" />
      <path d="M9.5 6.5a3.5 3.5 0 00-5 0l-2 2a3.5 3.5 0 005 5l1-1" strokeLinecap="round" />
    </svg>
  );
}

// kd-icon-math_omega (symbol)
export function SymbolInsertIcon({ className }: IconProps) {
  return (
    <svg className={className} viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth={1}>
      <path d="M8 3a4.5 4.5 0 00-4.5 4.5c0 2 1.2 3.7 3 4.5H4m8 0h-2.5c1.8-.8 3-2.5 3-4.5A4.5 4.5 0 008 3z" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

// kd-icon-doc_file (local files)
export function LocalFileIcon({ className }: IconProps) {
  return (
    <svg className={className} viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth={1}>
      <path d="M3 2h6l4 4v8a1 1 0 01-1 1H3a1 1 0 01-1-1V3a1 1 0 011-1z" strokeLinejoin="round" />
      <path d="M9 2v4h4" strokeLinejoin="round" />
      <path d="M5 8h6M5 11h4" strokeLinecap="round" />
    </svg>
  );
}

// kd-icon-bubble (comment)
export function CommentInsertIcon({ className }: IconProps) {
  return (
    <svg className={className} viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth={1}>
      <path d="M13 2H3a1 1 0 00-1 1v7a1 1 0 001 1h2v3l3-3h5a1 1 0 001-1V3a1 1 0 00-1-1z" strokeLinejoin="round" />
    </svg>
  );
}

// kd-icon-watermark (document watermark)
export function WatermarkInsertIcon({ className }: IconProps) {
  return (
    <svg className={className} viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth={1}>
      <path d="M2 12L6 4l2 5 2-3 2 4M2 12h12" strokeLinecap="round" strokeLinejoin="round" strokeOpacity={0.5} />
      <text x="3" y="11" fontSize="4" fill="currentColor" stroke="none" fontWeight="bold" opacity={0.6}>DRAFT</text>
    </svg>
  );
}

// kd-icon-shape_three (dashboard)
export function DashboardInsertIcon({ className }: IconProps) {
  return (
    <svg className={className} viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth={1}>
      <rect x="1.5" y="1.5" width="6" height="6" rx="0.8" />
      <rect x="8.5" y="1.5" width="6" height="3.5" rx="0.8" />
      <rect x="8.5" y="6.5" width="6" height="8" rx="0.8" />
      <rect x="1.5" y="8.5" width="6" height="6" rx="0.8" />
    </svg>
  );
}

// Chart icons
export function ChartColumnIcon({ className }: IconProps) {
  return (
    <svg className={className} viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth={1}>
      <rect x="2" y="8" width="3" height="5" rx="0.5" />
      <rect x="6.5" y="5" width="3" height="8" rx="0.5" />
      <rect x="11" y="3" width="3" height="10" rx="0.5" />
      <path d="M1.5 14h13" strokeLinecap="round" />
    </svg>
  );
}

export function ChartLineIcon({ className }: IconProps) {
  return (
    <svg className={className} viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth={1}>
      <path d="M1.5 12.5L5 8l3.5 2.5L11 4l3.5 4" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M1.5 14h13" strokeLinecap="round" />
    </svg>
  );
}

export function ChartPieIcon({ className }: IconProps) {
  return (
    <svg className={className} viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth={1}>
      <path d="M8 2a6 6 0 100 12A6 6 0 008 2z" />
      <path d="M8 2v6h6" />
      <path d="M8 8l-4.5 3.5" strokeLinecap="round" />
    </svg>
  );
}

export function ChartBarIcon({ className }: IconProps) {
  return (
    <svg className={className} viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth={1}>
      <rect x="2" y="2" width="5" height="3" rx="0.5" />
      <rect x="2" y="6.5" width="8" height="3" rx="0.5" />
      <rect x="2" y="11" width="11" height="3" rx="0.5" />
      <path d="M1.5 1.5v13" strokeLinecap="round" />
    </svg>
  );
}

export function ChartAreaIcon({ className }: IconProps) {
  return (
    <svg className={className} viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth={1}>
      <path d="M1.5 13L4 7l3 3 3-5 4 5v3H1.5z" fill="currentColor" fillOpacity={0.15} strokeLinejoin="round" />
      <path d="M1.5 14h13" strokeLinecap="round" />
    </svg>
  );
}

export function ChartScatterIcon({ className }: IconProps) {
  return (
    <svg className={className} viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth={1}>
      <circle cx="4" cy="10" r="1.2" fill="currentColor" stroke="none" />
      <circle cx="7" cy="5" r="1.2" fill="currentColor" stroke="none" />
      <circle cx="10" cy="8" r="1.2" fill="currentColor" stroke="none" />
      <circle cx="13" cy="4" r="1.2" fill="currentColor" stroke="none" />
      <circle cx="5.5" cy="12" r="1.2" fill="currentColor" stroke="none" />
      <path d="M1.5 14h13" strokeLinecap="round" />
    </svg>
  );
}

export function ChartStockIcon({ className }: IconProps) {
  return (
    <svg className={className} viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth={1}>
      <path d="M3 5v6M3 3v2M3 11v2" strokeLinecap="round" strokeWidth={1.5} />
      <path d="M7 3v8M7 2v1M7 11v2" strokeLinecap="round" strokeWidth={1.5} />
      <path d="M11 6v5M11 4v2M11 11v2" strokeLinecap="round" strokeWidth={1.5} />
    </svg>
  );
}

export function ChartRadarIcon({ className }: IconProps) {
  return (
    <svg className={className} viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth={1}>
      <polygon points="8,1.5 14,6 12,13 4,13 2,6" strokeLinejoin="round" />
      <polygon points="8,4 11.5,6.5 10,11 6,11 4.5,6.5" strokeLinejoin="round" fill="currentColor" fillOpacity={0.12} />
      <path d="M8 1.5v11.5M2 6l12 0M4.5 6.5l7 0M4 13l4-11.5 4 11.5" strokeOpacity={0.3} strokeLinecap="round" />
    </svg>
  );
}

export function ChartCombinationIcon({ className }: IconProps) {
  return (
    <svg className={className} viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth={1}>
      <rect x="2" y="9" width="2.5" height="4" rx="0.4" />
      <rect x="6" y="7" width="2.5" height="6" rx="0.4" />
      <rect x="10" y="4" width="2.5" height="9" rx="0.4" />
      <path d="M1.5 7L5 5l3.5 1.5L13 3" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M1.5 14h13" strokeLinecap="round" />
    </svg>
  );
}

export function ChartSparklineIcon({ className }: IconProps) {
  return (
    <svg className={className} viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth={1}>
      <path d="M1 10L4 7l2 2 3-4 3 3 2-2" strokeLinecap="round" strokeLinejoin="round" />
      <rect x="1" y="11.5" width="14" height="3" rx="0.5" fill="currentColor" fillOpacity={0.1} />
    </svg>
  );
}

// kd-icon-slicer — 3 horizontal filter bars with circle handles
export function SlicerIcon({ className }: IconProps) {
  return (
    <svg className={className} viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth={1}>
      <line x1="2" y1="4" x2="10" y2="4" strokeLinecap="round" />
      <circle cx="12" cy="4" r="1.5" fill="currentColor" stroke="none" />
      <line x1="6" y1="8" x2="14" y2="8" strokeLinecap="round" />
      <circle cx="4" cy="8" r="1.5" fill="currentColor" stroke="none" />
      <line x1="2" y1="12" x2="9" y2="12" strokeLinecap="round" />
      <circle cx="11" cy="12" r="1.5" fill="currentColor" stroke="none" />
    </svg>
  );
}

// Small chevron/caret for split buttons
export function CaretDownIcon({ className }: IconProps) {
  return (
    <svg className={className} viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth={1.5}>
      <path d="M3 4.5l3 3 3-3" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

// ── Picture dropdown menu icons (two-tone, exact WPS paths) ───────────────────
// Primary stroke #333333, accent stroke #BF5513. These cannot use currentColor.

// kd: "Place over Cells" menu item icon
export function PlaceOverCellsMenuIcon({ className }: IconProps) {
  return (
    <svg className={className} width="16" height="16" viewBox="0 0 16 16" fill="none">
      <g stroke="#333333" strokeWidth={1}>
        <path
          d="M4.5 14.5H2C1.72386 14.5 1.5 14.2761 1.5 14V2C1.5 1.72386 1.72386 1.5 2 1.5H14C14.2761 1.5 14.5 1.72386 14.5 2V12.3662"
          fill="none"
          strokeLinejoin="round"
        />
      </g>
      <g stroke="#BF5513" strokeWidth={1}>
        <path
          d="M6.5 6C6.5 6.82843 5.82843 7.5 5 7.5C4.17157 7.5 3.5 6.82843 3.5 6C3.5 5.17157 4.17157 4.5 5 4.5C5.82843 4.5 6.5 5.17157 6.5 6Z"
          fill="none"
          strokeLinejoin="round"
        />
        <path
          d="M10.1464 8.85348L4.5 14.4999H14C14.2761 14.4999 14.5 14.2761 14.5 13.9999V12.4999L10.8536 8.85348C10.6583 8.65822 10.3417 8.65822 10.1464 8.85348Z"
          fill="none"
          strokeLinejoin="round"
        />
      </g>
    </svg>
  );
}

// kd: "Place in Cell" menu item icon
export function PlaceInCellMenuIcon({ className }: IconProps) {
  return (
    <svg className={className} width="16" height="16" viewBox="0 0 16 16" fill="none">
      <g stroke="#333333" strokeWidth={1}>
        <path d="M3.5 14.5V1.5M12.5 6.5V1.5M14.5 3.5H1.5" strokeLinecap="round" strokeLinejoin="round" fill="none" />
        <path
          d="M14.5 12.5V7C14.5 6.72386 14.2761 6.5 14 6.5H7C6.72386 6.5 6.5 6.72386 6.5 7V12.0002V14C6.5 14.2761 6.72386 14.5 7 14.5H9.5"
          strokeLinejoin="round"
          fill="none"
        />
        <path d="M6.5 12.5H1.5" strokeLinecap="round" strokeLinejoin="round" fill="none" />
      </g>
      <g stroke="#BF5513" strokeWidth={1}>
        <path
          d="M10.5 9.5C10.5 10.0523 10.0523 10.5 9.5 10.5C8.94772 10.5 8.5 10.0523 8.5 9.5C8.5 8.94772 8.94772 8.5 9.5 8.5C10.0523 8.5 10.5 8.94772 10.5 9.5Z"
          fill="none"
          strokeLinejoin="round"
        />
        <path
          d="M13 11L9.5 14.5H14C14.2761 14.5 14.5 14.2761 14.5 14V12.5L13 11Z"
          fill="none"
          strokeLinejoin="round"
        />
      </g>
    </svg>
  );
}

// kd: submenu chevron (►) — secondary grey
export function SubmenuArrowIcon({ className }: IconProps) {
  return (
    <svg className={className} width="16" height="16" viewBox="0 0 16 16" fill="none">
      <path
        d="M6.5 4L10 7.99282V8.00738L6.5 12"
        stroke="#757575"
        strokeWidth={1.2}
        strokeLinecap="round"
        strokeLinejoin="round"
        fill="none"
      />
    </svg>
  );
}

// "Local" submenu icon — monitor / display
export function PictureLocalIcon({ className }: IconProps) {
  return (
    <svg className={className} width="16" height="16" viewBox="0 0 16 16" fill="none">
      <rect x="1.5" y="2.5" width="13" height="9" rx="1" stroke="#333333" strokeWidth={1} fill="none" />
      <path d="M5.5 14.5h5M8 11.5v3" stroke="#333333" strokeWidth={1} strokeLinecap="round" strokeLinejoin="round" fill="none" />
    </svg>
  );
}

// "Cloud Space" submenu icon — cloud
export function PictureCloudIcon({ className }: IconProps) {
  return (
    <svg className={className} width="16" height="16" viewBox="0 0 16 16" fill="none">
      <path
        d="M4.6 12.5h6.65a2.75 2.75 0 0 0 .55-5.44 3.75 3.75 0 0 0-7.32-.6A2.85 2.85 0 0 0 4.6 12.5Z"
        stroke="#333333"
        strokeWidth={1}
        strokeLinejoin="round"
        fill="none"
      />
    </svg>
  );
}

// Blue tick for "default" toggle items
export function MenuCheckIcon({ className }: IconProps) {
  return (
    <svg className={className} width="16" height="16" viewBox="0 0 16 16" fill="none">
      <path d="M3 8.5l3 3 7-7" stroke="#2D7BFF" strokeWidth={1.4} strokeLinecap="round" strokeLinejoin="round" fill="none" />
    </svg>
  );
}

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

export function CommentIcon({ className }: IconProps) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.6}>
      <path d="M21 15a2 2 0 01-2 2H7l-4 4V5a2 2 0 012-2h14a2 2 0 012 2z" strokeLinejoin="round" />
    </svg>
  );
}

export function ProtectRangeIcon({ className }: IconProps) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.6}>
      <path d="M12 2l8 4v5c0 4.97-3.4 9.63-8 11C7.4 20.63 4 15.97 4 11V6l8-4z" strokeLinejoin="round" />
      <path d="M9 12l2 2 4-4" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function HistoryIcon({ className }: IconProps) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.6}>
      <path d="M3 12a9 9 0 109-9H4" strokeLinecap="round" />
      <path d="M1 4l3 4 3-4" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M12 7v5l3 3" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function CollectFormIcon({ className }: IconProps) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.6}>
      <rect x="3" y="3" width="18" height="18" rx="2" />
      <path d="M7 8h10M7 12h6M7 16h4" strokeLinecap="round" />
      <circle cx="18" cy="16" r="3" fill="currentColor" fillOpacity={0.15} />
      <path d="M18 14.5v3M16.5 16h3" strokeLinecap="round" strokeWidth={1.4} />
    </svg>
  );
}

// ── View Ribbon icons ─────────────────────────────────────────────────────────

export function EyeProtectIcon({ className }: IconProps) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.6}>
      <path d="M1 12S5 5 12 5s11 7 11 7-4 7-11 7S1 12 1 12z" strokeLinejoin="round" />
      <circle cx="12" cy="12" r="3" />
      <path d="M12 9V7M12 17v-2M9 12H7M17 12h-2" strokeLinecap="round" strokeWidth={1.2} />
    </svg>
  );
}

export function CrosshairIcon({ className }: IconProps) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.6}>
      <path d="M12 2v20M2 12h20" strokeLinecap="round" strokeOpacity={0.5} />
      <rect x="5" y="5" width="14" height="14" rx="1" strokeOpacity={0.3} />
      <circle cx="12" cy="12" r="1.5" fill="currentColor" stroke="none" />
    </svg>
  );
}

export function FreezePanesIcon({ className }: IconProps) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.6}>
      <rect x="3" y="3" width="18" height="18" rx="1.5" />
      <path d="M3 9h18M9 3v18" />
      <path d="M9 9l3 3-3 3M12 9l3 3-3 3" strokeLinecap="round" strokeLinejoin="round" strokeOpacity={0.6} />
    </svg>
  );
}

export function FullScreenIcon({ className }: IconProps) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.6}>
      <path d="M8 3H5a2 2 0 00-2 2v3M21 8V5a2 2 0 00-2-2h-3M3 16v3a2 2 0 002 2h3M16 21h3a2 2 0 002-2v-3" strokeLinecap="round" />
    </svg>
  );
}

export function ZoomIcon({ className }: IconProps) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.6}>
      <circle cx="11" cy="11" r="6" />
      <path d="M20 20l-3-3" strokeLinecap="round" />
      <path d="M8 11h6M11 8v6" strokeLinecap="round" />
    </svg>
  );
}

export function GridlinesIcon({ className }: IconProps) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.4}>
      <rect x="3" y="3" width="18" height="18" rx="1" />
      <path d="M3 9h18M3 15h18M9 3v18M15 3v18" strokeOpacity={0.6} />
    </svg>
  );
}

export function HeadingsIcon({ className }: IconProps) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.6}>
      <rect x="3" y="3" width="18" height="5" rx="1" fill="currentColor" fillOpacity={0.1} />
      <rect x="3" y="3" width="5" height="18" rx="1" fill="currentColor" fillOpacity={0.1} />
      <path d="M3 8h18M8 3v18" strokeOpacity={0.7} />
    </svg>
  );
}

export function InterlacedIcon({ className }: IconProps) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.4}>
      <rect x="3" y="3" width="18" height="18" rx="1" />
      <rect x="3" y="7" width="18" height="4" fill="currentColor" fillOpacity={0.12} stroke="none" />
      <rect x="3" y="15" width="18" height="4" fill="currentColor" fillOpacity={0.12} stroke="none" />
      <path d="M3 7h18M3 11h18M3 15h18M3 19h18" strokeOpacity={0.4} />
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

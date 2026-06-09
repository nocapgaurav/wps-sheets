// Merge-menu glyphs for the WPS "Merge" dropdown. Monochrome (currentColor,
// 24-viewBox) to match both the reference dropdown's flat icons and the
// existing AppIcons style. Shapes adapted from rl_excel's two-tone merge
// glyphs (rl_components/excel) into rl_wps's single-tone convention.

interface IconProps {
  className?: string;
}

/** Merge & Center — one cell with content centred (arrows pulling inward). */
export function MergeCenterMenuIcon({ className }: IconProps) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
      <rect x="3" y="5" width="18" height="14" rx="1" stroke="currentColor" strokeWidth="1.4" />
      <path d="M9 12h6" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
      <path d="M12 9l-3 3 3 3M12 9l3 3-3 3" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

/** Merge the Same Cells — equal-value rows fused into one band. */
export function MergeSameCellsMenuIcon({ className }: IconProps) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
      <rect x="3" y="5" width="18" height="14" rx="1" stroke="currentColor" strokeWidth="1.4" />
      <path d="M3 14h18" stroke="currentColor" strokeWidth="1.4" />
      <path d="M12 5v6M12 14v5" stroke="currentColor" strokeWidth="1.4" strokeDasharray="2 2" />
    </svg>
  );
}

/** Merge Content — separate cells' content collapsed into one. */
export function MergeContentMenuIcon({ className }: IconProps) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
      <rect x="3" y="5" width="18" height="14" rx="1" stroke="currentColor" strokeWidth="1.4" />
      <path d="M7 9h4M7 12h4M7 15h7" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" />
      <path d="M15 9l3 0M16.5 9v6" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" />
    </svg>
  );
}

/** Merge by Row — each row fused across columns (arrows pointing right). */
export function MergeByRowMenuIcon({ className }: IconProps) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
      <rect x="3" y="5" width="18" height="14" rx="1" stroke="currentColor" strokeWidth="1.4" />
      <path d="M3 12h18" stroke="currentColor" strokeWidth="1.4" />
      <path d="M9 8.5l3 0M9 15.5l3 0" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" />
      <path d="M13 8.5l-1.5-1.2M13 8.5l-1.5 1.2" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

/** Unmerge Cells — a merged cell split back into separate cells. */
export function UnmergeCellsMenuIcon({ className }: IconProps) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
      <rect x="3" y="5" width="18" height="14" rx="1" stroke="currentColor" strokeWidth="1.4" />
      <path d="M12 5v14" stroke="currentColor" strokeWidth="1.4" />
      <path d="M9 12l3 0M9 12l1.4-1.4M9 12l1.4 1.4M15 12l-3 0M15 12l-1.4-1.4M15 12l-1.4 1.4" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

/** Split and Fill — split a merged cell and fill each part (down arrows). */
export function SplitAndFillMenuIcon({ className }: IconProps) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
      <rect x="3" y="5" width="18" height="14" rx="1" stroke="currentColor" strokeWidth="1.4" />
      <path d="M3 12h18" stroke="currentColor" strokeWidth="1.4" />
      <path d="M8 7.5v2.5M8 10l-1.2-1.2M8 10l1.2-1.2M16 7.5v2.5M16 10l-1.2-1.2M16 10l1.2-1.2" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

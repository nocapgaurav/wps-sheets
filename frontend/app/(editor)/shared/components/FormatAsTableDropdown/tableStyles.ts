// 25 "Recommended Style" presets for the WPS Format-as-Table dropdown.
//
// Data structure + colors plucked verbatim from
// `rl_ms_excel_scratch/frontend/components/ribbons/tableDesign/TableStylesDropdown/TableStylesDropdown.tsx`
// (lightStyles + first row of mediumStyles), reflowed to a single 5-col × 5-row
// "Recommended Style" grid. We DO NOT modify rl_excel — only copy + arrange.

export interface TableStyle {
  headerBackgroundColor: string;
  headerBorderTop: string;
  headerBorderBottom: string;
  headerLineColor: string;
  outerBorder: string;
  outerBorderBottom: string;
  columnBorder: string;
  evenRowBackgroundColor: string;
  oddRowBackgroundColor: string;
  cellLineColor: string;
  rowBorderColor: string;
  tooltip: string;
}

// ── 25 styles, ordered to fill a 5×5 grid row-by-row ──────────────────────
//
// Row 1: Light styles 1-5 (white body, colored header rule).
// Row 2: Light styles 6, 7, then 8-10 (colored solid headers).
// Row 3: Light styles 11-14 (colored solid headers continued) + Light 15.
// Row 4: Light styles 16-20 (with column borders).
// Row 5: Light 21 + Medium 1-4 (solid colored backgrounds, banded body).

export const RECOMMENDED_STYLES: TableStyle[] = [
  // ── Row 1 — Light: thin colored header rule, banded body ───────────────
  { headerBackgroundColor: '#ffffff', headerBorderTop: '#000000', headerBorderBottom: '#000000', headerLineColor: '#000000', outerBorder: 'none', outerBorderBottom: '#000000', columnBorder: 'none', evenRowBackgroundColor: '#d9d9d9', oddRowBackgroundColor: '#ffffff', cellLineColor: '#000000', rowBorderColor: 'none', tooltip: 'Light Grey, Table Style Light 1' },
  { headerBackgroundColor: '#ffffff', headerBorderTop: '#4c85a0', headerBorderBottom: '#4c85a0', headerLineColor: '#1d526b', outerBorder: 'none', outerBorderBottom: '#4c85a0', columnBorder: 'none', evenRowBackgroundColor: '#c0e4f5', oddRowBackgroundColor: '#ffffff', cellLineColor: '#1d526b', rowBorderColor: 'none', tooltip: 'Turquoise, Table Style Light 2' },
  { headerBackgroundColor: '#ffffff', headerBorderTop: '#e87533', headerBorderBottom: '#e87533', headerLineColor: '#c15a23', outerBorder: 'none', outerBorderBottom: '#e87533', columnBorder: 'none', evenRowBackgroundColor: '#fbe2d5', oddRowBackgroundColor: '#ffffff', cellLineColor: '#c15a23', rowBorderColor: 'none', tooltip: 'Light Orange, Table Style Light 3' },
  { headerBackgroundColor: '#ffffff', headerBorderTop: '#1b6e27', headerBorderBottom: '#1b6e27', headerLineColor: '#205a29', outerBorder: 'none', outerBorderBottom: '#1b6e27', columnBorder: 'none', evenRowBackgroundColor: '#c0f1c8', oddRowBackgroundColor: '#ffffff', cellLineColor: '#205a29', rowBorderColor: 'none', tooltip: 'Light Green, Table Style Light 4' },
  { headerBackgroundColor: '#ffffff', headerBorderTop: '#129fd5', headerBorderBottom: '#129fd5', headerLineColor: '#1a7ea4', outerBorder: 'none', outerBorderBottom: '#129fd5', columnBorder: 'none', evenRowBackgroundColor: '#caedfb', oddRowBackgroundColor: '#ffffff', cellLineColor: '#1a7ea4', rowBorderColor: 'none', tooltip: 'Turquoise, Table Style Light 5' },

  // ── Row 2 — More light tints + first solid-color styles ────────────────
  { headerBackgroundColor: '#ffffff', headerBorderTop: '#a12d94', headerBorderBottom: '#a12d94', headerLineColor: '#802e78', outerBorder: 'none', outerBorderBottom: '#a12d94', columnBorder: 'none', evenRowBackgroundColor: '#f2ceef', oddRowBackgroundColor: '#ffffff', cellLineColor: '#802e78', rowBorderColor: 'none', tooltip: 'Pink, Table Style Light 6' },
  { headerBackgroundColor: '#ffffff', headerBorderTop: '#62b146', headerBorderBottom: '#62b146', headerLineColor: '#498631', outerBorder: 'none', outerBorderBottom: '#62b146', columnBorder: 'none', evenRowBackgroundColor: '#daf2d0', oddRowBackgroundColor: '#ffffff', cellLineColor: '#498631', rowBorderColor: 'none', tooltip: 'Light Green, Table Style Light 7' },
  { headerBackgroundColor: '#000000', headerBorderTop: '#000000', headerBorderBottom: '#000000', headerLineColor: '#f8f8f8', outerBorder: '#000000', outerBorderBottom: '#000000', columnBorder: 'none', evenRowBackgroundColor: '#ffffff', oddRowBackgroundColor: '#ffffff', cellLineColor: '#000000', rowBorderColor: '#000000', tooltip: 'White, Table Style Light 8' },
  { headerBackgroundColor: '#145f82', headerBorderTop: '#145f82', headerBorderBottom: '#145f82', headerLineColor: '#ffffff', outerBorder: '#145f82', outerBorderBottom: '#145f82', columnBorder: 'none', evenRowBackgroundColor: '#ffffff', oddRowBackgroundColor: '#ffffff', cellLineColor: '#000000', rowBorderColor: '#145f82', tooltip: 'Dark Teal, Table Style Light 9' },
  { headerBackgroundColor: '#e87331', headerBorderTop: '#e87331', headerBorderBottom: '#e87331', headerLineColor: '#ffffff', outerBorder: '#e87331', outerBorderBottom: '#e87331', columnBorder: 'none', evenRowBackgroundColor: '#ffffff', oddRowBackgroundColor: '#ffffff', cellLineColor: '#000000', rowBorderColor: '#e87331', tooltip: 'Orange, Table Style Light 10' },

  // ── Row 3 — Solid color headers continued ──────────────────────────────
  { headerBackgroundColor: '#186c24', headerBorderTop: '#186c24', headerBorderBottom: '#186c24', headerLineColor: '#ffffff', outerBorder: '#186c24', outerBorderBottom: '#186c24', columnBorder: 'none', evenRowBackgroundColor: '#ffffff', oddRowBackgroundColor: '#ffffff', cellLineColor: '#000000', rowBorderColor: '#186c24', tooltip: 'Dark Green, Table Style Light 11' },
  { headerBackgroundColor: '#0f9ed5', headerBorderTop: '#0f9ed5', headerBorderBottom: '#0f9ed5', headerLineColor: '#ffffff', outerBorder: '#0f9ed5', outerBorderBottom: '#0f9ed5', columnBorder: 'none', evenRowBackgroundColor: '#ffffff', oddRowBackgroundColor: '#ffffff', cellLineColor: '#000000', rowBorderColor: '#0f9ed5', tooltip: 'Turquoise, Table Style Light 12' },
  { headerBackgroundColor: '#a02b93', headerBorderTop: '#a02b93', headerBorderBottom: '#a02b93', headerLineColor: '#ffffff', outerBorder: '#a02b93', outerBorderBottom: '#a02b93', columnBorder: 'none', evenRowBackgroundColor: '#ffffff', oddRowBackgroundColor: '#ffffff', cellLineColor: '#000000', rowBorderColor: '#a02b93', tooltip: 'Plum, Table Style Light 13' },
  { headerBackgroundColor: '#4ea72e', headerBorderTop: '#4ea72e', headerBorderBottom: '#4ea72e', headerLineColor: '#ffffff', outerBorder: '#4ea72e', outerBorderBottom: '#4ea72e', columnBorder: 'none', evenRowBackgroundColor: '#ffffff', oddRowBackgroundColor: '#ffffff', cellLineColor: '#000000', rowBorderColor: '#4ea72e', tooltip: 'Green, Table Style Light 14' },
  { headerBackgroundColor: '#ffffff', headerBorderTop: '#000000', headerBorderBottom: '#000000', headerLineColor: '#000000', outerBorder: '#000000', outerBorderBottom: '#000000', columnBorder: '#000000', evenRowBackgroundColor: '#d9d9d9', oddRowBackgroundColor: '#ffffff', cellLineColor: '#000000', rowBorderColor: 'none', tooltip: 'Light Grey, Table Style Light 15' },

  // ── Row 4 — Light styles with column borders ───────────────────────────
  { headerBackgroundColor: '#ffffff', headerBorderTop: '#176183', headerBorderBottom: '#176183', headerLineColor: '#000000', outerBorder: '#176183', outerBorderBottom: '#176183', columnBorder: '#176183', evenRowBackgroundColor: '#c0e4f5', oddRowBackgroundColor: '#ffffff', cellLineColor: '#000000', rowBorderColor: 'none', tooltip: 'Turquoise, Table Style Light 16' },
  { headerBackgroundColor: '#ffffff', headerBorderTop: '#e87533', headerBorderBottom: '#e87533', headerLineColor: '#000000', outerBorder: '#e87533', outerBorderBottom: '#e87533', columnBorder: '#e87533', evenRowBackgroundColor: '#fbe2d5', oddRowBackgroundColor: '#ffffff', cellLineColor: '#000000', rowBorderColor: 'none', tooltip: 'Light Orange, Table Style Light 17' },
  { headerBackgroundColor: '#ffffff', headerBorderTop: '#1b6e27', headerBorderBottom: '#1b6e27', headerLineColor: '#000000', outerBorder: '#1b6e27', outerBorderBottom: '#1b6e27', columnBorder: '#1b6e27', evenRowBackgroundColor: '#c0f1c8', oddRowBackgroundColor: '#ffffff', cellLineColor: '#000000', rowBorderColor: 'none', tooltip: 'Light Green, Table Style Light 18' },
  { headerBackgroundColor: '#ffffff', headerBorderTop: '#129fd5', headerBorderBottom: '#129fd5', headerLineColor: '#000000', outerBorder: '#129fd5', outerBorderBottom: '#129fd5', columnBorder: '#129fd5', evenRowBackgroundColor: '#caedfb', oddRowBackgroundColor: '#ffffff', cellLineColor: '#000000', rowBorderColor: 'none', tooltip: 'Turquoise, Table Style Light 19' },
  { headerBackgroundColor: '#ffffff', headerBorderTop: '#a12d94', headerBorderBottom: '#a12d94', headerLineColor: '#000000', outerBorder: '#a12d94', outerBorderBottom: '#a12d94', columnBorder: '#a12d94', evenRowBackgroundColor: '#f2ceef', oddRowBackgroundColor: '#ffffff', cellLineColor: '#000000', rowBorderColor: 'none', tooltip: 'Pink, Table Style Light 20' },

  // ── Row 5 — Light 21 + Medium 1-4 (solid headers, banded body) ──────────
  { headerBackgroundColor: '#ffffff', headerBorderTop: '#62b146', headerBorderBottom: '#62b146', headerLineColor: '#000000', outerBorder: '#62b146', outerBorderBottom: '#62b146', columnBorder: '#62b146', evenRowBackgroundColor: '#daf2d0', oddRowBackgroundColor: '#ffffff', cellLineColor: '#000000', rowBorderColor: 'none', tooltip: 'Light Green, Table Style Light 21' },
  { headerBackgroundColor: '#000000', headerBorderTop: '#000000', headerBorderBottom: '#000000', headerLineColor: '#ffffff', outerBorder: '#000000', outerBorderBottom: '#000000', columnBorder: 'none', evenRowBackgroundColor: '#d9d9d9', oddRowBackgroundColor: '#ffffff', cellLineColor: '#000000', rowBorderColor: 'none', tooltip: 'Light Grey, Table Style Medium 1' },
  { headerBackgroundColor: '#145f82', headerBorderTop: '#45afe2', headerBorderBottom: 'none', headerLineColor: '#ffffff', outerBorder: '#45afe2', outerBorderBottom: '#45afe2', columnBorder: 'none', evenRowBackgroundColor: '#c0e4f5', oddRowBackgroundColor: '#ffffff', cellLineColor: '#000000', rowBorderColor: 'none', tooltip: 'Dark Teal, Table Style Medium 2' },
  { headerBackgroundColor: '#e87331', headerBorderTop: '#f1aa84', headerBorderBottom: 'none', headerLineColor: '#ffffff', outerBorder: '#f1aa84', outerBorderBottom: '#f1aa84', columnBorder: 'none', evenRowBackgroundColor: '#fbe2d5', oddRowBackgroundColor: '#ffffff', cellLineColor: '#000000', rowBorderColor: 'none', tooltip: 'Orange, Table Style Medium 3' },
  { headerBackgroundColor: '#186c24', headerBorderTop: '#47d65c', headerBorderBottom: 'none', headerLineColor: '#ffffff', outerBorder: '#47d65c', outerBorderBottom: '#47d65c', columnBorder: 'none', evenRowBackgroundColor: '#c0f1c8', oddRowBackgroundColor: '#ffffff', cellLineColor: '#000000', rowBorderColor: 'none', tooltip: 'Dark Green, Table Style Medium 4' },
];

// Helper used by previews (and the apply path) — pick the most prominent
// row-border color across the style's possible source fields. Mirrors
// `getPreviewRowBorderColor` in rl_excel `TableStylesDropdown.tsx`.
export function getPreviewRowBorderColor(style: TableStyle): string {
  if (style.rowBorderColor !== 'none') return style.rowBorderColor;
  if (style.columnBorder !== 'none') return style.columnBorder;
  if (style.outerBorderBottom !== 'none') return style.outerBorderBottom;
  if (style.outerBorder !== 'none') return style.outerBorder;
  if (style.headerBorderBottom !== 'none') return style.headerBorderBottom;
  return 'none';
}

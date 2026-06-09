/**
 * TypeScript types mirroring the PageSetup Pydantic schemas.
 *
 * PageSetup       → full resource (GET + write responses)
 * PageSetupUpdate → PUT request body (full-replacement upsert)
 *
 * No Create type — GET auto-creates with defaults.
 * No List type — 1:1 with sheet.
 */

export type PaperSize = "a4" | "letter" | "legal" | "a3" | "a5" | "custom";
export type Orientation = "portrait" | "landscape";

export interface PageSetup {
  id: number;
  sheet_id: number;
  paper_size: string;
  paper_width_mm: number | null;
  paper_height_mm: number | null;
  orientation: string;
  margin_top_mm: number;
  margin_right_mm: number;
  margin_bottom_mm: number;
  margin_left_mm: number;
  margin_header_mm: number;
  margin_footer_mm: number;
  header_left: string | null;
  header_center: string | null;
  header_right: string | null;
  footer_left: string | null;
  footer_center: string | null;
  footer_right: string | null;
  print_area: string | null;
  print_titles_rows: string | null;
  print_titles_cols: string | null;
  scale_percent: number;
  fit_to_pages_wide: number;
  fit_to_pages_tall: number;
  black_and_white: boolean;
  draft_quality: boolean;
  print_gridlines: boolean;
  print_headings: boolean;
}

export interface PageSetupUpdate {
  paper_size?: PaperSize | null;
  paper_width_mm?: number | null;
  paper_height_mm?: number | null;
  orientation?: Orientation | null;
  margin_top_mm?: number | null;
  margin_right_mm?: number | null;
  margin_bottom_mm?: number | null;
  margin_left_mm?: number | null;
  margin_header_mm?: number | null;
  margin_footer_mm?: number | null;
  header_left?: string | null;
  header_center?: string | null;
  header_right?: string | null;
  footer_left?: string | null;
  footer_center?: string | null;
  footer_right?: string | null;
  print_area?: string | null;
  print_titles_rows?: string | null;
  print_titles_cols?: string | null;
  scale_percent?: number | null;
  fit_to_pages_wide?: number | null;
  fit_to_pages_tall?: number | null;
  black_and_white?: boolean | null;
  draft_quality?: boolean | null;
  print_gridlines?: boolean | null;
  print_headings?: boolean | null;
}

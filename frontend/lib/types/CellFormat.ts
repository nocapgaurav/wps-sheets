/**
 * TypeScript types mirroring the CellFormat Pydantic schemas.
 *
 * CellFormat       → full resource (embedded in CellOut.format)
 * CellFormatCreate → accepted when applying a format via POST /cells/format
 */

export type NumberFormatKey =
  | "general"
  | "number"
  | "currency"
  | "accounting"
  | "date"
  | "time"
  | "percentage"
  | "fraction"
  | "scientific"
  | "text"
  | "special"
  | "custom";

export type BorderStyle = "none" | "thin" | "medium" | "thick" | "dashed" | "dotted";

export interface CellFormat {
  id: number;
  font_family: string | null;
  font_size: number | null;
  bold: boolean;
  italic: boolean;
  underline: boolean;
  strikethrough: boolean;
  text_color: string | null;
  fill_color: string | null;
  h_align: "left" | "center" | "right" | null;
  v_align: "top" | "middle" | "bottom" | null;
  wrap: boolean;
  number_format: NumberFormatKey | null;
  number_format_pattern: string | null;
  border_top: BorderStyle | null;
  border_right: BorderStyle | null;
  border_bottom: BorderStyle | null;
  border_left: BorderStyle | null;
  border_color: string | null;
}

export interface CellFormatCreate {
  font_family?: string | null;
  font_size?: number | null;
  bold?: boolean;
  italic?: boolean;
  underline?: boolean;
  strikethrough?: boolean;
  text_color?: string | null;
  fill_color?: string | null;
  h_align?: "left" | "center" | "right" | null;
  v_align?: "top" | "middle" | "bottom" | null;
  wrap?: boolean;
  number_format?: NumberFormatKey | null;
  number_format_pattern?: string | null;
  border_top?: BorderStyle | null;
  border_right?: BorderStyle | null;
  border_bottom?: BorderStyle | null;
  border_left?: BorderStyle | null;
  border_color?: string | null;
}

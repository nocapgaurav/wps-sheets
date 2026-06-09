/**
 * TypeScript types mirroring the CellFormat Pydantic schemas.
 *
 * CellFormat       → full resource (embedded in CellOut.format)
 * CellFormatCreate → accepted when applying a format via POST /cells/format
 */

/** WPS Wrap dropdown modes. NULL on the wire is treated as "overflow". */
export type TextOverflowMode = "overflow" | "wrap" | "truncate";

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

// Full Excel border line-style set (keys ≤16 chars to fit the DB column).
export type BorderStyle =
  | "none"
  | "hair"
  | "thin"
  | "medium"
  | "thick"
  | "dashed"
  | "dotted"
  | "double"
  | "dashdot"
  | "dashdotdot"
  | "mdashed"
  | "mdashdot"
  | "mdashdotdot"
  | "slantdashdot";

/** Border line styles selectable as the "pen" (everything except "none"). */
export type BorderLineStyle = Exclude<BorderStyle, "none">;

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
  text_overflow: TextOverflowMode | null;
  number_format: NumberFormatKey | null;
  number_format_pattern: string | null;
  border_top: BorderStyle | null;
  border_right: BorderStyle | null;
  border_bottom: BorderStyle | null;
  border_left: BorderStyle | null;
  border_color: string | null;
  /** Per-edge colour overrides — NULL falls back to border_color, then black. */
  border_color_top: string | null;
  border_color_right: string | null;
  border_color_bottom: string | null;
  border_color_left: string | null;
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
  text_overflow?: TextOverflowMode | null;
  number_format?: NumberFormatKey | null;
  number_format_pattern?: string | null;
  border_top?: BorderStyle | null;
  border_right?: BorderStyle | null;
  border_bottom?: BorderStyle | null;
  border_left?: BorderStyle | null;
  border_color?: string | null;
  border_color_top?: string | null;
  border_color_right?: string | null;
  border_color_bottom?: string | null;
  border_color_left?: string | null;
}

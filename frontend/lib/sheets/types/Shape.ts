/**
 * TypeScript types mirroring the Shape Pydantic schemas.
 *
 * Shape       → full resource (GET + write responses)
 * ShapeCreate → POST /api/sheets/sheets/{sheet_id}/shapes request body
 * ShapeUpdate → PATCH /api/sheets/shapes/{id} request body (all optional)
 * ShapeList   → paginated list { items, total, page }
 */

export type ShapeKind =
  | "rectangle"
  | "rounded_rectangle"
  | "ellipse"
  | "triangle"
  | "line"
  | "arrow"
  | "double_arrow"
  | "diamond"
  | "pentagon"
  | "hexagon"
  | "star"
  | "callout"
  | "speech_bubble"
  | "flowchart_process"
  | "flowchart_decision"
  | "flowchart_terminator"
  | "freeform";

export type StrokeStyle = "solid" | "dashed" | "dotted";
export type TextAlign = "left" | "center" | "right";

export interface Shape {
  id: number;
  sheet_id: number;
  anchor_row: number;
  anchor_col: number;
  offset_x_px: number;
  offset_y_px: number;
  width_px: number;
  height_px: number;
  kind: ShapeKind;
  path_json: string | null;
  fill_color: string | null;
  fill_opacity: number;
  stroke_color: string;
  stroke_width_px: number;
  stroke_style: StrokeStyle;
  rotation_deg: number;
  z_index: number;
  text: string | null;
  text_color: string | null;
  font_family: string | null;
  font_size: number | null;
  font_bold: boolean;
  font_italic: boolean;
  text_align: TextAlign | null;
  created_at: string;
  updated_at: string;
}

export interface ShapeCreate {
  anchor_row: number;
  anchor_col: number;
  offset_x_px?: number;
  offset_y_px?: number;
  width_px: number;
  height_px: number;
  kind: ShapeKind;
  path_json?: string | null;
  fill_color?: string | null;
  fill_opacity?: number;
  stroke_color: string;
  stroke_width_px: number;
  stroke_style?: StrokeStyle;
  rotation_deg?: number;
  z_index?: number;
  text?: string | null;
  text_color?: string | null;
  font_family?: string | null;
  font_size?: number | null;
  font_bold?: boolean;
  font_italic?: boolean;
  text_align?: TextAlign | null;
}

export interface ShapeUpdate {
  anchor_row?: number | null;
  anchor_col?: number | null;
  offset_x_px?: number | null;
  offset_y_px?: number | null;
  width_px?: number | null;
  height_px?: number | null;
  kind?: ShapeKind | null;
  path_json?: string | null;
  fill_color?: string | null;
  fill_opacity?: number | null;
  stroke_color?: string | null;
  stroke_width_px?: number | null;
  stroke_style?: StrokeStyle | null;
  rotation_deg?: number | null;
  z_index?: number | null;
  text?: string | null;
  text_color?: string | null;
  font_family?: string | null;
  font_size?: number | null;
  font_bold?: boolean | null;
  font_italic?: boolean | null;
  text_align?: TextAlign | null;
}

export interface ShapeList {
  items: Shape[];
  total: number;
  page: number;
}

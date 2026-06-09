/**
 * TypeScript types mirroring the DocumentWatermark Pydantic schemas.
 *
 * DocumentWatermark       → full resource (GET + PUT response)
 * DocumentWatermarkUpsert → PUT request body (upsert — creates if absent, updates if exists)
 * DocumentWatermarkDelete → DELETE response body
 *
 * No List type — 1:1 with workbook (zero or one per workbook).
 * No Create type — PUT is upsert.
 */

export type WatermarkKind = "text" | "image";

export interface DocumentWatermark {
  id: number;
  workbook_id: number;
  kind: WatermarkKind;
  text: string | null;
  font_family: string | null;
  font_size: number | null;
  font_color: string | null;
  font_bold: boolean | null;
  font_italic: boolean | null;
  opacity: number;
  rotation_deg: number;
  layout: string;
  image_url: string | null;
  image_scale_percent: number | null;
  created_at: string;
  updated_at: string;
}

export interface DocumentWatermarkUpsert {
  kind?: WatermarkKind | null;
  text?: string | null;
  font_family?: string | null;
  font_size?: number | null;
  font_color?: string | null;
  font_bold?: boolean | null;
  font_italic?: boolean | null;
  opacity?: number | null;
  rotation_deg?: number | null;
  layout?: string | null;
  image_url?: string | null;
  image_scale_percent?: number | null;
}

export interface DocumentWatermarkDeleteOut {
  deleted: boolean;
}

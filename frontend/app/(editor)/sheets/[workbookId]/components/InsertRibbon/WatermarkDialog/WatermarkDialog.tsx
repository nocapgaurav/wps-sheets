"use client";

/**
 * WatermarkDialog — text watermark editor for the active workbook.
 * Mirrors WPS Sheets' Document Watermark modal: text, opacity, rotation,
 * layout. Saves via useUpsertWatermark (PUT — one row per workbook).
 */

import { useRef, useState } from "react";
import Modal from "@/app/(editor)/shared/components/Modal";
import { useUpsertWatermark, useWatermark, useDeleteWatermark } from "@/sheets/hooks/useWatermark";

interface WatermarkDialogProps {
  onClose: () => void;
  workbookId: number | null;
}

export function WatermarkDialog({ onClose, workbookId }: WatermarkDialogProps) {
  const { watermark } = useWatermark(workbookId);
  const { trigger: upsert } = useUpsertWatermark(workbookId ?? 0);
  const { trigger: deleteWm } = useDeleteWatermark(workbookId ?? 0);

  const [mode, setMode] = useState<"text" | "image">(watermark?.kind === "image" ? "image" : "text");
  const [text, setText] = useState(watermark?.text ?? "");
  // Backend stores opacity as int percentage 0-100.
  const [opacity, setOpacity] = useState<number>(watermark?.opacity ?? 30);
  const [rotation, setRotation] = useState<number>(watermark?.rotation_deg ?? -30);
  const [layout, setLayout] = useState<string>(watermark?.layout ?? "diagonal");
  const [imageUrl, setImageUrl] = useState<string | null>(watermark?.image_url ?? null);
  const [imageScale, setImageScale] = useState<number>(watermark?.image_scale_percent ?? 100);
  const [saving, setSaving] = useState(false);
  const fileRef = useRef<HTMLInputElement | null>(null);

  const onPickImage = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    e.target.value = "";
    if (!f) return;
    const reader = new FileReader();
    reader.onload = () => setImageUrl(String(reader.result || ""));
    reader.readAsDataURL(f);
  };

  async function handleSave() {
    if (!workbookId) return onClose();
    setSaving(true);
    try {
      await upsert({
        kind: mode,
        text: mode === "text" ? text : "",
        font_family: "Calibri",
        font_size: 48,
        font_color: "#999999",
        font_bold: false,
        font_italic: false,
        opacity,
        rotation_deg: rotation,
        layout,
        image_url: mode === "image" ? imageUrl : null,
        image_scale_percent: mode === "image" ? imageScale : null,
      });
    } finally {
      setSaving(false);
      onClose();
    }
  }

  async function handleRemove() {
    if (!workbookId) return onClose();
    await deleteWm().catch(() => {});
    onClose();
  }

  return (
    <Modal
      open
      onClose={onClose}
      title="Document Watermark"
      width={460}
      footer={
        <>
          {watermark && (
            <button
              type="button"
              className="mr-auto rounded px-3 py-1 text-xs text-red-600 hover:bg-red-50"
              onClick={handleRemove}
            >
              Remove
            </button>
          )}
          <button
            type="button"
            className="rounded px-3 py-1 text-xs text-wps-text-secondary hover:bg-gray-100"
            onClick={onClose}
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={(mode === "text" ? !text.trim() : !imageUrl) || saving}
            onClick={handleSave}
            className="rounded bg-wps-sheets-green px-3 py-1 text-xs text-white disabled:opacity-50"
          >
            {saving ? "Saving…" : "OK"}
          </button>
        </>
      }
    >
      <div className="flex flex-col gap-3 p-1">
        <div className="flex gap-3 text-xs">
          <label className="flex cursor-pointer items-center gap-1">
            <input
              type="radio"
              checked={mode === "text"}
              onChange={() => setMode("text")}
            />
            <span>Text</span>
          </label>
          <label className="flex cursor-pointer items-center gap-1">
            <input
              type="radio"
              checked={mode === "image"}
              onChange={() => setMode("image")}
            />
            <span>Image</span>
          </label>
        </div>

        {mode === "text" ? (
          <label className="flex flex-col gap-1">
            <span className="text-xs text-wps-text-secondary">Watermark text</span>
            <input
              type="text"
              value={text}
              onChange={(e) => setText(e.target.value)}
              autoFocus
              placeholder="CONFIDENTIAL"
              className="rounded border border-wps-border px-2 py-1 text-sm focus:border-wps-sheets-green focus:outline-none"
            />
          </label>
        ) : (
          <div className="flex flex-col gap-2">
            <input
              ref={fileRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={onPickImage}
              aria-label="Pick watermark image"
            />
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              className="rounded border border-wps-border px-2 py-1 text-xs hover:bg-gray-100"
            >
              Choose image…
            </button>
            {imageUrl && (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={imageUrl}
                alt="watermark preview"
                style={{ maxHeight: 80, alignSelf: "flex-start", borderRadius: 4, border: "1px solid #eee" }}
              />
            )}
            <label className="flex flex-col gap-1">
              <span className="text-xs text-wps-text-secondary">Image scale ({imageScale}%)</span>
              <input
                type="range"
                min={10}
                max={400}
                step={10}
                value={imageScale}
                onChange={(e) => setImageScale(parseInt(e.target.value, 10))}
              />
            </label>
          </div>
        )}
        <label className="flex flex-col gap-1">
          <span className="text-xs text-wps-text-secondary">Opacity ({opacity}%)</span>
          <input
            type="range"
            min={5}
            max={100}
            step={5}
            value={opacity}
            onChange={(e) => setOpacity(parseInt(e.target.value, 10))}
          />
        </label>
        <label className="flex flex-col gap-1">
          <span className="text-xs text-wps-text-secondary">Rotation ({rotation}°)</span>
          <input
            type="range"
            min="-90"
            max="90"
            step="5"
            value={rotation}
            onChange={(e) => setRotation(parseInt(e.target.value, 10))}
          />
        </label>
        <label className="flex flex-col gap-1">
          <span className="text-xs text-wps-text-secondary">Layout</span>
          <select
            value={layout}
            onChange={(e) => setLayout(e.target.value)}
            className="rounded border border-wps-border px-2 py-1 text-sm focus:border-wps-sheets-green focus:outline-none"
          >
            <option value="diagonal">Diagonal</option>
            <option value="horizontal">Horizontal</option>
            <option value="tile">Tile</option>
          </select>
        </label>
      </div>
    </Modal>
  );
}

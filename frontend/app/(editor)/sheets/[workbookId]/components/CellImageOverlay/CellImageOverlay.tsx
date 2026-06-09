"use client";

/**
 * CellImageOverlay — selectable / draggable / 8-handle-resizable image overlay
 * that matches WPS Sheets' on-grid picture UX:
 *  - click to select (green outline + 8 handles)
 *  - body drag = move; handle drag = directional resize
 *  - top-right hover button opens a small dropdown:
 *      "Place the Picture in Cell" / "Place All Pictures in Cells"
 *  - delete button + bottom-right pill
 *
 * For "persisted" images (id prefixed `srv:`) the parent is expected to
 * forward final geometry to the backend via onCommit; this component itself
 * stays presentational.
 */

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";

export interface CellImage {
  id: string;
  dataUrl: string;
  anchorRow: number;
  anchorCol: number;
  offsetX: number;
  offsetY: number;
  width: number;
  height: number;
  placedInCell?: boolean;
}

type HandleDir = "nw" | "n" | "ne" | "e" | "se" | "s" | "sw" | "w";

interface CellImageOverlayProps {
  images: CellImage[];
  getColLeft: (col: number) => number;
  getRowTop: (row: number) => number;
  /** Column width and row height lookups — needed for "Place in Cell" snap. */
  getColWidth?: (col: number) => number;
  getRowHeight?: (row: number) => number;
  onChange: (id: string, patch: Partial<CellImage>) => void;
  onDelete: (id: string) => void;
  onCommit?: (id: string, before: CellImage, after: CellImage) => void;
  /** Place a single picture in its anchor cell (snap to cell bounds). */
  onPlaceInCell?: (id: string) => void;
  /** Place ALL pictures in their anchor cells. */
  onPlaceAllInCells?: () => void;
}

export function CellImageOverlay({
  images,
  getColLeft,
  getRowTop,
  getColWidth,
  getRowHeight,
  onChange,
  onDelete,
  onCommit,
  onPlaceInCell,
  onPlaceAllInCells,
}: CellImageOverlayProps) {
  const [selectedId, setSelectedId] = useState<string | null>(null);

  // Deselect when clicking outside any image (use capture so we still see it
  // before the grid swallows the event).
  useEffect(() => {
    if (!selectedId) return;
    const off = (e: MouseEvent) => {
      const t = e.target as HTMLElement | null;
      if (!t?.closest?.("[data-img-overlay-root]")) setSelectedId(null);
    };
    window.addEventListener("mousedown", off, true);
    return () => window.removeEventListener("mousedown", off, true);
  }, [selectedId]);

  // Delete the selected image with Delete/Backspace (the on-image × button was
  // removed to match WPS's handles-only selected chrome). Capture-phase +
  // stopPropagation so the grid's own Delete-clears-cells handler doesn't also
  // fire. Ignore when the user is typing in an input/textarea/contenteditable.
  useEffect(() => {
    if (!selectedId) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Delete" && e.key !== "Backspace") return;
      // Don't run the destructive image-delete shortcut while the lightbox /
      // any modal dialog is open — Delete there must not nuke the selection.
      if (document.querySelector('[data-image-lightbox], [role="dialog"][aria-modal="true"]')) return;
      const t = e.target as HTMLElement | null;
      const tag = t?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || t?.isContentEditable) return;
      e.preventDefault();
      e.stopPropagation();
      const id = selectedId;
      setSelectedId(null);
      onDelete(id);
    };
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
  }, [selectedId, onDelete]);

  return (
    <>
      {images.map((img) => (
        <ImageItem
          key={img.id}
          img={img}
          left={getColLeft(img.anchorCol) + img.offsetX}
          top={getRowTop(img.anchorRow) + img.offsetY}
          selected={selectedId === img.id}
          onSelect={() => setSelectedId(img.id)}
          onChange={onChange}
          onCommit={onCommit}
          onPlaceInCell={onPlaceInCell}
          onPlaceAllInCells={onPlaceAllInCells}
          getColWidth={getColWidth}
          getRowHeight={getRowHeight}
        />
      ))}
    </>
  );
}

interface ImageItemProps {
  img: CellImage;
  left: number;
  top: number;
  selected: boolean;
  onSelect: () => void;
  onChange: (id: string, patch: Partial<CellImage>) => void;
  onCommit?: (id: string, before: CellImage, after: CellImage) => void;
  onPlaceInCell?: (id: string) => void;
  onPlaceAllInCells?: () => void;
  getColWidth?: (col: number) => number;
  getRowHeight?: (row: number) => number;
}

function ImageItem({
  img,
  left,
  top,
  selected,
  onSelect,
  onChange,
  onCommit,
  onPlaceInCell,
  onPlaceAllInCells,
  getColWidth,
  getRowHeight,
}: ImageItemProps) {
  // Snapshot the image's state at the start of every drag/resize so we can
  // emit it via onCommit when the gesture ends.
  const dragRef = useRef<{
    startX: number; startY: number; baseOX: number; baseOY: number;
    before: CellImage;
  } | null>(null);
  const resizeRef = useRef<{
    dir: HandleDir; startX: number; startY: number;
    baseW: number; baseH: number; baseOX: number; baseOY: number;
    before: CellImage;
  } | null>(null);
  const latestRef = useRef<CellImage>(img);
  latestRef.current = img;

  const [hovered, setHovered] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const menuAnchorRef = useRef<HTMLButtonElement | null>(null);
  const [menuPos, setMenuPos] = useState<{ left: number; top: number } | null>(null);

  const handleBodyPointerDown = useCallback(
    (e: React.PointerEvent) => {
      // Ignore clicks on inner buttons/handles.
      if ((e.target as HTMLElement).closest("[data-img-handle], [data-img-btn]")) return;
      e.stopPropagation();
      onSelect();
      if (img.placedInCell) return; // locked-in-cell images don't drag
      dragRef.current = {
        startX: e.clientX,
        startY: e.clientY,
        baseOX: img.offsetX,
        baseOY: img.offsetY,
        before: { ...img },
      };
      (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    },
    [img, onSelect],
  );

  const handlePointerMove = useCallback(
    (e: React.PointerEvent) => {
      if (dragRef.current) {
        const dx = e.clientX - dragRef.current.startX;
        const dy = e.clientY - dragRef.current.startY;
        onChange(img.id, {
          offsetX: dragRef.current.baseOX + dx,
          offsetY: dragRef.current.baseOY + dy,
        });
        return;
      }
      const r = resizeRef.current;
      if (!r) return;
      const dx = e.clientX - r.startX;
      const dy = e.clientY - r.startY;
      let { baseW: w, baseH: h, baseOX: ox, baseOY: oy } = r;
      const dir = r.dir;
      const minW = 24;
      const minH = 24;

      if (dir.includes("e")) w = Math.max(minW, r.baseW + dx);
      if (dir.includes("s")) h = Math.max(minH, r.baseH + dy);
      if (dir.includes("w")) {
        const newW = Math.max(minW, r.baseW - dx);
        ox = r.baseOX + (r.baseW - newW);
        w = newW;
      }
      if (dir.includes("n")) {
        const newH = Math.max(minH, r.baseH - dy);
        oy = r.baseOY + (r.baseH - newH);
        h = newH;
      }
      onChange(img.id, { width: w, height: h, offsetX: ox, offsetY: oy });
    },
    [img.id, onChange],
  );

  const handlePointerUp = useCallback(
    (e: React.PointerEvent) => {
      const before = dragRef.current?.before ?? resizeRef.current?.before;
      dragRef.current = null;
      resizeRef.current = null;
      try { (e.currentTarget as HTMLElement).releasePointerCapture(e.pointerId); } catch {
        // capture wasn't always set on this element (e.g. resize handle), ignore
      }
      if (before && onCommit) {
        const after = latestRef.current;
        const changed =
          before.offsetX !== after.offsetX ||
          before.offsetY !== after.offsetY ||
          before.width !== after.width ||
          before.height !== after.height;
        if (changed) onCommit(after.id, before, after);
      }
    },
    [onCommit],
  );

  const startResize = useCallback(
    (dir: HandleDir) => (e: React.PointerEvent) => {
      e.stopPropagation();
      if (img.placedInCell) return;
      resizeRef.current = {
        dir,
        startX: e.clientX,
        startY: e.clientY,
        baseW: img.width,
        baseH: img.height,
        baseOX: img.offsetX,
        baseOY: img.offsetY,
        before: { ...img },
      };
      (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    },
    [img],
  );

  // Position the portal dropdown beneath the trigger button.
  useEffect(() => {
    if (!menuOpen) return;
    const rect = menuAnchorRef.current?.getBoundingClientRect();
    if (rect) setMenuPos({ left: rect.left - 160, top: rect.bottom + 6 });
  }, [menuOpen]);

  // Close the dropdown on outside click.
  useEffect(() => {
    if (!menuOpen) return;
    const off = (e: MouseEvent) => {
      const t = e.target as HTMLElement;
      if (!t.closest("[data-img-menu], [data-img-btn]")) setMenuOpen(false);
    };
    window.addEventListener("mousedown", off, true);
    return () => window.removeEventListener("mousedown", off, true);
  }, [menuOpen]);

  // If the image is "placed in cell", snap visual size to its anchor cell.
  let renderW = img.width;
  let renderH = img.height;
  if (img.placedInCell && getColWidth && getRowHeight) {
    renderW = getColWidth(img.anchorCol);
    renderH = getRowHeight(img.anchorRow);
  }

  const showHandles = selected && !img.placedInCell;
  const showButtons = (selected || hovered) && !img.placedInCell;

  // Strip the #placeInCell=1 sentinel before painting (kept in src_url so the
  // mode persists across reloads — see PicturePopover).
  const cleanSrc = img.dataUrl.replace(/#placeInCell=1$/, "");
  const [lightboxOpen, setLightboxOpen] = useState(false);

  // For placed-in-cell mode the image is rendered with object-fit: contain,
  // which letterboxes inside the cell. To pin the "expand" icon to the actual
  // image's top-right corner (NOT the cell's), we need the image's natural
  // aspect ratio + the contained rect.
  const [naturalDims, setNaturalDims] = useState<{ w: number; h: number } | null>(null);
  const containedRect = useMemo(() => {
    if (!img.placedInCell || !naturalDims) return null;
    const aspect = naturalDims.w / naturalDims.h;
    const cellAspect = renderW / renderH;
    let w: number;
    let h: number;
    if (aspect > cellAspect) {
      w = renderW;
      h = renderW / aspect;
    } else {
      h = renderH;
      w = renderH * aspect;
    }
    const offX = (renderW - w) / 2;
    const offY = (renderH - h) / 2;
    return { left: offX, top: offY, width: w, height: h };
  }, [img.placedInCell, naturalDims, renderW, renderH]);

  return (
    <>
      <div
        data-img-overlay-root
        data-img-id={img.id}
        style={{
          position: "absolute",
          left,
          top,
          width: renderW,
          height: renderH,
          cursor: img.placedInCell ? "default" : "move",
          zIndex: 40,
          border: selected
            ? "2px solid #1a8754"
            : hovered
              ? "1px solid #1a8754"
              : "1px solid transparent",
          boxSizing: "border-box",
        }}
        onPointerDown={handleBodyPointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onMouseEnter={() => setHovered(true)}
        onMouseLeave={() => setHovered(false)}
      >
        {/* eslint-disable-next-line @next/next/no-img-element -- user-inserted data-URL image, next/image not appropriate */}
        <img
          src={cleanSrc}
          alt=""
          draggable={false}
          onLoad={(e) => {
            const t = e.currentTarget;
            setNaturalDims({ w: t.naturalWidth || 1, h: t.naturalHeight || 1 });
          }}
          style={{
            width: "100%",
            height: "100%",
            display: "block",
            userSelect: "none",
            pointerEvents: "none",
            objectFit: img.placedInCell ? "contain" : "fill",
          }}
        />

        {/* "Larger view" affordance — small dark circular button anchored to
            the top-right corner of the IMAGE's contained rect (not the cell's
            bounds). Always visible so it's discoverable inside tiny cells. */}
        {img.placedInCell && containedRect && (
          <LargerViewIconButton
            anchor={{
              right: renderW - (containedRect.left + containedRect.width) + 4,
              top: containedRect.top + 4,
            }}
            onOpen={() => setLightboxOpen(true)}
          />
        )}

        {/* Top-right "Place in cell" dropdown button */}
        {showButtons && (
          <button
            ref={menuAnchorRef}
            type="button"
            data-img-btn
            onPointerDown={(e) => e.stopPropagation()}
            onClick={(e) => {
              e.stopPropagation();
              setMenuOpen((v) => !v);
            }}
            style={{
              position: "absolute",
              top: -36,
              right: 0,
              display: "inline-flex",
              alignItems: "center",
              gap: 4,
              padding: "5px 8px",
              minWidth: 44,
              minHeight: 28,
              background: "rgba(13,13,13,0.06)",
              color: "#0d0d0d",
              border: "none",
              borderRadius: 4,
              fontSize: 13,
              cursor: "pointer",
            }}
            aria-label="Place picture in cell"
            title="Place picture in cell"
          >
            <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
              <path
                d="M4.5 14.5H2C1.72 14.5 1.5 14.28 1.5 14V2C1.5 1.72 1.72 1.5 2 1.5H14C14.28 1.5 14.5 1.72 14.5 2V12.37"
                stroke="#333"
                strokeLinejoin="round"
                fill="none"
              />
              <path
                d="M6.5 6C6.5 6.83 5.83 7.5 5 7.5C4.17 7.5 3.5 6.83 3.5 6C3.5 5.17 4.17 4.5 5 4.5C5.83 4.5 6.5 5.17 6.5 6Z"
                stroke="#BF5513"
                strokeLinejoin="round"
                fill="none"
              />
              <path
                d="M10.15 8.85L4.5 14.5H14C14.28 14.5 14.5 14.28 14.5 14V12.5L10.85 8.85C10.66 8.66 10.34 8.66 10.15 8.85Z"
                stroke="#BF5513"
                strokeLinejoin="round"
                fill="none"
              />
            </svg>
            <svg width="12" height="12" viewBox="0 0 16 16" fill="none">
              <path
                d="M12 6.5L8 10L4 6.5"
                stroke="#757575"
                strokeWidth="1.2"
                strokeLinecap="round"
                strokeLinejoin="round"
                fill="none"
              />
            </svg>
          </button>
        )}

        {/* WPS shows handles-only chrome on a selected picture — no on-image
            delete cross. Delete is via the Delete/Backspace key (handled in the
            parent CellImageOverlay). */}

        {/* 8 resize handles */}
        {showHandles && (
          <>
            {(
              [
                ["nw", -5, -5, "nwse-resize"],
                ["n",  "calc(50% - 5px)", -5, "ns-resize"],
                ["ne", "calc(100% - 5px)", -5, "nesw-resize"],
                ["e",  "calc(100% - 5px)", "calc(50% - 5px)", "ew-resize"],
                ["se", "calc(100% - 5px)", "calc(100% - 5px)", "nwse-resize"],
                ["s",  "calc(50% - 5px)",  "calc(100% - 5px)", "ns-resize"],
                ["sw", -5, "calc(100% - 5px)", "nesw-resize"],
                ["w",  -5, "calc(50% - 5px)", "ew-resize"],
              ] as Array<[HandleDir, number | string, number | string, string]>
            ).map(([dir, l, t, cursor]) => (
              <div
                key={dir}
                data-img-handle
                onPointerDown={startResize(dir)}
                onPointerMove={handlePointerMove}
                onPointerUp={handlePointerUp}
                style={{
                  position: "absolute",
                  left: l,
                  top: t,
                  width: 10,
                  height: 10,
                  borderRadius: 999,
                  background: "#1a8754",
                  border: "1.5px solid #fff",
                  cursor,
                  zIndex: 41,
                }}
              />
            ))}
          </>
        )}
      </div>

      {menuOpen && menuPos &&
        createPortal(
          <div
            data-img-menu
            style={{
              position: "fixed",
              left: menuPos.left,
              top: menuPos.top,
              minWidth: 182,
              padding: "6px 2px 2px",
              background: "#fff",
              border: "1px solid rgba(13,13,13,0.12)",
              borderRadius: 8,
              boxShadow: "0 12px 32px rgba(13,13,13,0.08)",
              zIndex: 1000,
              fontSize: 13,
              color: "#0d0d0d",
            }}
          >
            <MenuRow
              label="Place the Picture in Cell"
              onClick={() => {
                onPlaceInCell?.(img.id);
                setMenuOpen(false);
              }}
            />
            <MenuRow
              label="Place All Pictures in Cells"
              onClick={() => {
                onPlaceAllInCells?.();
                setMenuOpen(false);
              }}
            />
          </div>,
          document.body,
        )}

      {lightboxOpen && createPortal(
        <ImageLightbox src={cleanSrc} onClose={() => setLightboxOpen(false)} />,
        document.body,
      )}
    </>
  );
}

interface ImageLightboxProps {
  src: string;
  onClose: () => void;
}

function ImageLightbox({ src, onClose }: ImageLightboxProps) {
  const [zoom, setZoom] = useState(1);
  const [rotate, setRotate] = useState(0);
  const [flipped, setFlipped] = useState(false);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      if (e.key === "+" || e.key === "=") setZoom((z) => Math.min(8, z + 0.25));
      if (e.key === "-" || e.key === "_") setZoom((z) => Math.max(0.25, z - 0.25));
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const downloadHref = src;

  return (
    <div
      data-image-lightbox
      role="dialog"
      aria-modal="true"
      onMouseDown={(e) => e.stopPropagation()}
      style={{
        position: "fixed",
        inset: 0,
        background: "rgba(0,0,0,0.86)",
        // Lightbox sits above modals (10000) so it covers any open dialog
        // when invoked from "Click for Larger View".
        zIndex: 11000,
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      {/* Close (top-right) */}
      <button
        type="button"
        onClick={onClose}
        aria-label="Close"
        style={{
          position: "absolute",
          top: 16,
          right: 16,
          width: 32,
          height: 32,
          borderRadius: 6,
          border: "none",
          background: "rgba(255,255,255,0.08)",
          color: "#fff",
          fontSize: 18,
          cursor: "pointer",
        }}
      >
        ×
      </button>

      {/* Left / right nav (single-image: just visual) */}
      <button
        type="button"
        aria-label="Previous"
        style={{
          position: "absolute",
          left: 24,
          top: "50%",
          transform: "translateY(-50%)",
          width: 40,
          height: 40,
          borderRadius: 999,
          background: "rgba(255,255,255,0.08)",
          color: "#fff",
          border: "none",
          cursor: "pointer",
          fontSize: 18,
        }}
      >
        ‹
      </button>
      <button
        type="button"
        aria-label="Next"
        style={{
          position: "absolute",
          right: 24,
          top: "50%",
          transform: "translateY(-50%)",
          width: 40,
          height: 40,
          borderRadius: 999,
          background: "rgba(255,255,255,0.08)",
          color: "#fff",
          border: "none",
          cursor: "pointer",
          fontSize: 18,
        }}
      >
        ›
      </button>

      <div
        style={{
          maxWidth: "85vw",
          maxHeight: "78vh",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        {/* eslint-disable-next-line @next/next/no-img-element -- user image, data URL */}
        <img
          src={src}
          alt=""
          draggable={false}
          style={{
            maxWidth: "100%",
            maxHeight: "100%",
            transform: `scale(${zoom}) rotate(${rotate}deg) scaleX(${flipped ? -1 : 1})`,
            transition: "transform 0.15s",
            userSelect: "none",
          }}
        />
      </div>

      {/* Bottom toolbar (mirrors the WPS reference layout) */}
      <div
        style={{
          position: "absolute",
          bottom: 24,
          left: "50%",
          transform: "translateX(-50%)",
          display: "flex",
          alignItems: "center",
          gap: 8,
          padding: "10px 16px",
          background: "rgba(34,34,34,0.85)",
          color: "#fff",
          borderRadius: 12,
          fontSize: 13,
        }}
      >
        <span style={{ minWidth: 32, textAlign: "center" }}>1/1</span>
        <LightboxBtn label="Fit" onClick={() => setZoom(1)}>
          ⤢
        </LightboxBtn>
        <LightboxBtn label="Zoom in" onClick={() => setZoom((z) => Math.min(8, z + 0.25))}>
          +
        </LightboxBtn>
        <LightboxBtn label="Zoom out" onClick={() => setZoom((z) => Math.max(0.25, z - 0.25))}>
          −
        </LightboxBtn>
        <LightboxBtn label="Rotate" onClick={() => setRotate((r) => (r + 90) % 360)}>
          ⟳
        </LightboxBtn>
        <LightboxBtn label="Flip" onClick={() => setFlipped((v) => !v)}>
          ⇋
        </LightboxBtn>
        <a
          href={downloadHref}
          download
          title="Download"
          style={{
            display: "inline-flex",
            alignItems: "center",
            justifyContent: "center",
            width: 28,
            height: 28,
            borderRadius: 6,
            color: "#fff",
            textDecoration: "none",
            background: "transparent",
          }}
        >
          ↓
        </a>
        <span style={{ minWidth: 48, textAlign: "right", color: "rgba(255,255,255,0.85)" }}>
          {Math.round(zoom * 100)}%
        </span>
      </div>
    </div>
  );
}

function LargerViewIconButton({
  onOpen,
  anchor,
}: {
  onOpen: () => void;
  anchor?: { top: number; right: number };
}) {
  const [tipHovered, setTipHovered] = useState(false);
  const top = anchor?.top ?? 4;
  const right = anchor?.right ?? 4;
  return (
    <>
      <button
        type="button"
        data-img-btn
        aria-label="Click for Larger View"
        title="Click for Larger View"
        onPointerDown={(e) => e.stopPropagation()}
        onMouseEnter={() => setTipHovered(true)}
        onMouseLeave={() => setTipHovered(false)}
        onClick={(e) => {
          e.stopPropagation();
          onOpen();
        }}
        style={{
          position: "absolute",
          top,
          right,
          width: 22,
          height: 22,
          borderRadius: 999,
          background: "rgba(13,13,13,0.78)",
          color: "#fff",
          border: "none",
          padding: 0,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          cursor: "pointer",
          zIndex: 50,
        }}
      >
        <svg width="12" height="12" viewBox="0 0 16 16" fill="none">
          <path
            d="M9.5 2.5h4v4M13.5 2.5l-5 5M6.5 13.5h-4v-4M2.5 13.5l5-5"
            stroke="#fff"
            strokeWidth="1.4"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </button>
      {tipHovered && (
        <div
          style={{
            position: "absolute",
            left: "50%",
            top: "100%",
            transform: "translate(-50%, 10px)",
            padding: "8px 14px",
            background: "#fff",
            color: "#0d0d0d",
            border: "1px solid rgba(13,13,13,0.08)",
            borderRadius: 8,
            boxShadow: "0 6px 24px rgba(13,13,13,0.12)",
            fontSize: 13,
            whiteSpace: "nowrap",
            pointerEvents: "none",
            zIndex: 100,
          }}
        >
          Click for Larger View
        </div>
      )}
    </>
  );
}

function LightboxBtn({
  children,
  label,
  onClick,
}: {
  children: React.ReactNode;
  label: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      title={label}
      style={{
        width: 28,
        height: 28,
        borderRadius: 6,
        background: "transparent",
        color: "#fff",
        border: "none",
        cursor: "pointer",
        fontSize: 16,
      }}
    >
      {children}
    </button>
  );
}

function MenuRow({ label, onClick }: { label: string; onClick: () => void }) {
  const [hover, setHover] = useState(false);
  return (
    <div
      onClick={onClick}
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
      style={{
        padding: "5px 8px",
        margin: "0 0 4px",
        borderRadius: 4,
        cursor: "pointer",
        background: hover ? "rgba(13,13,13,0.04)" : "transparent",
        lineHeight: "22px",
      }}
    >
      {label}
    </div>
  );
}

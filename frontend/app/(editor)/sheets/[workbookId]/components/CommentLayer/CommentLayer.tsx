"use client";

// Imperative comment surface owned by page.tsx. Renders:
//   • A red-triangle marker on every cell with ≥1 comment (positioned via
//     getBoundingClientRect on the host cell).
//   • The FloatingCommentTile when the user opens a thread (either by
//     clicking a marker, or via "New Comment" / "All Comments" from the
//     Collaboration ribbon).
//
// Exposes an imperative handle so page.tsx can call openCreate / openView
// without having to wire prop drilling deep into the grid hierarchy.

import { createPortal } from "react-dom";
import {
  forwardRef,
  useCallback,
  useEffect,
  useImperativeHandle,
  useMemo,
  useRef,
  useState,
} from "react";
import { FloatingCommentTile } from "./FloatingCommentTile";
import { freezeOverlayState } from "@/sheets/utils/freezeOverlay";
import { useComments } from "@/sheets/hooks/useComments";
import type { Comment } from "@/sheets/types/Comment";
import type { UndoEntry } from "@/sheets/hooks/useUndoRedo";

export interface CommentLayerHandle {
  /** Opens the floating-tile composer on the active cell (New Comment). */
  openCreateOnActive: () => void;
  /** Opens the comment thread (view mode) on a specific cell — used by the
   *  Previous/Next comment navigation. */
  openViewOn: (row: number, col: number) => void;
  /** Opens a "sticky" thread tile (view mode) tied to an All Comments card —
   *  it does NOT self-close on outside-click/Esc; the page closes it (via
   *  closeTile) when the card is deselected or the selection moves away. */
  openStickyOn: (row: number, col: number) => void;
  /** Opens a hover-mode thread tile (view mode) on the given cell — auto-
   *  closes ~1s after the pointer leaves (see scheduleHoverClose). Used by
   *  cell-wide hover to preview the comment without committing to it. */
  openHoverOn: (row: number, col: number) => void;
  /** Starts the hover-tile auto-close timer. Pages call this when the cell-
   *  hover moves off a commented cell so the tile fades cleanly without
   *  popping closed mid-pointer-move. */
  scheduleHoverClose: () => void;
  /** Closes any open tile — used by the page to keep the sticky tile in sync
   *  with the active sidebar card. */
  closeTile: () => void;
  /** Opens the right-side "All Comments" sidebar (page.tsx owns its state
   *  so the sidebar can sit in-flow alongside the grid instead of overlay). */
  openSidebar: () => void;
}

interface CommentLayerProps {
  sheetId: number | null;
  /** 1-based currently active cell — comments are anchored here when the
   *  user invokes "New Comment" / "All Comments" from the ribbon. */
  activeRow: number;
  activeCol: number;
  /** Cell-rect resolver. Returns the cell's screen position (page coords)
   *  in pixels, or null if it's not in the rendered viewport. Used by the
   *  floating tile (which is positioned in viewport space so it can extend
   *  beyond the cell-area). */
  getCellRect: (
    row: number,
    col: number,
  ) => { top: number; left: number; width: number; height: number } | null;
  /** Logical (pre-zoom, pre-scroll) cell rect within the grid's inner content
   *  div — used for the corner markers, which are portaled INTO that div so
   *  they ride scroll + CSS zoom natively (no JS sync, no compositor lag). */
  getCellLogicalRect: (
    row: number,
    col: number,
  ) => { top: number; left: number; width: number; height: number };
  /** Visible cell-area bounds (viewport coords) so the floating tile can be
   *  hidden when its anchor cell scrolls under the headers / ribbon. */
  getCellAreaBounds: () => {
    top: number;
    left: number;
    right: number;
    bottom: number;
  } | null;
  /** Called when "All Comments" is invoked. Parent owns the sidebar state +
   *  render so the panel can be an in-flow sibling of the grid (instead of
   *  a fixed-position overlay that covers the toolbar + canvas). */
  onOpenSidebar: () => void;
  /** Fired after a thread is resolved from the floating tile (for the toast). */
  onResolved?: () => void;
  /** Freeze counts — a corner marker in a frozen row/col must stay glued to its
   *  cell while the body scrolls (it lives in the natively-scrolled content, so
   *  it needs the same scroll compensation the canvas/selection use). */
  frozenRows?: number;
  frozenCols?: number;
  /** "Freeze First Column/Row" collapses leading cols/rows to zero — those are
   *  scrolled-away columns whose markers must NOT show or pin into the frozen
   *  band. A cell with col ≤ clippedCols (or row ≤ clippedRows) is hidden. */
  clippedCols?: number;
  clippedRows?: number;
  /** Content-coord x/y where the scrollable area begins (the frozen band's far
   *  edge, incl. row-header / col-header offset). Used to hide a marker whose
   *  scrollable cell scrolls under the frozen pane. */
  frozenColsWidth?: number;
  frozenRowsHeight?: number;
  /** CSS `zoom` factor of the content (default 1) — scroll is in zoomed px. */
  zoom?: number;
  /** Push a reversible entry onto the editor's undo stack (Cmd+Z support) —
   *  threaded down to the floating tile's comment ops. */
  pushUndo?: (entry: UndoEntry) => void;
}

interface TileTarget {
  row: number;
  col: number;
  mode: "create" | "view";
  /** Opened from an All Comments card — its lifecycle is owned by the page
   *  (no self-close on outside-click/Esc; closed via closeTile). */
  sticky?: boolean;
  /** Opened by hovering the marker — auto-closes ~1s after the pointer leaves
   *  both the marker and the tile. Cleared (pinned) once the user clicks or
   *  interacts with the tile, or opens it explicitly (New Comment / nav). */
  hover?: boolean;
}

export const CommentLayer = forwardRef<CommentLayerHandle, CommentLayerProps>(
  function CommentLayer(
    {
      sheetId,
      activeRow,
      activeCol,
      getCellRect,
      getCellLogicalRect,
      getCellAreaBounds,
      onOpenSidebar,
      onResolved,
      frozenRows = 0,
      frozenCols = 0,
      clippedCols = 0,
      clippedRows = 0,
      frozenColsWidth = 0,
      frozenRowsHeight = 0,
      zoom = 100,
      pushUndo,
    },
    ref,
  ) {
    const { comments } = useComments(sheetId);
    const [tile, setTile] = useState<TileTarget | null>(null);
    // Live scroll offset (logical px) for pinning frozen-area corner markers,
    // updated imperatively in a passive scroll listener so pinned markers never
    // lag a frame behind the scroll (matches the canvas wrapper / freeze line).
    const markerPinRef = useRef<{ left: number; top: number }>({ left: 0, top: 0 });

    // Group comments by (row, col) so markers can render once per cell.
    const byCell = useMemo(() => {
      const m = new Map<string, Comment[]>();
      for (const c of comments) {
        const key = `${c.row_start}:${c.col_start}`;
        const list = m.get(key) ?? [];
        list.push(c);
        m.set(key, list);
      }
      return m;
    }, [comments]);

    const tileComments = useMemo(() => {
      if (!tile) return [];
      return byCell.get(`${tile.row}:${tile.col}`) ?? [];
    }, [tile, byCell]);

    // Hover-card close timer — a hover-opened tile closes ~1s after the pointer
    // leaves both the marker and the tile (cancelled if it re-enters either).
    const closeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
    const cancelClose = useCallback(() => {
      if (closeTimerRef.current) {
        clearTimeout(closeTimerRef.current);
        closeTimerRef.current = null;
      }
    }, []);
    const scheduleClose = useCallback(() => {
      cancelClose();
      closeTimerRef.current = setTimeout(() => {
        // Only auto-close if it's still a hover-opened (unpinned) tile.
        setTile((cur) => (cur && cur.hover ? null : cur));
      }, 1000);
    }, [cancelClose]);
    // Pin the current tile (stop hover auto-close) once the user interacts.
    const pinTile = useCallback(() => {
      cancelClose();
      setTile((cur) => (cur && cur.hover ? { ...cur, hover: false } : cur));
    }, [cancelClose]);
    useEffect(() => cancelClose, [cancelClose]);

    const close = useCallback(() => {
      cancelClose();
      setTile(null);
    }, [cancelClose]);

    useImperativeHandle(ref, () => ({
      openCreateOnActive: () =>
        setTile({ row: activeRow, col: activeCol, mode: "create" }),
      openViewOn: (row: number, col: number) =>
        setTile({ row, col, mode: "view" }),
      openStickyOn: (row: number, col: number) => {
        cancelClose();
        setTile({ row, col, mode: "view", sticky: true });
      },
      openHoverOn: (row: number, col: number) => {
        cancelClose();
        setTile((cur) => {
          // Don't replace a pinned (sticky / non-hover) tile — hover preview is
          // subordinate to user-initiated open. Same cell stays as-is.
          if (cur && !cur.hover && !cur.sticky) return cur;
          if (cur?.sticky) return cur;
          if (cur && cur.row === row && cur.col === col) return cur;
          return { row, col, mode: "view", hover: true };
        });
      },
      scheduleHoverClose: () => scheduleClose(),
      closeTile: () => close(),
      openSidebar: () => onOpenSidebar(),
    }), [activeRow, activeCol, onOpenSidebar, cancelClose, close, scheduleClose]);

    // Keep the marker (position:fixed at viewport coords) glued to its anchor
    // cell at all times. Event listeners alone (scroll/resize/wheel/visual-
    // viewport/gesture) leave gaps — CSS zoom of the grid, rubber-band
    // overscroll, and trackpad pinch don't reliably fire every event on every
    // browser, which is what made the triangle "stick" at its old viewport
    // position during interactions.
    //
    // Solution: run a requestAnimationFrame loop that re-ticks every frame
    // while CommentLayer is mounted. The work per frame is one getBounding-
    // ClientRect of the scroller plus a few arithmetic ops per marker (and the
    // tile) — cheap, and guarantees pixel-perfect tracking through ANY layout
    // change without enumerating event types.
    //
    // Skipped when the document is hidden so background tabs cost nothing.
    const [, setTick] = useState(0);
    useEffect(() => {
      let rafId = 0;
      const tick = () => {
        if (!document.hidden) setTick((t) => (t + 1) | 0);
        rafId = window.requestAnimationFrame(tick);
      };
      rafId = window.requestAnimationFrame(tick);
      return () => {
        window.cancelAnimationFrame(rafId);
      };
    }, []);

    // Resolve the active-cell anchor for the tile.
    const anchor = tile ? getCellRect(tile.row, tile.col) : null;
    // Visible cell-area bounds — still needed to clip the floating tile
    // (which is in viewport space). Markers no longer need this since they
    // live INSIDE the cell-grid's scrolled+zoomed content and clip natively.
    const bounds = getCellAreaBounds();

    // Find the cell-grid's inner content div once it mounts so markers can be
    // portaled INTO it. With markers as children of that div, scroll / CSS
    // zoom move them via the compositor — no JS sync, no lag.
    const [contentEl, setContentEl] = useState<HTMLElement | null>(null);
    useEffect(() => {
      if (typeof document === "undefined") return;
      const find = () =>
        document.querySelector<HTMLElement>("[data-cellgrid-content]");
      let el = find();
      if (el) {
        setContentEl(el);
        return;
      }
      // The content div may not exist on first render (CellGrid still loading).
      // Poll briefly until it mounts.
      let raf = 0;
      const retry = () => {
        el = find();
        if (el) {
          setContentEl(el);
          return;
        }
        raf = window.requestAnimationFrame(retry);
      };
      raf = window.requestAnimationFrame(retry);
      return () => window.cancelAnimationFrame(raf);
    }, []);

    // Pin/hide frozen-area markers to the viewport: a marker in a frozen
    // row/col rides the scroll so it stays glued to its cell; a SCROLLABLE
    // marker that scrolls under the frozen band is hidden so it doesn't bleed
    // over the frozen pane. Geometry travels in data-* attrs so the listener
    // can re-evaluate without a stale closure. Imperative → zero lag.
    const zoomFactor = (zoom || 100) / 100;
    useEffect(() => {
      if (frozenRows === 0 && frozenCols === 0) return;
      const scroller = document.querySelector<HTMLElement>("[data-cellgrid-scroller]");
      if (!scroller) return;
      const apply = () => {
        const sl = scroller.scrollLeft / zoomFactor;
        const st = scroller.scrollTop / zoomFactor;
        markerPinRef.current = { left: sl, top: st };
        scroller.querySelectorAll<HTMLElement>("[data-comment-freeze-pin]").forEach((n) => {
          const s = freezeOverlayState({
            col: Number(n.dataset.cfCol),
            row: Number(n.dataset.cfRow),
            cellLeft: Number(n.dataset.cfLeft),
            cellTop: Number(n.dataset.cfTop),
            cellWidth: Number(n.dataset.cfWidth),
            cellHeight: Number(n.dataset.cfHeight),
            frozenCols,
            frozenRows,
            clippedCols,
            clippedRows,
            frozenColsWidth,
            frozenRowsHeight,
            scrollLeft: sl,
            scrollTop: st,
          });
          n.style.display = s.hidden ? "none" : "";
          n.style.transform = s.transform;
        });
      };
      apply();
      scroller.addEventListener("scroll", apply, { passive: true });
      return () => scroller.removeEventListener("scroll", apply);
    }, [
      frozenRows, frozenCols, clippedCols, clippedRows,
      frozenColsWidth, frozenRowsHeight, zoomFactor, contentEl, byCell,
    ]);

    // Build the markers JSX once; positioned in the content div's coordinate
    // system (LOGICAL pixels, no zoom multiplication, no scroll subtraction).
    // Native scroll + CSS zoom on the parent move them — and overflow:auto on
    // the scroller + the sticky headers' higher z-index naturally clip the
    // marker when its cell scrolls out of view (behind the header / off-screen).
    const markersInContent = (
      <>
        {Array.from(byCell.entries()).map(([key, cellComments]) => {
          const [rowStr, colStr] = key.split(":");
          const row = Number(rowStr);
          const col = Number(colStr);
          // Resolved threads hide their cell-corner marker (open via the
          // All Comments sidebar instead).
          if (
            cellComments.length > 0 &&
            cellComments.every((c) => c.is_resolved)
          ) {
            return null;
          }
          const rect = getCellLogicalRect(row, col);
          const markerColor = cellComments[0]?.color ?? undefined;
          // Freeze handling (shared with the fill handle / filter buttons):
          // pin to a frozen cell, hide when clipped or when a scrollable cell
          // scrolls under the frozen band. Initial state from the live-scroll
          // ref; the listener keeps it current on scroll.
          const fz = freezeOverlayState({
            col,
            row,
            cellLeft: rect.left,
            cellTop: rect.top,
            cellWidth: rect.width,
            cellHeight: rect.height,
            frozenCols,
            frozenRows,
            clippedCols,
            clippedRows,
            frozenColsWidth,
            frozenRowsHeight,
            scrollLeft: markerPinRef.current.left,
            scrollTop: markerPinRef.current.top,
          });
          const isFrozenCell = col <= frozenCols || row <= frozenRows;
          // Top-right corner anchored — 12×12 invisible hit target so the
          // 6×6 visible triangle has a comfortable grab area. z-index sits
          // BELOW the sticky ColumnHeader (z-20) so a marker scrolled under
          // the header gets covered naturally. Frozen markers sit a touch
          // higher so they stay above the cells scrolling beneath them.
          return (
            <div
              key={key}
              data-comment-freeze-pin
              data-cf-col={col}
              data-cf-row={row}
              data-cf-left={rect.left}
              data-cf-top={rect.top}
              data-cf-width={rect.width}
              data-cf-height={rect.height}
              style={{
                position: "absolute",
                top: rect.top,
                left: rect.left + rect.width - 12,
                width: 12,
                height: 12,
                pointerEvents: "auto",
                transform: fz.transform || undefined,
                display: fz.hidden ? "none" : undefined,
                zIndex: isFrozenCell ? 12 : 6,
                cursor: "pointer",
              }}
              onMouseEnter={() => {
                cancelClose();
                setTile((cur) =>
                  cur && cur.row === row && cur.col === col
                    ? cur
                    : { row, col, mode: "view", hover: true },
                );
              }}
              onMouseLeave={scheduleClose}
              onClick={() => {
                cancelClose();
                setTile({ row, col, mode: "view", hover: false });
              }}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  cancelClose();
                  setTile({ row, col, mode: "view", hover: false });
                }
              }}
              role="button"
              tabIndex={0}
              title="View comments"
              aria-label={`View comments on ${cellLabel(row, col)}`}
            >
              {/* 6×6 visible triangle pinned to the top-right of the 12×12
                  hit box; pointer-events: none so the parent div catches the
                  hover/click. */}
              <div
                aria-hidden
                style={{
                  position: "absolute",
                  top: 0,
                  right: 0,
                  width: 6,
                  height: 6,
                  pointerEvents: "none",
                }}
              >
                <svg viewBox="0 0 6 6" width={6} height={6}>
                  <path
                    d="M0 0 L6 0 L6 6 Z"
                    fill={markerColor ?? "#E5484D"}
                  />
                </svg>
              </div>
            </div>
          );
        })}
      </>
    );

    return (
      <>
        {/* Markers — portaled INTO the cell-grid's scrolled+zoomed content
            div so they ride scroll and CSS zoom natively (compositor-driven,
            no JS lag). */}
        {contentEl && createPortal(markersInContent, contentEl)}

        {tile && anchor && (() => {
          // Hide the tile when the anchor cell is fully outside the visible
          // cell area (scrolled under the column header, past the row header,
          // or beyond the right/bottom edges). Without this, the tile rides
          // the anchor up into the header strip and renders over the column
          // labels / ribbon. Mirrors the marker clip above.
          if (bounds) {
            const cellRight = anchor.left + anchor.width;
            const cellBottom = anchor.top + anchor.height;
            const outside =
              cellBottom <= bounds.top ||
              anchor.top >= bounds.bottom ||
              cellRight <= bounds.left ||
              anchor.left >= bounds.right;
            if (outside) return null;
          }
          return (
            <FloatingCommentTile
              sheetId={sheetId}
              row={tile.row}
              col={tile.col}
              comments={tileComments}
              anchor={{ top: anchor.top, left: anchor.left }}
              cellWidth={anchor.width}
              mode={tile.mode}
              onResolved={onResolved}
              pushUndo={pushUndo}
              // Sticky (card-opened) tiles don't self-close on outside-click/Esc;
              // the page closes them when the card is deselected or selection moves.
              selfDismiss={!tile.sticky}
              onPointerEnter={cancelClose}
              onPointerLeave={scheduleClose}
              onInteract={pinTile}
              onClose={close}
            />
          );
        })()}
      </>
    );
  },
);

function cellLabel(row: number, col: number): string {
  // 1 → "A", 27 → "AA"
  let out = "";
  let n = col;
  while (n > 0) {
    const rem = (n - 1) % 26;
    out = String.fromCharCode(65 + rem) + out;
    n = Math.floor((n - 1) / 26);
  }
  return `${out}${row}`;
}

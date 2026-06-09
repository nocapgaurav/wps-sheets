"use client";

// Right-side slide-in panel listing every comment on the active sheet.
// Matches the WPS reference layout:
//   • Header: "All Comments" + close
//   • Filter row: "All Sheets ▼" / "All Comments ▼" / sort icon
//   • Empty state: scroll icon + "No comments" + blue "New Comment" button
//   • Populated state: grouped by anchor cell, each thread shows avatar +
//     name + cell ref + content + timestamp + delete + reply input
//
// MVP scope: filters are placeholder (no real cross-sheet aggregation, no
// resolved/unresolved partitioning). Wired enough that the dropdown chevrons
// render and a future patch can light them up.

import { useEffect, useMemo, useRef, useState } from "react";
import type { MouseEvent as ReactMouseEvent, ReactNode } from "react";
import { createPortal } from "react-dom";
import {
  useComments,
  useWorkbookComments,
  useCommentThreadActions,
} from "@/sheets/hooks/useComments";
import type { Comment } from "@/sheets/types/Comment";
import { useAuthorName } from "@/sheets/hooks/useAuthorName";
import { useSheets } from "@/sheets/hooks/useSheets";
import { relativeTime } from "@/sheets/format/relativeTime";
import { CommentAvatar } from "./CommentAvatar";
import { FloatingCommentTile } from "./FloatingCommentTile";
import { DEFAULT_COMMENT_COLOR } from "./commentColors";

type SheetScope = "current" | "all";
type StatusFilter = "all" | "unresolved" | "resolved";
type SortMode = "time" | "location";

interface CommentsSidebarProps {
  open: boolean;
  sheetId: number | null;
  /** Workbook id — needed for the "All Sheets" scope. Null until the workbook
   *  (resolved from the URL slug) has loaded. */
  workbookId: number | null;
  /** Bumped by the resolve toast's "View Comments" → force the Resolved filter. */
  resolvedViewNonce?: number;
  /** Bumped each time the panel is invoked via "All Comments" / a marker —
   *  resets the filters to All Sheets / All Comments even when already open. */
  filterResetNonce?: number;
  /** Opens the cell-anchored comment composer (the floating tile) on the
   *  active cell — the reference "New Comment" behavior. */
  onNewComment: () => void;
  /** Fired when a thread is resolved from inside the sidebar — lets the page
   *  show the "Thread resolved" toast even while the panel is open. */
  onResolved?: () => void;
  /** Active card (controlled by the page). The page mirrors this onto the
   *  canvas as a sticky comment tile, and clears it when the selection moves
   *  off the cell — so the card + canvas tile share one lifecycle. */
  activeKey: string | null;
  /** True when the canvas comment tile is currently mounted for the active
   *  card. False once the tile auto-closes (e.g. selection moved away) while
   *  the card stays sidebar-active. Used to gate re-click on the active card:
   *  if the tile is closed, the click should re-open it. */
  activeTileOpen?: boolean;
  /** Card clicked — page sets activeKey, and (only if not resolved) jumps the
   *  canvas to that cell and opens the sticky tile there. Resolved threads stay
   *  sidebar-only; reopening them re-enables navigation on the next click. */
  onActivateThread: (
    key: string,
    sheetId: number,
    row: number,
    col: number,
    resolved: boolean,
  ) => void;
  /** Card deactivated (✕ / resolve / delete) — page clears activeKey + tile. */
  onDeactivateThread: () => void;
  onClose: () => void;
}

export function CommentsSidebar({
  open,
  sheetId,
  workbookId,
  resolvedViewNonce,
  filterResetNonce,
  onNewComment,
  onResolved,
  activeKey,
  activeTileOpen = true,
  onActivateThread,
  onDeactivateThread,
  onClose,
}: CommentsSidebarProps) {
  // Default filters = "All Sheets" + "All Comments" (the reference default).
  const [scope, setScope] = useState<SheetScope>("all");
  const [status, setStatus] = useState<StatusFilter>("all");
  const [sort, setSort] = useState<SortMode>("time");

  // Invoking "All Comments" (or opening via a marker) resets the filters to
  // All Sheets / All Comments — every time, even when the panel is already open
  // (the panel stays mounted, so its state would otherwise persist the user's
  // last pick). Declared BEFORE the resolvedViewNonce effect so the toast's
  // "View Comments" → Resolved still wins if both ever fire on the same commit.
  useEffect(() => {
    if (filterResetNonce) {
      setScope("all");
      setStatus("all");
    }
  }, [filterResetNonce]);

  // "View Comments" from the resolve toast forces the Resolved filter.
  useEffect(() => {
    if (resolvedViewNonce) setStatus("resolved");
  }, [resolvedViewNonce]);

  const current = useComments(sheetId);
  // Only fetch workbook-wide comments when the panel is open in "All Sheets" scope.
  const all = useWorkbookComments(open && scope === "all" ? workbookId : null);

  const sourceComments = scope === "all" ? all.comments : current.comments;
  const isLoading = scope === "all" ? all.isLoading : current.isLoading;

  // sheet_id → sheet name, for the "{cellRef}-{sheetName}" card header.
  const { sheets } = useSheets(workbookId);
  const sheetNameById = useMemo(() => {
    const m = new Map<number, string>();
    for (const s of sheets) m.set(s.id, s.name);
    return m;
  }, [sheets]);

  // Apply the status filter, then group by anchor cell. (Sort is by time today;
  // "Sort by Location" is intentionally disabled — see the sort menu.)
  const visibleComments = useMemo(() => {
    return sourceComments.filter((c) =>
      status === "all"
        ? true
        : status === "resolved"
          ? c.is_resolved
          : !c.is_resolved,
    );
  }, [sourceComments, status]);

  const threads = useMemo(() => groupByCell(visibleComments), [visibleComments]);

  if (!open) return null;

  return (
    <aside
      className="flex h-full w-[360px] shrink-0 flex-col border-l bg-white"
      style={{ borderColor: "rgba(13,13,13,0.12)" }}
      aria-label="All comments panel"
    >
      {/* ── Header ────────────────────────────────────────────────────────── */}
      <header className="flex items-center justify-between px-5 pt-4 pb-3">
        <h2 className="text-[15px] font-medium text-wps-text-primary">
          All Comments
        </h2>
        <button
          type="button"
          onClick={onClose}
          title="Close"
          aria-label="Close"
          className="flex h-6 w-6 items-center justify-center rounded text-wps-text-secondary hover:bg-gray-100"
        >
          <svg viewBox="0 0 16 16" width={12} height={12} fill="none" stroke="currentColor" strokeWidth="1.4">
            <path d="M4 4l8 8M12 4l-8 8" strokeLinecap="round" />
          </svg>
        </button>
      </header>

      {/* ── Filter strip ──────────────────────────────────────────────────── */}
      <div className="flex items-center justify-between px-5 pb-3">
        <div className="flex items-center gap-5">
          <SidebarSelect<SheetScope>
            value={scope}
            onChange={setScope}
            options={[
              { value: "current", label: "Current Sheet" },
              { value: "all", label: "All Sheets" },
            ]}
            renderTrigger={(open) => (
              <TextTrigger
                label={scope === "all" ? "All Sheets" : "Current Sheet"}
                open={open}
              />
            )}
          />
          <SidebarSelect<StatusFilter>
            value={status}
            onChange={setStatus}
            options={[
              { value: "all", label: "All Comments" },
              { value: "unresolved", label: "Unresolved" },
              { value: "resolved", label: "Resolved" },
            ]}
            renderTrigger={(open) => (
              <TextTrigger label={STATUS_LABEL[status]} open={open} />
            )}
          />
        </div>
        <SidebarSelect<SortMode>
          value={sort}
          onChange={setSort}
          align="right"
          options={[
            { value: "time", label: "Sort by Time" },
            { value: "location", label: "Sort by Location", disabled: true },
          ]}
          renderTrigger={(open) => (
            <span
              className={[
                "flex h-6 items-center gap-0.5 rounded px-1 text-wps-text-secondary hover:bg-gray-100",
                open ? "bg-gray-100" : "",
              ].join(" ")}
              title="Sort"
            >
              <svg viewBox="0 0 16 16" width={14} height={14} fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round">
                <path d="M4 3v9" />
                <path d="M2 5l2-2 2 2" />
                <path d="M11 13V4" />
                <path d="M9 11l2 2 2-2" />
              </svg>
              <svg viewBox="0 0 16 16" width={9} height={9} fill="none" stroke="currentColor" strokeWidth="1.6">
                <path d="M4 6l4 4 4-4" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </span>
          )}
        />
      </div>

      {/* ── Body ──────────────────────────────────────────────────────────── */}
      <div className="flex-1 overflow-y-auto">
        {isLoading ? (
          <p className="px-4 py-6 text-center text-[12px] text-wps-text-secondary">
            Loading…
          </p>
        ) : threads.length === 0 ? (
          <EmptyState onNewComment={onNewComment} />
        ) : (
          <ul className="px-4 py-3">
            {threads.map((t) => (
              <CommentThread
                key={t.key}
                thread={t}
                // Current Sheet → just the cell ref; All Sheets → cell + sheet name.
                sheetName={
                  scope === "all" ? sheetNameById.get(t.sheetId) ?? "" : ""
                }
                active={activeKey === t.key}
                tileOpen={activeKey === t.key ? activeTileOpen : false}
                onActivate={() => {
                  // Compute resolved state once per click so the page can gate
                  // navigation: resolved → sidebar-only, unresolved → navigate.
                  const isResolved =
                    t.comments.length > 0 &&
                    t.comments.every((c) => c.is_resolved);
                  onActivateThread(t.key, t.sheetId, t.row, t.col, isResolved);
                }}
                onDeactivate={onDeactivateThread}
                onResolved={onResolved}
              />
            ))}
          </ul>
        )}
      </div>
    </aside>
  );
}

// ── Sub-components ─────────────────────────────────────────────────────────

const STATUS_LABEL: Record<StatusFilter, string> = {
  all: "All Comments",
  unresolved: "Unresolved",
  resolved: "Resolved",
};

/** Text trigger (label + chevron) used by the scope/status dropdowns. */
function TextTrigger({ label, open }: { label: string; open: boolean }) {
  return (
    <span
      className={[
        "flex items-center gap-1 rounded px-1 text-[12px] text-wps-text-primary hover:opacity-70",
        open ? "opacity-70" : "",
      ].join(" ")}
    >
      <span>{label}</span>
      <svg viewBox="0 0 16 16" width={10} height={10} fill="none" stroke="currentColor" strokeWidth="1.4">
        <path d="M4 6l4 4 4-4" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </span>
  );
}

interface SelectOption<T> {
  value: T;
  label: string;
  disabled?: boolean;
}

interface SidebarSelectProps<T extends string> {
  value: T;
  options: SelectOption<T>[];
  onChange: (value: T) => void;
  renderTrigger: (open: boolean) => ReactNode;
  align?: "left" | "right";
}

/** A small click-to-open select with a checkmark on the active option. */
function SidebarSelect<T extends string>({
  value,
  options,
  onChange,
  renderTrigger,
  align = "left",
}: SidebarSelectProps<T>) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    function onDown(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    }
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") setOpen(false);
    }
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <div className="relative" ref={ref}>
      <button type="button" onClick={() => setOpen((o) => !o)}>
        {renderTrigger(open)}
      </button>
      {open && (
        <div
          className={[
            "absolute z-[1700] mt-1 min-w-[164px] rounded-lg border bg-white py-1.5 shadow-[0_8px_24px_0_rgba(13,13,13,0.16)]",
            align === "right" ? "right-0" : "left-0",
          ].join(" ")}
          style={{ borderColor: "rgba(13,13,13,0.10)" }}
        >
          {options.map((o) => {
            const active = o.value === value;
            return (
              <button
                key={o.value}
                type="button"
                disabled={o.disabled}
                onClick={() => {
                  if (o.disabled) return;
                  onChange(o.value);
                  setOpen(false);
                }}
                className={[
                  "flex w-full items-center gap-2 px-3 py-1.5 text-left text-[13px]",
                  o.disabled
                    ? "cursor-not-allowed text-wps-text-muted opacity-50"
                    : "text-wps-text-primary hover:bg-gray-100",
                ].join(" ")}
              >
                <span className="flex w-3.5 shrink-0 justify-center text-[#1F69E0]">
                  {active ? (
                    <svg viewBox="0 0 16 16" width={12} height={12} fill="none" stroke="currentColor" strokeWidth="1.8">
                      <path d="M3.5 8.5l3 3 6-7" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                  ) : null}
                </span>
                <span>{o.label}</span>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

/** Empty state — the "New Comment" button opens the cell-anchored composer. */
function EmptyState({ onNewComment }: { onNewComment: () => void }) {
  return (
    <div className="flex flex-col items-center px-6 pt-20">
      <EmptyScrollIcon className="h-[72px] w-[72px]" />
      <p className="mt-4 text-[13px] text-wps-text-muted">No comments</p>
      <button
        type="button"
        onClick={onNewComment}
        className="mt-4 rounded-md bg-[#1F69E0] px-5 py-1.5 text-[13px] font-medium text-white hover:brightness-95"
      >
        New Comment
      </button>
    </div>
  );
}

// Curled-paper / scroll empty-state icon — matches WPS reference. Outline
// page with a folded top-right corner + small blue accent drop at lower-left.
function EmptyScrollIcon({ className }: { className: string }) {
  return (
    <svg className={className} viewBox="0 0 72 72" fill="none">
      {/* Page body with folded top-right corner (path goes along the fold). */}
      <path
        d="M18 12
           h28
           l10 10
           v38
           a2 2 0 0 1 -2 2
           H18
           a2 2 0 0 1 -2 -2
           V14
           a2 2 0 0 1 2 -2 z"
        fill="#F2F3F5"
        stroke="#C4C7CC"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
      {/* The folded corner shading (small triangle inset). */}
      <path
        d="M46 12 l10 10 H48 a2 2 0 0 1 -2 -2 Z"
        fill="#E1E4EA"
        stroke="#C4C7CC"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
      {/* Lines inside the page. */}
      <path
        d="M24 32 H44 M24 40 H44 M24 48 H38"
        stroke="#C4C7CC"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
      {/* Blue drop / accent at lower-left of the page. */}
      <path
        d="M22 56
           c 0 -3 4 -6 4 -6
           s 4 3 4 6
           a 4 4 0 1 1 -8 0 z"
        fill="#3A8DFF"
      />
    </svg>
  );
}

// ── Threads ────────────────────────────────────────────────────────────────

interface ThreadGroup {
  key: string;
  row: number;
  col: number;
  sheetId: number;
  cellRef: string;
  comments: Comment[];
}

function groupByCell(comments: Comment[]): ThreadGroup[] {
  const map = new Map<string, ThreadGroup>();
  for (const c of comments) {
    // Key by sheet + cell so "All Sheets" doesn't merge same-ref cells across sheets.
    const key = `${c.sheet_id}:${c.row_start}:${c.col_start}`;
    let group = map.get(key);
    if (!group) {
      group = {
        key,
        row: c.row_start,
        col: c.col_start,
        sheetId: c.sheet_id,
        cellRef: c.cell_ref ?? cellRefOf(c.row_start, c.col_start),
        comments: [],
      };
      map.set(key, group);
    }
    group.comments.push(c);
  }
  // Order each thread oldest-first within the cell, threads themselves
  // ordered by most recent activity (newest comment first).
  for (const g of map.values()) {
    g.comments.sort(
      (a, b) =>
        new Date(a.created_at).getTime() - new Date(b.created_at).getTime(),
    );
  }
  return Array.from(map.values()).sort((a, b) => {
    const lastA = a.comments[a.comments.length - 1].created_at;
    const lastB = b.comments[b.comments.length - 1].created_at;
    return new Date(lastB).getTime() - new Date(lastA).getTime();
  });
}

function cellRefOf(row: number, col: number): string {
  let out = "";
  let n = col;
  while (n > 0) {
    const rem = (n - 1) % 26;
    out = String.fromCharCode(65 + rem) + out;
    n = Math.floor((n - 1) / 26);
  }
  return `${out}${row}`;
}

interface CommentThreadProps {
  thread: ThreadGroup;
  sheetName: string;
  active: boolean;
  /** True when this active card's canvas tile is currently mounted. When
   *  false (selection moved away → tile auto-closed) re-clicking the card
   *  should re-open the tile. */
  tileOpen: boolean;
  onActivate: () => void;
  onDeactivate: () => void;
  /** Notify the page when this thread is resolved (for the toast). */
  onResolved?: () => void;
}

function CommentThread({
  thread,
  sheetName,
  active,
  tileOpen,
  onActivate,
  onDeactivate,
  onResolved,
}: CommentThreadProps) {
  // A thread reads as "Resolved" only when every comment in it is resolved.
  const resolved =
    thread.comments.length > 0 && thread.comments.every((c) => c.is_resolved);
  const headerLabel = sheetName
    ? `${thread.cellRef}-${sheetName}`
    : thread.cellRef;
  const indicatorColor = thread.comments[0]?.color ?? DEFAULT_COMMENT_COLOR;

  const { setThreadResolved, deleteThread } = useCommentThreadActions();
  const ids = thread.comments.map((c) => c.id);
  const moreBtnRef = useRef<HTMLButtonElement>(null);
  const [menuRect, setMenuRect] = useState<DOMRect | null>(null);

  // Stop header-control clicks from also toggling the card's activate handler.
  const stop = (e: ReactMouseEvent) => e.stopPropagation();

  return (
    <li
      // Active + tile open → no-op (inline tile owns its interactions).
      // Active + tile closed → re-open the canvas tile.
      // Inactive → activate + open tile.
      onClick={active && tileOpen ? undefined : onActivate}
      className={[
        "relative mb-3 overflow-hidden rounded-lg transition-shadow",
        resolved ? "bg-[#F4F5F7]" : "bg-white",
        active && tileOpen
          ? "shadow-[0_0_0_1px_rgba(13,13,13,0.14),0_6px_18px_0_rgba(13,13,13,0.16)]"
          : "cursor-pointer shadow-[0_0_0_1px_rgba(13,13,13,0.06),0_2px_8px_0_rgba(13,13,13,0.06)] hover:shadow-[0_0_0_1px_rgba(13,13,13,0.14),0_4px_14px_0_rgba(13,13,13,0.14)]",
      ].join(" ")}
    >
      {/* Active card gets a colored top strip = the cell's indicator color. */}
      {active && (
        <div
          className="absolute inset-x-0 top-0 h-1"
          style={{ backgroundColor: indicatorColor }}
        />
      )}
      <header className="flex items-center gap-2 px-3 pt-3 pb-1">
        <span className="h-3.5 w-[3px] shrink-0 rounded-full bg-[#C4C7CE]" />
        <span className="text-[13px] font-semibold text-wps-text-primary">
          {headerLabel}
        </span>
        {resolved && (
          <span className="rounded bg-[#E7F6EE] px-1.5 py-0.5 text-[11px] font-medium text-[#1A9F62]">
            Resolved
          </span>
        )}

        {/* Header control: resolved → ⋯ (Reopen / Delete); else when active →
            ✓ Resolve and Hide Thread. */}
        {resolved ? (
          <button
            ref={moreBtnRef}
            type="button"
            title="More actions"
            aria-label="More actions"
            onClick={(e) => {
              stop(e);
              setMenuRect((r) =>
                r ? null : moreBtnRef.current?.getBoundingClientRect() ?? null,
              );
            }}
            className="ml-auto flex h-6 w-6 items-center justify-center rounded text-wps-text-secondary hover:bg-gray-200"
          >
            <svg viewBox="0 0 16 16" width={14} height={14} fill="currentColor">
              <circle cx="3.5" cy="8" r="1.3" />
              <circle cx="8" cy="8" r="1.3" />
              <circle cx="12.5" cy="8" r="1.3" />
            </svg>
          </button>
        ) : active ? (
          <button
            type="button"
            title="Resolve and Hide Thread"
            aria-label="Resolve and Hide Thread"
            onClick={(e) => {
              stop(e);
              void setThreadResolved(ids, true).then(() => {
                onDeactivate();
                onResolved?.();
              });
            }}
            className="ml-auto flex h-6 w-6 items-center justify-center rounded-full text-wps-text-secondary hover:bg-gray-100"
          >
            <svg viewBox="0 0 16 16" width={16} height={16} fill="none" stroke="currentColor" strokeWidth="1.3">
              <circle cx="8" cy="8" r="6.2" />
              <path d="M5.3 8.2l1.8 1.8 3.6-3.8" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </button>
        ) : null}
      </header>

      {menuRect && (
        <ResolvedThreadMenu
          anchorRect={menuRect}
          onReopen={() => {
            setMenuRect(null);
            void setThreadResolved(ids, false);
          }}
          onDeleteThread={() => {
            setMenuRect(null);
            void deleteThread(ids).then(onDeactivate);
          }}
          onClose={() => setMenuRect(null)}
        />
      )}

      {active ? (
        // Reuse the center modal's thread + composer (reply / edit / delete /
        // ⋯ menu) inline — color option off per the reference.
        <FloatingCommentTile
          variant="inline"
          showColorOption={false}
          sheetId={thread.sheetId}
          row={thread.row}
          col={thread.col}
          comments={thread.comments}
          mode="view"
          onClose={onDeactivate}
        />
      ) : (
        // Long threads scroll inside the card; the header above stays frozen.
        <ul className="max-h-[280px] overflow-y-auto px-3 pb-2">
          {thread.comments.map((c) => (
            <CommentRow key={c.id} comment={c} />
          ))}
        </ul>
      )}
    </li>
  );
}

// Resolved-thread header menu: Reopen Thread / Delete Thread. Portaled so it
// escapes the sidebar's scroll clip.
interface ResolvedThreadMenuProps {
  anchorRect: DOMRect;
  onReopen: () => void;
  onDeleteThread: () => void;
  onClose: () => void;
}

function ResolvedThreadMenu({
  anchorRect,
  onReopen,
  onDeleteThread,
  onClose,
}: ResolvedThreadMenuProps) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    function onDown(e: globalThis.MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) onClose();
    }
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
    }
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [onClose]);

  if (typeof document === "undefined") return null;
  const width = 168;
  const left = Math.max(8, anchorRect.right - width);
  const top = anchorRect.bottom + 4;

  return createPortal(
    <div
      ref={ref}
      role="menu"
      style={{ position: "fixed", top, left, width, zIndex: 1700, borderColor: "rgba(13,13,13,0.10)" }}
      className="rounded-lg border bg-white py-1.5 shadow-[0_8px_24px_0_rgba(13,13,13,0.16)]"
      onClick={(e) => e.stopPropagation()}
    >
      <button
        type="button"
        role="menuitem"
        onClick={onReopen}
        className="block w-full px-3 py-1.5 text-left text-[13px] text-wps-text-primary hover:bg-gray-100"
      >
        Reopen Thread
      </button>
      <button
        type="button"
        role="menuitem"
        onClick={onDeleteThread}
        className="block w-full px-3 py-1.5 text-left text-[13px] text-wps-text-primary hover:bg-gray-100"
      >
        Delete Thread
      </button>
    </div>,
    document.body,
  );
}

interface CommentRowProps {
  comment: Comment;
}

function CommentRow({ comment }: CommentRowProps) {
  const authorName = useAuthorName(comment.user_id);
  return (
    <li className="py-2">
      <div className="flex items-start gap-2.5">
        <CommentAvatar userId={comment.user_id} displayName={authorName} />
        <div className="min-w-0 flex-1">
          <div className="text-[13px] font-semibold text-wps-text-primary">
            {authorName}
          </div>
          <div className="text-[11px] text-wps-text-muted">
            {relativeTime(comment.created_at)}
          </div>
          <p className="mt-1.5 whitespace-pre-wrap break-words text-[13px] text-wps-text-primary">
            {comment.content ?? ""}
          </p>
        </div>
      </div>
    </li>
  );
}

// ── Persistent composer ────────────────────────────────────────────────────


"use client";

// Floating tile anchored near a specific cell. Two modes:
//   "create"  → empty textarea + Save / Cancel
//   "view"    → renders the comment thread for the anchor cell, with an
//               inline reply input (for adding another comment on the same
//               cell — kept as a flat list for MVP, full threading deferred).
//
// Closes on click-outside and Esc.

import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import type { Comment } from "@/sheets/types/Comment";
import {
  useCommentThreadActions,
  useUndoableCommentActions,
} from "@/sheets/hooks/useComments";
import type { UndoEntry } from "@/sheets/hooks/useUndoRedo";
import { useUserInfo } from "@/sheets/hooks/useUserInfo";
import { useMentionCandidates } from "@/sheets/hooks/useMentionCandidates";
import type { MentionCandidate } from "@/sheets/hooks/useMentionCandidates";
import { useAuthorName } from "@/sheets/hooks/useAuthorName";
import { relativeTime } from "@/sheets/format/relativeTime";
import { CommentAvatar } from "./CommentAvatar";
import { MentionDropdown } from "./MentionDropdown";
import { CommentActionsMenu } from "./CommentActionsMenu";
import { CommentReplyBadge } from "./CommentReplyBadge";
import { DEFAULT_COMMENT_COLOR } from "./commentColors";
import { CommentIcon } from "@/sheets/ui/icons/AppIcons";

/** 1-based (row,col) → A1 ref, e.g. (7,6) → "F7". */
function toA1(row: number, col: number): string {
  let out = "";
  let n = col;
  while (n > 0) {
    const rem = (n - 1) % 26;
    out = String.fromCharCode(65 + rem) + out;
    n = Math.floor((n - 1) / 26);
  }
  return `${out}${row}`;
}

const TILE_WIDTH = 300;
const MAX_COMMENT_LEN = 1000;

// Composer textarea sizing: starts at 1 line, grows to 5, then scrolls.
const COMPOSER_LINE_HEIGHT = 20; // px — must match leading-[20px] below
const COMPOSER_MAX_LINES = 5;
const COMPOSER_V_PADDING = 12; // py-1.5 → 6px top + 6px bottom
const COMPOSER_BORDER = 2; // 1px top + 1px bottom (border-box)
const COMPOSER_ONE_LINE_H =
  COMPOSER_LINE_HEIGHT + COMPOSER_V_PADDING + COMPOSER_BORDER;
const COMPOSER_MAX_H =
  COMPOSER_LINE_HEIGHT * COMPOSER_MAX_LINES +
  COMPOSER_V_PADDING +
  COMPOSER_BORDER;
// Keep the tile (and any open dropdown) clear of the viewport edges.
const VIEWPORT_MARGIN = 12;

interface FloatingCommentTileProps {
  /** Sheet that owns the comment thread. Null disables the tile. */
  sheetId: number | null;
  /** 1-based cell anchor. */
  row: number;
  col: number;
  /** Comments already on this exact cell (filtered by caller). */
  comments: Comment[];
  /** Pixel coords of the cell's top-left within the viewport (floating only). */
  anchor?: { top: number; left: number };
  /** Width of the host cell — tile is positioned just to its right (floating). */
  cellWidth?: number;
  mode: "create" | "view";
  /** "floating" (default) = portaled tile anchored to the cell, with the cell-ref
   *  pill. "inline" = rendered in normal flow (inside an All Comments card) — no
   *  portal/positioning/pill, color option hidden. */
  variant?: "floating" | "inline";
  /** Show the "Change Indicator Color" swatches in the ⋯ menu (floating only). */
  showColorOption?: boolean;
  /** Fired after the thread is resolved via the ✓ button (floating modal) — the
   *  page uses it to show the "Thread resolved · View Comments" toast. */
  onResolved?: () => void;
  /** Hover lifecycle (floating only) — let the marker's hover-card keep the
   *  tile open while the pointer is over it, and pin it on interaction. */
  onPointerEnter?: () => void;
  onPointerLeave?: () => void;
  onInteract?: () => void;
  /** When false, the tile does NOT self-close on outside-click / Esc — its
   *  lifecycle is owned by the parent (e.g. an All Comments card). Default true. */
  selfDismiss?: boolean;
  onClose: () => void;
  /** Push a reversible entry onto the editor's undo stack (Cmd+Z support).
   *  Threaded from the page; undefined = ops run without undo. */
  pushUndo?: (entry: UndoEntry) => void;
}

export function FloatingCommentTile({
  sheetId,
  row,
  col,
  comments,
  anchor,
  cellWidth,
  mode,
  variant = "floating",
  showColorOption = true,
  onResolved,
  onPointerEnter,
  onPointerLeave,
  onInteract,
  selfDismiss = true,
  onClose,
  pushUndo,
}: FloatingCommentTileProps) {
  const isInline = variant === "inline";
  const tileRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const [draft, setDraft] = useState("");
  const [busy, setBusy] = useState(false);
  // When set, the shared composer is editing this existing comment (the same
  // form as "New Comment", just pre-filled) instead of creating a new one.
  const [editingId, setEditingId] = useState<number | null>(null);
  // When set, the next created comment is a reply to this comment — a grey
  // context chip (with ×) shows above the composer and parent_comment_id is sent.
  const [replyingTo, setReplyingTo] = useState<Comment | null>(null);
  // Reply composer on an existing thread starts COLLAPSED ("Click to enter a
  // comment"); clicking it expands to the full textarea + @ / Cancel / Comment.
  // New-comment / edit / reply contexts are always expanded.
  const [composerExpanded, setComposerExpanded] = useState(false);
  // The full composer is shown for New Comment / editing / replying, or once
  // the user clicks the collapsed reply box.
  const composerOpen =
    mode === "create" ||
    editingId != null ||
    replyingTo != null ||
    composerExpanded;
  // Collapse the composer back when the tile moves to a different cell (the
  // floating tile is one reused instance across cells).
  useEffect(() => {
    setComposerExpanded(false);
  }, [row, col]);
  // When set, a confirmation scrim dims the whole tile and asks before deleting.
  const [confirmDelete, setConfirmDelete] = useState<
    { kind: "comment" | "thread"; commentId: number } | null
  >(null);
  // Long threads collapse the middle replies behind a "N hidden" toggle.
  const [threadExpanded, setThreadExpanded] = useState(false);

  const {
    createCommentUndoable,
    editCommentUndoable,
    setThreadResolvedUndoable,
    deleteCommentUndoable,
    raw: { deleteThread, setThreadResolved: reopenThread },
  } = useUndoableCommentActions(sheetId, pushUndo);
  // After a comment op, drop focus from the composer textarea so a subsequent
  // Cmd+Z routes to the editor's document-undo (the global handler ignores
  // Cmd+Z while an input/textarea is focused). Without this, the undo entry is
  // pushed but never fires because focus is still trapped in the tile.
  const blurComposer = () => {
    const el = document.activeElement as HTMLElement | null;
    if (el && (el.tagName === "TEXTAREA" || el.tagName === "INPUT")) el.blur();
  };

  /** Resolve the whole thread and hide the tile (the cell marker disappears). */
  async function resolveAndHide() {
    if (comments.length === 0) return;
    setBusy(true);
    try {
      blurComposer();
      await setThreadResolvedUndoable(
        comments.map((c) => c.id),
        true,
      );
      onResolved?.();
      onClose();
    } finally {
      setBusy(false);
    }
  }

  /** Run the confirmed deletion (single comment or the whole thread). */
  async function runDelete() {
    if (!confirmDelete) return;
    setBusy(true);
    try {
      blurComposer();
      if (confirmDelete.kind === "thread") {
        // Whole-thread delete is not undoable yet (recreating N comments with
        // remapped parent_comment_id chains is a separate task) — use the raw
        // delete, no undo entry.
        await deleteThread(comments.map((c) => c.id));
        setConfirmDelete(null);
        onClose();
      } else {
        const target = comments.find((c) => c.id === confirmDelete.commentId);
        if (target) await deleteCommentUndoable(target);
        else await deleteThread([confirmDelete.commentId]);
        setConfirmDelete(null);
        // Close the tile if that was the last comment on the cell.
        if (comments.length <= 1) onClose();
      }
    } finally {
      setBusy(false);
    }
  }

  // Load an existing comment into the composer to edit it.
  function beginEdit(c: Comment) {
    setEditingId(c.id);
    setDraft(c.content ?? "");
    setMentionOpen(false);
    requestAnimationFrame(() => {
      const ta = inputRef.current;
      if (!ta) return;
      ta.focus();
      const end = ta.value.length;
      ta.setSelectionRange(end, end);
    });
  }

  function cancelComposer() {
    if (editingId != null) {
      setEditingId(null);
      setDraft("");
      return;
    }
    if (replyingTo != null) {
      setReplyingTo(null);
      setDraft("");
      return;
    }
    // Expanded reply composer on a thread → collapse back to "Click to enter
    // a comment" instead of closing the whole tile/card.
    if (composerExpanded) {
      setComposerExpanded(false);
      setDraft("");
      return;
    }
    onClose();
  }

  // Reply → focus the shared composer with a grey "Reply {author}" context chip;
  // the created comment carries parent_comment_id so it shows the reply badge.
  function beginReply(comment: Comment) {
    setEditingId(null);
    setReplyingTo(comment);
    setDraft("");
    requestAnimationFrame(() => inputRef.current?.focus());
  }

  /** Resolve a user id to a display name (only the current user is known). */
  function resolveName(userId: number): string {
    return user && user.id === userId ? user.name : `User ${userId}`;
  }

  /** Collapse a comment body to a single trimmed line for badges/chips. */
  function previewText(text: string | null): string {
    return (text ?? "").replace(/\s+/g, " ").trim();
  }
  const { user } = useUserInfo();
  const cellRef = toA1(row, col);

  // ── @-mention suggestion state ──────────────────────────────────────────
  const allCandidates = useMentionCandidates();
  const [mentionOpen, setMentionOpen] = useState(false);
  const [mentionQuery, setMentionQuery] = useState("");
  const [mentionIndex, setMentionIndex] = useState(0);
  const [notifyRecipient, setNotifyRecipient] = useState(true);

  const filteredCandidates = useMemo(() => {
    const q = mentionQuery.trim().toLowerCase();
    if (!q) return allCandidates;
    return allCandidates.filter((c) => c.name.toLowerCase().includes(q));
  }, [allCandidates, mentionQuery]);

  // Re-detect the active "@token" immediately before the caret on every change.
  function syncMentionState(value: string, caret: number) {
    const before = value.slice(0, caret);
    const at = before.lastIndexOf("@");
    if (at === -1) {
      setMentionOpen(false);
      return;
    }
    const token = before.slice(at + 1);
    const charBeforeAt = at > 0 ? before[at - 1] : " ";
    // Only an @ at a word boundary, with no spaces in the token, opens the box.
    if (!/\s/.test(charBeforeAt) && at !== 0) {
      setMentionOpen(false);
      return;
    }
    if (/\s/.test(token)) {
      setMentionOpen(false);
      return;
    }
    setMentionQuery(token);
    setMentionIndex(0);
    setMentionOpen(true);
  }

  function insertMention(c: MentionCandidate) {
    const ta = inputRef.current;
    const caret = ta?.selectionStart ?? draft.length;
    const before = draft.slice(0, caret);
    const after = draft.slice(caret);
    const at = before.lastIndexOf("@");
    if (at === -1) return;
    const next = `${before.slice(0, at)}@${c.name} ${after}`;
    setDraft(next);
    setMentionOpen(false);
    setMentionQuery("");
    // Restore caret just after the inserted mention.
    const newCaret = at + c.name.length + 2;
    requestAnimationFrame(() => {
      ta?.focus();
      ta?.setSelectionRange(newCaret, newCaret);
    });
  }

  // ⌥(Option)/Shift+Enter inserts a line break at the caret (plain Enter submits).
  function insertNewlineAtCaret() {
    const ta = inputRef.current;
    const start = ta?.selectionStart ?? draft.length;
    const end = ta?.selectionEnd ?? start;
    const next = `${draft.slice(0, start)}\n${draft.slice(end)}`;
    if (next.length > MAX_COMMENT_LEN) return;
    setDraft(next);
    const caret = start + 1;
    requestAnimationFrame(() => {
      ta?.focus();
      ta?.setSelectionRange(caret, caret);
    });
  }

  // Auto-grow the textarea from 1 line up to COMPOSER_MAX_LINES, then scroll.
  // When empty, pin to exactly 1 line — the (long) placeholder would otherwise
  // wrap and inflate scrollHeight to 2 lines in the narrow tile.
  useLayoutEffect(() => {
    const ta = inputRef.current;
    if (!ta) return;
    if (draft.length === 0) {
      ta.style.height = `${COMPOSER_ONE_LINE_H}px`;
      return;
    }
    ta.style.height = "auto";
    ta.style.height = `${Math.min(
      ta.scrollHeight + COMPOSER_BORDER,
      COMPOSER_MAX_H,
    )}px`;
  }, [draft]);

  // Position to the immediate right of the cell, vertically aligned with it.
  // Cap to viewport so the tile doesn't get pushed off-screen on far-right cells.
  const position = useMemo(() => {
    const GAP = 6;
    const a = anchor ?? { top: 0, left: 0 };
    const w = cellWidth ?? 0;
    if (typeof window === "undefined") {
      return { top: a.top, left: a.left + w + GAP };
    }
    const viewportW = window.innerWidth;
    let left = a.left + w + GAP;
    if (left + TILE_WIDTH > viewportW - 8) {
      // Flip to the left side of the cell when there's no room on the right.
      left = Math.max(8, a.left - TILE_WIDTH - GAP);
    }
    return { top: a.top, left };
  }, [anchor, cellWidth]);

  // Clamp the tile's top so the whole box stays inside the viewport (never
  // clipped at the bottom). Re-measured whenever the box height can change.
  const [clampedTop, setClampedTop] = useState(position.top);
  useLayoutEffect(() => {
    if (isInline || typeof window === "undefined") return;
    const el = tileRef.current;
    if (!el) return;
    const vh = window.innerHeight;
    const height = el.offsetHeight;
    let top = position.top;
    if (top + height > vh - VIEWPORT_MARGIN) {
      top = Math.max(VIEWPORT_MARGIN, vh - VIEWPORT_MARGIN - height);
    }
    setClampedTop(top);
  }, [
    isInline,
    position.top,
    draft,
    comments.length,
    mentionOpen,
    filteredCandidates.length,
    replyingTo,
    editingId,
  ]);

  // Open the mention dropdown upward when there isn't room below the textarea.

  // Focus the textarea whenever the full composer is open (New Comment, edit,
  // reply, or after the user expands the collapsed reply box).
  useEffect(() => {
    if (composerOpen) {
      inputRef.current?.focus();
    }
  }, [composerOpen]);

  // Click-outside + Esc to close — floating only; the card owns inline lifecycle.
  // Skipped for sticky tiles (selfDismiss=false): clicking the All Comments
  // card/sidebar would otherwise fire this and close the tile immediately.
  useEffect(() => {
    if (isInline || !selfDismiss) return;
    function onDown(e: MouseEvent) {
      const target = e.target as Node;
      if (tileRef.current && !tileRef.current.contains(target)) {
        // Ignore clicks inside the portaled actions menu (it lives outside the
        // tile's DOM subtree) — otherwise picking a menu item closes the tile.
        if (
          target instanceof Element &&
          target.closest("[data-comment-actions-menu]")
        ) {
          return;
        }
        onClose();
      }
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
  }, [onClose, isInline, selfDismiss]);

  async function submit() {
    const content = draft.trim();
    if (!content || sheetId == null || busy) return;
    setBusy(true);
    try {
      if (editingId != null) {
        const priorContent = comments.find((c) => c.id === editingId)?.content ?? null;
        await editCommentUndoable(editingId, content, priorContent);
        setEditingId(null);
        setDraft("");
        blurComposer();
      } else {
        // Commenting on a resolved thread reopens it (side-effect of the create,
        // not separately undoable — undoing the create deletes the new comment).
        if (comments.length > 0 && comments.every((c) => c.is_resolved)) {
          await reopenThread(
            comments.map((c) => c.id),
            false,
          );
        }
        await createCommentUndoable({
          row_start: row,
          col_start: col,
          content,
          parent_comment_id: replyingTo?.id ?? null,
        });
        setDraft("");
        setReplyingTo(null);
        // Collapse back to "Click to enter a comment" — the new comment now
        // shows in the thread above. Keep the tile open (close via Cancel/Esc).
        setComposerExpanded(false);
        // Drop textarea focus so a subsequent Cmd+Z reaches document-undo.
        blurComposer();
      }
    } finally {
      setBusy(false);
    }
  }

  if (typeof document === "undefined") return null;

  const canSubmit = draft.trim().length > 0 && !busy;

  // Long threads collapse: show the first + last two, hiding the middle behind
  // a toggle. Clicking the toggle expands back to the full thread. The comment
  // being edited stays in place — its row renders the inline edit composer.
  const visibleComments = comments;
  // Collapse the middle replies only in the right-side All Comments card
  // (inline) — the floating center modal always shows the full thread.
  const collapseThread =
    isInline && !threadExpanded && visibleComments.length > 3;
  const hiddenCount = collapseThread ? visibleComments.length - 3 : 0;
  const threadResolved =
    comments.length > 0 && comments.every((c) => c.is_resolved);

  function renderRow(c: Comment) {
    // The comment being edited keeps its avatar / name / timestamp header and
    // swaps only the text body for the inline composer (WPS "edit on the text
    // only" parity) — handled inside CommentRow via `editingComposer`.
    const isRowEditing = c.id === editingId;
    const parent =
      c.parent_comment_id != null
        ? comments.find((t) => t.id === c.parent_comment_id) ?? null
        : null;
    return (
      <CommentRow
        key={c.id}
        comment={c}
        isTop={c.id === comments[0]?.id}
        showColorOption={showColorOption}
        threadIds={comments.map((t) => t.id)}
        threadColor={comments[0]?.color ?? DEFAULT_COMMENT_COLOR}
        replyToName={parent ? resolveName(parent.user_id) : null}
        replyToText={parent ? previewText(parent.content) : null}
        onEdit={beginEdit}
        onReply={beginReply}
        onRequestDelete={(kind) => setConfirmDelete({ kind, commentId: c.id })}
        editingComposer={isRowEditing ? renderComposer() : undefined}
      />
    );
  }

  // The expanded composer (textarea + @ / image / Cancel / Save). Reused for
  // the bottom "add comment" bar AND for inline editing of an existing comment
  // (rendered in place of that comment's row).
  function renderComposer() {
    return (
      <>
        <div className="relative">
          <textarea
            ref={inputRef}
            value={draft}
            maxLength={MAX_COMMENT_LEN}
            onChange={(e) => {
              setDraft(e.target.value);
              syncMentionState(e.target.value, e.target.selectionStart ?? 0);
            }}
            onKeyDown={(e) => {
              if (mentionOpen && filteredCandidates.length > 0) {
                if (e.key === "ArrowDown") {
                  e.preventDefault();
                  setMentionIndex((i) =>
                    Math.min(i + 1, filteredCandidates.length - 1),
                  );
                  return;
                }
                if (e.key === "ArrowUp") {
                  e.preventDefault();
                  setMentionIndex((i) => Math.max(i - 1, 0));
                  return;
                }
                if (e.key === "Enter" || e.key === "Tab") {
                  e.preventDefault();
                  insertMention(filteredCandidates[mentionIndex]);
                  return;
                }
                if (e.key === "Escape") {
                  e.preventDefault();
                  setMentionOpen(false);
                  return;
                }
              }
              if (e.key === "Enter") {
                // ⌥(Option)/Shift+Enter → newline (wrap text); plain Enter → submit.
                if (e.altKey || e.shiftKey) {
                  e.preventDefault();
                  insertNewlineAtCaret();
                } else {
                  e.preventDefault();
                  void submit();
                }
              }
            }}
            placeholder={
              threadResolved && !editingId && !replyingTo
                ? "Adding a comment will reopen this comment"
                : `⌥Enter for Wrap Text (limited to ${MAX_COMMENT_LEN} words)`
            }
            rows={1}
            className="block w-full resize-none overflow-y-auto rounded-md border px-2.5 py-1.5 text-[13px] leading-[20px] text-wps-text-primary outline-none transition-colors focus:border-[#1F69E0] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
            style={{ borderColor: "rgba(13,13,13,0.18)", maxHeight: COMPOSER_MAX_H }}
          />
          {mentionOpen && (
            <MentionDropdown
              anchorRef={inputRef}
              candidates={filteredCandidates}
              activeIndex={mentionIndex}
              notifyRecipient={notifyRecipient}
              onHover={setMentionIndex}
              onSelect={insertMention}
              onToggleNotify={setNotifyRecipient}
            />
          )}
        </div>

        {/* Footer: @ + image icons (left), Cancel + Save/Comment (right) */}
        <div className="mt-2 flex items-center justify-between">
          <div className="flex items-center gap-1">
            <button
              type="button"
              title="Mention someone"
              aria-label="Mention someone"
              onClick={() => {
                const next = draft + "@";
                setDraft(next);
                inputRef.current?.focus();
                syncMentionState(next, next.length);
              }}
              className="flex h-7 w-7 items-center justify-center rounded text-wps-text-secondary hover:bg-gray-100"
            >
              <svg viewBox="0 0 16 16" width={16} height={16} fill="none" stroke="currentColor" strokeWidth="1.2">
                <circle cx="8" cy="8" r="3" />
                <path d="M11 8v1.5a1.5 1.5 0 0 0 3 0V8A6 6 0 1 0 9.5 13.6" strokeLinecap="round" />
              </svg>
            </button>
            <button
              type="button"
              title="Attach image (coming soon)"
              aria-label="Attach image"
              disabled
              className="flex h-7 w-7 items-center justify-center rounded text-wps-text-secondary opacity-40 cursor-not-allowed"
            >
              <svg viewBox="0 0 16 16" width={16} height={16} fill="none" stroke="currentColor" strokeWidth="1.2">
                <rect x="1.5" y="2.5" width="13" height="11" rx="1.5" strokeLinejoin="round" />
                <circle cx="5.5" cy="6" r="1.2" />
                <path d="M2 12l3.5-3.5 2.5 2.5 3-3 3 3" strokeLinejoin="round" />
              </svg>
            </button>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={cancelComposer}
              className="rounded-md border px-3 py-1 text-[12px] font-medium text-wps-text-primary hover:bg-gray-50"
              style={{ borderColor: "rgba(13,13,13,0.18)" }}
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={() => void submit()}
              disabled={!canSubmit}
              className={[
                "rounded-md px-3 py-1 text-[12px] font-medium text-white",
                canSubmit
                  ? "bg-[#1F69E0] hover:brightness-95"
                  : "cursor-not-allowed bg-[#1F69E0] opacity-40",
              ].join(" ")}
            >
              {editingId != null
                ? busy
                  ? "saving…"
                  : "Save"
                : busy
                  ? "…"
                  : "Comment"}
            </button>
          </div>
        </div>
      </>
    );
  }

  const body = (
    <>
      {/* ── Cell-ref pill (grey bar + A1 ref) — floating tile only; the card
          provides its own header inline. ───── */}
      {!isInline && (
        <div className="flex items-center gap-1.5 px-3 pt-3">
          <span className="h-3.5 w-[3px] rounded-full bg-[#C4C7CE]" />
          <span className="text-[13px] font-medium text-wps-text-primary">
            {cellRef}
          </span>
          {comments.length > 0 && (
            <button
              type="button"
              title="Resolve and Hide Thread"
              aria-label="Resolve and Hide Thread"
              onClick={() => void resolveAndHide()}
              className="ml-auto flex h-6 w-6 items-center justify-center rounded-full text-wps-text-secondary hover:bg-gray-100"
            >
              <svg viewBox="0 0 16 16" width={16} height={16} fill="none" stroke="currentColor" strokeWidth="1.3">
                <circle cx="8" cy="8" r="6.2" />
                <path d="M5.3 8.2l1.8 1.8 3.6-3.8" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </button>
          )}
        </div>
      )}

      {/* Existing comments (view mode). The one being edited is hidden — it
          moves into the shared composer below. Long threads collapse the middle. */}
      {visibleComments.length > 0 && (
        <ul className="mt-1 max-h-[240px] overflow-y-auto px-3">
          {collapseThread ? (
            <>
              {renderRow(visibleComments[0])}
              <li className="py-1.5 pl-[34px]">
                <button
                  type="button"
                  onClick={() => setThreadExpanded(true)}
                  className="flex items-center gap-1 text-[12px] font-medium text-[#1F69E0] hover:underline"
                >
                  <svg viewBox="0 0 16 16" width={12} height={12} fill="none" stroke="currentColor" strokeWidth="1.6">
                    <path d="M4 6l4 4 4-4" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                  {hiddenCount} comment{hiddenCount === 1 ? "" : "s"} hidden in between
                </button>
              </li>
              {visibleComments.slice(-2).map(renderRow)}
            </>
          ) : (
            visibleComments.map(renderRow)
          )}
        </ul>
      )}

      {/* ── Bottom composer / reply bar — hidden while editing inline ─────── */}
      {editingId == null && (
      <div
        className={[
          "px-3 pb-3 pt-2",
          // In the All Comments card, separate the reply bar from the thread.
          isInline ? "border-t" : "",
        ].join(" ")}
        style={isInline ? { borderColor: "rgba(13,13,13,0.08)" } : undefined}
      >
        {/* Reply-context chip — who/what we're replying to (with × to remove). */}
        {replyingTo && (
          <div className="mb-2 flex items-center gap-1 rounded bg-gray-100 px-2 py-1 text-[12px] leading-[18px]">
            <span className="min-w-0 flex-1 truncate">
              <span className="text-wps-text-primary">
                Reply {resolveName(replyingTo.user_id)}
              </span>
              <span className="text-wps-text-muted">
                ：{previewText(replyingTo.content)}
              </span>
            </span>
            <button
              type="button"
              aria-label="Remove reply"
              title="Remove reply"
              onClick={() => setReplyingTo(null)}
              className="flex h-4 w-4 shrink-0 items-center justify-center rounded text-wps-text-muted hover:bg-gray-200"
            >
              <svg viewBox="0 0 16 16" width={11} height={11} fill="none" stroke="currentColor" strokeWidth="1.6">
                <path d="M4 4l8 8M12 4l-8 8" strokeLinecap="round" />
              </svg>
            </button>
          </div>
        )}

        {!composerOpen ? (
          /* Collapsed reply box — clicking it expands the full composer. */
          <button
            type="button"
            onClick={() => setComposerExpanded(true)}
            className="block w-full rounded-md border px-2.5 py-1.5 text-left text-[13px] leading-[20px] text-wps-text-muted transition-colors hover:border-[#1F69E0]"
            style={{ borderColor: "rgba(13,13,13,0.18)" }}
          >
            Click to enter a comment
          </button>
        ) : (
          renderComposer()
        )}
      </div>
      )}

      {/* Delete confirmation — dims the whole tile (not a separate modal). */}
      {confirmDelete && (
        <div
          className="absolute inset-0 z-[30] flex flex-col items-center justify-center gap-4 rounded-xl"
          style={{ background: "rgba(0,0,0,0.45)" }}
        >
          <p className="text-[14px] font-medium text-wps-text-primary">
            {confirmDelete.kind === "thread"
              ? "Delete all comments?"
              : "Delete this comment?"}
          </p>
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setConfirmDelete(null)}
              className="rounded-md border bg-white px-4 py-1.5 text-[13px] font-medium text-wps-text-primary hover:bg-gray-50"
              style={{ borderColor: "rgba(13,13,13,0.18)" }}
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={() => void runDelete()}
              className="rounded-md bg-[#1F69E0] px-4 py-1.5 text-[13px] font-medium text-white hover:brightness-95 disabled:opacity-60"
            >
              {busy ? "…" : "Delete"}
            </button>
          </div>
        </div>
      )}
    </>
  );

  // Inline (inside an All Comments card): render in normal flow, no portal.
  if (isInline) {
    return (
      <div ref={tileRef} className="relative">
        {body}
      </div>
    );
  }

  // Floating: portaled tile anchored to the cell.
  return createPortal(
    <div
      ref={tileRef}
      style={{
        position: "fixed",
        top: clampedTop,
        left: position.left,
        width: TILE_WIDTH,
        zIndex: 1500,
      }}
      className="rounded-xl border bg-white shadow-[0_12px_32px_0_rgba(13,13,13,0.18)]"
      onMouseEnter={onPointerEnter}
      onMouseLeave={onPointerLeave}
      onMouseDown={onInteract}
    >
      {body}
    </div>,
    document.body,
  );
}

// ── Per-row rendering inside the thread (view mode) ─────────────────────────

interface CommentRowProps {
  comment: Comment;
  /** The top (first) comment of the thread gets the full ⋯ menu; others get
   *  only Edit + Delete Comment. */
  isTop: boolean;
  /** Include the color swatches in the ⋯ menu (off for the sidebar cards). */
  showColorOption?: boolean;
  /** All comment ids anchored to this cell — for "Delete Thread" / color. */
  threadIds: number[];
  /** Current indicator color of the thread. */
  threadColor: string;
  /** If this comment is a reply, the parent's author name + truncated text. */
  replyToName: string | null;
  replyToText: string | null;
  /** Load this comment into the shared composer to edit it. */
  onEdit: (comment: Comment) => void;
  /** Begin a reply to this comment (focuses the composer with a context chip). */
  onReply: (comment: Comment) => void;
  /** Ask the tile to show the delete-confirmation scrim for this comment or the
   *  whole thread. The tile owns the actual deletion. */
  onRequestDelete: (kind: "comment" | "thread") => void;
  /** When this comment is being edited, the inline composer to render IN PLACE
   *  of the comment's text body — the avatar / name / timestamp header stays put
   *  so the edit form "opens on the text only" (WPS parity). */
  editingComposer?: React.ReactNode;
}

function CommentRow({
  comment,
  isTop,
  showColorOption = true,
  threadIds,
  threadColor,
  replyToName,
  replyToText,
  onEdit,
  onReply,
  onRequestDelete,
  editingComposer,
}: CommentRowProps) {
  const { setThreadColor } = useCommentThreadActions();
  const authorName = useAuthorName(comment.user_id);

  const moreBtnRef = useRef<HTMLButtonElement>(null);
  const [menuRect, setMenuRect] = useState<DOMRect | null>(null);

  return (
    <li
      className="group border-b py-1.5 last:border-b-0"
      style={{ borderColor: "rgba(13,13,13,0.06)" }}
    >
      <div className="flex items-start gap-2">
        <CommentAvatar userId={comment.user_id} displayName={authorName} size={24} />
        <div className="min-w-0 flex-1">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-medium text-wps-text-primary">
              {authorName}
            </span>
            {/* Hover actions: Reply (comment icon) + "⋯" overflow. */}
            <div className="flex shrink-0 items-center gap-0.5">
              <button
                type="button"
                title="Reply"
                aria-label="Reply"
                onClick={() => onReply(comment)}
                className="rounded p-0.5 text-wps-text-secondary opacity-0 hover:bg-gray-100 group-hover:opacity-100"
              >
                <CommentIcon className="h-3.5 w-3.5" />
              </button>
              <button
                ref={moreBtnRef}
                type="button"
                title="More actions"
                aria-label="More actions"
                aria-haspopup="menu"
                onClick={() =>
                  setMenuRect((r) =>
                    r ? null : moreBtnRef.current?.getBoundingClientRect() ?? null,
                  )
                }
                className={[
                  "rounded p-0.5 text-wps-text-secondary hover:bg-gray-100",
                  menuRect ? "opacity-100" : "opacity-0 group-hover:opacity-100",
                ].join(" ")}
              >
                <svg viewBox="0 0 16 16" width={14} height={14} fill="currentColor">
                  <circle cx="3.5" cy="8" r="1.3" />
                  <circle cx="8" cy="8" r="1.3" />
                  <circle cx="12.5" cy="8" r="1.3" />
                </svg>
              </button>
            </div>
          </div>

          {/* Timestamp sits directly under the name (WPS parity) — above the
              text body and above the inline edit composer. While this comment is
              being edited it reads "Just now" (the edit is happening now); read
              rows show the comment's own relative time. */}
          <div className="mt-0.5 text-[10px] text-wps-text-muted">
            {editingComposer != null ? "Just now" : relativeTime(comment.created_at)}
          </div>

          {editingComposer != null ? (
            // Editing: the inline composer (prefilled with the existing content)
            // takes the text's place; the avatar / name / timestamp header stays.
            <div className="mt-1">{editingComposer}</div>
          ) : (
            <>
              <p className="mt-1 whitespace-pre-wrap break-words text-[12px] text-wps-text-primary">
                {comment.content ?? ""}
              </p>

              {replyToName != null && (
                <CommentReplyBadge
                  authorName={replyToName}
                  content={replyToText ?? ""}
                />
              )}
            </>
          )}
        </div>
      </div>

      {menuRect && (
        <CommentActionsMenu
          anchorRect={menuRect}
          currentColor={threadColor}
          showThreadOptions={isTop}
          showColorOption={showColorOption}
          onEdit={() => {
            setMenuRect(null);
            onEdit(comment);
          }}
          onDeleteComment={() => {
            setMenuRect(null);
            onRequestDelete("comment");
          }}
          onDeleteThread={() => {
            setMenuRect(null);
            onRequestDelete("thread");
          }}
          onChangeColor={(hex) => {
            setMenuRect(null);
            void setThreadColor(threadIds, hex);
          }}
          onClose={() => setMenuRect(null)}
        />
      )}
    </li>
  );
}


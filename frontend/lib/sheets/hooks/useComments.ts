"use client";

import useSWR, { useSWRConfig } from "swr";
import useSWRMutation from "swr/mutation";

import { fetcher, mutationFetcher } from "@/sheets/fetcher";
import type { UndoEntry } from "@/sheets/hooks/useUndoRedo";
import type {
  Comment,
  CommentCreate,
  CommentList,
} from "@/sheets/types/Comment";

const SHEETS_BASE = "/api/sheets/sheets";
const COMMENTS_BASE = "/api/sheets/comments";

// Matches the comment-LIST keys (sheet: …/sheets/{id}/comments, workbook:
// …/workbooks/{id}/comments) but NOT single-comment mutation keys
// (…/comments/{id}). Used to keep the middle modal AND the All Comments
// sidebar in sync after any comment write.
const COMMENT_LIST_KEY_RE = /\/comments$/;
type MutateFn = (
  matcher: (key: unknown) => boolean,
) => Promise<unknown[]>;

function revalidateCommentLists(mutate: MutateFn) {
  void mutate(
    (key) => typeof key === "string" && COMMENT_LIST_KEY_RE.test(key),
  );
}

/** GET /api/sheets/sheets/{sheetId}/comments — all comments for the sheet. */
export function useComments(sheetId: number | null | undefined) {
  const url = sheetId != null ? `${SHEETS_BASE}/${sheetId}/comments` : null;
  const { data, error, isLoading, mutate } = useSWR<CommentList>(
    url,
    fetcher,
  );
  return {
    comments: data?.items ?? [],
    total: data?.total ?? 0,
    isLoading,
    error,
    mutate,
  };
}

const WORKBOOKS_BASE = "/api/sheets/workbooks";

/** GET /api/sheets/workbooks/{workbookId}/comments — every comment across all
 *  sheets (the sidebar's "All Sheets" scope). Pass null to skip the fetch. */
export function useWorkbookComments(workbookId: number | null | undefined) {
  const url =
    workbookId != null ? `${WORKBOOKS_BASE}/${workbookId}/comments` : null;
  const { data, error, isLoading } = useSWR<CommentList>(url, fetcher);
  return {
    comments: data?.items ?? [],
    total: data?.total ?? 0,
    isLoading,
    error,
  };
}

/** POST /api/sheets/sheets/{sheetId}/comments — create a new comment. */
export function useCreateComment(sheetId: number | null | undefined) {
  const { mutate } = useSWRConfig();
  const url = sheetId != null ? `${SHEETS_BASE}/${sheetId}/comments` : null;
  return useSWRMutation(
    url,
    (endpoint: string, { arg }: { arg: CommentCreate }) =>
      mutationFetcher<Comment>(endpoint, {
        arg: { method: "POST", body: arg },
      }),
    {
      onSuccess: () => revalidateCommentLists(mutate),
    },
  );
}

/**
 * Thread-level actions for the comment popup's "⋯" menu — operate on every
 * comment anchored to one cell. Implemented as fan-out over the existing
 * per-comment endpoints (threads are small) so no new backend route is needed.
 */
export function useCommentThreadActions() {
  const { mutate } = useSWRConfig();
  const revalidate = () => revalidateCommentLists(mutate);

  /** Set the indicator color on every comment in the thread. */
  async function setThreadColor(commentIds: number[], color: string) {
    await Promise.all(
      commentIds.map((id) =>
        mutationFetcher<Comment>(`${COMMENTS_BASE}/${id}`, {
          arg: { method: "PATCH", body: { color } },
        }),
      ),
    );
    revalidate();
  }

  /** Delete every comment in the thread. */
  async function deleteThread(commentIds: number[]) {
    await Promise.all(
      commentIds.map((id) =>
        mutationFetcher<null>(`${COMMENTS_BASE}/${id}`, {
          arg: { method: "DELETE" },
        }),
      ),
    );
    revalidate();
  }

  /** Edit a single comment's content (used by the shared composer in edit mode). */
  async function editComment(id: number, content: string) {
    await mutationFetcher<Comment>(`${COMMENTS_BASE}/${id}`, {
      arg: { method: "PATCH", body: { content } },
    });
    revalidate();
  }

  /** Resolve / reopen the whole thread (a thread is resolved iff every comment
   *  is). Used by the "Resolve and Hide Thread" / "Reopen Thread" actions. */
  async function setThreadResolved(commentIds: number[], resolved: boolean) {
    await Promise.all(
      commentIds.map((id) =>
        mutationFetcher<Comment>(`${COMMENTS_BASE}/${id}`, {
          arg: { method: "PATCH", body: { is_resolved: resolved } },
        }),
      ),
    );
    revalidate();
  }

  return { setThreadColor, deleteThread, editComment, setThreadResolved };
}

/**
 * Undo-aware comment operations. Wraps create / edit / resolve / recolor /
 * delete so each pushes a reversible entry onto the editor's undo stack
 * (Cmd+Z). Pass `pushUndo` from the page (undoRedo.push); when omitted the ops
 * behave exactly like the raw hooks (no undo), so callers degrade gracefully.
 *
 * Inverse strategy (mirrors the CF / pivot entity-undo pattern):
 *  - PATCH ops (edit content, resolve/reopen, recolor) target STABLE ids →
 *    snapshot the prior value, restore it on undo. No id-swap.
 *  - create → undo DELETEs the new id; redo re-creates and re-captures the
 *    new id into a mutable ref so a second undo still hits the live row.
 *  - single-comment delete → undo recreates it (new id) + restores its color /
 *    resolved flag. Whole-THREAD delete is NOT undoable yet (recreating N
 *    comments with remapped parent_comment_id chains is a separate task) — the
 *    caller is told via the returned `canUndoDelete` guard.
 */
export function useUndoableCommentActions(
  sheetId: number | null | undefined,
  pushUndo?: (entry: UndoEntry) => void,
) {
  const { mutate } = useSWRConfig();
  const { trigger: createComment } = useCreateComment(sheetId);
  const base = useCommentThreadActions();
  const revalidate = () => revalidateCommentLists(mutate);

  const patchComment = (id: number, body: Record<string, unknown>) =>
    mutationFetcher<Comment>(`${COMMENTS_BASE}/${id}`, {
      arg: { method: "PATCH", body },
    });

  /** Create a comment; undo deletes it, redo re-creates (id-swap safe). */
  async function createCommentUndoable(arg: CommentCreate): Promise<Comment | undefined> {
    const created = await createComment(arg);
    if (created?.id != null && pushUndo) {
      let liveId = created.id;
      pushUndo({
        do: async () => {
          const re = await createComment(arg);
          if (re?.id != null) liveId = re.id;
        },
        undo: async () => {
          await base.deleteThread([liveId]);
        },
      });
    }
    return created;
  }

  /** Edit one comment's content; undo restores the prior content. */
  async function editCommentUndoable(id: number, content: string, priorContent: string | null) {
    await base.editComment(id, content);
    if (pushUndo) {
      pushUndo({
        do: () => base.editComment(id, content),
        undo: () => base.editComment(id, priorContent ?? ""),
      });
    }
  }

  /** Resolve / reopen a thread; undo flips it back. */
  async function setThreadResolvedUndoable(ids: number[], resolved: boolean) {
    await base.setThreadResolved(ids, resolved);
    if (pushUndo) {
      pushUndo({
        do: () => base.setThreadResolved(ids, resolved),
        undo: () => base.setThreadResolved(ids, !resolved),
      });
    }
  }

  /** Recolor a thread; undo restores each comment's prior color. */
  async function setThreadColorUndoable(
    ids: number[],
    color: string,
    priorColors: Map<number, string | null>,
  ) {
    await base.setThreadColor(ids, color);
    if (pushUndo) {
      pushUndo({
        do: () => base.setThreadColor(ids, color),
        undo: async () => {
          await Promise.all(
            ids.map((id) => patchComment(id, { color: priorColors.get(id) ?? null })),
          );
          revalidate();
        },
      });
    }
  }

  /** Delete a SINGLE comment; undo recreates it (+restores color/resolved). */
  async function deleteCommentUndoable(comment: Comment) {
    await base.deleteThread([comment.id]);
    if (pushUndo) {
      // `recreate` returns the new id so a redo→undo cycle stays consistent.
      const recreate = async (): Promise<number | null> => {
        const re = await createComment({
          row_start: comment.row_start,
          col_start: comment.col_start,
          row_end: comment.row_end,
          col_end: comment.col_end,
          content: comment.content ?? "",
          parent_comment_id: comment.parent_comment_id,
        });
        if (re?.id == null) return null;
        const patch: Record<string, unknown> = {};
        if (comment.color != null) patch.color = comment.color;
        if (comment.is_resolved) patch.is_resolved = true;
        if (Object.keys(patch).length > 0) await patchComment(re.id, patch);
        revalidate();
        return re.id;
      };
      let liveId = comment.id;
      pushUndo({
        do: async () => {
          await base.deleteThread([liveId]);
        },
        undo: async () => {
          const newId = await recreate();
          if (newId != null) liveId = newId;
        },
      });
    }
  }

  return {
    createCommentUndoable,
    editCommentUndoable,
    setThreadResolvedUndoable,
    setThreadColorUndoable,
    deleteCommentUndoable,
    // Raw thread actions still available for the un-undoable thread-delete path.
    raw: base,
  };
}

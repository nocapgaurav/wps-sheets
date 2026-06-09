"use client";

/**
 * SWR hooks for the DocumentWatermark singleton resource.
 *
 * Endpoints:
 *   GET    /api/sheets/workbooks/{workbook_id}/watermark  → DocumentWatermark | 404
 *   PUT    /api/sheets/workbooks/{workbook_id}/watermark  → DocumentWatermark (upsert)
 *   DELETE /api/sheets/workbooks/{workbook_id}/watermark  → {deleted: bool}
 *
 * Rule F1: hooks live here, not inline in components.
 * Rule F2: components call useWatermark / useUpsertWatermark / useDeleteWatermark,
 *          never useSWR directly.
 */

import useSWR, { useSWRConfig } from "swr";
import useSWRMutation from "swr/mutation";

import { FetchError, fetcher, mutationFetcher } from "@/sheets/fetcher";
import type {
  DocumentWatermark,
  DocumentWatermarkDeleteOut,
  DocumentWatermarkUpsert,
} from "@/sheets/types/DocumentWatermark";

const WORKBOOKS_BASE = "/api/sheets/workbooks";

// ── Query hook ─────────────────────────────────────────────────────────────

/**
 * GET /api/sheets/workbooks/{workbookId}/watermark
 *
 * Returns null when no watermark exists (404 from the backend).
 * Pass workbookId=null to suspend fetching (e.g. before the workbook loads).
 */
export function useWatermark(workbookId: number | null) {
  const url = workbookId != null ? `${WORKBOOKS_BASE}/${workbookId}/watermark` : null;
  const { data, error, isLoading, mutate } = useSWR<DocumentWatermark>(
    url,
    async (endpoint: string) => {
      try {
        return await fetcher<DocumentWatermark>(endpoint);
      } catch (err) {
        if (err instanceof FetchError && err.status === 404) {
          // No watermark set — this is the natural "none" state.
          return null as unknown as DocumentWatermark;
        }
        throw err;
      }
    },
  );
  return {
    watermark: data ?? null,
    error,
    isLoading,
    refresh: mutate,
  };
}

// ── Upsert mutation hook ───────────────────────────────────────────────────

/**
 * PUT /api/sheets/workbooks/{workbookId}/watermark
 *
 * Creates the watermark if none exists, updates it if one already exists.
 * On success, updates the cached GET response for the same key.
 */
export function useUpsertWatermark(workbookId: number) {
  const { mutate } = useSWRConfig();
  const url = `${WORKBOOKS_BASE}/${workbookId}/watermark`;
  return useSWRMutation(
    url,
    (endpoint: string, { arg }: { arg: DocumentWatermarkUpsert }) =>
      mutationFetcher<DocumentWatermark>(endpoint, {
        arg: { method: "PUT", body: arg },
      }),
    {
      onSuccess: (data) => {
        mutate(url, data, false);
      },
    },
  );
}

// ── Delete mutation hook ───────────────────────────────────────────────────

/**
 * DELETE /api/sheets/workbooks/{workbookId}/watermark
 *
 * Removes the watermark. On success, resets the cached GET to null
 * so subsequent reads show no watermark without a network round-trip.
 */
export function useDeleteWatermark(workbookId: number) {
  const { mutate } = useSWRConfig();
  const url = `${WORKBOOKS_BASE}/${workbookId}/watermark`;
  return useSWRMutation(
    url,
    (endpoint: string) =>
      mutationFetcher<DocumentWatermarkDeleteOut>(endpoint, {
        arg: { method: "DELETE" },
      }),
    {
      onSuccess: () => {
        // Optimistically clear the cache so GET returns null immediately.
        mutate(url, null, false);
      },
    },
  );
}

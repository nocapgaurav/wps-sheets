"use client";

import useSWR from "swr";
import useSWRMutation from "swr/mutation";

import { fetcher, mutationFetcher } from "@/sheets/fetcher";
import type { ShareLink, ShareLinkUpdate } from "@/sheets/types/ShareLink";

const shareUrl = (workbookId: number | null | undefined): string | null =>
  workbookId != null ? `/api/sheets/workbooks/${workbookId}/share-link` : null;

/** GET …/workbooks/{id}/share-link → the workbook's persisted Share settings.
 *  The backend lazily materialises defaults on first read. */
export function useShareLink(workbookId: number | null | undefined) {
  const url = shareUrl(workbookId);
  const { data, error, isLoading, mutate } = useSWR<ShareLink>(url, fetcher);
  return { shareLink: data, error, isLoading, refresh: mutate };
}

/** PATCH …/workbooks/{id}/share-link → upsert the supplied partial. */
export function useUpdateShareLink(workbookId: number | null | undefined) {
  const url = shareUrl(workbookId);
  return useSWRMutation(
    url,
    (endpoint: string, { arg }: { arg: ShareLinkUpdate }) =>
      mutationFetcher<ShareLink>(endpoint, {
        arg: { method: "PATCH", body: arg },
      }),
  );
}

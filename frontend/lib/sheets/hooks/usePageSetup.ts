"use client";

import useSWR, { useSWRConfig } from "swr";
import useSWRMutation from "swr/mutation";

import { fetcher, mutationFetcher } from "@/sheets/fetcher";
import type { PageSetup, PageSetupUpdate } from "@/sheets/types/PageSetup";

const SHEETS_BASE = "/api/sheets/sheets";

// ── Query hook ────────────────────────────────────────────────────────────

/**
 * GET /api/sheets/sheets/{sheetId}/page-setup
 * Returns the page setup for the sheet.  The backend auto-creates a default
 * record on first access, so this never returns null for a valid sheet.
 * Pass sheetId=null to suspend fetching.
 */
export function usePageSetup(sheetId: number | null | undefined) {
  const url =
    sheetId != null ? `${SHEETS_BASE}/${sheetId}/page-setup` : null;
  const { data, error, isLoading, mutate } = useSWR<PageSetup>(url, fetcher);
  return {
    pageSetup: data ?? null,
    error,
    isLoading,
    refresh: mutate,
  };
}

// ── Mutation hook ─────────────────────────────────────────────────────────

/**
 * PUT /api/sheets/sheets/{sheetId}/page-setup
 * Full-replacement upsert.  On success, updates the cached GET response.
 */
export function useUpsertPageSetup(sheetId: number | null | undefined) {
  const { mutate } = useSWRConfig();
  const url =
    sheetId != null ? `${SHEETS_BASE}/${sheetId}/page-setup` : null;
  return useSWRMutation(
    url,
    (endpoint: string, { arg }: { arg: PageSetupUpdate }) =>
      mutationFetcher<PageSetup>(endpoint, {
        arg: { method: "PUT", body: arg },
      }),
    {
      onSuccess: (data) => {
        if (url) mutate(url, data, false);
      },
    },
  );
}

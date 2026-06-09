"use client";

import useSWR, { useSWRConfig } from "swr";
import useSWRMutation from "swr/mutation";

import { fetcher, mutationFetcher } from "@/sheets/fetcher";
import type {
  Hyperlink,
  HyperlinkCreate,
  HyperlinkList,
  HyperlinkUpdate,
} from "@/sheets/types/Hyperlink";

const SHEETS_BASE = "/api/sheets/sheets";
const HYPERLINKS_BASE = "/api/sheets/hyperlinks";

// ── Query hooks ────────────────────────────────────────────────────────────

/**
 * GET /api/sheets/sheets/{sheetId}/hyperlinks
 * Returns all hyperlinks for a sheet.
 * Pass sheetId=null to suspend fetching.
 */
export function useHyperlinks(sheetId: number | null) {
  const url = sheetId != null ? `${SHEETS_BASE}/${sheetId}/hyperlinks` : null;
  const { data, error, isLoading, mutate } = useSWR<HyperlinkList>(url, fetcher);
  return {
    hyperlinks: data?.items ?? [],
    total: data?.total ?? 0,
    page: data?.page ?? 1,
    error,
    isLoading,
    refresh: mutate,
  };
}

// ── Mutation hooks ─────────────────────────────────────────────────────────

/**
 * POST /api/sheets/sheets/{sheetId}/hyperlinks
 * Creates a new hyperlink at a cell position.
 * On success, invalidates the list cache for this sheet.
 */
export function useCreateHyperlink(sheetId: number) {
  const { mutate } = useSWRConfig();
  const listUrl = `${SHEETS_BASE}/${sheetId}/hyperlinks`;
  return useSWRMutation(
    listUrl,
    (endpoint: string, { arg }: { arg: HyperlinkCreate }) =>
      mutationFetcher<Hyperlink>(endpoint, { arg: { method: "POST", body: arg } }),
    {
      onSuccess: () => {
        mutate(listUrl);
      },
    },
  );
}

/**
 * PATCH /api/sheets/hyperlinks/{id}
 * Partial-update a specific hyperlink record by id.
 * On success, invalidates all /hyperlinks list caches (broadcast).
 */
export function useUpdateHyperlink(id: number) {
  const { mutate } = useSWRConfig();
  const url = `${HYPERLINKS_BASE}/${id}`;
  return useSWRMutation(
    url,
    (endpoint: string, { arg }: { arg: HyperlinkUpdate }) =>
      mutationFetcher<Hyperlink>(endpoint, { arg: { method: "PATCH", body: arg } }),
    {
      onSuccess: () => {
        mutate(
          (key: unknown) =>
            typeof key === "string" && key.includes("/hyperlinks"),
        );
      },
    },
  );
}

/**
 * DELETE /api/sheets/hyperlinks/{id}
 * On success, invalidates all /hyperlinks list caches (broadcast).
 */
export function useDeleteHyperlink(id: number) {
  const { mutate } = useSWRConfig();
  const url = `${HYPERLINKS_BASE}/${id}`;
  return useSWRMutation(
    url,
    (endpoint: string) =>
      mutationFetcher<{ deleted: boolean }>(endpoint, {
        arg: { method: "DELETE" },
      }),
    {
      onSuccess: () => {
        mutate(url, undefined, false);
        mutate(
          (key: unknown) =>
            typeof key === "string" &&
            key.includes("/hyperlinks") &&
            key !== url,
        );
      },
    },
  );
}

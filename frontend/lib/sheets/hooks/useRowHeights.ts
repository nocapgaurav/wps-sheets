"use client";

import useSWR, { useSWRConfig } from "swr";
import useSWRMutation from "swr/mutation";

import { fetcher, mutationFetcher } from "@/sheets/fetcher";
import type {
  RowHeight,
  RowHeightCreate,
  RowHeightList,
  RowHeightUpdate,
} from "@/sheets/types/RowHeight";

const SHEETS_BASE = "/api/sheets/sheets";
const HEIGHTS_BASE = "/api/sheets/row-heights";

// ── Query hooks ───────────────────────────────────────────────────────────

/**
 * GET /api/sheets/sheets/{sheetId}/row-heights
 * Returns all row-height overrides for a sheet.
 * Pass sheetId=null to suspend fetching.
 */
export function useRowHeights(sheetId: number | null | undefined) {
  const url =
    sheetId != null ? `${SHEETS_BASE}/${sheetId}/row-heights` : null;
  const { data, error, isLoading, mutate } = useSWR<RowHeightList>(
    url,
    fetcher,
  );
  return {
    rowHeights: data?.items ?? [],
    total: data?.total ?? 0,
    page: data?.page ?? 1,
    error,
    isLoading,
    refresh: mutate,
  };
}

// ── Mutation hooks ────────────────────────────────────────────────────────

/**
 * POST /api/sheets/sheets/{sheetId}/row-heights
 * Upsert: creates or replaces the override for (sheetId, row_index).
 * On success, invalidates the list cache for this sheet.
 */
export function useUpsertRowHeight(sheetId: number | null | undefined) {
  const { mutate } = useSWRConfig();
  const url =
    sheetId != null ? `${SHEETS_BASE}/${sheetId}/row-heights` : null;
  return useSWRMutation(
    url,
    (endpoint: string, { arg }: { arg: RowHeightCreate }) =>
      mutationFetcher<RowHeight>(endpoint, { arg: { method: "POST", body: arg } }),
    {
      onSuccess: () => {
        if (url) mutate(url);
      },
    },
  );
}

/**
 * PATCH /api/sheets/row-heights/{id}
 * Partial-update a specific row-height record by id.
 * On success, invalidates the list cache for the owning sheet (broadcast).
 */
export function useUpdateRowHeight(id: number | null | undefined) {
  const { mutate } = useSWRConfig();
  const url = id != null ? `${HEIGHTS_BASE}/${id}` : null;
  return useSWRMutation(
    url,
    (endpoint: string, { arg }: { arg: RowHeightUpdate }) =>
      mutationFetcher<RowHeight>(endpoint, {
        arg: { method: "PATCH", body: arg },
      }),
    {
      onSuccess: () => {
        mutate(
          (key: unknown) =>
            typeof key === "string" && key.includes("/row-heights"),
        );
      },
    },
  );
}

/**
 * DELETE /api/sheets/row-heights/{id}
 * On success, invalidates the list cache for the owning sheet (broadcast).
 */
export function useDeleteRowHeight(id: number | null | undefined) {
  const { mutate } = useSWRConfig();
  const url = id != null ? `${HEIGHTS_BASE}/${id}` : null;
  return useSWRMutation(
    url,
    (endpoint: string) =>
      mutationFetcher<{ deleted: boolean }>(endpoint, {
        arg: { method: "DELETE" },
      }),
    {
      onSuccess: () => {
        mutate(
          (key: unknown) =>
            typeof key === "string" && key.includes("/row-heights"),
        );
      },
    },
  );
}

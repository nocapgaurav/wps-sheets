"use client";

import useSWR, { useSWRConfig } from "swr";
import useSWRMutation from "swr/mutation";

import { fetcher, mutationFetcher } from "@/sheets/fetcher";
import type {
  ColumnWidth,
  ColumnWidthCreate,
  ColumnWidthList,
  ColumnWidthUpdate,
} from "@/sheets/types/ColumnWidth";

const SHEETS_BASE = "/api/sheets/sheets";
const WIDTHS_BASE = "/api/sheets/column-widths";

// ── Query hooks ───────────────────────────────────────────────────────────

/**
 * GET /api/sheets/sheets/{sheetId}/column-widths
 * Returns all column-width overrides for a sheet.
 * Pass sheetId=null to suspend fetching.
 */
export function useColumnWidths(sheetId: number | null | undefined) {
  const url =
    sheetId != null ? `${SHEETS_BASE}/${sheetId}/column-widths` : null;
  const { data, error, isLoading, mutate } = useSWR<ColumnWidthList>(
    url,
    fetcher,
  );
  return {
    columnWidths: data?.items ?? [],
    total: data?.total ?? 0,
    page: data?.page ?? 1,
    error,
    isLoading,
    refresh: mutate,
  };
}

// ── Mutation hooks ────────────────────────────────────────────────────────

/**
 * POST /api/sheets/sheets/{sheetId}/column-widths
 * Upsert: creates or replaces the override for (sheetId, col_index).
 * On success, invalidates the list cache for this sheet.
 */
export function useUpsertColumnWidth(sheetId: number | null | undefined) {
  const { mutate } = useSWRConfig();
  const url =
    sheetId != null ? `${SHEETS_BASE}/${sheetId}/column-widths` : null;
  return useSWRMutation(
    url,
    (endpoint: string, { arg }: { arg: ColumnWidthCreate }) =>
      mutationFetcher<ColumnWidth>(endpoint, { arg: { method: "POST", body: arg } }),
    {
      onSuccess: () => {
        if (url) mutate(url);
      },
    },
  );
}

/**
 * PATCH /api/sheets/column-widths/{id}
 * Partial-update a specific column-width record by id.
 * On success, invalidates the list cache for the owning sheet (broadcast).
 */
export function useUpdateColumnWidth(id: number | null | undefined) {
  const { mutate } = useSWRConfig();
  const url = id != null ? `${WIDTHS_BASE}/${id}` : null;
  return useSWRMutation(
    url,
    (endpoint: string, { arg }: { arg: ColumnWidthUpdate }) =>
      mutationFetcher<ColumnWidth>(endpoint, {
        arg: { method: "PATCH", body: arg },
      }),
    {
      onSuccess: () => {
        mutate(
          (key: unknown) =>
            typeof key === "string" && key.includes("/column-widths"),
        );
      },
    },
  );
}

/**
 * DELETE /api/sheets/column-widths/{id}
 * On success, invalidates the list cache for the owning sheet (broadcast).
 */
export function useDeleteColumnWidth(id: number | null | undefined) {
  const { mutate } = useSWRConfig();
  const url = id != null ? `${WIDTHS_BASE}/${id}` : null;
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
            typeof key === "string" && key.includes("/column-widths"),
        );
      },
    },
  );
}

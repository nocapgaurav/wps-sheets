"use client";

import useSWR, { useSWRConfig } from "swr";
import useSWRMutation from "swr/mutation";

import { fetcher, mutationFetcher } from "@/sheets/fetcher";
import type {
  PivotTable,
  PivotTableCreate,
  PivotTableList,
  PivotTableUpdate,
} from "@/sheets/types/PivotTable";

const SHEETS_BASE = "/api/sheets/sheets";
const PIVOT_BASE = "/api/sheets/pivot-tables";

// ── Query hooks ───────────────────────────────────────────────────────────

/**
 * GET /api/sheets/sheets/{sheetId}/pivot-tables
 * Returns all pivot tables for a sheet.
 * Pass sheetId=null to suspend fetching (deferred init pattern).
 */
export function usePivotTables(sheetId: number | null) {
  const url =
    sheetId != null ? `${SHEETS_BASE}/${sheetId}/pivot-tables` : null;
  const { data, error, isLoading, mutate } = useSWR<PivotTableList>(
    url,
    fetcher,
  );
  return {
    items: data?.items ?? [],
    total: data?.total ?? 0,
    page: data?.page ?? 1,
    error,
    isLoading,
    mutate,
  };
}

// ── Mutation hooks ────────────────────────────────────────────────────────

/**
 * POST /api/sheets/sheets/{sheetId}/pivot-tables
 * Creates a new pivot table on a sheet.
 * On success, invalidates the sheet's pivot-tables list.
 */
export function useCreatePivotTable(sheetId: number) {
  const { mutate } = useSWRConfig();
  const listUrl = `${SHEETS_BASE}/${sheetId}/pivot-tables`;
  return useSWRMutation(
    listUrl,
    (endpoint: string, { arg }: { arg: PivotTableCreate }) =>
      mutationFetcher<PivotTable>(endpoint, { arg: { method: "POST", body: arg } }),
    {
      onSuccess: () => {
        mutate(listUrl);
      },
    },
  );
}

/**
 * PATCH /api/sheets/pivot-tables/{id}
 * Partial-update a specific pivot table by id.
 * On success, invalidates all pivot-table list caches (broadcast).
 */
export function useUpdatePivotTable(id: number) {
  const { mutate } = useSWRConfig();
  const url = `${PIVOT_BASE}/${id}`;
  return useSWRMutation(
    url,
    (endpoint: string, { arg }: { arg: PivotTableUpdate }) =>
      mutationFetcher<PivotTable>(endpoint, {
        arg: { method: "PATCH", body: arg },
      }),
    {
      onSuccess: (data) => {
        mutate(url, data, false);
        mutate(
          (key: unknown) =>
            typeof key === "string" && key.includes("/pivot-tables"),
        );
      },
    },
  );
}

/**
 * DELETE /api/sheets/pivot-tables/{id}
 * Deletes a pivot table by id.
 * On success, invalidates all pivot-table list caches (broadcast).
 */
export function useDeletePivotTable(id: number) {
  const { mutate } = useSWRConfig();
  const url = `${PIVOT_BASE}/${id}`;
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
            typeof key === "string" && key.includes("/pivot-tables"),
        );
      },
    },
  );
}

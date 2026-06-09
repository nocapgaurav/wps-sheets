"use client";

import useSWR, { useSWRConfig } from "swr";
import useSWRMutation from "swr/mutation";

import { fetcher, mutationFetcher } from "@/sheets/fetcher";
import type {
  ExcelTable,
  ExcelTableColumnList,
  ExcelTableCreate,
  ExcelTableList,
  ExcelTableUpdate,
} from "@/sheets/types/ExcelTable";

const SHEETS_BASE = "/api/sheets/sheets";
const TABLES_BASE = "/api/sheets/excel-tables";

// ── Query hooks ───────────────────────────────────────────────────────────

/**
 * GET /api/sheets/sheets/{sheetId}/excel-tables
 * Returns all Excel tables for a sheet.
 * Pass sheetId=null to suspend fetching.
 */
export function useExcelTables(sheetId: number | null | undefined) {
  const url =
    sheetId != null ? `${SHEETS_BASE}/${sheetId}/excel-tables` : null;
  const { data, error, isLoading, mutate } = useSWR<ExcelTableList>(
    url,
    fetcher,
  );
  return {
    tables: data?.items ?? [],
    total: data?.total ?? 0,
    page: data?.page ?? 1,
    error,
    isLoading,
    refresh: mutate,
  };
}

/**
 * GET /api/sheets/excel-tables/{tableId}/columns
 * Returns all column definitions for a specific Excel table.
 * Pass tableId=null to suspend fetching.
 */
export function useExcelTableColumns(tableId: number | null | undefined) {
  const url =
    tableId != null ? `${TABLES_BASE}/${tableId}/columns` : null;
  const { data, error, isLoading, mutate } = useSWR<ExcelTableColumnList>(
    url,
    fetcher,
  );
  return {
    columns: data?.items ?? [],
    total: data?.total ?? 0,
    page: data?.page ?? 1,
    error,
    isLoading,
    refresh: mutate,
  };
}

// ── Mutation hooks ────────────────────────────────────────────────────────

/**
 * POST /api/sheets/sheets/{sheetId}/excel-tables
 * Create a new Excel table on a sheet.
 * On success, invalidates the sheet's table list.
 */
export function useCreateExcelTable(sheetId: number | null | undefined) {
  const { mutate } = useSWRConfig();
  const url =
    sheetId != null ? `${SHEETS_BASE}/${sheetId}/excel-tables` : null;
  return useSWRMutation(
    url,
    (endpoint: string, { arg }: { arg: ExcelTableCreate }) =>
      mutationFetcher<ExcelTable>(endpoint, { arg: { method: "POST", body: arg } }),
    {
      onSuccess: () => {
        if (url) mutate(url);
      },
    },
  );
}

/**
 * PATCH /api/sheets/excel-tables/{id}
 * Partial-update a specific Excel table by id.
 * On success, invalidates all table list caches (broadcast).
 */
export function useUpdateExcelTable(id: number | null | undefined) {
  const { mutate } = useSWRConfig();
  const url = id != null ? `${TABLES_BASE}/${id}` : null;
  return useSWRMutation(
    url,
    (endpoint: string, { arg }: { arg: ExcelTableUpdate }) =>
      mutationFetcher<ExcelTable>(endpoint, {
        arg: { method: "PATCH", body: arg },
      }),
    {
      onSuccess: (data) => {
        if (url) mutate(url, data, false);
        mutate(
          (key: unknown) =>
            typeof key === "string" && key.includes("/excel-tables"),
        );
      },
    },
  );
}

/**
 * DELETE /api/sheets/excel-tables/{id}
 * On success, invalidates all table list caches (broadcast).
 */
export function useDeleteExcelTable(id: number | null | undefined) {
  const { mutate } = useSWRConfig();
  const url = id != null ? `${TABLES_BASE}/${id}` : null;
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
            typeof key === "string" && key.includes("/excel-tables"),
        );
      },
    },
  );
}

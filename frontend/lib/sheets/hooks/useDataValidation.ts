"use client";

/**
 * SWR hooks for cell-level data-validation rules.
 *
 *   GET    /api/sheets/sheets/{sheetId}/data-validations
 *   GET    /api/sheets/sheets/{sheetId}/data-validations/cell?row=&col=
 *   POST   /api/sheets/sheets/{sheetId}/data-validations         (upsert)
 *   PATCH  /api/sheets/data-validations/{id}
 *   DELETE /api/sheets/data-validations/{id}
 *   DELETE /api/sheets/sheets/{sheetId}/data-validations/cell?row=&col=
 *
 * The shared `mutate` re-fetches the list cache after every write so the
 * grid's caret indicators stay in sync.
 */

import useSWR, { useSWRConfig } from "swr";
import useSWRMutation from "swr/mutation";

import { fetcher, mutationFetcher } from "@/sheets/fetcher";
import type {
  DataValidation,
  DataValidationCreate,
  DataValidationDeleteResponse,
  DataValidationList,
  DataValidationUpdate,
} from "@/sheets/types/DataValidation";

const SHEETS_BASE = "/api/sheets/sheets";
const DV_BASE = "/api/sheets/data-validations";

/** List all data-validation rules on a sheet. */
export function useDataValidations(sheetId: number | null) {
  const url = sheetId != null ? `${SHEETS_BASE}/${sheetId}/data-validations` : null;
  const { data, error, isLoading, mutate } = useSWR<DataValidationList>(url, fetcher);
  return {
    items: data?.items ?? [],
    total: data?.total ?? 0,
    page: data?.page ?? 1,
    error,
    isLoading,
    refresh: mutate,
  };
}

/** Get the rule for a single cell (or null if none). */
export function useCellDataValidation(
  sheetId: number | null,
  row: number | null,
  col: number | null,
) {
  const url =
    sheetId != null && row != null && col != null
      ? `${SHEETS_BASE}/${sheetId}/data-validations/cell?row=${row}&col=${col}`
      : null;
  const { data, error, isLoading, mutate } = useSWR<DataValidation | null>(url, fetcher);
  return {
    rule: data ?? null,
    error,
    isLoading,
    refresh: mutate,
  };
}

/** Upsert a rule on a cell — POST acts as create-or-replace. */
export function useUpsertDataValidation(sheetId: number) {
  const { mutate } = useSWRConfig();
  const listUrl = `${SHEETS_BASE}/${sheetId}/data-validations`;
  return useSWRMutation(
    listUrl,
    (endpoint: string, { arg }: { arg: DataValidationCreate }) =>
      mutationFetcher<DataValidation>(endpoint, { arg: { method: "POST", body: arg } }),
    {
      onSuccess: () => {
        // Invalidate the list AND any cell-lookup caches for this sheet.
        mutate(listUrl);
        mutate(
          (key) =>
            typeof key === "string" &&
            key.startsWith(`${listUrl}/cell?`),
        );
      },
    },
  );
}

export function useUpdateDataValidation() {
  const { mutate } = useSWRConfig();
  return useSWRMutation(
    DV_BASE,
    (_endpoint: string, { arg }: { arg: { id: number; patch: DataValidationUpdate } }) =>
      mutationFetcher<DataValidation>(`${DV_BASE}/${arg.id}`, {
        arg: { method: "PATCH", body: arg.patch },
      }),
    {
      onSuccess: () => {
        // Refresh every list URL we've cached.
        mutate(
          (key) =>
            typeof key === "string" &&
            (key.includes("/data-validations") || key.includes("/data-validations/cell")),
        );
      },
    },
  );
}

export function useDeleteDataValidation() {
  const { mutate } = useSWRConfig();
  return useSWRMutation(
    DV_BASE,
    (_endpoint: string, { arg }: { arg: number }) =>
      mutationFetcher<DataValidationDeleteResponse>(`${DV_BASE}/${arg}`, {
        arg: { method: "DELETE" },
      }),
    {
      onSuccess: () => {
        mutate(
          (key) =>
            typeof key === "string" &&
            (key.includes("/data-validations") || key.includes("/data-validations/cell")),
        );
      },
    },
  );
}

/** Clear validation on a specific cell. */
export function useClearCellDataValidation(sheetId: number) {
  const { mutate } = useSWRConfig();
  const listUrl = `${SHEETS_BASE}/${sheetId}/data-validations`;
  return useSWRMutation(
    listUrl,
    (_endpoint: string, { arg }: { arg: { row: number; col: number } }) =>
      mutationFetcher<DataValidationDeleteResponse>(
        `${listUrl}/cell?row=${arg.row}&col=${arg.col}`,
        { arg: { method: "DELETE" } },
      ),
    {
      onSuccess: () => {
        mutate(listUrl);
        mutate(
          (key) =>
            typeof key === "string" &&
            key.startsWith(`${listUrl}/cell?`),
        );
      },
    },
  );
}

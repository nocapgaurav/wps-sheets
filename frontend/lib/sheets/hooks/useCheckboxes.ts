"use client";

import useSWR, { useSWRConfig } from "swr";
import useSWRMutation from "swr/mutation";

import { fetcher, mutationFetcher } from "@/sheets/fetcher";
import type {
  Checkbox,
  CheckboxCreate,
  CheckboxList,
  CheckboxUpdate,
} from "@/sheets/types/Checkbox";

const SHEETS_BASE = "/api/sheets/sheets";
const CHECKBOXES_BASE = "/api/sheets/checkboxes";

// ── Query hooks ────────────────────────────────────────────────────────────

/**
 * GET /api/sheets/sheets/{sheetId}/checkboxes
 * Returns all checkboxes for a sheet.
 * Pass sheetId=null to suspend fetching.
 */
export function useCheckboxes(sheetId: number | null) {
  const url = sheetId != null ? `${SHEETS_BASE}/${sheetId}/checkboxes` : null;
  const { data, error, isLoading, mutate } = useSWR<CheckboxList>(url, fetcher);
  return {
    checkboxes: data?.items ?? [],
    total: data?.total ?? 0,
    page: data?.page ?? 1,
    error,
    isLoading,
    refresh: mutate,
  };
}

// ── Mutation hooks ─────────────────────────────────────────────────────────

/**
 * POST /api/sheets/sheets/{sheetId}/checkboxes
 * Creates a new checkbox for the given cell.
 * On success, invalidates the list cache for this sheet.
 */
export function useCreateCheckbox(sheetId: number) {
  const { mutate } = useSWRConfig();
  const listUrl = `${SHEETS_BASE}/${sheetId}/checkboxes`;
  return useSWRMutation(
    listUrl,
    (endpoint: string, { arg }: { arg: CheckboxCreate }) =>
      mutationFetcher<Checkbox>(endpoint, { arg: { method: "POST", body: arg } }),
    {
      onSuccess: () => {
        mutate(listUrl);
      },
    },
  );
}

/**
 * PATCH /api/sheets/checkboxes/{id}
 * Partial-update a specific checkbox record by id (value and/or style).
 * On success, invalidates all /checkboxes list caches (broadcast).
 */
export function useUpdateCheckbox(id: number) {
  const { mutate } = useSWRConfig();
  const url = `${CHECKBOXES_BASE}/${id}`;
  return useSWRMutation(
    url,
    (endpoint: string, { arg }: { arg: CheckboxUpdate }) =>
      mutationFetcher<Checkbox>(endpoint, { arg: { method: "PATCH", body: arg } }),
    {
      onSuccess: () => {
        mutate(
          (key: unknown) =>
            typeof key === "string" && key.includes("/checkboxes"),
        );
      },
    },
  );
}

/**
 * DELETE /api/sheets/checkboxes/{id}
 * On success, invalidates all /checkboxes list caches (broadcast).
 */
export function useDeleteCheckbox(id: number) {
  const { mutate } = useSWRConfig();
  const url = `${CHECKBOXES_BASE}/${id}`;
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
            key.includes("/checkboxes") &&
            key !== url,
        );
      },
    },
  );
}

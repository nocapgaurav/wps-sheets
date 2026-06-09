"use client";

import useSWR, { useSWRConfig } from "swr";
import useSWRMutation from "swr/mutation";

import { fetcher, mutationFetcher } from "@/sheets/fetcher";
import type { Sheet, SheetCreate, SheetList, SheetUpdate } from "@/sheets/types/Sheet";

const WORKBOOKS_BASE = "/api/sheets/workbooks";
const SHEETS_BASE = "/api/sheets/sheets";

// ── Query ─────────────────────────────────────────────────────────────────

/** GET /api/sheets/workbooks/{workbookId}/sheets */
export function useSheets(workbookId: number | null | undefined) {
  const url =
    workbookId != null ? `${WORKBOOKS_BASE}/${workbookId}/sheets` : null;
  const { data, error, isLoading, mutate } = useSWR<SheetList>(url, fetcher);
  return {
    sheets: data?.items ?? [],
    total: data?.total ?? 0,
    page: data?.page ?? 1,
    error,
    isLoading,
    refresh: mutate,
  };
}

// ── Mutations ─────────────────────────────────────────────────────────────

/** POST /api/sheets/workbooks/{workbookId}/sheets */
export function useCreateSheet(workbookId: number | null | undefined) {
  const { mutate } = useSWRConfig();
  const url =
    workbookId != null ? `${WORKBOOKS_BASE}/${workbookId}/sheets` : null;
  return useSWRMutation(
    url,
    (endpoint: string, { arg }: { arg: SheetCreate }) =>
      mutationFetcher<Sheet>(endpoint, { arg: { method: "POST", body: arg } }),
    {
      onSuccess: () => {
        if (url) mutate(url);
      },
    },
  );
}

/** PATCH /api/sheets/sheets/{id} */
export function useUpdateSheet(sheetId: number | null | undefined) {
  const { mutate } = useSWRConfig();
  const url = sheetId != null ? `${SHEETS_BASE}/${sheetId}` : null;
  return useSWRMutation(
    url,
    (endpoint: string, { arg }: { arg: SheetUpdate }) =>
      mutationFetcher<Sheet>(endpoint, { arg: { method: "PATCH", body: arg } }),
    {
      onSuccess: () => {
        mutate(
          (key: unknown) =>
            typeof key === "string" && key.includes("/sheets"),
        );
      },
    },
  );
}

/** DELETE /api/sheets/sheets/{id} */
export function useDeleteSheet(sheetId: number | null | undefined) {
  const { mutate } = useSWRConfig();
  const url = sheetId != null ? `${SHEETS_BASE}/${sheetId}` : null;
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
            typeof key === "string" && key.includes("/sheets"),
        );
      },
    },
  );
}

/** POST /api/sheets/sheets/{id}/duplicate */
export function useDuplicateSheet(sheetId: number | null | undefined) {
  const { mutate } = useSWRConfig();
  const url = sheetId != null ? `${SHEETS_BASE}/${sheetId}/duplicate` : null;
  return useSWRMutation(
    url,
    (endpoint: string) =>
      mutationFetcher<Sheet>(endpoint, { arg: { method: "POST" } }),
    {
      onSuccess: () => {
        mutate(
          (key: unknown) =>
            typeof key === "string" && key.includes("/sheets"),
        );
      },
    },
  );
}

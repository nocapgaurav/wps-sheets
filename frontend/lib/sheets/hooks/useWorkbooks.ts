"use client";

import useSWR, { useSWRConfig } from "swr";
import useSWRMutation from "swr/mutation";

import { fetcher, mutationFetcher } from "@/sheets/fetcher";
import type {
  Workbook,
  WorkbookCreate,
  WorkbookList,
  WorkbookUpdate,
} from "@/sheets/types/Workbook";

const BASE = "/api/sheets/workbooks";

// ── Query hooks ───────────────────────────────────────────────────────────

interface WorkbooksQuery {
  owner?: string;
  starred?: boolean;
  page?: number;
  page_size?: number;
}

/** GET /api/sheets/workbooks — paginated list. */
export function useWorkbooks(query: WorkbooksQuery = {}) {
  const sp = new URLSearchParams();
  if (query.owner !== undefined) sp.set("owner", query.owner);
  if (query.starred !== undefined) sp.set("starred", String(query.starred));
  if (query.page !== undefined) sp.set("page", String(query.page));
  if (query.page_size !== undefined) sp.set("page_size", String(query.page_size));
  const qs = sp.toString();
  const url = qs ? `${BASE}?${qs}` : BASE;

  const { data, error, isLoading, mutate } = useSWR<WorkbookList>(url, fetcher);
  return {
    workbooks: data?.items ?? [],
    total: data?.total ?? 0,
    page: data?.page ?? 1,
    error,
    isLoading,
    refresh: mutate,
  };
}

/** GET /api/sheets/workbooks/{id} — single workbook. */
// Accepts the numeric id OR the alphanumeric slug — the backend GET endpoint
// resolves either, so /sheets/<slug> and legacy /sheets/<id> both work.
export function useWorkbook(ref: string | number | null | undefined) {
  const url =
    ref != null && ref !== "" ? `${BASE}/${encodeURIComponent(String(ref))}` : null;
  const { data, error, isLoading, mutate } = useSWR<Workbook>(url, fetcher);
  return { workbook: data ?? null, error, isLoading, refresh: mutate };
}

// ── Mutation hooks ────────────────────────────────────────────────────────

/** POST /api/sheets/workbooks */
export function useCreateWorkbook() {
  const { mutate } = useSWRConfig();
  return useSWRMutation(
    BASE,
    (url: string, { arg }: { arg: WorkbookCreate }) =>
      mutationFetcher<Workbook>(url, { arg: { method: "POST", body: arg } }),
    {
      onSuccess: () => {
        mutate((key: unknown) => typeof key === "string" && key.startsWith(BASE));
      },
    },
  );
}

/** PATCH /api/sheets/workbooks/{id} */
export function useUpdateWorkbook(id: number | null | undefined) {
  const { mutate } = useSWRConfig();
  const url = id != null ? `${BASE}/${id}` : null;
  return useSWRMutation(
    url,
    (endpoint: string, { arg }: { arg: WorkbookUpdate }) =>
      mutationFetcher<Workbook>(endpoint, { arg: { method: "PATCH", body: arg } }),
    {
      onSuccess: (data) => {
        if (url) {
          mutate(url, data, false);
          mutate((key: unknown) => typeof key === "string" && key.startsWith(BASE) && key !== url);
        }
      },
    },
  );
}

/** DELETE /api/sheets/workbooks/{id} */
export function useDeleteWorkbook(id: number | null | undefined) {
  const { mutate } = useSWRConfig();
  const url = id != null ? `${BASE}/${id}` : null;
  return useSWRMutation(
    url,
    (endpoint: string) =>
      mutationFetcher<{ deleted: boolean }>(endpoint, { arg: { method: "DELETE" } }),
    {
      onSuccess: () => {
        mutate((key: unknown) => typeof key === "string" && key.startsWith(BASE));
      },
    },
  );
}

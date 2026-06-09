"use client";

import useSWR, { useSWRConfig } from "swr";
import useSWRMutation from "swr/mutation";

import { fetcher, mutationFetcher } from "@/sheets/fetcher";
import type {
  Dashboard,
  DashboardCreate,
  DashboardList,
  DashboardUpdate,
} from "@/sheets/types/Dashboard";

const WORKBOOKS_BASE = "/api/sheets/workbooks";
const DASHBOARDS_BASE = "/api/sheets/dashboards";

// ── Query hooks ────────────────────────────────────────────────────────────

/**
 * GET /api/sheets/workbooks/{workbookId}/dashboards
 * Returns the paginated list of dashboards for a workbook.
 * Pass workbookId=null to suspend fetching.
 */
export function useDashboards(workbookId: number | null) {
  const url = workbookId != null
    ? `${WORKBOOKS_BASE}/${workbookId}/dashboards`
    : null;
  const { data, error, isLoading, mutate } = useSWR<DashboardList>(url, fetcher);
  return {
    dashboards: data?.items ?? [],
    total: data?.total ?? 0,
    page: data?.page ?? 1,
    error,
    isLoading,
    refresh: mutate,
  };
}

/**
 * GET /api/sheets/dashboards/{id}
 * Returns a single dashboard by id.
 * Pass id=null to suspend fetching.
 */
export function useDashboard(id: number | null) {
  const url = id != null ? `${DASHBOARDS_BASE}/${id}` : null;
  const { data, error, isLoading, mutate } = useSWR<Dashboard>(url, fetcher);
  return { dashboard: data ?? null, error, isLoading, refresh: mutate };
}

// ── Mutation hooks ─────────────────────────────────────────────────────────

/**
 * POST /api/sheets/workbooks/{workbookId}/dashboards
 * Creates a new dashboard scoped to the given workbook.
 * On success, invalidates the list cache for this workbook.
 */
export function useCreateDashboard(workbookId: number) {
  const { mutate } = useSWRConfig();
  const listUrl = `${WORKBOOKS_BASE}/${workbookId}/dashboards`;
  return useSWRMutation(
    listUrl,
    (endpoint: string, { arg }: { arg: DashboardCreate }) =>
      mutationFetcher<Dashboard>(endpoint, { arg: { method: "POST", body: arg } }),
    {
      onSuccess: () => {
        mutate(listUrl);
      },
    },
  );
}

/**
 * PATCH /api/sheets/dashboards/{id}
 * Partial-update a specific dashboard record by id.
 * On success, invalidates both the individual cache and all dashboard list caches.
 */
export function useUpdateDashboard(id: number) {
  const { mutate } = useSWRConfig();
  const url = `${DASHBOARDS_BASE}/${id}`;
  return useSWRMutation(
    url,
    (endpoint: string, { arg }: { arg: DashboardUpdate }) =>
      mutationFetcher<Dashboard>(endpoint, { arg: { method: "PATCH", body: arg } }),
    {
      onSuccess: (data) => {
        mutate(url, data, false);
        mutate(
          (key: unknown) =>
            typeof key === "string" && key.includes("/dashboards"),
        );
      },
    },
  );
}

/**
 * DELETE /api/sheets/dashboards/{id}
 * On success, invalidates all dashboard-related caches.
 */
export function useDeleteDashboard(id: number) {
  const { mutate } = useSWRConfig();
  const url = `${DASHBOARDS_BASE}/${id}`;
  return useSWRMutation(
    url,
    (endpoint: string) =>
      mutationFetcher<{ deleted: boolean }>(endpoint, {
        arg: { method: "DELETE" },
      }),
    {
      onSuccess: () => {
        // Clear the deleted resource's detail key so consumers don't
        // refetch a 404. Then revalidate any LIST endpoint that contains
        // /dashboards but NOT the singular detail prefix.
        mutate(url, undefined, false);
        mutate(
          (key: unknown) =>
            typeof key === "string" &&
            key.includes("/dashboards") &&
            key !== url,
        );
      },
    },
  );
}

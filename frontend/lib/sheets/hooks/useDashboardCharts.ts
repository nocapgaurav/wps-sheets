"use client";

import useSWR, { useSWRConfig } from "swr";
import useSWRMutation from "swr/mutation";

import { fetcher, mutationFetcher } from "@/sheets/fetcher";
import type {
  DashboardChart,
  DashboardChartCreate,
  DashboardChartList,
  DashboardChartUpdate,
} from "@/sheets/types/DashboardChart";

const DASHBOARDS_BASE = "/api/sheets/dashboards";
const DASHBOARD_CHARTS_BASE = "/api/sheets/dashboard-charts";

// ── Query hooks ───────────────────────────────────────────────────────────

/**
 * GET /api/sheets/dashboards/{dashboardId}/charts
 * Returns all chart slots for a dashboard.
 * Pass dashboardId=null to suspend fetching (deferred init pattern).
 */
export function useDashboardCharts(dashboardId: number | null) {
  const url =
    dashboardId != null ? `${DASHBOARDS_BASE}/${dashboardId}/charts` : null;
  const { data, error, isLoading, mutate } = useSWR<DashboardChartList>(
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
 * POST /api/sheets/dashboards/{dashboardId}/charts
 * Creates a new chart slot on a dashboard.
 * On success, invalidates the dashboard's charts list.
 */
export function useCreateDashboardChart(dashboardId: number) {
  const { mutate } = useSWRConfig();
  const listUrl = `${DASHBOARDS_BASE}/${dashboardId}/charts`;
  return useSWRMutation(
    listUrl,
    (endpoint: string, { arg }: { arg: DashboardChartCreate }) =>
      mutationFetcher<DashboardChart>(endpoint, {
        arg: { method: "POST", body: arg },
      }),
    {
      onSuccess: () => {
        mutate(listUrl);
      },
    },
  );
}

/**
 * PATCH /api/sheets/dashboard-charts/{id}
 * Partial-update a specific dashboard chart slot by id.
 * On success, invalidates all dashboard-charts list caches (broadcast).
 */
export function useUpdateDashboardChart(id: number) {
  const { mutate } = useSWRConfig();
  const url = `${DASHBOARD_CHARTS_BASE}/${id}`;
  return useSWRMutation(
    url,
    (endpoint: string, { arg }: { arg: DashboardChartUpdate }) =>
      mutationFetcher<DashboardChart>(endpoint, {
        arg: { method: "PATCH", body: arg },
      }),
    {
      onSuccess: (data) => {
        mutate(url, data, false);
        // Only revalidate the dashboard-children list endpoint shape:
        // `.../dashboards/{id}/charts`. The substring match alone would
        // also pick up unrelated future `/charts` endpoints.
        mutate(
          (key: unknown) =>
            typeof key === "string" &&
            key.includes("/dashboards/") &&
            key.endsWith("/charts"),
        );
      },
    },
  );
}

/**
 * DELETE /api/sheets/dashboard-charts/{id}
 * Deletes a dashboard chart slot by id.
 * Clears the deleted detail key so consumers don't refetch a 404, then
 * revalidates the parent dashboard's /charts list.
 */
export function useDeleteDashboardChart(id: number) {
  const { mutate } = useSWRConfig();
  const url = `${DASHBOARD_CHARTS_BASE}/${id}`;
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
            key.includes("/dashboards/") &&
            key.endsWith("/charts"),
        );
      },
    },
  );
}

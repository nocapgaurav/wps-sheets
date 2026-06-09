"use client";

/**
 * SWR hooks for floating sheet charts.
 *
 * Endpoints (mirror backend/app/sheets/api/charts.py):
 *   GET    /api/sheets/sheets/{sheetId}/charts
 *   POST   /api/sheets/sheets/{sheetId}/charts
 *   PATCH  /api/sheets/charts/{id}
 *   DELETE /api/sheets/charts/{id}
 */

import useSWR, { useSWRConfig } from "swr";
import useSWRMutation from "swr/mutation";

import { fetcher, mutationFetcher } from "@/sheets/fetcher";
import type {
  Chart,
  ChartCreate,
  ChartList,
  ChartUpdate,
} from "@/sheets/types/Chart";

const SHEETS_BASE = "/api/sheets/sheets";
const CHARTS_BASE = "/api/sheets/charts";

const listKey = (sheetId: number) => `${SHEETS_BASE}/${sheetId}/charts`;

export function useSheetCharts(sheetId: number | null) {
  const url = sheetId != null ? listKey(sheetId) : null;
  const { data, error, isLoading, mutate } = useSWR<ChartList>(url, fetcher);
  return {
    items: data?.items ?? [],
    total: data?.total ?? 0,
    page: data?.page ?? 1,
    error,
    isLoading,
    mutate,
  };
}

export function useCreateChart(sheetId: number) {
  const { mutate } = useSWRConfig();
  const url = listKey(sheetId);
  return useSWRMutation(
    url,
    (endpoint: string, { arg }: { arg: ChartCreate }) =>
      mutationFetcher<Chart>(endpoint, { arg: { method: "POST", body: arg } }),
    {
      onSuccess: () => {
        mutate(url);
      },
    },
  );
}

export function useUpdateChart(id: number, sheetId: number) {
  const { mutate } = useSWRConfig();
  const url = `${CHARTS_BASE}/${id}`;
  const list = listKey(sheetId);
  return useSWRMutation(
    url,
    (endpoint: string, { arg }: { arg: ChartUpdate }) =>
      mutationFetcher<Chart>(endpoint, { arg: { method: "PATCH", body: arg } }),
    {
      onSuccess: (data) => {
        mutate(url, data, false);
        mutate(list);
      },
    },
  );
}

export function useDeleteChart(id: number, sheetId: number) {
  const { mutate } = useSWRConfig();
  const url = `${CHARTS_BASE}/${id}`;
  const list = listKey(sheetId);
  return useSWRMutation(
    url,
    (endpoint: string) =>
      mutationFetcher<{ deleted: boolean }>(endpoint, {
        arg: { method: "DELETE" },
      }),
    {
      onSuccess: () => {
        mutate(url, undefined, false);
        mutate(list);
      },
    },
  );
}

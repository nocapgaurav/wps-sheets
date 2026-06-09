"use client";

import useSWR, { useSWRConfig } from "swr";
import useSWRMutation from "swr/mutation";

import { fetcher, mutationFetcher } from "@/sheets/fetcher";
import type {
  ColumnFilterIn,
  ColumnFilterOut,
  FilterRangeIn,
  FilterRangeOut,
  FilterStateOut,
} from "@/sheets/types/FilterState";

// Endpoints exposed by app/sheets/api/filter_state.py.

function stateKey(sheetId: number): string {
  return `/api/sheets/sheets/${sheetId}/filter-state`;
}

/** GET /api/sheets/sheets/{sheetId}/filter-state */
export function useFilterState(sheetId: number | null | undefined) {
  const url = sheetId != null ? stateKey(sheetId) : null;
  const { data, error, isLoading, mutate } = useSWR<FilterStateOut>(
    url,
    fetcher,
    { revalidateOnFocus: false },
  );
  return {
    state: data ?? null,
    error,
    isLoading,
    refresh: mutate,
  };
}

/** PUT /api/sheets/sheets/{sheetId}/filter-state/range */
export function usePutFilterRange(sheetId: number | null | undefined) {
  const { mutate } = useSWRConfig();
  const url = sheetId != null ? `${stateKey(sheetId)}/range` : null;
  return useSWRMutation(
    url,
    (endpoint: string, { arg }: { arg: FilterRangeIn }) =>
      mutationFetcher<FilterRangeOut>(endpoint, {
        arg: { method: "PUT", body: arg },
      }),
    {
      onSuccess: () => {
        if (sheetId != null) void mutate(stateKey(sheetId));
      },
    },
  );
}

/** DELETE /api/sheets/sheets/{sheetId}/filter-state — clears everything. */
export function useClearFilterState(sheetId: number | null | undefined) {
  const { mutate } = useSWRConfig();
  const url = sheetId != null ? stateKey(sheetId) : null;
  return useSWRMutation(
    url,
    (endpoint: string) =>
      mutationFetcher<null>(endpoint, { arg: { method: "DELETE" } }),
    {
      onSuccess: () => {
        if (sheetId != null) void mutate(stateKey(sheetId));
      },
    },
  );
}

/** PUT /api/sheets/sheets/{sheetId}/filter-state/columns/{colIdx} */
export function usePutColumnFilter(sheetId: number | null | undefined) {
  const { mutate } = useSWRConfig();
  return useSWRMutation(
    sheetId != null ? `${stateKey(sheetId)}:column-put` : null,
    (_key: string, { arg }: { arg: { colIdx: number; payload: ColumnFilterIn } }) =>
      mutationFetcher<ColumnFilterOut>(
        `${stateKey(sheetId!)}/columns/${arg.colIdx}`,
        { arg: { method: "PUT", body: arg.payload } },
      ),
    {
      onSuccess: () => {
        if (sheetId != null) void mutate(stateKey(sheetId));
      },
    },
  );
}

/** DELETE /api/sheets/sheets/{sheetId}/filter-state/columns/{colIdx} */
export function useClearColumnFilter(sheetId: number | null | undefined) {
  const { mutate } = useSWRConfig();
  return useSWRMutation(
    sheetId != null ? `${stateKey(sheetId)}:column-del` : null,
    (_key: string, { arg }: { arg: { colIdx: number } }) =>
      mutationFetcher<null>(
        `${stateKey(sheetId!)}/columns/${arg.colIdx}`,
        { arg: { method: "DELETE" } },
      ),
    {
      onSuccess: () => {
        if (sheetId != null) void mutate(stateKey(sheetId));
      },
    },
  );
}

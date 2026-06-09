"use client";

import useSWR from "swr";

import { fetcher } from "@/sheets/fetcher";
import type {
  CellChangeList,
  ChangesFilter,
} from "@/sheets/types/CellChange";

const SHEETS_BASE = "/api/sheets/sheets";

/** Convert a `ChangesFilter` into the matching `?since=...&row=...` query. */
function filterToQuery(filter: ChangesFilter): string {
  switch (filter.kind) {
    case "cell":
      return `?row=${filter.row}&col=${filter.col}`;
    case "today": {
      const start = new Date();
      start.setHours(0, 0, 0, 0);
      return `?since=${encodeURIComponent(start.toISOString())}`;
    }
    case "lastNDays": {
      const since = new Date(Date.now() - filter.days * 24 * 60 * 60 * 1000);
      return `?since=${encodeURIComponent(since.toISOString())}`;
    }
  }
}

/** GET /api/sheets/sheets/{id}/changes — list cell mutations for the filter. */
export function useCellChanges(
  sheetId: number | null | undefined,
  filter: ChangesFilter | null,
) {
  const url =
    sheetId != null && filter != null
      ? `${SHEETS_BASE}/${sheetId}/changes${filterToQuery(filter)}`
      : null;
  const { data, error, isLoading, mutate } = useSWR<CellChangeList>(
    url,
    fetcher,
  );
  return {
    changes: data?.items ?? [],
    total: data?.total ?? 0,
    isLoading,
    error,
    mutate,
  };
}

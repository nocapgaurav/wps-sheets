"use client";

import useSWR, { useSWRConfig } from "swr";
import useSWRMutation from "swr/mutation";

import { fetcher, mutationFetcher } from "@/sheets/fetcher";
import type {
  SymbolInsertHistory,
  SymbolInsertHistoryCreate,
  SymbolInsertHistoryList,
} from "@/sheets/types/SymbolInsertHistory";

const SYMBOL_HISTORY_BASE = "/api/sheets/symbol-history";

// ── Query hooks ─────────────────────────────────────────────────────────────

/**
 * GET /api/sheets/symbol-history
 * Returns all recently-used symbols for the current user, sorted by used_at desc.
 */
export function useSymbolHistory() {
  const { data, error, isLoading, mutate } = useSWR<SymbolInsertHistoryList>(
    SYMBOL_HISTORY_BASE,
    fetcher,
  );
  return {
    symbolHistory: data?.items ?? [],
    total: data?.total ?? 0,
    page: data?.page ?? 1,
    error,
    isLoading,
    refresh: mutate,
  };
}

// ── Mutation hooks ──────────────────────────────────────────────────────────

/**
 * POST /api/sheets/symbol-history
 * Upserts a symbol use record (increments use_count if codepoint already exists
 * for the current user, otherwise inserts a new row).
 * On success, invalidates the symbol history list cache.
 */
export function useRecordSymbolUse() {
  const { mutate } = useSWRConfig();
  return useSWRMutation(
    SYMBOL_HISTORY_BASE,
    (endpoint: string, { arg }: { arg: SymbolInsertHistoryCreate }) =>
      mutationFetcher<SymbolInsertHistory>(endpoint, {
        arg: { method: "POST", body: arg },
      }),
    {
      onSuccess: () => {
        mutate(SYMBOL_HISTORY_BASE);
      },
    },
  );
}

/**
 * DELETE /api/sheets/symbol-history/{id}
 * Hard-deletes one symbol history row by id.
 * On success, invalidates the symbol history list cache.
 */
export function useDeleteSymbolHistory(id: number) {
  const { mutate } = useSWRConfig();
  const url = `${SYMBOL_HISTORY_BASE}/${id}`;
  return useSWRMutation(
    url,
    (endpoint: string) =>
      mutationFetcher<{ deleted: boolean }>(endpoint, {
        arg: { method: "DELETE" },
      }),
    {
      onSuccess: () => {
        mutate(SYMBOL_HISTORY_BASE);
      },
    },
  );
}

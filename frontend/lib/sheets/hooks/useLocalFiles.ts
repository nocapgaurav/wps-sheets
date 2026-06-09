"use client";

import useSWR, { useSWRConfig } from "swr";
import useSWRMutation from "swr/mutation";

import { fetcher, mutationFetcher } from "@/sheets/fetcher";
import type {
  LocalFileEmbed,
  LocalFileEmbedCreate,
  LocalFileEmbedList,
  LocalFileEmbedUpdate,
} from "@/sheets/types/LocalFileEmbed";

const SHEETS_BASE = "/api/sheets/sheets";
const LOCAL_FILES_BASE = "/api/sheets/local-files";

// ── Query hooks ────────────────────────────────────────────────────────────

/**
 * GET /api/sheets/sheets/{sheetId}/local-files
 * Returns all local file embeds for a sheet.
 * Pass sheetId=null to suspend fetching.
 */
export function useLocalFiles(sheetId: number | null) {
  const url = sheetId != null ? `${SHEETS_BASE}/${sheetId}/local-files` : null;
  const { data, error, isLoading, mutate } = useSWR<LocalFileEmbedList>(url, fetcher);
  return {
    localFiles: data?.items ?? [],
    total: data?.total ?? 0,
    page: data?.page ?? 1,
    error,
    isLoading,
    refresh: mutate,
  };
}

// ── Mutation hooks ─────────────────────────────────────────────────────────

/**
 * POST /api/sheets/sheets/{sheetId}/local-files
 * Creates a new local file embed anchored to a cell.
 * On success, invalidates the list cache for this sheet.
 */
export function useCreateLocalFile(sheetId: number) {
  const { mutate } = useSWRConfig();
  const listUrl = `${SHEETS_BASE}/${sheetId}/local-files`;
  return useSWRMutation(
    listUrl,
    (endpoint: string, { arg }: { arg: LocalFileEmbedCreate }) =>
      mutationFetcher<LocalFileEmbed>(endpoint, { arg: { method: "POST", body: arg } }),
    {
      onSuccess: () => {
        mutate(listUrl);
      },
    },
  );
}

/**
 * PATCH /api/sheets/local-files/{id}
 * Partial-update a specific local file embed record by id.
 * On success, invalidates all /local-files list caches (broadcast).
 */
export function useUpdateLocalFile(id: number) {
  const { mutate } = useSWRConfig();
  const url = `${LOCAL_FILES_BASE}/${id}`;
  return useSWRMutation(
    url,
    (endpoint: string, { arg }: { arg: LocalFileEmbedUpdate }) =>
      mutationFetcher<LocalFileEmbed>(endpoint, { arg: { method: "PATCH", body: arg } }),
    {
      onSuccess: () => {
        mutate(
          (key: unknown) =>
            typeof key === "string" && key.includes("/local-files"),
        );
      },
    },
  );
}

/**
 * DELETE /api/sheets/local-files/{id}
 * On success, invalidates all /local-files list caches (broadcast).
 */
export function useDeleteLocalFile(id: number) {
  const { mutate } = useSWRConfig();
  const url = `${LOCAL_FILES_BASE}/${id}`;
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
            key.includes("/local-files") &&
            key !== url,
        );
      },
    },
  );
}

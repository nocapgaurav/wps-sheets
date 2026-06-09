"use client";

import useSWR, { useSWRConfig } from "swr";
import useSWRMutation from "swr/mutation";

import { fetcher, mutationFetcher } from "@/sheets/fetcher";
import type {
  Image,
  ImageCreate,
  ImageList,
  ImageUpdate,
} from "@/sheets/types/Image";

const SHEETS_BASE = "/api/sheets/sheets";
const IMAGES_BASE = "/api/sheets/images";

// ── Query hooks ────────────────────────────────────────────────────────────

/**
 * GET /api/sheets/sheets/{sheetId}/images
 * Returns all images for a sheet.
 * Pass sheetId=null to suspend fetching.
 */
export function useImages(sheetId: number | null) {
  const url = sheetId != null ? `${SHEETS_BASE}/${sheetId}/images` : null;
  const { data, error, isLoading, mutate } = useSWR<ImageList>(url, fetcher);
  return {
    images: data?.items ?? [],
    total: data?.total ?? 0,
    page: data?.page ?? 1,
    error,
    isLoading,
    refresh: mutate,
  };
}

// ── Mutation hooks ─────────────────────────────────────────────────────────

/**
 * POST /api/sheets/sheets/{sheetId}/images
 * Creates a new image anchored to a cell.
 * On success, invalidates the list cache for this sheet.
 */
export function useCreateImage(sheetId: number) {
  const { mutate } = useSWRConfig();
  const listUrl = `${SHEETS_BASE}/${sheetId}/images`;
  return useSWRMutation(
    listUrl,
    (endpoint: string, { arg }: { arg: ImageCreate }) =>
      mutationFetcher<Image>(endpoint, { arg: { method: "POST", body: arg } }),
    {
      onSuccess: () => {
        mutate(listUrl);
      },
    },
  );
}

/**
 * PATCH /api/sheets/images/{id}
 * Partial-update a specific image record by id.
 * On success, invalidates all /images list caches (broadcast).
 */
export function useUpdateImage(id: number) {
  const { mutate } = useSWRConfig();
  const url = `${IMAGES_BASE}/${id}`;
  return useSWRMutation(
    url,
    (endpoint: string, { arg }: { arg: ImageUpdate }) =>
      mutationFetcher<Image>(endpoint, { arg: { method: "PATCH", body: arg } }),
    {
      onSuccess: () => {
        mutate(
          (key: unknown) =>
            typeof key === "string" && key.includes("/images"),
        );
      },
    },
  );
}

/**
 * DELETE /api/sheets/images/{id}
 * On success, invalidates all /images list caches (broadcast).
 */
export function useDeleteImage(id: number) {
  const { mutate } = useSWRConfig();
  const url = `${IMAGES_BASE}/${id}`;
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
            key.includes("/images") &&
            key !== url,
        );
      },
    },
  );
}

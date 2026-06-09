"use client";

import useSWR, { useSWRConfig } from "swr";
import useSWRMutation from "swr/mutation";

import { fetcher, mutationFetcher } from "@/sheets/fetcher";
import type { Shape, ShapeCreate, ShapeList, ShapeUpdate } from "@/sheets/types/Shape";

const SHEETS_BASE = "/api/sheets/sheets";
const SHAPES_BASE = "/api/sheets/shapes";

// ── Query ─────────────────────────────────────────────────────────────────

/** GET /api/sheets/sheets/{sheetId}/shapes */
export function useShapes(sheetId: number | null) {
  const url = sheetId != null ? `${SHEETS_BASE}/${sheetId}/shapes` : null;
  const { data, error, isLoading, mutate } = useSWR<ShapeList>(url, fetcher);
  return {
    shapes: data?.items ?? [],
    total: data?.total ?? 0,
    page: data?.page ?? 1,
    error,
    isLoading,
    refresh: mutate,
  };
}

// ── Mutations ─────────────────────────────────────────────────────────────

/** POST /api/sheets/sheets/{sheetId}/shapes */
export function useCreateShape(sheetId: number) {
  const { mutate } = useSWRConfig();
  const listUrl = `${SHEETS_BASE}/${sheetId}/shapes`;
  return useSWRMutation(
    listUrl,
    (endpoint: string, { arg }: { arg: ShapeCreate }) =>
      mutationFetcher<Shape>(endpoint, { arg: { method: "POST", body: arg } }),
    {
      onSuccess: () => {
        mutate(listUrl);
      },
    },
  );
}

/** PATCH /api/sheets/shapes/{id} */
export function useUpdateShape(id: number) {
  const { mutate } = useSWRConfig();
  const url = `${SHAPES_BASE}/${id}`;
  return useSWRMutation(
    url,
    (endpoint: string, { arg }: { arg: { sheetId: number; data: ShapeUpdate } }) =>
      mutationFetcher<Shape>(endpoint, { arg: { method: "PATCH", body: arg.data } }),
    {
      onSuccess: () => {
        mutate(
          (key: unknown) =>
            typeof key === "string" && key.includes("/shapes"),
        );
      },
    },
  );
}

/** DELETE /api/sheets/shapes/{id} */
export function useDeleteShape(id: number) {
  const { mutate } = useSWRConfig();
  const url = `${SHAPES_BASE}/${id}`;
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
            typeof key === "string" && key.includes("/shapes"),
        );
      },
    },
  );
}

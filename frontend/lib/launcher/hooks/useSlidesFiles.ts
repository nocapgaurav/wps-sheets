"use client";

import useSWR from "swr";

import { fetcher } from "@/launcher/fetcher";
import type { RoamingPayload } from "@/launcher/hooks/useRoaming";

interface Options {
  count?: number;
  offset?: number;
}

/** Mirrors `GET /api/slides/files`. */
export function useSlidesFiles({ count = 20, offset = 0 }: Options = {}) {
  const url = `/api/slides/files?count=${count}&offset=${offset}`;
  const { data, error, isLoading, mutate } = useSWR<RoamingPayload>(url, fetcher, {
    revalidateOnFocus: false,
  });
  return { entries: data?.list ?? [], error, isLoading, refresh: mutate };
}

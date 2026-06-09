"use client";

import useSWR from "swr";

import { fetcher } from "@/launcher/fetcher";

export interface RoamingUser {
  corpid: number;
  id: number;
  name: string;
}

export interface RoamingFile {
  creator: RoamingUser;
  fileid: number;
  ftype: string;
  fver: number;
  groupid: number;
  modifier: RoamingUser;
  mtime: number;
  parent_id: number;
  sha1: string;
  tagid: number;
  userid: number;
}

export interface RoamingMeta {
  app_type: string;
  b64fname: string;
  ctime: number;
  file_src: string;
  fileid: string;
  group_type: string;
  groupid: number;
  mtime: number;
  name: string;
  operation: string;
  roamingid: string;
  size: number;
  status: string;
}

export interface RoamingEntry {
  file: RoamingFile;
  roaming: RoamingMeta;
}

export interface RoamingPayload {
  list: RoamingEntry[];
}

interface RoamingOptions {
  count?: number;
  offset?: number;
}

/** Mirrors `GET /api/v5/roaming`. */
export function useRoaming({ count = 20, offset = 0 }: RoamingOptions = {}) {
  const url = `/api/v5/roaming?count=${count}&offset=${offset}`;
  const { data, error, isLoading, mutate } = useSWR<RoamingPayload>(url, fetcher, {
    revalidateOnFocus: false,
  });
  return {
    entries: data?.list ?? [],
    error,
    isLoading,
    refresh: mutate,
  };
}

"use client";

import useSWR from "swr";

import { fetcher } from "@/launcher/fetcher";

export type MenuKey =
  | "Home"
  | "Drive"
  | "BusinessTry"
  | "Apps"
  | "Docs"
  | "Slides"
  | "Sheets"
  | "AirPage";

export interface MenuItem {
  id: number;
  key: MenuKey;
  pin_able: boolean;
  pin_state: "pinned" | "unpinned";
  type: "permanent" | "docs";
  weight: number;
}

export interface MenusPayload {
  menus: MenuItem[];
}

/** Mirrors `GET /api/docssvr/api/v1/user/menus`. */
export function useMenus() {
  const { data, error, isLoading } = useSWR<MenusPayload>(
    "/api/docssvr/api/v1/user/menus",
    fetcher,
    { revalidateOnFocus: false },
  );
  return { menus: data?.menus ?? [], error, isLoading };
}

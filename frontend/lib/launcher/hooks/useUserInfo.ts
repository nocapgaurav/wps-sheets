"use client";

import useSWR from "swr";

import { fetcher } from "@/launcher/fetcher";

export interface UserInfoPayload {
  avatar: string;
  curtime: number;
  first_login: number;
  id: number;
  is_company_account: boolean;
  is_plus: boolean;
  name: string;
  privilege: { create_group: boolean; remain_group_num: number };
  regtime: number;
  roamingswitch: number;
  status: "active" | "suspended";
  vipinfo: {
    enabled: unknown;
    expire_time: number;
    has_ad: number;
    memberid: number;
    name: string;
  };
  web_guide_versions: unknown[];
}

/** Mirrors `GET /api/v3/userinfo`. */
export function useUserInfo() {
  const { data, error, isLoading } = useSWR<UserInfoPayload>(
    "/api/v3/userinfo",
    fetcher,
    { revalidateOnFocus: false },
  );
  return { user: data, error, isLoading };
}

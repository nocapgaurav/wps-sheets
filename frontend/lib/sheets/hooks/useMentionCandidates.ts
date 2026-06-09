"use client";

import { useMemo } from "react";

import { useUserInfo } from "@/sheets/hooks/useUserInfo";

export interface MentionCandidate {
  id: number;
  name: string;
}

/**
 * Mentionable people for the comment composer.
 *
 * Sourced from real data only — the current signed-in user (from /userinfo).
 * There is no separate collaborator/address-book backend, so we don't fabricate
 * users; the "Last" list mirrors the WPS reference, which shows the current user
 * when no one else has been mentioned. The composer narrows this list
 * client-side as the user types after "@".
 */
export function useMentionCandidates(): MentionCandidate[] {
  const { user } = useUserInfo();
  return useMemo(
    () => (user ? [{ id: user.id, name: user.name }] : []),
    [user],
  );
}

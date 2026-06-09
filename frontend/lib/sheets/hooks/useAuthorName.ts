"use client";

import { useUserInfo } from "@/sheets/hooks/useUserInfo";

/**
 * Resolve a comment author's display name from their user id.
 *
 * The only identity available client-side is the signed-in user (/userinfo) —
 * there's no users/collaborator backend — so we show the real name for the
 * current user's own comments and fall back to "User {id}" for anyone else.
 */
export function useAuthorName(userId: number): string {
  const { user } = useUserInfo();
  if (user && user.id === userId) return user.name;
  return `User ${userId}`;
}

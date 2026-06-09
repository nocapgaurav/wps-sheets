"use client";

// Circular avatar — color picked deterministically from user_id, initials
// derived from displayName when available else "U" + user_id last digit.
//
// Adapted from rl_ms_excel_scratch/components/CommentSidebar/CommentSidebar.tsx
// (AVATAR_COLORS palette + getAvatarColor + getInitials helpers).

const AVATAR_COLORS = [
  "#0078d4",
  "#107c10",
  "#5c2d91",
  "#d13438",
  "#ca5010",
  "#038387",
  "#881798",
  "#004e8c",
];

export function avatarColorFor(userId: number): string {
  return AVATAR_COLORS[Math.abs(userId) % AVATAR_COLORS.length];
}

export function initialsFor(
  userId: number,
  displayName?: string | null,
): string {
  if (displayName) {
    const parts = displayName.trim().split(/\s+/);
    if (parts.length >= 2) {
      return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
    }
    return displayName.slice(0, 2).toUpperCase();
  }
  // Fallback when user table isn't populated yet — show "U" + last digit
  // of user_id so different authors at least look different.
  return `U${userId % 10}`;
}

interface CommentAvatarProps {
  userId: number;
  displayName?: string | null;
  size?: number;
  /** Border around the avatar (used in nested replies for hierarchy). */
  bordered?: boolean;
}

export function CommentAvatar({
  userId,
  displayName,
  size = 28,
  bordered = false,
}: CommentAvatarProps) {
  return (
    <div
      className="flex shrink-0 items-center justify-center rounded-full font-semibold text-white"
      style={{
        width: size,
        height: size,
        backgroundColor: avatarColorFor(userId),
        fontSize: Math.max(10, Math.round(size * 0.4)),
        border: bordered ? "2px solid white" : undefined,
      }}
      aria-label={displayName ?? `User ${userId}`}
    >
      {initialsFor(userId, displayName)}
    </div>
  );
}

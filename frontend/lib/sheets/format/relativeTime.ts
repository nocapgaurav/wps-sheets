/**
 * Comment timestamps — "Just now" for the first minute, then an absolute
 * clock time (WPS reference behaviour: no "5 minutes ago" / "2 hours ago"
 * intermediate strings).
 *
 *   < 60s            → "Just now"
 *   same day         → "Today 10:32 AM"
 *   older (same yr)  → "Jun 2, 10:32 AM"
 *   older (prior yr) → "Jun 2, 2025, 10:32 AM"
 *
 * Copied into the sheets silo (no cross-silo imports from lib/common /
 * lib/launcher per the workspace isolation rule). Accepts the ISO string the
 * comments API returns; "now" comes from the host clock (the app runs on the
 * frozen reference date, so a just-created comment reads "Just now").
 */
export function relativeTime(iso: string, nowMs: number = Date.now()): string {
  // The comments API returns NAIVE UTC ("2026-06-02T14:07:24.356", no zone).
  // Without a suffix `new Date` reads it as LOCAL time, so a just-created
  // comment looks hours old (off by the viewer's UTC offset). Append "Z" when
  // no zone is present so it's parsed as UTC.
  const hasZone = /[zZ]$|[+-]\d{2}:?\d{2}$/.test(iso);
  const t = new Date(hasZone ? iso : `${iso}Z`).getTime();
  if (Number.isNaN(t)) return "";

  const diffSec = Math.max(0, Math.floor((nowMs - t) / 1000));
  if (diffSec < 60) return "Just now";

  const then = new Date(t);
  const now = new Date(nowMs);
  const timeStr = then.toLocaleTimeString(undefined, {
    hour: "numeric",
    minute: "2-digit",
  });

  // Compare calendar days (not raw 24h windows) so a comment from earlier
  // today reads as "Today 10:32 AM" even when made >24h before midnight.
  const sameDay =
    then.getFullYear() === now.getFullYear() &&
    then.getMonth() === now.getMonth() &&
    then.getDate() === now.getDate();
  if (sameDay) return `Today ${timeStr}`;

  // Yesterday and older both fall through to "Mon D, HH:MM AM/PM" (with year
  // appended when it differs from today).
  const sameYear = then.getFullYear() === now.getFullYear();
  const datePart = then.toLocaleDateString(
    undefined,
    sameYear
      ? { month: "short", day: "numeric" }
      : { month: "short", day: "numeric", year: "numeric" },
  );
  return `${datePart}, ${timeStr}`;
}

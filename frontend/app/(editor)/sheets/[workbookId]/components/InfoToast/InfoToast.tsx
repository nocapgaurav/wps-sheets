"use client";

// Centered info toast (blue "i" badge + message) shown near the top of the
// worksheet — matches the WPS reference for comment-navigation feedback
// ("There are no comments on the current worksheet", "This is the first
// comment", "The current comment is the last comment"). Auto-dismiss is owned
// by the caller (useInfoToast).

interface InfoToastProps {
  message: string | null;
}

export function InfoToast({ message }: InfoToastProps) {
  if (!message) return null;
  return (
    <div className="pointer-events-none fixed left-1/2 top-[118px] z-[2000] -translate-x-1/2">
      <div
        className="flex items-center gap-2.5 rounded-lg border px-4 py-2.5 text-[14px] text-wps-text-primary shadow-[0_6px_20px_0_rgba(13,13,13,0.12)]"
        style={{ background: "#EAF3FF", borderColor: "#A9CBF7" }}
      >
        <span className="flex h-[18px] w-[18px] shrink-0 items-center justify-center rounded-full bg-[#1F69E0]">
          <svg viewBox="0 0 16 16" width={11} height={11} fill="white">
            <circle cx="8" cy="3.4" r="1.15" />
            <rect x="6.9" y="6" width="2.2" height="6.4" rx="1.1" />
          </svg>
        </span>
        <span className="whitespace-nowrap">{message}</span>
      </div>
    </div>
  );
}

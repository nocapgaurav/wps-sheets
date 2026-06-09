"use client";

interface FilesEmptyStateProps {
  message?: string;
}

/**
 * Empty-state shown by the Shared / Received / Starred tabs — line-art tray
 * with a paper plane, matching the reference "No file available" state.
 */
export function FilesEmptyState({ message = "No file available" }: FilesEmptyStateProps) {
  return (
    <div className="flex flex-col items-center justify-center px-1 py-16 text-center">
      <NoFilesIllustration />
      <p className="mt-3 text-[13px] text-wps-text-muted">{message}</p>
    </div>
  );
}

function NoFilesIllustration() {
  return (
    <svg
      width="72"
      height="60"
      viewBox="0 0 72 60"
      fill="none"
      className="text-wps-text-muted"
      aria-hidden="true"
    >
      {/* tray / outbox */}
      <path
        d="M12 30h12l4 6h16l4-6h12v16a4 4 0 0 1-4 4H16a4 4 0 0 1-4-4V30Z"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinejoin="round"
        opacity="0.45"
      />
      <path
        d="M18 30l4-14a3 3 0 0 1 3-2h22a3 3 0 0 1 3 2l4 14"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinejoin="round"
        opacity="0.45"
      />
      {/* paper plane */}
      <path
        d="M30 50l24-12-24-6 4 9-4 9Z"
        fill="#7CA9F1"
        opacity="0.85"
      />
      <path d="M34 41l20-3" stroke="#fff" strokeWidth="1" opacity="0.6" />
    </svg>
  );
}

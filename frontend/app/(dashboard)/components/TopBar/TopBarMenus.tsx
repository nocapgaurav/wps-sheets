"use client";

import { MenuIcon } from "@/launcher/ui/icons/AppIcons";

interface TopBarMenusProps {
  userName: string | undefined;
  initials: string;
}

// The 3-dots (More) and profile controls are intentionally disabled in this
// clone — shown for parity with the reference but non-interactive
// (cursor-not-allowed, greyed), like the Docs/Slides tiles.
export function TopBarMenus({ userName, initials }: TopBarMenusProps) {
  return (
    <div className="flex items-center gap-3">
      <button
        type="button"
        disabled
        aria-disabled="true"
        title="Not available"
        className="flex h-9 w-9 cursor-not-allowed items-center justify-center rounded-md text-wps-text-secondary opacity-40"
        aria-label="More"
      >
        <MenuIcon className="h-5 w-5" />
      </button>
      <button
        type="button"
        disabled
        aria-disabled="true"
        title={userName ?? "Account"}
        className="flex h-8 w-8 cursor-not-allowed items-center justify-center rounded-full bg-wps-avatar-purple text-[12px] font-semibold text-white opacity-40"
        aria-label={userName ?? "Account"}
      >
        {initials}
      </button>
    </div>
  );
}

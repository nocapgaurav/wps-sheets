"use client";

import { useUserInfo } from "@/launcher/hooks/useUserInfo";
import { SearchIcon } from "@/launcher/ui/icons/AppIcons";
import { useSearch } from "@/app/(dashboard)/components/SearchContext";

import { TopBarMenus } from "./TopBarMenus";

export function TopBar() {
  const { user } = useUserInfo();
  const initials = toInitials(user?.name);
  const { query, setQuery } = useSearch();

  return (
    <header className="flex h-14 w-full shrink-0 items-center gap-6 border-b border-wps-border bg-wps-bg-card px-6">
      <h1 className="text-[16px] font-semibold text-wps-text-primary">WPS 365</h1>

      <div className="flex flex-1 justify-center">
        <div className="relative flex h-9 w-full max-w-[520px] items-center rounded-md bg-wps-bg-page px-3">
          <SearchIcon className="h-4 w-4 text-wps-text-muted" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search for files or folders"
            className="ml-2 flex-1 bg-transparent text-[13px] text-wps-text-primary placeholder:text-wps-text-muted focus:outline-none"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery("")}
              aria-label="Clear search"
              className="ml-2 flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-wps-text-muted hover:bg-black/10 hover:text-wps-text-primary"
            >
              <svg width="12" height="12" viewBox="0 0 16 16" fill="none">
                <path
                  d="M4 4l8 8M12 4l-8 8"
                  stroke="currentColor"
                  strokeWidth="1.4"
                  strokeLinecap="round"
                />
              </svg>
            </button>
          )}
        </div>
      </div>

      <TopBarMenus userName={user?.name} initials={initials} />
    </header>
  );
}

function toInitials(name: string | undefined): string {
  if (!name) return "?";
  const parts = name.trim().split(/\s+/);
  const first = parts[0]?.[0] ?? "";
  const last = parts.length > 1 ? parts[parts.length - 1][0] : "";
  return (first + last).toUpperCase();
}

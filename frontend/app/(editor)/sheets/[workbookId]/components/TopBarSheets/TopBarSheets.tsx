"use client";

import Link from "next/link";
import { useEffect, useRef, useState, useCallback } from "react";
import type { Workbook } from "@/sheets/types/Workbook";
import { useUpdateWorkbook } from "@/sheets/hooks/useWorkbooks";
import { useUserInfo } from "@/sheets/hooks/useUserInfo";
import { ChevronDownIcon } from "@/sheets/ui/icons/AppIcons";
import { HamburgerMenu } from "../HamburgerMenu";
import { SharePopover } from "../SharePopover";

type DocMode = "edit" | "read";

interface TopBarSheetsProps {
  workbook: Workbook | null;
  /** Edit/Read mode toggle (collaboration). Read mode disables writes
   *  across the whole sheet — see docMode guards in page.tsx. */
  docMode: DocMode;
  onDocModeChange: (mode: DocMode) => void;
  /** Ribbon tab strip rendered INLINE in the middle section (WPS-style
   *  single-row title bar). Wrapped with ◀ ▶ scroll arrows. */
  tabsSlot?: React.ReactNode;
}

function toInitials(name: string | undefined): string {
  if (!name) return "?";
  const parts = name.trim().split(/\s+/);
  const first = parts[0]?.[0] ?? "";
  const last = parts.length > 1 ? (parts[parts.length - 1]?.[0] ?? "") : "";
  return (first + last).toUpperCase();
}

export function TopBarSheets({
  workbook,
  docMode,
  onDocModeChange,
  tabsSlot,
}: TopBarSheetsProps) {
  // Edit/Read mode dropdown (collaboration) — open state + click-outside close.
  const [modeOpen, setModeOpen] = useState(false);
  const modeRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!modeOpen) return;
    const onDown = (e: MouseEvent) => {
      if (modeRef.current && !modeRef.current.contains(e.target as Node)) {
        setModeOpen(false);
      }
    };
    document.addEventListener("mousedown", onDown);
    return () => document.removeEventListener("mousedown", onDown);
  }, [modeOpen]);

  // Share popover open state + click-outside close.
  const [shareOpen, setShareOpen] = useState(false);
  const shareRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!shareOpen) return;
    const onDown = (e: MouseEvent) => {
      if (shareRef.current && !shareRef.current.contains(e.target as Node)) {
        setShareOpen(false);
      }
    };
    document.addEventListener("mousedown", onDown);
    return () => document.removeEventListener("mousedown", onDown);
  }, [shareOpen]);

  const [isEditingTitle, setIsEditingTitle] = useState(false);
  const [titleValue, setTitleValue] = useState<string>(
    workbook?.name ?? "Untitled",
  );
  // Keep titleValue synced when the workbook prop changes (SWR refresh
  // after a rename round-trip, or initial load).
  useEffect(() => {
    if (workbook?.name && !isEditingTitle) setTitleValue(workbook.name);
  }, [workbook?.name, isEditingTitle]);
  const [hamburgerOpen, setHamburgerOpen] = useState(false);
  // Cloud-status popover + sheet-name (file actions) dropdown.
  const [cloudOpen, setCloudOpen] = useState(false);
  const cloudRef = useRef<HTMLDivElement>(null);
  const [fileMenuOpen, setFileMenuOpen] = useState(false);
  const fileMenuRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!cloudOpen && !fileMenuOpen) return;
    const onDown = (e: MouseEvent) => {
      if (cloudRef.current && !cloudRef.current.contains(e.target as Node)) {
        setCloudOpen(false);
      }
      if (fileMenuRef.current && !fileMenuRef.current.contains(e.target as Node)) {
        setFileMenuOpen(false);
      }
    };
    document.addEventListener("mousedown", onDown);
    return () => document.removeEventListener("mousedown", onDown);
  }, [cloudOpen, fileMenuOpen]);
  // Star reflects + persists workbook.starred so it survives navigation and
  // shows up in the launcher's Starred tab (was local-only state before).
  const [isStarred, setIsStarred] = useState<boolean>(workbook?.starred ?? false);
  const tabsScrollRef = useRef<HTMLDivElement>(null);
  const { trigger: updateWorkbook } = useUpdateWorkbook(workbook?.id);
  const { user } = useUserInfo();
  const initials = toInitials(user?.name);

  // Keep the star in sync when the workbook (re)loads.
  useEffect(() => {
    setIsStarred(workbook?.starred ?? false);
  }, [workbook?.starred]);

  const handleToggleStar = useCallback(async () => {
    // Guard before the optimistic flip — a click during load would otherwise
    // change the UI without persisting.
    if (!workbook) return;
    const next = !isStarred;
    setIsStarred(next); // optimistic
    try {
      await updateWorkbook({ starred: next });
    } catch {
      setIsStarred(!next); // revert on failure
    }
  }, [isStarred, workbook, updateWorkbook]);

  const handleTitleBlur = useCallback(async () => {
    setIsEditingTitle(false);
    if (workbook && titleValue !== workbook.name && titleValue.trim()) {
      await updateWorkbook({ name: titleValue.trim() });
    }
  }, [workbook, titleValue, updateWorkbook]);

  const handleTitleKeyDown = useCallback(
    (e: React.KeyboardEvent<HTMLInputElement>) => {
      if (e.key === "Enter") {
        e.currentTarget.blur();
      } else if (e.key === "Escape") {
        setTitleValue(workbook?.name ?? "Untitled");
        setIsEditingTitle(false);
      }
    },
    [workbook],
  );

  return (
    <header className="flex h-[42px] items-center justify-between border-b border-wps-border bg-[#F0F0F0] px-3 select-none">
      {/* Left section: home + add + hamburger + title + star */}
      <div className="flex items-center gap-1 shrink-0">
        {/* WPS-style home icon — returns to the WPS 365 home dashboard. */}
        <Link
          href="/"
          className="flex h-7 w-7 items-center justify-center rounded text-wps-text-secondary hover:bg-gray-200 transition-colors"
          title="Home"
          aria-label="Home"
        >
          <svg width="14" height="14" viewBox="0 0 16 16" fill="none">
            <path
              d="M2 7l6-5 6 5v7a1 1 0 0 1-1 1H3a1 1 0 0 1-1-1V7z"
              stroke="currentColor"
              strokeWidth="1.3"
              strokeLinejoin="round"
              fill="none"
            />
          </svg>
        </Link>
        {/* New workbook */}
        <button
          className="flex h-7 w-7 items-center justify-center rounded text-wps-text-secondary opacity-50 cursor-not-allowed"
          title="Coming soon"
          disabled
          aria-disabled="true"
        >
          <svg width="14" height="14" viewBox="0 0 16 16" fill="none">
            <path d="M8 3v10M3 8h10" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
          </svg>
        </button>
        {/* Hamburger */}
        <div className="relative">
          <button
            className="flex h-7 w-7 items-center justify-center rounded hover:bg-gray-200 transition-colors"
            onClick={() => setHamburgerOpen((v) => !v)}
            aria-label="File menu"
          >
            <span className="flex flex-col gap-[3px]">
              <span className="block h-[2px] w-3.5 bg-wps-text-primary rounded" />
              <span className="block h-[2px] w-3.5 bg-wps-text-primary rounded" />
              <span className="block h-[2px] w-3.5 bg-wps-text-primary rounded" />
            </span>
          </button>
          {hamburgerOpen && (
            <HamburgerMenu
              onClose={() => setHamburgerOpen(false)}
              onShare={() => setShareOpen(true)}
            />
          )}
        </div>

        {/* Workbook title — single click activates rename (WPS parity).
            Auto-selects the existing text on focus so the user can
            immediately type a replacement name. */}
        {isEditingTitle ? (
          <input
            autoFocus
            className="h-6 w-44 rounded border border-wps-sheets-green px-2 text-[13px] font-medium text-wps-text-primary outline-none"
            value={titleValue}
            onChange={(e) => setTitleValue(e.target.value)}
            onFocus={(e) => e.currentTarget.select()}
            onBlur={handleTitleBlur}
            onKeyDown={handleTitleKeyDown}
          />
        ) : (
          <button
            type="button"
            className="rounded px-2 text-[13px] font-medium text-wps-text-primary hover:bg-gray-200 transition-colors max-w-[200px] truncate cursor-text"
            onClick={() => setIsEditingTitle(true)}
            title="Click to rename"
          >
            {workbook?.name ?? "Untitled"}
          </button>
        )}

        {/* Star (favourite) */}
        <button
          className="flex h-7 w-7 items-center justify-center rounded text-wps-text-secondary hover:bg-gray-200 transition-colors"
          onClick={handleToggleStar}
          title={isStarred ? "Unstar" : "Star"}
          aria-label="Star"
        >
          <svg width="13" height="13" viewBox="0 0 16 16" fill={isStarred ? "#f59e0b" : "none"}>
            <path
              d="M8 2l1.9 3.85L14 6.5l-3 2.9.7 4.1L8 11.6 4.3 13.5 5 9.4 2 6.5l4.1-.65L8 2z"
              stroke={isStarred ? "#f59e0b" : "currentColor"}
              strokeWidth="1.2"
              strokeLinejoin="round"
            />
          </svg>
        </button>
        {/* Sheet-name dropdown — disabled in this clone */}
        <div className="relative" ref={fileMenuRef}>
          <button
            disabled
            aria-disabled="true"
            title="Not available"
            className="flex h-7 w-5 cursor-not-allowed items-center justify-center rounded text-wps-text-secondary opacity-40"
            aria-label="File menu"
          >
            <ChevronDownIcon className="h-3 w-3" />
          </button>
        </div>
      </div>

      {/* Middle: ribbon tabs strip with scroll arrows (main-sheets WPS layout) */}
      {tabsSlot && (
        <div className="flex flex-1 items-center justify-center gap-1 min-w-0 px-2">
          <button
            type="button"
            aria-label="Scroll tabs left"
            aria-disabled="true"
            disabled
            className="flex h-6 w-6 items-center justify-center rounded text-wps-text-secondary opacity-40 cursor-not-allowed shrink-0"
          >
            <svg width="10" height="10" viewBox="0 0 10 10" fill="none">
              <path d="M6.5 2L3.5 5l3 3" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </button>
          <div
            ref={tabsScrollRef}
            className="flex items-center overflow-x-auto scrollbar-hide min-w-0"
            style={{ scrollbarWidth: "none" }}
          >
            {tabsSlot}
          </div>
          <button
            type="button"
            aria-label="Scroll tabs right"
            aria-disabled="true"
            disabled
            className="flex h-6 w-6 items-center justify-center rounded text-wps-text-secondary opacity-40 cursor-not-allowed shrink-0"
          >
            <svg width="10" height="10" viewBox="0 0 10 10" fill="none">
              <path d="M3.5 2l3 3-3 3" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </button>
        </div>
      )}

      {/* Right: cloud + Share popover + Edit/Read mode + avatar */}
      <div className="flex items-center gap-2 shrink-0">
        {/* Cloud sync status — disabled in this clone */}
        <div className="relative" ref={cloudRef}>
          <button
            disabled
            aria-disabled="true"
            title="Not available"
            aria-label="Saved to cloud"
            className="flex h-7 w-7 cursor-not-allowed items-center justify-center rounded text-wps-text-secondary opacity-40"
          >
            <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
              <path
                d="M4 11a2.5 2.5 0 0 1-.5-4.95 3.5 3.5 0 0 1 6.95-.4A2.5 2.5 0 1 1 11 11H4z"
                stroke="currentColor"
                strokeWidth="1.2"
                strokeLinejoin="round"
                fill="none"
              />
            </svg>
          </button>
        </div>

        {/* Functional Share button with popover (HEAD — collaboration). The
            main-sheets static Share button is intentionally dropped: HEAD's
            popover-based UI is the actual share flow with permissions / link. */}
        <div className="relative" ref={shareRef}>
          <button
            onClick={() => setShareOpen((o) => !o)}
            aria-haspopup="dialog"
            aria-expanded={shareOpen}
            className="flex items-center gap-1.5 rounded bg-wps-sheets-green px-3 py-1 text-sm font-medium text-white hover:opacity-90 transition-opacity"
          >
            <ShareIcon className="h-3.5 w-3.5" />
            Share
          </button>
          <SharePopover
            open={shareOpen}
            onClose={() => setShareOpen(false)}
            workbook={workbook}
          />
        </div>

        {/* Edit / Read mode toggle */}
        <div className="relative" ref={modeRef}>
          <button
            onClick={() => setModeOpen((o) => !o)}
            aria-haspopup="menu"
            aria-expanded={modeOpen}
            className="flex items-center gap-1.5 rounded border border-wps-border bg-white px-2.5 py-1 text-sm font-medium text-wps-text-primary hover:bg-gray-50 transition-colors"
          >
            {docMode === "read" ? (
              <ReadModeIcon className="h-4 w-4" />
            ) : (
              <EditModeIcon className="h-4 w-4" />
            )}
            {docMode === "read" ? "Read Mode" : "Edit Mode"}
            <ChevronDownIcon className={`h-3 w-3 transition-transform ${modeOpen ? "rotate-180" : ""}`} />
          </button>
          {modeOpen && (
            <div
              role="menu"
              className="absolute right-0 z-[1200] mt-1.5 w-[280px] rounded-lg border bg-white py-1.5 shadow-[0_12px_32px_0_rgba(13,13,13,0.16)]"
              style={{ borderColor: "rgba(13,13,13,0.10)" }}
            >
              <ModeItem
                title="Edit Mode"
                subtitle="Editable document content"
                active={docMode === "edit"}
                onClick={() => {
                  onDocModeChange("edit");
                  setModeOpen(false);
                }}
              />
              <ModeItem
                title="Read Mode"
                subtitle="Only read or comment on the document"
                active={docMode === "read"}
                onClick={() => {
                  onDocModeChange("read");
                  setModeOpen(false);
                }}
              />
            </div>
          )}
        </div>

        {/* Avatar */}
        <div className="flex h-7 w-7 items-center justify-center rounded-full bg-wps-avatar-purple text-white text-xs font-semibold">
          {initials}
        </div>
      </div>
    </header>
  );
}

function ModeItem({
  title,
  subtitle,
  active,
  onClick,
}: {
  title: string;
  subtitle: string;
  active: boolean;
  onClick: () => void;
}) {
  const isEdit = title === "Edit Mode";
  return (
    <button
      type="button"
      role="menuitemradio"
      aria-checked={active}
      onClick={onClick}
      className={`flex w-full items-start gap-2 px-3 py-2 text-left hover:bg-gray-100 ${
        active ? "bg-gray-50" : ""
      }`}
    >
      <span className="mt-0.5 flex w-4 shrink-0 justify-center text-[#1A9F62]">
        {active && (
          <svg viewBox="0 0 16 16" width={13} height={13} fill="none" stroke="currentColor" strokeWidth="1.8">
            <path d="M3.5 8.5l3 3 6-7" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        )}
      </span>
      <span className="mt-0.5 flex w-4 shrink-0 justify-center">
        {isEdit ? <EditModeIcon className="h-4 w-4" /> : <ReadModeIcon className="h-4 w-4" />}
      </span>
      <span className="min-w-0">
        <span className="block text-[13px] font-medium text-wps-text-primary">{title}</span>
        <span className="block text-[12px] text-wps-text-muted">{subtitle}</span>
      </span>
    </button>
  );
}

function ShareIcon({ className }: { className?: string }) {
  return (
    <svg className={className} width="16" height="16" viewBox="0 0 16 16" fill="none">
      <g stroke="currentColor" fill="none" strokeWidth="1.3">
        <path
          d="M2.5 7.4995C3.66667 5.83283 7.7 2.6995 14.5 3.4995"
          strokeLinecap="round"
          strokeLinejoin="round"
          vectorEffect="non-scaling-stroke"
        />
        <path
          d="M1.5 9.5V13C1.5 13.2761 1.72386 13.5 2 13.5H14C14.2761 13.5 14.5 13.2761 14.5 13V9.5"
          strokeLinecap="round"
          strokeLinejoin="round"
          vectorEffect="non-scaling-stroke"
        />
        <path
          d="M12 6L14.4929 3.50703C14.4968 3.50313 14.4968 3.4968 14.4929 3.49289L12 1"
          strokeLinecap="round"
          strokeLinejoin="round"
          vectorEffect="non-scaling-stroke"
        />
      </g>
    </svg>
  );
}

function EditModeIcon({ className }: { className?: string }) {
  return (
    <svg className={className} width="16" height="16" viewBox="0 0 16 16" fill="none">
      <g stroke="#057C52" fill="none">
        <path d="M9 4L12 7" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
        <path
          d="M11.1467 1.8344L2.71713 9.8132C2.63804 9.88806 2.58555 9.9867 2.56765 10.0941L2.06905 13.0857C2.03521 13.2888 2.21124 13.4648 2.41429 13.431L5.42155 12.9297C5.51926 12.9135 5.60994 12.8685 5.68207 12.8006L14.1248 4.85323C14.3301 4.65989 14.335 4.33505 14.1356 4.1356L11.844 1.84397C11.6525 1.65249 11.3434 1.64825 11.1467 1.8344Z"
          strokeLinecap="round"
          strokeLinejoin="round"
          vectorEffect="non-scaling-stroke"
        />
      </g>
    </svg>
  );
}

function ReadModeIcon({ className }: { className?: string }) {
  return (
    <svg className={className} width="16" height="16" viewBox="0 0 16 16" fill="none">
      <g stroke="#0D0D0D" fill="none">
        <path
          d="M1.5 2V12.75C1.5 13.1642 1.83579 13.5 2.25 13.5H3.78292C4.58903 13.5 5.38988 13.63 6.15463 13.8849L7.84189 14.4473C7.94452 14.4815 8.05548 14.4815 8.15811 14.4473L9.84537 13.8849C10.6101 13.63 11.411 13.5 12.2171 13.5H14C14.2761 13.5 14.5 13.2761 14.5 13V2C14.5 1.72386 14.2761 1.5 14 1.5H12.7705C11.6062 1.5 10.4578 1.77109 9.41641 2.2918L8 3L6.58359 2.2918C5.54218 1.77109 4.39383 1.5 3.22949 1.5H2C1.72386 1.5 1.5 1.72386 1.5 2Z"
          strokeLinecap="round"
          strokeLinejoin="round"
          vectorEffect="non-scaling-stroke"
        />
        <path d="M8 3V9.5" strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
      </g>
    </svg>
  );
}

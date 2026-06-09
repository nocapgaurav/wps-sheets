"use client";

// Collaboration ribbon — matches the WPS reference:
//   Comment ▼   |   Protect Ranges ▼ (disabled)   |   History Record ▼   |   Connect Collection Form (disabled)
//
// Comment ▼ opens a 5-item menu (New Comment / All Comments / Delete Comments
// [disabled] / divider / Previous / Next).
// History Record ▼ opens a 4-item menu where "Recent Changes" expands into a
// nested submenu (Recent Changes to The Cell / Changes of Today / Changes in
// 3 Days / Changes in 7 Days).
// Protect Ranges and Connect Collection Form are rendered visibly disabled
// (opacity-40, cursor-not-allowed, no onClick) — UI placeholders until those
// backends land.

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import {
  CommentIcon,
  NewCommentIcon,
  AllCommentsIcon,
  DeleteCommentsIcon,
  ArrowLeftIcon,
  ArrowRightIcon,
  ProtectRangeIcon,
  HistoryIcon,
  CollectFormIcon,
  ChevronDownIcon,
  ChevronUpIcon,
} from "@/sheets/ui/icons/AppIcons";

// ── Trigger button ──────────────────────────────────────────────────────────

interface ToolButtonProps {
  icon: React.ReactNode;
  label: string;
  /** Renders a chevron after the label. Flips to chevron-up when `open` is true. */
  hasChevron?: boolean;
  open?: boolean;
  /** Highlight while the dropdown is open. */
  active?: boolean;
  /** Visually disabled + click-blocked. */
  disabled?: boolean;
  title?: string;
  onClick?: () => void;
}

function ToolButton({
  icon,
  label,
  hasChevron = false,
  open = false,
  active = false,
  disabled = false,
  title,
  onClick,
}: ToolButtonProps) {
  return (
    <button
      type="button"
      title={title ?? label}
      disabled={disabled}
      onClick={disabled ? undefined : onClick}
      aria-disabled={disabled || undefined}
      aria-expanded={hasChevron ? open : undefined}
      className={[
        "flex items-center gap-1 rounded px-2 py-1 text-[12px] whitespace-nowrap transition-colors",
        disabled
          ? "text-wps-text-secondary opacity-40 cursor-not-allowed"
          : active || open
            ? "bg-gray-100 text-wps-text-primary"
            : "text-wps-text-primary hover:bg-gray-100 cursor-pointer",
      ].join(" ")}
    >
      <span className="flex h-4 w-4 items-center justify-center shrink-0 text-[#333333]">
        {icon}
      </span>
      <span>{label}</span>
      {hasChevron &&
        (open ? (
          <ChevronUpIcon className="h-3 w-3" />
        ) : (
          <ChevronDownIcon className="h-3 w-3" />
        ))}
    </button>
  );
}

// ── Portal positioning hook ─────────────────────────────────────────────────
// Lifted-style mini-hook used by both dropdowns. Anchors the popup to the
// trigger's bounding rect so the menu escapes `overflow:auto` ancestors.

function usePortalDropdown(anchorRef: React.RefObject<HTMLDivElement | null>) {
  const [open, setOpen] = useState(false);
  const [pos, setPos] = useState({ top: 0, left: 0 });
  const popupRef = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    if (!open || !anchorRef.current) return;
    const r = anchorRef.current.getBoundingClientRect();
    setPos({ top: r.bottom + 2, left: r.left });
  }, [open, anchorRef]);

  useEffect(() => {
    if (!open) return;
    function onDown(e: MouseEvent) {
      const inside =
        anchorRef.current?.contains(e.target as Node) ||
        popupRef.current?.contains(e.target as Node);
      if (!inside) setOpen(false);
    }
    document.addEventListener("mousedown", onDown);
    return () => document.removeEventListener("mousedown", onDown);
  }, [open, anchorRef]);

  return { open, setOpen, popupRef, pos };
}

// ── Menu item primitive (icon + label, optional submenu chevron + disabled) ─

interface MenuItemProps {
  icon?: React.ReactNode;
  label: string;
  disabled?: boolean;
  /** Shows a right-pointing chevron and hover-triggers a submenu when present. */
  hasSubmenu?: boolean;
  onClick?: () => void;
  onMouseEnter?: () => void;
  active?: boolean;
}

function MenuItem({
  icon,
  label,
  disabled = false,
  hasSubmenu = false,
  onClick,
  onMouseEnter,
  active = false,
}: MenuItemProps) {
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={disabled ? undefined : onClick}
      onMouseEnter={onMouseEnter}
      className={[
        "flex w-full items-center gap-2 px-3 py-1.5 text-left text-[12px]",
        disabled
          ? "text-wps-text-tertiary cursor-not-allowed opacity-50"
          : active
            ? "bg-gray-100 text-wps-text-primary"
            : "text-wps-text-primary hover:bg-gray-100",
      ].join(" ")}
    >
      {icon !== undefined && (
        <span className="flex h-4 w-4 items-center justify-center shrink-0 text-[#333333]">
          {icon}
        </span>
      )}
      <span className="flex-1">{label}</span>
      {hasSubmenu && (
        <svg viewBox="0 0 16 16" className="h-3 w-3 text-wps-text-secondary" fill="none">
          <path d="M6 4l4 4-4 4" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      )}
    </button>
  );
}

// ── Comment dropdown ────────────────────────────────────────────────────────

interface CommentDropdownProps {
  onNewComment?: () => void;
  onAllComments?: () => void;
  onDeleteComments?: () => void;
  canDeleteComments?: boolean;
  onPrevComment?: () => void;
  onNextComment?: () => void;
}

function CommentDropdown({
  onNewComment,
  onAllComments,
  onDeleteComments,
  canDeleteComments,
  onPrevComment,
  onNextComment,
}: CommentDropdownProps) {
  const anchorRef = useRef<HTMLDivElement>(null);
  const { open, setOpen, popupRef, pos } = usePortalDropdown(anchorRef);

  return (
    <div ref={anchorRef} className="relative">
      <ToolButton
        icon={<CommentIcon className="h-4 w-4" />}
        label="Comment"
        hasChevron
        open={open}
        title="Comment"
        onClick={() => setOpen((v) => !v)}
      />
      {open &&
        typeof document !== "undefined" &&
        createPortal(
          <div
            ref={popupRef}
            className="fixed z-[1000] min-w-[200px] rounded-lg border bg-white py-1.5 shadow-[0_12px_32px_0_rgba(13,13,13,0.08)]"
            style={{
              top: pos.top,
              left: pos.left,
              borderColor: "rgba(13,13,13,0.12)",
            }}
          >
            <MenuItem
              icon={<NewCommentIcon className="h-4 w-4" />}
              label="New Comment"
              onClick={() => {
                setOpen(false);
                onNewComment?.();
              }}
            />
            <MenuItem
              icon={<AllCommentsIcon className="h-4 w-4" />}
              label="All Comments"
              onClick={() => {
                setOpen(false);
                onAllComments?.();
              }}
            />
            <MenuItem
              icon={<DeleteCommentsIcon className="h-4 w-4" />}
              label="Delete Comments"
              disabled={!canDeleteComments}
              onClick={() => {
                setOpen(false);
                onDeleteComments?.();
              }}
            />
            <div
              className="my-1 h-px"
              style={{ backgroundColor: "rgba(13,13,13,0.08)" }}
            />
            <MenuItem
              icon={<ArrowLeftIcon className="h-4 w-4" />}
              label="Previous"
              onClick={() => {
                setOpen(false);
                onPrevComment?.();
              }}
            />
            <MenuItem
              icon={<ArrowRightIcon className="h-4 w-4" />}
              label="Next"
              onClick={() => {
                setOpen(false);
                onNextComment?.();
              }}
            />
          </div>,
          document.body,
        )}
    </div>
  );
}


// ── Main ribbon ─────────────────────────────────────────────────────────────

interface CollaborationRibbonProps {
  onNewComment?: () => void;
  onAllComments?: () => void;
  onDeleteComments?: () => void;
  canDeleteComments?: boolean;
  onPrevComment?: () => void;
  onNextComment?: () => void;
  onRecentChangesToCell?: () => void;
  onChangesToday?: () => void;
  onChangesIn3Days?: () => void;
  onChangesIn7Days?: () => void;
  onNotYetAvailable?: (feature: string) => void;
}

export function CollaborationRibbon({
  onNewComment,
  onAllComments,
  onDeleteComments,
  canDeleteComments,
  onPrevComment,
  onNextComment,
  // History Record currently disabled — these props remain in the Props
  // interface so parent (RibbonBody → page.tsx) can keep passing them
  // harmlessly. Re-enable by un-commenting the destructure + swapping the
  // <ToolButton disabled /> back to <HistoryRecordDropdown ... />.
  // onRecentChangesToCell, onChangesToday, onChangesIn3Days,
  // onChangesIn7Days, onNotYetAvailable,
}: CollaborationRibbonProps = {}) {
  return (
    <div className="flex h-[44px] items-center justify-center gap-4 overflow-x-auto bg-wps-bg-ribbon px-3 scrollbar-hide">
      <CommentDropdown
        onNewComment={onNewComment}
        onAllComments={onAllComments}
        onDeleteComments={onDeleteComments}
        canDeleteComments={canDeleteComments}
        onPrevComment={onPrevComment}
        onNextComment={onNextComment}
      />

      <ToolButton
        icon={<ProtectRangeIcon className="h-4 w-4" />}
        label="Protect Ranges"
        hasChevron
        disabled
        title="Protect Ranges (not yet available)"
      />

      {/* History Record disabled — matches Protect Ranges / Connect Collection
          Form placeholder convention. Keep HistoryRecordDropdown component
          defined below in case we re-enable this feature. */}
      <ToolButton
        icon={<HistoryIcon className="h-4 w-4" />}
        label="History Record"
        hasChevron
        disabled
        title="History Record (not yet available)"
      />

      <ToolButton
        icon={<CollectFormIcon className="h-4 w-4" />}
        label="Connect Collection Form"
        disabled
        title="Connect Collection Form (not yet available)"
      />
    </div>
  );
}

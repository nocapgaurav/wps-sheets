"use client";

// @-mention suggestion box for the comment composer. Matches the WPS reference:
//   • "Last" section heading
//   • list of mentionable users (avatar + name), keyboard + mouse selectable
//   • "Select from Address Book" link (disabled — no address-book backend yet)
//   • divider + "Send a message to recipient" checkbox
//
// Rendered through a portal (fixed positioning anchored to the composer
// textarea) so it escapes the All Comments sidebar's `overflow` containers —
// the in-flow `absolute` variant was clipped by the comment card
// (`overflow-hidden`) and the sidebar list (`overflow-y-auto`). The floating
// (over-cell) composer is unaffected since fixed positioning works in both.
//
// Presentational + self-positioning only — all selection/query state is owned
// by the composer (FloatingCommentTile).

import { useLayoutEffect, useState } from "react";
import { createPortal } from "react-dom";
import { CommentAvatar } from "./CommentAvatar";
import type { MentionCandidate } from "@/sheets/hooks/useMentionCandidates";

// Estimated max popup height — used only to decide top/bottom placement before
// the popup has measured itself. Matches FloatingCommentTile's estimate.
const EST_HEIGHT = 300;
const VIEWPORT_MARGIN = 12;
const GAP = 4;

interface MentionDropdownProps {
  /** The composer textarea — the popup anchors its left/width/placement to it. */
  anchorRef: React.RefObject<HTMLElement | null>;
  candidates: MentionCandidate[];
  activeIndex: number;
  notifyRecipient: boolean;
  onHover: (index: number) => void;
  onSelect: (c: MentionCandidate) => void;
  onToggleNotify: (next: boolean) => void;
}

interface PopupPos {
  left: number;
  width: number;
  /** Set for bottom placement (popup grows down from the textarea). */
  top?: number;
  /** Set for top placement (popup grows up — anchors its bottom edge so we
   *  don't need to know the popup height in advance). */
  bottom?: number;
}

export function MentionDropdown({
  anchorRef,
  candidates,
  activeIndex,
  notifyRecipient,
  onHover,
  onSelect,
  onToggleNotify,
}: MentionDropdownProps) {
  const [pos, setPos] = useState<PopupPos | null>(null);

  // Recompute position + placement from the live textarea rect. Runs on mount
  // and on scroll/resize so the popup tracks the textarea when the sidebar
  // list scrolls (capture phase catches the inner scroller's scroll events).
  useLayoutEffect(() => {
    if (typeof window === "undefined") return;
    const measure = () => {
      const a = anchorRef.current;
      if (!a) return;
      const r = a.getBoundingClientRect();
      const vh = window.innerHeight;
      const noRoomBelow = r.bottom + EST_HEIGHT > vh - VIEWPORT_MARGIN;
      const roomAbove = r.top - EST_HEIGHT > VIEWPORT_MARGIN;
      if (noRoomBelow && roomAbove) {
        setPos({ left: r.left, width: r.width, bottom: vh - r.top + GAP });
      } else {
        setPos({ left: r.left, width: r.width, top: r.bottom + GAP });
      }
    };
    measure();
    window.addEventListener("scroll", measure, true);
    window.addEventListener("resize", measure);
    return () => {
      window.removeEventListener("scroll", measure, true);
      window.removeEventListener("resize", measure);
    };
  }, [anchorRef, candidates.length]);

  if (typeof document === "undefined" || !pos) return null;

  return createPortal(
    <div
      className="fixed z-[1600] max-h-[280px] overflow-y-auto rounded-xl border bg-white py-2 shadow-[0_12px_32px_0_rgba(13,13,13,0.18)]"
      style={{
        left: pos.left,
        width: pos.width,
        top: pos.top,
        bottom: pos.bottom,
        borderColor: "rgba(13,13,13,0.10)",
      }}
      // Keep focus in the textarea — prevent the mousedown from blurring it.
      onMouseDown={(e) => e.preventDefault()}
    >
      <div className="px-4 pb-1 pt-1 text-[13px] font-semibold text-wps-text-primary">
        Last
      </div>

      {candidates.length === 0 ? (
        <div className="px-4 py-2 text-[12px] text-wps-text-muted">
          No users to mention
        </div>
      ) : (
        <ul>
          {candidates.map((c, i) => (
            <li key={c.id}>
              <button
                type="button"
                onMouseEnter={() => onHover(i)}
                onClick={() => onSelect(c)}
                className={[
                  "flex w-full items-center gap-2.5 px-3 py-2 text-left",
                  i === activeIndex ? "bg-gray-100" : "hover:bg-gray-50",
                ].join(" ")}
              >
                <CommentAvatar userId={c.id} displayName={c.name} size={32} />
                <span className="text-[14px] text-wps-text-primary">
                  {c.name}
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}

      <div className="px-4 py-3 text-center">
        <button
          type="button"
          disabled
          title="Address Book — coming soon"
          className="text-[13px] font-medium text-[#1F69E0] opacity-40 cursor-not-allowed"
        >
          Select from Address Book
        </button>
      </div>

      <div
        className="border-t px-4 pt-2.5"
        style={{ borderColor: "rgba(13,13,13,0.08)" }}
      >
        <label className="flex cursor-pointer items-center gap-2 text-[13px] text-wps-text-primary">
          <input
            type="checkbox"
            checked={notifyRecipient}
            onChange={(e) => onToggleNotify(e.target.checked)}
            className="h-4 w-4 accent-[#1F69E0]"
          />
          <span>Send a message to recipient</span>
        </label>
      </div>
    </div>,
    document.body,
  );
}

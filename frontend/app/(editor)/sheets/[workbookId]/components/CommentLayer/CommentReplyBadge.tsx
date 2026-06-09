"use client";

// The grey one-line "Reply {author}：{message}" badge shown under a reply
// comment. The message is truncated to a single line; hovering reveals a
// portaled popover with the full message that flips upward when it would
// otherwise be clipped at the viewport bottom (same logic as the tile).

import { useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";

const POPOVER_WIDTH = 320;
const MARGIN = 12;

interface CommentReplyBadgeProps {
  authorName: string;
  content: string;
}

export function CommentReplyBadge({ authorName, content }: CommentReplyBadgeProps) {
  const btnRef = useRef<HTMLButtonElement>(null);
  const [anchorRect, setAnchorRect] = useState<DOMRect | null>(null);

  return (
    <>
      <button
        ref={btnRef}
        type="button"
        onMouseEnter={() =>
          setAnchorRect(btnRef.current?.getBoundingClientRect() ?? null)
        }
        onMouseLeave={() => setAnchorRect(null)}
        className="mt-1 block w-full truncate rounded bg-gray-100 px-2 py-1 text-left text-[12px] leading-[18px]"
      >
        <span className="text-wps-text-primary">Reply {authorName}</span>
        <span className="text-wps-text-muted">：{content}</span>
      </button>
      {anchorRect && (
        <ReplyPopover anchorRect={anchorRect} authorName={authorName} content={content} />
      )}
    </>
  );
}

interface ReplyPopoverProps {
  anchorRect: DOMRect;
  authorName: string;
  content: string;
}

function ReplyPopover({ anchorRect, authorName, content }: ReplyPopoverProps) {
  const ref = useRef<HTMLDivElement>(null);
  const [pos, setPos] = useState<{ top: number; left: number } | null>(null);

  useLayoutEffect(() => {
    if (typeof window === "undefined") return;
    const el = ref.current;
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const h = el?.offsetHeight ?? 0;
    let left = anchorRect.left;
    left = Math.max(MARGIN, Math.min(left, vw - POPOVER_WIDTH - MARGIN));
    let top = anchorRect.bottom + 4;
    if (top + h > vh - MARGIN) {
      top = Math.max(MARGIN, anchorRect.top - h - 4);
    }
    setPos({ top, left });
  }, [anchorRect]);

  if (typeof document === "undefined") return null;

  return createPortal(
    <div
      ref={ref}
      style={{
        position: "fixed",
        top: pos?.top ?? anchorRect.bottom + 4,
        left: pos?.left ?? anchorRect.left,
        width: POPOVER_WIDTH,
        zIndex: 1700,
        visibility: pos ? "visible" : "hidden",
        borderColor: "rgba(13,13,13,0.10)",
      }}
      className="rounded-lg border bg-white px-3 py-2 text-[12px] leading-[18px] shadow-[0_8px_24px_0_rgba(13,13,13,0.16)]"
    >
      <span className="text-wps-text-primary">Reply {authorName}</span>
      <span className="break-words text-wps-text-muted">：{content}</span>
    </div>,
    document.body,
  );
}

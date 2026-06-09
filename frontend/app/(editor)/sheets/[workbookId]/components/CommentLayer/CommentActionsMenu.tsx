"use client";

// The "⋯" overflow menu revealed on hovering a comment row. Matches the WPS
// reference: Edit · Delete Comment · Delete Thread · Change Indicator Color
// (with a swatch row). Presentational — all actions are owned by the parent.
//
// Rendered in a portal anchored to the trigger button so it escapes the
// thread list's overflow clip and never gets cut off at the viewport bottom.

import { useEffect, useMemo, useRef } from "react";
import { createPortal } from "react-dom";
import { COMMENT_INDICATOR_COLORS } from "./commentColors";

const MENU_WIDTH = 184;
const MARGIN = 8;

interface CommentActionsMenuProps {
  /** Screen rect of the "⋯" trigger button. */
  anchorRect: DOMRect;
  /** Current indicator color (for the active-swatch ring). */
  currentColor: string;
  /** Thread-level actions (Delete Thread + Change Indicator Color) only show
   *  for the TOP comment of a thread; other comments get Edit + Delete only. */
  showThreadOptions: boolean;
  /** Whether to include the "Change Indicator Color" swatches. The All Comments
   *  sidebar passes false (first three options only). Defaults to true. */
  showColorOption?: boolean;
  onEdit: () => void;
  onDeleteComment: () => void;
  onDeleteThread?: () => void;
  onChangeColor?: (hex: string) => void;
  onClose: () => void;
}

export function CommentActionsMenu({
  anchorRect,
  currentColor,
  showThreadOptions,
  showColorOption = true,
  onEdit,
  onDeleteComment,
  onDeleteThread,
  onChangeColor,
  onClose,
}: CommentActionsMenuProps) {
  const ref = useRef<HTMLDivElement>(null);
  const withColor = showThreadOptions && showColorOption;
  // Full menu (with swatches) ≈ 168px; Edit+Delete(+Thread) ≈ 76–104px.
  const estHeight = withColor ? 168 : showThreadOptions ? 104 : 76;

  // Close on outside click / Esc.
  useEffect(() => {
    function onDown(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) onClose();
    }
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
    }
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [onClose]);

  const pos = useMemo(() => {
    if (typeof window === "undefined") {
      return { top: anchorRect.bottom + 2, left: anchorRect.left };
    }
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    // Open just BELOW the ⋯ button (2px gap), left-aligned to the button's
    // left edge; nudge left only if it would overflow the right viewport edge.
    let left = anchorRect.left;
    if (left + MENU_WIDTH > vw - MARGIN) {
      left = Math.max(MARGIN, vw - MENU_WIDTH - MARGIN);
    }
    // Flip above the button when there's no room below.
    let top = anchorRect.bottom + 2;
    if (top + estHeight > vh - MARGIN) {
      top = Math.max(MARGIN, anchorRect.top - estHeight - 2);
    }
    return { top, left };
  }, [anchorRect, estHeight]);

  if (typeof document === "undefined") return null;

  return createPortal(
    <div
      ref={ref}
      role="menu"
      data-comment-actions-menu
      style={{
        position: "fixed",
        top: pos.top,
        left: pos.left,
        width: MENU_WIDTH,
        zIndex: 1700,
        borderColor: "rgba(13,13,13,0.10)",
      }}
      className="rounded-lg border bg-white py-1.5 shadow-[0_8px_24px_0_rgba(13,13,13,0.16)]"
    >
      <MenuItem label="Edit" onClick={onEdit} />
      <MenuItem label="Delete Comment" onClick={onDeleteComment} />

      {showThreadOptions && (
        <MenuItem label="Delete Thread" onClick={() => onDeleteThread?.()} />
      )}

      {withColor && (
        <>
          <div
            className="mt-1 border-t px-3 pb-1 pt-2"
            style={{ borderColor: "rgba(13,13,13,0.07)" }}
          >
            <div className="mb-1.5 text-[12px] text-wps-text-primary">
              Change Indicator Color
            </div>
            <div className="flex items-center gap-2">
              {COMMENT_INDICATOR_COLORS.map((hex) => {
                const active = hex.toLowerCase() === currentColor.toLowerCase();
                return (
                  <button
                    key={hex}
                    type="button"
                    aria-label={`Set indicator color ${hex}`}
                    onClick={() => onChangeColor?.(hex)}
                    className="h-5 w-5 rounded-[3px]"
                    style={{
                      backgroundColor: hex,
                      outline: active ? `2px solid ${hex}` : "none",
                      outlineOffset: 1,
                    }}
                  />
                );
              })}
            </div>
          </div>
        </>
      )}
    </div>,
    document.body,
  );
}

function MenuItem({ label, onClick }: { label: string; onClick: () => void }) {
  return (
    <button
      type="button"
      role="menuitem"
      onClick={onClick}
      className="block w-full px-3 py-1.5 text-left text-[13px] text-wps-text-primary hover:bg-gray-100"
    >
      {label}
    </button>
  );
}

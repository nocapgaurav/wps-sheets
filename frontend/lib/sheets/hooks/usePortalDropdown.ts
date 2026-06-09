"use client";

/**
 * Portal-positioned popup tied to an anchor ref, with outside-click close.
 *
 * Returns:
 *   open      — controlled visibility (caller sets via setOpen)
 *   setOpen   — toggle visibility
 *   popupRef  — attach to the popup element (used to detect outside clicks)
 *   pos       — { top, left } of the anchor's bottom-left corner + 6px gap,
 *               for rendering the popup via createPortal
 *
 * Originally inlined in ViewRibbon.tsx — extracted here per LLD rule F1
 * (hooks must live in lib/sheets/hooks/, not co-located with components).
 */

import { useEffect, useRef, useState } from "react";

export function usePortalDropdown(anchorRef: React.RefObject<HTMLDivElement | null>) {
  const [open, setOpen] = useState(false);
  const popupRef = useRef<HTMLDivElement>(null);
  const [pos, setPos] = useState({ top: 0, left: 0 });

  useEffect(() => {
    if (!open || !anchorRef.current) return;
    const rect = anchorRef.current.getBoundingClientRect();
    setPos({ top: rect.bottom + 6, left: rect.left });
  }, [open, anchorRef]);

  useEffect(() => {
    if (!open) return;
    const handle = (e: MouseEvent) => {
      const target = e.target as Node;
      if (
        popupRef.current &&
        !popupRef.current.contains(target) &&
        anchorRef.current &&
        !anchorRef.current.contains(target)
      ) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", handle, true);
    return () => document.removeEventListener("mousedown", handle, true);
  }, [open, anchorRef]);

  return { open, setOpen, popupRef, pos };
}

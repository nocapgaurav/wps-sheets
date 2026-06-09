"use client";

import { useState, useRef, useEffect } from "react";
import { createPortal } from "react-dom";
import { ChevronDownIcon } from "@/sheets/ui/icons/AppIcons";
import { useDropdownPosition } from "@/sheets/hooks/useDropdownPosition";

interface RibbonDropdownProps {
  label: string;
  children: React.ReactNode;
  disabled?: boolean;
  /** Compact trigger styling (reduced padding) — for tight toolbar layouts. */
  compact?: boolean;
  /** Optional extra classes on the trigger button (e.g. width constraints). */
  triggerClassName?: string;
  /** Optional icon shown before the label in the trigger. */
  icon?: React.ReactNode;
  /** Fixed menu width (px). When set, long items wrap instead of widening. */
  menuWidth?: number;
  /**
   * Split-button mode. When provided, the icon/label part of the trigger fires
   * `onMainClick` (a primary action) and ONLY the chevron opens the menu —
   * matching WPS's Filter/Sort split buttons. When omitted, the whole trigger
   * toggles the menu (default behavior).
   */
  onMainClick?: () => void;
}

export function RibbonDropdown({
  label,
  children,
  disabled = false,
  compact = false,
  triggerClassName = "",
  icon,
  menuWidth,
  onMainClick,
}: RibbonDropdownProps) {
  const [open, setOpen] = useState(false);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  // View-smart positioning: anchor to the trigger via a portal (escaping any
  // `overflow:auto` ancestor), flip to right-align when a right-edge menu would
  // clip, and cap the height to the space below when the viewport is short.
  // `useLayoutEffect` inside the hook positions the menu BEFORE the browser
  // paints, so no flicker — the previous HEAD branch's `ready` flag is no
  // longer needed.
  const menuPos = useDropdownPosition({
    triggerRef,
    menuRef,
    open,
    width: menuWidth,
  });

  useEffect(() => {
    if (!open) return;
    const handler = (e: MouseEvent) => {
      const target = e.target as Node;
      if (
        triggerRef.current && !triggerRef.current.contains(target) &&
        menuRef.current && !menuRef.current.contains(target)
      ) {
        setOpen(false);
      }
    };
    const onScrollOrResize = () => setOpen(false);
    document.addEventListener("mousedown", handler);
    window.addEventListener("resize", onScrollOrResize);
    window.addEventListener("scroll", onScrollOrResize, true);
    return () => {
      document.removeEventListener("mousedown", handler);
      window.removeEventListener("resize", onScrollOrResize);
      window.removeEventListener("scroll", onScrollOrResize, true);
    };
  }, [open]);

  return (
    <div className="relative">
      <button
        ref={triggerRef}
        type="button"
        className={[
          "flex items-center gap-0.5 rounded text-[11px] font-medium text-wps-text-primary transition-colors whitespace-nowrap",
          compact ? "px-1 py-0.5" : "px-1.5 py-0.5",
          open
            ? "bg-gray-100"
            : "hover:bg-gray-100",
          disabled ? "pointer-events-none opacity-40" : "cursor-pointer",
          triggerClassName,
        ]
          .filter(Boolean)
          .join(" ")}
        onClick={() => (onMainClick ? onMainClick() : setOpen((v) => !v))}
        disabled={disabled}
        aria-haspopup="true"
        aria-expanded={open}
      >
        {icon && <span className="flex h-3.5 w-3.5 items-center justify-center shrink-0">{icon}</span>}
        <span className="truncate">{label}</span>
        {/* In split mode the chevron is its own click target (opens the menu);
            otherwise it's decorative and the whole button toggles the menu. */}
        <span
          role={onMainClick ? "button" : undefined}
          tabIndex={onMainClick ? 0 : undefined}
          aria-label={onMainClick ? "Open menu" : undefined}
          onClick={
            onMainClick
              ? (e) => {
                  e.stopPropagation();
                  setOpen((v) => !v);
                }
              : undefined
          }
          className="flex items-center"
        >
          <ChevronDownIcon className="h-3 w-3" />
        </span>
      </button>

      {open && typeof document !== "undefined" &&
        createPortal(
          <div
            ref={menuRef}
            data-ribbon-dropdown-menu
            // z above the MiniToolbar (1500) so the menu isn't occluded by the
            // toolbar body when opened from inside it (font/size pickers).
            style={{
              position: "fixed",
              top: menuPos.top,
              left: menuPos.left,
              zIndex: 1600,
              ...(menuWidth ? { width: menuWidth } : {}),
              ...(menuPos.maxHeight ? { maxHeight: menuPos.maxHeight, overflowY: "auto" } : {}),
            }}
            className="min-w-[140px] rounded-[4px] border border-[#e5e7eb] bg-white py-1 shadow-[0_4px_12px_rgba(0,0,0,0.12)]"
            onClick={(e) => {
              // Auto-close after a real menu item click bubbles up — but
              // ignore clicks on form controls (inputs, etc.) inside the menu.
              const t = e.target as HTMLElement;
              if (t.closest("button, [role='menuitem'], a")) setOpen(false);
            }}
          >
            {children}
          </div>,
          document.body,
        )}
    </div>
  );
}

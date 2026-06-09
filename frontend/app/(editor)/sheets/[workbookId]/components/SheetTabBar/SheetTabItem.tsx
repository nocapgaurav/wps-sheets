"use client";

// FOUNDATION: Adapted from rl_components/excel/components/SheetTabs/SheetTabs.tsx
// Tab item with colour marker, right-click/caret context-menu trigger, and an
// inline rename editor (double-click or the menu's Rename).

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import type { Sheet } from "@/sheets/types/Sheet";

interface SheetTabItemProps {
  sheet: Sheet;
  isActive: boolean;
  onClick: (id: number) => void;
  /** Open the sheet context menu anchored at this tab. */
  onContextMenu?: (id: number, rect: DOMRect) => void;
  /** True while this tab is being renamed inline. */
  renaming?: boolean;
  /** Names of all OTHER sheets — used for duplicate-name validation. */
  otherNames?: string[];
  /** Commit a new name (empty/unchanged → no-op). */
  onRenameCommit?: (id: number, name: string) => void;
  /** Cancel the inline rename. */
  onRenameCancel?: () => void;
  /** Begin inline rename (double-click). */
  onRenameStart?: (id: number) => void;
}

// WPS forbids these characters in a sheet name; other specials (! @ # $ % …)
// are allowed. Message text mirrors the reference tooltip verbatim.
const FORBIDDEN_CHARS = /[\\/:?*[\]]/;
const FORBIDDEN_MSG =
  "The following strings cannot be included in the name: \\ / : ? * [ ]";
const DUPLICATE_MSG = "Duplicate name, please enter another name";

export function SheetTabItem({
  sheet,
  isActive,
  onClick,
  onContextMenu,
  renaming = false,
  otherNames = [],
  onRenameCommit,
  onRenameCancel,
  onRenameStart,
}: SheetTabItemProps) {
  const [draft, setDraft] = useState(sheet.name);
  const [error, setError] = useState<string | null>(null);
  // Fixed-position coords for the validation tooltip. It MUST render through a
  // portal: the tab bar uses `overflow-x-auto`, which forces overflow-y to
  // compute to `auto` and would clip a tooltip positioned above the bar.
  const [tipPos, setTipPos] = useState<{ left: number; top: number } | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (renaming) {
      setDraft(sheet.name);
      setError(null);
      // Focus + select after the input mounts.
      requestAnimationFrame(() => inputRef.current?.select());
    }
  }, [renaming, sheet.name]);

  // Re-anchor the tooltip above the input whenever an error is showing.
  useLayoutEffect(() => {
    if (!error || !inputRef.current) {
      setTipPos(null);
      return;
    }
    const r = inputRef.current.getBoundingClientRect();
    setTipPos({ left: r.left + r.width / 2, top: r.top - 8 });
  }, [error, draft]);

  // Validate a candidate name. Returns the error message, or null when valid.
  const validate = (name: string): string | null => {
    if (FORBIDDEN_CHARS.test(name)) return FORBIDDEN_MSG;
    const trimmed = name.trim();
    if (
      trimmed &&
      otherNames.some((n) => n.trim().toLowerCase() === trimmed.toLowerCase())
    ) {
      return DUPLICATE_MSG;
    }
    return null;
  };

  const handleChange = (value: string) => {
    setDraft(value);
    setError(validate(value));
  };

  // Commit on Enter / blur. Invalid → keep editing, surface the tooltip, and
  // re-select the text (matches WPS). Empty / unchanged → cancel (revert).
  const tryCommit = () => {
    const trimmed = draft.trim();
    if (!trimmed || trimmed === sheet.name) {
      onRenameCancel?.();
      return;
    }
    const err = validate(draft);
    if (err) {
      setError(err);
      requestAnimationFrame(() => {
        inputRef.current?.focus();
        inputRef.current?.select();
      });
      return;
    }
    onRenameCommit?.(sheet.id, trimmed);
  };

  if (renaming) {
    return (
      <span className="relative flex h-full max-w-[160px] shrink-0 items-center bg-white px-2">
        {error && tipPos && typeof document !== "undefined"
          ? createPortal(
              <div
                role="alert"
                style={{
                  position: "fixed",
                  left: tipPos.left,
                  top: tipPos.top,
                  transform: "translate(-50%, -100%)",
                  zIndex: 2000,
                }}
                className="w-max max-w-[280px] rounded-lg bg-white px-3 py-2 text-[13px] leading-snug text-wps-text-primary shadow-[0_2px_12px_rgba(0,0,0,0.18)]"
              >
                {error}
                <span className="absolute left-1/2 top-full h-2 w-2 -translate-x-1/2 -translate-y-1/2 rotate-45 bg-white shadow-[2px_2px_4px_rgba(0,0,0,0.06)]" />
              </div>,
              document.body,
            )
          : null}
        <input
          ref={inputRef}
          autoFocus
          value={draft}
          onChange={(e) => handleChange(e.target.value)}
          onClick={(e) => e.stopPropagation()}
          onBlur={tryCommit}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              tryCommit();
            } else if (e.key === "Escape") {
              e.preventDefault();
              onRenameCancel?.();
            }
          }}
          className={[
            "h-5 w-full min-w-[60px] rounded border px-1 text-xs outline-none",
            error ? "border-red-500" : "border-wps-sheets-green",
          ].join(" ")}
        />
      </span>
    );
  }

  return (
    <button
      className={[
        "relative flex h-full max-w-[160px] shrink-0 items-center gap-1.5 px-3 text-xs transition-colors select-none",
        isActive
          ? "bg-white text-wps-sheets-green font-semibold border-t-2 border-t-wps-sheets-green"
          : "bg-wps-bg-grid-header text-wps-text-secondary hover:bg-gray-100",
      ].join(" ")}
      onClick={() => onClick(sheet.id)}
      onDoubleClick={() => onRenameStart?.(sheet.id)}
      onContextMenu={(e) => {
        if (!onContextMenu) return;
        e.preventDefault();
        onClick(sheet.id); // activate the tab the menu targets
        onContextMenu(sheet.id, (e.currentTarget as HTMLElement).getBoundingClientRect());
      }}
      title={sheet.name}
      aria-selected={isActive}
      role="tab"
    >
      {/* Tab color marker */}
      {sheet.tab_color && (
        <span
          className="h-2.5 w-2.5 rounded-full shrink-0"
          style={{ backgroundColor: sheet.tab_color }}
        />
      )}
      <span className="truncate">{sheet.name}</span>
    </button>
  );
}

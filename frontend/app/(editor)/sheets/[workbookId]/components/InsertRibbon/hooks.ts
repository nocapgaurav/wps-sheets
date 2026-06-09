"use client";

/**
 * Screen-local state hooks for InsertRibbon.
 * Data-fetching hooks live in lib/sheets/hooks/ — these are UI-state only.
 */

import { useState, useCallback, useRef } from "react";
import type { PopoverKey } from "./types";

/** Tracks which popover/menu/dialog is currently open. Only one at a time. */
export function useInsertRibbonState() {
  const [openPopover, setOpenPopover] = useState<PopoverKey>(null);

  const openMenu = useCallback((key: PopoverKey) => {
    setOpenPopover((prev) => (prev === key ? null : key));
  }, []);

  const closeAll = useCallback(() => {
    setOpenPopover(null);
  }, []);

  return { openPopover, openMenu, closeAll };
}

/** Manages the hidden file input ref for Local Files upload. */
export function useLocalFileInput() {
  const inputRef = useRef<HTMLInputElement>(null);

  const triggerFilePicker = useCallback(() => {
    inputRef.current?.click();
  }, []);

  return { inputRef, triggerFilePicker };
}

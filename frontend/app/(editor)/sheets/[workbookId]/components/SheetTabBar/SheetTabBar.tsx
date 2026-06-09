"use client";

// FOUNDATION: Adapted from rl_components/excel/components/SheetTabs/SheetTabs.tsx
// Owns the per-tab context menu, inline rename, and tab-colour picker so the
// 5k-line page.tsx doesn't grow.

import { useCallback, useState } from "react";
import type { Sheet } from "@/sheets/types/Sheet";
import { SheetLayersIcon } from "@/sheets/ui/icons/AppIcons";
import { useSheetTabOps } from "@/sheets/hooks/useSheetTabOps";
import { SheetTabItem } from "./SheetTabItem";
import { AddSheetButton } from "./AddSheetButton";
import { SheetTabContextMenu } from "./SheetTabContextMenu";
import { ColorPickerModal } from "../ColorPickerModal";
import { TipsDialog } from "../TipsDialog";

interface SheetTabBarProps {
  sheets: Sheet[];
  activeSheetId: number | null;
  workbookId: number | null;
  onSheetClick: (id: number) => void;
  onAddSheet: () => void;
  /** Switch to a sheet after a context-menu op makes it the right one to show. */
  onActivateSheet?: (id: number) => void;
}

export function SheetTabBar({
  sheets,
  activeSheetId,
  workbookId,
  onSheetClick,
  onAddSheet,
  onActivateSheet,
}: SheetTabBarProps) {
  const ops = useSheetTabOps(workbookId);

  // Hidden sheets don't get a tab (WPS) — but stay available via Unhide.
  const visibleSheets = sheets.filter((s) => !s.hidden);

  const [menu, setMenu] = useState<{ sheetId: number; rect: DOMRect } | null>(null);
  const [renamingId, setRenamingId] = useState<number | null>(null);
  const [colorPicker, setColorPicker] = useState<
    { sheetId: number; anchor: { top: number; left: number } } | null
  >(null);
  // Pending delete awaiting the "Delete Sheet" confirmation modal.
  const [deleteTarget, setDeleteTarget] = useState<Sheet | null>(null);

  const menuSheet = menu ? sheets.find((s) => s.id === menu.sheetId) ?? null : null;

  const closeMenu = useCallback(() => setMenu(null), []);

  const handleInsert = useCallback(() => {
    const n = sheets.length + 1;
    void ops.insertSheet(`Sheet${n}`).then((s) => {
      if (s) onActivateSheet?.(s.id);
    });
  }, [sheets.length, ops, onActivateSheet]);

  const handleCreateCopy = useCallback(() => {
    if (!menuSheet) return;
    void ops.duplicateSheet(menuSheet.id).then((s) => {
      if (s) onActivateSheet?.(s.id);
    });
  }, [menuSheet, ops, onActivateSheet]);

  const handleDelete = useCallback(() => {
    // Must keep ≥1 visible sheet — guard mirrors the menu's canDelete so a stray
    // call can't delete the last visible sheet (matches WPS).
    if (!menuSheet || visibleSheets.length <= 1) return;
    // Destructive — deleting a sheet cascades all its cells. The WPS "Delete
    // Sheet" modal confirms before we actually delete (closeMenu runs via fire()).
    setDeleteTarget(menuSheet);
  }, [menuSheet, visibleSheets.length]);

  const confirmDelete = useCallback(() => {
    const target = deleteTarget;
    setDeleteTarget(null);
    if (!target) return;
    void ops.deleteSheet(target.id).then(() => {
      // Activate a surviving sheet if the deleted one was active.
      if (activeSheetId === target.id) {
        const next = sheets.find((s) => s.id !== target.id && !s.hidden);
        if (next) onActivateSheet?.(next.id);
      }
    });
  }, [deleteTarget, activeSheetId, sheets, ops, onActivateSheet]);

  const handleHide = useCallback(() => {
    if (!menuSheet) return;
    void ops.setHidden(menuSheet.id, true).then(() => {
      if (activeSheetId === menuSheet.id) {
        const next = visibleSheets.find((s) => s.id !== menuSheet.id);
        if (next) onActivateSheet?.(next.id);
      }
    });
  }, [menuSheet, activeSheetId, visibleSheets, ops, onActivateSheet]);

  const handleUnhide = useCallback(
    (sheetId: number) => {
      void ops.setHidden(sheetId, false).then(() => onActivateSheet?.(sheetId));
    },
    [ops, onActivateSheet],
  );

  const handleRenameCommit = useCallback(
    (id: number, name: string) => {
      const sheet = sheets.find((s) => s.id === id);
      if (name && sheet && name !== sheet.name) void ops.renameSheet(id, name);
      setRenamingId(null);
    },
    [sheets, ops],
  );

  return (
    <div className="flex h-full min-w-0 flex-1 items-stretch overflow-x-auto">
      {/* Sheet-list menu (stacked layers) — not implemented; disabled */}
      <button
        disabled
        aria-disabled="true"
        className="flex w-9 shrink-0 items-center justify-center text-wps-text-secondary opacity-40 cursor-not-allowed"
        title="All sheets"
        aria-label="All sheets"
      >
        <SheetLayersIcon className="h-4 w-4" />
      </button>

      {/* Sheet tabs (hidden sheets omitted) */}
      <div className="flex items-stretch overflow-x-auto scrollbar-hide" role="tablist">
        {visibleSheets.map((sheet) => (
          <SheetTabItem
            key={sheet.id}
            sheet={sheet}
            isActive={sheet.id === activeSheetId}
            onClick={onSheetClick}
            onContextMenu={(id, rect) => setMenu({ sheetId: id, rect })}
            renaming={renamingId === sheet.id}
            // All other sheet names (incl. hidden) — used for duplicate-name
            // validation during inline rename (WPS is case-insensitive).
            otherNames={sheets.filter((s) => s.id !== sheet.id).map((s) => s.name)}
            onRenameStart={(id) => setRenamingId(id)}
            onRenameCommit={handleRenameCommit}
            onRenameCancel={() => setRenamingId(null)}
          />
        ))}
      </div>

      {/* Add sheet */}
      <AddSheetButton onClick={onAddSheet} />

      {/* Right separator + spacer (pushes the status controls to the far right) */}
      <div className="my-auto ml-1 h-3.5 w-px bg-wps-border" />
      <div className="flex-1" />

      {/* Context menu */}
      <SheetTabContextMenu
        open={menu != null}
        anchorRect={menu?.rect ?? null}
        sheet={menuSheet}
        sheets={sheets}
        onInsert={handleInsert}
        onRename={() => menuSheet && setRenamingId(menuSheet.id)}
        onTabColor={(c) => menuSheet && void ops.setTabColor(menuSheet.id, c)}
        onTabColorMore={(anchor) => {
          if (menuSheet) setColorPicker({ sheetId: menuSheet.id, anchor });
          closeMenu();
        }}
        onCreateCopy={handleCreateCopy}
        onHide={handleHide}
        onUnhide={handleUnhide}
        onDelete={handleDelete}
        onClose={closeMenu}
      />

      {/* WPS "Delete Sheet" confirmation (red OK — destructive). */}
      <TipsDialog
        open={deleteTarget != null}
        title="Delete Sheet"
        message="Data may exist in the current Sheet and cannot be restored after deletion."
        okLabel="OK"
        danger
        onOk={confirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />

      {/* "More Colors…" picker for Tab Color */}
      {colorPicker && (
        <ColorPickerModal
          isOpen
          anchor={colorPicker.anchor}
          initialColor={
            sheets.find((s) => s.id === colorPicker.sheetId)?.tab_color ?? "#FF5252"
          }
          onColorSelect={(color) => void ops.setTabColor(colorPicker.sheetId, color)}
          onClose={() => setColorPicker(null)}
        />
      )}
    </div>
  );
}

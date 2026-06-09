"use client";

/**
 * useSheetTabOps — sheet-tab context-menu operations (Insert / Rename / Tab
 * Color / Create a Copy / Hide / Unhide / Delete).
 *
 * The per-sheet mutation hooks in useSheets bind to ONE sheetId at creation
 * time, but the footer context menu acts on whichever tab was right-clicked, so
 * these ops take the target id as an argument and call the endpoints directly,
 * then invalidate the workbook's sheet list so the tab bar re-renders.
 */

import { useCallback } from "react";
import { useSWRConfig } from "swr";
import { mutationFetcher } from "@/sheets/fetcher";
import type { Sheet, SheetCreate, SheetUpdate } from "@/sheets/types/Sheet";

const WORKBOOKS_BASE = "/api/sheets/workbooks";
const SHEETS_BASE = "/api/sheets/sheets";

export function useSheetTabOps(workbookId: number | null | undefined) {
  const { mutate } = useSWRConfig();

  const refreshSheets = useCallback(() => {
    if (workbookId == null) return;
    void mutate(`${WORKBOOKS_BASE}/${workbookId}/sheets`);
  }, [mutate, workbookId]);

  const insertSheet = useCallback(
    async (name: string): Promise<Sheet | null> => {
      if (workbookId == null) return null;
      const created = await mutationFetcher<Sheet>(
        `${WORKBOOKS_BASE}/${workbookId}/sheets`,
        { arg: { method: "POST", body: { name } as SheetCreate } },
      ).catch(() => null);
      refreshSheets();
      return created;
    },
    [workbookId, refreshSheets],
  );

  const updateSheet = useCallback(
    async (sheetId: number, patch: SheetUpdate): Promise<void> => {
      await mutationFetcher<Sheet>(`${SHEETS_BASE}/${sheetId}`, {
        arg: { method: "PATCH", body: patch },
      }).catch(() => undefined);
      refreshSheets();
    },
    [refreshSheets],
  );

  const renameSheet = useCallback(
    (sheetId: number, name: string) => updateSheet(sheetId, { name }),
    [updateSheet],
  );

  const setTabColor = useCallback(
    (sheetId: number, color: string | null) =>
      updateSheet(sheetId, { tab_color: color }),
    [updateSheet],
  );

  const setHidden = useCallback(
    (sheetId: number, hidden: boolean) => updateSheet(sheetId, { hidden }),
    [updateSheet],
  );

  const duplicateSheet = useCallback(
    async (sheetId: number): Promise<Sheet | null> => {
      const copy = await mutationFetcher<Sheet>(
        `${SHEETS_BASE}/${sheetId}/duplicate`,
        { arg: { method: "POST" } },
      ).catch(() => null);
      refreshSheets();
      return copy;
    },
    [refreshSheets],
  );

  const deleteSheet = useCallback(
    async (sheetId: number): Promise<void> => {
      await mutationFetcher<{ deleted: boolean }>(`${SHEETS_BASE}/${sheetId}`, {
        arg: { method: "DELETE" },
      }).catch(() => undefined);
      refreshSheets();
    },
    [refreshSheets],
  );

  return {
    insertSheet,
    renameSheet,
    setTabColor,
    setHidden,
    duplicateSheet,
    deleteSheet,
  };
}

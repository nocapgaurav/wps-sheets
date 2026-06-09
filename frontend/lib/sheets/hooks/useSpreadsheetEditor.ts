"use client";

/**
 * UI-state hooks for the SpreadsheetEditor screen.
 * These manage screen-local state only — NO data fetching here.
 */

import { useState, useCallback } from "react";
import type {
  RibbonTabKey,
  CellRef,
  SelectionRange,
  EditorState,
  ViewMode,
} from "@/app/(editor)/sheets/[workbookId]/types";

// ── Ribbon tab ────────────────────────────────────────────────────────────

export function useRibbonTab() {
  const [activeTab, setActiveTab] = useState<RibbonTabKey>("home");

  const switchTab = useCallback((tab: RibbonTabKey) => {
    setActiveTab(tab);
  }, []);

  return { activeTab, switchTab };
}

// ── Active sheet ──────────────────────────────────────────────────────────

export function useActiveSheet(initialSheetId: number | null = null) {
  const [activeSheetId, setActiveSheetId] = useState<number | null>(
    initialSheetId,
  );

  const switchSheet = useCallback((id: number) => {
    setActiveSheetId(id);
  }, []);

  return { activeSheetId, setActiveSheetId, switchSheet };
}

// ── Cell selection ────────────────────────────────────────────────────────

const DEFAULT_SELECTION: SelectionRange = {
  anchor: { row: 1, col: 1 },
  focus: { row: 1, col: 1 },
};

export function useCellSelection(activeSheetId: number | null = null) {
  // Per-sheet selection memory — switching tabs restores each sheet's own
  // selection instead of carrying the previous sheet's coords across (Excel /
  // WPS parity). `null` key covers the transient "no sheet active yet" state
  // during initial load.
  const [perSheet, setPerSheet] = useState<Record<string, SelectionRange>>({});
  const key = activeSheetId == null ? "_none" : String(activeSheetId);
  const selection = perSheet[key] ?? DEFAULT_SELECTION;

  const selectCell = useCallback(
    (ref: CellRef) => {
      setPerSheet((prev) => ({ ...prev, [key]: { anchor: ref, focus: ref } }));
    },
    [key],
  );

  const extendSelection = useCallback(
    (ref: CellRef) => {
      setPerSheet((prev) => {
        const current = prev[key] ?? DEFAULT_SELECTION;
        return { ...prev, [key]: { anchor: current.anchor, focus: ref } };
      });
    },
    [key],
  );

  const setSelection = useCallback(
    (next: SelectionRange | ((prev: SelectionRange) => SelectionRange)) => {
      setPerSheet((prev) => {
        const current = prev[key] ?? DEFAULT_SELECTION;
        const resolved = typeof next === "function" ? next(current) : next;
        return { ...prev, [key]: resolved };
      });
    },
    [key],
  );

  return { selection, setSelection, selectCell, extendSelection };
}

// ── Edit mode ─────────────────────────────────────────────────────────────

export function useEditMode() {
  const [state, setState] = useState<EditorState>({
    editMode: "idle",
    editValue: "",
  });

  const enterEdit = useCallback((initialValue: string) => {
    setState({ editMode: "editing", editValue: initialValue });
  }, []);

  const exitEdit = useCallback(() => {
    setState({ editMode: "idle", editValue: "" });
  }, []);

  const setEditValue = useCallback((value: string) => {
    setState((prev) => ({ ...prev, editValue: value }));
  }, []);

  return { ...state, enterEdit, exitEdit, setEditValue };
}

// ── View mode (Normal / PageLayout / PageBreak) ───────────────────────────

export function useViewMode() {
  const [viewMode, setViewMode] = useState<ViewMode>("normal");
  return { viewMode, setViewMode };
}

// ── Zoom ─────────────────────────────────────────────────────────────────

export function useZoom(initial = 100) {
  const [zoom, setZoom] = useState<number>(initial);
  return { zoom, setZoom };
}

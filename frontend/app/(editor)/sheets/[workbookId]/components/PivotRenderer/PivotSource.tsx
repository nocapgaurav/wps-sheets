"use client";

/**
 * PivotSource — resolves the cells a PivotTable should aggregate, then renders
 * the PivotRenderer with them.
 *
 * A pivot's `source_sheet_id` names the sheet that holds its source data. It's
 * null for the common case (data on the same sheet as the pivot) and set when
 * the pivot was created on a *new* worksheet (WPS "New Worksheet" option) — the
 * pivot lives on one sheet while its data lives on another. When it points at a
 * sheet other than the one currently rendered, we fetch that foreign sheet's
 * cells so the pivot still aggregates the real data; otherwise we reuse the
 * active sheet's already-loaded cells.
 */

import { useCells } from "@/sheets/hooks/useCells";
import type { Cell } from "@/sheets/types/Cell";
import type { PivotTable } from "@/sheets/types/PivotTable";
import { PivotRenderer } from "./PivotRenderer";

interface PivotSourceProps {
  pivot: PivotTable;
  activeSheetId?: number | null;
  activeCells: Cell[];
  cellWidthMap: Map<number, number>;
  rowHeightMap: Map<number, number>;
  rowHeaderWidth?: number;
  colHeaderHeight?: number;
  displayIndex?: number;
  onActivate?: () => void;
}

export function PivotSource({
  pivot,
  activeSheetId,
  activeCells,
  ...rest
}: PivotSourceProps) {
  // Fetch only when the source genuinely lives on a different sheet.
  const srcSheetId = pivot.source_sheet_id;
  const isForeign = srcSheetId != null && srcSheetId !== activeSheetId;
  // The stored range can carry a "Merged!" prefix + "$" anchors
  // ("Merged!$A$2:$B$7"); the cells API only parses a bare "A2:B7", so strip
  // both before fetching — else the foreign fetch fails and the pivot renders
  // as an empty placeholder.
  const bareRange = pivot.source_range
    ? pivot.source_range.split("!").pop()!.replace(/\$/g, "")
    : null;
  const { cells: foreignCells } = useCells(
    isForeign ? srcSheetId : null,
    isForeign ? bareRange : null,
  );
  const sourceCells = isForeign ? foreignCells ?? [] : activeCells;
  return <PivotRenderer pivot={pivot} sourceCells={sourceCells} {...rest} />;
}

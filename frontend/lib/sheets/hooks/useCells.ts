"use client";

import useSWR, { useSWRConfig } from "swr";
import useSWRMutation from "swr/mutation";

import { fetcher, mutationFetcher } from "@/sheets/fetcher";
import type {
  CellBatchOut,
  CellBatchUpdate,
  CellBorderRequest,
  CellClearRequest,
  CellFormatOut,
  CellFormatRequest,
  CellMergeRequest,
  CellRangeOut,
  CellShiftRequest,
  CellSplitFillRequest,
  CellUnmergeRequest,
  ColumnDeleteRequest,
  ColumnInsertRequest,
  ColumnResizeRequest,
  LineMoveRequest,
  LineMoveResult,
  RowDeleteRequest,
  RowInsertRequest,
  RowResizeRequest,
} from "@/sheets/types/Cell";
import type { MergedRange } from "@/sheets/types/MergedRange";

const SHEETS_BASE = "/api/sheets/sheets";

// ── Cache key helper ──────────────────────────────────────────────────────
// Keys are scoped so different viewports don't share cache.
function cellsKey(sheetId: number, range: string): string {
  return `${SHEETS_BASE}/${sheetId}/cells?range=${encodeURIComponent(range)}`;
}

// ── Query ─────────────────────────────────────────────────────────────────

/** GET /api/sheets/sheets/{sheetId}/cells?range=A1:Z100 */
export function useCells(
  sheetId: number | null | undefined,
  range: string | null | undefined,
) {
  const url =
    sheetId != null && range != null && range !== ""
      ? cellsKey(sheetId, range)
      : null;
  const { data, error, isLoading, mutate } = useSWR<CellRangeOut>(
    url,
    fetcher,
    { revalidateOnFocus: false },
  );
  return {
    cells: data?.cells ?? [],
    merges: data?.merges ?? [],
    error,
    isLoading,
    refresh: mutate,
  };
}

// ── Cell mutations ────────────────────────────────────────────────────────

/** PATCH /api/sheets/sheets/{sheetId}/cells — bulk update */
export function usePatchCells(sheetId: number | null | undefined) {
  const { mutate } = useSWRConfig();
  const url = sheetId != null ? `${SHEETS_BASE}/${sheetId}/cells` : null;
  return useSWRMutation(
    url,
    (endpoint: string, { arg }: { arg: CellBatchUpdate }) =>
      mutationFetcher<CellBatchOut>(endpoint, {
        arg: { method: "PATCH", body: arg },
      }),
    {
      onSuccess: () => {
        // Invalidate all cell range keys for this sheet.
        mutate(
          (key: unknown) =>
            typeof key === "string" &&
            key.startsWith(`${SHEETS_BASE}/${sheetId}/cells`),
        );
      },
    },
  );
}

/** POST /api/sheets/sheets/{sheetId}/cells/clear */
export function useClearCells(sheetId: number | null | undefined) {
  const { mutate } = useSWRConfig();
  const url =
    sheetId != null ? `${SHEETS_BASE}/${sheetId}/cells/clear` : null;
  return useSWRMutation(
    url,
    (endpoint: string, { arg }: { arg: CellClearRequest }) =>
      mutationFetcher<{ cleared: number }>(endpoint, {
        arg: { method: "POST", body: arg },
      }),
    {
      onSuccess: () => {
        mutate(
          (key: unknown) =>
            typeof key === "string" &&
            key.startsWith(`${SHEETS_BASE}/${sheetId}/cells`),
        );
      },
    },
  );
}

/** POST /api/sheets/sheets/{sheetId}/cells/format */
export function useFormatCells(sheetId: number | null | undefined) {
  const { mutate } = useSWRConfig();
  const url =
    sheetId != null ? `${SHEETS_BASE}/${sheetId}/cells/format` : null;
  return useSWRMutation(
    url,
    (endpoint: string, { arg }: { arg: CellFormatRequest }) =>
      mutationFetcher<CellFormatOut>(endpoint, {
        arg: { method: "POST", body: arg },
      }),
    {
      onSuccess: () => {
        mutate(
          (key: unknown) =>
            typeof key === "string" &&
            key.startsWith(`${SHEETS_BASE}/${sheetId}/cells`),
        );
      },
    },
  );
}

/** POST /api/sheets/sheets/{sheetId}/cells/border — applies position-aware
 *  borders to a range in one request (one revalidation, no per-cell race). */
export function useApplyBorder(sheetId: number | null | undefined) {
  const { mutate } = useSWRConfig();
  const url =
    sheetId != null ? `${SHEETS_BASE}/${sheetId}/cells/border` : null;
  return useSWRMutation(
    url,
    (endpoint: string, { arg }: { arg: CellBorderRequest }) =>
      mutationFetcher<CellBatchOut>(endpoint, {
        arg: { method: "POST", body: arg },
      }),
    {
      onSuccess: () => {
        mutate(
          (key: unknown) =>
            typeof key === "string" &&
            key.startsWith(`${SHEETS_BASE}/${sheetId}/cells`),
        );
      },
    },
  );
}

/** POST /api/sheets/sheets/{sheetId}/cells/merge */
export function useMergeCells(sheetId: number | null | undefined) {
  const { mutate } = useSWRConfig();
  const url =
    sheetId != null ? `${SHEETS_BASE}/${sheetId}/cells/merge` : null;
  return useSWRMutation(
    url,
    (endpoint: string, { arg }: { arg: CellMergeRequest }) =>
      mutationFetcher<MergedRange[]>(endpoint, {
        arg: { method: "POST", body: arg },
      }),
    {
      onSuccess: () => {
        mutate(
          (key: unknown) =>
            typeof key === "string" &&
            key.startsWith(`${SHEETS_BASE}/${sheetId}/cells`),
        );
      },
    },
  );
}

/** POST /api/sheets/sheets/{sheetId}/cells/unmerge */
export function useUnmergeCells(sheetId: number | null | undefined) {
  const { mutate } = useSWRConfig();
  const url =
    sheetId != null ? `${SHEETS_BASE}/${sheetId}/cells/unmerge` : null;
  return useSWRMutation(
    url,
    (endpoint: string, { arg }: { arg: CellUnmergeRequest }) =>
      mutationFetcher<{ unmerged: number }>(endpoint, {
        arg: { method: "POST", body: arg },
      }),
    {
      onSuccess: () => {
        mutate(
          (key: unknown) =>
            typeof key === "string" &&
            key.startsWith(`${SHEETS_BASE}/${sheetId}/cells`),
        );
      },
    },
  );
}

/** POST /api/sheets/sheets/{sheetId}/cells/split-fill */
export function useSplitAndFill(sheetId: number | null | undefined) {
  const { mutate } = useSWRConfig();
  const url =
    sheetId != null ? `${SHEETS_BASE}/${sheetId}/cells/split-fill` : null;
  return useSWRMutation(
    url,
    (endpoint: string, { arg }: { arg: CellSplitFillRequest }) =>
      mutationFetcher<{ split: number; filled: number }>(endpoint, {
        arg: { method: "POST", body: arg },
      }),
    {
      onSuccess: () => {
        mutate(
          (key: unknown) =>
            typeof key === "string" &&
            key.startsWith(`${SHEETS_BASE}/${sheetId}/cells`),
        );
      },
    },
  );
}

// ── Row mutations ─────────────────────────────────────────────────────────

/** POST /api/sheets/sheets/{sheetId}/rows/insert */
export function useInsertRow(sheetId: number | null | undefined) {
  const { mutate } = useSWRConfig();
  const url =
    sheetId != null ? `${SHEETS_BASE}/${sheetId}/rows/insert` : null;
  return useSWRMutation(
    url,
    (endpoint: string, { arg }: { arg: RowInsertRequest }) =>
      mutationFetcher<{ inserted: number }>(endpoint, {
        arg: { method: "POST", body: arg },
      }),
    {
      onSuccess: () => {
        mutate(
          (key: unknown) =>
            typeof key === "string" &&
            key.startsWith(`${SHEETS_BASE}/${sheetId}/cells`),
        );
      },
    },
  );
}

/** POST /api/sheets/sheets/{sheetId}/rows/delete */
export function useDeleteRow(sheetId: number | null | undefined) {
  const { mutate } = useSWRConfig();
  const url =
    sheetId != null ? `${SHEETS_BASE}/${sheetId}/rows/delete` : null;
  return useSWRMutation(
    url,
    (endpoint: string, { arg }: { arg: RowDeleteRequest }) =>
      mutationFetcher<{ deleted: number }>(endpoint, {
        arg: { method: "POST", body: arg },
      }),
    {
      onSuccess: () => {
        mutate(
          (key: unknown) =>
            typeof key === "string" &&
            key.startsWith(`${SHEETS_BASE}/${sheetId}/cells`),
        );
      },
    },
  );
}

/** PATCH /api/sheets/sheets/{sheetId}/rows/resize */
export function useResizeRow(sheetId: number | null | undefined) {
  const { mutate } = useSWRConfig();
  const url =
    sheetId != null ? `${SHEETS_BASE}/${sheetId}/rows/resize` : null;
  return useSWRMutation(
    url,
    (endpoint: string, { arg }: { arg: RowResizeRequest }) =>
      mutationFetcher<{ resized: number }>(endpoint, {
        arg: { method: "PATCH", body: arg },
      }),
    {
      onSuccess: () => {
        mutate(
          (key: unknown) =>
            typeof key === "string" &&
            key.startsWith(`${SHEETS_BASE}/${sheetId}/cells`),
        );
      },
    },
  );
}

// ── Column mutations ──────────────────────────────────────────────────────

/** POST /api/sheets/sheets/{sheetId}/columns/insert */
export function useInsertColumn(sheetId: number | null | undefined) {
  const { mutate } = useSWRConfig();
  const url =
    sheetId != null ? `${SHEETS_BASE}/${sheetId}/columns/insert` : null;
  return useSWRMutation(
    url,
    (endpoint: string, { arg }: { arg: ColumnInsertRequest }) =>
      mutationFetcher<{ inserted: number }>(endpoint, {
        arg: { method: "POST", body: arg },
      }),
    {
      onSuccess: () => {
        mutate(
          (key: unknown) =>
            typeof key === "string" &&
            key.startsWith(`${SHEETS_BASE}/${sheetId}/cells`),
        );
      },
    },
  );
}

/** POST /api/sheets/sheets/{sheetId}/columns/move — drag-reorder columns. */
export function useMoveColumns(sheetId: number | null | undefined) {
  const { mutate } = useSWRConfig();
  const url = sheetId != null ? `${SHEETS_BASE}/${sheetId}/columns/move` : null;
  return useSWRMutation(
    url,
    (endpoint: string, { arg }: { arg: LineMoveRequest }) =>
      mutationFetcher<LineMoveResult>(endpoint, {
        arg: { method: "POST", body: arg },
      }),
    {
      onSuccess: () => {
        mutate(
          (key: unknown) =>
            typeof key === "string" &&
            key.startsWith(`${SHEETS_BASE}/${sheetId}/cells`),
        );
      },
    },
  );
}

/** POST /api/sheets/sheets/{sheetId}/rows/move — drag-reorder rows. */
export function useMoveRows(sheetId: number | null | undefined) {
  const { mutate } = useSWRConfig();
  const url = sheetId != null ? `${SHEETS_BASE}/${sheetId}/rows/move` : null;
  return useSWRMutation(
    url,
    (endpoint: string, { arg }: { arg: LineMoveRequest }) =>
      mutationFetcher<LineMoveResult>(endpoint, {
        arg: { method: "POST", body: arg },
      }),
    {
      onSuccess: () => {
        mutate(
          (key: unknown) =>
            typeof key === "string" &&
            key.startsWith(`${SHEETS_BASE}/${sheetId}/cells`),
        );
      },
    },
  );
}

/** POST /api/sheets/sheets/{sheetId}/columns/delete */
export function useDeleteColumn(sheetId: number | null | undefined) {
  const { mutate } = useSWRConfig();
  const url =
    sheetId != null ? `${SHEETS_BASE}/${sheetId}/columns/delete` : null;
  return useSWRMutation(
    url,
    (endpoint: string, { arg }: { arg: ColumnDeleteRequest }) =>
      mutationFetcher<{ deleted: number }>(endpoint, {
        arg: { method: "POST", body: arg },
      }),
    {
      onSuccess: () => {
        mutate(
          (key: unknown) =>
            typeof key === "string" &&
            key.startsWith(`${SHEETS_BASE}/${sheetId}/cells`),
        );
      },
    },
  );
}

/** PATCH /api/sheets/sheets/{sheetId}/columns/resize */
export function useResizeColumn(sheetId: number | null | undefined) {
  const { mutate } = useSWRConfig();
  const url =
    sheetId != null ? `${SHEETS_BASE}/${sheetId}/columns/resize` : null;
  return useSWRMutation(
    url,
    (endpoint: string, { arg }: { arg: ColumnResizeRequest }) =>
      mutationFetcher<{ resized: number }>(endpoint, {
        arg: { method: "PATCH", body: arg },
      }),
    {
      onSuccess: () => {
        mutate(
          (key: unknown) =>
            typeof key === "string" &&
            key.startsWith(`${SHEETS_BASE}/${sheetId}/cells`),
        );
      },
    },
  );
}

/** POST /api/sheets/sheets/{sheetId}/cells/shift — Insert/Delete cells over
 *  the SELECTED rectangle only (Shift Down/Right/Up/Left), not the whole
 *  row/column. */
export function useShiftCells(sheetId: number | null | undefined) {
  const { mutate } = useSWRConfig();
  const url = sheetId != null ? `${SHEETS_BASE}/${sheetId}/cells/shift` : null;
  return useSWRMutation(
    url,
    (endpoint: string, { arg }: { arg: CellShiftRequest }) =>
      mutationFetcher<{ operation: string; rows: number; cols: number }>(
        endpoint,
        { arg: { method: "POST", body: arg } },
      ),
    {
      onSuccess: () => {
        mutate(
          (key: unknown) =>
            typeof key === "string" &&
            key.startsWith(`${SHEETS_BASE}/${sheetId}/cells`),
        );
      },
    },
  );
}

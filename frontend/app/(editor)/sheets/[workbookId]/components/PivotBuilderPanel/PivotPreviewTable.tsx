"use client";

// Sub-component of PivotBuilderPanel — renders a live preview pivot table
// from source data + current config. Capped at 5 rows × 5 cols for perf.

import { useMemo } from "react";
import type { Cell } from "@/sheets/types/Cell";
import type {
  PivotRowConfig,
  PivotColConfig,
  PivotValueConfig,
  PivotFilterConfig,
} from "@/sheets/types/PivotTable";
import { computePivot, deriveHeaderRow } from "@/sheets/utils/computePivot";

const PREVIEW_ROW_CAP = 5;
const PREVIEW_COL_CAP = 5;

interface PivotPreviewTableProps {
  sourceCells: Cell[];
  rows: PivotRowConfig[];
  cols: PivotColConfig[];
  values: PivotValueConfig[];
  filters: PivotFilterConfig[];
  showGrandTotalRows: boolean;
  showGrandTotalCols: boolean;
}

function fmtNum(n: number): string {
  if (!Number.isFinite(n)) return "0";
  if (Number.isInteger(n)) return n.toLocaleString();
  return n.toLocaleString(undefined, { maximumFractionDigits: 2 });
}

export function PivotPreviewTable({
  sourceCells,
  rows,
  cols,
  values,
  filters,
  showGrandTotalRows,
  showGrandTotalCols,
}: PivotPreviewTableProps) {
  const headerRow = useMemo(
    () => deriveHeaderRow(sourceCells),
    [sourceCells],
  );

  const result = useMemo(
    () =>
      computePivot(sourceCells, headerRow, { rows, cols, values, filters }),
    [sourceCells, headerRow, rows, cols, values, filters],
  );

  if (!values.length) {
    return (
      <div className="flex items-center justify-center h-full text-xs text-gray-400">
        Drag at least one field to Values to see a preview.
      </div>
    );
  }

  if (!result.rowLabels.length) {
    return (
      <div className="flex items-center justify-center h-full text-xs text-gray-400">
        No data to preview with the current configuration.
      </div>
    );
  }

  const previewRows = result.rowLabels.slice(0, PREVIEW_ROW_CAP);
  const previewCols = result.colLabels.slice(0, PREVIEW_COL_CAP);
  const hasMoreRows = result.rowLabels.length > PREVIEW_ROW_CAP;
  const hasMoreCols = result.colLabels.length > PREVIEW_COL_CAP;

  return (
    <div className="overflow-auto w-full h-full">
      <table className="border-collapse text-[11px] font-sans min-w-max">
        <thead>
          <tr>
            {/* Row field header */}
            <th className="bg-[#4472c4] text-white font-semibold px-2 py-1 text-left border border-[#8faadc] min-w-[80px]">
              {rows[0]?.field ?? ""}
            </th>
            {/* Col labels */}
            {previewCols.map((cl) => (
              <th
                key={cl}
                className="bg-[#4472c4] text-white font-semibold px-2 py-1 text-right border border-[#8faadc] min-w-[70px]"
              >
                {cl}
              </th>
            ))}
            {hasMoreCols && (
              <th className="bg-[#4472c4] text-white font-semibold px-2 py-1 text-right border border-[#8faadc]">
                ...
              </th>
            )}
            {/* Grand total col header */}
            {showGrandTotalCols && (
              <th className="bg-[#4472c4] text-white font-semibold px-2 py-1 text-right border border-[#8faadc]">
                Grand Total
              </th>
            )}
          </tr>
        </thead>
        <tbody>
          {previewRows.map((rl, ri) => (
            <tr
              key={rl}
              className={ri % 2 === 0 ? "bg-[#d6dce5]" : "bg-white"}
            >
              <td className="px-2 py-0.5 text-left font-medium border border-[#8faadc]">
                {rl}
              </td>
              {previewCols.map((cl, ci) => (
                <td
                  key={cl}
                  className="px-2 py-0.5 text-right border border-[#8faadc]"
                >
                  {fmtNum(result.data[ri]?.[ci] ?? 0)}
                </td>
              ))}
              {hasMoreCols && (
                <td className="px-2 py-0.5 text-right border border-[#8faadc] text-gray-400">
                  ...
                </td>
              )}
              {showGrandTotalCols && (
                <td className="px-2 py-0.5 text-right font-semibold border border-[#8faadc] bg-black/[0.03]">
                  {fmtNum(result.rowTotals[ri] ?? 0)}
                </td>
              )}
            </tr>
          ))}
          {hasMoreRows && (
            <tr>
              <td
                colSpan={previewCols.length + 1 + (showGrandTotalCols ? 1 : 0) + (hasMoreCols ? 1 : 0)}
                className="px-2 py-0.5 text-center text-gray-400 border border-[#8faadc] italic"
              >
                ...{result.rowLabels.length - PREVIEW_ROW_CAP} more rows
              </td>
            </tr>
          )}
          {/* Grand total row */}
          {showGrandTotalRows && (
            <tr className="bg-[#d6dce5] font-semibold border-t-2 border-[#8faadc]">
              <td className="px-2 py-0.5 text-left border border-[#8faadc]">
                Grand Total
              </td>
              {previewCols.map((_, ci) => (
                <td
                  key={ci}
                  className="px-2 py-0.5 text-right border border-[#8faadc]"
                >
                  {fmtNum(result.colTotals[ci] ?? 0)}
                </td>
              ))}
              {hasMoreCols && (
                <td className="px-2 py-0.5 text-right border border-[#8faadc] text-gray-400">
                  ...
                </td>
              )}
              {showGrandTotalCols && (
                <td className="px-2 py-0.5 text-right border border-[#8faadc]">
                  {fmtNum(result.grandTotal)}
                </td>
              )}
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );
}

/**
 * TypeScript types mirroring the MergedRange Pydantic schemas.
 *
 * MergedRange → full resource returned by merge endpoints
 *               and embedded in CellRangeOut.merges.
 */

export interface MergedRange {
  id: number;
  sheet_id: number;
  top_row: number;
  left_col: number;
  bottom_row: number;
  right_col: number;
}

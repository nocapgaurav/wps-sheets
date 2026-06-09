/**
 * TypeScript types mirroring the SymbolInsertHistory Pydantic schemas.
 *
 * SymbolInsertHistory       → full resource (GET + write responses)
 * SymbolInsertHistoryCreate → POST /api/sheets/symbol-history request body
 * SymbolInsertHistoryList   → paginated list { items, total, page }
 */

export interface SymbolInsertHistory {
  id: number;
  user_id: number;
  codepoint: string;
  font_family: string;
  used_at: string;
  use_count: number;
}

export interface SymbolInsertHistoryCreate {
  codepoint: string;
  font_family?: string;
}

export interface SymbolInsertHistoryList {
  items: SymbolInsertHistory[];
  total: number;
  page: number;
}

/**
 * TypeScript types mirroring the Comment Pydantic schemas.
 *
 * Comment       → full resource (GET + write responses)
 * CommentCreate → POST /api/sheets/sheets/{id}/comments
 * CommentUpdate → PATCH /api/sheets/comments/{id}
 * CommentList   → paginated list { items, total, page }
 */

export interface Comment {
  id: number;
  workbook_id: number;
  sheet_id: number;
  user_id: number;
  row_start: number;
  col_start: number;
  row_end: number | null;
  col_end: number | null;
  cell_ref: string;
  content: string | null;
  is_resolved: boolean;
  color: string | null;
  parent_comment_id: number | null;
  created_at: string;
  updated_at: string;
}

export interface CommentCreate {
  row_start: number;
  col_start: number;
  row_end?: number | null;
  col_end?: number | null;
  content: string;
  parent_comment_id?: number | null;
}

export interface CommentUpdate {
  content?: string | null;
  is_resolved?: boolean | null;
  color?: string | null;
}

export interface CommentList {
  items: Comment[];
  total: number;
  page: number;
}

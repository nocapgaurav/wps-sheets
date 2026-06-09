"""HTTP-agnostic CRUD for Comment.

Routers translate domain exceptions (NotFoundError, ValueError) into HTTP
status codes; the service deals purely in domain types.
"""

from __future__ import annotations

from sqlalchemy.orm import Session

from app.common.config import settings
from app.common.exceptions import NotFoundError
from app.sheets.models.comment import Comment
from app.sheets.models.sheet import Sheet
from app.sheets.schemas.comment import (
    CommentCreate,
    CommentList,
    CommentOut,
    CommentUpdate,
)

# The signed-in user for this clone. Mirrors the launcher's wps_service identity
# (Kushal Talati) and the sheets seed's OWNER_USER_ID — duplicated here because
# the sheets silo must not import from launcher.
CURRENT_USER_ID = 747887098


def _current_user_id() -> int:
    """Resolve the acting user. Honours `settings.current_user_id` if the shared
    config ever defines it; otherwise falls back to this silo's known signed-in
    user (NOT 1 — that placeholder mis-attributed every write)."""
    return getattr(settings, "current_user_id", CURRENT_USER_ID)


def _col_to_letter(col_1based: int) -> str:
    """1 → 'A', 26 → 'Z', 27 → 'AA', ..."""
    if col_1based < 1:
        return ""
    out = ""
    n = col_1based
    while n > 0:
        rem = (n - 1) % 26
        out = chr(ord("A") + rem) + out
        n = (n - 1) // 26
    return out


def _cell_ref(row: int, col: int, row_end: int | None, col_end: int | None) -> str:
    start = f"{_col_to_letter(col)}{row}"
    if row_end is None or col_end is None or (row_end == row and col_end == col):
        return start
    end = f"{_col_to_letter(col_end)}{row_end}"
    return f"{start}:{end}"


def _assert_sheet(db: Session, sheet_id: int) -> Sheet:
    sheet = db.get(Sheet, sheet_id)
    if sheet is None:
        raise NotFoundError(f"Sheet {sheet_id} not found")
    return sheet


def _to_out(comment: Comment) -> CommentOut:
    """Serialize a Comment row into CommentOut, computing cell_ref on read
    (the column isn't stored — matches the repo's compute-derived-on-read
    convention used by Cell, PageSetup, etc.)."""
    return CommentOut(
        id=comment.id,
        workbook_id=comment.workbook_id,
        sheet_id=comment.sheet_id,
        user_id=comment.user_id,
        row_start=comment.row_start,
        col_start=comment.col_start,
        row_end=comment.row_end,
        col_end=comment.col_end,
        cell_ref=_cell_ref(
            comment.row_start, comment.col_start, comment.row_end, comment.col_end
        ),
        content=comment.content,
        is_resolved=comment.is_resolved,
        color=comment.color,
        parent_comment_id=comment.parent_comment_id,
        created_at=comment.created_at,
        updated_at=comment.updated_at,
    )


def list_comments(db: Session, sheet_id: int) -> CommentList:
    _assert_sheet(db, sheet_id)
    rows = (
        db.query(Comment)
        .filter(Comment.sheet_id == sheet_id)
        .order_by(Comment.created_at.asc())
        .all()
    )
    items = [_to_out(r) for r in rows]
    return CommentList(items=items, total=len(items), page=1)


def list_comments_by_workbook(db: Session, workbook_id: int) -> CommentList:
    """All comments across every sheet in the workbook (the sidebar's
    "All Sheets" scope)."""
    rows = (
        db.query(Comment)
        .filter(Comment.workbook_id == workbook_id)
        .order_by(Comment.created_at.asc())
        .all()
    )
    items = [_to_out(r) for r in rows]
    return CommentList(items=items, total=len(items), page=1)


def create_comment(
    db: Session, sheet_id: int, payload: CommentCreate
) -> CommentOut:
    sheet = _assert_sheet(db, sheet_id)
    comment = Comment(
        workbook_id=sheet.workbook_id,
        sheet_id=sheet_id,
        user_id=_current_user_id(),
        row_start=payload.row_start,
        col_start=payload.col_start,
        row_end=payload.row_end,
        col_end=payload.col_end,
        content=payload.content,
        is_resolved=False,
        parent_comment_id=payload.parent_comment_id,
    )
    db.add(comment)
    db.commit()
    db.refresh(comment)
    return _to_out(comment)


def update_comment(
    db: Session, comment_id: int, payload: CommentUpdate
) -> CommentOut:
    comment = db.get(Comment, comment_id)
    if comment is None:
        raise NotFoundError(f"Comment {comment_id} not found")
    if payload.content is not None:
        comment.content = payload.content
    if payload.is_resolved is not None:
        comment.is_resolved = payload.is_resolved
    if payload.color is not None:
        comment.color = payload.color
    db.commit()
    db.refresh(comment)
    return _to_out(comment)


def delete_comment(db: Session, comment_id: int) -> None:
    comment = db.get(Comment, comment_id)
    if comment is None:
        raise NotFoundError(f"Comment {comment_id} not found")
    db.delete(comment)
    db.commit()

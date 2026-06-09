"""Thin router for cell-anchored comments.

Endpoints (all under /api/sheets/):
  GET    /sheets/{sheet_id}/comments          -> list
  POST   /sheets/{sheet_id}/comments          -> create
  PATCH  /comments/{comment_id}               -> update (content / is_resolved)
  DELETE /comments/{comment_id}               -> delete
"""

from __future__ import annotations

from fastapi import APIRouter, Depends, HTTPException, Response, status
from sqlalchemy.orm import Session

from app.common.exceptions import NotFoundError
from app.launcher.api.deps import get_db
from app.sheets.schemas.comment import (
    CommentCreate,
    CommentList,
    CommentOut,
    CommentUpdate,
)
from app.sheets.services import comment_service

# Sheet-scoped routes (list + create)
sheet_comments_router = APIRouter(
    prefix="/sheets/sheets", tags=["comments"]
)

# Standalone-comment routes (update + delete)
comments_router = APIRouter(prefix="/sheets/comments", tags=["comments"])

# Workbook-scoped listing (sidebar "All Sheets" scope)
workbook_comments_router = APIRouter(
    prefix="/sheets/workbooks", tags=["comments"]
)


@sheet_comments_router.get(
    "/{sheet_id}/comments", response_model=CommentList
)
def list_comments(sheet_id: int, db: Session = Depends(get_db)) -> CommentList:
    try:
        return comment_service.list_comments(db, sheet_id)
    except NotFoundError as exc:
        raise HTTPException(status_code=404, detail=str(exc))


@workbook_comments_router.get(
    "/{workbook_id}/comments", response_model=CommentList
)
def list_workbook_comments(
    workbook_id: int, db: Session = Depends(get_db)
) -> CommentList:
    return comment_service.list_comments_by_workbook(db, workbook_id)


@sheet_comments_router.post(
    "/{sheet_id}/comments", response_model=CommentOut, status_code=201
)
def create_comment(
    sheet_id: int,
    payload: CommentCreate,
    db: Session = Depends(get_db),
) -> CommentOut:
    try:
        return comment_service.create_comment(db, sheet_id, payload)
    except NotFoundError as exc:
        raise HTTPException(status_code=404, detail=str(exc))
    except ValueError as exc:
        raise HTTPException(status_code=422, detail=str(exc))


@comments_router.patch("/{comment_id}", response_model=CommentOut)
def update_comment(
    comment_id: int,
    payload: CommentUpdate,
    db: Session = Depends(get_db),
) -> CommentOut:
    try:
        return comment_service.update_comment(db, comment_id, payload)
    except NotFoundError as exc:
        raise HTTPException(status_code=404, detail=str(exc))


@comments_router.delete(
    "/{comment_id}", status_code=status.HTTP_204_NO_CONTENT, response_class=Response
)
def delete_comment(comment_id: int, db: Session = Depends(get_db)) -> Response:
    try:
        comment_service.delete_comment(db, comment_id)
    except NotFoundError as exc:
        raise HTTPException(status_code=404, detail=str(exc))
    return Response(status_code=status.HTTP_204_NO_CONTENT)

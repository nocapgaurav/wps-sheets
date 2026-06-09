"""LLD demo route — thin handler delegating all DB work to the service layer."""
from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.launcher.api.deps import get_db
from app.launcher.services import lld_test_service

router = APIRouter(prefix="/lld-test")


@router.get("/")
async def lld_test_handler(db: Session = Depends(get_db)) -> dict:
    return lld_test_service.perform_test_operations(db)

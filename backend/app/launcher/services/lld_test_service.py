"""Service layer for the lld-test demo route.

All DB interactions live here, keeping the router thin (Rule B1 compliant).
"""
from sqlalchemy.orm import Session


def perform_test_operations(db: Session) -> dict:
    """Placeholder demonstrating that DB work belongs in the service layer."""
    # Real implementations would call db.add / db.commit / db.query here.
    # This stub exists only to demonstrate the correct LLD pattern.
    return {"ok": True}

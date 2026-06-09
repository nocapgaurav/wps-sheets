"""Shared helpers for the writer.* model package."""

from __future__ import annotations

from datetime import datetime, timezone


def utcnow() -> datetime:
    """Naive UTC timestamp (matches existing rl_wps `files` table convention)."""
    return datetime.now(timezone.utc).replace(tzinfo=None)

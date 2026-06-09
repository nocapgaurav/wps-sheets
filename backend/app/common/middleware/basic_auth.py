"""Basic auth middleware — re-exported from app.launcher.middleware.basic_auth."""

from app.launcher.middleware.basic_auth import basic_auth_middleware  # noqa: F401

__all__ = ["basic_auth_middleware"]

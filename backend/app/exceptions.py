"""Domain exceptions for the WPS backend.

Services raise these; routers translate to HTTP status codes.
No FastAPI imports allowed in this file.
"""

from __future__ import annotations


class NotFoundError(Exception):
    """Raised when a requested resource does not exist."""

    def __init__(self, resource: str, resource_id: int | str) -> None:
        super().__init__(f"{resource} {resource_id!r} not found.")
        self.resource = resource
        self.resource_id = resource_id


class PermissionDeniedError(Exception):
    """Raised when the caller lacks permission to act on a resource."""

    def __init__(self, message: str = "Permission denied.") -> None:
        super().__init__(message)


class ConflictError(Exception):
    """Raised when a write would violate a uniqueness constraint."""

    def __init__(self, message: str) -> None:
        super().__init__(message)

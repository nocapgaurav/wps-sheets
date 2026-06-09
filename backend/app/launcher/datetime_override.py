"""Monkey-patch datetime.utcnow() to return a configurable frozen date.

Import and call ``apply_datetime_override()`` once at app startup,
**before** any route modules are imported. When *current_date_iso* is
non-empty, every subsequent ``from datetime import datetime`` will
receive a subclass whose ``utcnow()`` returns the frozen timestamp.
"""

from __future__ import annotations

import datetime as _dt_module


def apply_datetime_override(current_date_iso: str) -> None:
    """Replace ``datetime.datetime`` with a subclass that freezes ``utcnow()``.

    Must be called **before** other application modules import ``datetime``.

    Args:
        current_date_iso: ISO 8601 string, e.g. ``"2025-09-15T00:00:00Z"``.
                          Empty string means "do nothing, use real time".
    """
    if not current_date_iso:
        return

    # Normalise timezone suffix so fromisoformat can parse it
    clean = current_date_iso.replace("Z", "+00:00")
    parsed = _dt_module.datetime.fromisoformat(clean)
    # When the input carries an offset (e.g. "...T00:00:00-05:00"), convert to
    # UTC FIRST and only then strip tzinfo — otherwise we'd silently drop the
    # offset and the frozen value would be hours off from real UTC, which the
    # FrozenDatetime.now(timezone.utc) path below assumes is naive UTC.
    if parsed.tzinfo is not None:
        parsed = parsed.astimezone(_dt_module.timezone.utc).replace(tzinfo=None)
    frozen = parsed

    class FrozenDatetime(_dt_module.datetime):
        """datetime subclass that returns a frozen value from utcnow()/now()."""

        @classmethod  # type: ignore[override]
        def utcnow(cls) -> _dt_module.datetime:
            return frozen

        # Modern call sites use ``datetime.now(timezone.utc)`` (since ``utcnow``
        # is deprecated in 3.12+). Override ``now`` too so those paths also see
        # the frozen instant — otherwise SQLAlchemy ``default=_utcnow`` helpers
        # that reach for ``datetime.now(timezone.utc)`` end up using real wall
        # clock and drift past the frontend's frozen ``Date.now()``.
        @classmethod  # type: ignore[override]
        def now(cls, tz=None):  # type: ignore[override]
            if tz is None:
                # ``datetime.now(None)`` returns local naive time. We treat the
                # frozen value as a wall-clock instant and return it as-is.
                return frozen
            # ``frozen`` is naive UTC. Re-attach UTC, then convert to the
            # caller-requested tz so e.g. ``now(timezone.utc)`` returns an aware
            # UTC datetime equal to the frozen value.
            aware_utc = frozen.replace(tzinfo=_dt_module.timezone.utc)
            return aware_utc.astimezone(tz)

    # Replace the datetime class on the module.
    # Any subsequent ``from datetime import datetime`` gets FrozenDatetime.
    _dt_module.datetime = FrozenDatetime  # type: ignore[misc]

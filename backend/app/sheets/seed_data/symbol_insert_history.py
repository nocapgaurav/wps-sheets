"""Seed data for SymbolInsertHistory — per-user recently-used symbols cache.

Covers all UI states the Insert → Symbol dialog needs:
  - Populated: 7 rows representing commonly-inserted symbols
  - Most-used: "→" (U+2192) with use_count=22 appears at top of use-count sort
  - Least-used: "α" (U+03B1) with use_count=1 — bottom of use-count sort
  - Two font families: "Arial" (5 rows) and "Cambria Math" (2 rows) — exercises
    font-family grouping/filtering in the dialog
  - Staggered used_at timestamps (hours apart within the past week) so that
    ORDER BY used_at DESC returns a stable, meaningful order

user_id = 1 — matches the seeded user (same convention as LocalFileEmbed
uses created_by_user_id=1).

Each dict carries:
  user_id     : int   — always 1 (seeded user)
  codepoint   : str   — Unicode codepoint string, e.g. "U+00A9"
  character   : str   — the actual Unicode character, e.g. "©"
  font_family : str   — font family name
  use_count   : int   — cumulative insertion count
  hours_ago   : int   — how many hours before utcnow() to set used_at
"""

from __future__ import annotations

# ---------------------------------------------------------------------------
# SEED_SYMBOL_INSERT_HISTORY — list[dict]
# ---------------------------------------------------------------------------
SEED_SYMBOL_INSERT_HISTORY: list[dict] = [
    # Most-used symbol — top of use_count sort; used 5 h ago
    {
        "user_id": 1,
        "codepoint": "U+2192",
        "character": "→",
        "font_family": "Arial",
        "use_count": 22,
        "hours_ago": 5,
    },
    # Copyright — second most used; used 12 h ago
    {
        "user_id": 1,
        "codepoint": "U+00A9",
        "character": "©",
        "font_family": "Arial",
        "use_count": 15,
        "hours_ago": 12,
    },
    # Trademark — third; used 24 h ago (yesterday boundary)
    {
        "user_id": 1,
        "codepoint": "U+2122",
        "character": "™",
        "font_family": "Arial",
        "use_count": 12,
        "hours_ago": 24,
    },
    # Registered mark — used 48 h ago (2 days ago)
    {
        "user_id": 1,
        "codepoint": "U+00AE",
        "character": "®",
        "font_family": "Arial",
        "use_count": 8,
        "hours_ago": 48,
    },
    # Greater-than-or-equal-to (math) — Cambria Math font; used 72 h ago
    {
        "user_id": 1,
        "codepoint": "U+2265",
        "character": "≥",
        "font_family": "Cambria Math",
        "use_count": 4,
        "hours_ago": 72,
    },
    # Euro sign — used 120 h ago (5 days ago)
    {
        "user_id": 1,
        "codepoint": "U+20AC",
        "character": "€",
        "font_family": "Arial",
        "use_count": 3,
        "hours_ago": 120,
    },
    # Alpha (Greek) — least-used; Cambria Math; used 168 h ago (7 days ago boundary)
    {
        "user_id": 1,
        "codepoint": "U+03B1",
        "character": "α",
        "font_family": "Cambria Math",
        "use_count": 1,
        "hours_ago": 168,
    },
]

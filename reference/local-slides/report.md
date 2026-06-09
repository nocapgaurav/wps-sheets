# Discovery: local-slides

- **Source:** http://localhost:3000/slides
- **Final URL:** http://localhost:3000/slides
- **Title:** WPS 365
- **Captured:** 2026-05-25T09:59:08.220Z
- **Headed:** false

## Counts
- documents: 1
- xhr/fetch (non-3rd-party): 3
- ↳ same-origin (localhost): 3
- images: 0
- fonts: 0
- font families seen: 2
- distinct foreground colors: 7
- distinct background colors: 7

## Same-origin API endpoints (top 40 — basis for spec.yaml)
- `GET http://localhost:3000/api/docssvr/api/v1/user/menus` → 200
- `GET http://localhost:3000/api/v3/userinfo` → 200
- `GET http://localhost:3000/api/slides/files?count=50&offset=0` → 200

## Other (cross-origin) API endpoints (top 20)
_(none)_

## 🚫 Anti-hardcoding wiring checklist

Every list/collection that the reference fetches at runtime MUST be served by
a real backend endpoint (DB-backed) and consumed via SWR in the clone — NEVER
inlined as static JSX/seed JSON.

The following GET endpoints returned a JSON array — each needs:
1. A SQLAlchemy model + Alembic migration in `backend/app/models/`
2. A repository (`backend/app/repositories/`) + service (`backend/app/services/`)
3. A FastAPI route under `/api/` (path mirrors the reference 1:1)
4. A typed SWR hook in `frontend/lib/hooks/` (no inline `fetch` in components)
5. Seed data so the page renders the same content as the reference shot

- [ ] `GET http://localhost:3000/api/docssvr/api/v1/user/menus`
- [ ] `GET http://localhost:3000/api/slides/files?count=50&offset=0`

## Font families (first 10)
- Manrope, Poppins, "Noto Sans", "Segoe UI", Avenir, Helvetica, Arial, sans-serif
- -apple-system, "system-ui", "Segoe UI", Roboto, "Helvetica Neue", Arial, "Noto Sans", sans-serif, "Apple Color Emoji", "Segoe UI Emoji", "Segoe UI Symbol", "Noto Color Emoji"

## Files
- `screenshots/local-slides-{full,viewport}-{1440,1280,768,375}.png` — full + viewport PNGs (page-name prefixed)
- `dom.html` — rendered HTML
- `styles.css` — consolidated stylesheets
- `network.json` — full request/response log
- `network.api.json` — filtered: only non-third-party XHR/fetch (start here)
- `assets.json` — image/font/media catalog
- `metadata.json` — title, meta tags, OG, font + color samples

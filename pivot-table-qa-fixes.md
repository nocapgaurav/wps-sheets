# Pivot Table QA — Fix Triage

Date: 2026-06-03
Source report: `pivot-table-qa-report.md` (112 findings)

## Key finding that reframes the report

The **live rendered pivot** uses `frontend/lib/sheets/utils/computePivotModel.ts`
(a full multi-field engine) via `PivotRenderer.tsx` + `PivotFieldDropdown`. The
legacy `computePivot.ts` is only used by the **builder-dialog preview**
(`PivotBuilderPanel`/`PivotPreviewTable`).

A large fraction of the report's "Actual" statements describe the *legacy*
`computePivot.ts` (single `config.rows[0]`/`cols[0]`/`values[0]`, totals from
re-aggregated cells, missing show_as, etc.). Those behaviours are **not** what
the live engine does. This was verified empirically, not by code-reading alone —
see `computePivotModel.qa.test.ts` (7 tests):

- Nested `Region > Category` rows render group headers + leaves ✓
- Grand totals computed from **raw records**: sum=375, count=4, avg=93.75 ✓
- `counta` counts non-empty ✓
- `median` / `stdev` were silently falling back to **sum** ✗ → **real bug, fixed**

## ✅ Fixed this session

### Frontend engine (`computePivotModel.ts`, `computePivot.ts`)
- **PT-024** (and the live `stdev`/`stdevp` breakage behind PT-036/037): the
  Fields panel emits `summarize_by` as `sumtype.toLowerCase()` → `median`,
  `stdev`, `stdevp`. The engine's `AGGS` only had `std_dev`/`std_devp` and no
  `median`, so all three silently resolved to **sum**. Added `median`, `stdev`,
  `stdevp` (underscored aliases kept for legacy configs) + `aggLabel` entries.
- **PT-032** (percent strings): `toNum`/`parseNum` now coerce a trailing `%`
  (`"5%"` → `0.05`) to match this app's formula `toNumber` / `=SUM`.

### Backend (`schemas/pivot_table.py`, `api/pivot_tables.py`)
All verified with an inline ValidationError harness (every case passed):
- **PT-001/002/003/005** — `source_range` A1 validator rejects `A0:S37`,
  `A1:S0`, `0:10`, `hello`; accepts `A1:S37`, `A:S`, `Sheet1!A1:B2`.
- **PT-010** — `anchor_row`/`anchor_col` now capped (`le=1048576`/`le=16384`).
- **PT-050/093/094/095/096/099** — `rows/cols/values/filters_json` are now
  parsed + validated against the typed sub-shapes (reject invalid JSON, non-array,
  missing `field`, bad `sort`, bad `summarize_by`, non-array `include_values`).
- **PT-100/101/102** — PATCH explicit `null` on `source_range`/`*_json`/`layout`
  is rejected; omitted fields still pass (partial update preserved).
- **PT-103/104** — `page_size` capped (`ge=1, le=1000`), `page` `ge=1`.
- **PT-105** — router `HTTPException`s now chain `from exc`.
- Reconciled the aggregation vocabulary across all four layers (UI →
  host.toLowerCase() → engine `AGGS` → backend `Literal`) so the values the UI
  writes (`counta/countunique/median/stdev/stdevp`) validate instead of 422-ing.

## 🟡 Stale — already correct in the live path (evidence: code + passing tests)

These describe the legacy engine/preview/legacy filter component, not the live
`computePivotModel` + `PivotRenderer` + `PivotFieldDropdown`:

- Multi-field: **PT-017, PT-018, PT-019, PT-020, PT-088** (nested rows/cols,
  multiple measures, reorder) — handled by `walk()`/`buildHeader()`/`measures[]`.
- Totals from raw records: **PT-044, PT-045, PT-046, PT-047, PT-048** — `cellValue()`
  aggregates raw records for every cell incl. totals.
- Show Values As: **PT-038, PT-039, PT-040, PT-043** — `displayCell()` implements
  `percent_of_total/row/col` + `index`.
- Aggregation: **PT-022, PT-023** (`counta`/`countunique`) — handled in `aggregate()`.
- Blanks/text excluded: **PT-025, PT-028, PT-033, PT-036, PT-037** — `null` raws
  excluded in `cellValue()`, non-numeric filtered via `toNum` NaN guard.
- Display settings: **PT-066, PT-067, PT-068** (layout), **PT-069** (theme),
  **PT-070, PT-071** (subtotals), **PT-074** (repeat labels), **PT-075** (blank row),
  **PT-076** (expand/collapse), **PT-077, PT-078** (empty/error text),
  **PT-079** (autofit) — all wired in `computePivotModel`/`PivotRenderer`.
- Filters/renderer: **PT-051, PT-052** (`(blank)` selectable via `getPivotRowItems`),
  **PT-058** (report-filter area rendered), **PT-059** (header caret → dropdown),
  **PT-086** (numeric label sort via `cmpLabel`).

## ⛔ Won't fix — reference parity (intentional)

This is a 1:1 clone. The app's own `=SUM` (`formula/types.ts:toNumber`) does **not**
coerce comma/currency/parenthesised text — only `%`. Making the pivot lenient
would *diverge* from the reference and from `=SUM`:

- **PT-027, PT-029, PT-030, PT-031, PT-034, PT-035, PT-055, PT-091, PT-092**
  (`"1,250"`, `"$1800"`, `"(1200)"` treated as non-numeric — same as `=SUM`).

## 🔭 Deferred — real but larger feature work / lower severity (not in this batch)

- Show-As needing a base field/UI: **PT-041, PT-042** (`difference_from`,
  `running_total`).
- Sorting niceties: **PT-084** (manual/`none` preserve source order),
  **PT-085** (chronological date sort), **PT-057** (numeric filter-picker order).
- Field identity / duplicate headers (needs stable instance id across panel +
  engine): **PT-014, PT-015, PT-021, PT-089**.
- Display toggles not consumed by renderer: **PT-072, PT-073** (row/col header
  visibility), **PT-080, PT-081**.
- Placement / collision / overlay: **PT-006, PT-007, PT-008, PT-009, PT-107, PT-108**.
- Creation & lifecycle UX: **PT-011, PT-012**, refresh **PT-060, PT-061**,
  source edit **PT-062, PT-063**, calc field **PT-064**, slicer **PT-065**,
  naming/rename **PT-109, PT-110**, delete confirm/undo **PT-111, PT-112**.
- Legacy builder/preview path: **PT-013, PT-016, PT-049, PT-082, PT-083**,
  field detection **PT-026, PT-090**.
- Missing-source-field validation (needs source columns at schema time, renderer
  already degrades gracefully): **PT-097, PT-098**.
- Filter UX: **PT-053, PT-054, PT-056**.

## Test artifacts / verification
- `frontend/lib/sheets/utils/computePivotModel.qa.test.ts` — 8 tests (engine):
  nested rows, raw-record totals (sum/count/avg), counta, countunique, median, stdev.
- Backend validators verified via inline `ValidationError` harness (reject cases)
  AND against the **exact** serialized payloads the host emits (accept cases).
- True **E2E against the running backend**: real CREATE (median payload) → 201;
  PATCH legacy `"asc"` + `stdev`/`percent_of_total` → 200; PATCH `rows_json:null`
  → 422; CREATE `A0:S37` → 422; `page_size=1000000` → 422; DELETE → 200.
- `backend/app/sheets/seed_data/sheets_entities.py` — normalized seed `"asc"` →
  `"ascending"`; backend `PivotSortMode` also accepts `"asc"/"desc"` as legacy
  aliases so a PATCH of any older row never 422s.

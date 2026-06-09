# Conditional Formatting QA Report

Date: 2026-06-02

Scope: Sheets conditional formatting creation UI, manage dialog, API persistence, rule evaluator, and grid rendering. This pass used code review plus permutation-based test design against one shared dataset. The strongest findings are code-confirmed from the current implementation; the repro steps below are written so QA can execute them in the app or through the API.

Related implementation files:
- `frontend/app/(editor)/sheets/[workbookId]/components/ConditionalFormatDropdown/ConditionalFormatDropdown.tsx`
- `frontend/app/(editor)/sheets/[workbookId]/components/ConditionalFormattingPanel/ConditionalFormattingPanel.tsx`
- `frontend/app/(editor)/sheets/[workbookId]/components/ManageCFDialog/ManageCFDialog.tsx`
- `frontend/lib/sheets/conditionalFormatting/evaluator.ts`
- `frontend/lib/sheets/conditionalFormatting/visualEvaluators.ts`
- `frontend/lib/sheets/conditionalFormatting/cellAccess.ts`
- `frontend/lib/sheets/conditionalFormatting/formulaEval.ts`
- `frontend/app/(editor)/sheets/[workbookId]/components/CellGrid/CellCanvas.tsx`
- `backend/app/sheets/api/conditional_formatting_rules.py`
- `backend/app/sheets/services/conditional_formatting_rule_service.py`
- `backend/app/sheets/schemas/conditional_formatting_rule.py`

## Dataset Used

Use the companion dataset: `docs/qa/conditional-formatting-test-dataset.csv`.

Paste/import it into a new sheet starting at `A1`. Keep the header row. The main data range is `A2:O31`.

Important columns:
- `E` Amount: positive, negative, zero, scientific-like, leading-zero, and comma-number values.
- `F` MarginPct: positive, negative, and zero decimals.
- `H` Status: repeated text categories.
- `I` Priority: repeated categories.
- `J` InvoiceDate: ISO dates, future dates, ambiguous US/EU dates, and timezone strings.
- `L` Comment: case variants, whitespace-only text, empty cell, `#tag`, and duplicate phrases.
- `M` ErrorLike: real error-looking strings and normal text.
- `O` BlankProbe: intentionally blank.

## Base Reproduction Setup

1. Open the Sheets editor.
2. Create or open a workbook.
3. Paste/import `docs/qa/conditional-formatting-test-dataset.csv` into `A1`.
4. Select the range specified in each finding.
5. Go to `Data > Conditional Format`.
6. Create the specified rule, then inspect the grid and `Manage Conditional Formatting`.
7. For API-only cases, use the implemented endpoints:
   - `GET /api/sheets/sheets/{sheet_id}/conditional-formatting`
   - `POST /api/sheets/sheets/{sheet_id}/conditional-formatting`
   - `PATCH /api/sheets/conditional-formatting/{rule_id}`
   - `PUT /api/sheets/sheets/{sheet_id}/conditional-formatting/reorder`
   - `DELETE /api/sheets/conditional-formatting/{rule_id}`

## Rule-Type Coverage Matrix

| Family | Operators/variants covered |
|---|---|
| Highlight cell rules | greater than, less than, between, not between, equals, not equals, text contains/not contains/begins/ends, dates, duplicate, unique, blanks, no blanks, errors, no errors |
| Top/bottom/average | top items, bottom items, top %, bottom %, above average, below average, equal/above, equal/below |
| Visual rules | color scales, data bars, icon sets, reverse icons, icon only, thresholds |
| Formula rules | relative refs, absolute refs, row/column functions, text functions, unsupported functions, invalid formulas |
| Management | enable/disable, edit, delete, clear selected cells, clear sheet, reorder, persistence |
| API/schema | validation, malformed payloads, priorities, pagination, docs mismatch |

## Findings

### API, Schema, And Documentation

| ID | Severity | Bug | Steps To Reproduce | Expected | Actual / Evidence |
|---|---:|---|---|---|---|
| CF-001 | High | API docs/spec use stale endpoint path. | Follow `docs/API_SHEETS.md` or `docs/spec.yaml` and call `GET /api/sheets/sheets/{sheet_id}/conditional-formats`. | Documented path should match the live API or redirect. | Implemented router and hook use `/conditional-formatting`; stale docs cause 404/integration failure. |
| CF-002 | High | Backend accepts unsupported `rule_type`. | POST with `{"rule_type":"unknown","ranges":"A2:E31","format_style":{"bg":"#FFC7CE"}}`. | 400 validation error listing supported rule types. | Pydantic schema declares `rule_type: str`; service persists the ghost rule and evaluator ignores it. |
| CF-003 | High | Backend accepts invalid operators for valid rule types. | POST `cellIs` rule with `operator:"top"` on `E2:E31`. | 400 invalid operator for `cellIs`. | Rule is persisted but never matches correctly. |
| CF-004 | High | Backend accepts invalid A1 ranges. | POST greater-than rule with `ranges:"not-a-range"`. | 400 invalid range. | Rule is saved; evaluator silently drops the invalid range. |
| CF-005 | High | Backend accepts empty range strings. | POST with `ranges:""`. | 400 required non-empty A1 range. | Rule is saved and never applies. |
| CF-006 | High | Backend accepts row zero range. | POST with `ranges:"A0:E10"`. | 400 because spreadsheet rows are 1-based. | Parser can create row `0` bounds; rule is persisted and may target non-existent cells. |
| CF-007 | High | Backend accepts negative priority. | POST rule with `priority:-100` and `stop_if_true:true`; then create normal rule. | Priority should be >= 1. | Negative priority rule sorts before all normal rules and can unexpectedly block them. |
| CF-008 | High | Duplicate priority values are allowed. | POST two rules on `E2:E31` with `priority:1`. | Backend should normalize or reject duplicate priorities per sheet. | Sorting falls back to id, causing ambiguous order after edits/reloads. |
| CF-009 | Medium | `PATCH format_style:null` cannot clear a rule's formatting. | Create red fill rule, PATCH same rule with `{"format_style":null}`. | Rule format should clear or API should reject null. | Service ignores null `format_style`; old style remains. |
| CF-010 | High | Reorder API can create duplicate priorities when payload omits existing rules. | Create 3 rules, call reorder with only the second rule id. | 400 because payload is incomplete. | The included rule becomes priority 1 while prior priority 1 remains priority 1. |
| CF-011 | Medium | Reorder API silently ignores foreign/unknown rule ids. | Call reorder with `[999999]` for current sheet. | 404/400 for unknown ids. | API returns current list with no clear error. |
| CF-012 | Medium | Reorder API accepts an empty order. | Call `PUT .../reorder` with `{"rule_ids":[]}`. | 400 because no order is supplied. | API returns unchanged rules, hiding caller mistakes. |
| CF-013 | Medium | `page` response can be negative even though offset is clamped. | `GET .../conditional-formatting?page=-5&page_size=10`. | Response page should be normalized to `1` or rejected. | Offset uses page 1, response still says page `-5`. |
| CF-014 | Medium | `page_size=0` returns an empty page without validation. | `GET ...?page=1&page_size=0`. | 400 or default page size. | API returns zero items, confusing clients. |
| CF-015 | Medium | Invalid color values are accepted. | POST `format_style:{"bg":"banana","fc":"#XYZ"}`. | 400 for invalid hex colors. | Backend stores the values; frontend may render invalid CSS or no style. |
| CF-016 | Medium | Unsupported `format_style` keys are accepted and round-tripped. | POST `format_style:{"bg":"#FFC7CE","unknownKey":"x"}`. | Reject or sanitize unknown style fields. | Pydantic models use `extra="allow"`; bad shape persists. |
| CF-017 | Medium | Wrong value arity is accepted. | POST `cellIs` `between` rule with `values:["100"]`. | 400 because `between` requires two values. | Rule saves but evaluator returns no matches. |
| CF-018 | Medium | Visual preset ids are not validated. | POST `colorScale` with `values:["not-a-scale"]`. | 400 invalid preset id. | Rule saves and silently does nothing. |
| CF-019 | Medium | Icon-set config JSON is not validated. | POST `iconSet` with `values:["3-arrows-colored","not-json"]`. | 400 invalid config JSON. | Evaluator catches parse error and silently falls back. |
| CF-020 | Medium | API allows huge ranges that can freeze the client evaluator. | POST a blanks/no-errors rule with `ranges:"A1:XFD1048576"`. | Reject/limit range size. | Evaluator iterates every coordinate for blank/error-style rules. |
| CF-021 | Medium | API allows excessive comma-separated range segments. | POST `ranges` with thousands of `A1`-like segments. | Reject or cap segment count. | Evaluator loops every segment with no cap. |
| CF-022 | Medium | Create on nonexistent sheet is not handled at service level. | POST to a sheet id that does not exist. | 404 sheet not found. | Service directly inserts FK row; depending on DB FK enforcement this can become 500 or orphan risk. |
| CF-023 | Low | Delete-all on nonexistent sheet returns success. | `DELETE /api/sheets/sheets/999999/conditional-formatting`. | 404 or explicit sheet-not-found. | API returns `{"deleted_count":0}`. |
| CF-024 | Medium | Rule `values` can be non-semantic but still persisted. | POST `top10` with `values:["abc","percent"]`. | 400 invalid count. | Rule saves and never applies. |

### Range Handling

| ID | Severity | Bug | Steps To Reproduce | Expected | Actual / Evidence |
|---|---:|---|---|---|---|
| CF-025 | High | Whole-column ranges are unsupported. | In Applies to, enter `E:E`; create `Amount > 500`. | Rule applies to all of column E. | Parser only accepts cell refs like `A1:B2`; `E:E` is ignored. |
| CF-026 | High | Whole-row ranges are unsupported. | Applies to `2:31`; create text contains `Open`. | Rule applies across selected rows. | Parser drops the range. |
| CF-027 | Medium | Sheet-qualified ranges are unsupported. | Applies to `Sheet1!E2:E31`; create top 10. | Rule applies on that sheet or is rejected. | Parser drops `Sheet1!` ranges. |
| CF-028 | Medium | Named ranges are unsupported with no error. | Applies to `SalesAmounts`; create greater-than rule. | Use named range or reject. | Rule persists but never applies. |
| CF-029 | Medium | Invalid segment in a mixed range is silently dropped. | Applies to `E2:E31,bad-range,J2:J31`; create color scale. | Reject whole range or show segment error. | Valid segments apply; invalid segment disappears silently. |
| CF-030 | Medium | Row/column zero can be typed in panel. | Applies to `A0:A3`; click OK. | OK disabled or validation error. | Panel only checks non-empty string. |
| CF-031 | Medium | Out-of-viewport data is evaluated as blank/missing. | Put data in `A501`, create `A501:A700 > 10`. | Existing values beyond row 500 should be evaluated. | `useCells` fetches `A1:AZ500`; numeric rules outside fetched cells do not see data. |
| CF-032 | Medium | Columns beyond `AZ` are not evaluated from fetched data. | Add data in `BA2:BA10`; create `BA2:BA10 > 10`. | Rule applies to visible/future columns. | Current viewport fetch is `A1:AZ500`; cells beyond AZ are missing. |
| CF-033 | Medium | Clear selected cells cannot process unsupported range shapes. | Create API rule `E:E`, select `E2:E10`, clear rules from selected cells. | Rule should subtract selected rows. | `clearSelectionFromRule` drops invalid shapes and returns keep. |
| CF-034 | Low | Duplicate range segments are not normalized. | Applies to `E2:E31,E2:E31`; create rule. | Stored range should normalize/dedupe. | Rule persists duplicate segments and does redundant evaluation. |
| CF-035 | Low | Ranges with semicolon separators are not supported. | Applies to `E2:E31;J2:J31`. | Either support common locale separators or reject. | Parser treats it as invalid and rule does nothing. |

### Highlight Cell Rules

| ID | Severity | Bug | Steps To Reproduce | Expected | Actual / Evidence |
|---|---:|---|---|---|---|
| CF-036 | High | Currency-like numbers are ignored by numeric comparisons. | On `E2:E31`, create `Greater than 500`; change one amount to `$999`. | `$999` should compare as 999 or input should be rejected as text. | `Number("$999")` is NaN, so it is skipped. |
| CF-037 | High | Comma-formatted numbers are ignored. | Use dataset row 30 `E31` value `1,000`; create `Greater than 500` on `E2:E31`. | `1,000` should match 1000. | `Number("1,000")` is NaN. |
| CF-038 | Medium | Percent strings are ignored in numeric rules. | Change `F2` to `32%`; create `Greater than 0.2` on `F2:F31`. | `32%` should be treated as 0.32 or 32% consistently. | `Number("32%")` is NaN. |
| CF-039 | Medium | Formula operands are unsupported in comparison rules. | Create `E2:E31 > =E14`. | Operand formula/cell reference should resolve. | `resolveNumericOperand` only accepts plain numbers. |
| CF-040 | Medium | Date operands in cell-value comparisons are unsupported. | Create `J2:J31 greater than 2026-06-02`. | Date comparison should work or force Date Occurring rule. | Operand cannot resolve to number, so no cells match. |
| CF-041 | Medium | Leading-zero text can be treated as number. | On `E2:E31`, create `Equal to 1`; inspect `E30` value `001`. | Text `001` should not equal numeric 1 unless explicitly numeric. | Target and cell both coerce numerically, so `001` can match 1. |
| CF-042 | Medium | Scientific-looking text is coerced to a number. | On `E2:E31`, create `Equal to 1000`; inspect row 12 `1e3`. | Text `1e3` should not match unless stored numeric. | `Number("1e3")` equals 1000. |
| CF-043 | Medium | `Not equal to` skips blanks. | On `O2:O31`, create `Not Equal to x`. | Blank cells should be handled consistently with spreadsheet behavior or by a separate blank rule. | `equalTo` always skips blanks before applying negation. |
| CF-044 | Medium | Text "does not contain" formats blank cells. | On `L2:L31`, create Specific text `Does not contain alpha`. | Blank/empty comments should usually be excluded or controlled by blank rules. | Empty display value returns true for not-contains. |
| CF-045 | Medium | Text "does not contain" also formats whitespace-only cells. | On `L2:L31`, create does-not-contain `alpha`; inspect row 19. | Whitespace-only text should be treated consistently with blanks. | `"   "` is non-empty and does not contain alpha, so it formats. |
| CF-046 | Medium | Text literal beginning with `#` is treated as an error. | On `L2:L31`, create Errors rule; inspect row 20 `#tag`. | Text tag should not be classified as formula error. | `isError` returns true for any string starting with `#`. |
| CF-047 | Medium | No-errors rule formats blank cells. | On `O2:O31`, create No errors rule. | Blank cells should not all be highlighted unless explicitly intended. | `noErrors` checks only `!err`, so blanks match. |
| CF-048 | Low | Blanks rule does not treat whitespace-only as blank. | On `L2:L31`, create Blanks rule; inspect row 19 containing spaces. | Whitespace-only cell should probably count as blank in UI context. | `isBlank` only checks exact empty string. |
| CF-049 | Low | Duplicate rule is based on raw display, not formatted display. | Format `E2:E31` as currency; create Duplicate Values. | Duplicate comparison should follow displayed/effective values. | Engine compares `computed_value ?? value` as string, without number format. |
| CF-050 | Low | Duplicate rule does not trim accidental spaces. | On `L2:L31`, compare row 4 `Trailing space alpha ` with alpha entries. | Spreadsheet duplicate UX often normalizes accidental whitespace or flags clearly. | `duplicates` lowercases but does not trim. |
| CF-051 | Medium | Unique Values ignores blank cells entirely. | On `O2:O31`, create Unique Values. | Either blanks should be considered or UI should explain exclusion. | Empty display values are skipped before counting. |
| CF-052 | Medium | Equal-to text matching is case-insensitive with no option. | On `L2:L31`, create Equal to `ALPHA`. | Case-sensitive option should exist or behavior should be documented. | `displayValue(...).toLowerCase()` forces case-insensitive matching. |
| CF-053 | Medium | Specific text matching is case-insensitive with no option. | On `L2:L31`, create Text contains `ALPHA`. | Case-sensitive option should exist for parity/power users. | Engine lowercases both sides. |
| CF-054 | Medium | Numeric comparisons ignore boolean values. | On `N2:N31`, create Equal to 1. | TRUE values should be supported or rejected consistently. | `numericValue` returns null for booleans. |
| CF-055 | Medium | `between` auto-swaps lower/upper values. | On `E2:E31`, create Between `1000` and `100`. | UI should warn invalid order or preserve user intent. | Engine silently swaps min/max. |

### Date Occurring Rules

| ID | Severity | Bug | Steps To Reproduce | Expected | Actual / Evidence |
|---|---:|---|---|---|---|
| CF-056 | High | Ambiguous slash dates are parsed by browser locale. | On `J2:J31`, create Date Occurring `thisMonth`; inspect rows 16-17. | Date parsing should be locale/workbook aware. | `new Date("05/01/2026")` can mean May 1 in one locale and invalid/different in another. |
| CF-057 | High | Timezone timestamps can land on wrong local date. | On `J2:J31`, create Today; inspect row 15 `2026-06-02T23:30:00Z`. | Rule should evaluate workbook date consistently. | Parser converts through local timezone before normalizing. |
| CF-058 | Medium | Week boundaries are hard-coded to Sunday. | On `J2:J31`, create This Week around 2026-06-02. | Locale should control first day of week. | `startOfWeek` subtracts `getDay()`, always Sunday. |
| CF-059 | Medium | Date rule uses client clock, not workbook/server clock. | Change browser/device timezone or system date; run Today. | Today should be stable for workbook/session locale. | `dateBounds` uses `new Date()` on client. |
| CF-060 | Medium | Non-ISO dates may become invalid silently. | Change `J17` to `01/05/2026`; create Last Month/This Month. | Invalid/ambiguous dates should show error or be parsed by locale. | Invalid parse returns null, cell is skipped. |
| CF-061 | Low | Excel serial 60 edge is not represented. | Put serial `60` in `J2`; create date occurring around 1900-02. | Excel-compatible behavior should be specified. | Conversion uses epoch math and cannot represent Excel's fake 1900-02-29. |
| CF-062 | Low | Date Occurring has no custom date range. | Try to create "between dates" using Date Occurring. | WPS/Excel parity should include richer date conditions or redirect to cell value date comparison. | Only preset periods are available. |

### Top, Bottom, And Average Rules

| ID | Severity | Bug | Steps To Reproduce | Expected | Actual / Evidence |
|---|---:|---|---|---|---|
| CF-063 | High | Invalid/null top10 operator behaves as bottom. | API POST `{"rule_type":"top10","operator":null,"values":["10","items"],"ranges":"E2:E31"}`. | Reject invalid operator. | `isTop = operator === "top"` makes anything else bottom. |
| CF-064 | Medium | Percent mode allows values above 100. | Create Top/Bottom rule, count `500`, tick Percent. | Percent should be 1-100. | Panel validates count <= 1000 regardless of percent mode. |
| CF-065 | Medium | Percent count uses `floor`, likely under-selecting. | On 30 rows, create Top 10%. | Expected spreadsheet behavior commonly rounds up to include 3 of 30; other counts should be defined. | Engine uses `Math.floor((cells.length * n) / 100)`. |
| CF-066 | Medium | API accepts zero/negative top counts. | POST top10 with `values:["0","items"]` or `["-1","items"]`. | 400 invalid count. | Rule saves and never applies. |
| CF-067 | Medium | Top/bottom average ignores non-visible/fetched values. | Put extra amounts in `E501:E520`; create above average `E2:E520`. | Average should include all cells in range. | Only fetched cells contribute numeric values. |
| CF-068 | Medium | Average rules include numeric text but ignore number formatting semantics. | Put `"1,000"` in `E31`; create Above Average. | Formatted numeric text should be handled consistently. | Comma value is skipped, affecting average. |
| CF-069 | Low | Ties can exceed requested top/bottom count. | On `E2:E31`, Top 3 items where several values are 1250/1000/999. | UI should disclose tie behavior or match WPS exactly. | Engine includes all values >= threshold. |
| CF-070 | Medium | Average rule cannot choose standard-deviation variants. | Try to create "1 std dev above average". | Expected parity option should exist or be out of scope. | Only above/below/equal variants are available. |

### Color Scales, Data Bars, And Icon Sets

| ID | Severity | Bug | Steps To Reproduce | Expected | Actual / Evidence |
|---|---:|---|---|---|---|
| CF-071 | Critical | Data bars do not render in the canvas grid. | Select `E2:E31`; Data > Conditional Format > Data Bars > any preset. | In-cell bars should be visible. | `CellCanvas.tsx` reads CF fill/text only; it never draws `cf.dataBar`. |
| CF-072 | Critical | Icon sets do not render in the canvas grid. | Select `F2:F31`; apply any Icon Set preset. | Icons should appear beside cell values. | `CellCanvas.tsx` never draws `cf.iconSet`. |
| CF-073 | Critical | Show icon only makes cells blank in canvas. | Open panel > Icon Sets > Show icon only > OK on `F2:F31`. | Icons should remain visible while text is hidden. | Canvas skips text for icon-only but draws no icons. |
| CF-074 | Critical | Show data bars only makes cells blank in canvas. | Open panel > Data Bar > Show data bars only > OK on `E2:E31`. | Bars should remain visible while values are hidden. | Canvas skips text via `skipText` but draws no bars. |
| CF-075 | High | Merged cells ignore conditional formatting. | Merge `E2:F3`, create Greater than 500 on `E2:F3`. | Merged range should show CF fill/text. | Merged render path uses top-left base format only, not CF overlay. |
| CF-076 | High | Color scales can overwrite higher-priority fills. | Create high-priority red fill `E2:E31 > 500`, then lower-priority color scale on same range. | Higher-priority fill should win unless rule order says otherwise. | Visual evaluator writes `bg` directly with `setStyle`, bypassing first-write-wins merge. |
| CF-077 | High | Lower-priority visual rules can overwrite higher-priority visual rules. | Apply color scale, then data bar/icon set or another color scale on same range. | Priority should determine visible visual layer. | Visual evaluators write directly to the result map. |
| CF-078 | High | Data bars for all-zero range show full bars. | Select `E4:E4,E28:E28` or a zero-only range; apply Data Bar. | Zero values should show no/zero-length bar. | When `min === max`, data bar width becomes `1`. |
| CF-079 | Medium | Positive-only data bars do not scale from the minimum. | Select `E25:E31`; apply Data Bar. | Smallest positive should generally have minimal/no bar depending min setting. | Width uses `value / max`, so minimum still gets a visible bar. |
| CF-080 | Medium | Data bars have no visible zero axis. | Select `E2:E31` containing negative and positive values; apply Data Bar. | Axis should be visible for mixed signs. | Evaluator computes axis position but canvas/DOM style draws no axis line. |
| CF-081 | Medium | Negative data bar color is fixed. | Apply red/green data bars to mixed-sign `E2:E31`. | User should be able to configure negative bar color. | Config always uses `NEGATIVE_BAR_COLOR = "#d13438"`. |
| CF-082 | Medium | Invalid data bar color id silently defaults to blue. | API POST dataBar `values:["solid","unknown"]`. | Reject invalid color id. | Evaluator uses `DATA_BAR_COLORS[id] ?? "#1e8bcd"`. |
| CF-083 | Medium | Color scale has no custom min/mid/max types. | Open Color Scales panel for `E2:E31`. | WPS/Excel-style custom thresholds should be available. | Only preset ids are supported. |
| CF-084 | Medium | Color scale handles equal min/max with arbitrary midpoint color. | Select identical values `E6:E7`; apply color scale. | Equal values should have defined preset behavior. | Engine uses `t = 0.5`, which may not match WPS/Excel. |
| CF-085 | Medium | Instant icon-set payload shape differs from panel payload shape. | Apply icon set from dropdown, then open Manage > Edit that rule. | Stored values should be the same shape as panel-created rules. | Dropdown stores `[setId, iconCount, flags...]`; evaluator expects `[setId, JSON config]`. |
| CF-086 | Medium | Icon threshold editor accepts non-numeric thresholds. | Panel > Icon Sets, set threshold value `abc`, OK. | OK disabled or validation error. | Evaluator skips invalid threshold and falls through to lower icons. |
| CF-087 | Medium | Icon percent thresholds are not restricted to 0-100. | Set icon threshold to `150` percent. | Reject out-of-range percent. | Evaluator accepts it, making the top band unreachable. |
| CF-088 | Medium | Icon percentile thresholds are not restricted to 0-100. | Set percentile threshold `-20` or `150`. | Reject out-of-range percentile. | Evaluator accepts it. |
| CF-089 | Medium | Icon thresholds are not ordered. | For 3 icons set first threshold `33`, second `67`. | UI should enforce descending thresholds. | Engine evaluates top-down and produces unintuitive bands. |
| CF-090 | Low | Icon percentile calculation is skewed by duplicates. | Apply icon set to `E2:E31` with many repeated 999/1000/250 values. | Percentile behavior should match spreadsheet percentile semantics. | Metric counts `<= value` divided by total, making duplicate-heavy values jump bands. |
| CF-091 | Low | Icon row labels say "When value < X" even when operator is `>`. | Panel > Icon Sets > change op to `>`. | Connector text should reflect selected operator. | UI always displays `When value < {t.value}`. |

### Custom Formula Rules

| ID | Severity | Bug | Steps To Reproduce | Expected | Actual / Evidence |
|---|---:|---|---|---|---|
| CF-092 | High | Formula rule requires `=` but panel allows formulas without it. | Create formula rule `E2>500` on `A2:O31`. | OK should be disabled or formula auto-prefixed. | Evaluator returns no matches if formula does not start with `=`. |
| CF-093 | High | Common functions like `IF` are unsupported. | Formula rule `=IF(E2>500,TRUE,FALSE)` on `A2:O31`. | Common spreadsheet functions should work or be rejected. | Minimal parser returns null for unsupported functions. |
| CF-094 | High | Range functions like `SUM(E2:E31)` are unsupported. | Formula rule `=SUM(E2:E31)>1000`. | Range formulas should work or show unsupported warning. | Tokenizer/parser does not support range refs. |
| CF-095 | Medium | `ISERROR` is unsupported. | Formula rule `=ISERROR(M2)` on `M2:M31`. | Error checks should be supported in CF formula. | Function list only includes a small subset. |
| CF-096 | Medium | Division by zero returns 0 instead of error. | Formula rule `=1/0` on `A2:A31`. | Formula should evaluate error/false consistently with spreadsheet. | Parser returns 0 for division by zero. |
| CF-097 | Medium | String literals do not support escaped quotes. | Formula rule `=L2="Alpha ""quoted"""`. | Excel-style escaped quotes should parse. | Tokenizer stops at first quote. |
| CF-098 | Medium | Absolute/relative refs clamp below row/col 1. | Apply `=A1>0` to `A2:A31`; inspect relative shift. | Invalid shifted refs should behave like spreadsheet errors. | Adjustment clamps to row/col 1 with `Math.max(1, ...)`. |
| CF-099 | Medium | Formula parser skips unknown characters silently. | Formula `=E2>500;TRUE` on `E2:E31`. | Invalid formula should fail visibly. | Tokenizer skips unknown chars and may evaluate partial formula. |
| CF-100 | Medium | Formula comparisons coerce non-numeric text to zero. | Formula `=L2>0` on `L2:L31`. | Text numeric comparison should error/false per spreadsheet rules. | `toNum("alpha")` returns 0. |
| CF-101 | Medium | Formula does not support sheet-qualified references. | Formula `=Sheet1!E2>500`. | Cross-sheet ref should work or be rejected. | `!` is skipped/unsupported. |
| CF-102 | Medium | Formula does not support named ranges. | Formula `=SalesAmount>500`. | Named range support or validation. | Identifier returns null unless it is a supported function/boolean. |

### Manage, Clear, Priority, And Persistence

| ID | Severity | Bug | Steps To Reproduce | Expected | Actual / Evidence |
|---|---:|---|---|---|---|
| CF-103 | High | Clear Rules from Selected Cells can issue many parallel mutations with no error UI. | Create many disjoint rules, select `E2:E10`, Clear Rules from Selected Cells. | Progress/error state should show and failures should be recoverable. | Code builds `Promise.all` and only mutates cache on success; no user feedback. |
| CF-104 | Medium | Clear selected cells does not optimistically refresh when there are no mutations. | Try clearing a selection that only overlaps invalid/unsupported stored ranges. | User should see why nothing changed. | Unsupported ranges return keep; no message. |
| CF-105 | Medium | Delete rule has no confirmation. | Manage > delete a rule. | Destructive action should confirm or support undo. | Delete fires immediately. |
| CF-106 | Medium | Clear All has no confirmation. | Manage > Clear All. | Destructive bulk action should confirm. | Clear all executes immediately. |
| CF-107 | Medium | Enable/disable has no loading/error state. | Manage > toggle Enabled while network is slow/failing. | Toggle should show pending/revert on failure. | Mutation fires without row state handling. |
| CF-108 | Medium | Reorder has no loading/error state. | Manage > move rules quickly up/down. | UI should serialize/reconcile order. | Multiple reorder calls can race. |
| CF-109 | Medium | Create/edit closes panel before persistence completes. | Create rule while API fails. | Panel should remain open or show failure. | `handleApplyCF` triggers mutation and immediately closes panel. |
| CF-110 | Low | Manage dialog lists only current sheet rules, with no scope selector. | Open Manage after using multiple sheets. | WPS/Excel managers usually expose current selection/sheet/workbook scope. | Dialog is sheet-scoped only. |
| CF-111 | Low | Preview chip does not represent color scales accurately. | Manage > inspect a color scale rule. | Preview should show gradient/preset. | `rulePreview` uses simplified static preview. |
| CF-112 | Low | Preview chip does not represent custom formula text/styles fully. | Create formula rule with custom bold/italic; inspect preview. | Preview should reflect all selected custom styles. | Preview is simplified to fill/text sample. |

## Detailed Reproduction Steps

Use the base dataset and setup above unless a finding explicitly says to use the API. For UI cases, start from a clean sheet when possible so prior rules do not hide the result.

### API, Schema, And Documentation

#### CF-001 - API docs/spec use stale endpoint path
1. Open `docs/API_SHEETS.md` or `docs/spec.yaml`.
2. Copy the documented conditional-format list endpoint `/api/sheets/sheets/{sheet_id}/conditional-formats`.
3. Replace `{sheet_id}` with the active sheet id from the workbook.
4. Send a GET request to that path.
5. Send the same request to `/api/sheets/sheets/{sheet_id}/conditional-formatting`.
6. Expected: documented endpoint works or redirects to the live endpoint.
7. Actual: the documented `conditional-formats` path is stale while the app uses `conditional-formatting`.

#### CF-002 - Backend accepts unsupported `rule_type`
1. Get the active `sheet_id`.
2. POST to `/api/sheets/sheets/{sheet_id}/conditional-formatting`.
3. Use body `{"rule_type":"unknown","ranges":"A2:E31","format_style":{"bg":"#FFC7CE"}}`.
4. Refresh the sheet and open Manage Conditional Formatting.
5. Expected: API returns 400 with supported rule types.
6. Actual: rule can be persisted and then ignored by the evaluator.

#### CF-003 - Backend accepts invalid operators for valid rule types
1. Get the active `sheet_id`.
2. POST a `cellIs` rule with `operator:"top"`, `values:["10"]`, `ranges:"E2:E31"`, and a red fill style.
3. Refresh the sheet.
4. Open Manage Conditional Formatting and confirm the rule exists.
5. Expected: API rejects `top` because it is not valid for `cellIs`.
6. Actual: rule is saved but cannot evaluate correctly.

#### CF-004 - Backend accepts invalid A1 ranges
1. POST a greater-than rule with `ranges:"not-a-range"`.
2. Use `rule_type:"cellIs"`, `operator:"greaterThan"`, `values:["500"]`, and a fill color.
3. Refresh the sheet and open Manage Conditional Formatting.
4. Expected: API rejects the malformed range.
5. Actual: rule is saved, but the evaluator silently drops the range.

#### CF-005 - Backend accepts empty range strings
1. POST any valid rule body but set `ranges:""`.
2. Refresh the workbook.
3. Open Manage Conditional Formatting.
4. Expected: API rejects the empty range as required input.
5. Actual: the rule is saved and never applies to cells.

#### CF-006 - Backend accepts row zero range
1. POST a rule with `ranges:"A0:E10"`.
2. Use a visible style such as `{"bg":"#FFC7CE"}`.
3. Refresh the sheet and inspect the grid.
4. Expected: API rejects row 0 because rows are 1-based.
5. Actual: rule is saved and may evaluate against non-existent row 0 coordinates.

#### CF-007 - Backend accepts negative priority
1. POST rule A with `priority:-100`, `stop_if_true:true`, `ranges:"E2:E31"`, and a broad condition such as `greaterThan -999`.
2. POST rule B with default priority and a different style on the same range.
3. Refresh the sheet.
4. Inspect cells in `E2:E31`.
5. Expected: negative priority is rejected or normalized.
6. Actual: negative priority sorts before normal rules and can block lower-priority rules.

#### CF-008 - Duplicate priority values are allowed
1. POST rule A on `E2:E31` with `priority:1`.
2. POST rule B on `E2:E31` with `priority:1`.
3. Refresh and open Manage Conditional Formatting.
4. Move one rule up/down and refresh again.
5. Expected: backend normalizes to unique priorities or rejects duplicate priority.
6. Actual: both rules can share priority 1; ordering depends on id fallback.

#### CF-009 - `PATCH format_style:null` cannot clear a rule's formatting
1. Create a UI rule on `E2:E31` with a red fill.
2. Note the created rule id from the GET list endpoint.
3. PATCH `/api/sheets/conditional-formatting/{rule_id}` with `{"format_style":null}`.
4. Refresh the sheet and re-open the rule in Manage.
5. Expected: style clears or API rejects null explicitly.
6. Actual: service ignores null and retains the previous formatting.

#### CF-010 - Reorder API can create duplicate priorities when payload omits existing rules
1. Create three rules on `E2:E31`.
2. Call GET and copy only the second rule id.
3. PUT `/api/sheets/sheets/{sheet_id}/conditional-formatting/reorder` with `{"rule_ids":[secondRuleId]}`.
4. Call GET again and inspect priorities.
5. Expected: backend rejects incomplete reorder payload.
6. Actual: included rule receives priority 1 while omitted rules keep old priorities.

#### CF-011 - Reorder API silently ignores foreign or unknown rule ids
1. Create at least one valid rule.
2. PUT reorder payload `{"rule_ids":[999999]}`.
3. Observe the API response.
4. Expected: 400 or 404 for unknown rule id.
5. Actual: API returns the current list without a clear error.

#### CF-012 - Reorder API accepts an empty order
1. Create two rules.
2. PUT reorder payload `{"rule_ids":[]}`.
3. Refresh Manage Conditional Formatting.
4. Expected: API rejects empty order.
5. Actual: API returns unchanged rules and hides the caller mistake.

#### CF-013 - `page` response can be negative even though offset is clamped
1. Create at least one conditional-formatting rule.
2. Send GET `/api/sheets/sheets/{sheet_id}/conditional-formatting?page=-5&page_size=10`.
3. Inspect the JSON response.
4. Expected: page is normalized to `1` or rejected.
5. Actual: query uses page 1 data but response reports page `-5`.

#### CF-014 - `page_size=0` returns an empty page without validation
1. Create at least one rule.
2. Send GET `/api/sheets/sheets/{sheet_id}/conditional-formatting?page=1&page_size=0`.
3. Inspect `items`, `total`, and `page`.
4. Expected: API rejects page size 0 or uses a default.
5. Actual: response returns zero items despite existing data.

#### CF-015 - Invalid color values are accepted
1. POST a rule on `E2:E31`.
2. Use `format_style:{"bg":"banana","fc":"#XYZ"}`.
3. Refresh the sheet.
4. Expected: API rejects invalid CSS/hex colors.
5. Actual: invalid color strings can be stored and later produce inconsistent rendering.

#### CF-016 - Unsupported `format_style` keys are accepted and round-tripped
1. POST a rule with `format_style:{"bg":"#FFC7CE","unknownKey":"x"}`.
2. GET the rule list.
3. Inspect the returned `format_style`.
4. Expected: unsupported keys are rejected or stripped.
5. Actual: schema allows extra fields, so unsupported style data persists.

#### CF-017 - Wrong value arity is accepted
1. POST `rule_type:"cellIs"`, `operator:"between"`, `values:["100"]`, `ranges:"E2:E31"`.
2. Refresh and inspect `E2:E31`.
3. Expected: API rejects because `between` needs two values.
4. Actual: rule saves but evaluator returns no matches.

#### CF-018 - Visual preset ids are not validated
1. POST `rule_type:"colorScale"`, `values:["not-a-scale"]`, `ranges:"E2:E31"`.
2. Refresh the sheet and open Manage Conditional Formatting.
3. Expected: invalid color scale id is rejected.
4. Actual: rule persists and silently does nothing.

#### CF-019 - Icon-set config JSON is not validated
1. POST `rule_type:"iconSet"`, `values:["3-arrows-colored","not-json"]`, `ranges:"F2:F31"`.
2. Refresh the sheet and open Manage.
3. Expected: invalid JSON is rejected.
4. Actual: evaluator catches parse failure and silently falls back.

#### CF-020 - API allows huge ranges that can freeze the client evaluator
1. POST a blanks or no-errors rule with `ranges:"A1:XFD1048576"`.
2. Refresh the sheet.
3. Watch browser responsiveness while rules evaluate.
4. Expected: API rejects or caps huge ranges.
5. Actual: evaluator can iterate a massive coordinate space for blank/error rules.

#### CF-021 - API allows excessive comma-separated range segments
1. Build a `ranges` string with hundreds or thousands of segments such as `A1,A2,A3,...`.
2. POST a rule using that range string.
3. Refresh the workbook.
4. Expected: backend caps segment count.
5. Actual: evaluator loops all segments with no backend limit.

#### CF-022 - Create on nonexistent sheet is not handled at service level
1. Choose a sheet id that does not exist, such as `999999`.
2. POST a valid conditional-formatting rule to that sheet id.
3. Observe status code and error body.
4. Expected: 404 sheet not found.
5. Actual: service directly inserts; depending on FK enforcement this can become a 500 or orphan risk.

#### CF-023 - Delete-all on nonexistent sheet returns success
1. Send DELETE `/api/sheets/sheets/999999/conditional-formatting`.
2. Inspect response.
3. Expected: 404 or explicit sheet-not-found response.
4. Actual: API returns `{"deleted_count":0}`.

#### CF-024 - Rule `values` can be non-semantic but still persisted
1. POST `rule_type:"top10"`, `operator:"top"`, `values:["abc","percent"]`, `ranges:"E2:E31"`.
2. Refresh and open Manage Conditional Formatting.
3. Expected: API rejects non-numeric count.
4. Actual: rule persists and never applies.

### Range Handling

#### CF-025 - Whole-column ranges are unsupported
1. Select any cell in the dataset.
2. Open Data > Conditional Format > New Rule.
3. Set Applies to `E:E`.
4. Choose Highlight Cells Rules > Cell value > Greater than `500`.
5. Click OK.
6. Expected: all values in column E greater than 500 are formatted.
7. Actual: parser ignores `E:E`; no cells are formatted.

#### CF-026 - Whole-row ranges are unsupported
1. Open New Rule.
2. Set Applies to `2:31`.
3. Choose Highlight Cells Rules > Specific text > Contains `Open`.
4. Click OK.
5. Expected: matching cells in rows 2 through 31 are formatted.
6. Actual: row-only range is dropped.

#### CF-027 - Sheet-qualified ranges are unsupported
1. Open New Rule.
2. Set Applies to `Sheet1!E2:E31`.
3. Create Top 10 Items rule.
4. Click OK and inspect Amount values.
5. Expected: range resolves on the named sheet or validation error appears.
6. Actual: parser drops the sheet-qualified range.

#### CF-028 - Named ranges are unsupported with no error
1. Type `SalesAmounts` into Applies to.
2. Create a greater-than `500` rule.
3. Click OK and open Manage.
4. Expected: named range resolves or UI rejects it.
5. Actual: rule persists but never applies.

#### CF-029 - Invalid segment in a mixed range is silently dropped
1. Open New Rule.
2. Set Applies to `E2:E31,bad-range,J2:J31`.
3. Apply any color scale.
4. Inspect `E2:E31`, `J2:J31`, and Manage.
5. Expected: UI rejects the whole range or flags the bad segment.
6. Actual: valid segments apply and the invalid segment disappears silently.

#### CF-030 - Row/column zero can be typed in panel
1. Open New Rule.
2. Set Applies to `A0:A3`.
3. Choose any Highlight Cells rule with a visible fill.
4. Click OK.
5. Expected: OK disabled or validation error appears.
6. Actual: panel only checks the string is non-empty.

#### CF-031 - Out-of-viewport data is evaluated as blank or missing
1. Enter a value greater than 10 in `A501`.
2. Create rule Applies to `A501:A700`, Cell value > `10`.
3. Refresh the sheet.
4. Expected: `A501` is formatted.
5. Actual: cells outside fetched `A1:AZ500` are missing from evaluation.

#### CF-032 - Columns beyond `AZ` are not evaluated from fetched data
1. Enter values greater than 10 in `BA2:BA10`.
2. Create rule Applies to `BA2:BA10`, Cell value > `10`.
3. Refresh and inspect column BA if available.
4. Expected: matching BA cells format.
5. Actual: current data fetch range is `A1:AZ500`, so BA data is absent.

#### CF-033 - Clear selected cells cannot process unsupported range shapes
1. Use API to create a rule with `ranges:"E:E"`.
2. Select `E2:E10` in the UI.
3. Choose Data > Conditional Format > Clear Rules > Clear Rules from Selected Cells.
4. Refresh and GET rules.
5. Expected: selected rows are removed from the rule range.
6. Actual: unsupported range is treated as keep and remains unchanged.

#### CF-034 - Duplicate range segments are not normalized
1. Create a rule with Applies to `E2:E31,E2:E31`.
2. Open Manage Conditional Formatting.
3. Inspect the Applies to text.
4. Expected: duplicate segments are deduped to `E2:E31`.
5. Actual: duplicate segments persist and are evaluated redundantly.

#### CF-035 - Ranges with semicolon separators are not supported
1. Open New Rule.
2. Set Applies to `E2:E31;J2:J31`.
3. Apply a color scale.
4. Click OK.
5. Expected: locale separator is supported or rejected with a clear error.
6. Actual: parser treats the range as invalid and rule does nothing.

### Highlight Cell Rules

#### CF-036 - Currency-like numbers are ignored by numeric comparisons
1. In the dataset, change `E2` from `1250` to `$999`.
2. Select `E2:E31`.
3. Create Highlight Cells Rules > Cell value > Greater than `500`.
4. Click OK and inspect `E2`.
5. Expected: `$999` is treated as 999 or the rule warns that text is not numeric.
6. Actual: `$999` is skipped because `Number("$999")` is NaN.

#### CF-037 - Comma-formatted numbers are ignored
1. Confirm row 30 amount `E31` is `"1,000"` from the dataset.
2. Select `E2:E31`.
3. Create Cell value > Greater than `500`.
4. Click OK and inspect `E31`.
5. Expected: `1,000` matches as 1000.
6. Actual: `Number("1,000")` is NaN, so the cell is not formatted.

#### CF-038 - Percent strings are ignored in numeric rules
1. Change `F2` from `0.32` to `32%`.
2. Select `F2:F31`.
3. Create Cell value > Greater than `0.2`.
4. Click OK and inspect `F2`.
5. Expected: `32%` is interpreted consistently as 0.32 or rejected.
6. Actual: percent string is skipped because it cannot be converted with `Number()`.

#### CF-039 - Formula operands are unsupported in comparison rules
1. Select `E2:E31`.
2. Open New Rule > Highlight Cells Rules > Cell value.
3. Choose Greater than.
4. Enter `=E14` as the comparison value.
5. Click OK.
6. Expected: operand resolves to the value in `E14` or validation says formulas are unsupported.
7. Actual: operand cannot resolve to a number, so no cells match.

#### CF-040 - Date operands in cell-value comparisons are unsupported
1. Select `J2:J31`.
2. Create Highlight Cells Rules > Cell value > Greater than.
3. Enter `2026-06-02`.
4. Click OK.
5. Expected: date comparison works or UI directs the user to Date Occurring.
6. Actual: date string cannot resolve as a numeric operand and no cells match.

#### CF-041 - Leading-zero text can be treated as number
1. Confirm row 29 amount `E30` is `001`.
2. Select `E2:E31`.
3. Create Cell value > Equal to `1`.
4. Click OK and inspect `E30`.
5. Expected: text `001` should not equal numeric 1 unless stored as a number.
6. Actual: target and cell are coerced numerically, so `001` can match.

#### CF-042 - Scientific-looking text is coerced to a number
1. Confirm row 12 amount `E13` is `1e3`.
2. Select `E2:E31`.
3. Create Cell value > Equal to `1000`.
4. Click OK and inspect row 12/13 amount cell.
5. Expected: text `1e3` should not match unless the cell is numeric.
6. Actual: `Number("1e3")` equals 1000, so it can be formatted unexpectedly.

#### CF-043 - `Not equal to` skips blanks
1. Confirm `O2:O31` is blank from the dataset.
2. Select `O2:O31`.
3. Create Highlight Cells Rules > Cell value > Not Equal to `x`.
4. Click OK.
5. Expected: blanks are handled consistently or excluded with clear documentation.
6. Actual: blanks are skipped before negation, so they do not format.

#### CF-044 - Text "does not contain" formats blank cells
1. Confirm `L19` is blank in the dataset.
2. Select `L2:L31`.
3. Create Highlight Cells Rules > Specific text > Does not contain `alpha`.
4. Click OK and inspect blank comment cells.
5. Expected: blank cells are excluded or controlled by the Blanks rule.
6. Actual: blank display value returns true for not-contains and can be formatted.

#### CF-045 - Text "does not contain" formats whitespace-only cells
1. Confirm `L20` contains spaces from the dataset.
2. Select `L2:L31`.
3. Create Specific text > Does not contain `alpha`.
4. Click OK and inspect `L20`.
5. Expected: whitespace-only cells are treated like blanks or clearly documented.
6. Actual: whitespace text does not contain alpha and formats.

#### CF-046 - Text literal beginning with `#` is treated as an error
1. Confirm `L21` contains `#tag`.
2. Select `L2:L31`.
3. Create Highlight Cells Rules > Errors.
4. Click OK and inspect `L21`.
5. Expected: `#tag` is normal text unless cell type is formula error.
6. Actual: any string beginning with `#` is treated as error-like.

#### CF-047 - No-errors rule formats blank cells
1. Select blank range `O2:O31`.
2. Create Highlight Cells Rules > No errors.
3. Click OK.
4. Expected: blank cells are excluded unless no-errors intentionally includes blanks.
5. Actual: every blank is `!err`, so blanks format.

#### CF-048 - Blanks rule does not treat whitespace-only as blank
1. Confirm `L20` contains only spaces.
2. Select `L2:L31`.
3. Create Highlight Cells Rules > Blanks.
4. Click OK and inspect `L20`.
5. Expected: whitespace-only cell is treated as blank in the UI context.
6. Actual: `isBlank` checks exact empty string, so `L20` is not formatted.

#### CF-049 - Duplicate rule is based on raw display, not formatted display
1. Apply a currency or comma number format to `E2:E31`.
2. Select `E2:E31`.
3. Create Highlight Cells Rules > Duplicate Values.
4. Compare formatted values such as `1000`, `1e3`, and `"1,000"`.
5. Expected: duplicate comparison follows displayed/effective values.
6. Actual: engine compares raw `computed_value ?? value` string without number formatting.

#### CF-050 - Duplicate rule does not trim accidental spaces
1. Confirm `L5` contains `Trailing space alpha ` and other rows contain alpha variants.
2. Select `L2:L31`.
3. Create Duplicate Values.
4. Click OK and inspect alpha-like comments.
5. Expected: duplicate handling trims accidental trailing spaces or exposes strict behavior.
6. Actual: comparison lowercases but does not trim spaces.

#### CF-051 - Unique Values ignores blank cells entirely
1. Select blank range `O2:O31`.
2. Create Highlight Cells Rules > Unique Values.
3. Click OK.
4. Expected: blank uniqueness behavior is defined or surfaced.
5. Actual: blanks are skipped before counting, so no blank uniqueness result appears.

#### CF-052 - Equal-to text matching is case-insensitive with no option
1. Select `L2:L31`.
2. Create Highlight Cells Rules > Cell value > Equal to `ALPHA`.
3. Click OK.
4. Inspect lowercase and mixed-case alpha comments.
5. Expected: case sensitivity option exists or behavior is documented.
6. Actual: equal-to text comparison lowercases both sides.

#### CF-053 - Specific text matching is case-insensitive with no option
1. Select `L2:L31`.
2. Create Highlight Cells Rules > Specific text > Contains `ALPHA`.
3. Click OK.
4. Inspect lowercase `alpha` rows.
5. Expected: user can choose case-sensitive matching.
6. Actual: engine lowercases both cell text and search text.

#### CF-054 - Numeric comparisons ignore boolean values
1. Select `N2:N31`.
2. Create Highlight Cells Rules > Cell value > Equal to `1`.
3. Click OK and inspect TRUE cells.
4. Expected: TRUE is handled consistently as boolean or numeric 1.
5. Actual: boolean values are skipped by `numericValue`.

#### CF-055 - `between` auto-swaps lower and upper values
1. Select `E2:E31`.
2. Create Highlight Cells Rules > Cell value > Between.
3. Enter first value `1000` and second value `100`.
4. Click OK.
5. Expected: UI warns that lower bound is greater than upper bound or preserves user intent.
6. Actual: engine silently swaps min and max and formats 100 through 1000.

### Date Occurring Rules

#### CF-056 - Ambiguous slash dates are parsed by browser locale
1. Confirm rows 16 and 17 contain `05/01/2026` and `01/05/2026`.
2. Select `J2:J31`.
3. Create Highlight Cells Rules > Date occurring > This month.
4. Test in a browser/system locale that interprets slash dates differently.
5. Expected: workbook locale determines date interpretation.
6. Actual: `new Date(...)` uses browser parsing behavior.

#### CF-057 - Timezone timestamps can land on wrong local date
1. Confirm row 15 invoice date is `2026-06-02T23:30:00Z`.
2. Select `J2:J31`.
3. Create Date occurring > Today on June 2, 2026.
4. Repeat in a timezone where that UTC time becomes June 3 locally.
5. Expected: workbook date is evaluated consistently.
6. Actual: parser converts through local timezone before date normalization.

#### CF-058 - Week boundaries are hard-coded to Sunday
1. Select `J2:J31`.
2. Create Date occurring > This week.
3. Compare results with a locale where the week starts on Monday.
4. Expected: first day of week follows locale/workbook setting.
5. Actual: `startOfWeek` always uses Sunday via `getDay()`.

#### CF-059 - Date rule uses client clock, not workbook or server clock
1. Select `J2:J31`.
2. Create Date occurring > Today.
3. Change device timezone or date, then refresh and re-evaluate.
4. Expected: Today is based on workbook/server/session date.
5. Actual: evaluator uses client-side `new Date()`.

#### CF-060 - Non-ISO dates may become invalid silently
1. Change `J17` to `01/05/2026`.
2. Select `J2:J31`.
3. Create Date occurring > This month or Last month.
4. Inspect whether `J17` formats.
5. Expected: invalid/ambiguous date is parsed by locale or rejected.
6. Actual: invalid parse returns null and cell is skipped.

#### CF-061 - Excel serial 60 edge is not represented
1. Enter `60` into a date test cell in column J.
2. Select that cell.
3. Create a Date occurring rule around the expected 1900 date.
4. Expected: Excel serial compatibility is specified and followed.
5. Actual: conversion uses epoch math and cannot represent Excel's fake 1900-02-29.

#### CF-062 - Date Occurring has no custom date range
1. Open New Rule on `J2:J31`.
2. Choose Highlight Cells Rules > Date occurring.
3. Review the date period dropdown.
4. Try to create a custom from/to date range.
5. Expected: custom date range exists or UI points to another supported flow.
6. Actual: only preset periods are available.

### Top, Bottom, And Average Rules

#### CF-063 - Invalid or null top10 operator behaves as bottom
1. POST an API rule with `rule_type:"top10"`, `operator:null`, `values:["10","items"]`, and `ranges:"E2:E31"`.
2. Refresh the sheet.
3. Inspect which Amount cells are formatted.
4. Expected: API rejects missing operator.
5. Actual: anything other than `operator:"top"` is treated as bottom.

#### CF-064 - Percent mode allows values above 100
1. Select `E2:E31`.
2. Open New Rule > Top/Bottom/Average Rules.
3. Choose Top, enter `500`, and tick Percent.
4. Click OK.
5. Expected: Percent value is restricted to 1-100.
6. Actual: panel accepts values up to 1000 even in percent mode.

#### CF-065 - Percent count uses `floor`, likely under-selecting
1. Select `E2:E31` with 30 data rows.
2. Create Top 10% rule.
3. Count formatted cells.
4. Expected: percentage rounding matches WPS/Excel behavior and is documented.
5. Actual: engine uses `Math.floor`, which can under-select for some row counts.

#### CF-066 - API accepts zero or negative top counts
1. POST `top10` with `values:["0","items"]`.
2. Repeat with `values:["-1","items"]`.
3. Refresh the sheet and open Manage.
4. Expected: API rejects count less than 1.
5. Actual: rule saves and evaluator returns no matches.

#### CF-067 - Top/bottom average ignores non-visible or unfetched values
1. Add numeric values in `E501:E520`.
2. Create Above Average rule on `E2:E520`.
3. Compare average result with and without those values.
4. Expected: all cells in the declared range contribute.
5. Actual: only fetched viewport cells contribute to the average.

#### CF-068 - Average rules include numeric text but ignore formatted numeric semantics
1. Confirm `E31` contains `"1,000"`.
2. Select `E2:E31`.
3. Create Above Average.
4. Compare expected average if `1,000` is numeric.
5. Expected: formatted numeric text is handled consistently.
6. Actual: comma-number text is skipped, changing average results.

#### CF-069 - Ties can exceed requested top/bottom count
1. Select `E2:E31`.
2. Create Top 3 Items rule.
3. Count all formatted cells, including tied values like 999 or 1000.
4. Expected: tie behavior is documented or matches WPS exactly.
5. Actual: all values at or above threshold are included, so result can exceed count.

#### CF-070 - Average rule cannot choose standard-deviation variants
1. Open New Rule > Top/Bottom/Average Rules.
2. Review the Direction dropdown.
3. Try to create a "1 standard deviation above average" rule.
4. Expected: std-dev variants exist if WPS/Excel parity is required.
5. Actual: only above/below/equal average variants are available.

### Color Scales, Data Bars, And Icon Sets

#### CF-071 - Data bars do not render in the canvas grid
1. Select `E2:E31`.
2. Open Data > Conditional Format > Data Bars.
3. Choose any gradient or solid data bar preset.
4. Inspect `E2:E31` immediately after the rule saves.
5. Open Manage Conditional Formatting and confirm the rule exists.
6. Expected: in-cell bars are visible behind or beside the values.
7. Actual: rule exists, but the canvas grid does not draw `cf.dataBar`.

#### CF-072 - Icon sets do not render in the canvas grid
1. Select `F2:F31`.
2. Open Data > Conditional Format > Icon Sets.
3. Choose any icon set.
4. Inspect `F2:F31`.
5. Open Manage Conditional Formatting and confirm the rule exists.
6. Expected: icons render beside values.
7. Actual: rule exists, but the canvas grid does not draw `cf.iconSet`.

#### CF-073 - Show icon only makes cells blank in canvas
1. Select `F2:F31`.
2. Open New Rule > Icon Sets.
3. Tick Show icon only.
4. Click OK.
5. Inspect `F2:F31`.
6. Expected: text is hidden but icons remain visible.
7. Actual: canvas skips text for icon-only but does not draw icons, so cells look blank.

#### CF-074 - Show data bars only makes cells blank in canvas
1. Select `E2:E31`.
2. Open New Rule > Data Bar.
3. Tick Show data bars only.
4. Click OK.
5. Inspect `E2:E31`.
6. Expected: values are hidden but bars remain visible.
7. Actual: canvas skips text via `skipText` but does not draw bars, so cells look blank.

#### CF-075 - Merged cells ignore conditional formatting
1. Merge a range such as `E2:F3`.
2. Ensure the top-left merged cell has value greater than 500.
3. Create a Greater than `500` rule on `E2:F3`.
4. Inspect the merged cell.
5. Expected: merged cell uses conditional fill/text when the anchor matches.
6. Actual: merged render path uses the top-left base format and ignores CF overlay.

#### CF-076 - Color scales can overwrite higher-priority fills
1. Select `E2:E31`.
2. Create a red fill rule for Cell value > `500`.
3. Create a second color scale rule on `E2:E31`.
4. Open Manage and move the red fill rule above the color scale.
5. Inspect cells greater than 500.
6. Expected: higher-priority red fill remains visible unless explicitly overridden by order.
7. Actual: visual evaluator writes `bg` directly and can overwrite the earlier fill.

#### CF-077 - Lower-priority visual rules can overwrite higher-priority visual rules
1. Select `E2:E31`.
2. Apply one color scale.
3. Apply a second color scale or visual rule to the same range.
4. Reorder the rules in Manage so one is clearly higher priority.
5. Refresh and inspect the same cells.
6. Expected: priority order determines the visible visual layer.
7. Actual: visual evaluators patch the result map directly, so lower-priority visuals can win.

#### CF-078 - Data bars for all-zero range show full bars
1. Select a range containing only zero values, such as `E4:E4,E28:E28`, or create a small zero-only test range.
2. Apply a Data Bar rule.
3. Inspect the zero cells.
4. Expected: zero values show zero-length or minimal bars.
5. Actual: when min equals max, width becomes 1 and bars appear full.

#### CF-079 - Positive-only data bars do not scale from the minimum
1. Select `E25:E31`, which has small and larger positive values.
2. Apply a Data Bar rule.
3. Compare the smallest positive value with the largest value.
4. Expected: bars scale according to spreadsheet min/max behavior.
5. Actual: width uses `value / max`; the minimum positive value still gets a visible bar.

#### CF-080 - Data bars have no visible zero axis
1. Select `E2:E31`, which includes positive, negative, and zero amounts.
2. Apply a Data Bar rule.
3. Inspect negative and positive bars around zero.
4. Expected: a zero axis is visible for mixed-sign ranges.
5. Actual: evaluator computes `axisPosition`, but no renderer draws the axis line.

#### CF-081 - Negative data bar color is fixed
1. Select `E2:E31`.
2. Apply a green or blue Data Bar rule.
3. Inspect negative values such as `E5` or `E27`.
4. Expected: negative bar color is configurable or harmonized with preset.
5. Actual: negative bars always use fixed `#d13438`.

#### CF-082 - Invalid data bar color id silently defaults to blue
1. POST a data bar rule with `values:["solid","unknown"]`.
2. Refresh the sheet.
3. Inspect the stored rule and rendered output.
4. Expected: invalid color id is rejected.
5. Actual: evaluator falls back to blue `#1e8bcd`.

#### CF-083 - Color scale has no custom min/mid/max types
1. Select `E2:E31`.
2. Open New Rule > Color Scales.
3. Look for controls to set min/mid/max type and value.
4. Expected: custom thresholds are available for parity.
5. Actual: only preset scale ids can be selected.

#### CF-084 - Color scale handles equal min/max with arbitrary midpoint color
1. Select a range with identical numeric values, such as `E6:E7`.
2. Apply a three-color scale.
3. Inspect both cells.
4. Expected: equal min/max behavior matches spreadsheet definition.
5. Actual: evaluator forces midpoint `t=0.5`, which may not match WPS/Excel.

#### CF-085 - Instant icon-set payload shape differs from panel payload shape
1. Select `F2:F31`.
2. Apply an icon set from the dropdown, not the panel.
3. Open Manage Conditional Formatting.
4. Edit the created rule.
5. Compare the rule values with a rule created from New Rule > Icon Sets.
6. Expected: both creation paths store the same values shape.
7. Actual: dropdown stores positional values while evaluator expects JSON config at `values[1]`.

#### CF-086 - Icon threshold editor accepts non-numeric thresholds
1. Select `F2:F31`.
2. Open New Rule > Icon Sets.
3. In the threshold editor, type `abc` into a threshold value field.
4. Click OK.
5. Inspect icon assignment.
6. Expected: OK is disabled or validation error appears.
7. Actual: invalid threshold is accepted and skipped during evaluation.

#### CF-087 - Icon percent thresholds are not restricted to 0-100
1. Open New Rule > Icon Sets on `F2:F31`.
2. Set a threshold type to Percent.
3. Enter `150`.
4. Click OK and inspect icons.
5. Expected: value outside 0-100 is rejected.
6. Actual: threshold is accepted, making the top band unreachable.

#### CF-088 - Icon percentile thresholds are not restricted to 0-100
1. Open New Rule > Icon Sets on `F2:F31`.
2. Set threshold type to Percentile.
3. Enter `-20` or `150`.
4. Click OK.
5. Expected: percentile outside 0-100 is rejected.
6. Actual: invalid percentile is accepted.

#### CF-089 - Icon thresholds are not ordered
1. Open New Rule > Icon Sets with a 3-icon set.
2. Set first threshold to `33`.
3. Set second threshold to `67`.
4. Click OK.
5. Expected: UI enforces descending thresholds or warns.
6. Actual: engine evaluates top-down and produces unintuitive bands.

#### CF-090 - Icon percentile calculation is skewed by duplicates
1. Select `E2:E31`, which contains repeated values such as 999, 1000, and 250.
2. Apply an icon set using percentile thresholds.
3. Count icons assigned to repeated values.
4. Expected: percentile behavior matches spreadsheet percentile semantics.
5. Actual: metric counts values `<= current` divided by total, so duplicates can jump bands.

#### CF-091 - Icon row labels say "When value < X" even when operator is `>`
1. Open New Rule > Icon Sets.
2. In threshold editor, change an operator from `>=` to `>`.
3. Read the explanatory text below the row.
4. Expected: label reflects the selected operator.
5. Actual: label always says `When value < X`.

### Custom Formula Rules

#### CF-092 - Formula rule requires `=` but panel allows formulas without it
1. Select `A2:O31`.
2. Open New Rule > Custom Formula.
3. Enter `E2>500` without a leading equals sign.
4. Choose a visible fill and click OK.
5. Expected: formula is auto-prefixed or OK is disabled.
6. Actual: rule saves, but evaluator ignores formulas that do not start with `=`.

#### CF-093 - Common functions like `IF` are unsupported
1. Select `A2:O31`.
2. Open New Rule > Custom Formula.
3. Enter `=IF(E2>500,TRUE,FALSE)`.
4. Click OK.
5. Expected: common spreadsheet functions evaluate or show unsupported warning.
6. Actual: minimal parser returns null for unsupported `IF`.

#### CF-094 - Range functions like `SUM(E2:E31)` are unsupported
1. Select `A2:O31`.
2. Create Custom Formula `=SUM(E2:E31)>1000`.
3. Click OK and inspect formatting.
4. Expected: range formula evaluates or is rejected.
5. Actual: tokenizer/parser does not support range references.

#### CF-095 - `ISERROR` is unsupported
1. Select `M2:M31`.
2. Create Custom Formula `=ISERROR(M2)`.
3. Click OK.
4. Expected: error-check formula formats error-like cells.
5. Actual: `ISERROR` is not in the supported function subset.

#### CF-096 - Division by zero returns 0 instead of error
1. Select `A2:A31`.
2. Create Custom Formula `=1/0`.
3. Click OK.
4. Expected: division by zero behaves as a formula error/false.
5. Actual: parser returns 0 for division by zero.

#### CF-097 - String literals do not support escaped quotes
1. Select `L2:L31`.
2. Create Custom Formula `=L2="Alpha ""quoted"""`.
3. Click OK.
4. Expected: Excel-style escaped quotes parse correctly.
5. Actual: tokenizer stops at the first closing quote.

#### CF-098 - Absolute/relative refs clamp below row/col 1
1. Select `A2:A31`.
2. Create Custom Formula `=A1>0`.
3. Inspect how the formula shifts for lower rows.
4. Expected: invalid shifted references behave like spreadsheet errors.
5. Actual: reference adjustment clamps row/col to 1.

#### CF-099 - Formula parser skips unknown characters silently
1. Select `E2:E31`.
2. Create Custom Formula `=E2>500;TRUE`.
3. Click OK.
4. Expected: invalid formula is rejected or evaluates false.
5. Actual: tokenizer skips unknown semicolon and may evaluate a partial formula.

#### CF-100 - Formula comparisons coerce non-numeric text to zero
1. Select `L2:L31`.
2. Create Custom Formula `=L2>0`.
3. Click OK and inspect text cells.
4. Expected: text numeric comparison errors or evaluates false consistently.
5. Actual: `toNum("alpha")` returns 0, causing spreadsheet-inaccurate comparisons.

#### CF-101 - Formula does not support sheet-qualified references
1. Select `A2:A31`.
2. Create Custom Formula `=Sheet1!E2>500`.
3. Click OK.
4. Expected: cross-sheet references work or are rejected.
5. Actual: `!` and sheet names are unsupported/skipped.

#### CF-102 - Formula does not support named ranges
1. Select `A2:A31`.
2. Create Custom Formula `=SalesAmount>500`.
3. Click OK.
4. Expected: named ranges resolve or validation fails.
5. Actual: identifier returns null unless it is a supported function or boolean.

### Manage, Clear, Priority, And Persistence

#### CF-103 - Clear Rules from Selected Cells can issue many parallel mutations with no error UI
1. Create several overlapping and disjoint rules on `E2:E31`, `J2:J31`, and `L2:L31`.
2. Select `E2:E10`.
3. Choose Data > Conditional Format > Clear Rules > Clear Rules from Selected Cells.
4. Simulate network failure or observe behavior on slow network.
5. Expected: user sees progress and failures are surfaced.
6. Actual: code fires `Promise.all` and only refreshes cache on success, with no user-facing error state.

#### CF-104 - Clear selected cells does not optimistically refresh when there are no mutations
1. Create an API-only rule with unsupported range such as `E:E`.
2. Select `E2:E10`.
3. Choose Clear Rules from Selected Cells.
4. Inspect Manage Conditional Formatting.
5. Expected: UI explains no clearable matching rule was found.
6. Actual: unsupported range returns keep and the user gets no feedback.

#### CF-105 - Delete rule has no confirmation
1. Create any conditional-formatting rule.
2. Open Manage Conditional Formatting.
3. Click the delete icon on the rule row.
4. Expected: destructive delete asks for confirmation or supports undo.
5. Actual: delete request fires immediately.

#### CF-106 - Clear All has no confirmation
1. Create multiple rules.
2. Open Manage Conditional Formatting.
3. Click Clear All.
4. Expected: destructive bulk action asks for confirmation.
5. Actual: all sheet rules are cleared immediately.

#### CF-107 - Enable/disable has no loading or error state
1. Create a visible rule.
2. Open Manage Conditional Formatting.
3. Toggle the Enabled checkbox while network is slow or blocked.
4. Expected: checkbox shows pending state and reverts or reports failure.
5. Actual: mutation fires without row-level loading/error handling.

#### CF-108 - Reorder has no loading or error state
1. Create three rules on the same range.
2. Open Manage Conditional Formatting.
3. Rapidly click Move up/down on multiple rows.
4. Refresh the page and inspect final order.
5. Expected: reorder calls are serialized or disabled while pending.
6. Actual: multiple reorder calls can race.

#### CF-109 - Create/edit closes panel before persistence completes
1. Open New Rule on `E2:E31`.
2. Configure any valid rule.
3. Simulate API failure or disconnect network before clicking OK.
4. Click OK.
5. Expected: panel remains open or displays save failure.
6. Actual: panel closes immediately after triggering mutation.

#### CF-110 - Manage dialog lists only current sheet rules, with no scope selector
1. Create rules on Sheet 1.
2. Create separate rules on Sheet 2.
3. Open Manage Conditional Formatting on Sheet 1.
4. Look for scope options such as current selection, current sheet, or workbook.
5. Expected: scope selector exists if workbook-level management parity is required.
6. Actual: dialog only lists current sheet rules.

#### CF-111 - Preview chip does not represent color scales accurately
1. Apply a color scale to `E2:E31`.
2. Open Manage Conditional Formatting.
3. Inspect the preview chip for the color scale rule.
4. Expected: preview shows the gradient/preset.
5. Actual: preview is simplified and does not represent the actual gradient.

#### CF-112 - Preview chip does not represent custom formula text/styles fully
1. Create a Custom Formula rule with fill plus bold/italic/underline options.
2. Open Manage Conditional Formatting.
3. Inspect the rule preview chip.
4. Expected: preview reflects the selected custom styles.
5. Actual: preview is simplified and does not show all custom text styles.

## Highest Priority Regression Suite

Run these first after fixes:

1. Data bar rendering: apply gradient, solid, mixed positive/negative, all zero, bars-only to `E2:E31`.
2. Icon rendering: apply dropdown icon set, panel icon set, reverse order, icon-only, invalid thresholds to `F2:F31`.
3. Priority: create red fill `E2:E31 > 500`, color scale on `E2:E31`, toggle stop-if-true, reorder rules.
4. Range validation: try `E:E`, `2:31`, `Sheet1!E2:E31`, `A0:A5`, `bad-range`, and `E2:E31,J2:J31`.
5. API validation: invalid rule type/operator/range/priority/value arity/preset ids.
6. Formula validation: no equals prefix, unsupported function, range formula, relative/absolute references.
7. Date handling: Today, This Week, Last Month with rows 15-17 and timezone changes.
8. Clear selected cells: full overlap, partial overlap, no overlap, multi-range overlap.

## Notes

The report intentionally uses one dataset so every finding can be recreated without switching fixtures. Some findings are strict product-parity bugs, while others are validation or robustness bugs where the current app saves a rule that later does nothing or renders incorrectly.

# Pivot Table QA Report

Date: 2026-06-02
Scope: Pivot table creation, field panel, display panel, renderer, local compute engine, frontend hooks, and backend pivot-table API/service/schema.
Dataset: `docs/qa/pivot-table-test-dataset.csv`

## Test Data Setup

1. Create or open a workbook in the Sheets editor.
2. Paste/import `docs/qa/pivot-table-test-dataset.csv` into `Sheet1!A1:S37`.
3. Keep row 1 as headers.
4. Use `Insert > PivotTable`.
5. For existing-sheet placement, use `Sheet1!U2` unless the finding specifies a different destination.
6. Unless otherwise stated, use source range `A1:S37`.

## Dataset Notes

The dataset intentionally includes normal numeric rows, duplicate dimensions, blank dimensions, blank numeric cells, formatted numeric strings (`"1,250"`, `$1800`, `(1200)`), percent strings, returned/cancelled rows, and an error-like `#N/A` marker. These values are reused across all pivot permutations.

## Summary

Total findings: 112

Primary bug classes:

- Source range and destination validation defects.
- Multi-field pivot computation gaps.
- Unsupported aggregation and value display modes.
- Incorrect handling of formatted numeric values, blanks, text, and errors.
- Incorrect totals caused by aggregating already aggregated cells.
- Filters that cannot represent blank values and cannot refresh dynamically.
- Display-tab settings that persist but do not affect the rendered pivot.
- Backend accepts malformed JSON and invalid pivot configs.
- Renderer/interaction gaps such as nonfunctional header dropdowns and overlapping pivots.

## Findings

#### PT-001 - Source range `A0:S37` can be submitted instead of being rejected

Severity: High
Area: Source range validation

Steps to reproduce:
1. Load the dataset into `Sheet1!A1:S37`.
2. Open `Insert > PivotTable`.
3. In the source range field, type `A0:S37`.
4. Choose existing sheet destination `U2`.
5. Confirm and observe the pivot placeholder/fields panel.

Expected: The app rejects row zero with a clear validation message before creating a pivot.
Actual: The backend schema only checks `source_range` length, so invalid A1 text can be persisted.

#### PT-002 - Source range `A1:S0` can be submitted instead of being rejected

Severity: High
Area: Source range validation

Steps to reproduce:
1. Load the dataset.
2. Open `Insert > PivotTable`.
3. Enter `A1:S0` as the source range.
4. Place the pivot at `U2`.
5. Confirm.

Expected: The range is blocked because the ending row is invalid.
Actual: The saved pivot can contain an invalid range and later renders as empty or falls back unexpectedly.

#### PT-003 - Source range `0:10` can be saved although whole-row row zero is invalid

Severity: Medium
Area: Source range validation

Steps to reproduce:
1. Load the dataset.
2. Open the pivot create dialog.
3. Type `0:10` in the source range field.
4. Confirm to `U2`.
5. Reopen the fields panel.

Expected: Whole-row ranges with row zero are rejected.
Actual: The backend accepts arbitrary non-empty source range text.

#### PT-004 - Source range `A:S` can create an oversized pivot source

Severity: High
Area: Performance/range validation

Steps to reproduce:
1. Load the dataset.
2. Open `Insert > PivotTable`.
3. Enter `A:S` as the source range.
4. Confirm to `U2`.
5. Add `Region` to Rows and `Revenue` to Values.

Expected: Whole-column pivot sources are either supported safely with virtualization/server compute or rejected with a size limit.
Actual: The current stack has no backend source-size guard; frontend range handling can attempt large or inconsistent source evaluation.

#### PT-005 - Malformed range text `hello` can be persisted

Severity: High
Area: Source range validation

Steps to reproduce:
1. Load the dataset.
2. Open the pivot create dialog.
3. Replace the source range with `hello`.
4. Confirm to `U2`.
5. Reopen the pivot fields panel.

Expected: Only valid A1/source references can be saved.
Actual: `source_range` accepts any non-empty string up to 255 characters.

#### PT-006 - Cross-sheet source range is not verified against an existing sheet

Severity: High
Area: Source range validation

Steps to reproduce:
1. Load the dataset only on `Sheet1`.
2. Open `Insert > PivotTable`.
3. Enter `MissingSheet!A1:S37`.
4. Place the pivot on the current sheet.
5. Confirm.

Expected: The app rejects missing source sheets.
Actual: The backend stores the text and the renderer cannot resolve the intended sheet.

#### PT-007 - Source range can point to the pivot output destination

Severity: High
Area: Source/destination collision

Steps to reproduce:
1. Load the dataset.
2. Open `Insert > PivotTable`.
3. Use source range `A1:S37`.
4. Set destination to `A1`.
5. Confirm.

Expected: The app blocks output placement over the source data or asks for confirmation.
Actual: There is no backend collision rule, so the pivot can overlay its own source range.

#### PT-008 - Destination can overlap an existing pivot

Severity: High
Area: Destination validation

Steps to reproduce:
1. Create a pivot at `U2` from `A1:S37`.
2. Add `Region` to Rows and `Revenue` to Values.
3. Create another pivot with destination `U2`.
4. Confirm the second pivot.
5. Observe both renderers.

Expected: The second pivot should be blocked or moved because the destination is occupied.
Actual: Multiple pivot renderers can occupy the same pixel location.

#### PT-009 - Destination can overlap normal sheet values

Severity: Medium
Area: Destination validation

Steps to reproduce:
1. Add any text into `U2:W8`.
2. Open `Insert > PivotTable`.
3. Use source `A1:S37`.
4. Place the pivot at `U2`.
5. Confirm.

Expected: The app warns before covering existing cells.
Actual: The overlay renders above existing data without preventing the conflict.

#### PT-010 - Anchor row and column have no spreadsheet upper-bound validation

Severity: Medium
Area: Destination validation

Steps to reproduce:
1. Use API or dev tools to POST a pivot with `anchor_row: 999999999` and `anchor_col: 999999999`.
2. Use source `A1:S37`.
3. Reload the sheet.
4. Inspect the pivot list and renderer.
5. Try to open the pivot.

Expected: Anchor coordinates are limited to supported sheet bounds.
Actual: Schema only enforces `ge=1`; huge anchors can be stored.

#### PT-011 - Field panel creates a pivot even when only display settings are changed

Severity: Medium
Area: Creation lifecycle

Steps to reproduce:
1. Load the dataset.
2. Open `Insert > PivotTable` and confirm with source `A1:S37`, destination `U2`.
3. In the fields panel, do not add any field.
4. Open Display and toggle a theme color.
5. Close the panel and reload.

Expected: Display-only changes before any field selection should not create a persisted empty pivot unless user confirms.
Actual: `handleDisplayChange` creates a pivot with empty JSON zones.

#### PT-012 - Closing an empty newly created pivot leaves a placeholder object

Severity: Medium
Area: Creation lifecycle

Steps to reproduce:
1. Load the dataset.
2. Open `Insert > PivotTable`.
3. Confirm source/destination.
4. Do not add fields.
5. Close the fields panel and reload.

Expected: A never-configured pivot is discarded or the user is asked.
Actual: An empty pivot remains and renders a placeholder.

#### PT-013 - Create flow can persist a blank source range from the old builder

Severity: High
Area: Legacy builder

Steps to reproduce:
1. Open the legacy `PivotBuilderPanel` route/component if exposed by a feature flag.
2. Clear the Source Range input.
3. Notice OK is disabled only by `sourceRange.trim()`.
4. Programmatically trigger create or paste whitespace.
5. Inspect the created payload.

Expected: The create layer validates canonical A1 source range.
Actual: The backend has no range parser, so invalid/blank-like inputs can reach storage if UI guard is bypassed.

#### PT-014 - Duplicate header names collide in field usage state

Severity: High
Area: Field identity

Steps to reproduce:
1. Copy the dataset.
2. Rename `Revenue` header to `Profit` so two columns share `Profit`.
3. Open pivot fields panel.
4. Add the first `Profit` to Values.
5. Try to add the second `Profit` to Rows or Values.

Expected: Fields are identified by column index plus name, so duplicate headers remain selectable independently.
Actual: Usage/removal logic keys by `field.name`, causing duplicate headers to collide.

#### PT-015 - Duplicate headers lose column identity after save

Severity: High
Area: Field identity/backend JSON

Steps to reproduce:
1. Rename `Revenue` to `Profit`.
2. Create a pivot.
3. Add both `Profit` columns using different zones if possible.
4. Reload the workbook.
5. Inspect `rows_json`/`values_json`.

Expected: Saved config preserves the source column index or a stable field id.
Actual: Backend JSON stores only `field`, so duplicate headers cannot round-trip correctly.

#### PT-016 - Blank header fallback is inconsistent between implementations

Severity: Medium
Area: Field derivation

Steps to reproduce:
1. Clear the `Category` header in `H1`.
2. Open the active fields panel.
3. Note the generated fallback name.
4. Open the legacy builder/preview path.
5. Compare the fallback field name.

Expected: Blank headers use one consistent fallback name everywhere.
Actual: Host uses `FieldN`; `deriveHeaderRow` uses `ColN`, causing saved configs to miss fields across paths.

#### PT-017 - Row field second level is ignored

Severity: High
Area: Pivot computation

Steps to reproduce:
1. Create a pivot from `A1:S37`.
2. Add `Region` to Rows.
3. Add `Category` to Rows below `Region`.
4. Add `Revenue` to Values.
5. Observe the rendered pivot.

Expected: Rows should group by `Region > Category`.
Actual: `computePivot` reads only `config.rows[0]`; the second row field is ignored.

#### PT-018 - Row field third level is ignored

Severity: High
Area: Pivot computation

Steps to reproduce:
1. Add `Region`, `Category`, and `Product` to Rows.
2. Add `Revenue` to Values.
3. Sort Rows ascending.
4. Render the pivot.
5. Compare against expected nested groups.

Expected: The pivot shows nested row hierarchy by all three fields.
Actual: Only `Region` affects output.

#### PT-019 - Column field second level is ignored

Severity: High
Area: Pivot computation

Steps to reproduce:
1. Add `Region` to Rows.
2. Add `Quarter` to Columns.
3. Add `Channel` to Columns below `Quarter`.
4. Add `Revenue` to Values.
5. Observe the rendered matrix.

Expected: Columns should group by `Quarter > Channel`.
Actual: `computePivot` reads only `config.cols[0]`; `Channel` is ignored.

#### PT-020 - Multiple value fields are ignored after the first

Severity: High
Area: Pivot computation

Steps to reproduce:
1. Add `Region` to Rows.
2. Add `Revenue` to Values.
3. Add `Profit` to Values.
4. Render the pivot.
5. Compare displayed measures.

Expected: Both `Sum of Revenue` and `Sum of Profit` should render.
Actual: `computePivot` uses only `config.values[0]`.

#### PT-021 - Same numeric field cannot be added twice with different aggregations

Severity: Medium
Area: Field configuration

Steps to reproduce:
1. Add `Region` to Rows.
2. Add `Revenue` to Values.
3. Try to add `Revenue` again for Average.
4. Use the chip popover to change one aggregation.
5. Observe the Values zone.

Expected: A measure can appear multiple times with separate aggregations.
Actual: Zone logic removes by field name and does not support stable `instanceId`.

#### PT-022 - Values-zone `COUNTA` falls back to Sum

Severity: High
Area: Aggregation

Steps to reproduce:
1. Add `Region` to Rows.
2. Add `Status` or `Product` to Values.
3. Open the value chip popover.
4. Select `Count Non-Empty`.
5. Observe the pivot totals.

Expected: Non-empty text rows are counted.
Actual: UI writes `COUNTA`; host lowercases to `counta`; compute engine does not implement it and falls back to `sum`.

#### PT-023 - Values-zone `COUNTUNIQUE` falls back to Sum

Severity: High
Area: Aggregation

Steps to reproduce:
1. Add `Region` to Rows.
2. Add `Product` to Values.
3. Select `Count Unique`.
4. Render the pivot.
5. Compare unique product counts per region.

Expected: Unique product names are counted.
Actual: `countunique` is not supported by `AGGS`, so the result falls back to Sum/zero.

#### PT-024 - Values-zone `MEDIAN` falls back to Sum

Severity: High
Area: Aggregation

Steps to reproduce:
1. Add `Region` to Rows.
2. Add `Revenue` to Values.
3. Select `Median`.
4. Render the pivot.
5. Compare to median revenue per region.

Expected: Median values are calculated.
Actual: `median` is not implemented and falls back to Sum.

#### PT-025 - Count counts blank numeric cells as data

Severity: High
Area: Aggregation/blanks

Steps to reproduce:
1. Add `Region` to Rows.
2. Add `Units` to Values.
3. Set aggregation to Count.
4. Focus on West, which includes row 1028 with blank Units.
5. Compare count against non-blank units.

Expected: Blank Units should not be counted.
Actual: `parseNum` converts blank to `0`, and Count uses array length.

#### PT-026 - Count Numbers ignores actual zero values

Severity: Medium
Area: Aggregation

Steps to reproduce:
1. Add a data row under the dataset with `Units` equal to `0`.
2. Create a pivot with `Region` Rows and `Units` Values.
3. Select `Count Numbers`.
4. Observe the count for that row's region.
5. Compare with spreadsheet count-numbers behavior.

Expected: Numeric zero is counted as a number.
Actual: `count_numbers` filters `v !== 0`, so zero numbers are excluded.

#### PT-027 - Count Numbers counts formatted numeric text incorrectly

Severity: High
Area: Aggregation/formatted values

Steps to reproduce:
1. Add `Region` to Rows.
2. Add `Revenue` to Values.
3. Select `Count Numbers`.
4. Focus on row 1026 `"1,250"` and row 1027 `$1800`.
5. Compare with expected numeric count.

Expected: Formatted numeric strings are counted as numbers.
Actual: `Number("1,250")` and `Number("$1800")` produce non-numeric and are converted to `0`, then excluded.

#### PT-028 - Average includes text/blank values as zero

Severity: High
Area: Aggregation/blanks

Steps to reproduce:
1. Add `Region` to Rows.
2. Add `Units` to Values.
3. Select `Average`.
4. Inspect West, including row 1028 blank Units.
5. Compare with average over non-blank numeric Units only.

Expected: Blank/non-numeric values are ignored for Average.
Actual: They become `0` and lower the average.

#### PT-029 - Sum treats comma-formatted revenue as zero

Severity: High
Area: Numeric parsing

Steps to reproduce:
1. Add `Region` to Rows.
2. Add `Revenue` to Values as Sum.
3. Inspect North.
4. Include row 1026 with `"1,250"`.
5. Compare expected North revenue with rendered North revenue.

Expected: `"1,250"` contributes 1250.
Actual: It contributes 0.

#### PT-030 - Sum treats currency text `$1800` as zero

Severity: High
Area: Numeric parsing

Steps to reproduce:
1. Add `Region` to Rows.
2. Add `Revenue` to Values as Sum.
3. Inspect South.
4. Include row 1027 with `$1800`.
5. Compare expected South revenue.

Expected: `$1800` contributes 1800.
Actual: It contributes 0.

#### PT-031 - Parenthesized negative revenue is not parsed

Severity: High
Area: Numeric parsing

Steps to reproduce:
1. Add `Region` to Rows.
2. Add `Revenue` to Values as Sum.
3. Inspect North.
4. Include row 1030 with `(1200)`.
5. Compare expected revenue with negative 1200 contribution.

Expected: `(1200)` is treated as -1200.
Actual: It is converted to 0.

#### PT-032 - Percent text cannot be summarized numerically

Severity: Medium
Area: Numeric parsing

Steps to reproduce:
1. Add `Region` to Rows.
2. Add `Discount %` to Values.
3. Select Average.
4. Render the pivot.
5. Compare with expected average discount.

Expected: `5%` contributes 0.05 or 5 consistently based on product format rules.
Actual: Percent strings become zero because `Number("5%")` fails.

#### PT-033 - Product aggregation becomes zero when a bucket has blanks/text

Severity: Medium
Area: Aggregation

Steps to reproduce:
1. Add `Region` to Rows.
2. Add `Units` to Values.
3. Select Product.
4. Inspect West, which has a blank Units row.
5. Compare expected product over numeric values.

Expected: Blank values are ignored or handled per spreadsheet pivot rules.
Actual: Blank converts to 0, making product 0.

#### PT-034 - Min aggregation can return zero from text instead of actual minimum

Severity: High
Area: Aggregation

Steps to reproduce:
1. Add `Region` to Rows.
2. Add `Revenue` to Values.
3. Select Min.
4. Inspect regions with formatted revenue strings.
5. Compare actual minimum numeric revenue.

Expected: Min uses only numeric values.
Actual: Formatted strings become 0 and can become the false minimum.

#### PT-035 - Max aggregation ignores formatted numeric highs

Severity: Medium
Area: Aggregation

Steps to reproduce:
1. Add `Region` to Rows.
2. Add `Revenue` to Values.
3. Select Max.
4. Inspect South row 1027 `$1800`.
5. Compare with expected max.

Expected: `$1800` participates as 1800.
Actual: It becomes 0 and may be ignored as a maximum.

#### PT-036 - Standard deviation includes generated zeros for blanks/text

Severity: High
Area: Aggregation/statistics

Steps to reproduce:
1. Add `Region` to Rows.
2. Add `Units` to Values.
3. Select StdDev.
4. Inspect West or any bucket with blank/formatted values.
5. Compare with sample standard deviation over numeric values.

Expected: Non-numeric/blank cells are ignored.
Actual: They are coerced to zero and distort the result.

#### PT-037 - Variance includes generated zeros for blanks/text

Severity: High
Area: Aggregation/statistics

Steps to reproduce:
1. Add `Region` to Rows.
2. Add `Revenue` to Values.
3. Select Var.
4. Inspect North/South buckets with formatted numeric text.
5. Compare with variance over valid numbers.

Expected: Only valid numeric values are used.
Actual: Invalid numeric strings become 0.

#### PT-038 - `show_as: percent_of_total` is stored but not applied

Severity: High
Area: Show Values As

Steps to reproduce:
1. Create a pivot with `Region` Rows and `Revenue` Values.
2. Use API/dev tools to set `values_json` to `[{"field":"Revenue","summarize_by":"sum","show_as":"percent_of_total"}]`.
3. Reload the sheet.
4. Observe the pivot values.
5. Compare with percentage of grand total.

Expected: Values render as percentages of total.
Actual: `computePivot` ignores `show_as` entirely.

#### PT-039 - `show_as: percent_of_row` is stored but not applied

Severity: High
Area: Show Values As

Steps to reproduce:
1. Create a matrix pivot with `Region` Rows, `Quarter` Columns, `Revenue` Values.
2. Patch `values_json` to use `show_as:"percent_of_row"`.
3. Reload.
4. Inspect row percentages.
5. Compare each row total to 100%.

Expected: Each row sums to 100%.
Actual: Raw aggregated revenue remains displayed.

#### PT-040 - `show_as: percent_of_col` is stored but not applied

Severity: High
Area: Show Values As

Steps to reproduce:
1. Create `Region` Rows, `Quarter` Columns, `Revenue` Values.
2. Patch `values_json` to `show_as:"percent_of_col"`.
3. Reload.
4. Inspect each Quarter column.
5. Compare with expected column percentages.

Expected: Each column sums to 100%.
Actual: Raw values remain.

#### PT-041 - `show_as: difference_from` is stored without base field/item support

Severity: High
Area: Show Values As

Steps to reproduce:
1. Create `Region` Rows and `Revenue` Values.
2. Patch `values_json` to `show_as:"difference_from"`.
3. Reload.
4. Inspect values.
5. Compare with expected difference from base item.

Expected: UI/API requires base field and base item, then computes the difference.
Actual: Schema allows the mode but stores no base field/item and compute ignores it.

#### PT-042 - `show_as: running_total` is stored but not applied

Severity: Medium
Area: Show Values As

Steps to reproduce:
1. Create `Order Date` Rows and `Revenue` Values.
2. Patch `values_json` to `show_as:"running_total"`.
3. Reload.
4. Observe the row values.
5. Compare with cumulative totals by date.

Expected: Values accumulate by row order.
Actual: Normal sums render.

#### PT-043 - `show_as: index` is stored but not applied

Severity: Medium
Area: Show Values As

Steps to reproduce:
1. Create `Region` Rows, `Quarter` Columns, `Revenue` Values.
2. Patch `values_json` to `show_as:"index"`.
3. Reload.
4. Inspect matrix values.
5. Compare with pivot index calculation.

Expected: Index calculation is displayed.
Actual: Raw sums are displayed.

#### PT-044 - Grand total for Average is average of row averages, not raw average

Severity: Critical
Area: Totals

Steps to reproduce:
1. Add `Region` to Rows.
2. Add `Revenue` to Values.
3. Select Average.
4. Compare Grand Total with average of all valid revenue records.
5. Observe rendered Grand Total.

Expected: Grand Total average is calculated from all source rows.
Actual: `grandTotal` aggregates `rowTotals`, which are already aggregated.

#### PT-045 - Column totals for Average are averages of row aggregates

Severity: Critical
Area: Totals

Steps to reproduce:
1. Add `Region` to Rows.
2. Add `Quarter` to Columns.
3. Add `Revenue` to Values as Average.
4. Compare Q1 and Q2 grand totals with raw-record averages.
5. Observe displayed column totals.

Expected: Column totals use all raw records in that column bucket.
Actual: `colTotals` aggregate matrix cells, not raw source values.

#### PT-046 - Row totals for Max can be wrong across column buckets

Severity: High
Area: Totals

Steps to reproduce:
1. Add `Region` to Rows.
2. Add `Quarter` to Columns.
3. Add `Revenue` to Values as Max.
4. Compare each row total with max revenue for that region.
5. Observe row total.

Expected: Row total is max over all raw records for that region.
Actual: It applies Max over already aggregated quarter maxima, which is only accidentally correct for some data and fails for other aggregations/configs.

#### PT-047 - Grand total for Count counts row groups instead of source rows

Severity: Critical
Area: Totals

Steps to reproduce:
1. Add `Region` to Rows.
2. Add `Order ID` to Values.
3. Select Count.
4. Compare Grand Total with 36 data rows.
5. Observe rendered Grand Total.

Expected: Grand Total count is 36.
Actual: Grand Total is derived from row totals and can count groups instead of records.

#### PT-048 - Grand total for Product multiplies row products

Severity: High
Area: Totals

Steps to reproduce:
1. Add `Region` to Rows.
2. Add `Units` to Values.
3. Select Product.
4. Inspect Grand Total.
5. Compare with product of all source Units.

Expected: Product is based on source values.
Actual: It multiplies row-level products and includes generated zeros.

#### PT-049 - Count aggregation on text fields returns zero-like results in old builder preview

Severity: Medium
Area: Legacy builder/preview

Steps to reproduce:
1. Open the legacy `PivotBuilderPanel` if reachable.
2. Drag `Region` to Rows.
3. Drag `Status` to Values.
4. Try Count.
5. Inspect preview.

Expected: Text field count returns record counts.
Actual: Preview numeric parser converts text to 0 and value UI does not provide a reliable text count path.

#### PT-050 - No aggregation validation prevents invalid `summarize_by`

Severity: High
Area: Backend validation

Steps to reproduce:
1. Create a pivot normally.
2. PATCH `values_json` to `[{"field":"Revenue","summarize_by":"explode","show_as":"normal"}]`.
3. Reload.
4. Inspect the pivot.
5. Observe server response.

Expected: Backend rejects unsupported aggregation with 422/400.
Actual: `values_json` is a plain string and invalid config is stored.

#### PT-051 - Filters cannot filter for blank Region

Severity: High
Area: Filters

Steps to reproduce:
1. Add `Region` to Filters.
2. Open the Region filter chip.
3. Look for a blank item from row 1031.
4. Try to select only blank.
5. Apply the filter.

Expected: Blank values are selectable as `(blank)`.
Actual: The filter popover excludes null/empty values from `uniqueValues`.

#### PT-052 - Filters cannot filter for blank Category

Severity: High
Area: Filters

Steps to reproduce:
1. Add `Category` to Filters.
2. Open the filter chip.
3. Look for row 1032's blank Category.
4. Try to filter only blank.
5. Apply.

Expected: `(blank)` is available.
Actual: Blank values are excluded from the picker.

#### PT-053 - Clearing all filter values produces an impossible empty pivot without warning

Severity: Medium
Area: Filters UX

Steps to reproduce:
1. Add `Region` to Filters.
2. Open the Region filter.
3. Click Clear.
4. Click OK.
5. Observe the pivot.

Expected: The UI warns that no items are selected or offers a visible all/none state.
Actual: It stores an empty selected list and the pivot silently returns no rows.

#### PT-054 - Selecting all filter values stores `undefined`, losing explicit selection state

Severity: Low
Area: Filters persistence

Steps to reproduce:
1. Add `Region` to Filters.
2. Open the Region filter.
3. Click Select all.
4. Click OK.
5. Inspect saved `filters_json`.

Expected: The saved state can distinguish explicit all-selected from no filter.
Actual: `selectedValues` becomes undefined, so no explicit selection is persisted.

#### PT-055 - Filter values do not include formatted numeric display normalization

Severity: Medium
Area: Filters

Steps to reproduce:
1. Add `Revenue` to Filters.
2. Open the Revenue filter.
3. Observe values for row 1026 `"1,250"` and normal `1250` rows.
4. Select one of them.
5. Observe filtered rows.

Expected: Equivalent numeric values can be grouped or normalized consistently.
Actual: Filter matching is exact string matching, so `1250` and `1,250` are different.

#### PT-056 - Filter value matching does not trim whitespace

Severity: Medium
Area: Filters

Steps to reproduce:
1. Add a duplicate row where `Region` is `North ` with trailing space.
2. Add `Region` to Filters.
3. Open the filter picker.
4. Select `North`.
5. Observe whether `North ` is included.

Expected: Text dimensions are normalized or shown distinctly with clear labels.
Actual: Matching is raw string-based and can split visually identical items.

#### PT-057 - Filter picker unique values are sorted lexicographically for numeric fields

Severity: Low
Area: Filters UX

Steps to reproduce:
1. Add `Units` to Filters.
2. Open the Units filter.
3. Review value order.
4. Compare `1`, `10`, `11`, `12`, `2`.
5. Select values.

Expected: Numeric values sort numerically.
Actual: Values are converted to strings and sorted lexicographically.

#### PT-058 - Report filter area does not render above the pivot output

Severity: Medium
Area: Renderer

Steps to reproduce:
1. Add `Status` to Filters.
2. Add `Region` to Rows and `Revenue` to Values.
3. Select only `Closed`.
4. Render the pivot.
5. Look above the pivot body.

Expected: Report filter fields are displayed so users know the active filter.
Actual: Renderer applies filters but does not render filter labels/dropdowns.

#### PT-059 - Header dropdown caret is nonfunctional

Severity: Medium
Area: Renderer interaction

Steps to reproduce:
1. Create `Region` Rows and `Revenue` Values.
2. Click the caret in the `Region` header.
3. Try to sort/filter from the grid.
4. Click the value header caret.
5. Observe behavior.

Expected: Header caret opens a pivot sort/filter menu.
Actual: The caret is purely visual and has no click handler.

#### PT-060 - Data refreshed button is disabled

Severity: Medium
Area: Refresh

Steps to reproduce:
1. Create a pivot with `Region` Rows and `Revenue` Values.
2. Change row 1001 Revenue from `2400` to `9999`.
3. Open the fields panel.
4. Click or inspect `Data refreshed`.
5. Observe pivot refresh behavior.

Expected: The refresh control updates pivot data or clearly states auto-refresh behavior.
Actual: The control is disabled and marked coming soon.

#### PT-061 - Pivot does not persist a refresh timestamp

Severity: Low
Area: Refresh

Steps to reproduce:
1. Create a pivot.
2. Modify source data.
3. Reload.
4. Open fields panel.
5. Look for last refresh status.

Expected: Pivot displays accurate refresh status.
Actual: There is no persisted refresh timestamp/model field.

#### PT-062 - Source range picker button is disabled

Severity: Medium
Area: Source editing

Steps to reproduce:
1. Create a pivot.
2. Open the fields panel.
3. Locate the source range input.
4. Click the range-picker icon.
5. Try to select a new range.

Expected: User can update source range from the grid.
Actual: The range picker is disabled.

#### PT-063 - Source range input is read-only in the fields panel

Severity: Medium
Area: Source editing

Steps to reproduce:
1. Create a pivot from `A1:S37`.
2. Open fields panel.
3. Click the source range input.
4. Try to edit it to `A1:S20`.
5. Save or close.

Expected: Source range can be edited or a clear edit command exists.
Actual: Input is read-only.

#### PT-064 - Calculated Field button is disabled

Severity: Medium
Area: Calculated fields

Steps to reproduce:
1. Create a pivot.
2. Open the fields panel.
3. Click `Calculated Field`.
4. Try to create `Margin = Profit / Revenue`.
5. Observe the control.

Expected: Calculated fields can be created or hidden until implemented.
Actual: The visible button is disabled.

#### PT-065 - Slicer menu item is disabled

Severity: Low
Area: Pivot companion features

Steps to reproduce:
1. Open `Insert > PivotTable`.
2. Open the pivot table popover.
3. Locate `Slicer`.
4. Try to click it.
5. Observe the tooltip.

Expected: Either slicers work or the item is hidden from released UI.
Actual: Slicer is visible but disabled.

#### PT-066 - Layout setting `tabular` does not change renderer layout

Severity: High
Area: Display settings

Steps to reproduce:
1. Add `Region` and `Category` to Rows.
2. Add `Revenue` to Values.
3. Open Display.
4. Choose Tabular layout.
5. Observe rendered pivot.

Expected: Each row field appears in its own column.
Actual: Renderer only uses `config.rows[0]` and has no tabular layout rendering.

#### PT-067 - Layout setting `outline` does not change renderer layout

Severity: High
Area: Display settings

Steps to reproduce:
1. Add `Region` and `Category` to Rows.
2. Add `Revenue` to Values.
3. Choose Outline layout.
4. Reload the sheet.
5. Compare layout.

Expected: Outline layout changes indentation/field placement.
Actual: Stored `layout` does not affect the renderer.

#### PT-068 - Compact layout does not indent nested row fields

Severity: High
Area: Display settings

Steps to reproduce:
1. Add `Region`, `Category`, and `Product` to Rows.
2. Add `Revenue` to Values.
3. Choose Compact layout.
4. Observe row labels.
5. Compare with expected nested compact labels.

Expected: Nested levels appear with indentation/expand hierarchy.
Actual: Only first row field renders.

#### PT-069 - Theme color selection has no visual effect on pivot renderer

Severity: Medium
Area: Display settings

Steps to reproduce:
1. Create a pivot.
2. Open Display.
3. Click each theme color swatch.
4. Observe the rendered pivot table.
5. Reload and observe again.

Expected: Header/border/banding colors change.
Actual: `theme_color_index` persists but renderer uses hardcoded colors.

#### PT-070 - Show Subtotals toggle has no effect

Severity: High
Area: Display settings/subtotals

Steps to reproduce:
1. Add `Region` and `Category` to Rows.
2. Add `Revenue` to Values.
3. Open Display.
4. Toggle Subtotals off and on.
5. Observe pivot rows.

Expected: Subtotal rows appear/disappear for outer row fields.
Actual: No subtotals are rendered at all.

#### PT-071 - Row field `show_subtotals` is always saved true from panel

Severity: Medium
Area: Display settings/subtotals

Steps to reproduce:
1. Add `Region` to Rows.
2. Open chip context/popover if available.
3. Try to disable subtotals for that field.
4. Save and inspect `rows_json`.
5. Compare with display toggle.

Expected: Field-level subtotal preference persists.
Actual: Host always writes `show_subtotals: true`.

#### PT-072 - Show Row Headers toggle has no effect

Severity: Medium
Area: Display settings

Steps to reproduce:
1. Create a pivot with `Region` Rows and `Revenue` Values.
2. Open Display.
3. Toggle row headers off.
4. Observe renderer.
5. Reload and observe.

Expected: Row header labels are hidden.
Actual: Renderer ignores `show_row_headers`.

#### PT-073 - Show Column Headers toggle has no effect

Severity: Medium
Area: Display settings

Steps to reproduce:
1. Create `Region` Rows, `Quarter` Columns, `Revenue` Values.
2. Open Display.
3. Toggle column headers off.
4. Observe renderer.
5. Reload.

Expected: Column header labels are hidden.
Actual: Renderer ignores `show_column_headers`.

#### PT-074 - Repeat item labels setting has no effect

Severity: Medium
Area: Display settings

Steps to reproduce:
1. Add `Region` and `Category` to Rows.
2. Add `Revenue` to Values.
3. Open Display.
4. Select Repeat item labels.
5. Observe row labels.

Expected: Outer labels repeat in tabular/outline layouts.
Actual: Nested rows are not rendered and setting is ignored.

#### PT-075 - Insert blank row below each item has no effect

Severity: Medium
Area: Display settings

Steps to reproduce:
1. Create a pivot with `Region` Rows and `Revenue` Values.
2. Open Display.
3. Enable `Insert a blank row below each item`.
4. Observe output.
5. Reload.

Expected: Blank separator rows appear.
Actual: Renderer ignores `insert_blank_row`.

#### PT-076 - Show expand/collapse buttons has no effect

Severity: Medium
Area: Display settings

Steps to reproduce:
1. Add `Region` and `Category` to Rows.
2. Add `Revenue` to Values.
3. Open Display.
4. Toggle `Show expand/collapse buttons`.
5. Observe row hierarchy.

Expected: Expand/collapse controls appear/disappear.
Actual: No hierarchy buttons are rendered.

#### PT-077 - Empty cell replacement text is ignored

Severity: Medium
Area: Display settings

Steps to reproduce:
1. Create `Region` Rows, `Quarter` Columns, `Revenue` Values.
2. Choose a combination with no records.
3. Open Display.
4. Enable `For empty cells show` and enter `0.00`.
5. Observe empty matrix cells.

Expected: Empty cells show configured text.
Actual: Compute returns numeric 0 and renderer does not use `empty_cell_text`.

#### PT-078 - Error value replacement text is ignored

Severity: Medium
Area: Display settings

Steps to reproduce:
1. Use row 1029 `Error Flag` value `#N/A`.
2. Add `Region` Rows and `Error Flag` Values.
3. Enable `For error values show` with text `ERR`.
4. Render the pivot.
5. Observe output.

Expected: Errors display as configured replacement text.
Actual: Error text is parsed as zero and replacement setting is ignored.

#### PT-079 - Autofit column width on update has no effect

Severity: Low
Area: Display settings

Steps to reproduce:
1. Create a pivot.
2. Add `Customer Segment` or long field names to Rows.
3. Enable Autofit column width.
4. Update source data or fields.
5. Observe column width.

Expected: Pivot columns resize to content on update.
Actual: Renderer uses fixed `ROW_LABEL_W` and `VALUE_COL_W`.

#### PT-080 - Preserve cell formatting setting has no effect

Severity: Low
Area: Display settings

Steps to reproduce:
1. Create a pivot.
2. Format cells under/around the pivot manually.
3. Open Display and toggle Preserve cell formatting off/on.
4. Change a field.
5. Observe formatting.

Expected: Formatting persistence changes according to the toggle.
Actual: Pivot is an overlay table and does not interact with cell formatting.

#### PT-081 - Grand Total Columns toggle is hidden for row-only value pivots by renderer logic

Severity: Medium
Area: Display settings/grand totals

Steps to reproduce:
1. Add `Region` to Rows.
2. Add `Revenue` to Values.
3. Toggle Columns grand total on.
4. Render pivot.
5. Compare with setting state.

Expected: UI setting behavior is clear and consistent with product spec.
Actual: Renderer forces grand total column only when a column field exists, so the setting appears ineffective in row/value pivots.

#### PT-082 - Rows-only pivot preview requires Values even though renderer supports row-only

Severity: Medium
Area: Preview consistency

Steps to reproduce:
1. Open legacy builder preview if reachable.
2. Drag `Region` to Rows only.
3. Leave Values empty.
4. Observe preview message.
5. Compare saved renderer behavior for row-only pivots.

Expected: Preview and renderer support the same row-only mode.
Actual: Preview says to drag at least one field to Values.

#### PT-083 - Preview caps rows/columns but grand totals can be misleading

Severity: Low
Area: Preview

Steps to reproduce:
1. Create a matrix with `City` Rows and `Product` Columns.
2. Add `Revenue` Values.
3. Open preview.
4. Notice only 5x5 body displays.
5. Compare grand totals with hidden rows/columns.

Expected: Preview clearly distinguishes full-result totals from visible subset totals.
Actual: Totals render beside a truncated body and can be misread as visible-subset totals.

#### PT-084 - Sorting `none` still sorts ascending in compute engine

Severity: High
Area: Sorting

Steps to reproduce:
1. Add `Region` to Rows.
2. Open row chip sort menu.
3. Select Manual.
4. Render pivot.
5. Compare row order to source data first-seen order.

Expected: Manual preserves source order.
Actual: Sort value `none` still goes through ascending `localeCompare`.

#### PT-085 - Date row labels sort lexicographically instead of chronologically

Severity: Medium
Area: Sorting

Steps to reproduce:
1. Add `Order Date` to Rows.
2. Add `Revenue` to Values.
3. Sort ascending.
4. Inspect date order.
5. Add a non-padded date like `2026-6-2` and reload.

Expected: Dates sort by date value.
Actual: Labels are strings and sorted lexicographically.

#### PT-086 - Numeric row labels sort lexicographically instead of numerically

Severity: Medium
Area: Sorting

Steps to reproduce:
1. Add `Units` to Rows.
2. Add `Revenue` to Values.
3. Sort ascending.
4. Observe order of `1`, `10`, `11`, `12`, `2`.
5. Compare numeric order.

Expected: Numeric dimensions sort numerically.
Actual: `localeCompare` sorts labels as text.

#### PT-087 - Sort by value is not supported

Severity: Medium
Area: Sorting

Steps to reproduce:
1. Add `Region` to Rows.
2. Add `Revenue` to Values.
3. Try to sort regions by Sum of Revenue descending.
4. Use row chip menu.
5. Observe available options.

Expected: Pivot labels can sort by value totals.
Actual: UI type includes `sortByValue`, but popover only supports label sort.

#### PT-088 - Row/column context menu can move fields but compute still ignores lower levels

Severity: High
Area: Field configuration

Steps to reproduce:
1. Add `Region` and `Category` to Rows.
2. Use context menu to move `Category` to beginning.
3. Save and observe pivot.
4. Move it down again.
5. Observe output.

Expected: Reordering row fields changes grouping.
Actual: Only the first row field is used, so lower-level reordering has partial/no effect.

#### PT-089 - Moving a field between zones removes all same-name duplicates

Severity: High
Area: Field identity

Steps to reproduce:
1. Duplicate a header name in the dataset.
2. Add both same-name fields to different zones if possible.
3. Move one chip to another zone.
4. Observe the other chip.
5. Save and reload.

Expected: Only the selected field instance moves.
Actual: Move/remove code filters by name and removes all same-name entries.

#### PT-090 - `isNumeric` detection only samples the first data row

Severity: Medium
Area: Field detection

Steps to reproduce:
1. Move row 1028 with blank Units to become first data row under headers.
2. Open pivot fields panel.
3. Observe `Units` default target when checkbox is clicked.
4. Click `Units`.
5. Observe zone placement.

Expected: Numeric detection scans enough rows to classify the column correctly.
Actual: It checks only `bounds.startRow + 1`.

#### PT-091 - Numeric text with comma is classified as non-numeric if sampled first

Severity: Medium
Area: Field detection

Steps to reproduce:
1. Move row 1026 under the header as first data row.
2. Open fields panel.
3. Click `Revenue` checkbox.
4. Observe whether it goes to Rows or Values.
5. Compare expected numeric classification.

Expected: `"1,250"` is recognized as numeric revenue.
Actual: `Number("1,250")` fails, so field can be classified non-numeric.

#### PT-092 - Currency text is classified as non-numeric if sampled first

Severity: Medium
Area: Field detection

Steps to reproduce:
1. Move row 1027 under the header.
2. Open fields panel.
3. Click `Revenue`.
4. Observe default zone.
5. Compare with expected numeric measure behavior.

Expected: `$1800` is recognized as numeric.
Actual: `Number("$1800")` fails.

#### PT-093 - Backend accepts invalid `rows_json` syntax

Severity: Critical
Area: Backend validation

Steps to reproduce:
1. Create a pivot normally.
2. PATCH `/api/sheets/pivot-tables/{id}` with `{"rows_json":"not-json"}`.
3. Reload the sheet.
4. Observe renderer.
5. Inspect API response.

Expected: Backend rejects invalid JSON with validation error.
Actual: Schema treats JSON columns as strings and stores malformed JSON.

#### PT-094 - Backend accepts JSON objects instead of arrays in config columns

Severity: High
Area: Backend validation

Steps to reproduce:
1. Create a pivot.
2. PATCH `rows_json` to `{"field":"Region"}`.
3. Reload.
4. Observe renderer.
5. Check console/errors.

Expected: Config columns must be arrays.
Actual: Any string is accepted; renderer `safeParseJson` may return wrong shapes.

#### PT-095 - Backend accepts row config missing `field`

Severity: High
Area: Backend validation

Steps to reproduce:
1. Create a pivot.
2. PATCH `rows_json` to `[{"sort":"ascending"}]`.
3. Reload.
4. Observe pivot.
5. Inspect saved config.

Expected: Each row config requires `field`.
Actual: Backend does not validate JSON sub-shapes.

#### PT-096 - Backend accepts invalid row sort value

Severity: Medium
Area: Backend validation

Steps to reproduce:
1. Create a pivot.
2. PATCH `rows_json` to `[{"field":"Region","sort":"sideways","show_subtotals":true}]`.
3. Reload.
4. Observe sort order.
5. Inspect API response.

Expected: Sort must be `ascending`, `descending`, or `none`.
Actual: Invalid sort text is stored.

#### PT-097 - Backend accepts value config for missing field

Severity: High
Area: Backend validation

Steps to reproduce:
1. Create a pivot.
2. PATCH `values_json` to `[{"field":"MissingField","summarize_by":"sum","show_as":"normal"}]`.
3. Reload.
4. Observe renderer.
5. Compare with expected error.

Expected: Missing source fields are rejected or clearly surfaced.
Actual: Compute returns empty result/placeholder.

#### PT-098 - Backend accepts filter config for missing field

Severity: Medium
Area: Backend validation

Steps to reproduce:
1. Create a pivot.
2. PATCH `filters_json` to `[{"field":"MissingField","include_values":["Closed"]}]`.
3. Reload.
4. Observe whether filter applies.
5. Inspect saved config.

Expected: Missing filter fields are rejected.
Actual: Invalid filter silently does nothing.

#### PT-099 - Backend accepts `filters_json` entries with non-array include values

Severity: Medium
Area: Backend validation

Steps to reproduce:
1. Create a pivot.
2. PATCH `filters_json` to `[{"field":"Region","include_values":"North"}]`.
3. Reload.
4. Observe renderer/filtering.
5. Inspect console.

Expected: `include_values` must be an array of strings.
Actual: Backend stores invalid shape.

#### PT-100 - Backend PATCH can set non-nullable JSON columns to null

Severity: Critical
Area: Backend update handling

Steps to reproduce:
1. Create a pivot.
2. PATCH `{"rows_json":null}`.
3. Observe server response.
4. Reload pivot list.
5. Inspect backend logs if available.

Expected: Null JSON columns are rejected by schema before DB write.
Actual: Update schema allows `Optional[str]`; service sets the model field directly, risking DB integrity failure/500.

#### PT-101 - Backend PATCH can set `source_range` to null

Severity: Critical
Area: Backend update handling

Steps to reproduce:
1. Create a pivot.
2. PATCH `{"source_range":null}`.
3. Observe response.
4. Reload sheet.
5. Inspect pivot API.

Expected: Non-nullable source range cannot be nulled.
Actual: Update schema allows null and service writes it directly.

#### PT-102 - Backend PATCH can set `layout` to null

Severity: High
Area: Backend update handling

Steps to reproduce:
1. Create a pivot.
2. PATCH `{"layout":null}`.
3. Reload.
4. Observe renderer/fields panel.
5. Inspect API response.

Expected: Layout remains one of the allowed enum values.
Actual: Update schema allows null and service writes directly.

#### PT-103 - List endpoint page_size has no upper cap

Severity: Medium
Area: Backend pagination

Steps to reproduce:
1. Create several pivots on a sheet.
2. GET `/api/sheets/sheets/{sheet_id}/pivot-tables?page_size=1000000`.
3. Observe response time/memory.
4. Repeat with larger values.
5. Compare with conditional-formatting list behavior.

Expected: Page size is capped to a safe maximum.
Actual: Service applies caller-provided page size without cap.

#### PT-104 - List endpoint page_size zero returns empty page without validation

Severity: Low
Area: Backend pagination

Steps to reproduce:
1. Create a pivot.
2. GET `/api/sheets/sheets/{sheet_id}/pivot-tables?page_size=0`.
3. Observe response.
4. Compare expected validation.
5. Check UI if it passes page size.

Expected: Page size zero is rejected or normalized.
Actual: It can return no items while total is non-zero.

#### PT-105 - Router raises HTTPException without exception chaining

Severity: Low
Area: Backend diagnostics

Steps to reproduce:
1. Request pivots for a missing sheet id.
2. Observe 404.
3. Inspect logs/traceback.
4. Compare exception cause.
5. Debug failure.

Expected: `raise ... from exc` preserves causal chain.
Actual: Router raises without chaining, reducing debuggability.

#### PT-106 - Renderer falls back to all source cells when source range parse fails

Severity: High
Area: Renderer/range handling

Steps to reproduce:
1. Create a pivot.
2. PATCH `source_range` to `bad-range`.
3. Reload the sheet.
4. Add or keep `Region` Rows and `Revenue` Values.
5. Observe rendered data.

Expected: Invalid source range shows an error and does not compute from unintended cells.
Actual: Renderer returns `sourceCells` when parsing fails, so it may compute over the whole sheet.

#### PT-107 - Pivot overlay does not reserve real cells

Severity: Medium
Area: Renderer/editing

Steps to reproduce:
1. Create a pivot at `U2`.
2. Click a rendered pivot value cell.
3. Try typing into the underlying sheet cell.
4. Move selection with keyboard through the pivot area.
5. Observe data entry/selection behavior.

Expected: Pivot output behaves like protected/generated pivot cells or has clear edit behavior.
Actual: Pivot is an overlay, while underlying grid cells still exist independently.

#### PT-108 - Pivot renderer can cover data validation/check boxes/images

Severity: Medium
Area: Overlay layering

Steps to reproduce:
1. Add a checkbox or image around `U2`.
2. Create a pivot at `U2`.
3. Render the sheet.
4. Interact with the overlapped object.
5. Observe layering.

Expected: The app prevents overlapping generated objects or defines clear z-order interactions.
Actual: Pivot overlay renders in the same overlay stack and can cover other objects.

#### PT-109 - Pivot table title numbering can change after deletion/reload

Severity: Low
Area: Naming

Steps to reproduce:
1. Create three pivots.
2. Delete the first pivot.
3. Reopen the second pivot panel.
4. Note the title.
5. Reload and compare.

Expected: Pivot names are stable once created.
Actual: Title is derived from current sheet index, not a persisted pivot name.

#### PT-110 - Pivot object has no rename support

Severity: Low
Area: Naming

Steps to reproduce:
1. Create a pivot.
2. Open the fields panel.
3. Try to rename `PivotTable1`.
4. Inspect available controls.
5. Reload.

Expected: Users can rename a pivot object.
Actual: No name field exists in schema/model/UI.

#### PT-111 - Pivot delete has no confirmation

Severity: Medium
Area: Destructive action

Steps to reproduce:
1. Create a configured pivot.
2. Open fields panel.
3. Click the trash icon.
4. Observe whether a confirmation appears.
5. Check if pivot is removed.

Expected: Destructive delete asks for confirmation or supports undo.
Actual: Delete fires immediately and closes the panel.

#### PT-112 - Pivot delete has no undo path

Severity: Medium
Area: Destructive action

Steps to reproduce:
1. Create a pivot with `Region` Rows and `Revenue` Values.
2. Delete it from the fields panel.
3. Try keyboard undo or app undo.
4. Reload the sheet.
5. Attempt recovery.

Expected: Deleted pivot can be undone or recovered.
Actual: Delete commits to backend immediately with no undo integration.


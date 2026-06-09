# User Flows — WPS 365 Sheets (web)

> Narrated paths through the captured state graph. Each step references the state node and the edge that connects them.

## Flow 1: Open the app and land in an existing workbook

```
START
  ↓
[WPSHome]                                    docs.wps.com/  → screens/WPSHome/
  ↓ click "Quick access > Recent" (default)
  ↓ click row "Workbook(3)"
  ↓ opens in NEW tab (cookie inheritance preserves session)
  ↓ Playwright must use browser_tabs(select), NOT browser_navigate — navigation kills the in-memory context
[SpreadsheetWithData]                        ap.wps.com/l/...  → screens/SpreadsheetWithData/
END
```

## Flow 2: Switch between ribbon tabs

```
[SpreadsheetWithData] (Home tab active)
  ↓ click "Insert"   → [Ribbon.Insert]
  ↓ click "Data"     → [Ribbon.Data]
  ↓ click "Formulas" → [Ribbon.Formulas]
  ↓ click "Collaboration" → [Ribbon.Collaboration]
  ↓ click "View"     → [Ribbon.View]
  ↓ click "Efficiency" → [Ribbon.Efficiency]
  ↓ click "Home"     → [Ribbon.Home]   (returns to start)
```

The active tab is a STATE of the Ribbon component, not a separate screen — per the rl-discovery `reference-organizer.md` convention.

## Flow 3: Insert a chart from selected data

```
[SpreadsheetWithData]
  ↓ select range A1:B6 via Name Box  ("A1:B6" + Enter)
  ↓ click "Insert" tab
  ↓ click chart icon (one of cx=1386..1818 in the ribbon)
  ↓ flyout opens with N subtypes
[ChartTypePicker.{Family}.flyout]
  ↓ click a subtype option (y = 110 + idx*50)
  ↓ chart inserts into worksheet (selected, with side toolbar visible)
[SpreadsheetWithData + ChartObject selected]
  ↓ click outside chart to deselect
[SpreadsheetWithData + ChartObject placed]
  ↓ undo: Meta+Z  (removes chart cleanly)
[SpreadsheetWithData]
```

**Icon coordinates (1920px viewport):**
| icon_cx | family | subtypes |
|---|---|---|
| 1386 | Column | 3 |
| 1434 | Line | 6 |
| 1482 | Pie | 4 |
| 1530 | Bar | 3 |
| 1578 | Area | 3 |
| 1626 | Scatter | 6 |
| 1674 | Stock | 4 |
| 1722 | Radar | 3 |
| 1770 | Combo | 3 |
| 1818 | Sparkline | 3 (opens dialog instead of inserting directly) |

## Flow 4: Edit a cell via the Name Box + Formula Bar

```
[SpreadsheetWithData]
  ↓ click Name Box (input.edit-box)
  ↓ type "B7" + Enter
[B7 selected — formula bar shows "=SUM(B2:B6)"]
  ↓ press F2 (or double-click cell)
[cell in edit mode — caret visible in cell + formula bar]
  ↓ type or modify formula
  ↓ press Enter (commit) OR Escape (cancel)
[B7 selected — value updated]
```

## Flow 5: Open a context menu and a submenu

```
[SpreadsheetWithData]
  ↓ right-click on cell B3
[ContextMenu.Cell]
  ↓ hover "Insert ▶"     (or "Format Cells..." which opens the modal dialog)
[ContextMenu.Cell.Insert submenu]   ← (not captured — frontier)
  ↓ click "Insert rows above"
[SpreadsheetWithData]               (row inserted)
```

Similar entry points: right-click row header → `ContextMenu.RowHeader`, right-click column header → `ContextMenu.ColumnHeader`, right-click sheet tab → `ContextMenu.SheetTab`.

## Flow 6: Share the workbook

```
[SpreadsheetWithData]
  ↓ click "Share" button (green, top-right)
[AppChrome.ShareDialog]
  ↓ (frontier: capture each tab in dialog — Invite, Link, Members, Settings)
  ↓ click outside or X to close
[SpreadsheetWithData]
```

## Flow 7: Switch sheet / add sheet

```
[SpreadsheetWithData] (Sheet1 active)
  ↓ right-click on "Sheet1" tab at bottom
[ContextMenu.SheetTab]
  ↓ click "Rename" / "Color" / "Hide" / "Delete" / "Insert sheet"   (frontier)
```

## Flow 8: Save / autosave

WPS web autosaves continuously to ap.wps.com. The cloud indicator at top (between toolbar and Share button) shows save status. No explicit Save button is needed.

## Edge cases worth noting

- **Login wall:** `docs.wps.com/` redirects to `account.wps.com/` if not authenticated. Capture pipeline must skip and request manual sign-in (per `feedback_login_pages` memory).
- **New-tab handoff:** Opening a workbook from the Recent list always lands in a new tab on `ap.wps.com/l/<id>`. The new tab inherits cookies; the original tab stays on `docs.wps.com/`. **Don't `browser_navigate` away** — switching tabs preserves session, navigation destroys it.
- **SSO redirect:** First-time workbook open does an SSO bounce through `account.wps.com` → `ap.wps.com`. This is normal; wait 3–5 s.
- **Viewport sensitivity:** The Insert ribbon overflows at narrower viewports — chart icons disappear behind a ▶ overflow arrow under ~1500px. All coordinates in this doc assume 1920×1080.
- **Locale fallbacks:** Default font is `宋体` (CJK) for the signed-in account; English UI labels are unaffected. `ulocale=hi-IN` cookie was observed in the session but did not change UI strings.

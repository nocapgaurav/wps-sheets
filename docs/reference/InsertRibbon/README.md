# InsertRibbon — reference captures

Captured from `ap.wps.com` (Workbook → Insert tab). Source of truth for
pixel positions, HTML structure, icon classes, and dropdown panel
geometry of every Insert ribbon button + its popover.

## Items in the ribbon (left → right)

1. PivotTable
2. Cell
3. Row & Column
4. Checkbox
5. Drop-Down List
6. Picture
7. Link
8. Symbol
9. Local Files
10. Comment
11. Document watermark
12. Dashboard
13–18+. Chart insert icons (column, line, pie, bar, area, scatter, combo)

See `../../../docs/reference/screens/ChartTypePicker/` for the chart family
flyout reference (already captured elsewhere).

## Folder layout

```
ribbon/        bar-level captures (all 11+ buttons in one shot)
  layout.json       full per-button rect + raw HTML
  tagged.json       per-button {x,y,w,h} only — fastest to grep
  containers.json   which buttons have a label vs icon-only
  buttons2.json     full ribbon HTML
  buttons3.json     null map (placeholder — ignore)
  icons.json        icon class names + caret class + positions

cell/          Cell button popover
  capture.json
  menu.json
  popup.json
  dropdown_after_click.json
  all_popups.json

checkbox/      Checkbox button popover
  capture.json

ddl/           Drop-Down List dialog
  capture.json

rowcol/        Row & Column popover
  capture.json
```

## How the builder uses these

`/new-screen InsertRibbon` will read `ribbon/tagged.json` for exact
button positions and `ribbon/icons.json` for the icon class
(`kd-icon-cell_insert_right`, `kd-icon-arrow_down_s`, etc.) to wire each
`RibbonButton`. Per-button popovers (`cell/`, `checkbox/`, `ddl/`,
`rowcol/`) feed the dropdown subcomponents.

## Missing captures (TODO before full build)

Captures for these buttons aren't in this folder yet — popover HTML/geom
will need to be re-discovered (`/discover` with the right anchor) or
inferred from the reference site:

- Picture popover (file picker vs URL)
- Link dialog (insert hyperlink form)
- Symbol dialog (unicode picker grid)
- Local Files dialog (file embed)
- Comment sidebar (right-rail comment thread)
- Document watermark dialog
- Dashboard launcher
- Chart insert icons individual popovers

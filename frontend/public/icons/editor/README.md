# Editor Icons

Pixel-perfect SVG icons sourced from the WPS Docs reference UI. Each file is
authored at the canonical 16×16 viewBox so they can be dropped into any
toolbar at native size.

Two ways to consume them:

1. **As static assets** — `<img src="/icons/editor/bold.svg" />` or inline
   via `<Image>`. Easiest for read-only display.

2. **As React components** — see
   `app/components/editor/icons/{EditorIcons,RibbonIcons}.tsx` for typed
   wrappers (`<BoldIcon />`, `<EraserIcon />`, …) that accept `size` and
   inherit color where appropriate.

## File index

### Title bar
- `house.svg` · `plus.svg` · `menu.svg` · `star.svg` · `share.svg` ·
  `edit-pen.svg` · `cloud-check.svg`

### Ribbon — history group
- `undo.svg` · `redo.svg` · `brush.svg` (format painter) · `eraser.svg`

### Ribbon — font group
- `font-size-increase.svg` · `font-size-decrease.svg`

### Ribbon — text style group
- `bold.svg` · `italic.svg` · `underline.svg` · `strikethrough.svg` ·
  `superscript.svg` (A') · `highlight.svg` · `font-color.svg`

### Ribbon — paragraph group
- `align-left.svg` · `align-center.svg` · `align-right.svg` ·
  `align-justify.svg` (both-side) · `align-distributed.svg` ·
  `line-spacing.svg` · `indent-decrease.svg` · `indent-increase.svg` ·
  `task-checkbox.svg` · `list-unordered.svg` · `list-ordered.svg`

### Ribbon — insert/help group
- `insert-green.svg` (filled-green circle plus) · `wrench.svg` ·
  `magnifier.svg` · `printer.svg`

### Chrome / common
- `chevron-down.svg` · `chevron-up.svg`

## Color tokens used

| Token         | Hex      | Usage                                       |
| ------------- | -------- | ------------------------------------------- |
| Primary       | `#333`   | Default stroke / fill                       |
| Accent blue   | `#1F69E0` | Active arrow accents, A' tick marks         |
| Accent orange | `#E1691C` | Format painter band                         |
| Accent green  | `#65AB48` | Insert button circle                        |
| Highlight     | `#FFFF00` | Highlight pen underbar                      |
| Font color    | `#417FF9` | Font-color picker underbar                  |
| Check green   | `#20804E` | Cloud-check stroke                          |

Paths are taken verbatim from the WPS web reference (`kd-icon-*` classes).

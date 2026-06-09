// 30 "Recommended Style" presets for the WPS Format-as-Table dropdown.
//
// Colours + structure plucked VERBATIM from the reference WPS gallery (the
// 6-col × 5-row "Recommended Style" grid). Each entry describes the BASE look
// (what a tile shows when none of the 4 toggles are ticked):
//
//   • frameColor + frameSides → the outer border of the tile/table. Most styles
//     box all four sides ("all"); the last row boxes only top + bottom ("tb").
//   • rowLines / colLines      → inner horizontal / vertical separators
//     (drawn in `innerLineColor`, always #0d0d0d in the reference).
//   • oddFill                   → the fill every cell gets with no banding.
//
// Reactive-toggle extras (header + banding) are derived so the gallery keeps
// reacting as the user ticks Head Row / Banded Rows / etc.:
//   • evenFill   → the alternate stripe colour used when banding is on.
//   • headerBg   → header-row fill when Head Row is ticked (the accent colour).
//   • headerText → header text/tick colour (auto: white on dark, black on light).

export type FrameSides = "all" | "tb"; // "tb" = top & bottom only

export interface TableStyle {
  tooltip: string;
  frameColor: string;
  frameSides: FrameSides;
  rowLines: boolean;
  colLines: boolean;
  innerLineColor: string;
  oddFill: string; // base fill (all cells when no banding)
  evenFill: string; // banding stripe colour
  headerBg: string; // Head Row on
  headerText: string; // header text / tick colour
  // Whether the Head Row toggle affects this style. The grid / filled-grid
  // styles (15–24) ignore it and always render their basic look.
  headRowEffect: boolean;
  // Whether the First Column toggle affects this style. Only the top/bottom-rule
  // styles (25–30) highlight their first column (solid accent fill); the rest
  // ignore it.
  firstColEffect: boolean;
  // How banding renders. `true` → alternate oddFill/evenFill stripes. `false`
  // (the pure-outline styles 1–6 & 13) → no fill banding; Banded Rows instead
  // just draws horizontal row separators.
  bandFill: boolean;
}

// Inner gridline colour + body tick colour are constant across the gallery.
export const INNER_LINE = "#0d0d0d";
export const TICK_COLOR = "#595959";
const WHITE = "#ffffff";

// Relative luminance → pick black/white header text that stays legible.
export function readableText(hex: string): string {
  const m = hex.replace("#", "");
  const r = parseInt(m.slice(0, 2), 16) / 255;
  const g = parseInt(m.slice(2, 4), 16) / 255;
  const b = parseInt(m.slice(4, 6), 16) / 255;
  const lum = 0.2126 * r + 0.7152 * g + 0.0722 * b;
  return lum > 0.6 ? "#000000" : "#ffffff";
}

// Compact builder so the 30 rows stay readable.
function s(
  tooltip: string,
  frameColor: string,
  opts: {
    sides?: FrameSides;
    rowLines?: boolean;
    colLines?: boolean;
    oddFill?: string;
    evenFill?: string;
    headerBg?: string;
    headRowEffect?: boolean;
    firstColEffect?: boolean;
    bandFill?: boolean;
  } = {},
): TableStyle {
  const headerBg = opts.headerBg ?? frameColor;
  return {
    tooltip,
    frameColor,
    frameSides: opts.sides ?? "all",
    rowLines: opts.rowLines ?? false,
    colLines: opts.colLines ?? false,
    // Inner row/column separators are drawn in the design's own colour (the
    // frame/accent), matching the reference — NOT a flat black.
    innerLineColor: frameColor,
    oddFill: opts.oddFill ?? WHITE,
    evenFill: opts.evenFill ?? WHITE,
    headerBg,
    headerText: readableText(headerBg),
    headRowEffect: opts.headRowEffect ?? true,
    firstColEffect: opts.firstColEffect ?? false,
    bandFill: opts.bandFill ?? true,
  };
}

// ── 30 styles, ordered to fill the 6-col × 5-row grid row-by-row ───────────
// Header accent (full strength) per colour family — used as the header-row fill
// when Head Row is ticked. For the light-framed and top/bottom-rule styles this
// differs from `frameColor` (e.g. frame #9bc2e6 → header #5b9bd5).
const HDR_BLUE = "#5b9bd5";
const HDR_DARKBLUE = "#4472c4";
const HDR_GOLD = "#ffc000";
const HDR_GREEN = "#70ad47";
const HDR_ORANGE = "#ed7d31";
const HDR_BLACK = "#000000";
const HDR_GRAY = "#a5a5a5";

export const RECOMMENDED_STYLES: TableStyle[] = [
  // Row 1 — colored frame, white body, NO inner lines. Pure-outline styles:
  // Banded Rows just adds row separators (bandFill: false).
  s("Blue, Table Style 1", "#5b9bd5", { headerBg: HDR_BLUE, evenFill: "#ddebf7", bandFill: false }),
  s("Gold, Table Style 2", "#ffc000", { headerBg: HDR_GOLD, evenFill: "#fff2cc", bandFill: false }),
  s("Green, Table Style 3", "#70ad47", { headerBg: HDR_GREEN, evenFill: "#e2efda", bandFill: false }),
  s("Orange, Table Style 4", "#ed7d31", { headerBg: HDR_ORANGE, evenFill: "#fce4d6", bandFill: false }),
  s("Black, Table Style 5", "#000000", { headerBg: HDR_BLACK, evenFill: "#ededed", bandFill: false }),
  s("Grey, Table Style 6", "#a5a5a5", { headerBg: HDR_GRAY, evenFill: "#ededed", bandFill: false }),

  // Row 2 — light frame, white body, horizontal row lines.
  s("Blue, Table Style 7", "#9bc2e6", { headerBg: HDR_BLUE, rowLines: true, evenFill: "#ddebf7" }),
  s("Gold, Table Style 8", "#ffd966", { headerBg: HDR_GOLD, rowLines: true, evenFill: "#fff2cc" }),
  s("Green, Table Style 9", "#a9d08e", { headerBg: HDR_GREEN, rowLines: true, evenFill: "#e2efda" }),
  s("Orange, Table Style 10", "#f4b084", { headerBg: HDR_ORANGE, rowLines: true, evenFill: "#fce4d6" }),
  s("Black, Table Style 11", "#000000", { headerBg: HDR_BLACK, rowLines: true, evenFill: "#ededed" }),
  s("Grey, Table Style 12", "#c9c9c9", { headerBg: HDR_GRAY, rowLines: true, evenFill: "#ededed" }),

  // Row 3 — frames + grids, white body.
  s("Blue, Table Style 13", "#4472c4", { headerBg: HDR_DARKBLUE, evenFill: "#d9e1f2", bandFill: false }),
  s("Blue, Table Style 14", "#8ea9db", { headerBg: HDR_DARKBLUE, rowLines: true, evenFill: "#d9e1f2" }),
  // Styles 15–24 are the grid / filled-grid styles — Head Row has NO effect on
  // them; they always render their basic look (headRowEffect: false).
  s("Blue, Table Style 15", "#5b9bd5", { headerBg: HDR_BLUE, rowLines: true, colLines: true, evenFill: "#ddebf7", headRowEffect: false }),
  s("Orange, Table Style 16", "#ed7d31", { headerBg: HDR_ORANGE, rowLines: true, colLines: true, evenFill: "#fce4d6", headRowEffect: false }),
  s("Blue, Table Style 17", "#4472c4", { headerBg: HDR_DARKBLUE, rowLines: true, colLines: true, evenFill: "#d9e1f2", headRowEffect: false }),
  s("Black, Table Style 18", "#000000", { headerBg: HDR_BLACK, rowLines: true, colLines: true, evenFill: "#ededed", headRowEffect: false }),

  // Row 4 — colored fill + grids (light-fill styles). Head Row has no effect.
  // Already-filled styles → banding alternates the tint with a DARKER shade
  // (Office "lighter 60%") rather than white.
  s("Blue, Table Style 19", "#9bc2e6", { headerBg: HDR_BLUE, rowLines: true, colLines: true, oddFill: "#ddebf7", evenFill: "#bdd7ee", headRowEffect: false }),
  s("Gold, Table Style 20", "#ffd966", { headerBg: HDR_GOLD, rowLines: true, colLines: true, oddFill: "#fff2cc", evenFill: "#ffe699", headRowEffect: false }),
  s("Green, Table Style 21", "#a9d08e", { headerBg: HDR_GREEN, rowLines: true, colLines: true, oddFill: "#e2efda", evenFill: "#c6e0b4", headRowEffect: false }),
  s("Orange, Table Style 22", "#f4b084", { headerBg: HDR_ORANGE, rowLines: true, colLines: true, oddFill: "#fce4d6", evenFill: "#f8cbad", headRowEffect: false }),
  s("Blue, Table Style 23", "#8ea9db", { headerBg: HDR_DARKBLUE, rowLines: true, colLines: true, oddFill: "#d9e1f2", evenFill: "#b4c6e7", headRowEffect: false }),
  s("Grey, Table Style 24", "#c9c9c9", { headerBg: HDR_GRAY, rowLines: true, colLines: true, oddFill: "#ededed", evenFill: "#dbdbdb", headRowEffect: false }),

  // Row 5 — top + bottom rule only, white body, no inner lines. The black rule
  // hides each style's accent until Head Row reveals a distinct header colour.
  // Banding shades alternate rows a VERY LIGHT gray.
  s("Blue, Table Style 25", "#000000", { headerBg: HDR_BLUE, sides: "tb", evenFill: "#e0e0e0", firstColEffect: true }),
  s("Gold, Table Style 26", "#000000", { headerBg: HDR_GOLD, sides: "tb", evenFill: "#e0e0e0", firstColEffect: true }),
  s("Green, Table Style 27", "#000000", { headerBg: HDR_GREEN, sides: "tb", evenFill: "#e0e0e0", firstColEffect: true }),
  s("Orange, Table Style 28", "#000000", { headerBg: HDR_ORANGE, sides: "tb", evenFill: "#e0e0e0", firstColEffect: true }),
  s("Blue, Table Style 29", "#000000", { headerBg: HDR_DARKBLUE, sides: "tb", evenFill: "#e0e0e0", firstColEffect: true }),
  s("Grey, Table Style 30", "#000000", { headerBg: HDR_GRAY, sides: "tb", evenFill: "#e0e0e0", firstColEffect: true }),
];

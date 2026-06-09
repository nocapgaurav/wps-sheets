"use client";

/**
 * Chart Editor sidebar — matched 1:1 to the WPS Sheets Edit Chart DOM the user
 * supplied (tab names, section labels, control order). Per-chart-type disable
 * rules from rl_ms_excel kick in via `caps()` — sections that don't apply to
 * the current chart type are greyed out with a tooltip explaining why.
 *
 *   Tabs            : Data and Series · Element Styles
 *   Data and Series : Chart Title, Data Range, Switch Row/Column,
 *                     Horizontal Axis - Category, Series ▸ Add, More Options
 *   Element Styles  : Chart Colors and Font, Chart and Axis Titles,
 *                     Horizontal Axis, Vertical Axis, Series,
 *                     Data Labels, Trendline
 *
 * Persistence: title / data_range PATCH their own columns. All cosmetic options
 * live inside series_json as `{ series, styles }` and are persisted via
 * debounced PATCH.
 */

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useUpdateChart } from "@/sheets/hooks/useSheetCharts";
import type { ChartType } from "@/sheets/types/Chart";
import type { Cell } from "@/sheets/types/Cell";
import { analyzeChartRange, autoAxisBounds, toFormulaRef } from "./ChartSourceHighlight";
import { FontPicker } from "../HomeRibbon/FontPicker";
import { FontSizePicker } from "../HomeRibbon/FontSizePicker";
import { DEFAULT_CHART_TITLES, type ChartTitles, type AxisTitle, type TitleStyle } from "./chartCartesian";

export type TitleTarget = "chart" | "hAxis" | "vAxis";

// Rotating series palette — mirrors the chart renderer's defaults so the
// sidebar's auto-detected series swatches match the plotted colors.
const AUTO_SERIES_COLORS = ["#4472C4", "#ED7D31", "#A5A5A5", "#FFC000", "#5B9BD5", "#264478"];

const WPS_GREEN = "#057c52";
const TEXT = "#0d0d0d";
const SUBTLE = "rgba(13,13,13,0.12)";
const BG = "#f5f5f5";
const DISABLED_FG = "rgba(13,13,13,0.32)";

// ── Per-chart-type capability matrix (Excel parity) ───────────────────────
interface Capabilities {
  hasHAxis: boolean;
  hasVAxis: boolean;
  hasGapWidth: boolean;
  hasTrendline: boolean;
  hasDataLabels: boolean;
  hasBorderColor: boolean;
}

/** A trendline can't be fit to stacked series, so WPS/Excel disable it for
 *  stacked column charts. (Stacked bar is the adjacent case — a different
 *  chart_type — intentionally left untouched to keep this scoped to column.) */
function isStackedColumn(chartType: ChartType | string, subtype?: string | null): boolean {
  return chartType === "column" && (subtype === "stacked" || subtype === "stacked100");
}

/** Same rationale as `isStackedColumn` but for line — only the two 100%-stacked
 *  line variants (with and without markers). Plain stacked line still gets a
 *  trendline because each series is plotted from its own raw values; only the
 *  100% variants normalise across series and break the fit. */
function isStacked100Line(chartType: ChartType | string, subtype?: string | null): boolean {
  return (
    chartType === "line" &&
    (subtype === "stacked100Line" || subtype === "stacked100LineMarkers")
  );
}

/** 100%-stacked bar variant — same fit problem as the line / column cases. */
function isStacked100Bar(chartType: ChartType | string, subtype?: string | null): boolean {
  return chartType === "bar" && subtype === "stacked100";
}

/** 100%-stacked area variant — same fit problem (cross-series normalization
 *  breaks a per-series trendline). Plain area and regular stacked area still
 *  get a trendline. */
function isStacked100Area(chartType: ChartType | string, subtype?: string | null): boolean {
  return chartType === "area" && subtype === "stacked100";
}

function caps(chartType: ChartType | string, subtype?: string | null): Capabilities {
  const t = chartType;
  if (t === "pie") return { hasHAxis: false, hasVAxis: false, hasGapWidth: false, hasTrendline: false, hasDataLabels: true, hasBorderColor: true };
  if (t === "radar") return { hasHAxis: false, hasVAxis: false, hasGapWidth: false, hasTrendline: false, hasDataLabels: true, hasBorderColor: true };
  if (t === "scatter") return { hasHAxis: true, hasVAxis: true, hasGapWidth: false, hasTrendline: true, hasDataLabels: true, hasBorderColor: true };
  if (t === "line") return { hasHAxis: true, hasVAxis: true, hasGapWidth: false, hasTrendline: !isStacked100Line(t, subtype), hasDataLabels: true, hasBorderColor: true };
  if (t === "stock") return { hasHAxis: true, hasVAxis: true, hasGapWidth: false, hasTrendline: false, hasDataLabels: false, hasBorderColor: false };
  if (t === "sparkline") return { hasHAxis: false, hasVAxis: false, hasGapWidth: false, hasTrendline: false, hasDataLabels: false, hasBorderColor: false };
  if (t === "area") return { hasHAxis: true, hasVAxis: true, hasGapWidth: false, hasTrendline: !isStacked100Area(t, subtype), hasDataLabels: true, hasBorderColor: true };
  // column / bar / combination / default — disable trendline on stacked
  // column and 100%-stacked bar variants (same fit problem).
  return {
    hasHAxis: true,
    hasVAxis: true,
    hasGapWidth: true,
    hasTrendline: !isStackedColumn(t, subtype) && !isStacked100Bar(t, subtype),
    hasDataLabels: true,
    hasBorderColor: true,
  };
}

export type LabelPosition =
  | "center" | "insideEnd" | "insideBase" | "outsideEnd"
  | "above" | "below" | "left" | "right" | "bestFit";

export type TrendlineType =
  | "linear" | "exponential" | "logarithmic"
  | "polynomial" | "power" | "movingAverage";

/** A transposed (Switch Row/Column) series. `row` = source data-row index;
 *  name/hidden/color are optional user overrides (default = the row's category
 *  label / palette colour). `range` is an optional explicit values range (plain
 *  A1, e.g. "B2:D2") picked from the grid — when set the renderer reads the
 *  series values from it instead of transposing the source row. */
export type SwapSeriesEntry = { row: number; name?: string; range?: string; hidden?: boolean; color?: string };

export type ChartStyles = {
  swapAxes: boolean;
  /** Per-swapped-series overrides (only meaningful when swapAxes is on). Each
   *  entry maps a transposed series to its source data ROW; array ORDER is the
   *  display/plot order (reorder), and name/hidden/color are user edits. Empty/
   *  absent → identity over the data rows (no edits yet). */
  swapSeries?: SwapSeriesEntry[];
  emptyAs: "air" | "gap" | "zero";
  showHidden: boolean;
  /** True when the user has deleted EVERY series — the chart renders empty
   *  instead of falling back to the auto-detected series from the data range.
   *  Cleared when a series is added back. */
  seriesCleared: boolean;
  // Chart Elements toggles (mirror the popover from WPS DOM).
  showTitle: boolean;
  showAxes: boolean;
  showAxisTitles: boolean;
  showGridLines: boolean;
  showLegend: boolean;
  showErrorBars: boolean;
  showDataTable: boolean;
  borderColor: string;
  /** Chart-tile background fill + border (Chart Colors and Font section). */
  chartFill: string;
  chartBorderColor: string;
  fontFamily: string;
  fontSize: number;
  fontBold: boolean;
  fontItalic: boolean;
  /** Chart-wide text colour (Chart Colors and Font). Cascades onto all titles. */
  fontColor: string;
  showDataLabels: boolean;
  // Data-label sub-options (mirror WPS DOM):
  labelFontFamily: string;
  labelFontSize: number;
  labelFontBold: boolean;
  labelFontItalic: boolean;
  labelContains: {
    value: boolean;
    percentage: boolean;
    categoryName: boolean;
    seriesName: boolean;
    valueFromCell: boolean;
    showLeaderLines: boolean;
    legendKey: boolean;
  };
  labelPosition: LabelPosition;
  labelNumberFormat: string;
  showTrendline: boolean;
  // Trendline sub-options (mirror Excel):
  trendlineType: TrendlineType;
  trendlinePolyOrder: number;     // 2..6 when type = polynomial
  trendlineMovingPeriod: number;  // 2..N  when type = movingAverage
  axisType: "automatic" | "date" | "category";
  reverseOrder: boolean;
  yMin: string;
  yMax: string;
  yUnit: string;
  yLogScale: boolean;
  gapWidth: number;
  seriesColor: string;
  // Per-series palette chosen from Chart Styles ▸ Color (a row of colours
  // applied to series in order). Empty = use the renderer's default palette.
  seriesColors: string[];
  // Pie/doughnut Series options (WPS): rotation of the first slice (degrees)
  // and how far slices are pulled out from the centre (% of radius).
  pieStartAngle: number;
  pieExplosion: number;
  // Vertical (value) axis tick-label typography + number format (WPS Vertical
  // Axis section). Applied to the value-axis labels in the renderer.
  axisFont: string;
  axisFontSize: number;
  axisColor: string;
  axisBold: boolean;
  axisItalic: boolean;
  axisNumberFormat: string;
  // Horizontal (category) axis tick-label typography (WPS Horizontal Axis
  // section). Independent of the chart-wide base font and the vertical axis —
  // editing it changes ONLY the category labels. Inherits the base font in the
  // renderer until its own picker is changed away from the factory default.
  catFont: string;
  catFontSize: number;
  catColor: string;
  catBold: boolean;
  catItalic: boolean;
  // Chart + axis titles. Chart-title TEXT stays in the chart.title column; the
  // styling here + axis-title text/styling round-trip via series_json.
  titleTarget: TitleTarget;
  titles: ChartTitles;
  // Drag offsets per draggable element (chart-title / v-axis-title /
  // h-axis-title / legend), stored as fractions of the tile width/height so
  // positions stay proportional when the chart is resized.
  elementOffsets?: Record<string, { x: number; y: number }>;
};

export type ChartSeriesEntry = { name: string; range: string; color: string; hidden?: boolean };
export type ChartConfig = { series: ChartSeriesEntry[]; styles: ChartStyles };

const DEFAULT_STYLES: ChartStyles = {
  swapAxes: false,
  emptyAs: "air",
  showHidden: false,
  seriesCleared: false,
  showTitle: true,
  showAxes: true,
  showAxisTitles: false,
  showGridLines: true,
  // Mirror ChartRenderer.parseStyles: a fresh chart renders a legend by
  // default, so the Elements popover / sidebar must show it checked too.
  showLegend: true,
  showErrorBars: false,
  showDataTable: false,
  borderColor: "#d9d9d9",
  chartFill: "",
  chartBorderColor: "",
  fontFamily: "SimSun",
  fontSize: 12,
  fontBold: false,
  fontItalic: false,
  fontColor: "#595959",
  showDataLabels: false,
  labelFontFamily: "SimSun",
  labelFontSize: 9,
  labelFontBold: false,
  labelFontItalic: false,
  labelContains: {
    value: true,
    percentage: false,
    categoryName: false,
    seriesName: false,
    valueFromCell: false,
    showLeaderLines: false,
    legendKey: false,
  },
  labelPosition: "outsideEnd",
  labelNumberFormat: "From source data",
  showTrendline: false,
  trendlineType: "linear",
  trendlinePolyOrder: 2,
  trendlineMovingPeriod: 2,
  axisType: "automatic",
  reverseOrder: false,
  yMin: "",
  yMax: "",
  yUnit: "",
  yLogScale: false,
  gapWidth: 219, // WPS default — matches ChartRenderer.parseStyles
  seriesColor: "#4472C4",
  seriesColors: [],
  pieStartAngle: 0,
  pieExplosion: 0,
  axisFont: "SimSun",
  axisFontSize: 9,
  axisColor: "#595959",
  axisBold: false,
  axisItalic: false,
  axisNumberFormat: "From source data",
  // Category-axis factory defaults mirror the global font row (base family,
  // base size 12, global text colour #595959) so an untouched horizontal axis
  // shows the same settings as the global "Chart Colors and Font" section.
  catFont: "SimSun",
  catFontSize: 12,
  catColor: "#595959",
  catBold: false,
  catItalic: false,
  titleTarget: "vAxis",
  titles: DEFAULT_CHART_TITLES,
};

export function parseChartConfig(seriesJson: string | null | undefined): ChartConfig {
  if (!seriesJson) return { series: [], styles: { ...DEFAULT_STYLES } };
  try {
    const parsed = JSON.parse(seriesJson);
    if (Array.isArray(parsed)) return { series: parsed as ChartSeriesEntry[], styles: { ...DEFAULT_STYLES } };
    if (parsed && typeof parsed === "object") {
      const series = Array.isArray(parsed.series) ? (parsed.series as ChartSeriesEntry[]) : [];
      const ps = parsed.styles ?? {};
      const styles = { ...DEFAULT_STYLES, ...ps } as ChartStyles;
      // `titles` is nested — deep-merge each target so a partial stored blob
      // can't drop sibling targets/fields (shallow spread would replace it).
      styles.titles = {
        chart: { ...DEFAULT_CHART_TITLES.chart, ...(ps.titles?.chart ?? {}) },
        hAxis: { ...DEFAULT_CHART_TITLES.hAxis, ...(ps.titles?.hAxis ?? {}) },
        vAxis: { ...DEFAULT_CHART_TITLES.vAxis, ...(ps.titles?.vAxis ?? {}) },
      };
      return { series, styles };
    }
  } catch {
    // ignore
  }
  return { series: [], styles: { ...DEFAULT_STYLES } };
}

function serializeConfig(c: ChartConfig): string {
  return JSON.stringify(c);
}

/** Keys that match the section keys inside ElementStylesPanel. */
export type StyleSectionKey =
  | "colors" | "titles" | "haxis" | "vaxis" | "series" | "labels" | "trend";

interface EditChartSidebarProps {
  chartId: number;
  sheetId: number;
  chartType?: ChartType | string;
  /** Chart subtype (e.g. "stacked" / "stacked100") — gates options that don't
   *  apply to a variant, like Trendline on a stacked column. */
  chartSubtype?: string | null;
  /** Evaluated cells for the active sheet — used to auto-detect the chart's
   *  category + series ranges so the sidebar reflects the real data. */
  cells: Cell[];
  /** Active sheet name — used to render Excel-style formula refs (=Sheet1!$C$1). */
  sheetName?: string;
  initialDataRange: string | null;
  initialTitle?: string | null;
  initialSeriesJson?: string | null;
  /** When set, jumps to Element Styles tab and opens the matching section.
   *  Used when the user clicks a chart sub-element (title, axis, series, …). */
  initialStyleSection?: StyleSectionKey;
  /** Bumped on every "open" so the sidebar re-targets the clicked element's
   *  section even when already open (and on repeat clicks of the same part). */
  sectionSeq?: number;
  onClose: () => void;
  /** True when the target chart has lost focus — the panel stays open but
   *  renders dimmed (controls remain usable; clicking the chart re-activates). */
  inactive?: boolean;
  /** True while the user is picking the Data Range by dragging on the grid. */
  rangePicking?: boolean;
  /** Live A1 range string mirrored from the grid selection during picking. */
  rangeDraft?: string;
  /** Enter grid range-picking mode for this chart's Data Range. */
  onEnterRangePick?: () => void;
  /** Leave range-picking mode (confirm or cancel both call this). */
  onExitRangePick?: () => void;
}

export function EditChartSidebar({
  chartId,
  sheetId,
  chartType = "column",
  chartSubtype = null,
  cells,
  sheetName = "Sheet1",
  initialDataRange,
  initialTitle,
  initialSeriesJson,
  initialStyleSection,
  sectionSeq,
  onClose,
  inactive = false,
  rangePicking = false,
  rangeDraft = "",
  onEnterRangePick,
  onExitRangePick,
}: EditChartSidebarProps) {
  // Honour element-click jumps: clicking a chart sub-element opens us straight
  // on the Element Styles tab with the matching section expanded.
  const [tab, setTab] = useState<"data" | "styles">(initialStyleSection ? "styles" : "data");
  // When the user clicks a chart sub-element (title / axis / series), jump to
  // the Element Styles tab — even if we're already open on another tab.
  useEffect(() => {
    if (initialStyleSection) setTab("styles");
  }, [sectionSeq, initialStyleSection]);
  const { trigger: updateChart } = useUpdateChart(chartId, sheetId);
  const [config, setConfig] = useState<ChartConfig>(() => parseChartConfig(initialSeriesJson));
  const capability = useMemo(() => caps(chartType, chartSubtype), [chartType, chartSubtype]);

  // Skip the next prop-sync if WE just persisted (avoids snap-back during the
  // 200ms debounce). Set right before each PATCH, cleared by the SWR-driven
  // re-render that lands the same JSON we just wrote.
  const justWroteRef = useRef<string | null>(null);

  const pendingRef = useRef<NodeJS.Timeout | null>(null);
  const persistConfig = useCallback(
    (next: ChartConfig) => {
      if (pendingRef.current) clearTimeout(pendingRef.current);
      const payload = serializeConfig(next);
      justWroteRef.current = payload;
      pendingRef.current = setTimeout(() => {
        updateChart({ series_json: payload }).catch(console.error);
      }, 200);
    },
    [updateChart],
  );

  // Live-sync from external writes (e.g. ChartElementsPopover toggling
  // showTitle / showLegend / showDataLabels). The popover PATCHes series_json
  // directly; SWR revalidation feeds the new JSON back through this prop,
  // and we mirror it into local state so the sidebar's controls reflect it.
  useEffect(() => {
    const incoming = initialSeriesJson ?? "";
    if (justWroteRef.current && incoming === justWroteRef.current) {
      // Echo of our own write — clear the guard, keep local state authoritative.
      justWroteRef.current = null;
      return;
    }
    setConfig(parseChartConfig(initialSeriesJson));
  }, [initialSeriesJson]);

  // Chart-title TEXT lives in the chart.title column (authoritative). The
  // Titles section edits it via this debounced committer; local state keeps the
  // input responsive while typing.
  const [titleText, setTitleText] = useState(initialTitle ?? "");
  useEffect(() => { setTitleText(initialTitle ?? ""); }, [initialTitle]);
  const titleTimerRef = useRef<NodeJS.Timeout | null>(null);
  const commitChartTitle = useCallback(
    (t: string) => {
      setTitleText(t);
      if (titleTimerRef.current) clearTimeout(titleTimerRef.current);
      titleTimerRef.current = setTimeout(() => {
        updateChart({ title: t.trim() || null }).catch(console.error);
      }, 200);
    },
    [updateChart],
  );

  const setStyles = useCallback(
    (patch: Partial<ChartStyles>) => {
      setConfig((prev) => {
        const next = { ...prev, styles: { ...prev.styles, ...patch } };
        persistConfig(next);
        return next;
      });
    },
    [persistConfig],
  );

  const setSeries = useCallback(
    (mut: (s: ChartSeriesEntry[]) => ChartSeriesEntry[]) => {
      setConfig((prev) => {
        const next = { ...prev, series: mut(prev.series) };
        persistConfig(next);
        return next;
      });
    },
    [persistConfig],
  );

  return (
    <div
      data-chart-sidebar
      onMouseDown={(e) => e.stopPropagation()}
      onClick={(e) => e.stopPropagation()}
      style={{
        // Docked, in-flow flex sibling of the grid column: fixed 300px wide,
        // full height. The grid (flex-1) contracts beside it instead of being
        // overlapped.
        flex: "0 0 300px", width: 300, alignSelf: "stretch", minHeight: 0,
        background: BG,
        borderLeft: "1px solid rgba(13,13,13,0.08)",
        color: TEXT, display: "flex", flexDirection: "column", overflow: "hidden",
        // Dimmed when the chart loses focus; clicking the chart re-activates it.
        opacity: inactive ? 0.55 : 1,
        transition: "opacity 120ms ease",
      }}
    >
      <div style={{ padding: "14px 20px", flex: 1, display: "flex", flexDirection: "column", minHeight: 0 }}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", paddingBottom: 14 }}>
          <div style={{ fontSize: 16, fontWeight: 600, lineHeight: "24px" }}>Edit Chart</div>
          <button
            type="button" onClick={onClose} aria-label="Close"
            style={{
              width: 28, height: 28, border: "none", background: "transparent",
              borderRadius: 6, cursor: "pointer", display: "flex",
              alignItems: "center", justifyContent: "center",
            }}
          >
            <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
              <path d="M3 13L13 3M3 3L13 13" stroke="#6B6B6B" strokeWidth="1.5" strokeLinecap="round" />
            </svg>
          </button>
        </div>

        <div style={{ display: "flex", padding: "8px 0 6px", borderBottom: `1px solid ${SUBTLE}` }}>
          <TabButton label="Data and Series" active={tab === "data"} onClick={() => setTab("data")} />
          <TabButton label="Element Styles" active={tab === "styles"} onClick={() => setTab("styles")} />
        </div>

        <div style={{ marginTop: 20, flex: 1, overflow: "auto", display: "flex", flexDirection: "column", gap: 24 }}>
          {tab === "data" ? (
            <DataAndSeriesPanel
              chartId={chartId}
              sheetId={sheetId}
              cells={cells}
              sheetName={sheetName}
              initialDataRange={initialDataRange}
              initialTitle={initialTitle ?? null}
              config={config}
              setStyles={setStyles}
              setSeries={setSeries}
              rangePicking={rangePicking}
              rangeDraft={rangeDraft}
              onEnterRangePick={onEnterRangePick}
              onExitRangePick={onExitRangePick}
            />
          ) : (
            <ElementStylesPanel
              config={config}
              setStyles={setStyles}
              capability={capability}
              chartType={chartType}
              cells={cells}
              dataRange={initialDataRange}
              setSeries={setSeries}
              initialSection={initialStyleSection}
              sectionSeq={sectionSeq}
              chartTitleText={titleText}
              onChartTitleChange={commitChartTitle}
            />
          )}
        </div>
      </div>
    </div>
  );
}

function TabButton({ label, active, onClick }: { label: string; active: boolean; onClick: () => void }) {
  return (
    <button
      type="button" onClick={onClick}
      style={{
        position: "relative", marginRight: 20, padding: "0 4px",
        border: "none", background: "transparent",
        fontSize: 16, fontWeight: active ? 600 : 400, lineHeight: "24px",
        color: active ? WPS_GREEN : TEXT, cursor: "pointer",
      }}
    >
      {label}
      {active && (
        <span style={{ position: "absolute", left: 4, right: 4, bottom: -8, height: 2, background: WPS_GREEN, borderRadius: 8 }} />
      )}
    </button>
  );
}

// ── Data and Series tab (matches WPS DOM) ──────────────────────────────────
function DataAndSeriesPanel({
  chartId,
  sheetId,
  cells,
  sheetName,
  initialDataRange,
  initialTitle,
  config,
  setStyles,
  setSeries,
  rangePicking = false,
  rangeDraft = "",
  onEnterRangePick,
  onExitRangePick,
}: {
  chartId: number;
  sheetId: number;
  cells: Cell[];
  sheetName: string;
  initialDataRange: string | null;
  initialTitle: string | null;
  config: ChartConfig;
  setStyles: (p: Partial<ChartStyles>) => void;
  setSeries: (m: (s: ChartSeriesEntry[]) => ChartSeriesEntry[]) => void;
  rangePicking?: boolean;
  rangeDraft?: string;
  onEnterRangePick?: () => void;
  onExitRangePick?: () => void;
}) {
  const { trigger: updateChart } = useUpdateChart(chartId, sheetId);
  const [range, setRange] = useState(initialDataRange ?? "");
  const [title, setTitle] = useState(initialTitle ?? "");
  // Which control owns the single grid-pick channel: the chart Data Range
  // (seriesPick = null) or a specific series field. Only one picks at a time.
  const [seriesPick, setSeriesPick] = useState<{ idx: number; field: "name" | "range" } | null>(null);

  // While picking the DATA RANGE, mirror the live grid selection into the field.
  // (Series-field picks route the draft to the row instead — see below.)
  useEffect(() => {
    if (rangePicking && !seriesPick) setRange(rangeDraft);
  }, [rangePicking, rangeDraft, seriesPick]);
  // If pick mode ends externally (Escape handled in the page), drop the target.
  useEffect(() => {
    if (!rangePicking) setSeriesPick(null);
  }, [rangePicking]);

  const commitRange = (value?: string) => {
    const v = (value ?? range).trim();
    const changed = v !== (initialDataRange ?? "").trim();
    setRange(v);
    updateChart({ data_range: v || null }).catch(console.error);
    // A genuine data-range change re-plots the chart, so clear any materialised
    // series (and the cleared flag) — both this Series list and the renderer
    // then re-derive from the NEW range (Excel behaviour). Skipped on no-op
    // commits (blur / re-confirming the same range) to preserve customizations.
    if (changed) {
      setSeries(() => []);
      setStyles({ seriesCleared: false });
    }
  };
  const commitTitle = () => { updateChart({ title: title.trim() || null }).catch(console.error); };

  // Data Range pick button: toggle grid range-selection mode on/off.
  const handlePickToggle = () => {
    if (rangePicking && !seriesPick) onExitRangePick?.();
    else { setSeriesPick(null); onEnterRangePick?.(); }
  };
  // Confirm: persist the picked range, then leave picking mode.
  const handleConfirmPick = () => {
    commitRange(rangeDraft);
    onExitRangePick?.();
  };
  // Cancel: drop the draft, restore the original range, leave picking mode.
  const handleCancelPick = () => {
    setRange(initialDataRange ?? "");
    onExitRangePick?.();
  };

  // ── Per-series field picking (Name / Values) — shares the one grid channel ──
  const handleSeriesPick = (idx: number, field: "name" | "range") => {
    if (seriesPick && seriesPick.idx === idx && seriesPick.field === field) {
      onExitRangePick?.(); // clicking the active field's button again cancels
    } else {
      setSeriesPick({ idx, field });
      onEnterRangePick?.();
    }
  };
  const confirmSeriesPick = () => {
    if (seriesPick) {
      const a1 = fromFormulaRef(rangeDraft); // plain A1, matches analysis.valueRange
      const { idx, field } = seriesPick;
      // Values store plain A1 (so the renderer re-maps); Name stores the cell
      // formula ref (renderer resolves it to the header value).
      const next = field === "range" ? a1 : toFormulaRef(sheetName, a1);
      if (swapped) {
        // Transposed series: write the picked range/name into the swap overlay.
        setSwapSeries((prev) => prev.map((e, i) => (i === idx ? { ...e, [field]: next } : e)));
      } else {
        editSeries((prev) => prev.map((e, i) => (i === idx ? { ...e, [field]: next } : e)));
      }
    }
    setSeriesPick(null);
    onExitRangePick?.();
  };
  const cancelSeriesPick = () => { setSeriesPick(null); onExitRangePick?.(); };
  // Live grid selection shown in the field being picked (as a formula ref).
  const seriesDraftRef = toFormulaRef(sheetName, fromFormulaRef(rangeDraft));

  // "Show empty cell as" supports Air / Zero only; any legacy "gap" shows as Air.
  const emptyLabel = config.styles.emptyAs === "zero" ? "Zero" : "Air";

  // Auto-detect the category range + series from the chart's data so the
  // sidebar shows the real ranges (Excel-style), not empty placeholders.
  const analysis = useMemo(() => analyzeChartRange(cells, range), [cells, range]);
  // When the user hasn't manually defined series, surface the auto-detected
  // ones (name + value range). Editing/adding materialises them into config.
  const autoSeries = analysis.series.map((s, i) => ({
    name: s.name,
    range: s.valueRange,
    color: AUTO_SERIES_COLORS[i % AUTO_SERIES_COLORS.length],
  }));
  // Cleared (all deleted) → empty list; else config series, falling back to the
  // auto-detected ones when the user hasn't materialised them yet.
  const cleared = config.styles.seriesCleared;
  const displayedSeries = cleared ? [] : config.series.length > 0 ? config.series : autoSeries;
  // Switch Row/Column: when on, the SERIES are the data ROWS (the transpose).
  // These are editable via a swapSeries overlay (rename / hide / reorder /
  // delete), mirroring the renderer. The overlay is authoritative once
  // non-empty; until then it's identity over every data row.
  const swapped = config.styles.swapAxes;
  const swapRowCount = analysis.categories.length;
  const materializeSwap = (): SwapSeriesEntry[] => {
    const existing = (config.styles.swapSeries ?? []).filter((m) => m.row >= 0 && m.row < swapRowCount);
    return existing.length
      ? existing
      : analysis.categories.map((_, ci) => ({ row: ci } as SwapSeriesEntry));
  };
  const swapSeries = materializeSwap();
  const setSwapSeries = (mut: (s: SwapSeriesEntry[]) => SwapSeriesEntry[]) => {
    setStyles({ swapSeries: mut(materializeSwap()) });
  };
  // Collapsed-header label: a picked name-ref resolves to the cell's text, a
  // literal rename shows as-is, else the row's category label.
  const swapRowName = (m: SwapSeriesEntry) =>
    resolveSeriesDisplayName(m.name, cells, analysis.categories[m.row] ?? `${m.row + 1}`, m.row);
  // Excel-style Name/Values refs for a transposed series sourced from data ROW
  // `row`: Name = that row's category-label cell (=Sheet1!$A$2), Values = that
  // row spanning the first→last series columns (=Sheet1!$B$2:$D$2). Derived from
  // the same analysis the renderer transposes, so they match what's plotted.
  const swapRefs = (row: number): { nameRef: string; valuesRef: string } => {
    const a1Col = (a1: string) => a1.match(/[A-Z]+/)?.[0] ?? "";
    const a1Row = (a1: string) => parseInt(a1.match(/\d+/)?.[0] ?? "0", 10);
    let nameRef = "";
    if (analysis.categoryRange) {
      const start = analysis.categoryRange.split(":")[0]; // e.g. "A2"
      const col = a1Col(start);
      const r = a1Row(start) + row;
      if (col && r) nameRef = toFormulaRef(sheetName, `${col}${r}`);
    }
    let valuesRef = "";
    if (analysis.series.length > 0) {
      const firstStart = analysis.series[0].valueRange.split(":")[0];
      const lastStart = analysis.series[analysis.series.length - 1].valueRange.split(":")[0];
      const firstCol = a1Col(firstStart);
      const lastCol = a1Col(lastStart);
      const r = a1Row(firstStart) + row;
      if (firstCol && r) {
        const a1 = firstCol === lastCol ? `${firstCol}${r}` : `${firstCol}${r}:${lastCol}${r}`;
        valuesRef = toFormulaRef(sheetName, a1);
      }
    }
    return { nameRef, valuesRef };
  };
  // Materialise auto series into editable config, then apply a mutation.
  const editSeries = (mut: (s: ChartSeriesEntry[]) => ChartSeriesEntry[]) => {
    setSeries((prev) => mut(prev.length > 0 ? prev : autoSeries));
  };
  // Delete a series; deleting the last one marks the chart explicitly cleared
  // (so it renders empty instead of reverting to the auto-detected series).
  const handleDeleteSeries = (i: number) => {
    editSeries((prev) => prev.filter((_, idx) => idx !== i));
    if (displayedSeries.length <= 1) setStyles({ seriesCleared: true });
  };
  // Add a series; clears the "cleared" flag and starts fresh when it was set.
  const handleAddSeries = () => {
    setStyles({ seriesCleared: false });
    setSeries((prev) => {
      const base = cleared ? [] : prev.length > 0 ? prev : autoSeries;
      return [...base, { name: `Series ${base.length + 1}`, range: "", color: AUTO_SERIES_COLORS[base.length % AUTO_SERIES_COLORS.length] }];
    });
  };

  return (
    <>
      {/* Chart Title */}
      <div>
        <Label>Chart Title</Label>
        <InputField value={title} onChange={setTitle} onCommit={commitTitle} placeholder="(no title)" />
      </div>

      {/* Data Range */}
      <div>
        <Label>Data Range</Label>
        <RangeInput
          value={range}
          onChange={setRange}
          onCommit={() => commitRange()}
          placeholder="Select data range"
          picking={rangePicking && !seriesPick}
          onPick={handlePickToggle}
        />
        {rangePicking && !seriesPick && (
          <div style={{ display: "flex", alignItems: "center", gap: 8, marginTop: 8 }}>
            <span style={{ flex: 1, fontSize: 12, color: WPS_GREEN }}>
              Drag on the sheet to select a range
            </span>
            <button
              type="button"
              onClick={handleConfirmPick}
              style={{ padding: "3px 12px", background: WPS_GREEN, color: "#fff", border: "none", borderRadius: 6, fontSize: 13, cursor: "pointer" }}
            >
              OK
            </button>
            <button
              type="button"
              onClick={handleCancelPick}
              style={{ padding: "3px 12px", background: "#fff", color: TEXT, border: `1px solid ${SUBTLE}`, borderRadius: 6, fontSize: 13, cursor: "pointer" }}
            >
              Cancel
            </button>
          </div>
        )}
      </div>

      {/* Switch Row/Column — plain action (no tick); flips which axis is
          series vs category. The renderer transposes the multi-series view
          when swapAxes is set. */}
      <div>
        <OutlineButton onClick={() => setStyles({ swapAxes: !config.styles.swapAxes })}>
          Switch Row/Column
        </OutlineButton>
      </div>

      {/* Horizontal Axis - Category — auto-derived from the data range, not
          user-editable (disabled: greyed + not-allowed cursor). */}
      <div>
        <Label>Horizontal Axis - Category</Label>
        <RangeInput
          value={analysis.categoryRange ?? ""}
          onChange={() => {}}
          onCommit={() => {}}
          placeholder="Select data range"
          disabled
        />
      </div>

      {/* Series */}
      <div>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 8 }}>
          <div style={{ fontSize: 14, fontWeight: 600 }}>Series</div>
          <button
            type="button"
            onClick={swapped ? undefined : handleAddSeries}
            disabled={swapped}
            title={swapped ? "Turn off Switch Row/Column to add series" : "Add series"}
            style={{
              display: "inline-flex", alignItems: "center", gap: 4, padding: "2px 8px",
              border: "none", background: "transparent", borderRadius: 6,
              cursor: swapped ? "not-allowed" : "pointer", color: TEXT, fontSize: 13,
              opacity: swapped ? 0.4 : 1,
            }}
          >
            <svg width="14" height="14" viewBox="0 0 16 16" fill="none">
              <path d="M1.75 8H14.25M8 14.25V1.75" stroke="#333" strokeWidth="1.5" strokeLinecap="round" />
            </svg>
            Add
          </button>
        </div>
        {/* Switch Row/Column on → editable transposed series (one per data row),
            backed by the swapSeries overlay. Otherwise the normal column series:
            cleared → empty list (chart renders empty); else a placeholder row
            when there's no data to auto-detect. */}
        {swapped
          ? swapSeries.map((m, i) => {
              const refs = swapRefs(m.row);
              // Field values: user override (name / picked range) else the auto
              // transposed refs. Picked range stored as plain A1 → show as a ref.
              const nameValue = m.name ?? refs.nameRef;
              const valuesValue = m.range ? toFormulaRef(sheetName, m.range) : refs.valuesRef;
              return (
              <SwapSeriesRow
                key={`${m.row}-${i}`}
                index={i}
                name={swapRowName(m)}
                nameValue={nameValue}
                valuesValue={valuesValue}
                hidden={!!m.hidden}
                onRename={(v) => setSwapSeries((prev) => prev.map((e, idx) => (idx === i ? { ...e, name: v.trim() || undefined } : e)))}
                onSetRange={(v) => setSwapSeries((prev) => prev.map((e, idx) => (idx === i ? { ...e, range: v.trim() || undefined } : e)))}
                onToggleHidden={() => setSwapSeries((prev) => prev.map((e, idx) => (idx === i ? { ...e, hidden: !e.hidden } : e)))}
                onDelete={() => setSwapSeries((prev) => prev.filter((_, idx) => idx !== i))}
                onReorder={(from, to) => setSwapSeries((prev) => {
                  const next = [...prev];
                  const [moved] = next.splice(from, 1);
                  next.splice(to, 0, moved);
                  return next;
                })}
                pickField={seriesPick?.idx === i ? seriesPick.field : null}
                draftRef={seriesDraftRef}
                onPickField={(field) => handleSeriesPick(i, field)}
                onConfirmPick={confirmSeriesPick}
                onCancelPick={cancelSeriesPick}
              />
              );
            })
          : (displayedSeries.length === 0 && !cleared
              ? [{ name: "Series 1", range: "", color: "#4285F4" }]
              : displayedSeries
            ).map((s, i) => (
              <SeriesRow
                key={i}
                entry={s}
                index={i}
                displayName={resolveSeriesDisplayName(s.name, cells, analysis.series[i]?.name, i)}
                nameRef={s.name && s.name.startsWith("=") ? s.name : toFormulaRef(sheetName, analysis.series[i]?.nameRef)}
                valuesRef={toFormulaRef(sheetName, s.range || analysis.series[i]?.valueRange || "")}
                onChange={(patch) => editSeries((prev) => prev.map((e, idx) => (idx === i ? { ...e, ...patch } : e)))}
                onDelete={() => handleDeleteSeries(i)}
                onToggleHidden={() => editSeries((prev) => prev.map((e, idx) => (idx === i ? { ...e, hidden: !e.hidden } : e)))}
                onReorder={(from, to) => editSeries((prev) => {
                  const next = [...prev];
                  const [moved] = next.splice(from, 1);
                  next.splice(to, 0, moved);
                  return next;
                })}
                pickField={seriesPick?.idx === i ? seriesPick.field : null}
                draftRef={seriesDraftRef}
                onPickField={(field) => handleSeriesPick(i, field)}
                onConfirmPick={confirmSeriesPick}
                onCancelPick={cancelSeriesPick}
              />
            ))}
      </div>

      {/* More Options */}
      <div>
        <div style={{ fontSize: 14, fontWeight: 700, lineHeight: "22px", marginBottom: 11 }}>More Options</div>

        <div style={{ marginBottom: 8, fontSize: 14, lineHeight: "22px" }}>Show empty cell as</div>
        <SelectDropdown
          value={emptyLabel}
          options={["Air", "Zero"]}
          onSelect={(o) => setStyles({ emptyAs: o.toLowerCase() as "air" | "zero" })}
        />

        {/* "Show data in hidden rows and columns" — disabled product-wide
            (matches the Logarithmic scale / Number Format disabled controls). */}
        <label
          style={{ display: "flex", alignItems: "flex-start", gap: 8, marginTop: 16, cursor: "not-allowed", opacity: 0.4 }}
        >
          <input
            type="checkbox"
            checked={config.styles.showHidden}
            disabled
            readOnly
            style={{ marginTop: 2 }}
          />
          <span style={{ fontSize: 13, lineHeight: "20px" }}>Show data in hidden rows and columns</span>
        </label>
      </div>
    </>
  );
}

// Eye (visible) / eye-off (hidden) icons for the per-series show/hide toggle.
function EyeIcon({ off }: { off?: boolean }) {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="#333" strokeWidth={1.3}>
      <circle cx="8" cy="8" r="2.25" />
      <path d="M8 3.25C2.85 3.25 1 8 1 8s1.85 4.75 7 4.75S15 8 15 8 13.15 3.25 8 3.25Z" strokeLinecap="round" />
      {off && <path d="M2.5 13.5 13.5 2.5" stroke="#333" strokeWidth={1.3} strokeLinecap="round" />}
    </svg>
  );
}
function TrashIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="#333" strokeWidth={1.3}>
      <path d="M5.75 1.33H10.25M1.75 3.75H14.25M12.5 4.25 11.64 12.9c-.08.77-.72 1.35-1.5 1.35H5.86c-.77 0-1.42-.58-1.49-1.35L3.5 4.25M8 6.75v3.5" strokeLinecap="round" />
    </svg>
  );
}
function RangePickIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
      <path d="M15.32 11.24 9.91 9.02c-.25-.1-.49.15-.39.4l2.22 5.4c.1.25.44.25.55.01l.96-2.08 2.08-.96c.24-.11.23-.45 0-.55Z" fill="#418F1F" />
      <path d="M8 14.25H3.25A1.5 1.5 0 0 1 1.75 12.75V3.25A1.5 1.5 0 0 1 3.25 1.75h9.5A1.5 1.5 0 0 1 14.25 3.25V8M1.75 5.75H14.25M1.75 10.25H8" stroke="#333" strokeWidth={1.2} fill="none" />
    </svg>
  );
}

// ── Series row — Excel/WPS style: drag handle + name + show/hide + delete;
//    expands to Name + Values range fields. ───────────────────────────────────
function SeriesRow({
  entry, index, displayName, nameRef, valuesRef, onChange, onDelete, onToggleHidden, onReorder,
  pickField, draftRef, onPickField, onConfirmPick, onCancelPick, readOnly = false,
}: {
  entry: ChartSeriesEntry;
  index: number;
  /** Resolved legend label for the collapsed row header — a picked Name range
   *  shows the cells' TEXT space-joined (e.g. "Revenue", "Jan Feb Mar"), not
   *  its ref (=Sheet1!$C$9). */
  displayName: string;
  /** Excel-style formula refs for the Name / Values fields (=Sheet1!$C$1). */
  nameRef: string;
  valuesRef: string;
  onChange: (patch: Partial<ChartSeriesEntry>) => void;
  onDelete: () => void;
  onToggleHidden: () => void;
  onReorder?: (from: number, to: number) => void;
  /** Which field of THIS row is in grid-pick mode (null = none). */
  pickField?: "name" | "range" | null;
  /** Live grid-selection ref to show in the field being picked. */
  draftRef?: string;
  onPickField?: (field: "name" | "range") => void;
  onConfirmPick?: () => void;
  onCancelPick?: () => void;
  /** Display-only row (Switch Row/Column on): no expand / reorder / hide /
   *  delete / range editing — the swapped series aren't individually editable. */
  readOnly?: boolean;
}) {
  const [expanded, setExpanded] = useState(false);
  const hidden = !!entry.hidden;
  const canReorder = !readOnly && !!onReorder;
  return (
    <div
      style={{ marginBottom: 6 }}
      draggable={canReorder}
      onDragStart={(e) => { e.dataTransfer.setData("text/plain", String(index)); }}
      onDragOver={(e) => { if (canReorder) e.preventDefault(); }}
      onDrop={(e) => {
        if (!canReorder) return;
        e.preventDefault();
        const from = parseInt(e.dataTransfer.getData("text/plain"), 10);
        if (!Number.isNaN(from) && from !== index) onReorder!(from, index);
      }}
    >
      {/* Header row — blue border when expanded (matches reference active row). */}
      <div
        onClick={() => { if (!readOnly) setExpanded((v) => !v); }}
        style={{
          display: "flex", alignItems: "center", gap: 6,
          padding: "5px 8px", background: "#fff",
          border: `1px solid ${expanded ? "#1e5fc7" : SUBTLE}`, borderRadius: 8,
          fontSize: 13, lineHeight: "22px", cursor: readOnly ? "default" : "pointer",
          opacity: hidden ? 0.5 : 1,
        }}
      >
        {/* drag handle (play-triangle rotated, reorder) */}
        <span
          title={readOnly ? "" : "Drag to reorder"}
          style={{ cursor: readOnly ? "default" : "move", color: "#757575", display: "flex", transform: "rotate(90deg)", opacity: readOnly ? 0.4 : 1 }}
          onClick={(e) => e.stopPropagation()}
        >
          <svg width="14" height="14" viewBox="0 0 16 16" fill="#757575">
            <path d="M6.02 11.4C5.58 11.68 5 11.35 5 10.83V5.17c0-.52.56-.84 1.01-.58 1.7 1 2.95 1.74 4.66 2.74.43.26.44.89.01 1.16L6.02 11.4Z" />
          </svg>
        </span>
        <span style={{ flex: 1, overflow: "hidden", textOverflow: "ellipsis", cursor: readOnly ? "default" : "move" }}>
          {displayName || `Series ${index + 1}`}
        </span>
        {!readOnly && (
          <>
            <button
              type="button"
              onClick={(e) => { e.stopPropagation(); onToggleHidden(); }}
              style={{ background: "transparent", border: "none", cursor: "pointer", padding: 3, display: "flex", borderRadius: 4 }}
              aria-label={hidden ? "Show series" : "Hide series"}
              title={hidden ? "Show series" : "Hide series"}
            >
              <EyeIcon off={hidden} />
            </button>
            <button
              type="button"
              onClick={(e) => { e.stopPropagation(); onDelete(); }}
              style={{ background: "transparent", border: "none", cursor: "pointer", padding: 3, display: "flex", borderRadius: 4 }}
              aria-label="Remove series" title="Remove series"
            >
              <TrashIcon />
            </button>
          </>
        )}
      </div>

      {!readOnly && expanded && (
        <div style={{ padding: "12px 0 7px", display: "flex", flexDirection: "column", gap: 12 }}>
          {/* Excel "Edit Series" style: Name + Values shown as absolute formula
              references (=Sheet1!$C$1). */}
          <SeriesRefRow
            label="Name" value={nameRef} onChange={(v) => onChange({ name: v })} placeholder="Select data range"
            picking={pickField === "name"} draftValue={draftRef}
            onPick={() => onPickField?.("name")} onConfirm={onConfirmPick} onCancel={onCancelPick}
          />
          <SeriesRefRow
            label="Values" value={valuesRef} onChange={(v) => onChange({ range: fromFormulaRef(v) })} placeholder="Select data range"
            picking={pickField === "range"} draftValue={draftRef}
            onPick={() => onPickField?.("range")} onConfirm={onConfirmPick} onCancel={onCancelPick}
          />
        </div>
      )}
    </div>
  );
}

// ── Swapped series row (Switch Row/Column on) — a transposed series maps to a
//    data ROW. Same Name + Values + grid-pick affordances as a normal row: Name
//    renames / picks the label cell; Values picks the row's data range (stored
//    on the swap overlay and honoured by the renderer). ───────────────────────
function SwapSeriesRow({
  index, name, nameValue, valuesValue, hidden, onRename, onSetRange,
  onToggleHidden, onDelete, onReorder,
  pickField, draftRef, onPickField, onConfirmPick, onCancelPick,
}: {
  index: number;
  /** Resolved label for the collapsed header. */
  name: string;
  /** Name field value: the user's name/ref override, else the auto name-cell
   *  ref (=Sheet1!$A$2). */
  nameValue: string;
  /** Values field value: the user's picked range (as a ref), else the auto
   *  transposed-row range (=Sheet1!$B$2:$D$2). */
  valuesValue: string;
  hidden: boolean;
  onRename: (v: string) => void;
  onSetRange: (v: string) => void;
  onToggleHidden: () => void;
  onDelete: () => void;
  onReorder: (from: number, to: number) => void;
  pickField?: "name" | "range" | null;
  draftRef?: string;
  onPickField?: (field: "name" | "range") => void;
  onConfirmPick?: () => void;
  onCancelPick?: () => void;
}) {
  const [expanded, setExpanded] = useState(false);
  return (
    <div
      style={{ marginBottom: 6 }}
      draggable
      onDragStart={(e) => { e.dataTransfer.setData("text/plain", String(index)); }}
      onDragOver={(e) => e.preventDefault()}
      onDrop={(e) => {
        e.preventDefault();
        const from = parseInt(e.dataTransfer.getData("text/plain"), 10);
        if (!Number.isNaN(from) && from !== index) onReorder(from, index);
      }}
    >
      <div
        onClick={() => setExpanded((v) => !v)}
        style={{
          display: "flex", alignItems: "center", gap: 6,
          padding: "5px 8px", background: "#fff",
          border: `1px solid ${expanded ? "#1e5fc7" : SUBTLE}`, borderRadius: 8,
          fontSize: 13, lineHeight: "22px", cursor: "pointer", opacity: hidden ? 0.5 : 1,
        }}
      >
        <span title="Drag to reorder" style={{ cursor: "move", color: "#757575", display: "flex", transform: "rotate(90deg)" }} onClick={(e) => e.stopPropagation()}>
          <svg width="14" height="14" viewBox="0 0 16 16" fill="#757575">
            <path d="M6.02 11.4C5.58 11.68 5 11.35 5 10.83V5.17c0-.52.56-.84 1.01-.58 1.7 1 2.95 1.74 4.66 2.74.43.26.44.89.01 1.16L6.02 11.4Z" />
          </svg>
        </span>
        <span style={{ flex: 1, overflow: "hidden", textOverflow: "ellipsis", cursor: "move" }}>{name || `Series ${index + 1}`}</span>
        <button type="button" onClick={(e) => { e.stopPropagation(); onToggleHidden(); }} style={{ background: "transparent", border: "none", cursor: "pointer", padding: 3, display: "flex", borderRadius: 4 }} aria-label={hidden ? "Show series" : "Hide series"} title={hidden ? "Show series" : "Hide series"}>
          <EyeIcon off={hidden} />
        </button>
        <button type="button" onClick={(e) => { e.stopPropagation(); onDelete(); }} style={{ background: "transparent", border: "none", cursor: "pointer", padding: 3, display: "flex", borderRadius: 4 }} aria-label="Remove series" title="Remove series">
          <TrashIcon />
        </button>
      </div>

      {expanded && (
        <div style={{ padding: "12px 0 7px", display: "flex", flexDirection: "column", gap: 12 }}>
          {/* Same Name + Values + grid-pick layout as a normal series row. */}
          <SeriesRefRow
            label="Name" value={nameValue} onChange={onRename} placeholder="Select data range"
            picking={pickField === "name"} draftValue={draftRef}
            onPick={() => onPickField?.("name")} onConfirm={onConfirmPick} onCancel={onCancelPick}
          />
          <SeriesRefRow
            label="Values" value={valuesValue} onChange={(v) => onSetRange(fromFormulaRef(v))} placeholder="Select data range"
            picking={pickField === "range"} draftValue={draftRef}
            onPick={() => onPickField?.("range")} onConfirm={onConfirmPick} onCancel={onCancelPick}
          />
        </div>
      )}
    </div>
  );
}

// Convert a displayed formula ref (=Sheet1!$C$2:$C$7) back to plain A1 (C2:C7).
// Idempotent on already-plain input, so manual A1 typing normalises too. Plain
// A1 is what the renderer matches series against (analysis.valueRange).
/** Resolve a series' legend label for the collapsed row header. A "=ref" name
 *  resolves to the referenced cells' TEXT, space-joined (a single Name cell →
 *  "Revenue"; a multi-cell Name range → "Jan Feb Mar"), so the header shows the
 *  selected values rather than "=Sheet1!$C$9" or a bare "Series N". A literal
 *  name is used as-is; empty falls back to the auto-detected header. */
export function resolveSeriesDisplayName(
  name: string | undefined,
  cells: Cell[],
  autoName: string | undefined,
  index: number,
): string {
  const raw = name?.trim();
  if (raw && !raw.startsWith("=")) return raw;
  if (raw && raw.startsWith("=")) {
    const joined = resolveRangeValues(raw, cells);
    if (joined) return joined;
  }
  return autoName || `Series ${index + 1}`;
}

/** Resolve a Name/Values range ref (=Sheet1!$B$8:$C$10) to the TEXT of every
 *  non-empty cell it covers, in row-major order, space-joined — so the Name
 *  field can surface the selected values (e.g. "Jan Feb Mar") instead of the
 *  raw formula. Returns "" when the ref is empty, a literal name, or resolves
 *  to no values, so the caller falls back to showing the ref itself. */
export function resolveRangeValues(ref: string, cells: Cell[]): string {
  const a1 = fromFormulaRef(ref); // → bare A1 like "B8:C10" or "C9"
  if (!a1) return "";
  const parseCell = (p: string): { col: number; row: number } | null => {
    const m = p.match(/^([A-Z]+)(\d+)$/);
    if (!m) return null;
    const col = m[1].split("").reduce((n, ch) => n * 26 + (ch.charCodeAt(0) - 64), 0);
    return { col, row: parseInt(m[2], 10) };
  };
  const [startStr, endStr] = a1.split(":");
  const start = parseCell(startStr);
  const end = parseCell(endStr ?? startStr);
  if (!start || !end) return "";
  const r1 = Math.min(start.row, end.row), r2 = Math.max(start.row, end.row);
  const c1 = Math.min(start.col, end.col), c2 = Math.max(start.col, end.col);
  const out: string[] = [];
  for (let r = r1; r <= r2; r++) {
    for (let c = c1; c <= c2; c++) {
      const v = cells.find((x) => x.row === r && x.col === c)?.value;
      if (v != null && String(v).length > 0) out.push(String(v));
    }
  }
  return out.join(" ");
}

export function fromFormulaRef(input: string): string {
  if (!input) return "";
  let s = input.trim();
  if (s.startsWith("=")) s = s.slice(1);
  const bang = s.lastIndexOf("!"); // drop a "SheetName!" prefix
  if (bang >= 0) s = s.slice(bang + 1);
  return s.replace(/\$/g, "").toUpperCase();
}

// One labelled range/text field (Name / Values) with the green range-pick icon.
// Manual edits commit on blur/Enter (the parent normalises); the pick button
// drives grid selection (green highlight + OK/Cancel while active), mirroring
// the main Data Range picker.
function SeriesRefRow({
  label, value, onChange, placeholder, picking, draftValue, onPick, onConfirm, onCancel,
  hidePick = false, inputReadOnly = false,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  placeholder: string;
  picking?: boolean;
  /** Live grid-selection ref shown in the field while picking. */
  draftValue?: string;
  onPick?: () => void;
  onConfirm?: () => void;
  onCancel?: () => void;
  /** Hide the grid range-pick button (field can't be picked from the sheet). */
  hidePick?: boolean;
  /** Render the value as a non-editable ref (e.g. a derived transposed range). */
  inputReadOnly?: boolean;
}) {
  const [draft, setDraft] = useState(value);
  const [focused, setFocused] = useState(false);
  useEffect(() => { if (!focused) setDraft(value); }, [value, focused]);
  const shown = picking ? draftValue ?? "" : focused ? draft : value;
  return (
    <div style={{ paddingLeft: 24, paddingRight: 4 }}>
      <div style={{ display: "flex", alignItems: "center" }}>
        <span style={{ width: 70, fontSize: 14 }}>{label}</span>
        <div
          style={{
            display: "flex", alignItems: "center", flex: 1, height: 34,
            background: "#fff", border: `1px solid ${picking ? WPS_GREEN : SUBTLE}`, borderRadius: 6,
            paddingLeft: 8, paddingRight: 4,
          }}
        >
          <input
            type="text"
            value={shown}
            readOnly={picking || inputReadOnly}
            onFocus={() => { setFocused(true); setDraft(value); }}
            onChange={(e) => setDraft(e.target.value)}
            onBlur={() => { setFocused(false); if (draft !== value) onChange(draft); }}
            onKeyDown={(e) => {
              if (e.key === "Enter") (e.target as HTMLInputElement).blur();
              else if (e.key === "Escape") { setDraft(value); (e.target as HTMLInputElement).blur(); }
            }}
            placeholder={placeholder}
            style={{ flex: 1, minWidth: 0, border: "none", outline: "none", fontSize: 13, background: "transparent", cursor: inputReadOnly ? "default" : "text" }}
          />
          {!hidePick && !inputReadOnly && (
            <button
              type="button"
              aria-label="Pick range"
              title="Select data range on the sheet"
              onClick={onPick}
              style={{ display: "flex", alignItems: "center", justifyContent: "center", width: 28, height: 28, border: "none", borderRadius: 6, background: picking ? "rgba(5,124,82,0.12)" : "transparent", cursor: "pointer" }}
            >
              <RangePickIcon />
            </button>
          )}
        </div>
      </div>
      {picking && (
        <div style={{ display: "flex", alignItems: "center", gap: 8, marginTop: 8, paddingLeft: 70 }}>
          <span style={{ flex: 1, fontSize: 12, color: WPS_GREEN }}>Drag on the sheet to select a range</span>
          <button type="button" onClick={onConfirm} style={{ padding: "3px 12px", background: WPS_GREEN, color: "#fff", border: "none", borderRadius: 6, fontSize: 13, cursor: "pointer" }}>OK</button>
          <button type="button" onClick={onCancel} style={{ padding: "3px 12px", background: "#fff", color: TEXT, border: `1px solid ${SUBTLE}`, borderRadius: 6, fontSize: 13, cursor: "pointer" }}>Cancel</button>
        </div>
      )}
    </div>
  );
}

// ── Element Styles tab (matches WPS DOM) ───────────────────────────────────
const PALETTE = ["#4285F4", "#EA4335", "#FBBC05", "#34A853", "#FF6D00", "#7B1FA2", "#00BCD4", "#795548"];

function ElementStylesPanel({
  config,
  setStyles,
  capability,
  chartType,
  cells,
  dataRange,
  setSeries,
  initialSection,
  sectionSeq,
  chartTitleText,
  onChartTitleChange,
}: {
  config: ChartConfig;
  setStyles: (p: Partial<ChartStyles>) => void;
  capability: Capabilities;
  chartType: string;
  cells: Cell[];
  dataRange: string | null;
  setSeries: (m: (s: ChartSeriesEntry[]) => ChartSeriesEntry[]) => void;
  initialSection?: StyleSectionKey;
  sectionSeq?: number;
  chartTitleText: string;
  onChartTitleChange: (t: string) => void;
}) {
  const [openSection, setOpenSection] = useState<string | null>(initialSection ?? "colors");
  // Re-expand the targeted section whenever the user clicks a chart element
  // (sectionSeq bumps each click, so even re-clicking the same part reopens it).
  useEffect(() => {
    if (initialSection) setOpenSection(initialSection);
  }, [sectionSeq, initialSection]);
  const isOpen = (k: string) => openSection === k;
  const toggle = (k: string) => setOpenSection(openSection === k ? null : k);
  const s = config.styles;

  // Changing the chart-wide font ("Chart Colors and Font") force-cascades onto
  // every title (chart + horizontal/vertical axis) AND re-cascades to BOTH axis
  // tick labels — the global font is the MASTER for the whole chart. For the
  // axes we reset the per-axis override (for the dimension that changed) back to
  // its factory default so the renderer re-inherits the new base: family follows
  // exactly, size scales proportionally (the 9px value axis stays smaller than
  // the base). This guarantees a global change moves an axis even if its own
  // font picker was previously touched.
  const setGlobalFont = (
    patch: Partial<Pick<ChartStyles, "fontFamily" | "fontSize" | "fontBold" | "fontItalic" | "fontColor">>,
  ) => {
    const titlePatch: Partial<TitleStyle> = {};
    if (patch.fontFamily !== undefined) titlePatch.font = patch.fontFamily;
    if (patch.fontSize !== undefined) titlePatch.size = patch.fontSize;
    if (patch.fontBold !== undefined) titlePatch.bold = patch.fontBold;
    if (patch.fontItalic !== undefined) titlePatch.italic = patch.fontItalic;
    if (patch.fontColor !== undefined) titlePatch.color = patch.fontColor;
    const axisCascade: Partial<ChartStyles> = {};
    // Family / bold / italic: write the RESOLVED value onto both axis slots so
    // the per-axis font picker and the rendered axis stay in sync (no "picker
    // says SimSun but it renders Arial" mismatch).
    // Eager cascade onto EVERY element that owns the flag — both axes AND data
    // labels (titles go through titlePatch above). The renderer now reads each
    // element's bold/italic STRAIGHT (no OR with the global), so this cascade is
    // the ONLY path a global change takes to the elements: global ON ⇒ all true,
    // OFF ⇒ all false. A later per-element edit overrides just that element and
    // wins until the next global change. (Parent→child, one-way, last-write-wins.)
    if (patch.fontFamily !== undefined) { axisCascade.axisFont = patch.fontFamily; axisCascade.catFont = patch.fontFamily; axisCascade.labelFontFamily = patch.fontFamily; }
    if (patch.fontBold !== undefined) { axisCascade.axisBold = patch.fontBold; axisCascade.catBold = patch.fontBold; axisCascade.labelFontBold = patch.fontBold; }
    if (patch.fontItalic !== undefined) { axisCascade.axisItalic = patch.fontItalic; axisCascade.catItalic = patch.fontItalic; axisCascade.labelFontItalic = patch.fontItalic; }
    // Colour: write the global text colour straight onto both axes (the renderer
    // reads axis colour verbatim — no lazy inherit — so this eager cascade is
    // what makes a global colour change recolour the axis labels). A later
    // per-axis colour edit overrides just that axis; the next global change wins
    // again. (Last write wins, per the chosen model.)
    if (patch.fontColor !== undefined) { axisCascade.axisColor = patch.fontColor; axisCascade.catColor = patch.fontColor; }
    // Size: write the global size verbatim onto both axes so the per-axis size
    // picker shows the SAME value as the global font — every dimension stays in
    // sync with the global on a global change (family / size / colour / B / I).
    if (patch.fontSize !== undefined) { axisCascade.axisFontSize = patch.fontSize; axisCascade.catFontSize = patch.fontSize; }
    setStyles({
      ...patch,
      ...axisCascade,
      titles: {
        chart: { ...s.titles.chart, ...titlePatch },
        hAxis: { ...s.titles.hAxis, ...titlePatch },
        vAxis: { ...s.titles.vAxis, ...titlePatch },
      },
    });
  };

  // Per-chart-type disabled hint text used in tooltips.
  const noAxisHint = `Not applicable for ${chartType} charts`;

  // Auto-detected series (name + value range) so the Series section lists the
  // real series and lets each be selected + colored individually.
  const analysis = useMemo(() => analyzeChartRange(cells, dataRange), [cells, dataRange]);
  const seriesList = config.series.length > 0
    ? config.series
    : analysis.series.map((sr, i) => ({
        name: sr.name,
        range: sr.valueRange,
        color: PALETTE[i % PALETTE.length],
      }));
  const [selectedSeries, setSelectedSeries] = useState(0);
  const activeSeries = seriesList[Math.min(selectedSeries, Math.max(0, seriesList.length - 1))];
  const setActiveSeriesColor = (color: string) => {
    const base = config.series.length > 0 ? config.series : seriesList;
    setSeries(() => base.map((e, i) => (i === selectedSeries ? { ...e, color } : e)));
  };

  // Data-derived "automatic" value-axis bounds, shown when the user hasn't
  // typed an explicit override (Excel shows the resolved numbers, not blanks).
  const resolvedBounds = useMemo(() => autoAxisBounds(cells, dataRange), [cells, dataRange]);
  const fmtBound = (n: number) =>
    Number.isInteger(n) ? String(n) : n.toFixed(2).replace(/\.?0+$/, "");
  const boundValue = (override: string, auto: number | undefined) =>
    override !== "" ? override : auto != null ? fmtBound(auto) : "";

  return (
    <>
      {/* Chart Colors and Font */}
      <CollapseSection label="Chart Colors and Font" open={isOpen("colors")} onToggle={() => toggle("colors")}>
        <div style={{ marginBottom: 8 }}>
          <div style={{ fontSize: 14, marginBottom: 6 }}>Fill Color</div>
          <div style={{ display: "flex", gap: 4, flexWrap: "wrap" }}>
            {PALETTE.map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => setStyles({ chartFill: c })}
                aria-label={`Use ${c}`}
                style={{
                  width: 22, height: 22, background: c,
                  border: c === s.chartFill ? "2px solid #0d0d0d" : `1px solid ${SUBTLE}`,
                  borderRadius: 4, cursor: "pointer", padding: 0,
                }}
              />
            ))}
          </div>
        </div>
        <ColorPickerRow label="Border Color" value={s.chartBorderColor || "#d9d9d9"} onChange={(v) => setStyles({ chartBorderColor: v })} />
        {/* Chart-wide text colour. Changing it cascades onto every titled /
            axis element (via setGlobalFont); a per-element picker can override
            afterward, and the next global change overrides again. */}
        <FontStyleRow
          family={s.fontFamily}
          size={s.fontSize}
          color={s.fontColor}
          bold={s.fontBold}
          italic={s.fontItalic}
          onFamily={(v) => setGlobalFont({ fontFamily: v })}
          onSize={(v) => setGlobalFont({ fontSize: v })}
          onColor={(v) => setGlobalFont({ fontColor: v })}
          onBold={() => setGlobalFont({ fontBold: !s.fontBold })}
          onItalic={() => setGlobalFont({ fontItalic: !s.fontItalic })}
        />
      </CollapseSection>

      {/* Chart and Axis Titles */}
      <CollapseSection label="Chart and Axis Titles" open={isOpen("titles")} onToggle={() => toggle("titles")}>
        <TitlesSection
          capability={capability}
          target={s.titleTarget}
          titles={s.titles}
          chartTitleText={chartTitleText}
          onTargetChange={(t) => setStyles({ titleTarget: t })}
          onChartTitleText={onChartTitleChange}
          onTitleStyle={(target, patch) =>
            setStyles({ titles: { ...s.titles, [target]: { ...s.titles[target], ...patch } } })
          }
          onAxisTitleText={(target, text) =>
            setStyles({ titles: { ...s.titles, [target]: { ...s.titles[target], text } } })
          }
        />
      </CollapseSection>

      {/* Horizontal Axis — disabled for pie/radar/sparkline */}
      <CollapseSection
        label="Horizontal Axis"
        open={capability.hasHAxis && isOpen("haxis")}
        onToggle={() => { if (capability.hasHAxis) toggle("haxis"); }}
        disabled={!capability.hasHAxis}
        disabledHint={noAxisHint}
      >
        <ToggleRow
          label="Axes"
          on={s.showAxes}
          onToggle={() => setStyles({ showAxes: !s.showAxes })}
        />
        <ToggleRow
          label="GridLines"
          on={s.showGridLines}
          onToggle={() => setStyles({ showGridLines: !s.showGridLines })}
        />
        <FontStyleRow
          family={s.catFont}
          size={s.catFontSize}
          color={s.catColor}
          bold={s.catBold}
          italic={s.catItalic}
          onFamily={(v) => setStyles({ catFont: v })}
          onSize={(v) => setStyles({ catFontSize: v })}
          onColor={(v) => setStyles({ catColor: v })}
          onBold={() => setStyles({ catBold: !s.catBold })}
          onItalic={() => setStyles({ catItalic: !s.catItalic })}
        />
        <div style={{ marginTop: 8, fontSize: 14, lineHeight: "22px" }}>Axis Type</div>
        <SelectDropdown
          value={s.axisType[0].toUpperCase() + s.axisType.slice(1)}
          options={["Automatic", "Date", "Category"]}
          onSelect={(v) => setStyles({ axisType: v.toLowerCase() as ChartStyles["axisType"] })}
          disabled
        />
        <label style={{ display: "flex", alignItems: "center", gap: 8, marginTop: 8, cursor: "pointer" }}>
          <input type="checkbox" checked={s.reverseOrder} onChange={(e) => setStyles({ reverseOrder: e.target.checked })} />
          <span style={{ fontSize: 13 }}>Display in reverse order</span>
        </label>
      </CollapseSection>

      {/* Vertical Axis — value axis. Bounds/Unit show the data-derived
          "automatic" values (Excel-style); typing an override persists it and
          a reset arrow returns the field to automatic. Min/Max are wired to the
          renderer via yMin/yMax. Disabled for pie/radar/sparkline. */}
      <CollapseSection
        label="Vertical Axis"
        open={capability.hasVAxis && isOpen("vaxis")}
        onToggle={() => { if (capability.hasVAxis) toggle("vaxis"); }}
        disabled={!capability.hasVAxis}
        disabledHint={noAxisHint}
      >
        {/* Value-axis label font / size / colour / B-I (WPS Vertical Axis). */}
        <FontStyleRow
          family={s.axisFont}
          size={s.axisFontSize}
          color={s.axisColor}
          bold={s.axisBold}
          italic={s.axisItalic}
          onFamily={(v) => setStyles({ axisFont: v })}
          onSize={(v) => setStyles({ axisFontSize: v })}
          onColor={(v) => setStyles({ axisColor: v })}
          onBold={() => setStyles({ axisBold: !s.axisBold })}
          onItalic={() => setStyles({ axisItalic: !s.axisItalic })}
        />

        <AxisBoundRow
          label="Minimum"
          value={boundValue(s.yMin, resolvedBounds?.min)}
          isAuto={s.yMin === ""}
          onChange={(v) => setStyles({ yMin: v })}
          onReset={() => setStyles({ yMin: "" })}
        />
        <AxisBoundRow
          label="Maximum"
          value={boundValue(s.yMax, resolvedBounds?.max)}
          isAuto={s.yMax === ""}
          onChange={(v) => setStyles({ yMax: v })}
          onReset={() => setStyles({ yMax: "" })}
        />
        <AxisBoundRow
          label="Unit"
          value={boundValue(s.yUnit, resolvedBounds?.majorUnit)}
          isAuto={s.yUnit === ""}
          onChange={(v) => setStyles({ yUnit: v })}
          onReset={() => setStyles({ yUnit: "" })}
        />

        {/* Logarithmic scale — disabled product-wide. */}
        <label style={{ display: "flex", alignItems: "center", gap: 8, marginTop: 4, cursor: "not-allowed", opacity: 0.4 }}>
          <input type="checkbox" checked={false} disabled readOnly />
          <span style={{ fontSize: 13 }}>Logarithmic scale</span>
        </label>

        {/* Number Format — disabled product-wide. */}
        <div style={{ marginTop: 10, fontSize: 14, marginBottom: 6, color: DISABLED_FG }}>Number Format</div>
        <SelectDropdown
          value={s.axisNumberFormat}
          options={["From source data", "General", "Number", "Percentage", "Currency"]}
          onSelect={(v) => setStyles({ axisNumberFormat: v })}
          disabled
        />
      </CollapseSection>

      {/* Series — pick a series and format it individually (Excel parity). */}
      <CollapseSection label="Series" open={isOpen("series")} onToggle={() => toggle("series")}>
        <SelectDropdown
          value={activeSeries?.name ?? "Series 1"}
          options={seriesList.length ? seriesList.map((x) => x.name) : ["Series 1"]}
          onSelect={(name) => {
            const idx = seriesList.findIndex((x) => x.name === name);
            if (idx >= 0) setSelectedSeries(idx);
          }}
        />
        <div style={{ marginTop: 12 }}>
          {chartType === "pie" || chartType === "doughnut" ? (
            // Pie/doughnut Series options (WPS): rotation + explosion + per-point format.
            <>
              <NumericRow
                label="Start Angle of First Slice"
                value={String(s.pieStartAngle)}
                suffix="°"
                onChange={(v) => setStyles({ pieStartAngle: ((parseInt(v, 10) || 0) % 360 + 360) % 360 })}
              />
              <NumericRow
                label="Pie Explosion"
                value={String(s.pieExplosion)}
                suffix="%"
                min={0}
                max={100}
                onChange={(v) => setStyles({ pieExplosion: Math.max(0, Math.min(100, parseInt(v, 10) || 0)) })}
              />
              <div style={{ borderTop: `1px solid ${SUBTLE}`, margin: "8px 0" }} />
              {/* Per-point format selection isn't shipped for pie/doughnut —
                  rendered as a visible but disabled placeholder so the
                  section still appears in the panel (WPS layout parity). */}
              <div
                style={{
                  fontSize: 14,
                  fontWeight: 600,
                  marginBottom: 8,
                  color: DISABLED_FG,
                  cursor: "not-allowed",
                }}
              >
                Data Point Format
              </div>
              <SelectDropdown
                value="Select"
                options={["Select", ...(activeSeries ? seriesList.map((x) => x.name) : [])]}
                onSelect={() => { /* per-point format — selection only */ }}
                disabled
              />
            </>
          ) : (
            <>
              <ColorPickerRow
                label="Fill Color"
                value={activeSeries?.color ?? s.seriesColor}
                onChange={setActiveSeriesColor}
              />
              {/* Gap Width applies only to bar/column charts — hidden entirely
                  for chart types that don't support it (line/area/scatter/…). */}
              {capability.hasGapWidth && (
                <NumericRow
                  label="Gap Width"
                  value={String(s.gapWidth)}
                  suffix="%"
                  min={0}
                  max={500}
                  onChange={(v) => setStyles({ gapWidth: parseInt(v, 10) || 0 })}
                />
              )}
            </>
          )}
        </div>
      </CollapseSection>

      {/* Legend — wired to the same flag as the Chart Elements popover */}
      <CollapseSection label="Legend" open={isOpen("legend")} onToggle={() => toggle("legend")}>
        <ToggleRow
          label="Legend"
          on={s.showLegend}
          onToggle={() => setStyles({ showLegend: !s.showLegend })}
        />
      </CollapseSection>

      {/* Data Table — wired to the same flag as the Chart Elements popover.
          Hidden entirely for radar (no data-table support) and for horizontal
          bar charts (WPS parity — the renderer omits the data-table band when
          horizontal, so the section is removed rather than shown inert). */}
      {chartType !== "radar" && chartType !== "bar" && (
        <CollapseSection label="Data Table" open={isOpen("dtable")} onToggle={() => toggle("dtable")}>
          <ToggleRow
            label="Data Table"
            on={s.showDataTable}
            onToggle={() => setStyles({ showDataTable: !s.showDataTable })}
          />
        </CollapseSection>
      )}

      {/* Data Labels — expanded sub-controls when toggle is on */}
      <CollapseSection
        label="Data Labels"
        open={capability.hasDataLabels && isOpen("labels")}
        onToggle={() => { if (capability.hasDataLabels) toggle("labels"); }}
        disabled={!capability.hasDataLabels}
        disabledHint={`Not supported on ${chartType} charts`}
      >
        <SelectDropdown
          value={config.series[0]?.name ?? "Series 1"}
          options={config.series.length ? config.series.map((x) => x.name) : ["Series 1"]}
          onSelect={() => {}}
          disabled
        />
        <ToggleRow label="Data Label" on={s.showDataLabels} onToggle={() => setStyles({ showDataLabels: !s.showDataLabels })} />

        {s.showDataLabels && (
          <DataLabelOptions
            styles={s}
            setStyles={setStyles}
            chartType={chartType}
          />
        )}
      </CollapseSection>

      {/* Trendline — expanded sub-controls when toggle is on */}
      <CollapseSection
        label="Trendline"
        open={capability.hasTrendline && isOpen("trend")}
        onToggle={() => { if (capability.hasTrendline) toggle("trend"); }}
        disabled={!capability.hasTrendline}
        disabledHint={`Trendline is not available for ${chartType} charts`}
      >
        <SelectDropdown
          value={config.series[0]?.name ?? "Series 1"}
          options={config.series.length ? config.series.map((x) => x.name) : ["Series 1"]}
          onSelect={() => {}}
          disabled
        />
        <ToggleRow label="Trendline" on={s.showTrendline} onToggle={() => setStyles({ showTrendline: !s.showTrendline })} />

        {s.showTrendline && (
          <TrendlineOptions styles={s} setStyles={setStyles} />
        )}
      </CollapseSection>
    </>
  );
}

// ── Reusable atoms ─────────────────────────────────────────────────────────
function Label({ children }: { children: React.ReactNode }) {
  return <div style={{ fontSize: 14, fontWeight: 600, lineHeight: "22px", paddingBottom: 8 }}>{children}</div>;
}

function InputField({
  value, onChange, onCommit, placeholder,
}: { value: string; onChange: (v: string) => void; onCommit: () => void; placeholder: string }) {
  return (
    <div
      style={{
        display: "flex", alignItems: "center", padding: "0 8px",
        background: "#fff", border: `1px solid ${SUBTLE}`, borderRadius: 6, height: 34,
      }}
    >
      <input
        type="text" value={value}
        onChange={(e) => onChange(e.target.value)}
        onBlur={onCommit}
        onKeyDown={(e) => { if (e.key === "Enter") onCommit(); }}
        placeholder={placeholder}
        style={{ flex: 1, border: "none", outline: "none", background: "transparent", fontSize: 13, padding: "2px 0", color: TEXT }}
      />
    </div>
  );
}

function RangeInput({
  value, onChange, onCommit, placeholder, readOnly, picking, onPick, disabled,
}: { value: string; onChange: (v: string) => void; onCommit: () => void; placeholder: string; readOnly?: boolean; picking?: boolean; onPick?: () => void; disabled?: boolean }) {
  return (
    <div
      style={{
        display: "flex", alignItems: "center", padding: "0 4px 0 8px",
        background: disabled ? "#f5f5f5" : "#fff", borderRadius: 6, height: 34,
        border: picking ? `1px solid ${WPS_GREEN}` : `1px solid ${SUBTLE}`,
        cursor: disabled ? "not-allowed" : "default", opacity: disabled ? 0.6 : 1,
      }}
    >
      <input
        type="text" value={value}
        onChange={(e) => onChange(e.target.value)}
        onBlur={onCommit}
        onKeyDown={(e) => { if (e.key === "Enter") onCommit(); }}
        placeholder={placeholder}
        readOnly={readOnly || disabled}
        disabled={disabled}
        style={{ flex: 1, border: "none", outline: "none", background: "transparent", fontSize: 13, fontFamily: "monospace", padding: "2px 0", color: TEXT, cursor: disabled ? "not-allowed" : "text", pointerEvents: disabled ? "none" : "auto" }}
      />
      <button
        type="button"
        aria-label="Pick range"
        title={onPick ? "Select data range on the sheet" : "Range picking is not available here"}
        onClick={onPick}
        disabled={!onPick}
        style={{ width: 28, height: 28, display: "flex", alignItems: "center", justifyContent: "center", background: picking ? "rgba(5,124,82,0.12)" : "transparent", border: "none", borderRadius: 6, cursor: onPick ? "pointer" : "not-allowed", opacity: onPick ? 1 : 0.4 }}
      >
        <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
          <path d="M15.32 11.24 9.91 9.02C9.67 8.92 9.42 9.17 9.52 9.41l2.22 5.41c.1.24.44.25.55.01l.96-2.08 2.08-.96c.24-.11.23-.45-.01-.55Z" fill="#418F1F" stroke="#418F1F" strokeWidth="0.5" />
          <path d="M8 14.25H3.25C2.42 14.25 1.75 13.58 1.75 12.75v-2.5M1.75 5.75v-2.5C1.75 2.42 2.42 1.75 3.25 1.75h9.5c.83 0 1.5.67 1.5 1.5v2.5M1.75 5.75h12.5M1.75 5.75v4.5M14.25 5.75V8M1.75 10.25H8" stroke="#333" strokeWidth="1.5" fill="none" />
        </svg>
      </button>
    </div>
  );
}

function OutlineButton({ children, onClick }: { children: React.ReactNode; onClick?: () => void }) {
  return (
    <button
      type="button" onClick={onClick}
      style={{
        padding: "4px 15px", background: "#fff",
        border: `1px solid ${SUBTLE}`, borderRadius: 6, fontSize: 13,
        lineHeight: "22px", cursor: "pointer", color: TEXT,
      }}
    >
      {children}
    </button>
  );
}

// ── Chart and Axis Titles section (target picker + per-title text/style) ────
const TITLE_TARGET_LABELS: Record<TitleTarget, string> = {
  chart: "Chart title",
  hAxis: "Horizontal axis title",
  vAxis: "Vertical axis title",
};

function TitlesSection({
  capability,
  target,
  titles,
  chartTitleText,
  onTargetChange,
  onChartTitleText,
  onTitleStyle,
  onAxisTitleText,
}: {
  capability: Capabilities;
  target: TitleTarget;
  titles: ChartTitles;
  chartTitleText: string;
  onTargetChange: (t: TitleTarget) => void;
  onChartTitleText: (text: string) => void;
  onTitleStyle: (target: TitleTarget, patch: Partial<TitleStyle>) => void;
  onAxisTitleText: (target: "hAxis" | "vAxis", text: string) => void;
}) {
  // Pie / radar / sparkline have no axes → only the chart title applies.
  const hasAxes = capability.hasHAxis || capability.hasVAxis;
  const available: TitleTarget[] = hasAxes ? ["chart", "hAxis", "vAxis"] : ["chart"];
  // If the persisted target isn't valid for this chart type, fall back to chart.
  const active: TitleTarget = available.includes(target) ? target : "chart";
  const style: TitleStyle = titles[active];
  const text = active === "chart" ? chartTitleText : (titles[active] as AxisTitle).text;

  return (
    <div>
      <TitleTargetDropdown
        value={active}
        options={available}
        onSelect={onTargetChange}
      />
      <div style={{ marginTop: 8 }}>
        <InputField
          value={text}
          onChange={(v) => {
            if (active === "chart") onChartTitleText(v);
            else onAxisTitleText(active, v);
          }}
          onCommit={() => {
            if (active === "chart") onChartTitleText(text);
            else onAxisTitleText(active, text);
          }}
          placeholder="please enter"
        />
      </div>
      <div style={{ marginTop: 8 }}>
        <FontStyleRow
          family={style.font}
          size={style.size}
          bold={style.bold}
          italic={style.italic}
          onFamily={(v) => onTitleStyle(active, { font: v })}
          onSize={(v) => onTitleStyle(active, { size: v })}
          onBold={() => onTitleStyle(active, { bold: !style.bold })}
          onItalic={() => onTitleStyle(active, { italic: !style.italic })}
        />
      </div>
      <ColorPickerRow label="Color" value={style.color} onChange={(v) => onTitleStyle(active, { color: v })} />
    </div>
  );
}

function TitleTargetDropdown({
  value, options, onSelect,
}: { value: TitleTarget; options: TitleTarget[]; onSelect: (t: TitleTarget) => void }) {
  const [open, setOpen] = useState(false);
  return (
    <div style={{ position: "relative" }}>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        style={{
          display: "flex", alignItems: "center", justifyContent: "space-between",
          gap: 8, width: "100%", padding: "4px 12px",
          background: "#fff", border: `1px solid ${SUBTLE}`, borderRadius: 6,
          fontSize: 13, lineHeight: "22px", cursor: "pointer", color: TEXT,
        }}
      >
        <span style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
          {TITLE_TARGET_LABELS[value]}
        </span>
        <Chevron rotated={open} small />
      </button>
      {open && (
        <div
          style={{
            position: "absolute", top: 34, left: 0, right: 0, zIndex: 5,
            background: "#fff", border: `1px solid ${SUBTLE}`, borderRadius: 6,
            boxShadow: "0 6px 16px rgba(0,0,0,0.08)", padding: "4px 0",
          }}
        >
          {options.map((opt) => (
            <div
              key={opt}
              onClick={() => { onSelect(opt); setOpen(false); }}
              style={{
                display: "flex", alignItems: "center", gap: 8,
                padding: "8px 12px", fontSize: 14, cursor: "pointer",
              }}
              onMouseEnter={(e) => (e.currentTarget.style.background = "rgba(13,13,13,0.04)")}
              onMouseLeave={(e) => (e.currentTarget.style.background = "transparent")}
            >
              <span style={{ width: 16, display: "inline-flex", justifyContent: "center", color: "#0a6cff" }}>
                {opt === value ? "✓" : ""}
              </span>
              <span>{TITLE_TARGET_LABELS[opt]}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function SelectDropdown({
  value, options, onSelect, disabled,
}: { value: string; options: string[]; onSelect: (v: string) => void; disabled?: boolean }) {
  const [open, setOpen] = useState(false);
  return (
    <div style={{ position: "relative" }}>
      <button
        type="button"
        disabled={disabled}
        onClick={() => { if (!disabled) setOpen((v) => !v); }}
        style={{
          display: "flex", alignItems: "center", justifyContent: "space-between",
          gap: 8, width: "100%", padding: "4px 12px",
          background: disabled ? "rgba(13,13,13,0.04)" : "#fff", border: `1px solid ${SUBTLE}`, borderRadius: 6,
          fontSize: 13, lineHeight: "22px", cursor: disabled ? "not-allowed" : "pointer",
          color: disabled ? DISABLED_FG : TEXT,
        }}
      >
        <span style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{value}</span>
        <Chevron rotated={open} small />
      </button>
      {!disabled && open && (
        <div
          style={{
            position: "absolute", top: 34, left: 0, right: 0, zIndex: 5,
            background: "#fff", border: `1px solid ${SUBTLE}`, borderRadius: 6,
            boxShadow: "0 6px 16px rgba(0,0,0,0.08)", maxHeight: 200, overflow: "auto",
          }}
        >
          {options.map((opt) => (
            <div
              key={opt}
              onClick={() => { onSelect(opt); setOpen(false); }}
              style={{
                padding: "6px 12px", fontSize: 13, cursor: "pointer",
                background: opt === value ? "rgba(13,13,13,0.04)" : "transparent",
              }}
              onMouseEnter={(e) => (e.currentTarget.style.background = "rgba(13,13,13,0.04)")}
              onMouseLeave={(e) => (e.currentTarget.style.background = opt === value ? "rgba(13,13,13,0.04)" : "transparent")}
            >
              {opt}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function CollapseSection({
  label, open, onToggle, children, disabled, disabledHint,
}: {
  label: string;
  open: boolean;
  onToggle: () => void;
  children: React.ReactNode;
  disabled?: boolean;
  disabledHint?: string;
}) {
  return (
    <div style={{ marginBottom: open ? 24 : 0, opacity: disabled ? 0.55 : 1 }}>
      <button
        type="button"
        onClick={onToggle}
        title={disabled ? disabledHint : undefined}
        style={{
          display: "flex", alignItems: "center", gap: 8, padding: "4px 0",
          background: "transparent", border: "none",
          cursor: disabled ? "not-allowed" : "pointer",
          color: disabled ? DISABLED_FG : TEXT,
          fontSize: 14, fontWeight: 600, lineHeight: "20px",
          width: "100%", textAlign: "left",
        }}
      >
        <Chevron rotated={open} />
        {label}
      </button>
      {open && !disabled && <div style={{ marginTop: 8 }}>{children}</div>}
    </div>
  );
}

function Chevron({ rotated, small }: { rotated: boolean; small?: boolean }) {
  const size = small ? 12 : 14;
  return (
    <svg
      width={size} height={size} viewBox="0 0 16 16" fill="none"
      style={{ transform: rotated ? "rotate(90deg)" : "none", transition: "transform 0.15s" }}
    >
      <path d="M6 11.4 5 10.8V5.2L6 4.6 10.7 7.3c.5.3.4 1-.1 1.3L6 11.4Z" fill="#757575" />
    </svg>
  );
}

function ColorPickerRow({
  label, value, onChange,
}: { label: string; value: string; onChange: (v: string) => void }) {
  const ref = useRef<HTMLInputElement | null>(null);
  return (
    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 }}>
      <span style={{ fontSize: 14 }}>{label}</span>
      <div style={{ position: "relative" }}>
        <button
          type="button"
          onClick={() => ref.current?.click()}
          style={{
            display: "flex", alignItems: "center", gap: 8, width: 134,
            padding: "4px 9px 4px 3px", background: "#fff",
            border: `1px solid ${SUBTLE}`, borderRadius: 6, cursor: "pointer",
          }}
        >
          <div style={{ flex: 1, height: 24, background: value, borderRadius: 2, border: `1px solid ${SUBTLE}` }} />
          <Chevron rotated={false} small />
        </button>
        <input
          ref={ref}
          type="color"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          style={{ position: "absolute", left: 0, top: 0, width: 1, height: 1, opacity: 0, pointerEvents: "none" }}
        />
      </div>
    </div>
  );
}

function ToolBtn({
  children, aria, active, onClick,
}: { children: React.ReactNode; aria: string; active?: boolean; onClick?: () => void }) {
  return (
    <button
      type="button"
      aria-label={aria}
      onClick={onClick}
      style={{
        width: 34, height: 26, display: "flex", alignItems: "center", justifyContent: "center",
        background: active ? "#e0f2e9" : "#fff",
        border: `1px solid ${active ? WPS_GREEN : SUBTLE}`, borderRadius: 4,
        cursor: "pointer", fontSize: 12, fontWeight: 600,
        color: active ? WPS_GREEN : TEXT,
      }}
    >
      {children}
    </button>
  );
}

// Axis bound/unit row: shows the resolved value, greyed when "automatic";
// typing overrides it, and the reset arrow returns it to automatic (matches
// Excel's "Auto / Reset" affordance on axis bounds).
function AxisBoundRow({
  label, value, isAuto, onChange, onReset,
}: { label: string; value: string; isAuto: boolean; onChange: (v: string) => void; onReset: () => void }) {
  // Local draft so the field is freely editable (incl. fully cleared) while
  // focused — the override is only committed to chart state on blur / Enter.
  // While not focused the draft tracks the resolved value prop.
  const [draft, setDraft] = useState(value);
  const [focused, setFocused] = useState(false);
  useEffect(() => {
    if (!focused) setDraft(value);
  }, [value, focused]);

  const commit = () => {
    setFocused(false);
    const trimmed = draft.trim();
    if (trimmed === value) return; // unchanged — keep current state
    // Empty or non-numeric input falls back to the automatic default.
    if (trimmed === "" || !Number.isFinite(Number(trimmed))) {
      onReset();
      return;
    }
    onChange(trimmed);
  };

  return (
    <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 8 }}>
      <span style={{ fontSize: 14 }}>{label}</span>
      <div
        style={{
          display: "flex", alignItems: "center", width: 134, height: 32,
          background: "#fff", border: `1px solid ${SUBTLE}`, borderRadius: 6,
        }}
      >
        <input
          type="text"
          value={focused ? draft : value}
          onFocus={() => { setFocused(true); setDraft(value); }}
          onChange={(e) => setDraft(e.target.value)}
          onBlur={commit}
          onKeyDown={(e) => {
            if (e.key === "Enter") { e.preventDefault(); (e.target as HTMLInputElement).blur(); }
            else if (e.key === "Escape") { setDraft(value); (e.target as HTMLInputElement).blur(); }
          }}
          style={{
            flex: 1, border: "none", outline: "none", padding: "0 10px", fontSize: 14,
            background: "transparent", color: isAuto ? "#8F959E" : TEXT,
          }}
        />
        <button
          type="button"
          onClick={onReset}
          title={isAuto ? "Automatic" : "Reset to automatic"}
          aria-label={isAuto ? "Automatic" : "Reset to automatic"}
          disabled={isAuto}
          style={{
            display: "flex", alignItems: "center", justifyContent: "center",
            width: 26, height: "100%", border: "none", background: "transparent",
            cursor: isAuto ? "default" : "pointer", opacity: isAuto ? 0.35 : 1, color: "#646A73",
          }}
        >
          <svg width="14" height="14" viewBox="0 0 16 16" fill="none">
            <path d="M3 8a5 5 0 1 1 1.5 3.5M3 8V5M3 8h3" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </button>
      </div>
    </div>
  );
}

// Reusable font-styling row using the SAME FontPicker / FontSizePicker as the
// Home ribbon. Bold/Italic are optional (only rendered when handlers are
// supplied) so each sidebar field shows just the stylings it needs.
function FontStyleRow({
  family, size, bold, italic, color, onFamily, onSize, onBold, onItalic, onColor,
}: {
  family: string;
  size: number;
  bold?: boolean;
  italic?: boolean;
  color?: string;
  onFamily: (v: string) => void;
  onSize: (v: number) => void;
  onBold?: () => void;
  onItalic?: () => void;
  onColor?: (v: string) => void;
}) {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 6, marginBottom: 8 }}>
      <FontPicker value={family} onChange={onFamily} />
      <div style={{ display: "flex", gap: 4, alignItems: "center" }}>
        <div style={{ flex: 1, minWidth: 0 }}>
          <FontSizePicker value={size} onChange={onSize} />
        </div>
        {onColor && (
          <label
            title="Text color"
            style={{
              position: "relative", width: 30, height: 28, borderRadius: 6,
              border: `1px solid ${SUBTLE}`, cursor: "pointer", display: "inline-flex",
              alignItems: "center", justifyContent: "center", flexShrink: 0,
              // Clip the transparent native colour input to this 30px box so its
              // hit-area can't overflow onto the adjacent Bold/Italic buttons.
              overflow: "hidden",
            }}
          >
            <span style={{ width: 16, height: 4, borderRadius: 1, background: color || "#595959" }} />
            <input
              type="color"
              value={color || "#595959"}
              onChange={(e) => onColor(e.target.value)}
              style={{ position: "absolute", inset: 0, width: "100%", height: "100%", opacity: 0, cursor: "pointer" }}
            />
          </label>
        )}
        {onBold && <ToolBtn aria="Bold" active={!!bold} onClick={onBold}>B</ToolBtn>}
        {onItalic && <ToolBtn aria="Italic" active={!!italic} onClick={onItalic}>I</ToolBtn>}
      </div>
    </div>
  );
}

function NumericRow({
  label, value, onChange, suffix, min, max,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  suffix?: string;
  /** Optional inclusive bounds — the committed value is clamped into [min, max]. */
  min?: number;
  max?: number;
}) {
  // Local draft so the field is freely editable (incl. fully cleared) while
  // focused; the value is parsed, clamped and committed only on blur / Enter.
  const [draft, setDraft] = useState(value);
  const [focused, setFocused] = useState(false);
  useEffect(() => {
    if (!focused) setDraft(value);
  }, [value, focused]);

  const commit = () => {
    setFocused(false);
    const n = Number(draft.trim());
    // Empty / non-numeric input reverts to the current value (no change).
    if (draft.trim() === "" || !Number.isFinite(n)) {
      setDraft(value);
      return;
    }
    let clamped = n;
    if (min !== undefined) clamped = Math.max(min, clamped);
    if (max !== undefined) clamped = Math.min(max, clamped);
    const next = String(clamped);
    setDraft(next);
    if (next !== value) onChange(next);
  };

  return (
    <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 8 }}>
      <span style={{ fontSize: 14 }}>{label}</span>
      <div
        style={{
          display: "flex", alignItems: "center", width: 134, height: 32,
          background: "#fff", border: `1px solid ${SUBTLE}`, borderRadius: 6,
        }}
      >
        <input
          type="text"
          inputMode="numeric"
          value={focused ? draft : value}
          onFocus={() => { setFocused(true); setDraft(value); }}
          onChange={(e) => setDraft(e.target.value)}
          onBlur={commit}
          onKeyDown={(e) => {
            if (e.key === "Enter") { e.preventDefault(); (e.target as HTMLInputElement).blur(); }
            else if (e.key === "Escape") { setDraft(value); (e.target as HTMLInputElement).blur(); }
          }}
          style={{ flex: 1, minWidth: 0, border: "none", outline: "none", padding: "0 12px", fontSize: 14, background: "transparent" }}
        />
        {suffix && <span style={{ paddingRight: 8, fontSize: 12, color: "#757575", flexShrink: 0 }}>{suffix}</span>}
      </div>
    </div>
  );
}

// ── Data Label expanded options (matches WPS DOM) ──────────────────────────
// Per Excel: Label Position options depend on chart type.
function labelPositionOptionsFor(chartType: string): Array<{ value: LabelPosition; label: string }> {
  if (chartType === "pie") {
    return [
      { value: "center", label: "Center" },
      { value: "insideEnd", label: "Inside end" },
      { value: "outsideEnd", label: "Outside end" },
      { value: "bestFit", label: "Best fit" },
    ];
  }
  if (chartType === "line" || chartType === "scatter") {
    return [
      { value: "center", label: "Center" },
      { value: "left", label: "Left" },
      { value: "right", label: "Right" },
      { value: "above", label: "Above" },
      { value: "below", label: "Below" },
    ];
  }
  // column / bar / area / combination / default
  return [
    { value: "center", label: "Center" },
    { value: "insideEnd", label: "Inside end" },
    { value: "insideBase", label: "Inside base" },
    { value: "outsideEnd", label: "Outside end" },
  ];
}

const NUMBER_FORMATS = [
  "From source data",
  "General",
  "Number",
  "Currency",
  "Accounting",
  "Date",
  "Time",
  "Percentage",
  "Fraction",
  "Scientific",
  "Text",
];

function labelContainsSummary(c: ChartStyles["labelContains"]): string {
  const parts: string[] = [];
  if (c.valueFromCell) parts.push("Value from cell");
  if (c.seriesName) parts.push("Series");
  if (c.categoryName) parts.push("Category");
  if (c.value) parts.push("Value");
  if (c.percentage) parts.push("%");
  if (c.showLeaderLines) parts.push("Leader lines");
  if (c.legendKey) parts.push("Legend key");
  if (parts.length === 0) return "(none)";
  return parts.length > 1 ? `${parts[0]}, …` : parts[0];
}

/** WPS "Label Contains" options per chart type. Pie/doughnut keep Percentage
 *  (a slice's share of the whole); column/bar/line/area do not — matching the
 *  WPS reference, which offers Value-from-cell / leader-lines / legend-key
 *  instead. Order mirrors the reference dropdown top-to-bottom. */
function labelContainsOptionsFor(
  chartType: string,
): Array<{ key: keyof ChartStyles["labelContains"]; label: string }> {
  const isPie = chartType === "pie" || chartType === "doughnut";
  const base: Array<{ key: keyof ChartStyles["labelContains"]; label: string }> = [
    { key: "seriesName", label: "Series name" },
    { key: "categoryName", label: "Category name" },
    { key: "value", label: "Value" },
  ];
  if (isPie) {
    base.push({ key: "percentage", label: "Percentage" });
  }
  // Leader lines only have a visible effect on pie/doughnut (outside labels
  // connected to slices), so the toggle is offered only there. ("Value from
  // cell" is omitted everywhere — custom label-from-cell isn't supported.)
  if (isPie) {
    base.push({ key: "showLeaderLines", label: "Show leader lines" });
  }
  base.push({ key: "legendKey", label: "Legend key" });
  return base;
}

function DataLabelOptions({
  styles,
  setStyles,
  chartType,
}: {
  styles: ChartStyles;
  setStyles: (p: Partial<ChartStyles>) => void;
  chartType: string;
}) {
  const positions = useMemo(() => labelPositionOptionsFor(chartType), [chartType]);
  const posLabel = positions.find((p) => p.value === styles.labelPosition)?.label ?? "Outside end";
  // "Label Contains" + "Label Position" are disabled across every chart
  // type — the rendered defaults match WPS exactly and no per-cell override
  // is shipped yet, so the pickers stay greyed to advertise their presence
  // without letting users pick a state we don't honour. The master
  // "Data Label" toggle still works to show/hide them entirely.
  const disableLabelControls = true;

  return (
    <div style={{ marginTop: 12, padding: "12px 0 4px", borderTop: `1px solid ${SUBTLE}` }}>
      {/* Font row — uses the same FontPicker / FontSizePicker as the Home
          ribbon, bound to the data-label font styles (persisted in series_json). */}
      <FontStyleRow
        family={styles.labelFontFamily}
        size={styles.labelFontSize}
        bold={styles.labelFontBold}
        italic={styles.labelFontItalic}
        onFamily={(v) => setStyles({ labelFontFamily: v })}
        onSize={(v) => setStyles({ labelFontSize: v })}
        onBold={() => setStyles({ labelFontBold: !styles.labelFontBold })}
        onItalic={() => setStyles({ labelFontItalic: !styles.labelFontItalic })}
      />

      {/* Label Contains */}
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          marginBottom: 8,
          cursor: disableLabelControls ? "not-allowed" : undefined,
        }}
      >
        <span style={{ fontSize: 13, color: disableLabelControls ? DISABLED_FG : TEXT }}>Label Contains</span>
        <div style={{ width: 134 }}>
          <ChecklistDropdown
            summary={labelContainsSummary(styles.labelContains)}
            options={labelContainsOptionsFor(chartType).map((o) => ({
              key: o.key,
              label: o.label,
              checked: styles.labelContains[o.key],
            }))}
            onToggle={(k) =>
              setStyles({
                labelContains: {
                  ...styles.labelContains,
                  [k]: !styles.labelContains[k as keyof ChartStyles["labelContains"]],
                },
              })
            }
            disabled={disableLabelControls}
          />
        </div>
      </div>

      {/* Label Position */}
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          marginBottom: 8,
          cursor: disableLabelControls ? "not-allowed" : undefined,
        }}
      >
        <span style={{ fontSize: 13, color: disableLabelControls ? DISABLED_FG : TEXT }}>Label Position</span>
        <div style={{ width: 134 }}>
          <SelectDropdown
            value={posLabel}
            options={positions.map((p) => p.label)}
            onSelect={(v) => {
              const found = positions.find((p) => p.label === v);
              if (found) setStyles({ labelPosition: found.value });
            }}
            disabled={disableLabelControls}
          />
        </div>
      </div>

      {/* Number Format — disabled product-wide (matches the Vertical Axis
          Number Format control). */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 }}>
        <span style={{ fontSize: 13, color: DISABLED_FG }}>Number Format</span>
        <div style={{ width: 134 }}>
          <SelectDropdown
            value={styles.labelNumberFormat}
            options={NUMBER_FORMATS}
            onSelect={(v) => setStyles({ labelNumberFormat: v })}
            disabled
          />
        </div>
      </div>
    </div>
  );
}

// ── Trendline expanded options (Excel parity) ──────────────────────────────
const TRENDLINE_TYPES: Array<{ value: TrendlineType; label: string }> = [
  { value: "linear", label: "Linear" },
  { value: "exponential", label: "Exponential" },
  { value: "logarithmic", label: "Logarithmic" },
  { value: "polynomial", label: "Polynomial" },
  { value: "power", label: "Power" },
  { value: "movingAverage", label: "Moving Average" },
];

function TrendlineOptions({
  styles,
}: {
  styles: ChartStyles;
  setStyles: (p: Partial<ChartStyles>) => void;
}) {
  // Trendline Type dropdown is intentionally disabled for now — picker is
  // shown but inert. Value defaults to "Linear" and the spinner sub-rows for
  // Polynomial/Moving Average are hidden until the dropdown is re-enabled.
  const currentLabel = TRENDLINE_TYPES.find((t) => t.value === styles.trendlineType)?.label ?? "Linear";

  return (
    <div style={{ marginTop: 12, padding: "12px 0 4px", borderTop: `1px solid ${SUBTLE}` }}>
      <div
        style={{
          display: "flex", justifyContent: "space-between", alignItems: "center",
          marginBottom: 8, opacity: 0.55,
        }}
        title="Trendline type is not yet available"
      >
        <span style={{ fontSize: 13 }}>Type</span>
        <div style={{ width: 134 }}>
          <button
            type="button"
            disabled
            aria-disabled="true"
            style={{
              display: "flex", alignItems: "center", justifyContent: "space-between",
              gap: 8, width: "100%", padding: "4px 12px",
              background: "#fff", border: `1px solid ${SUBTLE}`, borderRadius: 6,
              fontSize: 13, lineHeight: "22px", cursor: "not-allowed",
              color: "rgba(13,13,13,0.55)",
            }}
          >
            <span style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
              {currentLabel}
            </span>
            <Chevron rotated={false} small />
          </button>
        </div>
      </div>
    </div>
  );
}

// ── Checklist-style dropdown (used by "Label Contains") ────────────────────
function ChecklistDropdown({
  summary, options, onToggle, disabled,
}: {
  summary: string;
  options: Array<{ key: string; label: string; checked: boolean }>;
  onToggle: (key: string) => void;
  disabled?: boolean;
}) {
  const [open, setOpen] = useState(false);
  return (
    <div style={{ position: "relative" }}>
      <button
        type="button"
        disabled={disabled}
        onClick={() => { if (!disabled) setOpen((v) => !v); }}
        style={{
          display: "flex", alignItems: "center", justifyContent: "space-between",
          gap: 8, width: "100%", padding: "4px 12px",
          background: disabled ? "rgba(13,13,13,0.04)" : "#fff", border: `1px solid ${SUBTLE}`, borderRadius: 6,
          fontSize: 13, lineHeight: "22px",
          cursor: disabled ? "not-allowed" : "pointer",
          color: disabled ? DISABLED_FG : TEXT,
        }}
      >
        <span style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{summary}</span>
        <Chevron rotated={open} small />
      </button>
      {!disabled && open && (
        <div
          style={{
            position: "absolute", top: 34, left: 0, right: 0, zIndex: 5,
            background: "#fff", border: `1px solid ${SUBTLE}`, borderRadius: 6,
            boxShadow: "0 6px 16px rgba(0,0,0,0.08)", maxHeight: 240, overflow: "auto",
            padding: 4,
          }}
        >
          {options.map((opt) => (
            <label
              key={opt.key}
              style={{
                display: "flex", alignItems: "center", gap: 8,
                padding: "4px 8px", fontSize: 13, cursor: "pointer",
                borderRadius: 4,
              }}
              onMouseEnter={(e) => (e.currentTarget.style.background = "rgba(13,13,13,0.04)")}
              onMouseLeave={(e) => (e.currentTarget.style.background = "transparent")}
            >
              <input
                type="checkbox"
                checked={opt.checked}
                onChange={() => onToggle(opt.key)}
              />
              <span>{opt.label}</span>
            </label>
          ))}
        </div>
      )}
    </div>
  );
}

function ToggleRow({
  label, on, onToggle,
}: { label: string; on: boolean; onToggle: () => void }) {
  return (
    <div
      style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginTop: 8, cursor: "pointer" }}
      onClick={onToggle}
    >
      <span style={{ fontSize: 14 }}>{label}</span>
      <span
        style={{
          width: 28, height: 16, background: on ? WPS_GREEN : "#a8a8a8",
          borderRadius: 12, position: "relative", transition: "background 0.15s",
        }}
      >
        <span
          style={{
            position: "absolute", top: 2, left: on ? 14 : 2,
            width: 12, height: 12, borderRadius: 999, background: "#fff",
            transition: "left 0.15s",
          }}
        />
      </span>
    </div>
  );
}

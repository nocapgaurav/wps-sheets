/**
 * Chart subtype icons — one per chart-family subtype.
 *
 * Visual style: WPS green (#107C41) filled bars/lines on light bg, 28x28
 * viewBox; designed to be rendered at 36px inside a 50px flyout cell.
 *
 * Family → subtypes (matches backend Chart.chart_subtype values + the
 * InsertRibbon ChartType union):
 *   column      → clustered, stacked, percentStacked
 *   line        → line, stacked, percentStacked, lineMarkers, stackedMarkers, percentStackedMarkers
 *   pie         → pie, doughnut, pieOfPie, barOfPie
 *   bar         → clustered, stacked, percentStacked
 *   area        → area, stacked, percentStacked
 *   scatter     → scatter, scatterSmoothLineMarkers, scatterSmoothLine,
 *                 scatterStraightLineMarkers, scatterStraightLine, bubble
 *   stock       → hlc, ohlc, vhlc, vohlc
 *   radar       → radar, radarMarkers, filledRadar
 *   combination → columnLine, columnLineSecondary, stackedAreaColumn
 *   sparkline   → sparkLine, sparkColumn, sparkWinLoss
 */

import type { JSX, SVGProps } from "react";

const PRIMARY = "#107C41";
const SECONDARY = "#FFC000";
const TERTIARY = "#5B9BD5";
const LOSS_RED = "#C00000";
const AXIS = "#777";

type Icon = (props: SVGProps<SVGSVGElement>) => JSX.Element;

// eslint-disable-next-line react/display-name -- factory builds 40 named icons; display name is assigned at the export site by const-name
const wrap = (children: JSX.Element) => (props: SVGProps<SVGSVGElement>) => (
  <svg viewBox="0 0 28 28" {...props}>
    {children}
  </svg>
);

// ── Column ────────────────────────────────────────────────────────────────────
export const ClusteredColumnIcon: Icon = wrap(
  <g>
    <rect x="3"  y="14" width="3" height="10" fill={PRIMARY} />
    <rect x="7"  y="10" width="3" height="14" fill={PRIMARY} />
    <rect x="12" y="14" width="3" height="10" fill={SECONDARY} />
    <rect x="16" y="6"  width="3" height="18" fill={SECONDARY} />
    <rect x="21" y="11" width="3" height="13" fill={PRIMARY} />
    <line x1="2" y1="24" x2="26" y2="24" stroke={AXIS} strokeWidth="0.6" />
  </g>
);
export const StackedColumnIcon: Icon = wrap(
  <g>
    <rect x="4"  y="11" width="5" height="7"  fill={PRIMARY} />
    <rect x="4"  y="18" width="5" height="6"  fill={SECONDARY} />
    <rect x="11" y="8"  width="5" height="9"  fill={PRIMARY} />
    <rect x="11" y="17" width="5" height="7"  fill={SECONDARY} />
    <rect x="18" y="4"  width="5" height="11" fill={PRIMARY} />
    <rect x="18" y="15" width="5" height="9"  fill={SECONDARY} />
    <line x1="2" y1="24" x2="26" y2="24" stroke={AXIS} strokeWidth="0.6" />
  </g>
);
export const PercentStackedColumnIcon: Icon = wrap(
  <g>
    <rect x="4"  y="4"  width="5" height="6"  fill={PRIMARY} />
    <rect x="4"  y="10" width="5" height="14" fill={SECONDARY} />
    <rect x="11" y="4"  width="5" height="10" fill={PRIMARY} />
    <rect x="11" y="14" width="5" height="10" fill={SECONDARY} />
    <rect x="18" y="4"  width="5" height="16" fill={PRIMARY} />
    <rect x="18" y="20" width="5" height="4"  fill={SECONDARY} />
    <line x1="2" y1="24" x2="26" y2="24" stroke={AXIS} strokeWidth="0.6" />
  </g>
);

// ── Line ──────────────────────────────────────────────────────────────────────
const lineAxis = <line x1="2" y1="24" x2="26" y2="24" stroke={AXIS} strokeWidth="0.6" />;
export const LineIcon: Icon = wrap(
  <g fill="none" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round">
    <polyline points="3,18 8,12 13,16 18,8 24,11" stroke={PRIMARY} />
    {lineAxis}
  </g>
);
export const StackedLineIcon: Icon = wrap(
  <g fill="none" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round">
    <polyline points="3,20 8,17 13,18 18,15 24,17" stroke={PRIMARY} />
    <polyline points="3,12 8,8 13,11 18,4 24,7" stroke={SECONDARY} />
    {lineAxis}
  </g>
);
export const PercentStackedLineIcon: Icon = wrap(
  <g fill="none" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round">
    <line x1="2" y1="4" x2="26" y2="4" stroke={AXIS} strokeOpacity="0.4" strokeWidth="0.5" />
    <polyline points="3,14 8,11 13,15 18,10 24,12" stroke={PRIMARY} />
    <polyline points="3,7  8,6  13,9  18,5  24,7"  stroke={SECONDARY} />
    {lineAxis}
  </g>
);
export const LineMarkersIcon: Icon = wrap(
  <g fill="none" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round">
    <polyline points="3,18 8,12 13,16 18,8 24,11" stroke={PRIMARY} />
    {[3,8,13,18,24].map((x,i)=> <circle key={i} cx={x} cy={[18,12,16,8,11][i]} r="1.6" fill={PRIMARY} />)}
    {lineAxis}
  </g>
);
export const StackedMarkersIcon: Icon = wrap(
  <g fill="none" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round">
    <polyline points="3,20 8,17 13,18 18,15 24,17" stroke={PRIMARY} />
    <polyline points="3,12 8,8 13,11 18,4 24,7" stroke={SECONDARY} />
    {[3,8,13,18,24].map((x,i)=> <circle key={`a${i}`} cx={x} cy={[20,17,18,15,17][i]} r="1.4" fill={PRIMARY} />)}
    {[3,8,13,18,24].map((x,i)=> <circle key={`b${i}`} cx={x} cy={[12,8,11,4,7][i]} r="1.4" fill={SECONDARY} />)}
    {lineAxis}
  </g>
);
export const PercentStackedMarkersIcon: Icon = wrap(
  <g fill="none" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round">
    <polyline points="3,14 8,11 13,15 18,10 24,12" stroke={PRIMARY} />
    <polyline points="3,7 8,6 13,9 18,5 24,7" stroke={SECONDARY} />
    {[3,8,13,18,24].map((x,i)=> <circle key={`a${i}`} cx={x} cy={[14,11,15,10,12][i]} r="1.4" fill={PRIMARY} />)}
    {[3,8,13,18,24].map((x,i)=> <circle key={`b${i}`} cx={x} cy={[7,6,9,5,7][i]} r="1.4" fill={SECONDARY} />)}
    {lineAxis}
  </g>
);

// ── Pie ───────────────────────────────────────────────────────────────────────
export const PieIcon: Icon = wrap(
  <g>
    <path d="M14 14 L14 3 A11 11 0 0 1 24.5 18 Z" fill={SECONDARY} />
    <path d="M14 14 L24.5 18 A11 11 0 1 1 14 3 Z" fill={PRIMARY} />
    <circle cx="14" cy="14" r="11" fill="none" stroke="#FFF" strokeWidth="0.6" />
  </g>
);
export const DoughnutIcon: Icon = wrap(
  <g>
    <path d="M14 14 L14 3 A11 11 0 0 1 24.5 18 Z" fill={SECONDARY} />
    <path d="M14 14 L24.5 18 A11 11 0 1 1 14 3 Z" fill={PRIMARY} />
    <circle cx="14" cy="14" r="5" fill="#FFF" />
  </g>
);
export const PieOfPieIcon: Icon = wrap(
  <g>
    <circle cx="10" cy="14" r="8" fill={PRIMARY} />
    <path d="M10 14 L10 6 A8 8 0 0 1 18 14 Z" fill={SECONDARY} />
    <rect x="20" y="9"  width="5" height="3" fill={SECONDARY} />
    <rect x="20" y="13" width="5" height="3" fill={PRIMARY} />
    <rect x="20" y="17" width="5" height="3" fill={TERTIARY} />
  </g>
);
export const BarOfPieIcon: Icon = wrap(
  <g>
    <circle cx="10" cy="14" r="8" fill={PRIMARY} />
    <path d="M10 14 L10 6 A8 8 0 0 1 17.5 11 Z" fill={SECONDARY} />
    <rect x="20" y="6"  width="5" height="4" fill={SECONDARY} />
    <rect x="20" y="11" width="5" height="4" fill={PRIMARY} />
    <rect x="20" y="16" width="5" height="4" fill={TERTIARY} />
  </g>
);

// ── Bar (horizontal) ──────────────────────────────────────────────────────────
const barAxis = <line x1="3" y1="3" x2="3" y2="25" stroke={AXIS} strokeWidth="0.6" />;
export const ClusteredBarIcon: Icon = wrap(
  <g>
    {barAxis}
    <rect x="3" y="4"  width="10" height="3" fill={PRIMARY} />
    <rect x="3" y="8"  width="14" height="3" fill={SECONDARY} />
    <rect x="3" y="12" width="8"  height="3" fill={PRIMARY} />
    <rect x="3" y="16" width="18" height="3" fill={SECONDARY} />
    <rect x="3" y="20" width="13" height="3" fill={PRIMARY} />
  </g>
);
export const StackedBarIcon: Icon = wrap(
  <g>
    {barAxis}
    <rect x="3"  y="5"  width="10" height="4" fill={PRIMARY} />
    <rect x="13" y="5"  width="9"  height="4" fill={SECONDARY} />
    <rect x="3"  y="11" width="7"  height="4" fill={PRIMARY} />
    <rect x="10" y="11" width="13" height="4" fill={SECONDARY} />
    <rect x="3"  y="17" width="14" height="4" fill={PRIMARY} />
    <rect x="17" y="17" width="6"  height="4" fill={SECONDARY} />
  </g>
);
export const PercentStackedBarIcon: Icon = wrap(
  <g>
    {barAxis}
    <rect x="3"  y="5"  width="9"  height="4" fill={PRIMARY} />
    <rect x="12" y="5"  width="13" height="4" fill={SECONDARY} />
    <rect x="3"  y="11" width="16" height="4" fill={PRIMARY} />
    <rect x="19" y="11" width="6"  height="4" fill={SECONDARY} />
    <rect x="3"  y="17" width="5"  height="4" fill={PRIMARY} />
    <rect x="8"  y="17" width="17" height="4" fill={SECONDARY} />
  </g>
);

// ── Area ──────────────────────────────────────────────────────────────────────
export const AreaIcon: Icon = wrap(
  <g>
    <path d="M3 24 L3 16 L8 10 L13 14 L18 7 L24 11 L24 24 Z" fill={PRIMARY} fillOpacity="0.7" />
    <line x1="2" y1="24" x2="26" y2="24" stroke={AXIS} strokeWidth="0.6" />
  </g>
);
export const StackedAreaIcon: Icon = wrap(
  <g>
    <path d="M3 24 L3 18 L8 15 L13 17 L18 14 L24 16 L24 24 Z" fill={PRIMARY} />
    <path d="M3 18 L3 11 L8 7  L13 10 L18 4  L24 7  L24 16 L18 14 L13 17 L8 15 Z" fill={SECONDARY} fillOpacity="0.85" />
    <line x1="2" y1="24" x2="26" y2="24" stroke={AXIS} strokeWidth="0.6" />
  </g>
);
export const PercentStackedAreaIcon: Icon = wrap(
  <g>
    <path d="M3 24 L3 16 L8 14 L13 18 L18 15 L24 17 L24 24 Z" fill={PRIMARY} />
    <path d="M3 16 L3 4 L24 4 L24 17 L18 15 L13 18 L8 14 Z" fill={SECONDARY} fillOpacity="0.85" />
    <line x1="2" y1="24" x2="26" y2="24" stroke={AXIS} strokeWidth="0.6" />
  </g>
);

// ── Scatter ───────────────────────────────────────────────────────────────────
const scatterAxis = (
  <g stroke={AXIS} strokeWidth="0.6">
    <line x1="2" y1="24" x2="26" y2="24" />
    <line x1="3" y1="3" x2="3" y2="25" />
  </g>
);
const scatterDots: Array<[number, number]> = [
  [6, 20], [9, 14], [12, 19], [15, 9], [18, 13], [21, 6], [24, 11],
];
export const ScatterIcon: Icon = wrap(
  <g>
    {scatterAxis}
    {scatterDots.map(([x, y], i) => <circle key={i} cx={x} cy={y} r="1.6" fill={PRIMARY} />)}
  </g>
);
export const ScatterSmoothLineMarkersIcon: Icon = wrap(
  <g>
    {scatterAxis}
    <path d="M6 20 C 10 13, 14 18, 16 11 S 22 7, 24 11" stroke={PRIMARY} fill="none" strokeWidth="1.4" />
    {scatterDots.map(([x, y], i) => <circle key={i} cx={x} cy={y} r="1.4" fill={PRIMARY} />)}
  </g>
);
export const ScatterSmoothLineIcon: Icon = wrap(
  <g>
    {scatterAxis}
    <path d="M6 20 C 10 13, 14 18, 16 11 S 22 7, 24 11" stroke={PRIMARY} fill="none" strokeWidth="1.6" strokeLinecap="round" />
  </g>
);
export const ScatterStraightLineMarkersIcon: Icon = wrap(
  <g>
    {scatterAxis}
    <polyline points="6,20 9,14 12,19 15,9 18,13 21,6 24,11" stroke={PRIMARY} fill="none" strokeWidth="1.4" />
    {scatterDots.map(([x, y], i) => <circle key={i} cx={x} cy={y} r="1.4" fill={PRIMARY} />)}
  </g>
);
export const ScatterStraightLineIcon: Icon = wrap(
  <g>
    {scatterAxis}
    <polyline points="6,20 9,14 12,19 15,9 18,13 21,6 24,11" stroke={PRIMARY} fill="none" strokeWidth="1.6" strokeLinecap="round" />
  </g>
);
export const BubbleIcon: Icon = wrap(
  <g>
    {scatterAxis}
    <circle cx="7"  cy="20" r="1.6" fill={PRIMARY}   fillOpacity="0.7" />
    <circle cx="12" cy="15" r="3"   fill={PRIMARY}   fillOpacity="0.7" />
    <circle cx="18" cy="10" r="2.2" fill={SECONDARY} fillOpacity="0.85" />
    <circle cx="23" cy="17" r="2.7" fill={PRIMARY}   fillOpacity="0.7" />
  </g>
);

// ── Stock ─────────────────────────────────────────────────────────────────────
const stockAxis = <line x1="2" y1="24" x2="26" y2="24" stroke={AXIS} strokeWidth="0.6" />;
export const HighLowCloseIcon: Icon = wrap(
  <g stroke={PRIMARY} strokeWidth="1.4" strokeLinecap="round">
    {stockAxis}
    {[5, 11, 17, 23].map((x, i) => (
      <g key={i}>
        <line x1={x} y1={[6, 8, 5, 9][i]} x2={x} y2={[20, 19, 22, 18][i]} />
        <line x1={x - 2} y1={[14, 13, 12, 14][i]} x2={x + 2} y2={[14, 13, 12, 14][i]} />
      </g>
    ))}
  </g>
);
export const OpenHighLowCloseIcon: Icon = wrap(
  <g stroke={PRIMARY} strokeWidth="1.4" strokeLinecap="round">
    {stockAxis}
    {[5, 11, 17, 23].map((x, i) => (
      <g key={i}>
        <line x1={x} y1={[6, 8, 5, 9][i]} x2={x} y2={[20, 19, 22, 18][i]} />
        <line x1={x - 2} y1={[10, 11, 9, 12][i]} x2={x} y2={[10, 11, 9, 12][i]} />
        <line x1={x} y1={[15, 14, 16, 15][i]} x2={x + 2} y2={[15, 14, 16, 15][i]} />
      </g>
    ))}
  </g>
);
export const VolumeHighLowCloseIcon: Icon = wrap(
  <g>
    {stockAxis}
    {[5, 11, 17, 23].map((x, i) => (
      <rect key={i} x={x - 1.5} y={[19, 17, 20, 18][i]} width="3" height={[5, 7, 4, 6][i]} fill={TERTIARY} />
    ))}
    {[5, 11, 17, 23].map((x, i) => (
      <g key={i} stroke={PRIMARY} strokeWidth="1.2" strokeLinecap="round">
        <line x1={x} y1={[4, 6, 3, 7][i]} x2={x} y2={[14, 13, 15, 13][i]} />
        <line x1={x - 2} y1={[10, 9, 11, 10][i]} x2={x + 2} y2={[10, 9, 11, 10][i]} />
      </g>
    ))}
  </g>
);
export const VolumeOpenHighLowCloseIcon: Icon = wrap(
  <g>
    {stockAxis}
    {[5, 11, 17, 23].map((x, i) => (
      <rect key={i} x={x - 1.5} y={[19, 17, 20, 18][i]} width="3" height={[5, 7, 4, 6][i]} fill={TERTIARY} />
    ))}
    {[5, 11, 17, 23].map((x, i) => (
      <g key={i} stroke={PRIMARY} strokeWidth="1.2" strokeLinecap="round">
        <line x1={x} y1={[4, 6, 3, 7][i]} x2={x} y2={[14, 13, 15, 13][i]} />
        <line x1={x - 2} y1={[7, 8, 6, 9][i]} x2={x} y2={[7, 8, 6, 9][i]} />
        <line x1={x} y1={[12, 11, 13, 12][i]} x2={x + 2} y2={[12, 11, 13, 12][i]} />
      </g>
    ))}
  </g>
);

// ── Radar ─────────────────────────────────────────────────────────────────────
const radarGrid = (
  <g stroke={AXIS} strokeOpacity="0.35" strokeWidth="0.5" fill="none">
    <polygon points="14,3 24,10 20,23 8,23 4,10" />
    <polygon points="14,8 20,12 18,20 10,20 8,12" />
    <line x1="14" y1="3" x2="14" y2="23" />
    <line x1="4" y1="10" x2="24" y2="10" />
    <line x1="8" y1="23" x2="20" y2="23" />
  </g>
);
export const RadarIcon: Icon = wrap(
  <g>
    {radarGrid}
    <polygon points="14,5 22,12 18,21 10,19 6,11" fill="none" stroke={PRIMARY} strokeWidth="1.4" />
  </g>
);
export const RadarMarkersIcon: Icon = wrap(
  <g>
    {radarGrid}
    <polygon points="14,5 22,12 18,21 10,19 6,11" fill="none" stroke={PRIMARY} strokeWidth="1.4" />
    {[[14,5],[22,12],[18,21],[10,19],[6,11]].map(([x,y],i)=> <circle key={i} cx={x} cy={y} r="1.4" fill={PRIMARY} />)}
  </g>
);
export const FilledRadarIcon: Icon = wrap(
  <g>
    {radarGrid}
    <polygon points="14,5 22,12 18,21 10,19 6,11" fill={PRIMARY} fillOpacity="0.55" stroke={PRIMARY} strokeWidth="1.2" />
  </g>
);

// ── Combination ───────────────────────────────────────────────────────────────
export const ColumnLineComboIcon: Icon = wrap(
  <g>
    <rect x="3"  y="14" width="4" height="10" fill={PRIMARY} />
    <rect x="9"  y="10" width="4" height="14" fill={PRIMARY} />
    <rect x="15" y="13" width="4" height="11" fill={PRIMARY} />
    <rect x="21" y="8"  width="4" height="16" fill={PRIMARY} />
    <polyline points="5,9 11,6 17,12 23,4" fill="none" stroke={SECONDARY} strokeWidth="1.6" strokeLinecap="round" />
    {lineAxis}
  </g>
);
export const ColumnLineSecondaryComboIcon: Icon = wrap(
  <g>
    <rect x="3"  y="14" width="4" height="10" fill={PRIMARY} />
    <rect x="9"  y="10" width="4" height="14" fill={PRIMARY} />
    <rect x="15" y="13" width="4" height="11" fill={PRIMARY} />
    <rect x="21" y="8"  width="4" height="16" fill={PRIMARY} />
    <polyline points="5,9 11,6 17,12 23,4" fill="none" stroke={SECONDARY} strokeWidth="1.6" strokeLinecap="round" />
    <line x1="26.5" y1="3" x2="26.5" y2="23" stroke={SECONDARY} strokeWidth="0.6" />
    {lineAxis}
  </g>
);
export const StackedAreaColumnComboIcon: Icon = wrap(
  <g>
    <path d="M3 24 L3 17 L9 13 L15 16 L21 11 L25 13 L25 24 Z" fill={SECONDARY} fillOpacity="0.7" />
    <rect x="4"  y="18" width="3" height="6" fill={PRIMARY} />
    <rect x="10" y="15" width="3" height="9" fill={PRIMARY} />
    <rect x="16" y="13" width="3" height="11" fill={PRIMARY} />
    <rect x="22" y="16" width="3" height="8" fill={PRIMARY} />
    {lineAxis}
  </g>
);

// ── Sparkline ─────────────────────────────────────────────────────────────────
export const SparkLineIcon: Icon = wrap(
  <g fill="none" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
    <polyline points="3,18 7,12 11,15 15,8 19,11 25,5" stroke={PRIMARY} />
  </g>
);
export const SparkColumnIcon: Icon = wrap(
  <g>
    <rect x="3"  y="14" width="3" height="10" fill={PRIMARY} />
    <rect x="7"  y="10" width="3" height="14" fill={PRIMARY} />
    <rect x="11" y="16" width="3" height="8"  fill={PRIMARY} />
    <rect x="15" y="6"  width="3" height="18" fill={PRIMARY} />
    <rect x="19" y="12" width="3" height="12" fill={PRIMARY} />
    <rect x="23" y="8"  width="3" height="16" fill={PRIMARY} />
  </g>
);
export const SparkWinLossIcon: Icon = wrap(
  <g>
    <line x1="2" y1="14" x2="26" y2="14" stroke={AXIS} strokeWidth="0.6" />
    <rect x="3"  y="6"  width="3" height="8" fill={PRIMARY} />
    <rect x="7"  y="14" width="3" height="6" fill={LOSS_RED} />
    <rect x="11" y="8"  width="3" height="6" fill={PRIMARY} />
    <rect x="15" y="14" width="3" height="7" fill={LOSS_RED} />
    <rect x="19" y="5"  width="3" height="9" fill={PRIMARY} />
    <rect x="23" y="14" width="3" height="5" fill={LOSS_RED} />
  </g>
);

"use client";

/**
 * ChartFlyout — WPS-style icon-thumbnail subtype picker.
 *
 * Narrow vertical strip of icons per chart family (matches WPS Sheets
 * Insert ribbon ▸ chart-icon flyout). Subtype taxonomy from
 * docs/reference/components/ChartTypePicker/CHART_PICKER_INVENTORY.md.
 */

import type { JSX, SVGProps } from "react";
import type { ChartType } from "../types";
import {
  ClusteredColumnIcon,
  StackedColumnIcon,
  PercentStackedColumnIcon,
  LineIcon,
  StackedLineIcon,
  PercentStackedLineIcon,
  LineMarkersIcon,
  StackedMarkersIcon,
  PercentStackedMarkersIcon,
  PieIcon,
  DoughnutIcon,
  PieOfPieIcon,
  BarOfPieIcon,
  ClusteredBarIcon,
  StackedBarIcon,
  PercentStackedBarIcon,
  AreaIcon,
  StackedAreaIcon,
  PercentStackedAreaIcon,
  ScatterIcon,
  ScatterSmoothLineMarkersIcon,
  ScatterSmoothLineIcon,
  ScatterStraightLineMarkersIcon,
  ScatterStraightLineIcon,
  BubbleIcon,
  HighLowCloseIcon,
  OpenHighLowCloseIcon,
  VolumeHighLowCloseIcon,
  VolumeOpenHighLowCloseIcon,
  RadarIcon,
  RadarMarkersIcon,
  FilledRadarIcon,
  ColumnLineComboIcon,
  ColumnLineSecondaryComboIcon,
  StackedAreaColumnComboIcon,
  SparkLineIcon,
  SparkColumnIcon,
  SparkWinLossIcon,
} from "@/sheets/ui/icons/ChartSubtypeIcons";

export interface ChartSubtype {
  key: string;
  label: string;
  icon: (props: SVGProps<SVGSVGElement>) => JSX.Element;
  /** Greyed-out, non-selectable subtype (cursor: not-allowed). Used for
   *  variants WPS exposes in the gallery but that we don't render yet. */
  disabled?: boolean;
}

/** Subtype taxonomy per family — keys flow into backend `chart_subtype` col.
 *  These keys MUST match the values ChartTypePicker writes and the values
 *  each renderer's subtype switch reads, so a chart inserted from the Insert
 *  ribbon and one inserted via the chart toolbar render identically. */
export const CHART_SUBTYPES: Record<ChartType, ChartSubtype[]> = {
  column: [
    { key: "clustered",  label: "Clustered Column",    icon: ClusteredColumnIcon },
    { key: "stacked",    label: "Stacked Column",      icon: StackedColumnIcon },
    { key: "stacked100", label: "100% Stacked Column", icon: PercentStackedColumnIcon },
  ],
  line: [
    { key: "line",                    label: "Line",                           icon: LineIcon },
    { key: "stackedLine",             label: "Stacked Line",                   icon: StackedLineIcon },
    { key: "stacked100Line",          label: "100% Stacked Line",              icon: PercentStackedLineIcon },
    { key: "lineMarkers",             label: "Line with Markers",              icon: LineMarkersIcon },
    { key: "stackedLineMarkers",      label: "Stacked Line with Markers",      icon: StackedMarkersIcon },
    { key: "stacked100LineMarkers",   label: "100% Stacked Line with Markers", icon: PercentStackedMarkersIcon },
  ],
  pie: [
    { key: "pie",      label: "Pie",        icon: PieIcon },
    { key: "doughnut", label: "Doughnut",   icon: DoughnutIcon },
    // "Pie of Pie" / "Bar of Pie" are shown in WPS's gallery but not yet
    // renderable here, so they're disabled (greyed, cursor: not-allowed).
    { key: "pieOfPie", label: "Pie of Pie", icon: PieOfPieIcon, disabled: true },
    { key: "barOfPie", label: "Bar of Pie", icon: BarOfPieIcon, disabled: true },
  ],
  bar: [
    { key: "clustered",  label: "Clustered Bar",    icon: ClusteredBarIcon },
    { key: "stacked",    label: "Stacked Bar",      icon: StackedBarIcon },
    { key: "stacked100", label: "100% Stacked Bar", icon: PercentStackedBarIcon },
  ],
  area: [
    { key: "area",       label: "Area",              icon: AreaIcon },
    { key: "stacked",    label: "Stacked Area",      icon: StackedAreaIcon },
    { key: "stacked100", label: "100% Stacked Area", icon: PercentStackedAreaIcon },
  ],
  scatter: [
    { key: "scatter",                label: "Scatter",                               icon: ScatterIcon },
    { key: "scatterSmoothMarkers",   label: "Scatter with Smooth Lines & Markers",   icon: ScatterSmoothLineMarkersIcon },
    { key: "scatterSmooth",          label: "Scatter with Smooth Lines",             icon: ScatterSmoothLineIcon },
    { key: "scatterStraightMarkers", label: "Scatter with Straight Lines & Markers", icon: ScatterStraightLineMarkersIcon },
    { key: "scatterStraight",        label: "Scatter with Straight Lines",           icon: ScatterStraightLineIcon },
    { key: "bubble",                 label: "Bubble",                                icon: BubbleIcon },
  ],
  stock: [
    { key: "hlc",   label: "High-Low-Close",             icon: HighLowCloseIcon },
    { key: "ohlc",  label: "Open-High-Low-Close",        icon: OpenHighLowCloseIcon },
    { key: "vhlc",  label: "Volume-High-Low-Close",      icon: VolumeHighLowCloseIcon },
    { key: "vohlc", label: "Volume-Open-High-Low-Close", icon: VolumeOpenHighLowCloseIcon },
  ],
  radar: [
    { key: "radar",        label: "Radar",              icon: RadarIcon },
    { key: "radarMarkers", label: "Radar with Markers", icon: RadarMarkersIcon },
    { key: "radarFilled",  label: "Filled Radar",       icon: FilledRadarIcon },
  ],
  combination: [
    { key: "columnLine",          label: "Clustered Column – Line",                   icon: ColumnLineComboIcon },
    { key: "columnLineSecondary", label: "Clustered Column – Line on Secondary Axis", icon: ColumnLineSecondaryComboIcon },
    { key: "stackedAreaColumn",   label: "Stacked Area – Clustered Column",           icon: StackedAreaColumnComboIcon },
  ],
  sparkline: [
    { key: "sparkLine",    label: "Line Sparkline",     icon: SparkLineIcon },
    { key: "sparkColumn",  label: "Column Sparkline",   icon: SparkColumnIcon },
    { key: "sparkWinLoss", label: "Win/Loss Sparkline", icon: SparkWinLossIcon },
  ],
};

interface ChartFlyoutProps {
  chartType: ChartType;
  /** Caller handles insert / chart-creation here. Receives subtype key. */
  onPick: (type: ChartType, subtypeKey: string) => void;
  onClose: () => void;
}

export function ChartFlyout({ chartType, onPick, onClose }: ChartFlyoutProps) {
  const subtypes = CHART_SUBTYPES[chartType] ?? [];

  return (
    <div
      role="menu"
      aria-label={`${chartType} chart subtypes`}
      className="rounded-md border border-wps-border bg-white py-1 shadow-lg"
      style={{ width: 56 }}
    >
      {subtypes.map(({ key, label, icon: Icon, disabled }) =>
        disabled ? (
          <button
            key={key}
            type="button"
            role="menuitemradio"
            aria-checked={false}
            aria-disabled="true"
            disabled
            title={`${label} (not yet available)`}
            className="flex h-[44px] w-full items-center justify-center opacity-40 cursor-not-allowed"
          >
            <Icon width={36} height={36} aria-hidden="true" />
          </button>
        ) : (
          <button
            key={key}
            type="button"
            role="menuitemradio"
            aria-checked={false}
            title={label}
            className="flex h-[44px] w-full items-center justify-center cursor-pointer transition-colors hover:bg-[#E8F5EE]"
            onClick={() => {
              onPick(chartType, key);
              onClose();
            }}
          >
            <Icon width={36} height={36} aria-hidden="true" />
          </button>
        ),
      )}
    </div>
  );
}

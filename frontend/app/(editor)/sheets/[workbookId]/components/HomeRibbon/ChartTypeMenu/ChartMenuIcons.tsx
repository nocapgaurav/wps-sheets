/**
 * Chart-type menu row icons — transcribed 1:1 from the WPS Sheets chart
 * dropdown DOM (the `kd-color-icon-*` SVGs). 16×16, non-scaling 1px strokes.
 * Multi-colour families (Line, Combo) keep their accent strokes (#2661BF blue,
 * #20804E green) exactly as the reference renders them.
 */

import type { SVGProps } from "react";

const PRIMARY = "#333333";
const BLUE = "#2661BF";
const GREEN = "#20804E";

type Props = SVGProps<SVGSVGElement>;

function Base({ children, ...rest }: Props & { children: React.ReactNode }) {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" {...rest}>
      {children}
    </svg>
  );
}

export function ColumnChartIcon(props: Props) {
  return (
    <Base {...props}>
      <path
        d="M5.5 8.5H2C1.72386 8.5 1.5 8.72386 1.5 9V14C1.5 14.2761 1.72386 14.5 2 14.5H14C14.2761 14.5 14.5 14.2761 14.5 14V6C14.5 5.72386 14.2761 5.5 14 5.5H10.5M5.5 8.5V14M5.5 8.5V2C5.5 1.72386 5.72386 1.5 6 1.5H10C10.2761 1.5 10.5 1.72386 10.5 2V5.5M10.5 5.5V14"
        fill="none" stroke={PRIMARY} strokeWidth={1} strokeLinejoin="round"
      />
    </Base>
  );
}

export function LineChartIcon(props: Props) {
  return (
    <Base {...props}>
      <path d="M1.5 1.5V14C1.5 14.2761 1.72386 14.5 2 14.5H14.5" stroke={PRIMARY} strokeWidth={1} strokeLinecap="round" strokeLinejoin="round" fill="none" />
      <path d="M5.5 14.0001V7.50012" stroke={PRIMARY} strokeWidth={1} strokeLinecap="round" strokeLinejoin="round" fill="none" />
      <path d="M9.5 14.0001V10.5001" stroke={PRIMARY} strokeWidth={1} strokeLinecap="round" strokeLinejoin="round" fill="none" />
      <path d="M13.5 14.0001V7.50012" stroke={PRIMARY} strokeWidth={1} strokeLinecap="round" strokeLinejoin="round" fill="none" />
      <path d="M3.5 5.50012L5.14645 3.85368C5.34171 3.65841 5.65829 3.65841 5.85355 3.85368L9.14645 7.14657C9.34171 7.34183 9.65829 7.34183 9.85355 7.14657L13.5 3.50012" stroke={BLUE} strokeWidth={1} strokeLinecap="round" strokeLinejoin="round" fill="none" />
    </Base>
  );
}

export function PieChartIcon(props: Props) {
  return (
    <Base {...props}>
      <path d="M15 8C15 11.866 11.866 15 8 15C4.13401 15 1 11.866 1 8C1 4.13401 4.13401 1 8 1C11.866 1 15 4.13401 15 8Z" stroke={PRIMARY} strokeWidth={1} strokeLinejoin="round" fill="none" />
      <path d="M7.5 1V8.5H15" stroke={PRIMARY} strokeWidth={1} strokeLinejoin="round" fill="none" />
    </Base>
  );
}

export function BarChartIcon(props: Props) {
  return (
    <Base {...props}>
      <path d="M2 5.5H13C13.2761 5.5 13.5 5.72386 13.5 6V8C13.5 8.27614 13.2761 8.5 13 8.5H2" stroke={PRIMARY} strokeWidth={1} strokeLinejoin="round" fill="none" />
      <path d="M2 2.5H9C9.27614 2.5 9.5 2.72386 9.5 3V5" stroke={PRIMARY} strokeWidth={1} strokeLinejoin="round" fill="none" />
      <path d="M2 11.5H11C11.2761 11.5 11.5 11.2761 11.5 11V9" stroke={PRIMARY} strokeWidth={1} strokeLinejoin="round" fill="none" />
      <path d="M1.5 1.5V14C1.5 14.2761 1.72386 14.5 2 14.5H14.5" stroke={PRIMARY} strokeWidth={1} strokeLinecap="round" strokeLinejoin="round" fill="none" />
    </Base>
  );
}

export function AreaChartIcon(props: Props) {
  return (
    <Base {...props}>
      <path d="M14 14.5H2C1.72386 14.5 1.5 14.2761 1.5 14V3.76759C1.5 3.60042 1.58355 3.4443 1.72265 3.35157L4.23673 1.67552C4.3975 1.56833 4.60564 1.56338 4.77132 1.66279L9.22868 4.33721C9.39436 4.43662 9.6025 4.43167 9.76327 4.32448L12.2057 2.69623C12.382 2.57864 12.6134 2.58506 12.783 2.71225L14.3 3.85C14.4259 3.94443 14.5 4.09262 14.5 4.25V14C14.5 14.2761 14.2761 14.5 14 14.5Z" stroke={PRIMARY} strokeWidth={1} strokeLinejoin="round" fill="none" />
      <path d="M1.5 9L4.31476 7.59262C4.43337 7.53332 4.57068 7.52356 4.69648 7.56549L10.3321 9.44402C10.4407 9.48024 10.5585 9.47806 10.6657 9.43785L14.5 8" stroke={PRIMARY} strokeWidth={1} strokeLinejoin="round" fill="none" />
    </Base>
  );
}

export function ScatterChartIcon(props: Props) {
  return (
    <Base {...props}>
      <path d="M1.5 1.5V14C1.5 14.2761 1.72386 14.5 2 14.5H14.5" stroke={PRIMARY} strokeWidth={1} strokeLinecap="round" strokeLinejoin="round" fill="none" />
      <path d="M5.5 6C5.5 6.27614 5.27614 6.5 5 6.5C4.72386 6.5 4.5 6.27614 4.5 6C4.5 5.72386 4.72386 5.5 5 5.5C5.27614 5.5 5.5 5.72386 5.5 6Z" stroke={PRIMARY} strokeWidth={1} strokeLinejoin="round" fill="none" />
      <path d="M9.5 10C9.5 10.2761 9.27614 10.5 9 10.5C8.72386 10.5 8.5 10.2761 8.5 10C8.5 9.72386 8.72386 9.5 9 9.5C9.27614 9.5 9.5 9.72386 9.5 10Z" stroke={PRIMARY} strokeWidth={1} strokeLinejoin="round" fill="none" />
      <path d="M13.5 5C13.5 5.27614 13.2761 5.5 13 5.5C12.7239 5.5 12.5 5.27614 12.5 5C12.5 4.72386 12.7239 4.5 13 4.5C13.2761 4.5 13.5 4.72386 13.5 5Z" stroke={PRIMARY} strokeWidth={1} strokeLinejoin="round" fill="none" />
    </Base>
  );
}

export function StockChartIcon(props: Props) {
  return (
    <Base {...props}>
      <path d="M1.5 10.5L5.64645 6.35355C5.84171 6.15829 6.15829 6.15829 6.35355 6.35355L8.14645 8.14645C8.34171 8.34171 8.65829 8.34171 8.85355 8.14645L14 3" stroke={PRIMARY} strokeWidth={1} strokeLinecap="round" strokeLinejoin="round" fill="none" />
      <path d="M14.5 6.5V2.51C14.5 2.50448 14.4955 2.5 14.49 2.5H10.5" stroke={PRIMARY} strokeWidth={1} strokeLinecap="round" strokeLinejoin="round" fill="none" />
      <path d="M9 2.5H2C1.72386 2.5 1.5 2.72386 1.5 3V8" stroke={PRIMARY} strokeWidth={1} strokeLinejoin="round" fill="none" />
      <path d="M14.5 8V13C14.5 13.2761 14.2761 13.5 14 13.5H2C1.72386 13.5 1.5 13.2761 1.5 13V12" stroke={PRIMARY} strokeWidth={1} strokeLinejoin="round" fill="none" />
    </Base>
  );
}

export function RadarChartIcon(props: Props) {
  return (
    <Base {...props}>
      <path d="M1.28774 6.27416L7.69109 1.24296C7.8724 1.10051 8.12761 1.10051 8.30891 1.24296L14.7123 6.27416C14.8836 6.40878 14.948 6.63886 14.8715 6.84288L12.1217 14.1758C12.0485 14.371 11.8619 14.5002 11.6535 14.5002H4.3465C4.13808 14.5002 3.95152 14.371 3.87834 14.1758L1.12849 6.84288C1.05198 6.63886 1.11641 6.40878 1.28774 6.27416Z" stroke={PRIMARY} strokeWidth={1} strokeLinejoin="round" fill="none" />
      <path d="M8.00078 1.30029V8.52252M1.30078 6.59659L8.00078 8.52252M11.8294 14.3003L8.00078 8.52252M14.7008 6.59659L8.00078 8.52252M8.00078 8.52252L4.17221 14.3003" stroke={PRIMARY} strokeWidth={1} strokeLinejoin="round" fill="none" />
    </Base>
  );
}

export function ComboChartIcon(props: Props) {
  return (
    <Base {...props}>
      <path d="M1.5 6.5L5.14645 2.85355C5.34171 2.65829 5.65829 2.65829 5.85355 2.85355L9.14645 6.14645C9.34171 6.34171 9.65829 6.34171 9.85355 6.14645L14 2" stroke={GREEN} strokeWidth={1} strokeLinecap="round" strokeLinejoin="round" fill="none" />
      <path d="M11.5 1.5H14.2C14.3657 1.5 14.5 1.63431 14.5 1.8V4.5" stroke={GREEN} strokeWidth={1} strokeLinecap="round" strokeLinejoin="round" fill="none" />
      <path d="M1.5 14.5L1.5 9.5" stroke={PRIMARY} strokeWidth={1} strokeLinecap="round" strokeLinejoin="round" fill="none" />
      <path d="M5.5 14.5L5.5 7.5" stroke={PRIMARY} strokeWidth={1} strokeLinecap="round" strokeLinejoin="round" fill="none" />
      <path d="M9.5 14.5L9.5 10.5" stroke={PRIMARY} strokeWidth={1} strokeLinecap="round" strokeLinejoin="round" fill="none" />
      <path d="M13.5 14.5L13.5 8.5" stroke={PRIMARY} strokeWidth={1} strokeLinecap="round" strokeLinejoin="round" fill="none" />
    </Base>
  );
}

export function MiniChartIcon(props: Props) {
  return (
    <Base {...props}>
      <path d="M1.5 1.5V14C1.5 14.2761 1.72386 14.5 2 14.5H14.5" stroke={PRIMARY} strokeWidth={1} strokeLinecap="round" strokeLinejoin="round" fill="none" />
      <path d="M4 11L6.94342 6.74991C7.09974 6.52418 7.40884 6.46675 7.63582 6.62126L9.75569 8.06427C9.97976 8.2168 10.2846 8.16301 10.4429 7.943L14 3" stroke={PRIMARY} strokeWidth={1} strokeLinecap="round" strokeLinejoin="round" fill="none" />
    </Base>
  );
}

/** Right-pointing chevron shown on each submenu row (#757575, 1.2px). */
export function MenuChevronIcon(props: Props) {
  return (
    <Base {...props}>
      <path d="M6.5 4L10 7.99282V8.00738L6.5 12" stroke="#757575" strokeWidth={1.2} strokeLinecap="round" strokeLinejoin="round" fill="none" />
    </Base>
  );
}

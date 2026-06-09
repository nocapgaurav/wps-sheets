// Small monochrome glyphs for the Row & Column menu (currentColor).

const S = { width: 15, height: 15, viewBox: "0 0 16 16", fill: "none", stroke: "currentColor", strokeWidth: 1.3 } as const;

export function InsertRowAboveIcon() {
  return (
    <svg {...S}>
      <rect x="2.5" y="8" width="11" height="5" rx="1" />
      <path d="M8 2v4M6 4l2-2 2 2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
export function InsertRowBelowIcon() {
  return (
    <svg {...S}>
      <rect x="2.5" y="3" width="11" height="5" rx="1" />
      <path d="M8 14v-4M6 12l2 2 2-2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
export function InsertColLeftIcon() {
  return (
    <svg {...S}>
      <rect x="8" y="2.5" width="5" height="11" rx="1" />
      <path d="M2 8h4M4 6 2 8l2 2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
export function InsertColRightIcon() {
  return (
    <svg {...S}>
      <rect x="3" y="2.5" width="5" height="11" rx="1" />
      <path d="M14 8h-4M12 6l2 2-2 2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
export function DeleteRowIcon() {
  return (
    <svg {...S}>
      <rect x="2.5" y="5.5" width="11" height="5" rx="1" />
      <path d="M5.5 8h5" stroke="#e23b3b" strokeLinecap="round" />
    </svg>
  );
}
export function DeleteColIcon() {
  return (
    <svg {...S}>
      <rect x="5.5" y="2.5" width="5" height="11" rx="1" />
      <path d="M8 5.5v5" stroke="#e23b3b" strokeLinecap="round" />
    </svg>
  );
}
export function RowHeightIcon() {
  return (
    <svg {...S}>
      <path d="M8 2v12M5.5 4 8 1.5 10.5 4M5.5 12 8 14.5 10.5 12" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M13 4v8" strokeLinecap="round" opacity="0.5" />
    </svg>
  );
}
export function ColWidthIcon() {
  return (
    <svg {...S}>
      <path d="M2 8h12M4 5.5 1.5 8 4 10.5M12 5.5 14.5 8 12 10.5" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M4 13h8" strokeLinecap="round" opacity="0.5" />
    </svg>
  );
}
export function AutoFitIcon() {
  return (
    <svg {...S}>
      <rect x="2.5" y="2.5" width="11" height="11" rx="1" />
      <path d="M5 8h6M8 5v6" strokeLinecap="round" />
    </svg>
  );
}

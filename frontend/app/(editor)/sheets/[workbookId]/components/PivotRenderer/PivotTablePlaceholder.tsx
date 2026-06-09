"use client";

// WPS-style empty PivotTable placeholder. Pixel target: user screenshot
// 2026-05-29 at 3:47 AM — large card with a boxed title, two-line bold
// helper text, and a detailed illustration (left: spreadsheet table icon;
// right: checklist/document with a magnifying loupe over the field-type
// icons). Rendered by PivotRenderer when the pivot has no fields configured.

interface PivotTablePlaceholderProps {
  title: string;
  /** Pixel position inside the cells-area (matches PivotRenderer's
   *  coord system). */
  left: number;
  top: number;
  width?: number;
  height?: number;
}

export function PivotTablePlaceholder({
  title,
  left,
  top,
  width = 360,
  height = 460,
}: PivotTablePlaceholderProps) {
  return (
    <div
      style={{
        position: "absolute",
        left,
        top,
        width,
        height,
        zIndex: 22,
        background: "#fff",
        border: "1px solid rgba(13, 13, 13, 0.18)",
        borderRadius: 2,
        boxShadow: "0 1px 4px rgba(0, 0, 0, 0.04)",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        padding: "32px 24px 24px 24px",
        pointerEvents: "none",
        fontFamily: "-apple-system, system-ui, 'Segoe UI', Roboto, sans-serif",
      }}
      aria-label={`${title} placeholder`}
    >
      {/* Boxed title (looks like a chip / labeled box inside the card) */}
      <div
        style={{
          padding: "10px 28px",
          fontSize: 14,
          color: "#3a3f4b",
          border: "1px solid rgba(13, 13, 13, 0.12)",
          borderRadius: 4,
          marginBottom: 28,
        }}
      >
        {title}
      </div>

      {/* Two-line helper text, bold */}
      <div
        style={{
          fontSize: 15,
          fontWeight: 700,
          color: "rgba(13, 13, 13, 0.85)",
          textAlign: "center",
          lineHeight: 1.45,
          marginBottom: 32,
          maxWidth: 280,
        }}
      >
        To build a report, choose fields
        <br />
        from the PivotTable Field List
      </div>

      {/* Illustration — spreadsheet card (left) + checklist card (right)
          + magnifying loupe over field-type icons (☷ ☷ Σ) */}
      <svg
        width="180"
        height="160"
        viewBox="0 0 180 160"
        fill="none"
        style={{ marginTop: 8 }}
      >
        {/* ── LEFT card: a tiny spreadsheet table ─────────────────────── */}
        <g>
          <rect x="6" y="32" width="76" height="58" rx="3" fill="#e8ebef" />
          {/* Header */}
          <rect x="12" y="38" width="64" height="6" rx="1" fill="#c4c9d0" />
          {/* Body rows */}
          <rect x="12" y="48" width="14" height="6" rx="1" fill="#fff" />
          <rect x="28" y="48" width="14" height="6" rx="1" fill="#fff" />
          <rect x="44" y="48" width="14" height="6" rx="1" fill="#fff" />
          <rect x="60" y="48" width="14" height="6" rx="1" fill="#fff" />

          <rect x="12" y="58" width="14" height="6" rx="1" fill="#fff" />
          <rect x="28" y="58" width="14" height="6" rx="1" fill="#fff" />
          <rect x="44" y="58" width="14" height="6" rx="1" fill="#fff" />
          <rect x="60" y="58" width="14" height="6" rx="1" fill="#fff" />

          <rect x="12" y="68" width="14" height="6" rx="1" fill="#fff" />
          <rect x="28" y="68" width="14" height="6" rx="1" fill="#fff" />
          <rect x="44" y="68" width="14" height="6" rx="1" fill="#fff" />
          <rect x="60" y="68" width="14" height="6" rx="1" fill="#fff" />

          <rect x="12" y="78" width="14" height="6" rx="1" fill="#fff" />
          <rect x="28" y="78" width="14" height="6" rx="1" fill="#fff" />
          <rect x="44" y="78" width="14" height="6" rx="1" fill="#fff" />
          <rect x="60" y="78" width="14" height="6" rx="1" fill="#fff" />
        </g>

        {/* ── RIGHT card: a document with checklist bars ───────────────── */}
        <g>
          <rect x="92" y="20" width="76" height="118" rx="3" fill="#f3f5f8" stroke="#dbe0e6" strokeWidth="1" />
          {/* Lines */}
          <rect x="100" y="32" width="60" height="4" rx="1" fill="#dde2e8" />
          <rect x="100" y="42" width="48" height="4" rx="1" fill="#dde2e8" />
          <rect x="100" y="52" width="56" height="4" rx="1" fill="#dde2e8" />
          <rect x="100" y="62" width="40" height="4" rx="1" fill="#dde2e8" />
          <rect x="100" y="100" width="60" height="4" rx="1" fill="#dde2e8" />
          <rect x="100" y="110" width="44" height="4" rx="1" fill="#dde2e8" />
          <rect x="100" y="120" width="52" height="4" rx="1" fill="#dde2e8" />
        </g>

        {/* ── Magnifying loupe over the right card showing field-type icons */}
        <g>
          {/* Loupe circle */}
          <circle cx="105" cy="78" r="22" fill="#fff" stroke="#9aa0a6" strokeWidth="1.5" />
          {/* Handle */}
          <path d="M120 92 L132 104" stroke="#9aa0a6" strokeWidth="2" strokeLinecap="round" />

          {/* Field-type icons inside the loupe — column icon, row icon, Σ */}
          {/* Column icon (small bars vertical-ish) */}
          <rect x="95" y="65" width="3" height="8" rx="0.5" fill="#9aa0a6" />
          <rect x="99" y="65" width="3" height="8" rx="0.5" fill="#9aa0a6" />
          <rect x="103" y="65" width="3" height="8" rx="0.5" fill="#9aa0a6" />

          <rect x="95" y="78" width="14" height="2" rx="0.5" fill="#9aa0a6" />
          <rect x="95" y="82" width="14" height="2" rx="0.5" fill="#9aa0a6" />

          {/* Σ */}
          <path
            d="M96 89 H108 L100 93 L108 97 H96"
            stroke="#9aa0a6"
            strokeWidth="1.5"
            fill="none"
            strokeLinejoin="round"
            strokeLinecap="round"
          />
        </g>
      </svg>
    </div>
  );
}

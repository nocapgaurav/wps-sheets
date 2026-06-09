"use client";

/**
 * Display tab of the WPS PivotTable panel — pixel target: screencap
 * "2026-05-29 at 4.39.26 AM.png".
 *
 * Sections (top → bottom):
 *   1. Theme Colors — 6+ swatches
 *   2. Totals — 3 preview thumbnails + 3 checkboxes (Subtotals / Rows / Columns)
 *   3. Layout — 3 preview thumbnails + 3 radios (Tabular / Outline / Compact)
 *   4. Item Labels — 2 radios (Do not repeat / Repeat) with preview thumbnails
 *   5. More Settings — 6 mixed checkbox/text controls
 *
 * Every control fires onChange immediately; the parent host persists via
 * PATCH /api/sheets/pivot-tables/{id}.
 */

import { PANEL, THEME_COLOR_PALETTE } from "./pivotPanelTokens";
import type { PivotDisplaySettings, PivotDisplayLayout } from "./pivotPanelTypes";

interface PivotDisplayTabProps {
  display: PivotDisplaySettings;
  onChange: <K extends keyof PivotDisplaySettings>(key: K, value: PivotDisplaySettings[K]) => void;
}

export function PivotDisplayTab({ display, onChange }: PivotDisplayTabProps) {
  return (
    <div style={{ paddingTop: 14, paddingBottom: 16 }}>
      <SectionHeading>Theme Colors</SectionHeading>
      <div style={{ display: "flex", gap: 8, marginTop: 10, marginBottom: 18, flexWrap: "wrap" }}>
        {THEME_COLOR_PALETTE.slice(0, 6).map((c, i) => (
          <button
            key={i}
            type="button"
            onClick={() => onChange("themeColorIndex", i)}
            title={`Theme ${i + 1}`}
            style={{
              width: 28,
              height: 28,
              borderRadius: 4,
              background: c,
              border:
                display.themeColorIndex === i
                  ? `2px solid ${PANEL.green}`
                  : `1px solid ${PANEL.border}`,
              cursor: "pointer",
              boxShadow: display.themeColorIndex === i ? "0 0 0 2px #ffffff inset" : "none",
            }}
          />
        ))}
      </div>

      {/* Totals */}
      <SectionHeading>Totals</SectionHeading>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 8, marginTop: 8 }}>
        <TotalsPreview kind="off" />
        <TotalsPreview kind="rows" />
        <TotalsPreview kind="both" />
      </div>
      <div style={{ display: "flex", gap: 14, marginTop: 10, marginBottom: 18 }}>
        <CheckLabel
          label="Subtotals"
          checked={display.showSubtotals}
          onChange={(v) => onChange("showSubtotals", v)}
        />
        <CheckLabel
          label="Rows"
          checked={display.showGrandTotalRows}
          onChange={(v) => onChange("showGrandTotalRows", v)}
        />
        <CheckLabel
          label="Columns"
          checked={display.showGrandTotalCols}
          onChange={(v) => onChange("showGrandTotalCols", v)}
        />
      </div>

      {/* Layout */}
      <SectionHeading>Layout</SectionHeading>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 8, marginTop: 8 }}>
        <LayoutPreviewBtn
          kind="tabular"
          selected={display.layout === "tabular"}
          onClick={() => onChange("layout", "tabular")}
        />
        <LayoutPreviewBtn
          kind="outline"
          selected={display.layout === "outline"}
          onClick={() => onChange("layout", "outline")}
        />
        <LayoutPreviewBtn
          kind="compact"
          selected={display.layout === "compact"}
          onClick={() => onChange("layout", "compact")}
        />
      </div>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 8, marginTop: 8, marginBottom: 18 }}>
        <Radio
          label="Tabular"
          checked={display.layout === "tabular"}
          onSelect={() => onChange("layout", "tabular")}
        />
        <Radio
          label="Outline"
          checked={display.layout === "outline"}
          onSelect={() => onChange("layout", "outline")}
        />
        <Radio
          label="Compact"
          checked={display.layout === "compact"}
          onSelect={() => onChange("layout", "compact")}
        />
      </div>

      {/* Item Labels */}
      <SectionHeading>Item Labels</SectionHeading>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8, marginTop: 8 }}>
        <ItemLabelPreview kind="no-repeat" selected={!display.itemLabelRepeat} />
        <ItemLabelPreview kind="repeat" selected={display.itemLabelRepeat} />
      </div>
      <div style={{ display: "flex", gap: 24, marginTop: 8, marginBottom: 18 }}>
        <Radio
          label="Do not repeat"
          checked={!display.itemLabelRepeat}
          onSelect={() => onChange("itemLabelRepeat", false)}
        />
        <Radio
          label="Repeat"
          checked={display.itemLabelRepeat}
          onSelect={() => onChange("itemLabelRepeat", true)}
        />
      </div>

      {/* More Settings */}
      <SectionHeading>More Settings</SectionHeading>
      <div style={{ display: "flex", flexDirection: "column", gap: 8, marginTop: 8 }}>
        <CheckLabel
          label="Show expand/collapse buttons"
          checked={display.showExpandCollapse}
          onChange={(v) => onChange("showExpandCollapse", v)}
        />
        <CheckLabel
          label="Insert a blank row below each item"
          checked={display.insertBlankRow}
          onChange={(v) => onChange("insertBlankRow", v)}
        />
        <CheckTextRow
          label="For empty cells show"
          checked={display.emptyCellEnabled}
          value={display.emptyCellText}
          onCheck={(v) => onChange("emptyCellEnabled", v)}
          onValue={(v) => onChange("emptyCellText", v)}
        />
        <CheckTextRow
          label="For error values show"
          checked={display.errorValueEnabled}
          value={display.errorValueText}
          onCheck={(v) => onChange("errorValueEnabled", v)}
          onValue={(v) => onChange("errorValueText", v)}
        />
        <CheckLabel
          label="Autofit column width on update"
          checked={display.autofitColumnWidth}
          onChange={(v) => onChange("autofitColumnWidth", v)}
        />
        <CheckLabel
          label="Preserve cell formatting on update"
          checked={display.preserveCellFormatting}
          onChange={(v) => onChange("preserveCellFormatting", v)}
        />
      </div>
    </div>
  );
}

// ── Helpers ────────────────────────────────────────────────────────────────

function SectionHeading({ children }: { children: React.ReactNode }) {
  return (
    <div style={{ fontSize: 14, fontWeight: 600, color: PANEL.text, marginBottom: 4 }}>
      {children}
    </div>
  );
}

function CheckLabel({
  label,
  checked,
  onChange,
}: {
  label: string;
  checked: boolean;
  onChange: (v: boolean) => void;
}) {
  return (
    <label style={{ display: "inline-flex", alignItems: "center", gap: 6, fontSize: 13, color: PANEL.text, cursor: "pointer" }}>
      <input
        type="checkbox"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        style={{ width: 14, height: 14, cursor: "pointer", accentColor: PANEL.green }}
      />
      <span>{label}</span>
    </label>
  );
}

function Radio({
  label,
  checked,
  onSelect,
}: {
  label: string;
  checked: boolean;
  onSelect: () => void;
}) {
  return (
    <label style={{ display: "inline-flex", alignItems: "center", gap: 6, fontSize: 13, color: PANEL.text, cursor: "pointer" }}>
      <span
        onClick={onSelect}
        style={{
          width: 14,
          height: 14,
          borderRadius: "50%",
          border: `1px solid ${checked ? PANEL.green : "rgba(13,13,13,0.32)"}`,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          background: PANEL.white,
        }}
      >
        {checked && <span style={{ width: 6, height: 6, borderRadius: "50%", background: PANEL.green }} />}
      </span>
      <span onClick={onSelect}>{label}</span>
    </label>
  );
}

function CheckTextRow({
  label,
  checked,
  value,
  onCheck,
  onValue,
}: {
  label: string;
  checked: boolean;
  value: string;
  onCheck: (v: boolean) => void;
  onValue: (v: string) => void;
}) {
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 13, color: PANEL.text }}>
      <input
        type="checkbox"
        checked={checked}
        onChange={(e) => onCheck(e.target.checked)}
        style={{ width: 14, height: 14, cursor: "pointer", accentColor: PANEL.green }}
      />
      <span style={{ flexShrink: 0 }}>{label}</span>
      <input
        type="text"
        value={value}
        onChange={(e) => onValue(e.target.value)}
        disabled={!checked}
        style={{
          flex: 1,
          height: 22,
          padding: "0 6px",
          border: `1px solid ${PANEL.border}`,
          borderRadius: 4,
          fontSize: 12,
          outline: "none",
          background: checked ? PANEL.white : "#f5f5f5",
          color: PANEL.text,
        }}
      />
    </div>
  );
}

// ── Mini preview illustrations ─────────────────────────────────────────────

function TotalsPreview({ kind }: { kind: "off" | "rows" | "both" }) {
  return (
    <div
      style={{
        background: PANEL.white,
        border: `1px solid ${PANEL.border}`,
        borderRadius: 4,
        padding: "10px 8px",
        display: "flex",
        justifyContent: "center",
        height: 56,
      }}
    >
      <svg width="64" height="36" viewBox="0 0 64 36" fill="none">
        <rect x="2" y="4" width="22" height="3" fill="#cdd2d8" />
        <rect x="2" y="10" width="22" height="3" fill="#cdd2d8" />
        <rect x="2" y="16" width="22" height="3" fill="#cdd2d8" />
        <rect x="28" y="4" width="18" height="3" fill="#cdd2d8" />
        <rect x="28" y="10" width="18" height="3" fill="#cdd2d8" />
        <rect x="28" y="16" width="18" height="3" fill="#cdd2d8" />
        {kind === "both" && <rect x="50" y="4" width="12" height="15" fill={PANEL.green} opacity="0.7" />}
        {(kind === "rows" || kind === "both") && (
          <rect x="2" y="24" width={kind === "both" ? 60 : 44} height="3" fill={PANEL.green} opacity="0.7" />
        )}
      </svg>
    </div>
  );
}

function LayoutPreviewBtn({
  kind,
  selected,
  onClick,
}: {
  kind: PivotDisplayLayout;
  selected: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      style={{
        border: `${selected ? "2px" : "1px"} solid ${selected ? PANEL.green : PANEL.border}`,
        background: PANEL.white,
        borderRadius: 4,
        padding: 8,
        height: 56,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        cursor: "pointer",
      }}
    >
      <svg width="64" height="36" viewBox="0 0 64 36" fill="none">
        {kind === "tabular" && (
          <>
            <rect x="2" y="4" width="60" height="3" fill={PANEL.green} opacity="0.7" />
            <rect x="2" y="11" width="16" height="3" fill="#cdd2d8" />
            <rect x="20" y="11" width="16" height="3" fill="#cdd2d8" />
            <rect x="38" y="11" width="24" height="3" fill="#cdd2d8" />
            <rect x="2" y="18" width="16" height="3" fill="#cdd2d8" />
            <rect x="20" y="18" width="16" height="3" fill="#cdd2d8" />
            <rect x="38" y="18" width="24" height="3" fill="#cdd2d8" />
            <rect x="2" y="25" width="16" height="3" fill="#cdd2d8" />
            <rect x="20" y="25" width="16" height="3" fill="#cdd2d8" />
            <rect x="38" y="25" width="24" height="3" fill="#cdd2d8" />
          </>
        )}
        {kind === "outline" && (
          <>
            <rect x="2" y="4" width="22" height="3" fill={PANEL.green} opacity="0.7" />
            <rect x="6" y="11" width="16" height="3" fill="#cdd2d8" />
            <rect x="6" y="18" width="16" height="3" fill="#cdd2d8" />
            <rect x="10" y="25" width="12" height="3" fill="#cdd2d8" />
            <rect x="28" y="4" width="32" height="3" fill={PANEL.green} opacity="0.7" />
            <rect x="28" y="11" width="32" height="3" fill="#cdd2d8" />
            <rect x="28" y="18" width="32" height="3" fill="#cdd2d8" />
            <rect x="28" y="25" width="32" height="3" fill="#cdd2d8" />
          </>
        )}
        {kind === "compact" && (
          <>
            <rect x="2" y="4" width="22" height="3" fill={PANEL.green} opacity="0.7" />
            <rect x="6" y="11" width="18" height="3" fill="#cdd2d8" />
            <rect x="10" y="18" width="14" height="3" fill="#cdd2d8" />
            <rect x="14" y="25" width="10" height="3" fill="#cdd2d8" />
            <rect x="28" y="4" width="32" height="3" fill={PANEL.green} opacity="0.7" />
            <rect x="28" y="11" width="32" height="3" fill="#cdd2d8" />
            <rect x="28" y="18" width="32" height="3" fill="#cdd2d8" />
            <rect x="28" y="25" width="32" height="3" fill="#cdd2d8" />
          </>
        )}
      </svg>
    </button>
  );
}

function ItemLabelPreview({
  kind,
  selected,
}: {
  kind: "no-repeat" | "repeat";
  selected: boolean;
}) {
  return (
    <div
      style={{
        background: PANEL.white,
        border: `${selected ? "2px" : "1px"} solid ${selected ? PANEL.green : PANEL.border}`,
        borderRadius: 4,
        padding: 8,
        height: 56,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      <svg width="84" height="36" viewBox="0 0 84 36" fill="none">
        {kind === "no-repeat" ? (
          <>
            <rect x="2" y="4" width="36" height="3" fill={PANEL.green} opacity="0.7" />
            <rect x="2" y="11" width="36" height="3" fill="#cdd2d8" />
            <rect x="2" y="18" width="36" height="3" fill="#cdd2d8" />
            <rect x="2" y="25" width="36" height="3" fill="#cdd2d8" />
            <rect x="44" y="11" width="36" height="3" fill="#cdd2d8" />
            <rect x="44" y="18" width="36" height="3" fill="#cdd2d8" />
            <rect x="44" y="25" width="36" height="3" fill="#cdd2d8" />
          </>
        ) : (
          <>
            <rect x="2" y="4" width="36" height="3" fill={PANEL.green} opacity="0.7" />
            <rect x="2" y="11" width="36" height="3" fill={PANEL.green} opacity="0.7" />
            <rect x="2" y="18" width="36" height="3" fill={PANEL.green} opacity="0.7" />
            <rect x="2" y="25" width="36" height="3" fill={PANEL.green} opacity="0.7" />
            <rect x="44" y="4" width="36" height="3" fill="#cdd2d8" />
            <rect x="44" y="11" width="36" height="3" fill="#cdd2d8" />
            <rect x="44" y="18" width="36" height="3" fill="#cdd2d8" />
            <rect x="44" y="25" width="36" height="3" fill="#cdd2d8" />
          </>
        )}
      </svg>
    </div>
  );
}

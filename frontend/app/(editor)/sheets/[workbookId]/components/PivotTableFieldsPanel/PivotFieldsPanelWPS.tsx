"use client";

/**
 * WPS PivotTable side panel (380px wide, top:64, bottom:0, right:0).
 * Captures the reference at docs/reference/pivot_fields_panel.html
 * pixel-for-pixel.  This file is intentionally thin — the heavy lifting
 * lives in PivotFieldsTab + PivotDisplayTab.
 */

import { useState } from "react";
import { PANEL } from "./pivotPanelTokens";
import { IconTrash, IconClose } from "./pivotPanelIcons";
import { PivotFieldsTab } from "./PivotFieldsTab";
import { PivotDisplayTab } from "./PivotDisplayTab";
import { DEFAULT_DISPLAY_SETTINGS } from "./pivotPanelTypes";
import type { Cell } from "@/sheets/types/Cell";
import type { PivotField, PivotTableConfig } from "@/sheets/pivot/types";
import type { PivotDisplaySettings } from "./pivotPanelTypes";

// Re-export so the host can import everything from a single module.
export { DEFAULT_DISPLAY_SETTINGS } from "./pivotPanelTypes";
export type { PivotDisplaySettings, PivotDisplayLayout } from "./pivotPanelTypes";

interface PivotFieldsPanelWPSProps {
  title?: string;
  sourceRangeLabel?: string;
  sourceFields: PivotField[];
  config: PivotTableConfig;
  onConfigChange: (next: PivotTableConfig) => void;
  display?: PivotDisplaySettings;
  onDisplayChange?: (next: PivotDisplaySettings) => void;
  onClose?: () => void;
  onDelete?: () => void;
  /** Active-sheet cells — passed through to the Filter chip popover so it
   *  can derive unique values for the value picker. */
  cells?: Cell[];
  /** Opens the "Modify PivotTable" dialog from the Data Source picker. */
  onEditSource?: () => void;
}

export function PivotFieldsPanelWPS({
  title = "PivotTable",
  sourceRangeLabel = "",
  sourceFields,
  config,
  onConfigChange,
  display = DEFAULT_DISPLAY_SETTINGS,
  onDisplayChange,
  onClose,
  onDelete,
  cells = [],
  onEditSource,
}: PivotFieldsPanelWPSProps) {
  const [activeTab, setActiveTab] = useState<"fields" | "display">("fields");

  const setDisplay = <K extends keyof PivotDisplaySettings>(key: K, value: PivotDisplaySettings[K]) => {
    onDisplayChange?.({ ...display, [key]: value });
  };

  return (
    <div
      style={{
        position: "fixed",
        top: 64,
        right: 0,
        bottom: 0,
        width: PANEL.width,
        background: PANEL.panelBg,
        borderLeft: `1px solid ${PANEL.border}`,
        boxShadow: "-2px 0 12px rgba(0,0,0,0.04)",
        zIndex: 800,
        display: "flex",
        flexDirection: "column",
        paddingLeft: PANEL.paddingLeft,
        paddingRight: PANEL.paddingRight,
        paddingTop: PANEL.paddingTop,
        boxSizing: "border-box",
        fontFamily:
          "-apple-system, system-ui, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif",
        fontSize: 14,
        color: PANEL.text,
        overflow: "hidden",
      }}
    >
      {/* Top bar — title + trash + close, separated by 1px border-bottom */}
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 12,
          paddingBottom: 6,
          borderBottom: `1px solid ${PANEL.border}`,
          flexShrink: 0,
        }}
      >
        <div
          style={{
            flex: 1,
            fontSize: 16,
            fontWeight: 600,
            color: PANEL.text,
            overflow: "hidden",
            textOverflow: "ellipsis",
            whiteSpace: "nowrap",
            maxWidth: 200,
          }}
        >
          {title}
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 4 }}>
          {onDelete && (
            <IconBtn title="Delete pivot table" onClick={onDelete}>
              <IconTrash size={16} />
            </IconBtn>
          )}
          {onClose && (
            <IconBtn title="Close" onClick={onClose}>
              <IconClose size={16} />
            </IconBtn>
          )}
        </div>
      </div>

      {/* Tabs row with green underline on the active tab */}
      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: 20,
          paddingTop: 8,
          paddingBottom: 6,
          position: "relative",
          flexShrink: 0,
        }}
      >
        <TabBtn active={activeTab === "fields"} onClick={() => setActiveTab("fields")}>
          Fields
        </TabBtn>
        <TabBtn active={activeTab === "display"} onClick={() => setActiveTab("display")}>
          Display
        </TabBtn>
      </div>

      {/* Body — scrollable */}
      <div
        style={{
          flex: 1,
          overflowY: "auto",
          overflowX: "hidden",
          marginRight: -8,
          paddingRight: 8,
        }}
      >
        {activeTab === "fields" ? (
          <PivotFieldsTab
            sourceRangeLabel={sourceRangeLabel}
            sourceFields={sourceFields}
            config={config}
            onConfigChange={onConfigChange}
            cells={cells}
            onEditSource={onEditSource}
          />
        ) : (
          <PivotDisplayTab display={display} onChange={setDisplay} />
        )}
      </div>
    </div>
  );
}

// ── Local helpers ──────────────────────────────────────────────────────────

function IconBtn({
  children,
  title,
  onClick,
}: {
  children: React.ReactNode;
  title: string;
  onClick?: () => void;
}) {
  return (
    <button
      type="button"
      title={title}
      aria-label={title}
      onClick={onClick}
      style={{
        width: 28,
        height: 28,
        display: "inline-flex",
        alignItems: "center",
        justifyContent: "center",
        borderRadius: 6,
        cursor: "pointer",
        background: "transparent",
      }}
      onMouseEnter={(e) => (e.currentTarget.style.background = "rgba(0,0,0,0.05)")}
      onMouseLeave={(e) => (e.currentTarget.style.background = "transparent")}
    >
      {children}
    </button>
  );
}

function TabBtn({
  active,
  children,
  onClick,
}: {
  active: boolean;
  children: React.ReactNode;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      style={{
        position: "relative",
        padding: "0 0 6px 0",
        background: "transparent",
        color: active ? PANEL.greenTab : PANEL.text,
        fontSize: 16,
        fontWeight: 600,
        cursor: "pointer",
      }}
    >
      {children}
      {active && (
        <span
          style={{
            position: "absolute",
            left: "50%",
            transform: "translateX(-50%)",
            bottom: -2,
            width: 28,
            height: 2,
            borderRadius: 8,
            background: PANEL.greenAccent,
          }}
        />
      )}
    </button>
  );
}

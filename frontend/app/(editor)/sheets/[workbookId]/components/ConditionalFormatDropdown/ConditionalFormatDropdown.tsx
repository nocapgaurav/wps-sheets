"use client";

/**
 * Conditional Formatting dropdown — WPS-parity menu shown when the user
 * clicks the "Conditional Format" SplitButton in the Data ribbon.
 *
 * Mirrors the WPS reference screenshot (8 top-level items + 6 nested
 * submenus). All menu structure lives in `cfMenuConfig.ts`; this file is
 * just the renderer + submenu-position math.
 *
 * Dispatching: each terminal item resolves to a `CFAction`, which is
 * routed through the small `onDispatch` callback the parent passes in.
 * The parent (page.tsx) translates that action into a concrete API call
 * or panel-open call.
 */

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import {
  CF_TOP_MENU,
  HIGHLIGHT_CELLS_ITEMS,
  TOP_BOTTOM_ITEMS,
  DATA_BAR_PRESETS,
  COLOR_SCALE_PRESETS,
  ICON_SET_PICKER_GROUPS,
  CLEAR_RULES_ITEMS,
  type CFAction,
  type CFSubmenuId,
} from "./cfMenuConfig";
import { ICON_SET_CONFIGS } from "@/sheets/conditionalFormatting/configs";
import { ICON_SET_LABELS } from "../ConditionalFormattingPanel/panelOptions";
import { CFIconGlyph } from "../CFIconGlyph";

interface ConditionalFormatDropdownProps {
  open: boolean;
  /** Position of the anchor button — submenu is placed relative to this. */
  anchorRect: DOMRect | null;
  onClose: () => void;
  onDispatch: (action: CFAction) => void;
}

const ROW_H = 28;
const ITEM_PAD_X = 12;
const MENU_W = 220;

export function ConditionalFormatDropdown({
  open,
  anchorRect,
  onClose,
  onDispatch,
}: ConditionalFormatDropdownProps) {
  const ref = useRef<HTMLDivElement>(null);
  const [openSubmenu, setOpenSubmenu] = useState<CFSubmenuId | null>(null);
  const [submenuTop, setSubmenuTop] = useState(0);

  // Reset submenu when the main menu closes.
  useEffect(() => {
    if (!open) setOpenSubmenu(null);
  }, [open]);

  // Close on outside click / Escape.
  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      const target = e.target as Node;
      if (!ref.current?.contains(target)) {
        const inSubmenu = (e.target as HTMLElement | null)?.closest?.("[data-cf-submenu]");
        if (!inSubmenu) onClose();
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    const t = setTimeout(() => document.addEventListener("mousedown", onDown), 0);
    document.addEventListener("keydown", onKey);
    return () => {
      clearTimeout(t);
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open, onClose]);

  if (!open || !anchorRect || typeof document === "undefined") return null;

  const top = anchorRect.bottom + 2;
  const left = anchorRect.left;

  const handleTopItemEnter = (
    submenu: CFSubmenuId,
    itemEl: HTMLElement | null,
  ) => {
    setOpenSubmenu(submenu);
    if (itemEl) {
      const rect = itemEl.getBoundingClientRect();
      setSubmenuTop(rect.top);
    }
  };

  const dispatch = (action: CFAction) => {
    onDispatch(action);
    onClose();
  };

  return createPortal(
    <>
      <div
        ref={ref}
        role="menu"
        style={{
          position: "fixed",
          top,
          left,
          width: MENU_W,
          background: "#fff",
          border: "1px solid rgba(13,13,13,0.12)",
          borderRadius: 6,
          boxShadow: "0 6px 24px rgba(0,0,0,0.16)",
          padding: "4px 0",
          // Above EVERY existing layer:
        //   MiniToolbar=1500, PivotFieldsPanelWPS=800, ManageCFDialog=1100,
        //   FormatAsTableDropdown=1101, FontSizePicker=1000, FormatButton=1200,
        //   FormulasRibbon=1000, PivotChipContextMenu=9999, PivotChipPopover=10000.
        // Going to 100000 leaves headroom for any future portal layer.
        zIndex: 100000,
          fontFamily: "-apple-system, system-ui, 'Segoe UI', Roboto, sans-serif",
          fontSize: 13,
        }}
        // NO onMouseLeave here — the submenu is portal-rendered (not a DOM
        // descendant of this container), so the user has to cross a tiny
        // gap between the parent item and the submenu. If we close on
        // mouseleave, that gap kills the submenu mid-navigation. The
        // submenu's own onMouseLeave + the document-level outside-click
        // listener are enough to dismiss everything cleanly.
      >
        {CF_TOP_MENU.map((item, i) => {
          const hasSubmenu = "submenu" in item;
          // Insert a divider above "New Rule…" (matches WPS spacing).
          const showDivider = i === 5 || i === 7;
          return (
            <div key={item.id}>
              {showDivider && (
                <div style={{ height: 1, background: "rgba(13,13,13,0.08)", margin: "4px 0" }} />
              )}
              <MenuRow
                label={item.label}
                hasChevron={hasSubmenu}
                isActive={hasSubmenu && openSubmenu === (item as { submenu: CFSubmenuId }).submenu}
                onMouseEnter={(e) => {
                  if (hasSubmenu) {
                    handleTopItemEnter((item as { submenu: CFSubmenuId }).submenu, e.currentTarget);
                  } else {
                    setOpenSubmenu(null);
                  }
                }}
                onClick={(e) => {
                  if (hasSubmenu) {
                    handleTopItemEnter((item as { submenu: CFSubmenuId }).submenu, e.currentTarget);
                  } else {
                    dispatch((item as { action: CFAction }).action);
                  }
                }}
              />
            </div>
          );
        })}
      </div>

      {openSubmenu && (
        <Submenu
          id={openSubmenu}
          top={submenuTop}
          left={left + MENU_W + 2}
          onDispatch={dispatch}
          onClose={() => setOpenSubmenu(null)}
        />
      )}
    </>,
    document.body,
  );
}

// ── Common menu row ─────────────────────────────────────────────────────────

function MenuRow({
  label,
  hasChevron,
  isActive,
  icon,
  onClick,
  onMouseEnter,
}: {
  label: string;
  hasChevron?: boolean;
  isActive?: boolean;
  /** Tiny preview thumbnail rendered on the LEFT of the label. */
  icon?: React.ReactNode;
  onClick: (e: React.MouseEvent<HTMLButtonElement>) => void;
  onMouseEnter?: (e: React.MouseEvent<HTMLButtonElement>) => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      onMouseEnter={onMouseEnter}
      style={{
        display: "flex",
        alignItems: "center",
        width: "100%",
        height: ROW_H,
        padding: `0 ${ITEM_PAD_X}px`,
        background: isActive ? "#f3f4f6" : "transparent",
        border: "none",
        textAlign: "left",
        fontSize: 13,
        color: "rgba(13,13,13,0.9)",
        cursor: "pointer",
        gap: 8,
      }}
      onMouseOver={(e) => (e.currentTarget.style.background = "#f3f4f6")}
      onMouseOut={(e) => {
        if (!isActive) e.currentTarget.style.background = "transparent";
      }}
    >
      {icon && (
        <span style={{ display: "inline-flex", width: 18, justifyContent: "center", flexShrink: 0 }}>
          {icon}
        </span>
      )}
      <span style={{ flex: 1 }}>{label}</span>
      {hasChevron && <span style={{ color: "rgba(13,13,13,0.5)", fontSize: 11 }}>›</span>}
    </button>
  );
}

// Tiny submenu glyphs — match Excel's iconography (signs, not arrows).
function GlyphGreaterThan() { return <SubmenuGlyph>{">"}</SubmenuGlyph>; }
function GlyphLessThan() { return <SubmenuGlyph>{"<"}</SubmenuGlyph>; }
function GlyphBetween() { return <SubmenuGlyph>{"≷"}</SubmenuGlyph>; }
function GlyphEqualTo() { return <SubmenuGlyph>{"="}</SubmenuGlyph>; }
function GlyphTextContains() { return <SubmenuGlyph>{"ab"}</SubmenuGlyph>; }
function GlyphDate() { return <SubmenuGlyph>{"📅"}</SubmenuGlyph>; }
function GlyphDuplicate() { return <SubmenuGlyph>{"⧉"}</SubmenuGlyph>; }
function GlyphTop() { return <SubmenuGlyph>{"▲"}</SubmenuGlyph>; }
function GlyphBottom() { return <SubmenuGlyph>{"▼"}</SubmenuGlyph>; }
function GlyphAvg() { return <SubmenuGlyph>{"μ"}</SubmenuGlyph>; }
function SubmenuGlyph({ children }: { children: React.ReactNode }) {
  return (
    <span
      style={{
        fontSize: 11,
        fontWeight: 600,
        color: "#20804E",
        display: "inline-flex",
        alignItems: "center",
        justifyContent: "center",
        lineHeight: 1,
      }}
    >
      {children}
    </span>
  );
}

const HIGHLIGHT_GLYPHS: Record<string, React.ReactNode> = {
  greaterThan: <GlyphGreaterThan />,
  lessThan: <GlyphLessThan />,
  between: <GlyphBetween />,
  equalTo: <GlyphEqualTo />,
  textContains: <GlyphTextContains />,
  dateOccurring: <GlyphDate />,
  duplicate: <GlyphDuplicate />,
};
const TOP_BOTTOM_GLYPHS: Record<string, React.ReactNode> = {
  top10: <GlyphTop />,
  top10Pct: <GlyphTop />,
  bottom10: <GlyphBottom />,
  bottom10Pct: <GlyphBottom />,
  aboveAvg: <GlyphAvg />,
  belowAvg: <GlyphAvg />,
};

// ── Submenu dispatcher ──────────────────────────────────────────────────────

function Submenu({
  id,
  top,
  left,
  onDispatch,
  onClose,
}: {
  id: CFSubmenuId;
  top: number;
  left: number;
  onDispatch: (action: CFAction) => void;
  onClose: () => void;
}) {
  const baseStyle: React.CSSProperties = {
    position: "fixed",
    top,
    left,
    background: "#fff",
    border: "1px solid rgba(13,13,13,0.12)",
    borderRadius: 6,
    boxShadow: "0 6px 24px rgba(0,0,0,0.16)",
    padding: "4px 0",
    zIndex: 100001,
    fontSize: 13,
    fontFamily: "-apple-system, system-ui, 'Segoe UI', Roboto, sans-serif",
  };
  if (id === "highlight") {
    return (
      <div data-cf-submenu style={{ ...baseStyle, width: 220 }} onMouseLeave={onClose}>
        {HIGHLIGHT_CELLS_ITEMS.map((m) => (
          <MenuRow
            key={m.id}
            label={m.label}
            icon={HIGHLIGHT_GLYPHS[m.id]}
            onClick={() => onDispatch(m.action)}
          />
        ))}
      </div>
    );
  }
  if (id === "topBottom") {
    return (
      <div data-cf-submenu style={{ ...baseStyle, width: 200 }} onMouseLeave={onClose}>
        {TOP_BOTTOM_ITEMS.map((m) => (
          <MenuRow
            key={m.id}
            label={m.label}
            icon={TOP_BOTTOM_GLYPHS[m.id]}
            onClick={() => onDispatch(m.action)}
          />
        ))}
      </div>
    );
  }
  if (id === "clearRules") {
    return (
      <div data-cf-submenu style={{ ...baseStyle, width: 260 }} onMouseLeave={onClose}>
        {CLEAR_RULES_ITEMS.map((m) => (
          <MenuRow key={m.id} label={m.label} onClick={() => onDispatch(m.action)} />
        ))}
      </div>
    );
  }
  if (id === "dataBars") {
    return (
      <div data-cf-submenu style={{ ...baseStyle, width: 220, padding: "8px 10px" }} onMouseLeave={onClose}>
        <div style={sectionTitleStyle}>Gradient Fill</div>
        <PaletteGrid>
          {DATA_BAR_PRESETS.filter((p) => p.fill === "gradient").map((p) => (
            <DataBarSwatch
              key={p.id}
              color={p.color}
              gradient
              title={p.label}
              onClick={() => onDispatch({ kind: "applyDataBar", fill: p.fill, colorId: paletteToColorId(p.color) })}
            />
          ))}
        </PaletteGrid>
        <div style={{ ...sectionTitleStyle, marginTop: 8 }}>Solid Fill</div>
        <PaletteGrid>
          {DATA_BAR_PRESETS.filter((p) => p.fill === "solid").map((p) => (
            <DataBarSwatch
              key={p.id}
              color={p.color}
              gradient={false}
              title={p.label}
              onClick={() => onDispatch({ kind: "applyDataBar", fill: p.fill, colorId: paletteToColorId(p.color) })}
            />
          ))}
        </PaletteGrid>
      </div>
    );
  }
  if (id === "colorScales") {
    return (
      <div data-cf-submenu style={{ ...baseStyle, width: 240, padding: "8px 10px" }} onMouseLeave={onClose}>
        <PaletteGrid cols={6}>
          {COLOR_SCALE_PRESETS.map((p) => (
            <ColorScaleSwatch
              key={p.id}
              top={p.top}
              mid={p.mid}
              bottom={p.bottom}
              type={p.type}
              title={p.label}
              onClick={() => onDispatch({ kind: "applyColorScale", scaleId: p.id })}
            />
          ))}
        </PaletteGrid>
      </div>
    );
  }
  if (id === "iconSets") {
    return (
      <div data-cf-submenu style={{ ...baseStyle, width: 260, padding: "8px 10px", maxHeight: 360, overflowY: "auto" }} onMouseLeave={onClose}>
        {ICON_SET_PICKER_GROUPS.map((g) => (
          <div key={g.title} style={{ marginBottom: 6 }}>
            <div style={sectionTitleStyle}>{g.title}</div>
            <div style={{ display: "flex", flexDirection: "column", gap: 2 }}>
              {g.sets.map((setId) => {
                const count = ICON_SET_CONFIGS[setId]?.iconCount ?? 3;
                return (
                  <button
                    key={setId}
                    type="button"
                    onClick={() => onDispatch({ kind: "applyIconSet", setId })}
                    style={iconSetRowStyle}
                    onMouseOver={(e) => (e.currentTarget.style.background = "#f3f4f6")}
                    onMouseOut={(e) => (e.currentTarget.style.background = "transparent")}
                    title={ICON_SET_LABELS[setId] ?? setId}
                  >
                    <span style={{ display: "inline-flex", gap: 1, marginRight: 8 }}>
                      {Array.from({ length: count }, (_, i) => (
                        <CFIconGlyph key={i} setId={setId} index={i} count={count} size={13} />
                      ))}
                    </span>
                    <span style={{ flex: 1, fontSize: 12, color: "rgba(13,13,13,0.9)", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                      {ICON_SET_LABELS[setId] ?? setId}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        ))}
      </div>
    );
  }
  return null;
}

// ── Layout primitives ───────────────────────────────────────────────────────

const sectionTitleStyle: React.CSSProperties = {
  fontSize: 11,
  fontWeight: 600,
  color: "rgba(13,13,13,0.6)",
  padding: "4px 2px 2px",
};

const iconSetRowStyle: React.CSSProperties = {
  display: "flex",
  alignItems: "center",
  width: "100%",
  padding: "4px 6px",
  background: "transparent",
  border: "none",
  borderRadius: 4,
  cursor: "pointer",
  textAlign: "left",
};

function PaletteGrid({ children, cols = 3 }: { children: React.ReactNode; cols?: number }) {
  return (
    <div
      style={{
        display: "grid",
        gridTemplateColumns: `repeat(${cols}, 1fr)`,
        gap: 6,
      }}
    >
      {children}
    </div>
  );
}

// ── Swatches ────────────────────────────────────────────────────────────────

function DataBarSwatch({
  color,
  gradient,
  title,
  onClick,
}: {
  color: string;
  gradient: boolean;
  title: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      title={title}
      onClick={onClick}
      style={{
        height: 32,
        width: "100%",
        background: "#fff",
        border: "1px solid rgba(13,13,13,0.12)",
        borderRadius: 4,
        padding: "3px 4px",
        cursor: "pointer",
        display: "flex",
        alignItems: "center",
      }}
      onMouseOver={(e) => (e.currentTarget.style.borderColor = "#20804E")}
      onMouseOut={(e) => (e.currentTarget.style.borderColor = "rgba(13,13,13,0.12)")}
    >
      <span
        style={{
          flex: 1,
          height: 12,
          borderRadius: 2,
          background: gradient
            ? `linear-gradient(to right, ${color}, ${color}44)`
            : color,
        }}
      />
    </button>
  );
}

function ColorScaleSwatch({
  top,
  mid,
  bottom,
  type,
  title,
  onClick,
}: {
  top: string;
  mid: string;
  bottom: string;
  type: "2-color" | "3-color";
  title: string;
  onClick: () => void;
}) {
  const gradient =
    type === "3-color"
      ? `linear-gradient(to bottom, ${top}, ${mid}, ${bottom})`
      : `linear-gradient(to bottom, ${top}, ${bottom})`;
  return (
    <button
      type="button"
      title={title}
      onClick={onClick}
      style={{
        height: 32,
        width: "100%",
        background: gradient,
        border: "1px solid rgba(13,13,13,0.12)",
        borderRadius: 4,
        cursor: "pointer",
      }}
      onMouseOver={(e) => (e.currentTarget.style.borderColor = "#20804E")}
      onMouseOut={(e) => (e.currentTarget.style.borderColor = "rgba(13,13,13,0.12)")}
    />
  );
}

/** Map preset hex back to the DATA_BAR_COLORS key the engine recognises. */
function paletteToColorId(color: string): string {
  const map: Record<string, string> = {
    "#1e8bcd": "blue",
    "#107c10": "green",
    "#d13438": "red",
    "#ff8c00": "orange",
    "#83beec": "light-blue",
    "#881798": "purple",
  };
  return map[color] ?? "blue";
}

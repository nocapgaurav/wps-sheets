"use client";

/**
 * Drop-zone cell + supporting widgets used inside the WPS Fields tab.
 * Extracted from PivotFieldsTab.tsx to keep every file under the 800-line cap.
 *
 * Public surface:
 *   - <ZoneCell />          : full Filter/Column/Row/Value cell
 *   - <ZoneAddDropdown />   : the + button popover listing source fields
 *   - <FieldChip />         : single chip rendered in a zone body
 *   - <ZonePlaceholder />   : empty-state illustration + caption
 */

import { useEffect, useRef } from "react";
import { PANEL, ZONE_LABELS } from "./pivotPanelTokens";
import { IconPlus, IconGrip } from "./pivotPanelIcons";
import type { PivotField } from "@/sheets/pivot/types";
import type { ZoneKey } from "./pivotPanelTypes";

export type PlaceholderKind = "page_field" | "col_field" | "row_field" | "data_field";

export interface ZoneCellProps {
  zone: ZoneKey;
  icon: React.ReactNode;
  fields: PivotField[];
  isOver: boolean;
  /** Pointer-based drag: start dragging an existing chip out of this zone. */
  onChipPointerDown: (f: PivotField) => (e: React.PointerEvent) => void;
  /** Called with `field.instanceId` when set, otherwise `field.name`. */
  onRemove: (instanceIdOrName: string) => void;
  onAddClick: () => void;
  addOpen: boolean;
  onAddClose: () => void;
  sourceFields: PivotField[];
  onAddPick: (f: PivotField) => void;
  onChipContextMenu: (e: React.MouseEvent, field: PivotField, index: number) => void;
  /** Fires when the chip's caret is clicked — caller opens the dropdown popover. */
  onChipCaretClick?: (rect: DOMRect, field: PivotField, index: number) => void;
  /** Fires when the chip's "⋯" kebab is clicked — caller opens the move/remove menu. */
  onChipMenuClick?: (rect: DOMRect, field: PivotField, index: number) => void;
  placeholderImg: PlaceholderKind;
  placeholderText: string;
}

export function ZoneCell(props: ZoneCellProps) {
  const {
    zone,
    icon,
    fields,
    isOver,
    onChipPointerDown,
    onAddClick,
    addOpen,
    onAddClose,
    sourceFields,
    onAddPick,
    onChipContextMenu,
    placeholderText,
  } = props;
  return (
    <div style={{ display: "flex", flexDirection: "column" }}>
      <div
        style={{
          display: "flex",
          alignItems: "center",
          marginBottom: 4,
          paddingLeft: 8,
          height: 28,
          background: PANEL.panelBg,
          zIndex: 2,
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 6, flex: 1 }}>
          {icon}
          <span style={{ fontSize: 14, fontWeight: 600, color: PANEL.text }}>
            {ZONE_LABELS[zone]}
          </span>
        </div>
        <div style={{ position: "relative" }}>
          <button
            type="button"
            onClick={onAddClick}
            title={`Add field to ${ZONE_LABELS[zone]}`}
            style={{
              width: 26,
              height: 26,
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
            <IconPlus size={14} />
          </button>
          {addOpen && (
            <ZoneAddDropdown
              sourceFields={sourceFields}
              selectedNames={new Set(fields.map((f) => f.name))}
              onPick={onAddPick}
              onClose={onAddClose}
            />
          )}
        </div>
      </div>
      <div
        data-pivot-zone={zone}
        style={{
          minHeight: 136,
          padding: "4px 8px",
          background: isOver ? "#e8f5ed" : PANEL.white,
          border: `1px solid ${isOver ? PANEL.green : PANEL.border}`,
          borderRadius: 8,
          display: "flex",
          flexDirection: "column",
          gap: 4,
          overflowY: "auto",
        }}
      >
        {fields.length === 0 ? (
          <ZonePlaceholder text={placeholderText} kind={props.placeholderImg} />
        ) : (
          fields.map((f, i) => (
            <FieldChip
              key={`${f.name}:${i}`}
              zone={zone}
              field={f}
              onPointerDown={onChipPointerDown(f)}
              onContextMenu={(e) => onChipContextMenu(e, f, i)}
              onCaretClick={(rect) => props.onChipCaretClick?.(rect, f, i)}
              onMenuClick={
                props.onChipMenuClick ? (rect) => props.onChipMenuClick?.(rect, f, i) : undefined
              }
            />
          ))
        )}
      </div>
    </div>
  );
}

export function FieldChip({
  zone,
  field,
  onPointerDown,
  onContextMenu,
  onCaretClick,
  onMenuClick,
}: {
  zone: ZoneKey;
  field: PivotField;
  onPointerDown: (e: React.PointerEvent) => void;
  onContextMenu: (e: React.MouseEvent) => void;
  onCaretClick?: (rect: DOMRect) => void;
  /** "⋯" kebab → opens the move/remove/sort/summarize context menu (WPS parity). */
  onMenuClick?: (rect: DOMRect) => void;
}) {
  const display =
    zone === "values" && field.sumtype ? `${cap(field.sumtype)} of ${field.name}` : field.name;
  // Filter chip badge — "(All)" when no filter applied (undefined), "(None)"
  // when explicitly cleared to empty, "(Multiple)" when specific values picked.
  const filterBadge =
    zone === "filters"
      ? field.selectedValues === undefined
        ? "(All)"
        : field.selectedValues.length === 0
          ? "(None)"
          : "(Multiple)"
      : null;
  // WPS parity: the chip is grip + name + "⋯" kebab only — no caret arrow and
  // no X. Field removal / sort / summarize / show-as all live in the ⋯ menu.
  return (
    <div
      onPointerDown={onPointerDown}
      onContextMenu={onContextMenu}
      style={{
        display: "flex",
        alignItems: "center",
        gap: 6,
        padding: "4px 6px 4px 6px",
        background: PANEL.white,
        border: `1px solid ${PANEL.border}`,
        borderRadius: 4,
        fontSize: 12,
        cursor: "grab",
        touchAction: "none",
      }}
    >
      <span style={{ display: "inline-flex", color: PANEL.iconSubtle, flexShrink: 0 }}>
        <IconGrip size={12} />
      </span>
      <span style={{ flex: 1, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
        {display}
      </span>
      {filterBadge && (
        <button
          type="button"
          title="Edit report filter"
          onClick={(e) => {
            e.stopPropagation();
            onCaretClick?.((e.currentTarget as HTMLElement).getBoundingClientRect());
          }}
          style={{
            fontSize: 11,
            color: PANEL.textSubtle,
            background: "transparent",
            cursor: "pointer",
            padding: "0 2px",
          }}
        >
          {filterBadge}
        </button>
      )}
      {onMenuClick && (
        <button
          type="button"
          title="More options"
          onClick={(e) => {
            e.stopPropagation();
            onMenuClick((e.currentTarget as HTMLElement).getBoundingClientRect());
          }}
          style={{
            width: 16,
            height: 16,
            display: "inline-flex",
            alignItems: "center",
            justifyContent: "center",
            background: "transparent",
            cursor: "pointer",
            color: PANEL.iconSubtle,
            flexShrink: 0,
          }}
        >
          <svg width="12" height="4" viewBox="0 0 12 4" fill="currentColor" aria-hidden>
            <circle cx="2" cy="2" r="1.4" />
            <circle cx="6" cy="2" r="1.4" />
            <circle cx="10" cy="2" r="1.4" />
          </svg>
        </button>
      )}
    </div>
  );
}

function cap(s: string): string {
  if (!s) return s;
  return s.charAt(0).toUpperCase() + s.slice(1).toLowerCase();
}

export function ZonePlaceholder({ text, kind }: { text: string; kind: PlaceholderKind }) {
  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        height: "100%",
        flex: 1,
        pointerEvents: "none",
      }}
    >
      <PlaceholderIcon kind={kind} />
      <div
        style={{
          marginTop: 8,
          fontSize: 12,
          color: PANEL.textMuted,
          lineHeight: "16px",
          textAlign: "center",
          maxWidth: 130,
        }}
      >
        {text}
      </div>
    </div>
  );
}

function PlaceholderIcon({ kind }: { kind: PlaceholderKind }) {
  const stroke = "#bdc1c6";
  if (kind === "page_field") {
    return (
      <svg width="32" height="32" viewBox="0 0 32 32" fill="none">
        <rect x="4" y="6" width="24" height="20" rx="2" stroke={stroke} strokeWidth="1.4" />
        <path d="M9 12h14M9 16h14M9 20h10" stroke={stroke} strokeWidth="1.4" strokeLinecap="round" />
      </svg>
    );
  }
  if (kind === "col_field") {
    return (
      <svg width="32" height="32" viewBox="0 0 32 32" fill="none">
        <rect x="6" y="4" width="20" height="24" rx="1.5" stroke={stroke} strokeWidth="1.4" />
        <path d="M12 4v24M20 4v24" stroke={stroke} strokeWidth="1.4" />
      </svg>
    );
  }
  if (kind === "row_field") {
    return (
      <svg width="32" height="32" viewBox="0 0 32 32" fill="none">
        <rect x="4" y="6" width="24" height="20" rx="1.5" stroke={stroke} strokeWidth="1.4" />
        <path d="M4 12h24M4 18h24M4 24h24" stroke={stroke} strokeWidth="1.4" />
      </svg>
    );
  }
  return (
    <svg width="32" height="32" viewBox="0 0 32 32" fill="none">
      <path
        d="M9 6h14L15 16l8 10H9"
        stroke={stroke}
        strokeWidth="1.6"
        strokeLinejoin="round"
        strokeLinecap="round"
        fill="none"
      />
    </svg>
  );
}

export function ZoneAddDropdown({
  sourceFields,
  selectedNames,
  onPick,
  onClose,
}: {
  sourceFields: PivotField[];
  /** Names already placed in THIS zone — rendered with a checkmark. */
  selectedNames?: Set<string>;
  onPick: (f: PivotField) => void;
  onClose: () => void;
}) {
  const ref = useRef<HTMLDivElement | null>(null);
  useEffect(() => {
    const onDown = (e: MouseEvent) => {
      if (!ref.current?.contains(e.target as Node)) onClose();
    };
    // Defer one frame so the + button's onClick doesn't insta-close us.
    const t = setTimeout(() => document.addEventListener("mousedown", onDown), 0);
    return () => {
      clearTimeout(t);
      document.removeEventListener("mousedown", onDown);
    };
  }, [onClose]);

  return (
    <div
      ref={ref}
      role="menu"
      style={{
        position: "absolute",
        right: 0,
        top: 28,
        width: 160,
        background: PANEL.white,
        border: `1px solid ${PANEL.border}`,
        borderRadius: 6,
        boxShadow: "0 6px 24px rgba(0,0,0,0.16)",
        padding: "4px 0",
        zIndex: 100,
        fontSize: 13,
        maxHeight: 280,
        overflowY: "auto",
      }}
    >
      {sourceFields.length === 0 && (
        <div style={{ padding: "6px 10px", color: PANEL.textMuted }}>No fields</div>
      )}
      {sourceFields.map((f) => {
        const checked = selectedNames?.has(f.name) ?? false;
        return (
          <button
            key={`${f.name}:${f.index}`}
            type="button"
            role="menuitemcheckbox"
            aria-checked={checked}
            onClick={() => onPick(f)}
            style={{
              display: "flex",
              alignItems: "center",
              gap: 8,
              width: "100%",
              textAlign: "left",
              padding: "6px 12px",
              border: "none",
              background: "transparent",
              color: PANEL.text,
              cursor: "pointer",
              fontSize: 13,
            }}
            onMouseEnter={(e) => (e.currentTarget.style.background = "#f3f4f6")}
            onMouseLeave={(e) => (e.currentTarget.style.background = "transparent")}
          >
            <span style={{ width: 14, display: "inline-flex", justifyContent: "center", color: "#1768d0" }}>
              {checked && (
                <svg width="12" height="12" viewBox="0 0 12 12" fill="none" aria-hidden>
                  <path d="M2.5 6.5L5 9L9.5 3.5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              )}
            </span>
            <span style={{ flex: 1, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
              {f.name}
            </span>
          </button>
        );
      })}
    </div>
  );
}

"use client";

/**
 * DataMoreDropdown — WPS Sheets Data ribbon "More" pill flyout.
 *
 *   154×226 white popover anchored to the "..." More pill.
 *   Six rows:
 *     1. Text to Number
 *     2. Text to Columns
 *     3. Smart Fill
 *     4. Group        (chevron → submenu)
 *     5. Split Sheet
 *     6. Merge Sheets (chevron → submenu)
 *
 *   Group submenu: Group Row [n] / Ungroup Row [n] / Group Column [c] / Ungroup Column [c]
 *     (Ungroup variants are disabled visually when nothing is grouped at the
 *     anchor cell — for now we always render them disabled until backend
 *     grouping is in place.)
 *   Merge Sheets submenu: Merge Sheets / Re-merge.
 *
 * Pattern lifted from ConditionalFormatDropdown.tsx and DuplicatesDropdown.tsx
 * for portal-render, outside-click + Escape close, anchor-rect positioning.
 */

import { forwardRef, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";

export type DataMoreAction =
  | { kind: "textToNumber" }
  | { kind: "textToColumns" }
  | { kind: "smartFill" }
  | { kind: "splitSheet" }
  | { kind: "group"; axis: "row" | "col"; op: "group" | "ungroup" }
  | { kind: "mergeSheets"; op: "merge" | "remerge" };

interface DataMoreDropdownProps {
  open: boolean;
  anchorRect: DOMRect | null;
  onClose: () => void;
  onDispatch: (action: DataMoreAction) => void;
  /** Current row number for the [n] label in Group submenu. */
  rowLabel?: string;
  /** Current column letter for the [A] label in Group submenu. */
  colLabel?: string;
}

const MENU_W = 154;
const SUB_GROUP_W = 230;
const SUB_MERGE_W = 154;

export function DataMoreDropdown({
  open,
  anchorRect,
  onClose,
  onDispatch,
  rowLabel = "1",
  colLabel = "A",
}: DataMoreDropdownProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const [openSub, setOpenSub] = useState<"group" | "merge" | null>(null);
  const [subTop, setSubTop] = useState(0);
  const groupRowRef = useRef<HTMLDivElement>(null);
  const mergeRowRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) setOpenSub(null);
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) {
        const inSub = (e.target as HTMLElement | null)?.closest?.("[data-more-sub]");
        if (!inSub) onClose();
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

  const right = window.innerWidth - anchorRect.right;
  const top = anchorRect.bottom + 4;

  const openMergeSub = () => {
    if (mergeRowRef.current) {
      setSubTop(mergeRowRef.current.getBoundingClientRect().top);
    }
    setOpenSub("merge");
  };

  // Submenu is anchored to the LEFT of the main menu (matches WPS reference).
  const subRight = window.innerWidth - (anchorRect.right - MENU_W);

  const dispatch = (a: DataMoreAction) => {
    onDispatch(a);
    onClose();
  };

  const content = (
    <>
      <div
        ref={rootRef}
        role="menu"
        style={{
          position: "fixed",
          right,
          top,
          width: MENU_W,
          zIndex: 1000,
          background: "#ffffff",
          border: "1px solid rgba(13,13,13,0.12)",
          borderRadius: 8,
          boxShadow: "0 12px 32px rgba(13,13,13,0.08)",
          padding: 4,
          color: "#0d0d0d",
          fontSize: 13,
          lineHeight: "22px",
          userSelect: "none",
        }}
        onMouseDown={(e) => e.stopPropagation()}
      >
        <Row
          icon={<TextToNumberIcon />}
          label="Text to Number"
          onMouseEnter={() => setOpenSub(null)}
          onClick={() => dispatch({ kind: "textToNumber" })}
        />
        <Row
          icon={<TextToColumnsIcon />}
          label="Text to Columns"
          disabled
          title="Text to Columns is not available"
          onMouseEnter={() => setOpenSub(null)}
        />
        <Row
          icon={<SmartFillIcon />}
          label="Smart Fill"
          disabled
          title="Smart Fill is not available"
          onMouseEnter={() => setOpenSub(null)}
        />
        <Row
          ref={groupRowRef}
          icon={<GroupIcon />}
          label="Group"
          hasChevron
          // Disabled placeholder — row/column grouping has no backend yet, and
          // the rl_excel reference also ships Group/Ungroup disabled.
          disabled
        />
        <Row
          icon={<SplitSheetIcon />}
          label="Split Sheet"
          disabled
          title="Split Sheet is not available"
          onMouseEnter={() => setOpenSub(null)}
        />
        <Row
          ref={mergeRowRef}
          icon={<MergeSheetsIcon />}
          label="Merge Sheets"
          active={openSub === "merge"}
          hasChevron
          disabled
          title="Merge Sheets is not available"
          onMouseEnter={openMergeSub}
          onClick={openMergeSub}
        />
      </div>

      {openSub === "group" && (
        <div
          data-more-sub
          role="menu"
          style={{
            position: "fixed",
            right: subRight,
            top: subTop,
            width: SUB_GROUP_W,
            zIndex: 1001,
            background: "#ffffff",
            border: "1px solid rgba(13,13,13,0.12)",
            borderRadius: 8,
            boxShadow: "0 12px 32px rgba(13,13,13,0.08)",
            padding: 4,
            color: "#0d0d0d",
            fontSize: 13,
            lineHeight: "22px",
            userSelect: "none",
          }}
          onMouseDown={(e) => e.stopPropagation()}
        >
          <ShortcutRow
            label={`Group Row [${rowLabel}]`}
            shortcut="⇧⌥→"
            onClick={() => dispatch({ kind: "group", axis: "row", op: "group" })}
          />
          <ShortcutRow
            label={`Ungroup Row [${rowLabel}]`}
            shortcut="⇧⌥←"
            disabled
            onClick={() => dispatch({ kind: "group", axis: "row", op: "ungroup" })}
          />
          <SubDivider />
          <ShortcutRow
            label={`Group Column [${colLabel}]`}
            shortcut="⇧⌥→"
            onClick={() => dispatch({ kind: "group", axis: "col", op: "group" })}
          />
          <ShortcutRow
            label={`Ungroup Column [${colLabel}]`}
            shortcut="⇧⌥←"
            disabled
            onClick={() => dispatch({ kind: "group", axis: "col", op: "ungroup" })}
          />
        </div>
      )}

      {openSub === "merge" && (
        <div
          data-more-sub
          role="menu"
          style={{
            position: "fixed",
            right: subRight,
            top: subTop,
            width: SUB_MERGE_W,
            zIndex: 1001,
            background: "#ffffff",
            border: "1px solid rgba(13,13,13,0.12)",
            borderRadius: 8,
            boxShadow: "0 12px 32px rgba(13,13,13,0.08)",
            padding: 4,
            color: "#0d0d0d",
            fontSize: 13,
            lineHeight: "22px",
            userSelect: "none",
          }}
          onMouseDown={(e) => e.stopPropagation()}
        >
          <PlainRow label="Merge Sheets" onClick={() => dispatch({ kind: "mergeSheets", op: "merge" })} />
          <PlainRow label="Re-merge" onClick={() => dispatch({ kind: "mergeSheets", op: "remerge" })} />
        </div>
      )}
    </>
  );

  return createPortal(content, document.body);
}

interface RowProps {
  icon: React.ReactNode;
  label: string;
  active?: boolean;
  hasChevron?: boolean;
  /** Visually disabled placeholder — greyed, no hover/open/click (matches the
   *  rl_excel reference, where Group/Ungroup are disabled until grouping lands).
   *  Combined with `title`, also renders a not-allowed cursor + tooltip. */
  disabled?: boolean;
  /** Tooltip text shown on hover (also used as accessible label). */
  title?: string;
  onMouseEnter?: () => void;
  onClick?: () => void;
}

const Row = forwardRef<HTMLDivElement, RowProps>(function Row(
  { icon, label, active, hasChevron, disabled, title, onMouseEnter, onClick },
  ref,
) {
  const color = disabled ? "rgba(13,13,13,0.35)" : undefined;
  return (
    <div
      ref={ref}
      role="menuitem"
      aria-disabled={disabled || undefined}
      title={title}
      onMouseEnter={disabled ? undefined : onMouseEnter}
      onClick={disabled ? undefined : onClick}
      style={{
        display: "flex",
        alignItems: "center",
        padding: "5px 8px",
        height: 32,
        marginBottom: 4,
        background: active ? "rgba(13,13,13,0.06)" : "transparent",
        borderRadius: 4,
        cursor: disabled ? "not-allowed" : "pointer",
        color: disabled ? "rgba(13,13,13,0.35)" : color,
        opacity: disabled ? 0.55 : 1,
      }}
      onMouseOver={(e) => {
        if (!active && !disabled)
          (e.currentTarget as HTMLDivElement).style.background = "rgba(13,13,13,0.06)";
      }}
      onMouseOut={(e) => {
        if (!active && !disabled)
          (e.currentTarget as HTMLDivElement).style.background = "transparent";
      }}
    >
      <span style={{ display: "inline-flex", marginRight: 8, opacity: disabled ? 0.4 : 1 }}>{icon}</span>
      <span style={{ flex: 1, overflow: "hidden", whiteSpace: "nowrap", textOverflow: "ellipsis" }}>
        {label}
      </span>
      {hasChevron && <ChevronRight />}
    </div>
  );
});

function ShortcutRow({
  label,
  shortcut,
  disabled,
  onClick,
}: {
  label: string;
  shortcut: string;
  disabled?: boolean;
  onClick?: () => void;
}) {
  const color = disabled ? "rgba(13,13,13,0.35)" : "#0d0d0d";
  return (
    <div
      role="menuitem"
      onClick={disabled ? undefined : onClick}
      style={{
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        padding: "5px 12px",
        height: 32,
        borderRadius: 4,
        cursor: disabled ? "default" : "pointer",
        color,
      }}
      onMouseOver={(e) => {
        if (!disabled) (e.currentTarget as HTMLDivElement).style.background = "rgba(13,13,13,0.06)";
      }}
      onMouseOut={(e) => {
        if (!disabled) (e.currentTarget as HTMLDivElement).style.background = "transparent";
      }}
    >
      <span>{label}</span>
      <span style={{ fontSize: 12, color: disabled ? "rgba(13,13,13,0.30)" : "rgba(13,13,13,0.55)" }}>
        {shortcut}
      </span>
    </div>
  );
}

function PlainRow({ label, onClick }: { label: string; onClick?: () => void }) {
  return (
    <div
      role="menuitem"
      onClick={onClick}
      style={{
        display: "flex",
        alignItems: "center",
        padding: "5px 12px",
        height: 32,
        borderRadius: 4,
        cursor: "pointer",
      }}
      onMouseOver={(e) => ((e.currentTarget as HTMLDivElement).style.background = "rgba(13,13,13,0.06)")}
      onMouseOut={(e) => ((e.currentTarget as HTMLDivElement).style.background = "transparent")}
    >
      {label}
    </div>
  );
}

function SubDivider() {
  return <div style={{ height: 1, margin: "4px 8px", background: "rgba(13,13,13,0.08)" }} />;
}

function ChevronRight() {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
      <path
        d="M6.5 4L10 8L6.5 12"
        stroke="#757575"
        strokeWidth="1.2"
        strokeLinecap="round"
        strokeLinejoin="round"
        fill="none"
      />
    </svg>
  );
}

function TextToNumberIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
      <g stroke="#333" strokeWidth="1.2" fill="none" strokeLinecap="round" strokeLinejoin="round">
        <path d="M1.5 1.5H7.5M4.5 1.5L3.5 7.5M3.5 7.5H1.5M3.5 7.5H6.5M8.5 7.5H6.5M6.5 7.5V4.5H2.5" />
      </g>
      <g stroke="#2661BF" strokeWidth="1.2" fill="none" strokeLinecap="round" strokeLinejoin="round">
        <path d="M4.5 10.5L6.5 12.5L4.5 14.5" />
        <path d="M1.5 10.5C1.5 11.6 2.4 12.5 3.5 12.5H6" />
        <path d="M14.5 8.5H10.5V11.5C10.65 11.35 11.49 10.5 12.5 10.5C13.6 10.5 14.5 11.4 14.5 12.5C14.5 13.6 13.6 14.5 12.5 14.5C11 14.5 10.5 13.5 10.5 13.5" />
      </g>
    </svg>
  );
}

function TextToColumnsIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
      <g stroke="#20804E" strokeWidth="1" fill="none" strokeLinecap="round" strokeLinejoin="round">
        <path d="M13 11.5H2C1.72 11.5 1.5 11.72 1.5 12V14C1.5 14.28 1.72 14.5 2 14.5H13C13.28 14.5 13.5 14.28 13.5 14V12C13.5 11.72 13.28 11.5 13 11.5Z" />
        <path d="M5.5 11.5V14.5M9.5 11.5V14.5" />
      </g>
      <g stroke="#333" strokeWidth="1" fill="none" strokeLinecap="round" strokeLinejoin="round">
        <path d="M1.5 1.5H3.5M6.5 1.5H8.5M11.5 1.5H13.5" />
        <path d="M1.5 4.5H3.5M6.5 4.5H8.5M11.5 4.5H13.5" />
        <path d="M7.5 6.5V8.5M5.5 7.5L7.5 9.5L9.5 7.5" />
      </g>
    </svg>
  );
}

function SmartFillIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
      <path
        d="M13.08 6.5H10.08C9.85 6.5 9.66 6.65 9.6 6.86L8.62 10.11C8.56 10.31 8.7 10.5 8.9 10.5H10.5L10 14.47L14.48 9.5H12.5L13.37 6.89C13.43 6.7 13.29 6.5 13.08 6.5Z"
        stroke="#2661BF"
        strokeWidth="1"
        fill="none"
        strokeLinejoin="round"
      />
      <g stroke="#333" strokeWidth="1" fill="none" strokeLinejoin="round">
        <path d="M1.5 5.5H8M5.5 1.5V14.5" />
        <path d="M8 14.5H2C1.72 14.5 1.5 14.28 1.5 14V2C1.5 1.72 1.72 1.5 2 1.5H14C14.28 1.5 14.5 1.72 14.5 2V5" />
      </g>
    </svg>
  );
}

function GroupIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
      <g stroke="#333" strokeWidth="1" fill="none" strokeLinejoin="round" strokeLinecap="round">
        <rect x="1.5" y="1.5" width="13" height="5" rx="0.5" />
        <rect x="1.5" y="8.5" width="13" height="5" rx="0.5" />
      </g>
    </svg>
  );
}

function SplitSheetIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
      <g stroke="#20804E" strokeWidth="1" fill="none" strokeLinejoin="round" strokeLinecap="round">
        <path d="M3.5 7.5H7.5M5 5.5L3 7.5L5 9.5" />
        <path d="M11.5 7.5H7.5M10 5.5L12 7.5L10 9.5" />
      </g>
      <g stroke="#333" strokeWidth="1" fill="none" strokeLinejoin="round">
        <path d="M6 1.5H2C1.72 1.5 1.5 1.72 1.5 2V13C1.5 13.28 1.72 13.5 2 13.5H6" />
        <path d="M9 1.5H13C13.28 1.5 13.5 1.72 13.5 2V13C13.5 13.28 13.28 13.5 13 13.5H9" />
        <path d="M7.5 1V3M7.5 4V6M7.5 9V11M7.5 12V14" />
      </g>
    </svg>
  );
}

function MergeSheetsIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
      <g stroke="#20804E" strokeWidth="1" fill="none" strokeLinejoin="round" strokeLinecap="round">
        <path d="M5 7.5H1.5M3.5 5.5L5.5 7.5L3.5 9.5" />
        <path d="M10 7.5H13.5M11.5 5.5L9.5 7.5L11.5 9.5" />
      </g>
      <g stroke="#333" strokeWidth="1" fill="none" strokeLinejoin="round">
        <rect x="1.5" y="1.5" width="12" height="12" rx="0.5" />
        <path d="M7.5 1.5V4M7.5 5V7M7.5 8V10M7.5 11V13.5" />
      </g>
    </svg>
  );
}

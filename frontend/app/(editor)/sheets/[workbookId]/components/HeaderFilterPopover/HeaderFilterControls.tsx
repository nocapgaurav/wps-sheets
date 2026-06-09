"use client";

/**
 * Presentational controls for the header filter popover's search section —
 * extracted from HeaderFilterPopover to keep that file under the 800-line cap.
 *
 * Icons are 1:1 traces of the WPS reference capture (the search-table glyph,
 * sort arrows, and the filter-settings gear). The SearchMethodMenu is the
 * dropdown anchored to the search-table button.
 */

import { createPortal } from "react-dom";
import { SEARCH_MODE_OPTIONS, type SearchMode } from "./filterPredicates";

// ── Icons ────────────────────────────────────────────────────────────────────

export function SearchTableIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
      <g stroke="#333333" strokeWidth="1" fill="none">
        <path
          d="M14.5 8V2C14.5 1.72386 14.2761 1.5 14 1.5H2C1.72386 1.5 1.5 1.72386 1.5 2V14C1.5 14.2761 1.72386 14.5 2 14.5H8"
          strokeLinejoin="round"
        />
        <path d="M1.5 4.5H14.5" strokeLinejoin="round" />
      </g>
      <g stroke="#2661BF" strokeWidth="1" fill="none">
        <path
          d="M12.5 9.5C12.5 11.1569 11.1569 12.5 9.5 12.5C7.84315 12.5 6.5 11.1569 6.5 9.5C6.5 7.84315 7.84315 6.5 9.5 6.5C11.1569 6.5 12.5 7.84315 12.5 9.5Z"
          strokeLinejoin="round"
        />
        <path d="M12 12.0001L14.5 14.5" strokeLinecap="round" strokeLinejoin="round" />
      </g>
    </svg>
  );
}

export function ChevronIcon({ open }: { open: boolean }) {
  return (
    <svg
      width="12"
      height="12"
      viewBox="0 0 16 16"
      fill="none"
      style={{ transform: open ? "rotate(180deg)" : "none", transition: "transform .12s" }}
    >
      <path
        d="M12 6.5L8.00718 10H7.99262L4 6.5"
        stroke="#757575"
        strokeWidth="1.2"
        strokeLinecap="round"
        strokeLinejoin="round"
        fill="none"
      />
    </svg>
  );
}

function SortArrow({ up }: { up: boolean }) {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" strokeWidth="1.5">
      <path
        d={
          up
            ? "M8.00045 13.625V2.375M8.00045 2.375L5.1875 5.15695M8.00045 2.375L10.8134 5.15695"
            : "M8.00045 2V13.25M8.00045 13.25L5.1875 10.4681M8.00045 13.25L10.8134 10.4681"
        }
        stroke="#333333"
        strokeLinecap="round"
        strokeLinejoin="miter"
        fill="none"
        vectorEffect="non-scaling-stroke"
      />
    </svg>
  );
}

export function SettingsListIcon() {
  return (
    // pointer-events:none so all hover/click events skip the SVG and land on
    // the parent button — guarantees the button's `cursor: not-allowed` paints
    // uniformly across the icon area (without it, hovering between the SVG's
    // 1px strokes can show the cursor of an ancestor instead).
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" style={{ pointerEvents: "none" }}>
      {/* Hardcoded grey stroke (#646a73) — same shade as the Name / Count
          labels — so the icon renders visibly regardless of any inherited
          :disabled UA color override on the parent button. */}
      <g stroke="#646a73" strokeWidth="1" fill="none">
        <path
          d="M10.4495 6.5H11.5615L12.0341 7.68259L12.4736 7.95297L13.7558 7.76807L14.3118 8.73195L13.4651 9.80887C13.4749 9.93686 13.4755 10.0654 13.467 10.1935L14.3118 11.2681L13.7558 12.2319L12.5043 12.0515C12.3553 12.17 12.193 12.2713 12.0201 12.3524L11.5615 13.5H10.4495L9.99096 12.3525C9.81802 12.2713 9.6557 12.17 9.50675 12.0515L8.25521 12.232L7.69924 11.2681L8.54401 10.1935C8.53556 10.0664 8.5362 9.93571 8.54586 9.8089L7.69922 8.73196L8.2552 7.76808L9.53736 7.95298L9.97691 7.68261L10.4495 6.5Z"
          strokeLinejoin="round"
        />
        <path
          d="M11.5 10C11.5 10.2761 11.2761 10.5 11 10.5C10.7239 10.5 10.5 10.2761 10.5 10C10.5 9.72386 10.7239 9.5 11 9.5C11.2761 9.5 11.5 9.72386 11.5 10Z"
          strokeLinejoin="round"
        />
        <path d="M1.5 2.5H14.5" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M1.5 7.5H5.5" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M1.5 12.5H5.5" strokeLinecap="round" strokeLinejoin="round" />
      </g>
    </svg>
  );
}

function CheckMark({ muted }: { muted?: boolean }) {
  return (
    <svg width="14" height="14" viewBox="0 0 16 16" fill="none">
      <path
        d="M3.5 8.5l3 3 6-7"
        stroke={muted ? "#bcc0c7" : "#1768d0"}
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

// ── Search-method dropdown (anchored to the search-table button) ──────────────

export function SearchMethodMenu({
  anchorRect,
  mode,
  onClose,
  onSelectMode,
}: {
  anchorRect: DOMRect | null;
  mode: SearchMode;
  onClose: () => void;
  onSelectMode: (m: SearchMode) => void;
}) {
  if (typeof document === "undefined" || !anchorRect) return null;
  const W = 350;
  const vw = typeof window !== "undefined" ? window.innerWidth : 1280;
  // Portal to body — the search card uses overflow:hidden, which would clip
  // this 350px menu inside the ~326px card. Clamp to the viewport right edge.
  const left = Math.min(anchorRect.left, vw - W - 8);
  return createPortal(
    <>
      <div data-search-method-menu onClick={onClose} style={{ position: "fixed", inset: 0, zIndex: 100001 }} />
      <div
        data-search-method-menu
        style={{
          position: "fixed",
          top: anchorRect.bottom + 4,
          left,
          zIndex: 100002,
          width: W,
          background: "#fff",
          border: "1px solid #e5e6eb",
          borderRadius: 8,
          boxShadow: "0 8px 28px rgba(0,0,0,0.16)",
          padding: 6,
        }}
      >
        {SEARCH_MODE_OPTIONS.map((o) => (
          <MenuRow key={o.mode} label={o.label} checked={mode === o.mode} onClick={() => onSelectMode(o.mode)} />
        ))}
        <div style={{ height: 1, background: "#f0f0f0", margin: "6px 8px" }} />
        {/* Pinyin search is a WPS-only feature (not in Excel) and is meaningless
            for non-Chinese data — shown for parity but disabled. */}
        <MenuRow label="Enable Pinyin Search" checked disabled onClick={() => {}} />
        <MenuRow label="Disable Pinyin Search" checked={false} disabled onClick={() => {}} />
      </div>
    </>,
    document.body,
  );
}

function MenuRow({
  label,
  checked,
  onClick,
  disabled,
}: {
  label: string;
  checked: boolean;
  onClick: () => void;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={disabled ? undefined : onClick}
      title={disabled ? "Not available" : undefined}
      style={{
        display: "flex",
        alignItems: "center",
        gap: 8,
        width: "100%",
        height: 34,
        padding: "0 10px",
        background: "transparent",
        border: "none",
        borderRadius: 6,
        fontSize: 13,
        color: disabled ? "#bcc0c7" : "#1f2329",
        textAlign: "left",
        cursor: disabled ? "not-allowed" : "pointer",
        whiteSpace: "nowrap",
      }}
      onMouseOver={(e) => {
        if (!disabled) (e.currentTarget as HTMLButtonElement).style.background = "#f3f4f6";
      }}
      onMouseOut={(e) => ((e.currentTarget as HTMLButtonElement).style.background = "transparent")}
    >
      <span style={{ width: 16, display: "inline-flex", justifyContent: "center", flexShrink: 0 }}>
        {checked && <CheckMark muted={disabled} />}
      </span>
      <span style={{ flex: 1, overflow: "hidden", textOverflow: "ellipsis" }}>{label}</span>
    </button>
  );
}

// ── Empty state (no matched data) ─────────────────────────────────────────────

export function EmptyState({ onTrySearch }: { onTrySearch: () => void }) {
  return (
    <div
      style={{
        flex: 1,
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        padding: "0 24px",
        gap: 10,
      }}
    >
      <svg width="56" height="56" viewBox="0 0 56 56" fill="none">
        <path
          d="M16 9h17l9 9v29a2 2 0 0 1-2 2H16a2 2 0 0 1-2-2V11a2 2 0 0 1 2-2Z"
          fill="#eceef1"
          stroke="#d6d9de"
          strokeWidth="1.5"
          strokeLinejoin="round"
        />
        <path d="M33 9v9h9" fill="#dfe2e6" stroke="#d6d9de" strokeWidth="1.5" strokeLinejoin="round" />
        <circle cx="28" cy="31" r="5.5" stroke="#b6bac1" strokeWidth="2" fill="none" />
        <path d="M32 35l3.5 3.5" stroke="#b6bac1" strokeWidth="2" strokeLinecap="round" />
      </svg>
      <div style={{ fontSize: 14, fontWeight: 500, color: "#646a73" }}>No matched data</div>
      <div style={{ fontSize: 12, color: "#8a9099", textAlign: "center", lineHeight: 1.6 }}>
        You can try clicking{" "}
        <button
          type="button"
          onClick={onTrySearch}
          style={{ border: "none", background: "transparent", padding: 0, color: "#1768d0", cursor: "pointer", fontSize: 12 }}
        >
          Search Button
        </button>{" "}
        Switch search methods to optimize search results
      </div>
    </div>
  );
}

// ── Transient toast for the "Filter visible to everyone" switch ───────────────

export function FilterToast({ message }: { message: string | null }) {
  if (!message) return null;
  return (
    <div
      style={{
        position: "fixed",
        top: 96,
        left: "50%",
        transform: "translateX(-50%)",
        zIndex: 100001,
        display: "inline-flex",
        alignItems: "center",
        gap: 10,
        padding: "9px 16px",
        background: "#EAF7EF",
        border: "1px solid #A9D9BC",
        borderRadius: 8,
        boxShadow: "0 6px 20px rgba(13,13,13,0.12)",
        fontSize: 14,
        color: "#1f2329",
        pointerEvents: "none",
        whiteSpace: "nowrap",
      }}
    >
      <span
        style={{
          display: "inline-flex",
          alignItems: "center",
          justifyContent: "center",
          width: 18,
          height: 18,
          borderRadius: "50%",
          background: "#1A9F62",
        }}
      >
        <svg width="11" height="11" viewBox="0 0 16 16" fill="none">
          <path d="M4 8.4l2.6 2.6L12 5" stroke="#fff" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </span>
      {message}
    </div>
  );
}

// ── Top action buttons + tabs + sort toggles + settings rows ──────────────────

export function TopActionBtn({
  icon,
  label,
  onClick,
  disabled,
}: {
  icon: string;
  label: string;
  onClick: () => void;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      style={{
        display: "inline-flex",
        alignItems: "center",
        justifyContent: "center",
        gap: 6,
        height: 36,
        padding: "0 10px",
        background: "#fff",
        border: "1px solid #dadce0",
        borderRadius: 6,
        fontSize: 13,
        color: disabled ? "#a0a4ab" : "#1f2329",
        cursor: disabled ? "not-allowed" : "pointer",
      }}
    >
      <span style={{ color: disabled ? "#a0a4ab" : "#1768d0", fontSize: 12, fontWeight: 600 }}>{icon}</span>
      {label}
    </button>
  );
}

export function TabBtn({
  active,
  children,
  onClick,
  disabled,
}: {
  active: boolean;
  children: React.ReactNode;
  onClick: () => void;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={disabled ? undefined : onClick}
      disabled={disabled}
      title={disabled ? "Not available" : undefined}
      style={{
        background: "transparent",
        border: "none",
        padding: "8px 0",
        fontSize: 14,
        fontWeight: active ? 600 : 400,
        color: disabled ? "#a0a4ab" : active ? "#1768d0" : "#1f2329",
        borderBottom: active ? "2px solid #1768d0" : "2px solid transparent",
        cursor: disabled ? "not-allowed" : "pointer",
        marginBottom: -1,
      }}
    >
      {children}
    </button>
  );
}

export function SortToggle({
  label,
  active,
  ascending,
  onClick,
}: {
  label: string;
  active: boolean;
  ascending: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      style={{
        display: "inline-flex",
        alignItems: "center",
        gap: 2,
        padding: "1px 4px 1px 6px",
        background: active ? "rgba(13,13,13,0.1)" : "transparent",
        border: "none",
        borderRadius: 4,
        fontSize: 13,
        color: "#0d0d0d",
        cursor: "pointer",
      }}
    >
      <span>{label}</span>
      <SortArrow up={ascending} />
    </button>
  );
}

export function SettingsItem({
  label,
  checked,
  onClick,
}: {
  label: string;
  checked: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      style={{
        display: "flex",
        alignItems: "center",
        gap: 8,
        width: "100%",
        padding: "7px 10px",
        background: "transparent",
        border: "none",
        borderRadius: 4,
        fontSize: 13,
        color: "#1f2329",
        textAlign: "left",
        cursor: "pointer",
      }}
      onMouseOver={(e) => ((e.currentTarget as HTMLButtonElement).style.background = "#f3f4f6")}
      onMouseOut={(e) => ((e.currentTarget as HTMLButtonElement).style.background = "transparent")}
    >
      <span style={{ width: 14, display: "inline-flex", justifyContent: "center", flexShrink: 0 }}>
        {checked && <CheckMark />}
      </span>
      {label}
    </button>
  );
}

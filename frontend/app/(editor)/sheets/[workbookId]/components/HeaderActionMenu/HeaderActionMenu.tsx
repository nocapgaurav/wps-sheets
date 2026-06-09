"use client";

/**
 * Column/row header context menu — opens from the ··· kebab on a header (or
 * right-click). Matches the WPS reference layout: a Copy/Cut/Paste icon row,
 * then Delete / Insert (with a count) / Width-or-Height / AutoFit / Clear /
 * Format Cells, plus the reference's not-yet-implemented entries shown disabled.
 */

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";

// Excel column-width unit conversion (Calibri 11pt: ~7 px per char + 5 px padding).
// 0 char is special-cased to 0 px on both sides so the column fully collapses
// (left + right borders superimpose) instead of leaving the 5-px padding stub.
const charToPx = (ch: number) => (ch <= 0 ? 0 : Math.round(ch * 7 + 5));
const pxToChar = (px: number) => (px < 5 ? 0 : Math.round(((px - 5) / 7) * 100) / 100);
const COL_MIN_CHAR = 0;
const COL_MAX_CHAR = 255;

// Blank / invalid insert-count draft → insert a single row/column.
const parseCount = (s: string) => {
  const n = parseInt(s, 10);
  return Number.isFinite(n) && n > 0 ? Math.min(100, n) : 1;
};

export type HeaderAction =
  | { kind: "sortAsc" }
  | { kind: "sortDesc" }
  | { kind: "filter" }
  | { kind: "cut" }
  | { kind: "copy" }
  | { kind: "paste" }
  | { kind: "clear"; what: "all" | "contents" | "formats" }
  | { kind: "resize"; size: number }
  | { kind: "autofit" }
  | { kind: "formatCells" }
  | { kind: "delete" }
  | { kind: "insert"; direction: "before" | "after"; count: number };

interface HeaderActionMenuProps {
  open: boolean;
  anchorRect: DOMRect | null;
  axis: "column" | "row" | null;
  /** Current width/height (px) of the target column/row — prefills the inline
   *  resize input so the user edits from the real value. */
  currentSize?: number;
  /** Read mode — every editing / structural action is disabled (greyed),
   *  leaving only the read-safe Copy. Mirrors WPS reading mode. */
  readOnly?: boolean;
  onClose: () => void;
  onAction: (action: HeaderAction) => void;
}

export function HeaderActionMenu({
  open,
  anchorRect,
  axis,
  currentSize,
  readOnly = false,
  onClose,
  onAction,
}: HeaderActionMenuProps) {
  const ref = useRef<HTMLDivElement>(null);
  // Insert Left/Above and Insert Right/Below each own an INDEPENDENT count so
  // editing one never mirrors into the other (WPS parity).
  // Insert-count drafts start BLANK (WPS parity) — empty parses to 1 on apply.
  const [countBefore, setCountBefore] = useState("");
  const [countAfter, setCountAfter] = useState("");
  // Inline resize editor is always visible (WPS parity) — prefilled from
  // currentSize when the menu opens.
  const [sizeDraft, setSizeDraft] = useState("");
  // "Clear" opens a side flyout (WPS parity) anchored at the Clear row's
  // right edge. null = closed; DOMRect = the row's bounding box captured on click.
  const [clearAnchor, setClearAnchor] = useState<DOMRect | null>(null);
  // Measured menu height — used to decide flip-above-vs-below and clamp the
  // menu fully inside the viewport (the item list is taller than any fixed
  // estimate, so we measure the real DOM height after layout).
  const [menuHeight, setMenuHeight] = useState(480);
  // Debounce live column-width preview so stepper/typing changes resize the
  // grid as the user interacts (not only on ✓ apply).
  const previewTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => {
    if (previewTimer.current) clearTimeout(previewTimer.current);
  }, []);

  // Measure the menu's real height once mounted/opened so positioning can flip
  // it above the anchor (and clamp it) when there isn't room below.
  useLayoutEffect(() => {
    if (open && ref.current) setMenuHeight(ref.current.scrollHeight);
  }, [open, axis, readOnly, clearAnchor]);

  useEffect(() => {
    if (open) {
      setCountBefore("");
      setCountAfter("");
      const isColAxis = axis === "column";
      if (currentSize == null) {
        setSizeDraft("");
      } else if (isColAxis) {
        setSizeDraft(String(pxToChar(currentSize)));
      } else {
        setSizeDraft(String(Math.round(currentSize)));
      }
      setClearAnchor(null);
    }
  }, [open, axis, currentSize]);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      const t = e.target as Element | null;
      // Clicks inside the main panel: keep menu open (item handlers manage close).
      if (t && ref.current?.contains(t)) return;
      // Clicks inside the Clear flyout (separate portal): keep menu open, let
      // the flyout's own logic decide whether to close itself.
      if (t && t.closest("[data-clear-flyout-root]")) return;
      onClose();
    };
    const onKey = (e: KeyboardEvent) => {
      // Keys typed into the menu's own inputs (resize / insert count) must not
      // dismiss it.
      if (ref.current?.contains(e.target as Node)) {
        if (e.key === "Escape") onClose();
        return;
      }
      // A lone modifier (Shift for Shift+click, etc.) isn't a navigation intent.
      if (e.key === "Shift" || e.key === "Control" || e.key === "Alt" || e.key === "Meta")
        return;
      // Any other key reaching the grid means the user is navigating/editing
      // cells (arrow keys move the selection) — dismiss the menu so it doesn't
      // float over the new cell (WPS parity).
      onClose();
    };
    // CAPTURE phase so a click/keystroke anywhere outside dismisses the menu even
    // when a grid/ribbon child stops propagation (matches HeaderFilterPopover).
    const t = setTimeout(() => document.addEventListener("mousedown", onDown, true), 0);
    document.addEventListener("keydown", onKey, true);
    return () => {
      clearTimeout(t);
      document.removeEventListener("mousedown", onDown, true);
      document.removeEventListener("keydown", onKey, true);
    };
  }, [open, onClose]);

  if (!open || !anchorRect || !axis || typeof document === "undefined") return null;

  const dispatch = (action: HeaderAction) => {
    onAction(action);
    onClose();
  };

  const isCol = axis === "column";
  const noun = isCol ? "Columns" : "Rows";
  const leftWord = isCol ? "Left" : "Above";
  const rightWord = isCol ? "Right" : "Below";
  const sizeLabel = isCol ? "Column Width" : "Row Height";
  const autofitLabel = isCol ? "AutoFit Column Width" : "AutoFit Row Height";

  const MENU_W = 340;
  const MARGIN = 8;
  const vw = typeof window !== "undefined" ? window.innerWidth : 1280;
  const vh = typeof window !== "undefined" ? window.innerHeight : 720;
  const clamp = (v: number, min: number, max: number) => Math.min(Math.max(v, min), max);
  const left = clamp(anchorRect.left, MARGIN, vw - MENU_W - MARGIN);

  // Never let the menu exceed the viewport — scroll its contents if it would.
  const maxHeight = vh - 2 * MARGIN;
  const h = Math.min(menuHeight, maxHeight);
  // Prefer opening below the anchor; flip above when there isn't room, and as a
  // last resort pin to the bottom edge so it can never run off-screen.
  const spaceBelow = vh - (anchorRect.bottom + 4) - MARGIN;
  let top: number;
  if (h <= spaceBelow) {
    top = anchorRect.bottom + 4;
  } else {
    const aboveTop = anchorRect.top - 4 - h;
    top = aboveTop >= MARGIN ? aboveTop : Math.max(MARGIN, vh - h - MARGIN);
  }

  return createPortal(
    <div
      ref={ref}
      role="menu"
      style={{
        position: "fixed",
        top,
        left,
        width: MENU_W,
        maxHeight,
        overflowY: "auto",
        background: "#fff",
        border: "1px solid rgba(13,13,13,0.12)",
        borderRadius: 8,
        boxShadow: "0 8px 28px rgba(0,0,0,0.18)",
        padding: "6px 0",
        zIndex: 100000,
        fontFamily: "-apple-system, system-ui, 'Segoe UI', Roboto, sans-serif",
        fontSize: 13,
      }}
    >
      {/* Copy / Cut / Paste icon row */}
      <div style={{ display: "flex", gap: 18, padding: "4px 14px 8px" }}>
        <IconAction label="Copy" onClick={() => dispatch({ kind: "copy" })}>
          <CopyGlyph />
        </IconAction>
        <IconAction label="Cut" disabled={readOnly} onClick={() => dispatch({ kind: "cut" })}>
          <CutGlyph />
        </IconAction>
        <IconAction label="Paste" disabled={readOnly} onClick={() => dispatch({ kind: "paste" })}>
          <PasteGlyph />
        </IconAction>
      </div>

      <Item label="Copy as Picture" disabled />
      <Item label="Copy as New Workbook" disabled />
      <Item label="Paste Options" icon={<PasteOptionsGlyph />} submenu disabled />
      <Divider />

      <Item
        label={`Delete ${noun}`}
        icon={<DeleteGlyph />}
        disabled={readOnly}
        onClick={() => dispatch({ kind: "delete" })}
      />
      <Item label="Hide" disabled />

      <InsertRow
        icon={<InsertGlyph isCol={isCol} dir="before" />}
        label={`Insert ${noun} ${leftWord}`}
        value={countBefore}
        setValue={setCountBefore}
        disabled={readOnly}
        onClick={() => dispatch({ kind: "insert", direction: "before", count: parseCount(countBefore) })}
      />
      <InsertRow
        icon={<InsertGlyph isCol={isCol} dir="after" />}
        label={`Insert ${noun} ${rightWord}`}
        value={countAfter}
        setValue={setCountAfter}
        disabled={readOnly}
        onClick={() => dispatch({ kind: "insert", direction: "after", count: parseCount(countAfter) })}
      />

      {readOnly ? (
        <Item label={`${sizeLabel}…`} icon={<SizeGlyph isCol={isCol} />} disabled />
      ) : (
        <ResizeRow
          icon={<SizeGlyph isCol={isCol} />}
          label={sizeLabel}
          value={sizeDraft}
          setValue={(v) => {
            setSizeDraft(v);
            if (!isCol) return;
            // Live-preview column width on the grid as the user types or steps.
            // Debounce so a burst of keystrokes only dispatches the final value.
            if (previewTimer.current) clearTimeout(previewTimer.current);
            previewTimer.current = setTimeout(() => {
              const n = parseFloat(v);
              if (!Number.isFinite(n)) return;
              const clamped = Math.min(Math.max(n, COL_MIN_CHAR), COL_MAX_CHAR);
              const rounded = Math.round(clamped * 100) / 100;
              // Use onAction (not dispatch) so the menu stays open.
              onAction({ kind: "resize", size: charToPx(rounded) });
            }, 120);
          }}
          unit={isCol ? "Char" : ""}
          min={isCol ? COL_MIN_CHAR : 1}
          max={isCol ? COL_MAX_CHAR : undefined}
          step={1}
          onApply={() => {
            const n = parseFloat(sizeDraft);
            if (!Number.isFinite(n)) {
              onClose();
              return;
            }
            if (isCol) {
              const clamped = Math.min(Math.max(n, COL_MIN_CHAR), COL_MAX_CHAR);
              // Round char to 2dp before converting so e.g. "8.4321" stores as 8.43
              const rounded = Math.round(clamped * 100) / 100;
              dispatch({ kind: "resize", size: charToPx(rounded) });
            } else if (n > 0) {
              dispatch({ kind: "resize", size: Math.round(n) });
            } else {
              onClose();
            }
          }}
        />
      )}
      <Item
        label={autofitLabel}
        icon={<AutoFitGlyph />}
        disabled={readOnly}
        onClick={() => dispatch({ kind: "autofit" })}
      />
      <Divider />

      <ClearRow
        disabled={readOnly}
        expanded={clearAnchor != null}
        onClick={(rect) =>
          setClearAnchor((cur) => (cur ? null : rect))
        }
      />
      {/* Format Cells: disabled — our modal diverges from the WPS reference.
          Kept in the menu (greyed) until a parity-matching modal is rebuilt. */}
      <Item label="Format Cells" disabled />
      <Item label="Group" submenu disabled />
      <Divider />

      <Item label="Share Selection" info disabled />
      <Item label="Mask Cell Contents" disabled />
      <Item label="Protect Selected Range (Only you can edit)" disabled small />
      {clearAnchor && !readOnly && (
        <ClearFlyout
          anchorRect={clearAnchor}
          onClose={() => setClearAnchor(null)}
          onPick={(what) => {
            dispatch({ kind: "clear", what });
          }}
        />
      )}
    </div>,
    document.body,
  );
}

// ── Clear submenu: row + side-flyout (WPS parity) ──────────────────────────
// The "Clear" row in the main menu captures its bounding rect on click and
// anchors a separate fixed-positioned flyout to the right. The flyout lists
// every reference item, but only the ones with backend support today are
// enabled; unwired items render disabled until their handlers exist.
function ClearRow({
  disabled,
  expanded,
  onClick,
}: {
  disabled: boolean;
  expanded: boolean;
  onClick: (rect: DOMRect) => void;
}) {
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={(e) => onClick(e.currentTarget.getBoundingClientRect())}
      style={{
        display: "flex",
        alignItems: "center",
        width: "100%",
        minHeight: 28,
        padding: "4px 14px",
        background: expanded ? "#f3f4f6" : "transparent",
        border: "none",
        textAlign: "left",
        fontSize: 13,
        color: disabled ? "rgba(13,13,13,0.38)" : "rgba(13,13,13,0.9)",
        cursor: disabled ? "default" : "pointer",
      }}
      onMouseOver={(e) => {
        if (!disabled) e.currentTarget.style.background = "#f3f4f6";
      }}
      onMouseOut={(e) =>
        (e.currentTarget.style.background = expanded ? "#f3f4f6" : "transparent")
      }
    >
      <IconSlot>
        <ClearGlyph disabled={disabled} />
      </IconSlot>
      <span style={{ flex: 1 }}>Clear</span>
      <Chevron down={expanded} />
    </button>
  );
}

type ClearKind = "all" | "contents" | "formats";

function ClearFlyout({
  anchorRect,
  onClose,
  onPick,
}: {
  anchorRect: DOMRect;
  onClose: () => void;
  onPick: (what: ClearKind) => void;
}) {
  const FLYOUT_W = 244;
  const FLYOUT_H = 420;
  const MARGIN = 8;
  const vw = typeof window !== "undefined" ? window.innerWidth : 1280;
  const vh = typeof window !== "undefined" ? window.innerHeight : 720;
  // Open to the right of the Clear row; flip left when there's no room.
  const desiredLeft = anchorRect.right + 4;
  const fitsRight = desiredLeft + FLYOUT_W + MARGIN <= vw;
  const left = fitsRight
    ? desiredLeft
    : Math.max(MARGIN, anchorRect.left - FLYOUT_W - 4);
  // Default: flyout's top aligns near the Clear row's top and extends down.
  // If there isn't room below, flip so the flyout's bottom aligns with the
  // row's bottom and extends upward (WPS parity for menus near screen edge).
  const desiredTop = anchorRect.top - 6;
  const fitsBelow = desiredTop + FLYOUT_H + MARGIN <= vh;
  const top = fitsBelow
    ? Math.max(MARGIN, desiredTop)
    : Math.max(MARGIN, anchorRect.bottom - FLYOUT_H + 6);

  const pick = (what: ClearKind) => {
    onPick(what);
    onClose();
  };

  return createPortal(
    <div
      data-clear-flyout-root
      role="menu"
      style={{
        position: "fixed",
        top,
        left,
        width: FLYOUT_W,
        background: "#fff",
        border: "1px solid rgba(13,13,13,0.12)",
        borderRadius: 8,
        boxShadow: "0 8px 28px rgba(0,0,0,0.18)",
        padding: "6px 0",
        zIndex: 100001,
        fontFamily: "-apple-system, system-ui, 'Segoe UI', Roboto, sans-serif",
        fontSize: 13,
      }}
    >
      <Item label="Clear All" onClick={() => pick("all")} />
      <Item label="Clear Formats" onClick={() => pick("formats")} />
      <Item label="Clear Contents" onClick={() => pick("contents")} />
      <Item label="Clear Data (Keep formulas)" disabled />
      <Item label="Clear Formula (Keep values only)" disabled />
      <Item label="Remove Duplicates" submenu disabled />
      <Item label="Clear Errors" disabled />
      <Item label="Clear Data Validation" disabled />
      <Item label="Clear Comments" disabled />
      <Item label="Selective Deletion" submenu disabled />
      <Divider />
      <Item label="Clear Special Characters" submenu disabled />
    </div>,
    document.body,
  );
}

function Item({
  label,
  icon,
  onClick,
  disabled,
  submenu,
  info,
  small,
  indent,
  expanded,
}: {
  label: string;
  icon?: React.ReactNode;
  onClick?: () => void;
  disabled?: boolean;
  submenu?: boolean;
  info?: boolean;
  small?: boolean;
  indent?: boolean;
  expanded?: boolean;
}) {
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onClick}
      style={{
        display: "flex",
        alignItems: "center",
        width: "100%",
        minHeight: 32,
        padding: indent ? "4px 14px 4px 30px" : "4px 14px",
        background: "transparent",
        border: "none",
        textAlign: "left",
        fontSize: small ? 12 : 13,
        color: disabled ? "rgba(13,13,13,0.38)" : "rgba(13,13,13,0.9)",
        cursor: disabled ? "default" : "pointer",
      }}
      onMouseOver={(e) => {
        if (!disabled) e.currentTarget.style.background = "#f3f4f6";
      }}
      onMouseOut={(e) => (e.currentTarget.style.background = "transparent")}
    >
      {!indent && <IconSlot>{icon}</IconSlot>}
      <span style={{ flex: 1 }}>{label}</span>
      {info && <InfoGlyph disabled={disabled} />}
      {submenu && <Chevron down={expanded} disabled={disabled} />}
    </button>
  );
}

// Fixed-width leading slot so every row's label aligns whether or not it has
// an icon (WPS parity — items without an icon still indent past the slot).
function IconSlot({ children }: { children?: React.ReactNode }) {
  return (
    <span
      style={{
        width: 18,
        height: 18,
        flexShrink: 0,
        marginRight: 10,
        display: "inline-flex",
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      {children}
    </span>
  );
}

// Strip everything but digits and a single decimal point. Allows mid-edit
// states like "8." so the user can clear and retype freely.
function sanitizeNumericDraft(raw: string): string {
  const cleaned = raw.replace(/[^0-9.]/g, "");
  const firstDot = cleaned.indexOf(".");
  if (firstDot === -1) return cleaned;
  return cleaned.slice(0, firstDot + 1) + cleaned.slice(firstDot + 1).replace(/\./g, "");
}

function StepperButton({
  onClick,
  children,
  "aria-label": ariaLabel,
  topDivider = false,
}: {
  onClick: () => void;
  children: React.ReactNode;
  "aria-label": string;
  /** Thin separator from the stepper button above (only the bottom one). */
  topDivider?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={ariaLabel}
      tabIndex={-1}
      style={{
        flex: 1,
        width: 16,
        padding: 0,
        border: "none",
        borderTop: topDivider ? "1px solid rgba(13,13,13,0.18)" : "none",
        background: "#fff",
        color: "rgba(13,13,13,0.7)",
        cursor: "pointer",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
      }}
      onMouseOver={(e) => (e.currentTarget.style.background = "#f3f4f6")}
      onMouseOut={(e) => (e.currentTarget.style.background = "#fff")}
    >
      {children}
    </button>
  );
}

// Wide bordered spinner field — value left-aligned, optional unit right-aligned
// inside the box, up/down steppers stacked at the right edge. Shared by the
// Insert-count rows and the Row-Height / Column-Width row (WPS parity).
function StepperField({
  value,
  onValueChange,
  onStep,
  onCommit,
  unit = "",
  autoFocus = false,
  disabled = false,
}: {
  value: string;
  onValueChange: (v: string) => void;
  /** dir is +1 (increase) or -1 (decrease); caller scales by its own step. */
  onStep: (dir: number) => void;
  onCommit: () => void;
  unit?: string;
  autoFocus?: boolean;
  disabled?: boolean;
}) {
  return (
    <div
      style={{
        display: "flex",
        alignItems: "stretch",
        width: 100,
        height: 24,
        flexShrink: 0,
        border: "1px solid rgba(13,13,13,0.22)",
        borderRadius: 4,
        overflow: "hidden",
        background: "#fff",
        opacity: disabled ? 0.5 : 1,
      }}
    >
      <input
        type="text"
        inputMode="decimal"
        autoFocus={autoFocus}
        disabled={disabled}
        value={value}
        onClick={(e) => e.stopPropagation()}
        onChange={(e) => onValueChange(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter") {
            e.preventDefault();
            onCommit();
          } else if (e.key === "ArrowUp") {
            e.preventDefault();
            onStep(1);
          } else if (e.key === "ArrowDown") {
            e.preventDefault();
            onStep(-1);
          }
        }}
        style={{
          flex: 1,
          minWidth: 0,
          height: "100%",
          border: "none",
          outline: "none",
          fontSize: 12,
          textAlign: "left",
          padding: "0 6px",
          background: "transparent",
        }}
      />
      {unit && (
        <span
          style={{
            display: "flex",
            alignItems: "center",
            paddingRight: 6,
            fontSize: 11,
            color: "rgba(13,13,13,0.45)",
            whiteSpace: "nowrap",
          }}
        >
          {unit}
        </span>
      )}
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          borderLeft: "1px solid rgba(13,13,13,0.18)",
        }}
      >
        <StepperButton onClick={() => onStep(1)} aria-label="Increase">
          <svg viewBox="0 0 10 6" width={9} height={5} fill="none" stroke="currentColor" strokeWidth={1.4}>
            <path d="M1.5 4.5L5 1.5l3.5 3" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </StepperButton>
        <StepperButton onClick={() => onStep(-1)} aria-label="Decrease" topDivider>
          <svg viewBox="0 0 10 6" width={9} height={5} fill="none" stroke="currentColor" strokeWidth={1.4}>
            <path d="M1.5 1.5L5 4.5l3.5-3" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </StepperButton>
      </div>
    </div>
  );
}

// External green ✓ that commits the row's input (WPS parity — sits to the right
// of the spinner field on every editable row).
function ApplyTick({ onClick, disabled = false }: { onClick: () => void; disabled?: boolean }) {
  return (
    <button
      type="button"
      title="Apply"
      disabled={disabled}
      onClick={disabled ? undefined : onClick}
      style={{
        height: 24,
        width: 22,
        flexShrink: 0,
        padding: 0,
        border: "none",
        borderRadius: 4,
        background: "transparent",
        color: disabled ? "rgba(13,13,13,0.3)" : "#1AAE6D",
        cursor: disabled ? "default" : "pointer",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
      }}
      onMouseOver={(e) => {
        if (!disabled) e.currentTarget.style.background = "#e6f4ea";
      }}
      onMouseOut={(e) => (e.currentTarget.style.background = "transparent")}
    >
      <svg viewBox="0 0 16 16" width={14} height={14} fill="none" stroke="currentColor" strokeWidth={1.8}>
        <path d="M3.5 8.5l3 3 6-7" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </button>
  );
}

function InsertRow({
  icon,
  label,
  value,
  setValue,
  onClick,
  disabled = false,
}: {
  icon?: React.ReactNode;
  label: string;
  /** Raw draft — may be blank; parent parses to a count (blank → 1) on apply. */
  value: string;
  setValue: (v: string) => void;
  onClick: () => void;
  disabled?: boolean;
}) {
  return (
    <div
      style={{
        display: "flex",
        alignItems: "center",
        gap: 8,
        padding: "4px 14px",
        minHeight: 32,
      }}
    >
      <IconSlot>{icon}</IconSlot>
      <button
        type="button"
        disabled={disabled}
        onClick={disabled ? undefined : onClick}
        style={{
          flex: 1,
          minWidth: 0,
          textAlign: "left",
          background: "transparent",
          border: "none",
          fontSize: 13,
          color: disabled ? "rgba(13,13,13,0.38)" : "rgba(13,13,13,0.9)",
          cursor: disabled ? "default" : "pointer",
          padding: 0,
        }}
      >
        {label}
      </button>
      <StepperField
        value={value}
        disabled={disabled}
        // Digits only, max 3 chars — keep BLANK if the user clears it (WPS parity).
        onValueChange={(v) => setValue(v.replace(/[^0-9]/g, "").slice(0, 3))}
        onStep={(dir) => {
          const n = parseInt(value, 10);
          const cur = Number.isFinite(n) ? n : 0;
          setValue(String(Math.max(1, Math.min(100, cur + dir))));
        }}
        onCommit={() => !disabled && onClick()}
      />
      <ApplyTick onClick={onClick} disabled={disabled} />
    </div>
  );
}

function ResizeRow({
  icon,
  label,
  value,
  setValue,
  onApply,
  unit = "",
  min,
  max,
  step = 1,
}: {
  icon?: React.ReactNode;
  label: string;
  value: string;
  setValue: (v: string) => void;
  onApply: () => void;
  unit?: string;
  min?: number;
  max?: number;
  step?: number;
}) {
  // Additive step: 9.12 + 1 → 10.12 (not snap-to-10 like native type=number does).
  const adjust = (delta: number) => {
    const n = parseFloat(value);
    const cur = Number.isFinite(n) ? n : 0;
    let next = cur + delta;
    if (min !== undefined) next = Math.max(next, min);
    if (max !== undefined) next = Math.min(next, max);
    // Preserve 2dp so e.g. 0.30 + 1 doesn't drift to 1.2999999999.
    setValue(String(Math.round(next * 100) / 100));
  };
  return (
    <div
      style={{
        display: "flex",
        alignItems: "center",
        gap: 8,
        padding: "4px 14px",
        minHeight: 32,
      }}
    >
      <IconSlot>{icon}</IconSlot>
      <span style={{ flex: 1, minWidth: 0, fontSize: 13, color: "rgba(13,13,13,0.9)" }}>{label}</span>
      <StepperField
        value={value}
        unit={unit}
        autoFocus
        onValueChange={(v) => setValue(sanitizeNumericDraft(v))}
        onStep={(dir) => adjust(dir * step)}
        onCommit={onApply}
      />
      <ApplyTick onClick={onApply} />
    </div>
  );
}

function IconAction({
  label,
  onClick,
  children,
  disabled = false,
}: {
  label: string;
  onClick: () => void;
  children: React.ReactNode;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      title={label}
      disabled={disabled}
      onClick={disabled ? undefined : onClick}
      style={{
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        gap: 3,
        background: "transparent",
        border: "none",
        cursor: disabled ? "default" : "pointer",
        color: disabled ? "rgba(13,13,13,0.38)" : "rgba(13,13,13,0.85)",
        fontSize: 11,
        padding: "2px 4px",
        borderRadius: 4,
      }}
      onMouseOver={(e) => {
        if (!disabled) e.currentTarget.style.background = "#f3f4f6";
      }}
      onMouseOut={(e) => (e.currentTarget.style.background = "transparent")}
    >
      {children}
      <span>{label}</span>
    </button>
  );
}

function Divider() {
  return <div style={{ height: 1, background: "rgba(13,13,13,0.08)", margin: "5px 0" }} />;
}

const ICON = { width: 18, height: 18, fill: "none", stroke: "currentColor", strokeWidth: 1.4 } as const;
function CopyGlyph() {
  return (
    <svg viewBox="0 0 18 18" {...ICON}>
      <rect x="5" y="3" width="8" height="10" rx="1.2" />
      <path d="M7 5.2H4.2A1.2 1.2 0 0 0 3 6.4v7A1.2 1.2 0 0 0 4.2 14.6h6A1.2 1.2 0 0 0 11.4 13.4" />
    </svg>
  );
}
function CutGlyph() {
  return (
    <svg viewBox="0 0 24 24" width={18} height={18} fill="none" stroke="currentColor" strokeWidth={1.5}>
      <circle cx="6" cy="18" r="3" />
      <circle cx="18" cy="18" r="3" />
      <path d="M8 16 19 4M16 16 5 4" />
    </svg>
  );
}
function PasteGlyph() {
  return (
    <svg viewBox="0 0 18 18" {...ICON}>
      <path d="M5.5 3.5h7a1 1 0 0 1 1 1V14a1 1 0 0 1-1 1h-7a1 1 0 0 1-1-1V4.5a1 1 0 0 1 1-1z" />
      <rect x="6.8" y="2" width="4.4" height="2.4" rx="0.8" />
    </svg>
  );
}
function Chevron({ down, disabled }: { down?: boolean; disabled?: boolean }) {
  return (
    <svg
      viewBox="0 0 16 16"
      width={14}
      height={14}
      fill="none"
      stroke={disabled ? "rgba(13,13,13,0.2)" : "rgba(13,13,13,0.45)"}
      strokeWidth={1.4}
      style={{ transform: down ? "rotate(90deg)" : undefined, transition: "transform 0.12s" }}
    >
      <path d="M6 4l4 4-4 4" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
function InfoGlyph({ disabled }: { disabled?: boolean }) {
  return (
    <svg
      viewBox="0 0 16 16"
      width={14}
      height={14}
      fill="none"
      stroke={disabled ? "rgba(13,13,13,0.2)" : "rgba(13,13,13,0.45)"}
      strokeWidth={1.3}
    >
      <circle cx="8" cy="8" r="6" />
      <path d="M8 7.2v3.4M8 5.2v.2" strokeLinecap="round" />
    </svg>
  );
}

// ── Leading row-icons (WPS parity) ─────────────────────────────────────────
const ICON_GREEN = "#21A366";
const ICON_RED = "#E5453B";
const ICON_NEUTRAL = "rgba(13,13,13,0.7)";
const LEAD = { width: 17, height: 17, fill: "none", strokeWidth: 1.3 } as const;

// Delete columns/rows — table block with a red ✕.
function DeleteGlyph() {
  return (
    <svg viewBox="0 0 18 18" {...LEAD} stroke={ICON_RED}>
      <rect x="6" y="3.5" width="9" height="4" rx="1" />
      <rect x="6" y="10.5" width="9" height="4" rx="1" />
      <path d="M2 5l3 3M5 5l-3 3" strokeLinecap="round" />
    </svg>
  );
}

// Insert before/after — existing block with a green + on the leading edge.
// Orientation flips for column (left/right) vs row (above/below).
function InsertGlyph({ isCol, dir }: { isCol: boolean; dir: "before" | "after" }) {
  if (isCol) {
    const plusX = dir === "before" ? 3.5 : 14.5;
    const blockX = dir === "before" ? 7.5 : 3.5;
    return (
      <svg viewBox="0 0 18 18" {...LEAD} stroke={ICON_GREEN}>
        <rect x={blockX} y="3" width="7" height="12" rx="1" />
        <path d={`M${plusX} 6.5v5M${plusX - 2.5} 9h5`} strokeLinecap="round" />
      </svg>
    );
  }
  const plusY = dir === "before" ? 3.5 : 14.5;
  const blockY = dir === "before" ? 8 : 4;
  return (
    <svg viewBox="0 0 18 18" {...LEAD} stroke={ICON_GREEN}>
      <rect x="3" y={blockY} width="12" height="6" rx="1" />
      <path d={`M9 ${plusY - 2.5}v5M6.5 ${plusY}h5`} strokeLinecap="round" />
    </svg>
  );
}

// Row Height / Column Width — bounding lines with a double-headed arrow.
function SizeGlyph({ isCol }: { isCol: boolean }) {
  if (isCol) {
    return (
      <svg viewBox="0 0 18 18" {...LEAD} stroke={ICON_GREEN}>
        <path d="M4 3v12M14 3v12" strokeLinecap="round" />
        <path d="M6.5 9h5" strokeLinecap="round" />
        <path d="M8.3 7.2 6.5 9l1.8 1.8M9.7 7.2 11.5 9l-1.8 1.8" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 18 18" {...LEAD} stroke={ICON_GREEN}>
      <path d="M3 4h12M3 14h12" strokeLinecap="round" />
      <path d="M9 6.5v5" strokeLinecap="round" />
      <path d="M7.2 8.3 9 6.5l1.8 1.8M7.2 9.7 9 11.5l1.8-1.8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

// AutoFit — lowercase "a" inside a rounded box.
function AutoFitGlyph() {
  return (
    <svg viewBox="0 0 18 18" width={17} height={17}>
      <rect x="2.5" y="2.5" width="13" height="13" rx="2.5" fill="none" stroke={ICON_GREEN} strokeWidth={1.3} />
      <text
        x="9"
        y="12.6"
        fontSize="9"
        fontWeight="600"
        textAnchor="middle"
        fill={ICON_GREEN}
        fontFamily="-apple-system, system-ui, sans-serif"
      >
        a
      </text>
    </svg>
  );
}

function ClearGlyph({ disabled }: { disabled?: boolean }) {
  return (
    <svg viewBox="0 0 18 18" {...LEAD} stroke={disabled ? "rgba(13,13,13,0.3)" : ICON_NEUTRAL}>
      <path d="M3.5 11.2 8.3 6.4a1.5 1.5 0 0 1 2.1 0l2.2 2.2a1.5 1.5 0 0 1 0 2.1l-3.5 3.5H6z" strokeLinejoin="round" />
      <path d="M6 14.2h8" strokeLinecap="round" />
    </svg>
  );
}

function PasteOptionsGlyph() {
  return (
    <svg viewBox="0 0 18 18" {...LEAD} stroke={ICON_NEUTRAL}>
      <rect x="4" y="3" width="10" height="12" rx="1.2" />
      <rect x="6.4" y="2" width="5.2" height="2.6" rx="0.7" />
      <path d="M6.5 8h5M6.5 11h5" strokeLinecap="round" />
    </svg>
  );
}

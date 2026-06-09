"use client";

/**
 * WPS Sheets "By Condition" filter tab — pixel target: the reference screenshots.
 *
 * Two condition rows joined by And/Or. Each row pairs:
 *   • an operator picker — a "None" trigger opening a nested menu
 *     (None / Text ▸ / Number ▸); Text & Number fly out to operator lists.
 *   • a "Select or enter content" combobox — editable input with an
 *     autocomplete dropdown of the column's distinct values. The `between`
 *     operator adds a second value input ("… and …").
 *
 * Menus/dropdowns are portal-rendered (the popover card clips overflow), matching
 * the SearchMethodMenu pattern already used by this popover.
 */

import { useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import {
  TEXT_CONDITION_OPS,
  NUMBER_CONDITION_OPS,
  conditionOpLabel,
  opNeedsSecond,
  type ConditionOp,
  type CondJoiner,
} from "./filterPredicates";

const ACCENT = "#2563eb";
const BORDER = "#dadce0";

/** One operator clause's editable state. `op === null` ⇒ the "None" row. */
export interface ConditionClause {
  op: ConditionOp | null;
  va: string;
  vb: string;
}

export const EMPTY_CLAUSE: ConditionClause = { op: null, va: "", vb: "" };

// ── Chevron / arrow glyphs ───────────────────────────────────────────────────

function Caret({ dir }: { dir: "down" | "up" }) {
  return (
    <svg viewBox="0 0 16 16" width="12" height="12" fill="none" stroke="#646a73" strokeWidth="1.4">
      <path
        d={dir === "down" ? "M4 6l4 4 4-4" : "M4 10l4-4 4 4"}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function ChevronRight() {
  return (
    <svg viewBox="0 0 16 16" width="12" height="12" fill="none" stroke="#646a73" strokeWidth="1.4">
      <path d="M6 4l4 4-4 4" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

// ── Operator picker (nested None → Text/Number → op flyout) ──────────────────

function OperatorSelect({
  op,
  onChange,
}: {
  op: ConditionOp | null;
  onChange: (op: ConditionOp | null) => void;
}) {
  const [open, setOpen] = useState(false);
  const [hover, setHover] = useState<"text" | "number" | null>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const textRowRef = useRef<HTMLDivElement>(null);
  const numRowRef = useRef<HTMLDivElement>(null);
  const [menuPos, setMenuPos] = useState<{ top: number; left: number; width: number } | null>(null);

  useLayoutEffect(() => {
    if (!open || !triggerRef.current) return;
    const r = triggerRef.current.getBoundingClientRect();
    setMenuPos({ top: r.bottom + 2, left: r.left, width: r.width });
  }, [open]);

  const pick = (next: ConditionOp | null) => {
    onChange(next);
    setOpen(false);
    setHover(null);
  };

  const subAnchor = hover === "text" ? textRowRef.current : hover === "number" ? numRowRef.current : null;
  const subRect = subAnchor?.getBoundingClientRect() ?? null;
  const subOps = hover === "text" ? TEXT_CONDITION_OPS : hover === "number" ? NUMBER_CONDITION_OPS : [];

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        onClick={() => setOpen((v) => !v)}
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          width: "100%",
          height: 34,
          border: `1px solid ${open ? ACCENT : BORDER}`,
          borderRadius: 6,
          padding: "0 10px",
          fontSize: 13,
          color: op == null ? "#1f2329" : "#1f2329",
          background: "#fff",
          cursor: "pointer",
        }}
      >
        <span>{conditionOpLabel(op)}</span>
        <Caret dir={open ? "up" : "down"} />
      </button>

      {open && menuPos &&
        createPortal(
          <>
            {/* click-away — marked so the popover's outside-click handler treats
                it as "inside" and doesn't close the whole filter dialog. */}
            <div
              data-bycondition-menu
              style={{ position: "fixed", inset: 0, zIndex: 100010 }}
              onClick={() => { setOpen(false); setHover(null); }}
            />
            <div
              data-bycondition-menu
              style={{
                position: "fixed",
                top: menuPos.top,
                left: menuPos.left,
                minWidth: Math.max(menuPos.width, 160),
                zIndex: 100011,
                background: "#fff",
                border: `1px solid #e5e6eb`,
                borderRadius: 8,
                boxShadow: "0 8px 28px rgba(0,0,0,0.16)",
                padding: 4,
              }}
            >
              <MenuRow label="None" selected={op == null} onMouseEnter={() => setHover(null)} onClick={() => pick(null)} />
              <div ref={textRowRef} onMouseEnter={() => setHover("text")}>
                <MenuRow label="Text" trailing={<ChevronRight />} active={hover === "text"} />
              </div>
              <div ref={numRowRef} onMouseEnter={() => setHover("number")}>
                <MenuRow label="Number" trailing={<ChevronRight />} active={hover === "number"} />
              </div>
            </div>

            {hover && subRect && (
              <div
                data-bycondition-menu
                onMouseEnter={() => setHover(hover)}
                style={{
                  position: "fixed",
                  top: subRect.top,
                  left: subRect.right + 2,
                  minWidth: 184,
                  zIndex: 100012,
                  background: "#fff",
                  border: `1px solid #e5e6eb`,
                  borderRadius: 8,
                  boxShadow: "0 8px 28px rgba(0,0,0,0.16)",
                  padding: 4,
                }}
              >
                {subOps.map((o) => (
                  <MenuRow key={o.op} label={o.label} selected={op === o.op} onClick={() => pick(o.op)} />
                ))}
              </div>
            )}
          </>,
          document.body,
        )}
    </>
  );
}

function MenuRow({
  label,
  trailing,
  selected,
  active,
  onClick,
  onMouseEnter,
}: {
  label: string;
  trailing?: React.ReactNode;
  selected?: boolean;
  active?: boolean;
  onClick?: () => void;
  onMouseEnter?: () => void;
}) {
  const [hovered, setHovered] = useState(false);
  return (
    <div
      role="menuitem"
      onClick={onClick}
      onMouseEnter={() => { setHovered(true); onMouseEnter?.(); }}
      onMouseLeave={() => setHovered(false)}
      style={{
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        gap: 12,
        height: 30,
        padding: "0 10px",
        borderRadius: 6,
        fontSize: 13,
        color: "#1f2329",
        background: hovered || active ? "#f3f4f6" : "transparent",
        cursor: "pointer",
      }}
    >
      <span style={{ color: selected ? ACCENT : "#1f2329" }}>{label}</span>
      {trailing}
    </div>
  );
}

// ── Value combobox ("Select or enter content" + distinct-value dropdown) ─────

function ValueCombobox({
  value,
  values,
  onChange,
}: {
  value: string;
  values: string[];
  onChange: (v: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const wrapRef = useRef<HTMLDivElement>(null);
  const [pos, setPos] = useState<{ top: number; left: number; width: number } | null>(null);

  useLayoutEffect(() => {
    if (!open || !wrapRef.current) return;
    const r = wrapRef.current.getBoundingClientRect();
    setPos({ top: r.bottom + 2, left: r.left, width: r.width });
  }, [open]);

  // Filter the suggestion list by the typed text (case-insensitive substring).
  const q = value.trim().toLowerCase();
  const suggestions = q === "" ? values : values.filter((v) => v.toLowerCase().includes(q));

  return (
    <div ref={wrapRef} style={{ position: "relative", flex: 1 }}>
      <div
        style={{
          display: "flex",
          alignItems: "center",
          height: 34,
          border: `1px solid ${open ? ACCENT : BORDER}`,
          borderRadius: 6,
          padding: "0 8px 0 10px",
          background: "#fff",
        }}
      >
        <input
          value={value}
          onChange={(e) => onChange(e.target.value)}
          onFocus={() => setOpen(true)}
          onClick={() => setOpen(true)}
          placeholder="Select or enter content"
          style={{
            flex: 1,
            border: "none",
            outline: "none",
            fontSize: 13,
            color: "#1f2329",
            background: "transparent",
          }}
        />
        <button
          type="button"
          aria-label="Toggle suggestions"
          onClick={() => setOpen((v) => !v)}
          style={{ border: "none", background: "transparent", cursor: "pointer", padding: "4px 2px", display: "flex" }}
        >
          <Caret dir={open ? "up" : "down"} />
        </button>
      </div>

      {open && pos && suggestions.length > 0 &&
        createPortal(
          <>
            <div
              data-bycondition-menu
              style={{ position: "fixed", inset: 0, zIndex: 100010 }}
              onClick={() => setOpen(false)}
            />
            <div
              data-bycondition-menu
              style={{
                position: "fixed",
                top: pos.top,
                left: pos.left,
                width: pos.width,
                maxHeight: 200,
                overflowY: "auto",
                zIndex: 100011,
                background: "#fff",
                border: `1px solid #e5e6eb`,
                borderRadius: 8,
                boxShadow: "0 8px 28px rgba(0,0,0,0.16)",
                padding: 4,
              }}
            >
              {suggestions.map((s) => (
                <MenuRow
                  key={s}
                  label={s}
                  selected={s === value}
                  onClick={() => { onChange(s); setOpen(false); }}
                />
              ))}
            </div>
          </>,
          document.body,
        )}
    </div>
  );
}

// ── One condition row (operator + value combobox[s]) ─────────────────────────

function ConditionRow({
  clause,
  values,
  onChange,
}: {
  clause: ConditionClause;
  values: string[];
  onChange: (next: ConditionClause) => void;
}) {
  const needsSecond = clause.op != null && opNeedsSecond(clause.op);
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
      <OperatorSelect op={clause.op} onChange={(op) => onChange({ ...clause, op })} />
      <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
        <ValueCombobox value={clause.va} values={values} onChange={(va) => onChange({ ...clause, va })} />
        {needsSecond && (
          <>
            <span style={{ color: "#646a73", fontSize: 13 }}>and</span>
            <ValueCombobox value={clause.vb} values={values} onChange={(vb) => onChange({ ...clause, vb })} />
          </>
        )}
      </div>
    </div>
  );
}

// ── And / Or radio ───────────────────────────────────────────────────────────

function JoinerRadio({ joiner, onChange }: { joiner: CondJoiner; onChange: (j: CondJoiner) => void }) {
  const Opt = ({ val, label }: { val: CondJoiner; label: string }) => (
    <label style={{ display: "inline-flex", alignItems: "center", gap: 6, cursor: "pointer", fontSize: 13, color: "#1f2329" }}>
      <input
        type="radio"
        checked={joiner === val}
        onChange={() => onChange(val)}
        style={{ width: 14, height: 14, accentColor: ACCENT, cursor: "pointer" }}
      />
      {label}
    </label>
  );
  return (
    <div style={{ display: "flex", justifyContent: "center", gap: 28, padding: "2px 0" }}>
      <Opt val="and" label="And" />
      <Opt val="or" label="Or" />
    </div>
  );
}

// ── Tab body ──────────────────────────────────────────────────────────────────

export function ByConditionTab({
  values,
  cond1,
  cond2,
  joiner,
  setCond1,
  setCond2,
  setJoiner,
}: {
  values: string[];
  cond1: ConditionClause;
  cond2: ConditionClause;
  joiner: CondJoiner;
  setCond1: (c: ConditionClause) => void;
  setCond2: (c: ConditionClause) => void;
  setJoiner: (j: CondJoiner) => void;
}) {
  return (
    <div style={{ flex: 1, padding: 14, display: "flex", flexDirection: "column", gap: 12, overflowY: "auto" }}>
      <ConditionRow clause={cond1} values={values} onChange={setCond1} />
      <JoinerRadio joiner={joiner} onChange={setJoiner} />
      <ConditionRow clause={cond2} values={values} onChange={setCond2} />
    </div>
  );
}

"use client";

// Excel-style function autocomplete dropdown.
// Shows when the user types `=<prefix>` in CellEditor (or the formula bar):
// reads the registered function names from the formula engine, filters by the
// last identifier-like token in the input, renders an `fx` icon + name list
// with the prefix highlighted (matching the reference screenshot from Excel).

import { useEffect, useMemo, useRef, useState } from "react";
import { getFunctionNames } from "@/sheets/formula";
import { TOKENS } from "../../tokens";

interface FunctionAutocompleteProps {
  /** Current editor value (must start with `=` for the dropdown to appear). */
  value: string;
  /** Cell-area pixel coords used to anchor the dropdown beneath the editor. */
  top: number;
  left: number;
  /** Width of the active cell — sets the dropdown's min-width. */
  width: number;
  /** Height of the active cell — added to `top` to position below it. */
  height: number;
  /** Called when the user picks a function (click / Enter / Tab).
   *  Receives the full new editor value with `<name>(` appended. */
  onSelect: (newValue: string) => void;
  /** Called when the user dismisses (Esc) — parent should hide. */
  onDismiss?: () => void;
}

/** After inserting `NAME()`, drop the caret between the parens AND make sure
 *  the editor input is visually wide enough to show the closing `)` (covers
 *  browsers that don't yet support `field-sizing: content`). We locate the
 *  active editor via its `data-row`/`data-col` attributes — only CellEditor
 *  renders an input carrying those, and it's the currently focused element.
 *  Defers via rAF so React commits the new value before we measure/adjust. */
function placeCursorBeforeClose(insertedLen: number): void {
  if (typeof window === "undefined") return;
  requestAnimationFrame(() => {
    const el = document.activeElement;
    if (!(el instanceof HTMLInputElement)) return;
    if (el.getAttribute("data-row") == null) return;
    const caret = insertedLen - 1;
    try {
      el.setSelectionRange(caret, caret);
    } catch {
      // setSelectionRange can throw on some input types; safe to ignore.
    }
    // Measure the inserted text in the input's own font and bump minWidth so
    // the closing paren is visible without the editor scrolling. Padding +
    // border buffer keeps the caret from sitting flush against the border.
    const canvas = document.createElement("canvas");
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const cs = window.getComputedStyle(el);
    ctx.font = `${cs.fontStyle} ${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
    const textWidth = ctx.measureText(el.value).width;
    const padding = 12;
    const required = Math.ceil(textWidth) + padding;
    const currentMin = parseFloat(el.style.minWidth || "0") || 0;
    if (required > currentMin) {
      el.style.minWidth = `${required}px`;
    }
  });
}

/** Extract the function-prefix at the cursor position. Returns the prefix
 *  (uppercased, no leading `=`) when it looks like the user is typing a
 *  function name; returns null otherwise (no leading `=`, inside a string,
 *  cursor not on an identifier, etc.). */
function extractFunctionPrefix(value: string): {
  prefix: string;
  startIdx: number;
} | null {
  if (!value.startsWith("=")) return null;
  // Walk backward from the end finding the trailing identifier run [A-Za-z_].
  let i = value.length;
  while (i > 0 && /[A-Za-z_]/.test(value[i - 1] ?? "")) i--;
  // Nothing identifier-like at the cursor → no completion (e.g. `=A1+`).
  if (i === value.length) return null;
  // The char before the run must NOT be a digit or `.` — that would mean we're
  // inside a number or cell ref (`A1`, `1.5e`).
  const before = value[i - 1];
  if (before && /[0-9.]/.test(before)) return null;
  return { prefix: value.slice(i).toUpperCase(), startIdx: i };
}

export function FunctionAutocomplete({
  value,
  top,
  left,
  width,
  height,
  onSelect,
  onDismiss,
}: FunctionAutocompleteProps) {
  const [activeIdx, setActiveIdx] = useState(0);
  const listRef = useRef<HTMLDivElement>(null);

  const match = useMemo(() => extractFunctionPrefix(value), [value]);
  const prefix = match?.prefix ?? "";

  // Filter the registry. `getFunctionNames()` returns the canonical list (~400
  // entries). Cap to 20 visible to mirror Excel's dropdown length.
  const candidates = useMemo(() => {
    if (!prefix) return [];
    const all = getFunctionNames();
    const out: string[] = [];
    for (const name of all) {
      if (name.startsWith(prefix)) out.push(name);
      if (out.length >= 20) break;
    }
    return out.sort();
  }, [prefix]);

  // Reset highlight when the candidate list changes.
  useEffect(() => {
    setActiveIdx(0);
  }, [candidates.length, prefix]);

  // Keyboard nav — listen on window because the focused element is the editor
  // input (sibling), not the dropdown. Capture phase so we run BEFORE the
  // editor's own Enter handler (which would commit the formula prematurely).
  useEffect(() => {
    if (candidates.length === 0) return;
    const handler = (e: KeyboardEvent) => {
      if (e.key === "ArrowDown") {
        e.preventDefault();
        e.stopPropagation();
        setActiveIdx((i) => (i + 1) % candidates.length);
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        e.stopPropagation();
        setActiveIdx((i) => (i - 1 + candidates.length) % candidates.length);
      } else if (e.key === "Tab" || e.key === "Enter") {
        e.preventDefault();
        e.stopPropagation();
        const name = candidates[activeIdx];
        if (!name || !match) return;
        const newValue = value.slice(0, match.startIdx) + name + "()";
        onSelect(newValue);
        placeCursorBeforeClose(newValue.length);
      } else if (e.key === "Escape") {
        e.preventDefault();
        e.stopPropagation();
        onDismiss?.();
      }
    };
    window.addEventListener("keydown", handler, true);
    return () => window.removeEventListener("keydown", handler, true);
  }, [candidates, activeIdx, match, value, onSelect, onDismiss]);

  // Auto-scroll the active item into view.
  useEffect(() => {
    const list = listRef.current;
    if (!list) return;
    const item = list.children[activeIdx] as HTMLElement | undefined;
    if (item) item.scrollIntoView({ block: "nearest" });
  }, [activeIdx]);

  if (candidates.length === 0) return null;

  return (
    <div
      ref={listRef}
      style={{
        position: "absolute",
        top: top + height,
        left,
        minWidth: Math.max(width, 220),
        maxHeight: 280,
        overflowY: "auto",
        zIndex: 50,
        background: "#fff",
        border: "1px solid #d0d4da",
        boxShadow: "0 4px 16px rgba(0, 0, 0, 0.12)",
        fontSize: 13,
        fontFamily: "Segoe UI, -apple-system, sans-serif",
        userSelect: "none",
      }}
    >
      {candidates.map((name, i) => {
        const isActive = i === activeIdx;
        const head = name.slice(0, prefix.length);
        const tail = name.slice(prefix.length);
        return (
          <div
            key={name}
            onMouseDown={(e) => {
              // mousedown not click — onBlur of the editor input would fire
              // before click and commit prematurely.
              e.preventDefault();
              if (!match) return;
              const newValue = value.slice(0, match.startIdx) + name + "()";
              onSelect(newValue);
              placeCursorBeforeClose(newValue.length);
            }}
            onMouseEnter={() => setActiveIdx(i)}
            style={{
              padding: "6px 12px",
              display: "flex",
              alignItems: "center",
              gap: 10,
              cursor: "pointer",
              background: isActive ? "#f0f3f6" : "transparent",
            }}
          >
            <span
              style={{
                fontStyle: "italic",
                fontWeight: 600,
                color: TOKENS.textSecondary,
                fontSize: 12,
                width: 18,
              }}
            >
              fx
            </span>
            <span>
              <span style={{ color: "#d63a3a" }}>{head}</span>
              <span style={{ color: "#1f2329" }}>{tail}</span>
            </span>
          </div>
        );
      })}
    </div>
  );
}

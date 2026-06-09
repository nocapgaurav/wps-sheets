"use client";

// Active-cell editor. Two modes, chosen ONCE at mount from the initial value:
//   • Formula ("=…") → a controlled <input> (unchanged) so the formula bar,
//     range-picker, and auto-paren keep working exactly as before.
//   • Plain text     → a contenteditable that supports per-character rich text
//     (a new font/style applies only to the letters typed AFTER the change —
//     the browser handles caret-pending styling natively via execCommand).
// The cell's mixed styles are read out as `runs` on commit and persisted.

import {
  forwardRef,
  useEffect,
  useImperativeHandle,
  useRef,
} from "react";
import type { CellFormat } from "@/sheets/types/CellFormat";
import { TOKENS } from "../../tokens";
import { mergeAdjacent, type RichRun } from "@/sheets/utils/richText";

export type EditCommitReason =
  | "enter"
  | "shift-enter"
  | "tab"
  | "shift-tab"
  | "escape"
  | "blur";

/** Style change routed to the editor while editing (applies to the selection,
 *  or pends at the caret for text typed next). */
export interface EditorStylePatch {
  bold?: boolean;
  italic?: boolean;
  underline?: boolean;
  strikethrough?: boolean;
  text_color?: string | null;
  font_family?: string | null;
  font_size?: number | null;
}

/** Imperative API the page uses to apply formatting mid-edit and to read out
 *  the rich content on commit. */
export interface CellEditorHandle {
  /** True when the editor is in rich (contenteditable) mode. */
  isRich: () => boolean;
  /** Apply a style to the current selection / caret (rich mode only). */
  applyStyle: (patch: EditorStylePatch) => void;
  /** Current plain text. */
  getText: () => string;
  /** Current style runs (rich mode); single run derived from text otherwise. */
  getRuns: () => RichRun[];
  /** Effective style at the caret/selection (so a toolbar can reflect it). */
  getCaretStyle: () => {
    fontFamily: string | null;
    fontSize: number | null;
    bold: boolean;
    italic: boolean;
  } | null;
}

interface CellEditorProps {
  row: number;
  col: number;
  left: number;
  top: number;
  width: number;
  height: number;
  value: string;
  onChange: (v: string) => void;
  onCommit: (reason: EditCommitReason) => void;
  onContextMenu?: (e: React.MouseEvent) => void;
  format?: CellFormat | null;
  /** Existing runs when re-editing a rich cell (rendered as the initial DOM). */
  initialRuns?: RichRun[] | null;
  suppressBlurCommit?: boolean;
  autoFocusOnMount?: boolean;
}

// ── DOM → runs ────────────────────────────────────────────────────────────
function pxFromFontSize(raw: string): number | null {
  const n = parseFloat(raw);
  return Number.isFinite(n) ? Math.round(n) : null;
}

/** Walk a contenteditable subtree, accumulating effective style per text node. */
function domToRuns(root: HTMLElement): RichRun[] {
  const runs: RichRun[] = [];
  const walk = (node: Node, inherited: RichRun) => {
    node.childNodes.forEach((child) => {
      if (child.nodeType === Node.TEXT_NODE) {
        const text = child.textContent ?? "";
        if (text) runs.push({ ...inherited, text });
        return;
      }
      if (child.nodeType !== Node.ELEMENT_NODE) return;
      const el = child as HTMLElement;
      if (el.tagName === "BR") {
        runs.push({ ...inherited, text: "\n" });
        return;
      }
      const st: RichRun = { ...inherited, text: "" };
      const tag = el.tagName;
      if (tag === "B" || tag === "STRONG") st.bold = true;
      if (tag === "I" || tag === "EM") st.italic = true;
      if (tag === "U") st.underline = true;
      if (tag === "S" || tag === "STRIKE" || tag === "DEL") st.strikethrough = true;
      if (tag === "FONT") {
        const face = el.getAttribute("face");
        const color = el.getAttribute("color");
        if (face) st.fontFamily = face;
        if (color) st.color = color;
      }
      const s = el.style;
      if (s.fontWeight === "bold" || parseInt(s.fontWeight || "0", 10) >= 600) st.bold = true;
      if (s.fontStyle === "italic") st.italic = true;
      if (s.textDecorationLine?.includes("underline") || s.textDecoration?.includes("underline")) st.underline = true;
      if (s.textDecorationLine?.includes("line-through") || s.textDecoration?.includes("line-through")) st.strikethrough = true;
      if (s.color) st.color = s.color;
      if (s.fontFamily) st.fontFamily = s.fontFamily.replace(/^["']|["']$/g, "");
      if (s.fontSize) {
        const px = pxFromFontSize(s.fontSize);
        if (px != null) st.fontSize = px;
      }
      walk(el, st);
    });
  };
  walk(root, { text: "" });
  return mergeAdjacent(runs.filter((r) => r.text.length > 0));
}

/** A pending style for not-yet-typed text (or to apply to a selection). */
interface PendingStyle {
  bold?: boolean;
  italic?: boolean;
  underline?: boolean;
  strikethrough?: boolean;
  fontFamily?: string;
  fontSize?: number;
  color?: string;
}

/** Write a PendingStyle onto a span's inline style. */
function styleSpan(span: HTMLSpanElement, s: PendingStyle): void {
  if (s.bold !== undefined) span.style.fontWeight = s.bold ? "bold" : "normal";
  if (s.italic !== undefined) span.style.fontStyle = s.italic ? "italic" : "normal";
  if (s.underline !== undefined || s.strikethrough !== undefined) {
    const deco = [
      s.underline ? "underline" : "",
      s.strikethrough ? "line-through" : "",
    ]
      .filter(Boolean)
      .join(" ");
    span.style.textDecoration = deco || "none";
  }
  if (s.color != null) span.style.color = s.color;
  if (s.fontFamily != null) span.style.fontFamily = s.fontFamily;
  if (s.fontSize != null) span.style.fontSize = `${s.fontSize}px`;
}

/** Build the initial contenteditable content as a DOM fragment.
 *
 *  Constructs nodes via `createElement` + `textContent` + `span.style.* = ...`
 *  rather than concatenating an HTML string. Persisted run attributes like
 *  `fontFamily` or `color` can contain a `"`, which would have broken out of a
 *  `style="..."` attribute when assigned via `innerHTML` and become a stored-
 *  XSS vector. The DOM API treats every property value as a string, never as
 *  HTML — so attacker-controlled run data can't escalate into executable markup.
 *  Visual output is unchanged: same spans with the same inline styles. */
function runsToDom(runs: RichRun[]): DocumentFragment {
  const frag = document.createDocumentFragment();
  for (const r of runs) {
    const hasStyle =
      r.bold ||
      r.italic ||
      r.underline ||
      r.strikethrough ||
      !!r.color ||
      !!r.fontFamily ||
      !!r.fontSize;
    if (!hasStyle) {
      frag.appendChild(document.createTextNode(r.text));
      continue;
    }
    const span = document.createElement("span");
    if (r.bold) span.style.fontWeight = "bold";
    if (r.italic) span.style.fontStyle = "italic";
    if (r.underline || r.strikethrough) {
      const deco = [r.underline ? "underline" : "", r.strikethrough ? "line-through" : ""]
        .filter(Boolean)
        .join(" ");
      span.style.textDecoration = deco;
    }
    if (r.color) span.style.color = r.color;
    if (r.fontFamily) span.style.fontFamily = r.fontFamily;
    if (r.fontSize) span.style.fontSize = `${r.fontSize}px`;
    span.textContent = r.text;
    frag.appendChild(span);
  }
  return frag;
}

export const CellEditor = forwardRef<CellEditorHandle, CellEditorProps>(
  function CellEditor(
    {
      row,
      col,
      left,
      top,
      width,
      height,
      value,
      onChange,
      onCommit,
      onContextMenu,
      format,
      initialRuns,
      suppressBlurCommit,
      autoFocusOnMount = true,
    },
    ref,
  ) {
    // Mode fixed at mount — never switch mid-edit (would drop focus / double-commit).
    const isFormulaRef = useRef(value.startsWith("="));
    const isRich = !isFormulaRef.current;
    const divRef = useRef<HTMLDivElement>(null);
    // Caret/selection inside the editor, saved continuously — so a format
    // applied from the ribbon (which moves focus out) can be restored and
    // applied at the right place (caret = pending for next-typed letters).
    const savedRangeRef = useRef<Range | null>(null);
    // True when focus is leaving the editor toward formatting UI (ribbon /
    // toolbars) rather than another cell — suppresses the blur-commit so the
    // edit stays alive while you pick a font.
    const keepEditingRef = useRef(false);
    // Style to apply to the NEXT typed characters (set when a format is chosen
    // with a collapsed caret). Applied by the beforeinput handler — independent
    // of execCommand/focus, which the focus-stealing font dropdown broke.
    const pendingStyleRef = useRef<PendingStyle | null>(null);

    // Seed the contenteditable once on mount, place caret at the end, focus.
    useEffect(() => {
      if (!isRich) return;
      const el = divRef.current;
      if (!el) return;
      if (initialRuns && initialRuns.length > 0) el.replaceChildren(runsToDom(initialRuns));
      else el.textContent = value;
      if (autoFocusOnMount) {
        el.focus();
        const range = document.createRange();
        range.selectNodeContents(el);
        range.collapse(false);
        const sel = window.getSelection();
        sel?.removeAllRanges();
        sel?.addRange(range);
      }
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    // Mirror external value changes (e.g. typing in the formula bar) ONLY when
    // the contenteditable isn't focused — so in-cell typing never gets its
    // caret reset, but formula-bar edits of a text cell still show live.
    useEffect(() => {
      if (!isRich) return;
      const el = divRef.current;
      if (!el) return;
      if (document.activeElement !== el && el.textContent !== value) {
        el.textContent = value;
      }
    }, [value, isRich]);

    // Continuously remember the caret/selection while it's inside the editor.
    useEffect(() => {
      if (!isRich) return;
      const onSel = () => {
        const el = divRef.current;
        if (!el) return;
        const sel = window.getSelection();
        if (sel && sel.rangeCount > 0 && el.contains(sel.anchorNode)) {
          savedRangeRef.current = sel.getRangeAt(0).cloneRange();
        }
      };
      document.addEventListener("selectionchange", onSel);
      return () => document.removeEventListener("selectionchange", onSel);
    }, [isRich]);

    // A mousedown OUTSIDE the editor that isn't on another grid cell (i.e. the
    // ribbon / a toolbar / a dropdown) means "keep editing" — don't let the
    // ensuing blur commit and tear down the edit.
    useEffect(() => {
      if (!isRich) return;
      const onDown = (e: MouseEvent) => {
        const el = divRef.current;
        const t = e.target as HTMLElement | null;
        if (!el || !t || el.contains(t)) return;
        keepEditingRef.current = !t.closest("[data-cellgrid-scroller]");
      };
      document.addEventListener("mousedown", onDown, true);
      return () => document.removeEventListener("mousedown", onDown, true);
    }, [isRich]);

    useImperativeHandle(
      ref,
      (): CellEditorHandle => ({
        isRich: () => isRich,
        getText: () => (isRich ? divRef.current?.textContent ?? "" : value),
        getRuns: () =>
          isRich && divRef.current
            ? domToRuns(divRef.current)
            : [{ text: value }],
        getCaretStyle: () => {
          const el = divRef.current;
          if (!isRich || !el) return null;
          const sel = window.getSelection();
          let node: Node | null = sel?.anchorNode ?? el;
          if (node && node.nodeType === Node.TEXT_NODE) node = node.parentElement;
          let elt = (node as HTMLElement | null) ?? el;
          if (!el.contains(elt)) elt = el;
          const cs = getComputedStyle(elt);
          const weight = cs.fontWeight;
          // Pending style (set by a font/size pick while the caret is collapsed)
          // hasn't been written to the DOM yet — it'll wrap the next typed
          // letters. The ribbon should reflect THAT, not the run the caret is
          // currently sitting in, otherwise picking a font right after typing
          // appears to silently revert (sync overwrites the optimistic pick).
          const pending = pendingStyleRef.current;
          return {
            fontFamily:
              pending?.fontFamily ??
              (cs.fontFamily.split(",")[0].replace(/["']/g, "").trim() || null),
            fontSize:
              pending?.fontSize ?? (Math.round(parseFloat(cs.fontSize)) || null),
            bold:
              pending?.bold ??
              (weight === "bold" || parseInt(weight, 10) >= 600),
            italic: pending?.italic ?? (cs.fontStyle === "italic"),
          };
        },
        applyStyle: (patch) => {
          const el = divRef.current;
          if (!isRich || !el) return;
          // Translate the patch into a PendingStyle delta (only the keys present).
          const delta: PendingStyle = {};
          if (patch.bold !== undefined) delta.bold = patch.bold;
          if (patch.italic !== undefined) delta.italic = patch.italic;
          if (patch.underline !== undefined) delta.underline = patch.underline;
          if (patch.strikethrough !== undefined) delta.strikethrough = patch.strikethrough;
          if (patch.text_color != null) delta.color = patch.text_color;
          if (patch.font_family != null) delta.fontFamily = patch.font_family;
          if (patch.font_size != null) delta.fontSize = patch.font_size;

          const range = savedRangeRef.current;
          if (range && !range.collapsed && el.contains(range.commonAncestorContainer)) {
            // There IS a highlighted selection → restyle just those characters.
            const span = document.createElement("span");
            styleSpan(span, delta);
            try {
              span.appendChild(range.extractContents());
              range.insertNode(span);
              // Keep the new span selected.
              const sel = window.getSelection();
              if (sel) {
                const r = document.createRange();
                r.selectNodeContents(span);
                sel.removeAllRanges();
                sel.addRange(r);
                savedRangeRef.current = r.cloneRange();
              }
              onChange(el.textContent ?? "");
            } catch {
              /* selection crossed element boundaries — ignore */
            }
          } else {
            // Collapsed caret → remember the style for the next typed letters
            // (applied by onBeforeInput). Merge so successive picks accumulate.
            pendingStyleRef.current = { ...(pendingStyleRef.current ?? {}), ...delta };
            // The font dropdown stole focus — return it to the editor at the
            // saved caret so the user can immediately type the styled letters.
            el.focus();
            const sel = window.getSelection();
            if (savedRangeRef.current && sel) {
              sel.removeAllRanges();
              sel.addRange(savedRangeRef.current);
            }
          }
        },
      }),
      [isRich, value, onChange],
    );

    // Style the NEXT typed text with the pending style by wrapping the inserted
    // characters in a styled span. Uses the NATIVE `beforeinput` event (React's
    // onBeforeInput is a legacy textInput polyfill with no `inputType`).
    useEffect(() => {
      if (!isRich) return;
      const el = divRef.current;
      if (!el) return;
      const onBeforeInput = (e: InputEvent) => {
        const pending = pendingStyleRef.current;
        if (!pending) return;
        if (e.inputType !== "insertText" || e.data == null) return;
        const sel = window.getSelection();
        if (!sel || sel.rangeCount === 0) return;
        e.preventDefault();
        const range = sel.getRangeAt(0);
        range.deleteContents();
        const span = document.createElement("span");
        styleSpan(span, pending);
        span.textContent = e.data;
        range.insertNode(span);
        range.setStartAfter(span);
        range.collapse(true);
        sel.removeAllRanges();
        sel.addRange(range);
        savedRangeRef.current = range.cloneRange();
        onChange(el.textContent ?? "");
      };
      el.addEventListener("beforeinput", onBeforeInput);
      return () => el.removeEventListener("beforeinput", onBeforeInput);
    }, [isRich, onChange]);

    const commonKeyDown = (
      e: React.KeyboardEvent,
      isComposing: boolean,
    ): boolean => {
      if (isComposing) return true;
      if (e.key === "Enter") {
        e.preventDefault();
        onCommit(e.shiftKey ? "shift-enter" : "enter");
        return true;
      }
      if (e.key === "Tab") {
        e.preventDefault();
        onCommit(e.shiftKey ? "shift-tab" : "tab");
        return true;
      }
      if (e.key === "Escape") {
        e.preventDefault();
        onCommit("escape");
        return true;
      }
      return false;
    };

    const sharedStyle: React.CSSProperties = {
      position: "absolute",
      top: top + 2,
      left: left + 2,
      height: height - 4,
      minWidth: width - 4,
      maxWidth: 480,
      border: `2px solid ${TOKENS.sheetsGreen}`,
      outline: "none",
      background:
        format?.fill_color && format.fill_color !== "#FFFFFF" ? format.fill_color : "#fff",
      padding: "0 2px",
      zIndex: 30,
      boxSizing: "border-box",
      fontSize: `${format?.font_size ?? 11}px`,
      // Default to the canvas's default family (宋体), NOT undefined — otherwise
      // the contenteditable inherits the app UI font (font-wps → Manrope) and a
      // cell with no explicit font is typed in Manrope but commits/renders as 宋体.
      fontFamily: format?.font_family ?? "宋体",
      fontWeight: format?.bold ? "bold" : undefined,
      fontStyle: format?.italic ? "italic" : undefined,
      textDecoration: format?.underline
        ? format?.strikethrough
          ? "underline line-through"
          : "underline"
        : format?.strikethrough
          ? "line-through"
          : undefined,
      color: format?.text_color ?? undefined,
      userSelect: "text",
      WebkitUserSelect: "text",
    };

    if (isRich) {
      return (
        <div
          ref={divRef}
          contentEditable
          suppressContentEditableWarning
          role="textbox"
          data-row={row}
          data-col={col}
          onInput={(e) => onChange((e.currentTarget as HTMLDivElement).textContent ?? "")}
          onMouseDown={(e) => e.stopPropagation()}
          onClick={(e) => e.stopPropagation()}
          onDoubleClick={(e) => e.stopPropagation()}
          onKeyDown={(e) => commonKeyDown(e, e.nativeEvent.isComposing)}
          onBlur={() => {
            if (suppressBlurCommit) return;
            // Focus went to the ribbon / a toolbar to apply formatting — stay in
            // edit mode so the style routes to this editor (and the caret holds).
            if (keepEditingRef.current) {
              keepEditingRef.current = false;
              return;
            }
            onCommit("blur");
          }}
          onContextMenu={(e) => {
            // Right-click opens the format menu — hold the edit open so the
            // font/style chosen there styles only the letters typed after the
            // caret (the menu may steal focus / blur this editor).
            keepEditingRef.current = true;
            onContextMenu?.(e);
          }}
          style={{
            ...sharedStyle,
            display: "flex",
            alignItems: "center",
            whiteSpace: "pre",
            overflow: "hidden",
          }}
        />
      );
    }

    // ── Formula mode — controlled <input>, behavior unchanged ───────────────
    return (
      <input
        autoFocus={autoFocusOnMount}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        onMouseDown={(e) => e.stopPropagation()}
        onClick={(e) => e.stopPropagation()}
        onDoubleClick={(e) => e.stopPropagation()}
        onKeyDown={(e) => {
          if (e.nativeEvent.isComposing) return;
          if (value.startsWith("=") && (e.key === "(" || e.key === ")")) {
            const input = e.currentTarget;
            const s = input.selectionStart ?? value.length;
            const end = input.selectionEnd ?? s;
            if (e.key === "(") {
              e.preventDefault();
              const next =
                value.slice(0, s) + "(" + value.slice(s, end) + ")" + value.slice(end);
              onChange(next);
              requestAnimationFrame(() => input.setSelectionRange(s + 1, s + 1));
              return;
            }
            if (s === end && value[s] === ")") {
              e.preventDefault();
              requestAnimationFrame(() => input.setSelectionRange(s + 1, s + 1));
              return;
            }
          }
          commonKeyDown(e, false);
        }}
        onBlur={() => {
          if (!suppressBlurCommit) onCommit("blur");
        }}
        onContextMenu={onContextMenu}
        data-row={row}
        data-col={col}
        style={{ ...sharedStyle, fieldSizing: "content" } as React.CSSProperties}
      />
    );
  },
);

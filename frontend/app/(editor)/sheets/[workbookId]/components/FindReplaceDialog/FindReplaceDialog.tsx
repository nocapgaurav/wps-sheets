"use client";

import { useState, useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import { mutationFetcher } from "@/sheets/fetcher";
import { CustomSelect } from "../CustomSortDialog/CustomSelect";

// ── Types ─────────────────────────────────────────────────────────────────

export type ActiveTab = "find" | "replace" | "goto";

export interface FindReplaceDialogProps {
  open: boolean;
  onClose: () => void;
  sheetId: number;
  /** Which tab to show when the dialog opens (e.g. ⌘H opens "replace"). */
  initialTab?: ActiveTab;
  /** Navigate to a cell/range reference (Go To tab). */
  onGoTo?: (ref: string) => void;
  /**
   * Highlight matches ON THE SHEET (the dialog shows no results list). Pass the
   * 1-based {row,col} of every match + the active index (-1 = none/clear).
   */
  onHighlight?: (matches: { row: number; col: number }[], activeIdx: number) => void;
  /**
   * Apply replacements to the grid (client-side, so the canvas refreshes and
   * the change is undoable). Returns the number of cells actually written.
   */
  onReplaceCells?: (updates: { row: number; col: number; value: string }[]) => Promise<void>;
}

interface MatchResult {
  cell: string;
  value: string;
  row: number;
  col: number;
  sheetName: string;
  formula: string;
}

/** Raw wire shape from POST /find (snake_case) before mapping to MatchResult. */
interface FindMatchWire {
  cell: string;
  value: string;
  row: number;
  col: number;
  sheet_name: string;
  formula: string;
}

type WithinScope = "sheet" | "workbook";

/** 1 → "A", 27 → "AA" — for absolute cell refs ($A$3) in the results list. */
function colLetter(col: number): string {
  let s = "";
  let n = col;
  while (n > 0) {
    s = String.fromCharCode(65 + ((n - 1) % 26)) + s;
    n = Math.floor((n - 1) / 26);
  }
  return s || "A";
}

/** Split `value` into segments, wrapping each occurrence of the query in a
 *  highlight chip (mirrors WPS's orange match highlight in the results list). */
function highlightMatches(
  value: string,
  query: string,
  matchCase: boolean,
  entireCell: boolean,
): React.ReactNode {
  if (!query) return value;
  if (entireCell) {
    const eq = matchCase ? value === query : value.toLowerCase() === query.toLowerCase();
    return eq ? <mark className={hlCls}>{value}</mark> : value;
  }
  const hay = matchCase ? value : value.toLowerCase();
  const needle = matchCase ? query : query.toLowerCase();
  const parts: React.ReactNode[] = [];
  let i = 0;
  let k = 0;
  while (i < value.length) {
    const found = hay.indexOf(needle, i);
    if (found === -1) {
      parts.push(value.slice(i));
      break;
    }
    if (found > i) parts.push(value.slice(i, found));
    parts.push(
      <mark key={k++} className={hlCls}>
        {value.slice(found, found + query.length)}
      </mark>,
    );
    i = found + query.length;
  }
  return parts;
}

// Orange match-highlight chip used inside the results "Value" column.
const hlCls = "rounded-[2px] bg-[#FCE3A6] px-px text-[#1f1f1f] ring-1 ring-[#E8A100]";

// ── Helpers ───────────────────────────────────────────────────────────────

const inputCls =
  "h-7 w-full rounded-[3px] border border-[#d0d0d0] bg-white px-2 text-[13px] text-[#1f1f1f] outline-none transition-colors focus:border-[#2C7AFF] hover:border-[#9c9c9c] placeholder:text-[#b3b3b3]";

const btnTextCls =
  "h-7 cursor-pointer whitespace-nowrap rounded-[3px] border border-transparent bg-transparent px-3 text-[13px] text-[#1f1f1f] hover:bg-[#f1f1f1] disabled:cursor-not-allowed disabled:opacity-50";

const btnPrimaryCls =
  "flex h-7 cursor-pointer items-center gap-1 whitespace-nowrap rounded-[3px] border border-[#2C7AFF] bg-[#2C7AFF] px-3 text-[13px] font-medium text-white hover:bg-[#1f6bf0] disabled:cursor-not-allowed disabled:opacity-50";

// Shown (in red) when a search turns up nothing — verbatim WPS wording.
const NO_MATCH_MSG = "No matching data found for the query, please switch the search range";

// Shown (in red) when a Replace / Replace All has nothing to act on.
const NO_REPLACE_MSG =
  "No data matching the searched content found. Therefore, the content cannot be replaced.";

/** Dialog status line: informational (grey) or an error (red bottom banner). */
type Status = { text: string; error?: boolean };

// ── Component ─────────────────────────────────────────────────────────────

export default function FindReplaceDialog({
  open,
  onClose,
  sheetId,
  initialTab = "find",
  onGoTo,
  onHighlight,
  onReplaceCells,
}: FindReplaceDialogProps) {
  const [tab, setTab] = useState<ActiveTab>(initialTab);
  const [findText, setFindText] = useState("");
  const [replaceText, setReplaceText] = useState("");
  const [gotoRef, setGotoRef] = useState("");
  const [within, setWithin] = useState<WithinScope>("sheet");
  const [moreOpen, setMoreOpen] = useState(false);
  // WPS "More" options (match the reference dialog 1:1):
  //   Search   → traversal order of matches (by rows / by columns)
  //   Look in  → what to search (all / formulas / values)
  //   + Find entire cell · Match case · Match character width
  const [searchOrder, setSearchOrder] = useState<"by_rows" | "by_cols">("by_rows");
  const [lookIn, setLookIn] = useState<"all" | "formulas" | "values">("all");
  const [findEntireCell, setFindEntireCell] = useState(false);
  const [matchCase, setMatchCase] = useState(false);
  const [matchCharWidth, setMatchCharWidth] = useState(false);
  const [results, setResults] = useState<MatchResult[]>([]);
  const [matchIdx, setMatchIdx] = useState(0);
  // The in-dialog results list is shown ONLY after "Find All" — plain Next/Find
  // just navigates + highlights on the sheet (matching WPS). Cleared on any new
  // query, tab switch, reopen, or replace.
  const [showList, setShowList] = useState(false);
  const [status, setStatus] = useState<Status | null>(null);
  const [isBusy, setIsBusy] = useState(false);
  // "Replace All" first pops a confirm ("Note") dialog, matching WPS.
  const [confirmAllOpen, setConfirmAllOpen] = useState(false);

  const firstInputRef = useRef<HTMLInputElement>(null);

  // Reset / refocus when opening or switching tab.
  useEffect(() => {
    if (open) {
      setTab(initialTab);
      setStatus(null);
      setResults([]);
      setShowList(false);
      setConfirmAllOpen(false);
      setTimeout(() => firstInputRef.current?.focus(), 80);
    }
  }, [open, initialTab]);

  // ESC closes
  useEffect(() => {
    if (!open) return;
    const handler = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", handler);
    return () => document.removeEventListener("keydown", handler);
  }, [open, onClose]);

  const buildBody = () => ({
    query: findText,
    match_case: matchCase,
    find_entire_cell: findEntireCell,
    look_in: lookIn,
    search_order: searchOrder,
    match_char_width: matchCharWidth,
    scope: within,
  });

  // Apply the replacement to a single matched value, honouring "Match case"
  // and "Find entire cell". Mirrors Excel/WPS: entire-cell mode swaps the whole
  // value; otherwise every (case-sensitive or -insensitive) occurrence.
  const applyReplacement = (value: string): string => {
    if (findEntireCell) {
      const eq = matchCase ? value === findText : value.toLowerCase() === findText.toLowerCase();
      return eq ? replaceText : value;
    }
    if (!findText) return value;
    if (matchCase) return value.split(findText).join(replaceText);
    // Case-insensitive: rebuild via a regex with the query escaped.
    const escaped = findText.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    return value.replace(new RegExp(escaped, "gi"), replaceText);
  };

  // Navigate to a match in the grid (does NOT close the panel).
  const goToMatch = (list: MatchResult[], idx: number) => {
    const m = list[idx];
    if (m) onGoTo?.(m.cell);
  };

  // Push the match set to the sheet so every occurrence is highlighted on the
  // canvas (the active one bordered). `idx < 0` (or empty list) clears it.
  const pushHighlight = (list: MatchResult[], idx: number) => {
    onHighlight?.(list.map((m) => ({ row: m.row, col: m.col })), list.length ? idx : -1);
  };

  const runSearch = async (): Promise<MatchResult[]> => {
    const res = await mutationFetcher<{ matches: FindMatchWire[] }>(
      `/api/sheets/sheets/${sheetId}/find`,
      { arg: { method: "POST", body: buildBody() } },
    );
    return (res.matches ?? []).map((m) => ({
      cell: m.cell,
      value: m.value,
      row: m.row,
      col: m.col,
      sheetName: m.sheet_name,
      formula: m.formula,
    }));
  };

  // "Next" — step to the next match (searching first if needed) and select it.
  const handleNext = async () => {
    if (!findText.trim()) return;
    setIsBusy(true);
    try {
      if (results.length === 0) {
        const m = await runSearch();
        setResults(m);
        if (m.length === 0) {
          setStatus({ text: NO_MATCH_MSG, error: true });
          pushHighlight([], -1);
          return;
        }
        setMatchIdx(0);
        setStatus({ text: `1 of ${m.length}` });
        pushHighlight(m, 0);
        goToMatch(m, 0);
      } else {
        const next = (matchIdx + 1) % results.length;
        setMatchIdx(next);
        setStatus({ text: `${next + 1} of ${results.length}` });
        pushHighlight(results, next);
        goToMatch(results, next);
      }
    } catch {
      setStatus({ text: "Search failed", error: true });
    } finally {
      setIsBusy(false);
    }
  };

  // "‹" — step to the previous match (wraps).
  const handlePrev = () => {
    if (results.length === 0) return;
    const prev = (matchIdx - 1 + results.length) % results.length;
    setMatchIdx(prev);
    setStatus({ text: `${prev + 1} of ${results.length}` });
    pushHighlight(results, prev);
    goToMatch(results, prev);
  };

  // "Find All" — list every match in the panel.
  const handleFindAll = async () => {
    if (!findText.trim()) return;
    setIsBusy(true);
    try {
      const m = await runSearch();
      setResults(m);
      setMatchIdx(0);
      setShowList(m.length > 0); // list is exclusive to Find All
      pushHighlight(m, m.length ? 0 : -1);
      if (m.length > 0) goToMatch(m, 0);
      setStatus(
        m.length === 0
          ? { text: NO_MATCH_MSG, error: true }
          : { text: `${m.length} match(es)` },
      );
    } catch {
      setStatus({ text: "Search failed", error: true });
    } finally {
      setIsBusy(false);
    }
  };

  // Replace is done CLIENT-SIDE through `onReplaceCells` (→ patchWithUndo) so
  // the canvas refreshes immediately and the edit is undoable. We still use the
  // backend `/find` to locate matches authoritatively (off-viewport cells too).
  const handleReplace = async (all: boolean) => {
    if (!findText.trim() || !onReplaceCells) return;
    setIsBusy(true);
    try {
      // Ensure we have an up-to-date match list.
      let list = results;
      if (list.length === 0) {
        list = await runSearch();
        setResults(list);
      }
      if (list.length === 0) {
        setStatus({ text: NO_REPLACE_MSG, error: true });
        return;
      }
      const targets = all ? list : [list[Math.min(matchIdx, list.length - 1)]];
      const updates = targets
        .map((m) => ({ row: m.row, col: m.col, value: applyReplacement(m.value) }))
        .filter((u, i) => u.value !== targets[i].value); // skip no-ops
      if (updates.length === 0) {
        setStatus({ text: NO_REPLACE_MSG, error: true });
        return;
      }
      await onReplaceCells(updates);
      setStatus({ text: `Replaced ${updates.length} occurrence(s)` });
      setResults([]); // matches are now stale
      setMatchIdx(0);
      setShowList(false);
      pushHighlight([], -1); // clear highlights — values changed
    } catch {
      setStatus({ text: all ? "Replace all failed" : "Replace failed", error: true });
    } finally {
      setIsBusy(false);
    }
  };

  const handleGoToSubmit = () => {
    const ref = gotoRef.trim();
    if (!ref) return;
    onGoTo?.(ref);
    onClose();
  };

  if (!open || typeof window === "undefined") return null;

  const isGoto = tab === "goto";

  const content = (
    // Non-modal, top-right docked panel (no backdrop) — matches WPS.
    <div
      className={`fixed right-7 top-[96px] z-[1400] flex flex-col rounded-md border border-[#e2e2e2] bg-white shadow-[0_8px_28px_rgba(0,0,0,0.16)] [font-family:"Segoe_UI",system-ui,sans-serif] ${
        showList ? "w-[560px]" : "w-[400px]"
      }`}
      role="dialog"
      aria-label="Find and Replace"
    >
      {/* Tabs + close */}
      <div className="flex items-center justify-between border-b border-[#efefef] pl-4 pr-2">
        <div className="flex items-stretch gap-5">
          {(["find", "replace", "goto"] as const).map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => {
                setTab(t);
                setStatus(null);
                setShowList(false);
                pushHighlight([], -1); // clear sheet highlights on tab switch
              }}
              className={`relative flex h-9 items-center border-0 bg-transparent text-[13px] ${
                tab === t ? "font-semibold text-[#1f1f1f]" : "text-[#5e5e5e]"
              }`}
            >
              {t === "find" ? "Find" : t === "replace" ? "Replace" : "Go To"}
              {tab === t && (
                <span className="absolute -bottom-px left-0 h-0.5 w-full bg-[#2C7AFF]" />
              )}
            </button>
          ))}
        </div>
        <button
          type="button"
          onClick={onClose}
          className="flex h-7 w-7 items-center justify-center rounded-[3px] border-0 bg-transparent text-[#666] hover:bg-[#f1f1f1] hover:text-[#1f1f1f]"
          aria-label="Close"
        >
          <svg height="14" width="14" viewBox="0 0 2048 2048" fill="currentColor">
            <path d="M334 334q19-19 45-19 27 0 46 19l535 535 535-535q19-19 46-19 27 0 45 19 19 19 19 45 0 27-19 46l-535 535 535 535q19 19 19 46 0 27-19 45-19 19-45 19-27 0-46-19l-535-535-535 535q-19 19-46 19-27 0-45-19-19-19-19-45 0-27 19-46l535-535-535-535q-19-19-19-46 0-27 19-45z" />
          </svg>
        </button>
      </div>

      {/* Body */}
      <div className="flex flex-col gap-3 px-4 py-3.5">
        {isGoto ? (
          <div className="flex items-center gap-3">
            <label className="w-12 shrink-0 text-[13px] text-[#1f1f1f]">Reference</label>
            <input
              ref={firstInputRef}
              type="text"
              className={inputCls}
              placeholder="e.g. A1 or B2:C5"
              value={gotoRef}
              onChange={(e) => setGotoRef(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  handleGoToSubmit();
                }
              }}
            />
          </div>
        ) : (
          <>
            {/* Find row */}
            <div className="flex items-center gap-3">
              <label className="w-12 shrink-0 text-[13px] text-[#1f1f1f]">Find</label>
              <input
                ref={tab === "find" ? firstInputRef : undefined}
                type="text"
                className={inputCls}
                placeholder="Insert text"
                value={findText}
                onChange={(e) => {
                  setFindText(e.target.value);
                  setStatus(null);
                  setResults([]);
                  setMatchIdx(0);
                  setShowList(false);
                  pushHighlight([], -1); // clear stale sheet highlights
                }}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    void handleNext();
                  }
                }}
                maxLength={255}
              />
            </div>

            {/* Replace row */}
            {tab === "replace" && (
              <div className="flex items-center gap-3">
                <label className="w-12 shrink-0 text-[13px] text-[#1f1f1f]">Replace</label>
                <input
                  type="text"
                  className={inputCls}
                  placeholder="Insert text"
                  value={replaceText}
                  onChange={(e) => setReplaceText(e.target.value)}
                  maxLength={255}
                />
              </div>
            )}

            {/* Within row */}
            <div className="flex items-center gap-3">
              <label className="w-12 shrink-0 text-[13px] text-[#1f1f1f]">Within</label>
              <div className="flex items-center gap-5">
                {(["sheet", "workbook"] as const).map((s) => (
                  <label key={s} className="flex cursor-pointer items-center gap-1.5 text-[13px] text-[#1f1f1f]">
                    <input
                      type="radio"
                      name="find-within"
                      checked={within === s}
                      onChange={() => setWithin(s)}
                      className="h-3.5 w-3.5 accent-[#2C7AFF]"
                    />
                    <span className="capitalize">{s}</span>
                  </label>
                ))}
              </div>
            </div>

            {/* Expanded "More" options (Search / Look in / checkboxes) — matches
                the WPS reference. Rendered above the More↔Less toggle. */}
            {moreOpen && (
              <div className="flex flex-col gap-2.5">
                <div className="flex items-center gap-3">
                  <label className="w-12 shrink-0 text-[13px] text-[#1f1f1f]">Search</label>
                  <div className="flex-1">
                    <CustomSelect
                      value={searchOrder}
                      options={[
                        { value: "by_rows", label: "By Rows" },
                        { value: "by_cols", label: "By Columns" },
                      ]}
                      onChange={(v) => setSearchOrder(v as "by_rows" | "by_cols")}
                      ariaLabel="Search order"
                    />
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <label className="w-12 shrink-0 text-[13px] text-[#1f1f1f]">Look in</label>
                  <div className="flex-1">
                    <CustomSelect
                      value={lookIn}
                      options={[
                        { value: "all", label: "All" },
                        { value: "formulas", label: "Formulas" },
                        { value: "values", label: "Values" },
                      ]}
                      onChange={(v) => setLookIn(v as "all" | "formulas" | "values")}
                      ariaLabel="Look in"
                    />
                  </div>
                </div>
                <div className="flex flex-col gap-2 pl-[60px]">
                  {[
                    { label: "Find entire cell", value: findEntireCell, set: setFindEntireCell },
                    { label: "Match case", value: matchCase, set: setMatchCase },
                    { label: "Match character width", value: matchCharWidth, set: setMatchCharWidth },
                  ].map(({ label, value, set }) => (
                    <label key={label} className="flex w-fit cursor-pointer items-center gap-1.5 text-[13px] text-[#1f1f1f]">
                      <input
                        type="checkbox"
                        checked={value}
                        onChange={(e) => set(e.target.checked)}
                        className="h-3.5 w-3.5 accent-[#2C7AFF]"
                      />
                      {label}
                    </label>
                  ))}
                </div>
              </div>
            )}

            {/* More ↔ Less toggle (bordered button, bottom-left — per reference). */}
            <button
              type="button"
              onClick={() => setMoreOpen((v) => !v)}
              className="flex w-fit items-center gap-1 rounded-[3px] border border-[#d0d0d0] bg-white px-2.5 py-1 text-[13px] text-[#1f1f1f] hover:bg-[#f1f1f1]"
            >
              {moreOpen ? "Less" : "More"}
              <svg
                width="12"
                height="12"
                viewBox="0 0 16 16"
                fill="none"
                stroke="currentColor"
                strokeWidth={1.4}
                className={`transition-transform ${moreOpen ? "rotate-180" : ""}`}
              >
                <path d="M4 6l4 4 4-4" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </button>

            {/* Informational status (e.g. "1 of 3"). Hidden when the Find All
                results list is shown — that has its own "Cells found" footer.
                Errors render in red at the bottom (see the banner after footer). */}
            {status && !status.error && !showList && (
              <div className="rounded-[3px] border border-[#edebe9] bg-[#f7f7f7] px-2.5 py-1.5 text-[12px] text-[#323130]">
                {status.text}
              </div>
            )}

            {/* Results list — shown ONLY after "Find All" (plain Next/Find just
                highlights + selects the first match on the sheet). Sheet · Cell ·
                Value (match highlighted) · Formula; clicking a row jumps to it. */}
            {showList && results.length > 0 && (
              <div className="flex flex-col gap-2">
                {/* Exact Match (active) · Fuzzy Search (AI — deferred) */}
                <div className="flex items-center gap-5 border-b border-[#e5e6eb]">
                  <span className="relative flex h-8 items-center text-[13px] font-semibold text-[#2C7AFF]">
                    Exact Match {results.length}
                    <span className="absolute -bottom-px left-0 h-0.5 w-full bg-[#2C7AFF]" />
                  </span>
                  <span className="flex h-8 cursor-not-allowed items-center gap-1.5 text-[13px] text-[#9aa0a6]" title="Coming soon">
                    Fuzzy Search
                    <span className="rounded-[3px] bg-[#efe7fb] px-1 py-0.5 text-[10px] font-semibold leading-none text-[#7c3aed]">
                      AI
                    </span>
                  </span>
                </div>

                <div className="overflow-auto rounded-md border border-[#e5e6eb]" style={{ maxHeight: 200 }}>
                  <table className="w-full border-collapse text-[12px]">
                    <thead>
                      <tr className="bg-[#f5f6f7] text-left text-[#646a73]">
                        <th className="whitespace-nowrap px-3 py-1.5 font-normal">Sheet</th>
                        <th className="whitespace-nowrap px-3 py-1.5 font-normal">Cell</th>
                        <th className="whitespace-nowrap px-3 py-1.5 font-normal">Value</th>
                        <th className="whitespace-nowrap px-3 py-1.5 font-normal">Formula</th>
                      </tr>
                    </thead>
                    <tbody>
                      {results.map((r, i) => (
                        <tr
                          key={`${r.sheetName}-${r.cell}-${i}`}
                          onClick={() => {
                            setMatchIdx(i);
                            setStatus({ text: `${i + 1} of ${results.length}` });
                            pushHighlight(results, i);
                            goToMatch(results, i);
                          }}
                          className={`cursor-pointer border-t border-[#f0f0f0] ${
                            i === matchIdx ? "bg-[#e9eaec]" : "hover:bg-[#f7f7f8]"
                          }`}
                        >
                          <td className="whitespace-nowrap px-3 py-1.5 text-[#1f2329]">{r.sheetName}</td>
                          <td className="whitespace-nowrap px-3 py-1.5 text-[#1f2329]">
                            ${colLetter(r.col)}${r.row}
                          </td>
                          <td className="max-w-[180px] truncate px-3 py-1.5 text-[#1f2329]">
                            {highlightMatches(r.value, findText, matchCase, findEntireCell)}
                          </td>
                          <td className="max-w-[160px] truncate px-3 py-1.5 text-[#646a73]">{r.formula}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                <span className="text-[12px] text-[#646a73]">Cells found: {results.length}</span>
              </div>
            )}
          </>
        )}
      </div>

      {/* Footer */}
      <div className="flex items-center justify-end gap-1.5 px-4 pb-3.5">
        {isGoto ? (
          <button type="button" className={btnPrimaryCls} onClick={handleGoToSubmit} disabled={!gotoRef.trim()}>
            Go To
          </button>
        ) : (
          <>
            {tab === "replace" && (
              <>
                <button type="button" className={btnTextCls} onClick={() => setConfirmAllOpen(true)} disabled={!findText.trim() || isBusy}>
                  Replace all
                </button>
                <button type="button" className={btnTextCls} onClick={() => void handleReplace(false)} disabled={!findText.trim() || isBusy}>
                  Replace
                </button>
              </>
            )}
            <button type="button" className={btnTextCls} onClick={() => void handleFindAll()} disabled={!findText.trim() || isBusy}>
              Find All
            </button>
            <button
              type="button"
              onClick={handlePrev}
              disabled={results.length === 0 || isBusy}
              aria-label="Previous match"
              className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-[3px] border border-[#d0d0d0] bg-white text-[#1f1f1f] hover:bg-[#f1f1f1] disabled:cursor-not-allowed disabled:opacity-40"
            >
              <svg width="12" height="12" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth={1.6}>
                <path d="M10 4L6 8l4 4" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </button>
            <button type="button" className={btnPrimaryCls} onClick={() => void handleNext()} disabled={!findText.trim() || isBusy}>
              Next
              <svg width="12" height="12" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth={1.6}>
                <path d="M6 4l4 4-4 4" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </button>
          </>
        )}
      </div>

      {/* Error banner — red, divider above, full-width at the bottom. Shown when
          a search finds nothing ("No data found…") or an operation fails. */}
      {status?.error && (
        <div className="border-t border-[#efefef] px-4 py-2.5 text-[13px] text-[#c42b1c]">
          {status.text}
        </div>
      )}
    </div>
  );

  // "Note" confirmation for Replace All (WPS reference). Centered, with a
  // backdrop, above the docked Find/Replace panel.
  const confirmModal = confirmAllOpen ? (
    <div
      className='fixed inset-0 z-[1500] flex items-center justify-center bg-black/30 [font-family:"Segoe_UI",system-ui,sans-serif]'
      onMouseDown={() => setConfirmAllOpen(false)}
    >
      <div
        onMouseDown={(e) => e.stopPropagation()}
        className="w-[440px] rounded-lg bg-white p-5 shadow-[0_16px_48px_rgba(0,0,0,0.2)]"
        role="alertdialog"
        aria-label="Note"
      >
        <div className="mb-2.5 flex items-center justify-between">
          <h2 className="text-[15px] font-semibold text-[#1f1f1f]">Note</h2>
          <button
            type="button"
            onClick={() => setConfirmAllOpen(false)}
            aria-label="Close"
            className="flex h-6 w-6 items-center justify-center rounded text-[#666] hover:bg-gray-100"
          >
            <svg viewBox="0 0 16 16" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="1.4">
              <path d="M4 4l8 8M12 4l-8 8" strokeLinecap="round" />
            </svg>
          </button>
        </div>
        <p className="text-[13px] leading-6 text-[#1f1f1f]">
          Are you sure you want to replace &ldquo;{findText}&rdquo; in this{" "}
          {within === "workbook" ? "workbook" : "sheet"} with &ldquo;{replaceText}&rdquo;?
        </p>
        <div className="mt-5 flex justify-end gap-2">
          <button
            type="button"
            onClick={() => setConfirmAllOpen(false)}
            className="h-8 rounded-md border border-[#dcdfe5] bg-white px-4 text-[13px] text-[#1f1f1f] hover:bg-gray-50"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={() => {
              setConfirmAllOpen(false);
              void handleReplace(true);
            }}
            className="h-8 rounded-md bg-[#2C72E0] px-5 text-[13px] font-medium text-white hover:bg-[#245fc0]"
          >
            OK
          </button>
        </div>
      </div>
    </div>
  ) : null;

  return createPortal(
    <>
      {content}
      {confirmModal}
    </>,
    document.body,
  );
}

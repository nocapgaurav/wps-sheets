"use client";

/**
 * WPS-style header filter popover — pixel target: screencap 6:11:13 PM.
 *
 * Layout:
 *   [Ascending] [Descending] [Color Sort]
 *   ─── By Item ── By Color ── By Condition ───
 *   [search icon ▾ Search]                [Name ↑ Count ↓ ⚙]
 *   ☑ All(N) | Invert Selection
 *   ☑ (Blanks) (count)
 *   ☑ value 1 (count)
 *   …
 *   ─── Filter visible to everyone ─────────── [toggle]
 *   [Clear]                       [Cancel] [OK]
 *
 * Scope for this build: By Item tab fully functional (search + multi-select
 * + invert + (Blanks)). By Color / By Condition tabs render as disabled
 * placeholders — adding them requires cell-color tracking that's deferred.
 * The Ascending / Descending shortcuts at the top fire the existing
 * single-column sort handler.
 */

import { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import type { Cell } from "@/sheets/types/Cell";
import type { ColumnConditionWire } from "@/sheets/types/FilterState";
import { ByColorTab } from "./HeaderFilterAdvancedTabs";
import { ByConditionTab, EMPTY_CLAUSE, type ConditionClause } from "./ByConditionTab";
import {
  extractColumnColors,
  colorAllowedValues,
  matchesSearch,
  type CondJoiner,
  type SearchMode,
} from "./filterPredicates";
import {
  TopActionBtn,
  TabBtn,
  SortToggle,
  SettingsItem,
  SearchMethodMenu,
  SearchTableIcon,
  ChevronIcon,
  SettingsListIcon,
  EmptyState,
  FilterToast,
} from "./HeaderFilterControls";

interface HeaderFilterPopoverProps {
  open: boolean;
  /** Anchor point (column header's bounding rect) for positioning. */
  anchorRect: DOMRect | null;
  /** All cells in the active sheet — used to derive unique column values. */
  cells: Cell[];
  /** 1-indexed column being filtered. */
  columnIdx: number;
  /** Optional row range to limit the value list (typically the filter range). */
  rowRange?: { startRow: number; endRow: number };
  /** Currently-applied filter — null means "no filter / show all". A column
   *  carries EITHER a By-Item allowed-values list OR a By-Condition filter. */
  currentFilter:
    | { allowedValues: string[] }
    | { condition: ColumnConditionWire }
    | null;
  /** Initial value for the "Filter visible to everyone" toggle (default false). */
  defaultFilterVisibleToEveryone?: boolean;
  onClose: () => void;
  onApply: (
    filter: { allowedValues: string[] } | { condition: ColumnConditionWire } | null,
  ) => void;
  onSort: (direction: "asc" | "desc") => void;
}

type Tab = "item" | "color" | "condition";
type SortKey = "name" | "count";

export function HeaderFilterPopover({
  open,
  anchorRect,
  cells,
  columnIdx,
  rowRange,
  currentFilter,
  defaultFilterVisibleToEveryone = false,
  onClose,
  onApply,
  onSort,
}: HeaderFilterPopoverProps) {
  const ref = useRef<HTMLDivElement>(null);
  const searchBtnRef = useRef<HTMLButtonElement>(null);
  const [activeTab, setActiveTab] = useState<Tab>("item");
  const [search, setSearch] = useState("");
  // Search-method dropdown (anchored to the search-table button). WPS default
  // is "any" keyword. (Pinyin search is WPS-only / not in Excel — disabled.)
  const [searchMode, setSearchMode] = useState<SearchMode>("any");
  const [searchMenuOpen, setSearchMenuOpen] = useState(false);
  const [sortKey, setSortKey] = useState<SortKey>("name");
  // Each sort key remembers its own direction (WPS shows Name ↑ / Count ↓
  // independently). The active key's direction drives the value list.
  const [nameAsc, setNameAsc] = useState(true);
  const [countAsc, setCountAsc] = useState(false);
  const sortAsc = sortKey === "name" ? nameAsc : countAsc;
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [filterVisibleToEveryone, setFilterVisibleToEveryone] = useState(defaultFilterVisibleToEveryone);
  // Row hovered in the value list → shows the "Filter this item only" action.
  const [hoveredValue, setHoveredValue] = useState<string | null>(null);
  // Settings menu (⚙ beside Count) + its two toggles.
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [showFilters, setShowFilters] = useState(false);
  const [keepSelected, setKeepSelected] = useState(false);
  // Transient green toast for the "Filter visible to everyone" switch.
  const [toggleToast, setToggleToast] = useState<string | null>(null);

  useEffect(() => {
    if (!toggleToast) return;
    const t = setTimeout(() => setToggleToast(null), 2000);
    return () => clearTimeout(t);
  }, [toggleToast]);

  // By Condition state — two clauses joined by And/Or (rl_excel parity). Both
  // start "None"; an unspecified clause is a no-op on apply.
  const [cond1, setCond1] = useState<ConditionClause>(EMPTY_CLAUSE);
  const [cond2, setCond2] = useState<ConditionClause>(EMPTY_CLAUSE);
  const [condJoiner, setCondJoiner] = useState<CondJoiner>("and");

  // By Color state.
  const [colorMode, setColorMode] = useState<"fill" | "font">("fill");
  const [fillSelected, setFillSelected] = useState<Set<string>>(new Set());
  const [fontSelected, setFontSelected] = useState<Set<string>>(new Set());

  const colorInfo = useMemo(
    () => extractColumnColors(cells, columnIdx, rowRange, 1),
    [cells, columnIdx, rowRange],
  );

  // Build unique-value list + counts from the column's cells. The header row
  // (the row carrying the filter arrow) is always excluded so its label
  // doesn't appear as a checkable value — matching WPS and the row-hiding
  // logic in `computeHiddenRows` which never hides the header.
  // When `rowRange` is set, the caller has already advanced startRow past the
  // header, so the actual header row sits at `rowRange.startRow - 1`. With no
  // range we fall back to row 1 (the sheet's first row).
  const valueRows = useMemo(() => {
    const headerRow = rowRange ? rowRange.startRow - 1 : 1;
    const counts = new Map<string, number>();
    let blanks = 0;
    for (const c of cells) {
      if (c.col !== columnIdx) continue;
      if (c.row === headerRow) continue;
      if (rowRange && (c.row < rowRange.startRow || c.row > rowRange.endRow)) continue;
      const raw = c.computed_value ?? c.value;
      if (raw == null || raw === "") {
        blanks += 1;
        continue;
      }
      const key = String(raw);
      counts.set(key, (counts.get(key) ?? 0) + 1);
    }
    const rows: { value: string; isBlank: boolean; count: number }[] = [];
    if (blanks > 0) rows.push({ value: "(Blanks)", isBlank: true, count: blanks });
    for (const [v, n] of counts) rows.push({ value: v, isBlank: false, count: n });
    return rows;
  }, [cells, columnIdx, rowRange]);

  const totalCount = useMemo(
    () => valueRows.reduce((acc, r) => acc + r.count, 0),
    [valueRows],
  );

  // Seed state on open. A persisted "By Condition" filter reopens ON the
  // Condition tab with its clauses restored (rl_excel parity); a "By Item"
  // filter restores its checked values; otherwise everything is checked.
  const savedCondition =
    currentFilter && "condition" in currentFilter ? currentFilter.condition : null;
  const savedAllowed =
    currentFilter && "allowedValues" in currentFilter ? currentFilter.allowedValues : null;
  useEffect(() => {
    if (!open) return;
    if (savedAllowed && savedAllowed.length > 0) {
      setSelected(new Set(savedAllowed));
    } else {
      setSelected(new Set(valueRows.map((r) => r.value)));
    }
    setSearch("");
    setSearchMode("any");
    setSearchMenuOpen(false);
    setFilterVisibleToEveryone(defaultFilterVisibleToEveryone);
    // Restore the saved condition (or reset to empty) + pick the right tab.
    if (savedCondition) {
      setCond1({ op: savedCondition.op1, va: savedCondition.v1a, vb: savedCondition.v1b });
      setCond2({ op: savedCondition.op2, va: savedCondition.v2a, vb: savedCondition.v2b });
      setCondJoiner(savedCondition.joiner);
      setActiveTab("condition");
    } else {
      setCond1(EMPTY_CLAUSE);
      setCond2(EMPTY_CLAUSE);
      setCondJoiner("and");
      setActiveTab("item");
    }
    // Color tab defaults to all-selected (no filter).
    setColorMode("fill");
    setFillSelected(new Set(colorInfo.fill.map((c) => c.key)));
    setFontSelected(new Set(colorInfo.font.map((c) => c.key)));
  }, [open, savedAllowed, savedCondition, valueRows, defaultFilterVisibleToEveryone, colorInfo]);

  // Outside-click + Escape. CAPTURE phase: the grid's own mousedown handlers
  // (cell selection) can stop propagation, so a bubble-phase listener may never
  // fire — leaving the popover open and stale over the new selection. Capture
  // runs before those handlers, so clicking ANY cell reliably dismisses it.
  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      const target = e.target as Element;
      // The search-method menu AND the By-Condition operator/value dropdowns are
      // portaled to <body> (outside `ref`) so they aren't clipped by the card's
      // overflow:hidden — ignore mousedowns within them, otherwise picking an
      // operator/value would close the whole dialog before the click registers.
      if (
        ref.current?.contains(target) ||
        target.closest?.("[data-search-method-menu]") ||
        target.closest?.("[data-bycondition-menu]")
      ) {
        return;
      }
      onClose();
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    const t = setTimeout(() => document.addEventListener("mousedown", onDown, true), 0);
    document.addEventListener("keydown", onKey);
    return () => {
      clearTimeout(t);
      document.removeEventListener("mousedown", onDown, true);
      document.removeEventListener("keydown", onKey);
    };
  }, [open, onClose]);

  const filtered = useMemo(() => {
    const list = valueRows.filter((r) => matchesSearch(r.value, search, searchMode));
    list.sort((a, b) => {
      // (Blanks) always at the top
      if (a.isBlank !== b.isBlank) return a.isBlank ? -1 : 1;
      // Name sort is numeric-aware (rl_excel: 2,3,32,34,323,3322 — not string
      // order). Pure-number values compare by value; otherwise natural sort.
      let cmp: number;
      if (sortKey === "name") {
        const na = Number(a.value);
        const nb = Number(b.value);
        const bothNum =
          a.value.trim() !== "" && b.value.trim() !== "" && !Number.isNaN(na) && !Number.isNaN(nb);
        cmp = bothNum
          ? na - nb
          : a.value.localeCompare(b.value, undefined, { numeric: true, sensitivity: "base" });
      } else {
        cmp = a.count - b.count;
      }
      return sortAsc ? cmp : -cmp;
    });
    return list;
  }, [valueRows, search, searchMode, sortKey, sortAsc]);

  const allChecked = selected.size === valueRows.length && valueRows.length > 0;
  const someChecked = selected.size > 0 && !allChecked;

  if (!open || !anchorRect || typeof document === "undefined") return null;

  const POP_W = 384;
  const POP_H = 560;
  const left = Math.min(
    anchorRect.left,
    (typeof window !== "undefined" ? window.innerWidth : 1280) - POP_W - 8,
  );
  const top = Math.min(
    anchorRect.bottom + 2,
    (typeof window !== "undefined" ? window.innerHeight : 720) - POP_H - 8,
  );

  // Apply ALL when the resulting allow-list covers every row value → no filter.
  const applyAllowed = (allowed: string[]) => {
    if (allowed.length >= valueRows.length) onApply(null);
    else onApply({ allowedValues: allowed });
  };

  const handleApplyOk = () => {
    if (activeTab === "item") {
      if (selected.size === valueRows.length) onApply(null);
      else onApply({ allowedValues: Array.from(selected) });
    } else if (activeTab === "condition") {
      // Persist the condition itself (re-evaluated per row by computeHiddenRows).
      // A clause is active only with both an operator AND a value, so leaving
      // everything "None" clears the filter.
      const active1 = cond1.op != null && cond1.va.trim() !== "";
      const active2 = cond2.op != null && cond2.va.trim() !== "";
      if (!active1 && !active2) {
        onApply(null);
      } else {
        onApply({
          condition: {
            op1: (cond1.op ?? "eq"),
            v1a: cond1.va,
            v1b: cond1.vb,
            joiner: condJoiner,
            op2: cond2.op,
            v2a: cond2.va,
            v2b: cond2.vb,
          },
        });
      }
    } else {
      // color
      const keys = colorMode === "fill" ? fillSelected : fontSelected;
      const map = colorMode === "fill" ? colorInfo.valuesByFill : colorInfo.valuesByFont;
      applyAllowed(colorAllowedValues(map, keys));
    }
    onClose();
  };

  return createPortal(
    <div
      ref={ref}
      style={{
        position: "fixed",
        top,
        left,
        width: POP_W,
        // Fixed height (not maxHeight) so the popover stays a stable size
        // regardless of how many values match — the value list scrolls inside.
        height: POP_H,
        maxHeight: "calc(100vh - 16px)",
        background: "#fff",
        border: "1px solid rgba(13,13,13,0.12)",
        borderRadius: 8,
        boxShadow: "0 12px 48px rgba(0,0,0,0.2)",
        zIndex: 100000,
        display: "flex",
        flexDirection: "column",
        fontFamily: "-apple-system, system-ui, 'Segoe UI', Roboto, sans-serif",
        fontSize: 13,
        padding: 16,
        boxSizing: "border-box",
      }}
    >
      {/* Top action row: Ascending / Descending / Color Sort */}
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 6 }}>
        <TopActionBtn label="Ascending" onClick={() => { onSort("asc"); onClose(); }} icon="A↓" />
        <TopActionBtn label="Descending" onClick={() => { onSort("desc"); onClose(); }} icon="Z↓" />
        <TopActionBtn label="Color Sort" onClick={() => { /* deferred */ }} icon="◧↓" disabled />
      </div>

      {/* Tabs */}
      <div style={{ display: "flex", gap: 24, marginTop: 12, borderBottom: "1px solid #e5e6eb" }}>
        <TabBtn active={activeTab === "item"} onClick={() => setActiveTab("item")}>By Item</TabBtn>
        <TabBtn active={activeTab === "color"} onClick={() => setActiveTab("color")} disabled>By Color</TabBtn>
        <TabBtn active={activeTab === "condition"} onClick={() => setActiveTab("condition")}>By Condition</TabBtn>
      </div>

      {/* Card */}
      <div
        style={{
          marginTop: 12,
          flex: 1,
          minHeight: 0,
          background: "#fff",
          border: "1px solid #e5e6eb",
          borderRadius: 6,
          display: "flex",
          flexDirection: "column",
          overflow: "hidden",
        }}
      >
        {/* Search + sort toggles — only the By Item tab has a value search. */}
        {activeTab === "item" && (
        <div
          style={{
            position: "relative",
            display: "flex",
            alignItems: "center",
            padding: "6px 8px",
            borderBottom: "1px solid #f0f0f0",
            gap: 8,
          }}
        >
          {/* Search-method dropdown trigger (search-table icon + chevron) */}
          <div style={{ position: "relative", flexShrink: 0 }}>
            <button
              ref={searchBtnRef}
              type="button"
              aria-label="Search methods"
              onClick={() => setSearchMenuOpen((v) => !v)}
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 2,
                height: 24,
                padding: "0 3px",
                border: "none",
                borderRadius: 4,
                background: searchMenuOpen ? "#f3f4f6" : "transparent",
                cursor: "pointer",
              }}
            >
              <SearchTableIcon />
              <ChevronIcon open={searchMenuOpen} />
            </button>
            {searchMenuOpen && (
              <SearchMethodMenu
                anchorRect={searchBtnRef.current?.getBoundingClientRect() ?? null}
                mode={searchMode}
                onClose={() => setSearchMenuOpen(false)}
                onSelectMode={(m) => {
                  setSearchMode(m);
                  setSearchMenuOpen(false);
                }}
              />
            )}
          </div>
          <input
            type="text"
            value={search}
            onChange={(e) => {
              const next = e.target.value;
              setSearch(next);
              // Clearing the search box re-ticks every value — WPS behaviour
              // so the user gets the full unfiltered list back without
              // having to click "All" manually after exploring a search.
              if (next === "" && search !== "") {
                setSelected(new Set(valueRows.map((r) => r.value)));
              }
            }}
            style={{
              flex: "1 1 0%",
              // minWidth:0 lets the input shrink below its intrinsic content
              // width inside a flex container, otherwise the fixed-width
              // siblings (Name/Count/Settings) can be pushed past the card's
              // right edge and clipped by `overflow:hidden`.
              minWidth: 0,
              border: "none",
              outline: "none",
              fontSize: 13,
              color: "#1f2329",
              background: "transparent",
              marginLeft: 4,
            }}
          />
          <SortToggle
            label="Name"
            active={sortKey === "name"}
            ascending={nameAsc}
            onClick={() => {
              if (sortKey === "name") setNameAsc((v) => !v);
              else setSortKey("name");
            }}
          />
          <SortToggle
            label="Count"
            active={sortKey === "count"}
            ascending={countAsc}
            onClick={() => {
              if (sortKey === "count") setCountAsc((v) => !v);
              else setSortKey("count");
            }}
          />
          {/* ⚙ settings → Show filters / Keep selected when expanding panel.
              Visually present but inert per WPS parity — the underlying
              toggles aren't shipped yet. We use `pointer-events: none` +
              `aria-disabled` instead of the `disabled` attribute because some
              browsers' UA stylesheet greys out disabled <button> children
              with a high-specificity color override, swallowing the icon. */}
          <button
            type="button"
            aria-label="Filter settings"
            aria-disabled
            title="Not available"
            tabIndex={-1}
            style={{
              display: "inline-flex",
              alignItems: "center",
              justifyContent: "center",
              width: 22,
              height: 22,
              borderRadius: 4,
              border: "none",
              background: "transparent",
              // `not-allowed` cursor needs to actually receive pointer events,
              // so we keep them enabled and just don't wire a click handler.
              cursor: "not-allowed",
              color: "#646a73",
              flexShrink: 0,
              // Visibly faded so the user reads it as inert at a glance.
              opacity: 0.45,
            }}
          >
            <SettingsListIcon />
          </button>
          {settingsOpen && (
            <>
              <div
                onClick={() => setSettingsOpen(false)}
                style={{ position: "fixed", inset: 0, zIndex: 1 }}
              />
              <div
                style={{
                  position: "absolute",
                  top: 34,
                  right: 4,
                  zIndex: 2,
                  width: 248,
                  background: "#fff",
                  border: "1px solid #e5e6eb",
                  borderRadius: 6,
                  boxShadow: "0 6px 20px rgba(0,0,0,0.14)",
                  padding: 4,
                }}
              >
                <SettingsItem
                  label="Show filters"
                  checked={showFilters}
                  onClick={() => {
                    setShowFilters((v) => !v);
                    setSettingsOpen(false);
                  }}
                />
                <SettingsItem
                  label="Keep selected when expanding panel"
                  checked={keepSelected}
                  onClick={() => {
                    setKeepSelected((v) => !v);
                    setSettingsOpen(false);
                  }}
                />
              </div>
            </>
          )}
        </div>
        )}

        {activeTab === "item" && (
          <>
            {/* All + Invert row (hidden when the search yields no matches) */}
            {filtered.length > 0 && (
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: 12,
                padding: "6px 10px",
                borderBottom: "1px solid #f0f0f0",
              }}
            >
              <label style={{ display: "inline-flex", alignItems: "center", gap: 6, cursor: "pointer", fontWeight: 500 }}>
                <input
                  type="checkbox"
                  checked={allChecked}
                  ref={(el) => { if (el) el.indeterminate = someChecked; }}
                  onChange={() => {
                    if (allChecked) setSelected(new Set());
                    else setSelected(new Set(valueRows.map((r) => r.value)));
                  }}
                  style={{ width: 14, height: 14, cursor: "pointer", accentColor: "#1768d0" }}
                />
                <span>All({totalCount})</span>
              </label>
              <button
                type="button"
                onClick={() => {
                  const next = new Set<string>();
                  for (const r of valueRows) if (!selected.has(r.value)) next.add(r.value);
                  setSelected(next);
                }}
                style={{
                  border: "none",
                  background: "transparent",
                  fontSize: 13,
                  color: "#1f2329",
                  cursor: "pointer",
                  fontWeight: 500,
                  padding: 0,
                }}
              >
                Invert Selection
              </button>
            </div>
            )}

            {/* Value list */}
            <div style={{ flex: 1, overflowY: "auto", padding: "4px 10px", display: "flex", flexDirection: "column" }}>
              {filtered.length === 0 ? (
                <EmptyState onTrySearch={() => setSearchMenuOpen(true)} />
              ) : (
                filtered.map((r) => {
                  const showPill = hoveredValue === r.value || showFilters;
                  return (
                    <div
                      key={r.value}
                      onMouseEnter={() => setHoveredValue(r.value)}
                      onMouseLeave={() =>
                        setHoveredValue((h) => (h === r.value ? null : h))
                      }
                      style={{
                        display: "flex",
                        alignItems: "center",
                        gap: 8,
                        padding: "3px 4px",
                        borderRadius: 4,
                        fontSize: 13,
                        color: r.isBlank ? "#646a73" : "#1f2329",
                        background: showPill ? "#f5f6f7" : "transparent",
                      }}
                    >
                      <label
                        style={{
                          display: "inline-flex",
                          alignItems: "center",
                          gap: 8,
                          minWidth: 0,
                          maxWidth: "100%",
                          cursor: "pointer",
                        }}
                      >
                        <input
                          type="checkbox"
                          checked={selected.has(r.value)}
                          onChange={() => {
                            const next = new Set(selected);
                            if (next.has(r.value)) next.delete(r.value);
                            else next.add(r.value);
                            setSelected(next);
                          }}
                          style={{ width: 14, height: 14, cursor: "pointer", accentColor: "#1768d0" }}
                        />
                        <span
                          style={{
                            overflow: "hidden",
                            textOverflow: "ellipsis",
                            whiteSpace: "nowrap",
                            // Sized to content so the (N) count chip can sit
                            // immediately to the right of the value text
                            // instead of being pushed to the row's right edge.
                            maxWidth: 220,
                          }}
                        >
                          {r.value}
                        </span>
                      </label>
                      {showPill ? (
                        <button
                          type="button"
                          title="Filter this item only"
                          onClick={(e) => {
                            e.stopPropagation();
                            // WPS parity: immediately apply a single-value
                            // allow-list and close the popover. The grid then
                            // shows the header row plus exactly `r.count` rows
                            // — no extra "OK" click needed.
                            setSelected(new Set([r.value]));
                            applyAllowed([r.value]);
                            onClose();
                          }}
                          style={{
                            flexShrink: 0,
                            height: 22,
                            padding: "0 8px",
                            background: "#2563eb",
                            color: "#fff",
                            border: "none",
                            borderRadius: 4,
                            fontSize: 12,
                            cursor: "pointer",
                            whiteSpace: "nowrap",
                          }}
                        >
                          Filter this item only
                        </button>
                      ) : (
                        <span style={{ color: "#646a73", fontSize: 12 }}>({r.count})</span>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          </>
        )}

        {activeTab === "color" && (
          <ByColorTab
            mode={colorMode}
            setMode={setColorMode}
            fillColors={colorInfo.fill}
            fontColors={colorInfo.font}
            selected={colorMode === "fill" ? fillSelected : fontSelected}
            toggle={(key) => {
              const set = colorMode === "fill" ? fillSelected : fontSelected;
              const next = new Set(set);
              if (next.has(key)) next.delete(key);
              else next.add(key);
              (colorMode === "fill" ? setFillSelected : setFontSelected)(next);
            }}
          />
        )}
        {activeTab === "condition" && (
          <ByConditionTab
            values={valueRows.filter((r) => !r.isBlank).map((r) => r.value)}
            cond1={cond1}
            cond2={cond2}
            joiner={condJoiner}
            setCond1={setCond1}
            setCond2={setCond2}
            setJoiner={setCondJoiner}
          />
        )}
      </div>

      {/* "Filter visible to everyone" toggle */}
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          padding: "10px 0",
          borderTop: "1px solid #f0f0f0",
          marginTop: 8,
        }}
      >
        <span style={{ fontSize: 13, color: "#1f2329" }}>Filter visible to everyone</span>
        <button
          type="button"
          aria-label="Filter visible to everyone"
          onClick={() => {
            const next = !filterVisibleToEveryone;
            setFilterVisibleToEveryone(next);
            setToggleToast(
              next
                ? "Enabled. Others can see your filtered results."
                : "Disabled. Others cannot see your filtered results.",
            );
          }}
          style={{
            position: "relative",
            width: 32,
            height: 18,
            background: filterVisibleToEveryone ? "#2563eb" : "#dadce0",
            borderRadius: 999,
            border: "none",
            cursor: "pointer",
          }}
        >
          <span
            style={{
              position: "absolute",
              top: 2,
              left: filterVisibleToEveryone ? 16 : 2,
              width: 14,
              height: 14,
              borderRadius: "50%",
              background: "#fff",
              transition: "left .15s",
            }}
          />
        </button>
      </div>

      {/* Footer */}
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
        {(() => {
          // Clear is permanently disabled per WPS parity — the popover's OK /
          // re-tick-all flow already covers "remove the filter", so the
          // dedicated Clear footer button stays inert as a visual marker only.
          return (
            <button
              type="button"
              disabled
              title="Not available"
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 5,
                background: "transparent",
                border: "none",
                color: "#bcc0c7",
                cursor: "not-allowed",
                fontSize: 13,
                padding: 0,
              }}
            >
              <svg width="15" height="15" viewBox="0 0 16 16" fill="none">
                <path
                  d="M2.5 3h11l-4.2 5v4l-2.6 1.3V8L2.5 3Z"
                  stroke="#bcc0c7"
                  strokeWidth="1.2"
                  strokeLinejoin="round"
                />
                <path d="M11 11.5l3 3M14 11.5l-3 3" stroke="#bcc0c7" strokeWidth="1.2" strokeLinecap="round" />
              </svg>
              Clear
            </button>
          );
        })()}
        <div style={{ display: "flex", gap: 8 }}>
          <button
            type="button"
            onClick={onClose}
            style={{
              height: 30,
              padding: "0 14px",
              background: "#fff",
              border: "1px solid #dadce0",
              borderRadius: 4,
              fontSize: 13,
              cursor: "pointer",
              color: "#1f2329",
            }}
          >
            Cancel
          </button>
          {(() => {
            // Disable OK when the active tab has no valid pick — applying
            // an empty filter would hide every row in the range, which the
            // user almost never wants and WPS blocks explicitly.
            const isEmptyItem = activeTab === "item" && selected.size === 0;
            const isEmptyColor =
              activeTab === "color" &&
              (colorMode === "fill" ? fillSelected.size : fontSelected.size) === 0;
            const okDisabled = isEmptyItem || isEmptyColor;
            return (
              <button
                type="button"
                onClick={handleApplyOk}
                disabled={okDisabled}
                style={{
                  height: 30,
                  padding: "0 18px",
                  background: okDisabled ? "#a8c4f5" : "#2563eb",
                  border: "none",
                  borderRadius: 4,
                  fontSize: 13,
                  fontWeight: 500,
                  cursor: okDisabled ? "not-allowed" : "pointer",
                  color: "#fff",
                  opacity: okDisabled ? 0.7 : 1,
                }}
              >
                OK
              </button>
            );
          })()}
        </div>
      </div>

      {/* Green toast for the "Filter visible to everyone" switch. */}
      <FilterToast message={toggleToast} />
    </div>,
    document.body,
  );
}

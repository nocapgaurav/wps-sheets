"use client";

/**
 * Presentational tab bodies for the Data → Filter popover's "By Condition" and
 * "By Color" tabs. State lives in HeaderFilterPopover (so the shared OK button
 * can apply whichever tab is active); these components just render controls.
 */

import { NO_FILL, type ColorOption } from "./filterPredicates";

const ACCENT = "#1768d0";

export function ByColorTab({
  mode,
  setMode,
  fillColors,
  fontColors,
  selected,
  toggle,
}: {
  mode: "fill" | "font";
  setMode: (m: "fill" | "font") => void;
  fillColors: ColorOption[];
  fontColors: ColorOption[];
  selected: Set<string>;
  toggle: (key: string) => void;
}) {
  const list = mode === "fill" ? fillColors : fontColors;
  const hasColors = list.some((c) => c.key !== NO_FILL);
  return (
    <div style={{ flex: 1, display: "flex", flexDirection: "column", minHeight: 0 }}>
      <div style={{ display: "flex", gap: 16, padding: "8px 12px", borderBottom: "1px solid #f0f0f0" }}>
        <SubTab active={mode === "fill"} onClick={() => setMode("fill")}>
          Fill Color
        </SubTab>
        <SubTab active={mode === "font"} onClick={() => setMode("font")}>
          Font Color
        </SubTab>
      </div>
      <div style={{ flex: 1, overflowY: "auto", padding: "6px 12px" }}>
        {!hasColors ? (
          <div style={{ padding: 8, color: "#646a73", fontSize: 13 }}>
            No {mode === "fill" ? "fill" : "font"} colors in this column.
          </div>
        ) : (
          list.map((c) => (
            <label
              key={c.key}
              style={{
                display: "flex",
                alignItems: "center",
                gap: 10,
                height: 32,
                cursor: "pointer",
                fontSize: 13,
              }}
            >
              <input
                type="checkbox"
                checked={selected.has(c.key)}
                onChange={() => toggle(c.key)}
                style={{ width: 14, height: 14, accentColor: ACCENT, cursor: "pointer" }}
              />
              <span
                style={{
                  width: 18,
                  height: 18,
                  borderRadius: 3,
                  border: "1px solid #dadce0",
                  background: c.key === NO_FILL ? "#fff" : c.swatch,
                  position: "relative",
                }}
              >
                {c.key === NO_FILL && (
                  <span
                    style={{
                      position: "absolute",
                      inset: 0,
                      backgroundImage:
                        "linear-gradient(45deg, transparent 45%, #d93025 45%, #d93025 55%, transparent 55%)",
                    }}
                  />
                )}
              </span>
              <span style={{ flex: 1 }}>{c.key === NO_FILL ? "No Fill" : c.swatch}</span>
              <span style={{ color: "#646a73", fontSize: 12 }}>({c.count})</span>
            </label>
          ))
        )}
      </div>
    </div>
  );
}

function SubTab({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      style={{
        background: "transparent",
        border: "none",
        padding: "4px 0",
        fontSize: 13,
        fontWeight: active ? 600 : 400,
        color: active ? ACCENT : "#1f2329",
        borderBottom: active ? `2px solid ${ACCENT}` : "2px solid transparent",
        cursor: "pointer",
      }}
    >
      {children}
    </button>
  );
}

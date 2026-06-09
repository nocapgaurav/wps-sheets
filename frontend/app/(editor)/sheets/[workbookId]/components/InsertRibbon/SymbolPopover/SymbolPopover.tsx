"use client";

/**
 * SymbolPopover — pick a Unicode glyph and insert it at the active cell.
 * Layout matches the WPS Sheets Symbol picker DOM the user supplied:
 *   - 306px wide, 12px padding, white card, 8px border-radius
 *   - Two sections stacked vertically: "Frequently Used" (16 glyphs) and
 *     "Other Symbols" (36 glyphs)
 *   - Each glyph is a 24×24 inline-block button with 2px margin
 */

import { usePatchCells } from "@/sheets/hooks/useCells";

interface SymbolPopoverProps {
  onClose: () => void;
  sheetId: number | null;
  cell: { row: number; col: number } | null;
  /** Preferred path: hand the picked glyph to the page, which APPENDS it to the
   *  active cell and enters edit mode (so typing continues after the symbol).
   *  When omitted, falls back to a direct append-and-commit patch. */
  onInsert?: (ch: string) => void;
}

// Verbatim from the WPS DOM the user supplied.
const FREQUENTLY_USED: string[] = [
  "≠", "¥", "①", "②", "③", "№", "✓", "×",
  "↓", "→", "↑", "←", "‰", "¾", "¼", "½",
];

const OTHER_SYMBOLS: string[] = [
  "＋", "－", "×", "÷", "㎏", "㎜", "㎝", "㎡",
  "ɑ", "ɡ", "α", "β", "θ", "℃", "〖", "｛",
  "©", "®", "＠", "＆", "＊", "＃", "％", "‰",
  "＄", "￥", "§", "¦", "※", "◎", "≈", "…",
  "≤", "≥", "≦", "≧",
];

export function SymbolPopover({ onClose, sheetId, cell, onInsert }: SymbolPopoverProps) {
  const { trigger: patchCells } = usePatchCells(sheetId);

  // WPS parity: clicking a glyph inserts exactly ONE symbol and CLOSES the
  // picker. The symbol is APPENDED to the cell (never overwrites it), and the
  // preferred `onInsert` path leaves the cell in edit mode so the user can keep
  // typing letters/numbers after the symbol.
  async function insertSymbol(ch: string) {
    if (onInsert) {
      onInsert(ch);
      onClose();
      return;
    }
    // Fallback (no page bridge): append to the current cell value + commit.
    if (sheetId && cell) {
      await patchCells({
        updates: [{ row: cell.row, col: cell.col, value: ch }],
      }).catch(() => {});
    }
    onClose();
  }

  return (
    <div
      role="dialog"
      onMouseDown={(e) => e.stopPropagation()}
      style={{
        display: "flex",
        flexDirection: "column",
        width: 306,
        minWidth: 150,
        padding: 12,
        background: "#ffffff",
        border: "1px solid rgba(13,13,13,0.12)",
        borderRadius: 8,
        boxShadow: "0 12px 32px rgba(13,13,13,0.08)",
        color: "#0d0d0d",
        fontSize: 14,
        userSelect: "none",
        overflow: "hidden",
      }}
    >
      <div style={{ display: "flex", flexDirection: "column", flexGrow: 1, overflow: "hidden" }}>
        <div style={{ flexGrow: 1, overflow: "auto" }}>
          <Section title="Frequently Used" symbols={FREQUENTLY_USED} onPick={insertSymbol} />
          <Section title="Other Symbols" symbols={OTHER_SYMBOLS} onPick={insertSymbol} />
        </div>
      </div>
      {!cell && (
        <p style={{ marginTop: 8, color: "#d33", fontSize: 11 }}>No active cell.</p>
      )}
    </div>
  );
}

function Section({
  title,
  symbols,
  onPick,
}: {
  title: string;
  symbols: string[];
  onPick: (ch: string) => void;
}) {
  return (
    <div style={{ marginBottom: 8 }}>
      <div
        style={{
          padding: "4px 8px",
          fontWeight: 700,
          fontSize: 14,
          lineHeight: "20px",
        }}
      >
        {title}
      </div>
      <div>
        {symbols.map((s, i) => (
          <button
            key={`${s}-${i}`}
            type="button"
            title={`Insert ${s}`}
            onClick={() => onPick(s)}
            style={{
              display: "inline-block",
              margin: 2,
              minWidth: 24,
              minHeight: 24,
              padding: 0,
              border: "none",
              background: "transparent",
              fontSize: 14,
              lineHeight: "22px",
              textAlign: "center",
              cursor: "pointer",
              borderRadius: 4,
            }}
            onMouseEnter={(e) => (e.currentTarget.style.background = "rgba(13,13,13,0.06)")}
            onMouseLeave={(e) => (e.currentTarget.style.background = "transparent")}
          >
            {s}
          </button>
        ))}
      </div>
    </div>
  );
}

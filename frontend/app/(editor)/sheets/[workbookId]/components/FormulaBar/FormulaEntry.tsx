"use client";

interface FormulaEntryProps {
  value: string;
  onChange: (value: string) => void;
  onKeyDown: (e: React.KeyboardEvent<HTMLInputElement>) => void;
  onFocus: () => void;
  onBlur: () => void;
  isEditing: boolean;
}

export function FormulaEntry({
  value,
  onChange,
  onKeyDown,
  onFocus,
  onBlur,
  isEditing,
}: FormulaEntryProps) {
  return (
    <div className="flex flex-1 items-center bg-[#EEEEEE] px-2">
      <input
        className={[
          "w-full bg-transparent text-xs text-wps-text-primary outline-none font-mono",
          isEditing ? "text-wps-sheets-green" : "",
        ].join(" ")}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        onKeyDown={(e) => {
          // Auto-close parentheses while editing a formula (Excel/Sheets
          // parity) — mirrors the in-cell CellEditor. Falls through to the
          // parent handler (commit / nav) for every other key.
          if (value.startsWith("=") && (e.key === "(" || e.key === ")") && !e.nativeEvent.isComposing) {
            const input = e.currentTarget;
            const s = input.selectionStart ?? value.length;
            const end = input.selectionEnd ?? s;
            if (e.key === "(") {
              e.preventDefault();
              onChange(value.slice(0, s) + "(" + value.slice(s, end) + ")" + value.slice(end));
              requestAnimationFrame(() => input.setSelectionRange(s + 1, s + 1));
              return;
            }
            if (s === end && value[s] === ")") {
              e.preventDefault();
              requestAnimationFrame(() => input.setSelectionRange(s + 1, s + 1));
              return;
            }
          }
          onKeyDown(e);
        }}
        onFocus={onFocus}
        onBlur={onBlur}
        spellCheck={false}
        autoComplete="off"
        aria-label="Formula input"
      />
    </div>
  );
}

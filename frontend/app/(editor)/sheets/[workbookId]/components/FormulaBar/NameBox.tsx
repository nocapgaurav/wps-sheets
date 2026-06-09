"use client";

interface NameBoxProps {
  value: string;
  onChange: (value: string) => void;
  onCommit: () => void;
  /** Exposed so "Go to" (Search ▸ Go to) can focus the name box for cell-ref entry. */
  inputRef?: React.RefObject<HTMLInputElement | null>;
}

export function NameBox({ value, onChange, onCommit, inputRef }: NameBoxProps) {
  return (
    <div className="flex h-full w-[80px] shrink-0 items-center border-r border-wps-border bg-[#EEEEEE] px-1">
      <input
        ref={inputRef}
        className="w-full bg-transparent text-xs font-medium text-wps-text-primary outline-none text-center"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        onFocus={(e) => e.currentTarget.select()}
        onKeyDown={(e) => {
          if (e.key === "Enter") {
            onCommit();
            e.currentTarget.blur();
          }
        }}
        aria-label="Cell reference"
        spellCheck={false}
      />
    </div>
  );
}

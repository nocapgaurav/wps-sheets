/**
 * Minimal, safe (no eval) formula evaluator for Custom Formula CF rules.
 *
 * Custom-formula rules apply formatting where a per-cell boolean formula is
 * truthy, e.g. `=$A1>10`, `=MOD(ROW(),2)=0`, `=AND(A1>0,B1<100)`. Relative
 * references shift per cell from the rule's top-left anchor; `$`-locked
 * rows/cols stay fixed (Excel semantics). This covers the common CF subset —
 * arithmetic, comparisons, `&`, and a handful of functions — not the full
 * spreadsheet function library.
 *
 * Reference-adjustment logic adapted from rl_ms_excel_scratch formulaEvaluator.
 */

export type FormulaValue = number | string | boolean | null;
export type CellValueGetter = (row: number, col: number) => FormulaValue;

function colLetterToIndex(letters: string): number {
  let n = 0;
  for (const ch of letters.toUpperCase()) n = n * 26 + (ch.charCodeAt(0) - 64);
  return n;
}
function colIndexToLetter(index: number): string {
  let s = "";
  let n = index;
  while (n > 0) {
    const r = (n - 1) % 26;
    s = String.fromCharCode(65 + r) + s;
    n = Math.floor((n - 1) / 26);
  }
  return s || "A";
}

/** Shift relative refs by the cell's offset from the anchor; keep `$` absolute. */
export function adjustFormulaForCell(
  formula: string,
  baseRow: number,
  baseCol: number,
  curRow: number,
  curCol: number,
): string {
  const rowDelta = curRow - baseRow;
  const colDelta = curCol - baseCol;
  if (rowDelta === 0 && colDelta === 0) return formula;
  return formula.replace(
    /(\$?)([A-Za-z]+)(\$?)(\d+)/g,
    (_m, colAbs: string, colLetters: string, rowAbs: string, rowDigits: string) => {
      let colIdx = colLetterToIndex(colLetters);
      let rowNum = parseInt(rowDigits, 10);
      if (!colAbs) colIdx = Math.max(1, colIdx + colDelta);
      if (!rowAbs) rowNum = Math.max(1, rowNum + rowDelta);
      return `${colAbs}${colIndexToLetter(colIdx)}${rowAbs}${rowNum}`;
    },
  );
}

// ── Tokenizer ────────────────────────────────────────────────────────────────

type Tok =
  | { t: "num"; v: number }
  | { t: "str"; v: string }
  | { t: "ref"; row: number; col: number }
  | { t: "id"; v: string }
  | { t: "op"; v: string }
  | { t: "punc"; v: "(" | ")" | "," };

const COMPARE = ["<>", "<=", ">=", "=", "<", ">"];

function tokenize(src: string): Tok[] {
  const toks: Tok[] = [];
  let i = 0;
  const s = src;
  while (i < s.length) {
    const c = s[i];
    if (c === " " || c === "\t") { i++; continue; }
    if (c === '"') {
      let j = i + 1;
      let str = "";
      while (j < s.length && s[j] !== '"') { str += s[j]; j++; }
      toks.push({ t: "str", v: str });
      i = j + 1;
      continue;
    }
    // two-char comparison ops first
    const two = s.slice(i, i + 2);
    if (two === "<>" || two === "<=" || two === ">=") { toks.push({ t: "op", v: two }); i += 2; continue; }
    if ("+-*/^&=<>".includes(c)) { toks.push({ t: "op", v: c }); i++; continue; }
    if (c === "(" || c === ")" || c === ",") { toks.push({ t: "punc", v: c }); i++; continue; }
    if (/[0-9.]/.test(c)) {
      let j = i;
      while (j < s.length && /[0-9.]/.test(s[j])) j++;
      toks.push({ t: "num", v: parseFloat(s.slice(i, j)) });
      i = j;
      continue;
    }
    if (/[A-Za-z$]/.test(c)) {
      let j = i;
      while (j < s.length && /[A-Za-z0-9$_.]/.test(s[j])) j++;
      const word = s.slice(i, j);
      const refMatch = /^\$?([A-Za-z]+)\$?(\d+)$/.exec(word);
      if (refMatch && s[j] !== "(") {
        toks.push({ t: "ref", row: parseInt(refMatch[2], 10), col: colLetterToIndex(refMatch[1]) });
      } else {
        toks.push({ t: "id", v: word.toUpperCase() });
      }
      i = j;
      continue;
    }
    i++; // skip unknown
  }
  return toks;
}

// ── Recursive-descent parser + evaluator ─────────────────────────────────────

function toNum(v: FormulaValue): number {
  if (typeof v === "number") return v;
  if (typeof v === "boolean") return v ? 1 : 0;
  if (typeof v === "string") { const n = Number(v); return Number.isNaN(n) ? 0 : n; }
  return 0;
}
function toStr(v: FormulaValue): string {
  return v === null ? "" : typeof v === "boolean" ? (v ? "TRUE" : "FALSE") : String(v);
}
function looseEq(a: FormulaValue, b: FormulaValue): boolean {
  if (typeof a === "number" || typeof b === "number") return toNum(a) === toNum(b);
  return toStr(a).toLowerCase() === toStr(b).toLowerCase();
}

class Parser {
  private p = 0;
  constructor(private toks: Tok[], private get: CellValueGetter) {}

  parse(): FormulaValue {
    const v = this.compare();
    return v;
  }
  private peek(): Tok | undefined { return this.toks[this.p]; }
  private isOp(...ops: string[]): boolean {
    const t = this.peek();
    return !!t && t.t === "op" && ops.includes(t.v);
  }

  private compare(): FormulaValue {
    let left = this.concat();
    while (this.isOp(...COMPARE)) {
      const op = (this.toks[this.p] as { v: string }).v;
      this.p++;
      const right = this.concat();
      switch (op) {
        case "=": left = looseEq(left, right); break;
        case "<>": left = !looseEq(left, right); break;
        case "<": left = toNum(left) < toNum(right); break;
        case ">": left = toNum(left) > toNum(right); break;
        case "<=": left = toNum(left) <= toNum(right); break;
        case ">=": left = toNum(left) >= toNum(right); break;
      }
    }
    return left;
  }
  private concat(): FormulaValue {
    let left = this.addsub();
    while (this.isOp("&")) { this.p++; left = toStr(left) + toStr(this.addsub()); }
    return left;
  }
  private addsub(): FormulaValue {
    let left = this.muldiv();
    while (this.isOp("+", "-")) {
      const op = (this.toks[this.p] as { v: string }).v; this.p++;
      const r = this.muldiv();
      left = op === "+" ? toNum(left) + toNum(r) : toNum(left) - toNum(r);
    }
    return left;
  }
  private muldiv(): FormulaValue {
    let left = this.power();
    while (this.isOp("*", "/")) {
      const op = (this.toks[this.p] as { v: string }).v; this.p++;
      const r = this.power();
      left = op === "*" ? toNum(left) * toNum(r) : toNum(r) === 0 ? 0 : toNum(left) / toNum(r);
    }
    return left;
  }
  private power(): FormulaValue {
    let left = this.unary();
    while (this.isOp("^")) { this.p++; left = Math.pow(toNum(left), toNum(this.unary())); }
    return left;
  }
  private unary(): FormulaValue {
    if (this.isOp("-")) { this.p++; return -toNum(this.unary()); }
    if (this.isOp("+")) { this.p++; return toNum(this.unary()); }
    return this.primary();
  }
  private primary(): FormulaValue {
    const t = this.peek();
    if (!t) return null;
    if (t.t === "num") { this.p++; return t.v; }
    if (t.t === "str") { this.p++; return t.v; }
    if (t.t === "ref") { this.p++; return this.get(t.row, t.col); }
    if (t.t === "punc" && t.v === "(") { this.p++; const v = this.compare(); if (this.peek()?.t === "punc") this.p++; return v; }
    if (t.t === "id") {
      this.p++;
      if (this.peek()?.t === "punc" && (this.peek() as { v: string }).v === "(") {
        this.p++;
        const args: FormulaValue[] = [];
        if (!(this.peek()?.t === "punc" && (this.peek() as { v: string }).v === ")")) {
          args.push(this.compare());
          while (this.peek()?.t === "punc" && (this.peek() as { v: string }).v === ",") { this.p++; args.push(this.compare()); }
        }
        if (this.peek()?.t === "punc") this.p++; // consume )
        return this.callFn(t.v, args);
      }
      if (t.v === "TRUE") return true;
      if (t.v === "FALSE") return false;
      return null;
    }
    this.p++;
    return null;
  }
  private callFn(name: string, a: FormulaValue[]): FormulaValue {
    const truthy = (v: FormulaValue) => (typeof v === "boolean" ? v : typeof v === "number" ? v !== 0 : toStr(v).length > 0);
    switch (name) {
      case "AND": return a.every(truthy);
      case "OR": return a.some(truthy);
      case "NOT": return !truthy(a[0]);
      case "MOD": return toNum(a[0]) % toNum(a[1]);
      case "ABS": return Math.abs(toNum(a[0]));
      case "INT": return Math.floor(toNum(a[0]));
      case "ROUND": return Number(toNum(a[0]).toFixed(toNum(a[1] ?? 0)));
      case "ISBLANK": return a[0] === null || a[0] === "";
      case "ISNUMBER": return typeof a[0] === "number";
      case "ISTEXT": return typeof a[0] === "string" && a[0] !== "";
      case "LEN": return toStr(a[0]).length;
      case "LEFT": return toStr(a[0]).slice(0, toNum(a[1] ?? 1));
      case "RIGHT": return toStr(a[0]).slice(-toNum(a[1] ?? 1));
      case "UPPER": return toStr(a[0]).toUpperCase();
      case "LOWER": return toStr(a[0]).toLowerCase();
      default: return null;
    }
  }
}

/** Evaluate a CF formula for one cell; returns true when the result is truthy. */
export function evaluateFormulaForCell(
  formula: string,
  baseRow: number,
  baseCol: number,
  curRow: number,
  curCol: number,
  get: CellValueGetter,
): boolean {
  try {
    const adjusted = adjustFormulaForCell(formula.replace(/^=/, ""), baseRow, baseCol, curRow, curCol);
    // ROW()/COLUMN() with no args resolve to the current cell.
    const expanded = adjusted
      .replace(/\bROW\(\s*\)/gi, String(curRow))
      .replace(/\bCOLUMN\(\s*\)/gi, String(curCol));
    const result = new Parser(tokenize(expanded), get).parse();
    if (typeof result === "boolean") return result;
    if (typeof result === "number") return result !== 0;
    if (typeof result === "string") return result.length > 0;
    return false;
  } catch {
    return false;
  }
}

/**
 * Rewrite refs inside a formula string when rows or columns are inserted /
 * deleted on a sheet. Mirrors Excel's behaviour: refs ahead of the change
 * shift, the deleted row/column collapses to #REF!, and the formula text is
 * re-emitted preserving sheet qualification.
 */

import { tokenize } from './tokenizer';
import { TokenType, columnLetterToIndex, indexToColumnLetter } from './types';

export type RefOp =
  | { kind: 'deleteRow' | 'insertRow'; sheet: string; index: number }
  | { kind: 'deleteCol' | 'insertCol'; sheet: string; index: number };

const REF_ERROR = '#REF!';

interface Ref {
  /** 0-based column index, or null for row-only refs (e.g. "1:5"). */
  col: number | null;
  /** 0-based row index, or null for column-only refs (e.g. "A:A"). */
  row: number | null;
  absCol: boolean;
  absRow: boolean;
}

function transformRow(row: number, op: RefOp): number | null {
  if (op.kind === 'deleteRow') {
    if (row < op.index) return row;
    if (row === op.index) return null;
    return row - 1;
  }
  if (op.kind === 'insertRow') {
    return row >= op.index ? row + 1 : row;
  }
  return row;
}

function transformCol(col: number, op: RefOp): number | null {
  if (op.kind === 'deleteCol') {
    if (col < op.index) return col;
    if (col === op.index) return null;
    return col - 1;
  }
  if (op.kind === 'insertCol') {
    return col >= op.index ? col + 1 : col;
  }
  return col;
}

function transformCellRef(ref: Ref, op: RefOp): Ref | null {
  let row: number | null = ref.row;
  let col: number | null = ref.col;
  if (row !== null && (op.kind === 'deleteRow' || op.kind === 'insertRow')) {
    row = transformRow(row, op);
    if (row === null) return null;
  }
  if (col !== null && (op.kind === 'deleteCol' || op.kind === 'insertCol')) {
    col = transformCol(col, op);
    if (col === null) return null;
  }
  return { col, row, absCol: ref.absCol, absRow: ref.absRow };
}

function transformRange(start: Ref, end: Ref, op: RefOp): { start: Ref; end: Ref } | null {
  if ((op.kind === 'deleteRow' || op.kind === 'insertRow') && start.row !== null && end.row !== null) {
    const min = Math.min(start.row, end.row);
    const max = Math.max(start.row, end.row);
    if (op.kind === 'deleteRow') {
      if (op.index < min) return wrapRangeRowsOnly(start, end, start.row - 1, end.row - 1);
      if (op.index > max) return { start, end };
      // Deletion lies inside the range
      if (min === max) return null; // single-row range with the row deleted
      // Range of length >= 2 — keep min, drop max by 1
      const startIsMin = start.row === min;
      const newStartRow = startIsMin ? min : max - 1;
      const newEndRow = startIsMin ? max - 1 : min;
      return wrapRangeRowsOnly(start, end, newStartRow, newEndRow);
    }
    // insertRow
    if (op.index <= min) {
      return wrapRangeRowsOnly(start, end, start.row + 1, end.row + 1);
    }
    if (op.index <= max) {
      // Inside the range — extend by one
      const newStartRow = start.row === min ? min : min + 1;
      const newEndRow = end.row === max ? max + 1 : max;
      return wrapRangeRowsOnly(start, end, newStartRow, newEndRow);
    }
    return { start, end };
  }
  if ((op.kind === 'deleteCol' || op.kind === 'insertCol') && start.col !== null && end.col !== null) {
    const min = Math.min(start.col, end.col);
    const max = Math.max(start.col, end.col);
    if (op.kind === 'deleteCol') {
      if (op.index < min) return wrapRangeColsOnly(start, end, start.col - 1, end.col - 1);
      if (op.index > max) return { start, end };
      if (min === max) return null;
      const newStartCol = start.col === min ? min : min;
      const newEndCol = end.col === max ? max - 1 : max - 1;
      return wrapRangeColsOnly(start, end, newStartCol, newEndCol);
    }
    if (op.index <= min) {
      return wrapRangeColsOnly(start, end, start.col + 1, end.col + 1);
    }
    if (op.index <= max) {
      const newStartCol = start.col === min ? min : min + 1;
      const newEndCol = end.col === max ? max + 1 : max;
      return wrapRangeColsOnly(start, end, newStartCol, newEndCol);
    }
    return { start, end };
  }
  return { start, end };
}

function wrapRangeRowsOnly(start: Ref, end: Ref, newStartRow: number, newEndRow: number): { start: Ref; end: Ref } {
  return {
    start: { ...start, row: newStartRow },
    end: { ...end, row: newEndRow },
  };
}

function wrapRangeColsOnly(start: Ref, end: Ref, newStartCol: number, newEndCol: number): { start: Ref; end: Ref } {
  return {
    start: { ...start, col: newStartCol },
    end: { ...end, col: newEndCol },
  };
}

function formatRef(ref: Ref): string {
  if (ref.col !== null && ref.row !== null) {
    return `${ref.absCol ? '$' : ''}${indexToColumnLetter(ref.col)}${ref.absRow ? '$' : ''}${ref.row + 1}`;
  }
  if (ref.col !== null) {
    return `${ref.absCol ? '$' : ''}${indexToColumnLetter(ref.col)}`;
  }
  if (ref.row !== null) {
    return `${ref.absRow ? '$' : ''}${ref.row + 1}`;
  }
  return REF_ERROR;
}

function emitSheetPrefix(sheet: string): string {
  // Excel quotes sheet names that contain anything other than [A-Za-z0-9_]
  // or that start with a digit. Apostrophes inside the name are doubled.
  const needsQuotes = !/^[A-Za-z_][A-Za-z0-9_]*$/.test(sheet);
  if (!needsQuotes) return `${sheet}!`;
  return `'${sheet.replace(/'/g, "''")}'!`;
}

function parseCellRefValue(value: string): Ref | null {
  const m = value.match(/^(\$?)([A-Za-z]+)(\$?)(\d+)$/);
  if (!m) return null;
  return {
    col: columnLetterToIndex(m[2].toUpperCase()),
    row: parseInt(m[4], 10) - 1,
    absCol: m[1] === '$',
    absRow: m[3] === '$',
  };
}

function parseColOnly(value: string): { col: number; absCol: boolean } | null {
  const m = value.match(/^(\$?)([A-Za-z]+)$/);
  if (!m) return null;
  return { col: columnLetterToIndex(m[2].toUpperCase()), absCol: m[1] === '$' };
}

const sameSheet = (a: string, b: string): boolean => a.toLowerCase() === b.toLowerCase();

interface RefMatch { startPos: number; endPos: number; newText: string }

/**
 * Rewrite all refs in `formula` to reflect `op`. Returns the original
 * formula unchanged if no refs are affected (or if `formula` is not a
 * formula).
 *
 * `formulaSheetName` is the sheet the formula lives on — needed to resolve
 * unqualified refs back to their actual sheet for the affects-this-op check.
 */
export function rewriteFormulaForOp(
  formula: string,
  formulaSheetName: string | undefined,
  op: RefOp,
): string {
  if (!formula.startsWith('=')) return formula;
  const body = formula.slice(1);
  let tokens;
  try {
    tokens = tokenize(body);
  } catch {
    return formula;
  }
  const matches: RefMatch[] = [];

  let i = 0;
  while (i < tokens.length - 1) {
    const refStartIdxBeforeSheet = i;
    const refStartPos = tokens[i].position;
    let sheetName: string | undefined;

    if (tokens[i].type === TokenType.SHEET_REF) {
      sheetName = tokens[i].value;
      i++;
    }

    const refSheet = sheetName ?? formulaSheetName;
    const affected = refSheet ? sameSheet(refSheet, op.sheet) : false;

    const cur = tokens[i];
    if (!cur) break;

    let consumed = 0;
    let endPos = cur.position;
    let newRefBody: string | null = null;

    if (cur.type === TokenType.CELL_REF) {
      const startRef = parseCellRefValue(cur.value);
      const next = tokens[i + 1];
      const nextNext = tokens[i + 2];
      if (startRef && next?.type === TokenType.COLON && nextNext?.type === TokenType.CELL_REF) {
        const endRef = parseCellRefValue(nextNext.value);
        if (endRef) {
          consumed = 3;
          endPos = nextNext.position + nextNext.value.length;
          if (affected) {
            const r = transformRange(startRef, endRef, op);
            newRefBody = r ? `${formatRef(r.start)}:${formatRef(r.end)}` : REF_ERROR;
          }
        }
      }
      if (consumed === 0 && startRef) {
        consumed = 1;
        endPos = cur.position + cur.value.length;
        if (affected) {
          const r = transformCellRef(startRef, op);
          newRefBody = r ? formatRef(r) : REF_ERROR;
        }
      }
    } else if (cur.type === TokenType.IDENTIFIER) {
      const startCol = parseColOnly(cur.value);
      const next = tokens[i + 1];
      const nextNext = tokens[i + 2];
      if (
        startCol &&
        next?.type === TokenType.COLON &&
        nextNext?.type === TokenType.IDENTIFIER
      ) {
        const endCol = parseColOnly(nextNext.value);
        if (endCol) {
          consumed = 3;
          endPos = nextNext.position + nextNext.value.length;
          if (affected && (op.kind === 'deleteCol' || op.kind === 'insertCol')) {
            const start: Ref = { col: startCol.col, row: null, absCol: startCol.absCol, absRow: false };
            const end: Ref = { col: endCol.col, row: null, absCol: endCol.absCol, absRow: false };
            const r = transformRange(start, end, op);
            newRefBody = r ? `${formatRef(r.start)}:${formatRef(r.end)}` : REF_ERROR;
          }
        }
      }
    } else if (cur.type === TokenType.NUMBER) {
      const next = tokens[i + 1];
      const nextNext = tokens[i + 2];
      if (next?.type === TokenType.COLON && nextNext?.type === TokenType.NUMBER) {
        const startRow = parseInt(cur.value, 10);
        const endRow = parseInt(nextNext.value, 10);
        if (Number.isInteger(startRow) && Number.isInteger(endRow) && startRow >= 1 && endRow >= 1) {
          consumed = 3;
          endPos = nextNext.position + nextNext.value.length;
          if (affected && (op.kind === 'deleteRow' || op.kind === 'insertRow')) {
            const start: Ref = { col: null, row: startRow - 1, absCol: false, absRow: false };
            const end: Ref = { col: null, row: endRow - 1, absCol: false, absRow: false };
            const r = transformRange(start, end, op);
            newRefBody = r ? `${formatRef(r.start)}:${formatRef(r.end)}` : REF_ERROR;
          }
        }
      }
    }

    if (consumed > 0) {
      if (newRefBody !== null) {
        // When the entire ref collapses to #REF!, drop the sheet prefix —
        // 'Sheet1'!#REF! isn't a parseable token sequence, so we emit the
        // bare error literal which the evaluator handles correctly.
        const prefix = sheetName && newRefBody !== REF_ERROR ? emitSheetPrefix(sheetName) : '';
        matches.push({ startPos: refStartPos, endPos, newText: `${prefix}${newRefBody}` });
      }
      i += consumed;
      continue;
    }

    // No ref pattern matched. If we consumed only a SHEET_REF (orphan), we're
    // already past it; otherwise advance by one to make progress.
    if (i === refStartIdxBeforeSheet) i++;
  }

  if (matches.length === 0) return formula;

  matches.sort((a, b) => a.startPos - b.startPos);
  let result = body;
  for (let r = matches.length - 1; r >= 0; r--) {
    const { startPos, endPos, newText } = matches[r];
    result = result.slice(0, startPos) + newText + result.slice(endPos);
  }
  return '=' + result;
}

/**
 * Walk every formula on every sheet and rewrite refs in-place to reflect
 * `op`. Returns a new array of sheets with formulas updated. Sheets without
 * formula changes preserve their original cellData reference.
 */
export function rewriteWorkbookFormulasForOp<S extends { name: string; cellData: Record<string, { f?: string; v?: unknown }> }>(
  sheets: ReadonlyArray<S>,
  op: RefOp,
): S[] {
  return sheets.map((sheet) => {
    let mutated = false;
    const newCellData: Record<string, { f?: string; v?: unknown }> = {};
    for (const [key, cell] of Object.entries(sheet.cellData)) {
      if (!cell?.f) {
        newCellData[key] = cell;
        continue;
      }
      const rewritten = rewriteFormulaForOp(cell.f, sheet.name, op);
      if (rewritten === cell.f) {
        newCellData[key] = cell;
      } else {
        mutated = true;
        newCellData[key] = { ...cell, f: rewritten };
      }
    }
    if (!mutated) return sheet;
    return { ...sheet, cellData: newCellData };
  });
}

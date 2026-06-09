import { describe, expect, it } from 'vitest';

import { evaluateFormula } from '../index';
import type { InformationRuntimeContext } from '../informationRuntimeContext';
import {
  FormulaErrorType,
  FormulaResult,
  FormulaValue,
  isFormulaError,
} from '../types';

type GridData = Record<string, FormulaValue>;

function makeGrid(data: GridData): (row: number, col: number) => FormulaValue {
  return (row: number, col: number): FormulaValue => {
    const colLetter = String.fromCharCode(65 + col);
    const key = `${colLetter}${row + 1}`;
    return data[key] ?? null;
  };
}

function evalF(
  formula: string,
  data: GridData = {},
  informationContext?: InformationRuntimeContext,
): FormulaResult {
  return evaluateFormula(formula, makeGrid(data), { informationContext });
}

function expectError(result: FormulaResult, errorType: FormulaErrorType): void {
  expect(isFormulaError(result)).toBe(true);
  if (isFormulaError(result)) {
    expect(result.type).toBe(errorType);
  }
}

describe('ERROR.TYPE', () => {
  it('maps #N/A to Excel error code 7', () => {
    expect(evalF('=ERROR.TYPE(NA())')).toBe(7);
  });

  it('returns #N/A when the argument is not an error', () => {
    expectError(evalF('=ERROR.TYPE(1)'), FormulaErrorType.NA);
  });
});

describe('information predicates', () => {
  it('evaluates ISBLANK for an empty cell reference', () => {
    expect(evalF('=ISBLANK(A1)')).toBe(true);
  });

  it('evaluates ISERR for non-#N/A errors only', () => {
    expect(evalF('=ISERR(1/0)')).toBe(true);
    expect(evalF('=ISERR(NA())')).toBe(false);
  });

  it('evaluates ISERROR for any formula error', () => {
    expect(evalF('=ISERROR(1/0)')).toBe(true);
  });

  it('evaluates ISEVEN and ISODD using Excel-style truncation', () => {
    expect(evalF('=ISEVEN(4.9)')).toBe(true);
    expect(evalF('=ISODD(5.2)')).toBe(true);
  });

  it('evaluates ISFORMULA using workbook runtime context', () => {
    expect(
      evalF('=ISFORMULA(A1)', {}, {
        currentSheetIndex: 0,
        totalSheets: 3,
        sheetNames: ['Sheet1', 'Sheet2', 'Sheet3'],
        hasFormulaAt: (row, col) => row === 0 && col === 0,
      }),
    ).toBe(true);
  });

  it('evaluates ISLOGICAL, ISNA, ISNONTEXT, ISNUMBER, ISTEXT', () => {
    expect(evalF('=ISLOGICAL(TRUE)')).toBe(true);
    expect(evalF('=ISNA(NA())')).toBe(true);
    expect(evalF('=ISNONTEXT(1)')).toBe(true);
    expect(evalF('=ISNUMBER(5)')).toBe(true);
    expect(evalF('=ISTEXT("hello")')).toBe(true);
  });

  it('returns FALSE for ISOMITTED outside lambda omission handling', () => {
    expect(evalF('=ISOMITTED(1)')).toBe(false);
  });

  it('evaluates ISREF for references only', () => {
    expect(evalF('=ISREF(A1)')).toBe(true);
    expect(evalF('=ISREF(1)')).toBe(false);
  });
});

describe('N and NA', () => {
  it('converts logicals and text using N', () => {
    expect(evalF('=N(TRUE)')).toBe(1);
    expect(evalF('=N("text")')).toBe(0);
  });

  it('returns #N/A for NA()', () => {
    expectError(evalF('=NA()'), FormulaErrorType.NA);
  });
});

describe('SHEET and SHEETS', () => {
  const infoContext: InformationRuntimeContext = {
    currentSheetIndex: 1,
    totalSheets: 4,
    sheetNames: ['Sheet1', 'Sheet2', 'Summary', 'Archive'],
  };

  it('returns the current sheet index when no argument is provided', () => {
    expect(evalF('=SHEET()', {}, infoContext)).toBe(2);
  });

  it('returns the target sheet index when a sheet name is provided', () => {
    expect(evalF('=SHEET("Summary")', {}, infoContext)).toBe(3);
  });

  it('returns total sheet count when no argument is provided to SHEETS', () => {
    expect(evalF('=SHEETS()', {}, infoContext)).toBe(4);
  });

  it('returns 1 for a single-sheet reference in SHEETS', () => {
    expect(evalF('=SHEETS(A1:B2)', {}, infoContext)).toBe(1);
  });
});

describe('TYPE', () => {
  it('returns the Excel type code for numbers, text, logicals, errors, and arrays', () => {
    expect(evalF('=TYPE(1)')).toBe(1);
    expect(evalF('=TYPE("hello")')).toBe(2);
    expect(evalF('=TYPE(TRUE)')).toBe(4);
    expect(evalF('=TYPE(NA())')).toBe(16);
    expect(evalF('=TYPE(A1)', { A1: 1 })).toBe(1);
    expect(evalF('=TYPE(A1:A2)', { A1: 1, A2: 2 })).toBe(64);
  });

  it('returns 4 for a cell containing a boolean', () => {
    expect(evalF('=TYPE(A1)', { A1: true })).toBe(4);
    expect(evalF('=TYPE(A1)', { A1: false })).toBe(4);
  });
});

describe('CELL', () => {
  it('returns the row number of a cell reference (1-based)', () => {
    expect(evalF('=CELL("row", A3)')).toBe(3);
    expect(evalF('=CELL("row", B1)')).toBe(1);
  });

  it('returns the column number of a cell reference (1-based)', () => {
    expect(evalF('=CELL("col", A3)')).toBe(1);
    expect(evalF('=CELL("col", B3)')).toBe(2);
  });

  it('returns type "b" for blank cells', () => {
    expect(evalF('=CELL("type", A1)')).toBe('b');
  });

  it('returns type "v" for numeric cells', () => {
    expect(evalF('=CELL("type", A1)', { A1: 42 })).toBe('v');
  });

  it('returns type "l" for text cells', () => {
    expect(evalF('=CELL("type", A1)', { A1: 'hello' })).toBe('l');
  });

  it('returns the cell contents', () => {
    expect(evalF('=CELL("contents", A1)', { A1: 99 })).toBe(99);
  });
});

describe('ISREF extended', () => {
  it('returns TRUE for INDIRECT reference', () => {
    expect(evalF('=ISREF(INDIRECT("A1"))')).toBe(true);
  });

  it('returns TRUE for a plain cell reference', () => {
    expect(evalF('=ISREF(A1)')).toBe(true);
  });

  it('returns FALSE for a literal value', () => {
    expect(evalF('=ISREF(1)')).toBe(false);
  });
});

describe('ERROR.TYPE with intersection', () => {
  it('returns 1 (#NULL!) for a space-intersection expression', () => {
    expect(evalF('=ERROR.TYPE(A1 B1)')).toBe(1);
  });
});

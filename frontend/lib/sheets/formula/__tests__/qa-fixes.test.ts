/**
 * QA fix verification tests — covers every reported issue.
 */

import { describe, it, expect } from 'vitest';
import { evaluateFormula } from '../index';
import {
  FormulaResult, FormulaValue, FormulaErrorType,
  isFormulaError, isFormulaMatrix, createError,
} from '../types';

type GridData = Record<string, FormulaValue>;

function makeGrid(data: GridData): (row: number, col: number) => FormulaValue {
  return (row: number, col: number): FormulaValue => {
    const colLetter = String.fromCharCode(65 + col);
    const key = `${colLetter}${row + 1}`;
    return data[key] ?? null;
  };
}

function evalF(formula: string, data: GridData = {}): FormulaResult {
  return evaluateFormula(formula, makeGrid(data));
}

function expectError(result: FormulaResult, errorType: FormulaErrorType): void {
  expect(isFormulaError(result), `Expected error ${errorType} but got: ${JSON.stringify(result)}`).toBe(true);
  if (isFormulaError(result)) {
    expect(result.type).toBe(errorType);
  }
}

function expectMatrix(result: FormulaResult): FormulaValue[][] {
  expect(isFormulaMatrix(result), `Expected matrix but got: ${JSON.stringify(result)}`).toBe(true);
  return (result as { values: FormulaValue[][] }).values;
}

// ==============================================================
// SUM
// ==============================================================
describe('SUM', () => {
  it('returns #VALUE! for invalid numeric text "--10"', () => {
    expectError(evalF('=SUM("--10")'), FormulaErrorType.VALUE);
  });
});

// ==============================================================
// SUMIFS
// ==============================================================
describe('SUMIFS', () => {
  it('returns #VALUE! when criteria_range has different dimensions than sum_range', () => {
    const data: GridData = {
      A1: 'Apple', A2: 'Banana', A3: 'Apple', A4: 'Cherry',
      C1: 10, C2: 20, C3: 30, C4: 40,
    };
    expectError(evalF('=SUMIFS(C1:C3, A1:A4, "Apple")', data), FormulaErrorType.VALUE);
  });

  it('propagates #DIV/0! from matching sum_range cell', () => {
    const data: GridData = {
      A1: 'Apple', A2: 'Apple', A3: 'Banana',
      C1: 10, C2: createError(FormulaErrorType.DIV_ZERO), C3: 30,
    };
    expectError(evalF('=SUMIFS(C1:C3, A1:A3, "Apple")', data), FormulaErrorType.DIV_ZERO);
  });
});

// ==============================================================
// SUMPRODUCT
// ==============================================================
describe('SUMPRODUCT', () => {
  it('treats text values as 0', () => {
    const data: GridData = {
      A1: 2, A2: 'x', A3: 3, B1: 5, B2: 5, B3: 5,
    };
    expect(evalF('=SUMPRODUCT(A1:A3, B1:B3)', data)).toBe(25);
  });

  it('supports boolean coercion via double unary (--)', () => {
    const data: GridData = {
      A1: 'Apple', A2: 'Banana', A3: 'Apple',
      B1: 10, B2: 20, B3: 30,
    };
    expect(evalF('=SUMPRODUCT(--(A1:A3="Apple"), B1:B3)', data)).toBe(40);
  });

  it('does NOT coerce booleans without explicit -- (treats as 0)', () => {
    const data: GridData = {
      A1: 'Apple', A2: 'Banana', A3: 'Apple',
      B1: 10, B2: 20, B3: 30,
    };
    expect(evalF('=SUMPRODUCT((A1:A3="Apple"), B1:B3)', data)).toBe(0);
  });
});

// ==============================================================
// AVERAGEIF
// ==============================================================
describe('AVERAGEIF', () => {
  it('returns #DIV/0! when matching cells are all empty strings', () => {
    const data: GridData = { A1: '', A2: 10, A3: '' };
    expectError(evalF('=AVERAGEIF(A1:A3, "")', data), FormulaErrorType.DIV_ZERO);
  });

  it('returns #DIV/0! when matching cells are booleans (TRUE)', () => {
    const data: GridData = { A1: true, A2: false, A3: true };
    expectError(evalF('=AVERAGEIF(A1:A3, TRUE)', data), FormulaErrorType.DIV_ZERO);
  });

  it('ignores boolean values in average_range', () => {
    const data: GridData = {
      A1: 'Apple', A2: 'Apple', A3: 'Apple',
      B1: true, B2: false, B3: true,
    };
    expectError(evalF('=AVERAGEIF(A1:A3, "Apple", B1:B3)', data), FormulaErrorType.DIV_ZERO);
  });
});

// ==============================================================
// AVERAGEIFS
// ==============================================================
describe('AVERAGEIFS', () => {
  it('propagates #DIV/0! from avg_range matching cell', () => {
    const data: GridData = {
      A1: 10, A2: 20, A3: createError(FormulaErrorType.DIV_ZERO),
      B1: 'A', B2: 'A', B3: 'A',
    };
    expectError(evalF('=AVERAGEIFS(A1:A3, B1:B3, "A")', data), FormulaErrorType.DIV_ZERO);
  });

  it('propagates #DIV/0! from criteria_range cell', () => {
    const data: GridData = {
      A1: 10, A2: 20, A3: createError(FormulaErrorType.DIV_ZERO),
      B1: 'A', B2: createError(FormulaErrorType.DIV_ZERO), B3: 'A',
    };
    expectError(evalF('=AVERAGEIFS(A1:A3, B1:B3, "A")', data), FormulaErrorType.DIV_ZERO);
  });

  it('propagates error from avg_range when criteria matches empty strings', () => {
    const data: GridData = {
      A1: 10, A2: 20, A3: createError(FormulaErrorType.DIV_ZERO),
      B1: '', B2: 'A', B3: '',
    };
    expectError(evalF('=AVERAGEIFS(A1:A3, B1:B3, "")', data), FormulaErrorType.DIV_ZERO);
  });
});

// ==============================================================
// COUNT
// ==============================================================
describe('COUNT', () => {
  it('skips errors, counts numeric only', () => {
    const data: GridData = {
      A1: 10, A2: createError(FormulaErrorType.DIV_ZERO), A3: 30,
    };
    expect(evalF('=COUNT(A1:A3)', data)).toBe(2);
  });

  it('returns 0 when all cells are errors', () => {
    const data: GridData = {
      A1: createError(FormulaErrorType.DIV_ZERO),
      A2: createError(FormulaErrorType.NA),
      A3: createError(FormulaErrorType.VALUE),
    };
    expect(evalF('=COUNT(A1:A3)', data)).toBe(0);
  });

  it('returns a plain number (not date-formatted) for date inputs', () => {
    // COUNT of 2 date cells should return 2, not a date serial
    const data: GridData = { A1: 45292, A2: 45293 }; // date serials
    expect(evalF('=COUNT(A1:A2)', data)).toBe(2);
  });
});

// ==============================================================
// COUNTA
// ==============================================================
describe('COUNTA', () => {
  it('counts error values as non-empty', () => {
    const data: GridData = {
      A1: 10, A2: createError(FormulaErrorType.DIV_ZERO), A3: 30,
    };
    expect(evalF('=COUNTA(A1:A3)', data)).toBe(3);
  });
});

// ==============================================================
// COUNTIF
// ==============================================================
describe('COUNTIF', () => {
  it('matches error criteria "#DIV/0!"', () => {
    const data: GridData = {
      A1: 10, A2: createError(FormulaErrorType.DIV_ZERO), A3: 10,
    };
    expect(evalF('=COUNTIF(A1:A3, "#DIV/0!")', data)).toBe(1);
  });
});

// ==============================================================
// MIN/MAX date formatting (formula engine returns number, formatting is separate)
// ==============================================================
describe('MIN', () => {
  it('returns a numeric value for time inputs', () => {
    // 10:00 = 0.41667, 08:00 = 0.33333
    const data: GridData = { A1: 0.41667, A2: 0.33333 };
    const result = evalF('=MIN(A1:A2)', data);
    expect(typeof result).toBe('number');
    expect(result).toBeCloseTo(0.33333, 4);
  });
});

// ==============================================================
// ABS
// ==============================================================
describe('ABS', () => {
  it('spills results for array literal input', () => {
    const result = evalF('=ABS({-10, 20, -30})');
    const values = expectMatrix(result);
    expect(values.flat()).toEqual([10, 20, 30]);
  });

  it('handles time value (numeric)', () => {
    const data: GridData = { A1: 0.416667 }; // 10:00
    const result = evalF('=ABS(A1)', data);
    expect(typeof result).toBe('number');
    expect(result).toBeCloseTo(0.416667, 5);
  });
});

// ==============================================================
// LEFT
// ==============================================================
describe('LEFT', () => {
  it('handles string with CHAR(10) line break', () => {
    const result = evalF('=LEFT("Hello"&CHAR(10)&"World", 6)');
    expect(typeof result).toBe('string');
    expect((result as string).startsWith('Hello')).toBe(true);
    expect((result as string).length).toBe(6);
  });

  it('spills results for array input', () => {
    const result = evalF('=LEFT({"Hello","World"}, 2)');
    const values = expectMatrix(result);
    expect(values.flat()).toEqual(['He', 'Wo']);
  });
});

// ==============================================================
// LEN / LOWER
// ==============================================================
describe('LEN', () => {
  it('spills results for array input', () => {
    const result = evalF('=LEN({"Hi","Hello"})');
    const values = expectMatrix(result);
    expect(values.flat()).toEqual([2, 5]);
  });
});

describe('LOWER', () => {
  it('spills results for array input', () => {
    const result = evalF('=LOWER({"HELLO","WORLD"})');
    const values = expectMatrix(result);
    expect(values.flat()).toEqual(['hello', 'world']);
  });

  it('handles CHAR(10) line break', () => {
    const result = evalF('=LOWER("HELLO"&CHAR(10)&"WORLD")');
    expect(result).toBe('hello\nworld');
  });
});

describe('UPPER', () => {
  it('handles CHAR(10) line break', () => {
    const result = evalF('=UPPER("hello"&CHAR(10)&"world")');
    expect(result).toBe('HELLO\nWORLD');
  });
});

// ==============================================================
// IF — blank cell comparison
// ==============================================================
describe('IF', () => {
  it('blank cell equals empty string', () => {
    // A1 is blank (null)
    expect(evalF('=IF(A1="","Blank","Not Blank")')).toBe('Blank');
  });
});

// ==============================================================
// IFS — strict coercion
// ==============================================================
describe('IFS', () => {
  it('returns #VALUE! when condition is empty string', () => {
    expectError(evalF('=IFS("","Yes", TRUE,"No")'), FormulaErrorType.VALUE);
  });

  it('returns #VALUE! when condition is whitespace text', () => {
    expectError(evalF('=IFS(" ","Yes", TRUE,"No")'), FormulaErrorType.VALUE);
  });
});

// ==============================================================
// INDIRECT + IFERROR — empty cell → 0
// ==============================================================
describe('INDIRECT', () => {
  it('returns 0 for empty cell reference', () => {
    // Z10000 is empty → INDIRECT returns 0, IFERROR wraps it
    const result = evalF('=IFERROR(INDIRECT("Z10000"),"Error")');
    expect(result).toBe(0);
  });
});

// ==============================================================
// VLOOKUP + IFERROR — empty lookup result → 0
// ==============================================================
describe('VLOOKUP empty result', () => {
  it('returns 0 when lookup match cell is empty', () => {
    const data: GridData = { A1: 10, B1: null };
    const result = evalF('=IFERROR(VLOOKUP(10,A1:B5,2,FALSE),"Not Found")', data);
    expect(result).toBe(0);
  });
});

// ==============================================================
// VLOOKUP + IFNA — empty lookup result → 0
// ==============================================================
describe('VLOOKUP + IFNA', () => {
  it('returns 0 not "Not Found" for empty match', () => {
    const data: GridData = { A1: 10, B1: null };
    const result = evalF('=IFNA(VLOOKUP(10,A1:B5,2,FALSE),"Not Found")', data);
    expect(result).toBe(0);
  });
});

// ==============================================================
// IFERROR + Dynamic Arrays
// ==============================================================
describe('IFERROR array support', () => {
  it('spills results for range input', () => {
    const data: GridData = { A1: 0, A2: 13, A3: 34 };
    const result = evalF('=IFERROR(A1:A3,"Error")', data);
    const values = expectMatrix(result);
    expect(values.flat()).toEqual([0, 13, 34]);
  });
});

// ==============================================================
// IFNA + Array Handling
// ==============================================================
describe('IFNA array support', () => {
  it('handles array constants with #N/A', () => {
    const result = evalF('=IFNA({1,#N/A,3},"Error")');
    const values = expectMatrix(result);
    expect(values.flat()).toEqual([1, 'Error', 3]);
  });
});

// ==============================================================
// AND — blank cell coerced to 0 in comparison
// ==============================================================
describe('AND', () => {
  it('blank cell compared to 0 returns TRUE', () => {
    // A1 is blank (null), A1=0 should be TRUE
    expect(evalF('=AND(A1=0)')).toBe(true);
  });

  it('ignores text arguments', () => {
    expect(evalF('=AND("text", TRUE)')).toBe(true);
  });

  it('ignores empty string', () => {
    expect(evalF('=AND("", TRUE)')).toBe(true);
  });
});

// ==============================================================
// OR
// ==============================================================
describe('OR', () => {
  it('ignores text and returns FALSE', () => {
    expect(evalF('=OR("text", FALSE)')).toBe(false);
  });
});

// ==============================================================
// NOT
// ==============================================================
describe('NOT', () => {
  it('returns #VALUE! for empty string', () => {
    expectError(evalF('=NOT("")'), FormulaErrorType.VALUE);
  });
});

// ==============================================================
// SWITCH
// ==============================================================
describe('SWITCH', () => {
  it('strict type: number 1 does not match string "1"', () => {
    expect(evalF('=SWITCH(1,"1","A",1,"B")')).toBe('B');
  });

  it('blank expression matches 0', () => {
    expect(evalF('=SWITCH(A1,0,"Zero","Default")')).toBe('Zero');
  });

  it('supports array input with spilled results', () => {
    const result = evalF('=SWITCH({1,2,3},1,"A",2,"B",3,"C")');
    const values = expectMatrix(result);
    expect(values.flat()).toEqual(['A', 'B', 'C']);
  });
});

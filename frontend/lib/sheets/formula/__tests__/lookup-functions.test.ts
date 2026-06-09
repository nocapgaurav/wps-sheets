import { describe, expect, it } from 'vitest';

import { evaluateFormula } from '../index';
import { FormulaErrorType, FormulaResult, FormulaValue, isFormulaError, isFormulaMatrix } from '../types';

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
  expect(isFormulaError(result)).toBe(true);
  if (isFormulaError(result)) {
    expect(result.type).toBe(errorType);
  }
}

describe('lookup functions', () => {
  it('evaluates ADDRESS', () => {
    expect(evalF('=ADDRESS(2, 3)')).toBe('$C$2');
  });

  it('evaluates AREAS', () => {
    expect(evalF('=AREAS(A1:B2)')).toBe(1);
  });

  it('evaluates CHOOSE', () => {
    expect(evalF('=CHOOSE(2, "A", "B", "C")')).toBe('B');
  });

  it('evaluates CHOOSECOLS', () => {
    const result = evalF('=CHOOSECOLS(A1:C2, 1, 3)', {
      A1: 1, B1: 2, C1: 3,
      A2: 4, B2: 5, C2: 6,
    });

    expect(isFormulaMatrix(result)).toBe(true);
    if (isFormulaMatrix(result)) {
      expect(result.values).toEqual([
        [1, 3],
        [4, 6],
      ]);
    }
  });

  it('evaluates CHOOSEROWS', () => {
    const result = evalF('=CHOOSEROWS(A1:B3, 1, 3)', {
      A1: 1, B1: 2,
      A2: 3, B2: 4,
      A3: 5, B3: 6,
    });

    expect(isFormulaMatrix(result)).toBe(true);
    if (isFormulaMatrix(result)) {
      expect(result.values).toEqual([
        [1, 2],
        [5, 6],
      ]);
    }
  });

  it('evaluates COLUMN and COLUMNS', () => {
    expect(evalF('=COLUMN(B3)')).toBe(2);
    expect(evalF('=COLUMNS(A1:C2)', { A1: 1, B1: 2, C1: 3, A2: 4, B2: 5, C2: 6 })).toBe(3);
  });

  it('evaluates DROP', () => {
    const result = evalF('=DROP(A1:C3, 1, 1)', {
      A1: 1, B1: 2, C1: 3,
      A2: 4, B2: 5, C2: 6,
      A3: 7, B3: 8, C3: 9,
    });

    expect(isFormulaMatrix(result)).toBe(true);
    if (isFormulaMatrix(result)) {
      expect(result.values).toEqual([
        [5, 6],
        [8, 9],
      ]);
    }
  });

  it('evaluates EXPAND', () => {
    const result = evalF('=EXPAND(A1:B1, 2, 3, 0)', {
      A1: 1,
      B1: 2,
    });

    expect(isFormulaMatrix(result)).toBe(true);
    if (isFormulaMatrix(result)) {
      expect(result.values).toEqual([
        [1, 2, 0],
        [0, 0, 0],
      ]);
    }
  });

  it('returns #N/A for FIELDVALUE', () => {
    expectError(evalF('=FIELDVALUE("city", "Population")'), FormulaErrorType.NA);
  });

  it('evaluates FILTER', () => {
    const result = evalF('=FILTER(A1:B3, C1:C3)', {
      A1: 'A', B1: 10, C1: true,
      A2: 'B', B2: 20, C2: false,
      A3: 'C', B3: 30, C3: true,
    });

    expect(isFormulaMatrix(result)).toBe(true);
    if (isFormulaMatrix(result)) {
      expect(result.values).toEqual([
        ['A', 10],
        ['C', 30],
      ]);
    }
  });

  it('evaluates FORMULATEXT for formula text input', () => {
    expect(evalF('=FORMULATEXT("=SUM(A1:A3)")')).toBe('=SUM(A1:A3)');
  });

  it('returns #N/A for GETPIVOTDATA', () => {
    expectError(evalF('=GETPIVOTDATA("Sales", A1)'), FormulaErrorType.NA);
  });

  it('evaluates GROUPBY with a named aggregator', () => {
    const result = evalF('=GROUPBY(A1:A5, B1:B5, SUM)', {
      A1: 'East', B1: 10,
      A2: 'West', B2: 5,
      A3: 'East', B3: 20,
      A4: 'West', B4: 15,
      A5: 'East', B5: 7,
    });

    expect(isFormulaMatrix(result)).toBe(true);
    if (isFormulaMatrix(result)) {
      expect(result.values).toEqual([
        ['East', 37],
        ['West', 20],
      ]);
    }
  });

  it('evaluates GROUPBY with a lambda aggregator', () => {
    const result = evalF('=GROUPBY(A1:A4, B1:B4, LAMBDA(values, MAX(values)))', {
      A1: 'East', B1: 10,
      A2: 'West', B2: 5,
      A3: 'East', B3: 20,
      A4: 'West', B4: 15,
    });

    expect(isFormulaMatrix(result)).toBe(true);
    if (isFormulaMatrix(result)) {
      expect(result.values).toEqual([
        ['East', 20],
        ['West', 15],
      ]);
    }
  });

  it('evaluates HLOOKUP', () => {
    expect(
      evalF('=HLOOKUP("Q2", A1:C3, 3, FALSE())', {
        A1: 'Q1', B1: 'Q2', C1: 'Q3',
        A2: 10, B2: 20, C2: 30,
        A3: 100, B3: 200, C3: 300,
      }),
    ).toBe(200);
  });

  it('evaluates HSTACK', () => {
    const result = evalF('=HSTACK(A1:B1, A2:B2)', {
      A1: 1, B1: 2,
      A2: 3, B2: 4,
    });

    expect(isFormulaMatrix(result)).toBe(true);
    if (isFormulaMatrix(result)) {
      expect(result.values).toEqual([[1, 2, 3, 4]]);
    }
  });

  it('evaluates HYPERLINK and IMAGE', () => {
    expect(evalF('=HYPERLINK("https://example.com", "Docs")')).toBe('Docs');
    expect(evalF('=IMAGE("/images/test-sample.png", "Preview")')).toBe('Preview');
  });

  it('evaluates INDEX', () => {
    expect(
      evalF('=INDEX(A1:C3, 2, 3)', {
        A1: 1, B1: 2, C1: 3,
        A2: 4, B2: 5, C2: 6,
        A3: 7, B3: 8, C3: 9,
      }),
    ).toBe(6);
  });

  it('evaluates INDEX column extraction', () => {
    const result = evalF('=INDEX(A1:C3, 0, 2)', {
      A1: 1, B1: 2, C1: 3,
      A2: 4, B2: 5, C2: 6,
      A3: 7, B3: 8, C3: 9,
    });

    expect(isFormulaMatrix(result)).toBe(true);
    if (isFormulaMatrix(result)) {
      expect(result.values).toEqual([[2], [5], [8]]);
    }
  });

  it('evaluates INDIRECT', () => {
    expect(evalF('=INDIRECT("B2")', { B2: 42 })).toBe(42);
  });

  it('evaluates LOOKUP and MATCH', () => {
    expect(
      evalF('=LOOKUP(4, A1:A4, B1:B4)', {
        A1: 1, A2: 3, A3: 4, A4: 6,
        B1: 10, B2: 30, B3: 40, B4: 60,
      }),
    ).toBe(40);
    expect(evalF('=MATCH("B", A1:A3, 0)', { A1: 'A', A2: 'B', A3: 'C' })).toBe(2);
  });

  it('evaluates OFFSET', () => {
    expect(evalF('=OFFSET(A2, 1, 1)', { B3: 99 })).toBe(99);
  });

  it('evaluates PIVOTBY and returns #N/A for PY', () => {
    const pivot = evalF('=PIVOTBY(A1:A4, B1:B4, C1:C4, SUM)', {
      A1: 'East', B1: 'A', C1: 10,
      A2: 'West', B2: 'A', C2: 5,
      A3: 'East', B3: 'B', C3: 20,
      A4: 'West', B4: 'B', C4: 15,
    });

    expect(isFormulaMatrix(pivot)).toBe(true);
    if (isFormulaMatrix(pivot)) {
      expect(pivot.values).toEqual([
        [null, 'A', 'B'],
        ['East', 10, 20],
        ['West', 5, 15],
      ]);
    }
    expectError(evalF('=PY("print(1)")'), FormulaErrorType.NA);
  });

  it('evaluates ROW and ROWS', () => {
    expect(evalF('=ROW(B3)')).toBe(3);
    expect(evalF('=ROWS(A1:C4)', { A1: 1 })).toBe(4);
  });

  it('evaluates SORT', () => {
    const result = evalF('=SORT(A1:B3, 2, -1, FALSE())', {
      A1: 'A', B1: 2,
      A2: 'B', B2: 3,
      A3: 'C', B3: 1,
    });

    expect(isFormulaMatrix(result)).toBe(true);
    if (isFormulaMatrix(result)) {
      expect(result.values).toEqual([
        ['B', 3],
        ['A', 2],
        ['C', 1],
      ]);
    }
  });

  it('evaluates SORTBY', () => {
    const result = evalF('=SORTBY(A1:B3, C1:C3, -1)', {
      A1: 'A', B1: 10, C1: 2,
      A2: 'B', B2: 20, C2: 3,
      A3: 'C', B3: 30, C3: 1,
    });

    expect(isFormulaMatrix(result)).toBe(true);
    if (isFormulaMatrix(result)) {
      expect(result.values).toEqual([
        ['B', 20],
        ['A', 10],
        ['C', 30],
      ]);
    }
  });

  it('evaluates TAKE', () => {
    const result = evalF('=TAKE(A1:C3, 2, 2)', {
      A1: 1, B1: 2, C1: 3,
      A2: 4, B2: 5, C2: 6,
      A3: 7, B3: 8, C3: 9,
    });

    expect(isFormulaMatrix(result)).toBe(true);
    if (isFormulaMatrix(result)) {
      expect(result.values).toEqual([
        [1, 2],
        [4, 5],
      ]);
    }
  });

  it('evaluates TOCOL and TOROW', () => {
    const toCol = evalF('=TOCOL(A1:B2)', {
      A1: 1, B1: 2,
      A2: 3, B2: 4,
    });
    const toRow = evalF('=TOROW(A1:B2)', {
      A1: 1, B1: 2,
      A2: 3, B2: 4,
    });

    expect(isFormulaMatrix(toCol)).toBe(true);
    expect(isFormulaMatrix(toRow)).toBe(true);
    if (isFormulaMatrix(toCol)) {
      expect(toCol.values).toEqual([[1], [2], [3], [4]]);
    }
    if (isFormulaMatrix(toRow)) {
      expect(toRow.values).toEqual([[1, 2, 3, 4]]);
    }
  });

  it('evaluates TRANSPOSE', () => {
    const result = evalF('=TRANSPOSE(A1:B2)', {
      A1: 1, B1: 2,
      A2: 3, B2: 4,
    });

    expect(isFormulaMatrix(result)).toBe(true);
    if (isFormulaMatrix(result)) {
      expect(result.values).toEqual([
        [1, 3],
        [2, 4],
      ]);
    }
  });

  it('evaluates TRIMRANGE', () => {
    const result = evalF('=TRIMRANGE(A1:D4)', {
      B2: 1, C2: 2,
      B3: 3, C3: 4,
    });

    expect(isFormulaMatrix(result)).toBe(true);
    if (isFormulaMatrix(result)) {
      expect(result.values).toEqual([
        [1, 2],
        [3, 4],
      ]);
    }
  });

  it('evaluates UNIQUE', () => {
    const result = evalF('=UNIQUE(A1:A4)', {
      A1: 1,
      A2: 2,
      A3: 2,
      A4: 3,
    });

    expect(isFormulaMatrix(result)).toBe(true);
    if (isFormulaMatrix(result)) {
      expect(result.values).toEqual([[1], [2], [3]]);
    }
  });

  it('evaluates VLOOKUP', () => {
    expect(
      evalF('=VLOOKUP("B", A1:B3, 2, FALSE())', {
        A1: 'A', B1: 10,
        A2: 'B', B2: 20,
        A3: 'C', B3: 30,
      }),
    ).toBe(20);
  });

  it('evaluates VSTACK', () => {
    const result = evalF('=VSTACK(A1:B1, A2:B2)', {
      A1: 1, B1: 2,
      A2: 3, B2: 4,
    });

    expect(isFormulaMatrix(result)).toBe(true);
    if (isFormulaMatrix(result)) {
      expect(result.values).toEqual([
        [1, 2],
        [3, 4],
      ]);
    }
  });

  it('evaluates WRAPCOLS and WRAPROWS', () => {
    const wrapCols = evalF('=WRAPCOLS(A1:A5, 2, 0)', {
      A1: 1, A2: 2, A3: 3, A4: 4, A5: 5,
    });
    const wrapRows = evalF('=WRAPROWS(A1:A5, 2, 0)', {
      A1: 1, A2: 2, A3: 3, A4: 4, A5: 5,
    });

    expect(isFormulaMatrix(wrapCols)).toBe(true);
    expect(isFormulaMatrix(wrapRows)).toBe(true);
    if (isFormulaMatrix(wrapCols)) {
      expect(wrapCols.values).toEqual([
        [1, 3, 5],
        [2, 4, 0],
      ]);
    }
    if (isFormulaMatrix(wrapRows)) {
      expect(wrapRows.values).toEqual([
        [1, 2],
        [3, 4],
        [5, 0],
      ]);
    }
  });

  it('evaluates XLOOKUP and XMATCH', () => {
    expect(
      evalF('=XLOOKUP("B", A1:A3, B1:B3)', {
        A1: 'A', B1: 10,
        A2: 'B', B2: 20,
        A3: 'C', B3: 30,
      }),
    ).toBe(20);
    expect(evalF('=XMATCH("B", A1:A3)', { A1: 'A', A2: 'B', A3: 'C' })).toBe(2);
  });
});

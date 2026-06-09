import { describe, expect, it } from 'vitest';

import { evaluateFormula } from '../index';
import { FormulaErrorType, FormulaResult, FormulaValue, createError, isFormulaError, isFormulaMatrix } from '../types';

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

describe('AND', () => {
  it('returns TRUE when all arguments are truthy', () => {
    expect(evalF('=AND(TRUE, 1, "TRUE")')).toBe(true);
  });

  it('returns FALSE when any argument is falsey', () => {
    expect(evalF('=AND(TRUE, 0, TRUE)')).toBe(false);
  });
});

describe('OR', () => {
  it('returns TRUE when any argument is truthy', () => {
    expect(evalF('=OR(FALSE, 0, TRUE)')).toBe(true);
  });

  it('returns FALSE when all arguments are falsey', () => {
    expect(evalF('=OR(FALSE, 0, "")')).toBe(false);
  });
});

describe('XOR', () => {
  it('returns TRUE when an odd number of arguments are true', () => {
    expect(evalF('=XOR(TRUE, FALSE, TRUE, TRUE)')).toBe(true);
  });

  it('returns FALSE when an even number of arguments are true', () => {
    expect(evalF('=XOR(TRUE, FALSE, TRUE, FALSE)')).toBe(false);
  });
});

describe('BITXOR', () => {
  it('returns a bitwise xor of two integers', () => {
    expect(evalF('=BITXOR(5, 3)')).toBe(6);
  });
});

describe('FALSE', () => {
  it('returns the logical value FALSE', () => {
    expect(evalF('=FALSE()')).toBe(false);
  });
});

describe('TRUE', () => {
  it('returns the logical value TRUE', () => {
    expect(evalF('=TRUE()')).toBe(true);
  });
});

describe('NOT', () => {
  it('reverses the logical value of its argument', () => {
    expect(evalF('=NOT(TRUE())')).toBe(false);
  });
});

describe('IF', () => {
  it('returns the true branch when the condition is true', () => {
    expect(evalF('=IF(TRUE, "yes", "no")')).toBe('yes');
  });

  it('returns the false branch when the condition is false', () => {
    expect(evalF('=IF(0, "yes", "no")')).toBe('no');
  });

  it('does not evaluate the unused branch', () => {
    expect(evalF('=IF(FALSE, 1/0, 42)')).toBe(42);
  });

  it('treats empty cell as equal to empty string', () => {
    // A1 is not in grid data → getCellValue returns null
    expect(evalF('=IF(A1="", "Empty", "Not Empty")')).toBe('Empty');
  });

  it('treats empty cell as equal to empty string with explicit null', () => {
    expect(evalF('=IF(A1="", "Empty", "Not Empty")', { A1: null })).toBe('Empty');
  });

  it('returns a spill array for IF with range condition (A1:A3>2)', () => {
    const result = evalF('=IF(A1:A3>2, "Yes", "No")', { A1: 5, A2: 1, A3: 3 });
    expect(isFormulaMatrix(result)).toBe(true);
    if (isFormulaMatrix(result)) {
      expect(result.rows).toBe(3);
      expect(result.cols).toBe(1);
      expect(result.values).toEqual([['Yes'], ['No'], ['Yes']]);
    }
  });

  it('returns a spill array for IF with range condition and empty cells', () => {
    const result = evalF('=IF(A1:A3>2, "Yes", "No")');
    expect(isFormulaMatrix(result)).toBe(true);
    if (isFormulaMatrix(result)) {
      expect(result.rows).toBe(3);
      expect(result.cols).toBe(1);
      expect(result.values).toEqual([['No'], ['No'], ['No']]);
    }
  });

  it('returns a spill array for IF with range equality check', () => {
    const result = evalF('=IF(A1:A2="hello", "match", "nope")', { A1: 'hello', A2: 'world' });
    expect(isFormulaMatrix(result)).toBe(true);
    if (isFormulaMatrix(result)) {
      expect(result.values).toEqual([['match'], ['nope']]);
    }
  });
});

describe('IFERROR', () => {
  it('returns the fallback value when the first expression errors', () => {
    expect(evalF('=IFERROR(1/0, "error")')).toBe('error');
  });

  it('returns the original value when no error occurs', () => {
    expect(evalF('=IFERROR(99, "error")')).toBe(99);
  });

  it('does not evaluate the fallback when the first expression succeeds', () => {
    expect(evalF('=IFERROR(1, 1/0)')).toBe(1);
  });

  it('handles #DIV/0! error literal', () => {
    expect(evalF('=IFERROR(#DIV/0!, "Handled")')).toBe('Handled');
  });

  it('handles #VALUE! error literal', () => {
    expect(evalF('=IFERROR(#VALUE!, "Handled")')).toBe('Handled');
  });

  it('handles #N/A error literal', () => {
    expect(evalF('=IFERROR(#N/A, "Handled")')).toBe('Handled');
  });

  it('handles #REF! error literal', () => {
    expect(evalF('=IFERROR(#REF!, "Handled")')).toBe('Handled');
  });

  it('handles #NAME? error literal', () => {
    expect(evalF('=IFERROR(#NAME?, "Handled")')).toBe('Handled');
  });

  it('returns spill array for IFERROR with range divided by zero (empty cells)', () => {
    const result = evalF('=IFERROR(A1:A3/0, "Error")');
    expect(isFormulaMatrix(result)).toBe(true);
    if (isFormulaMatrix(result)) {
      expect(result.rows).toBe(3);
      expect(result.cols).toBe(1);
      expect(result.values).toEqual([['Error'], ['Error'], ['Error']]);
    }
  });

  it('returns spill array for IFERROR with range divided by scalar (mixed results)', () => {
    const result = evalF('=IFERROR(A1:A3/2, "Error")', { A1: 10, A2: 'text', A3: 6 });
    expect(isFormulaMatrix(result)).toBe(true);
    if (isFormulaMatrix(result)) {
      expect(result.values[0][0]).toBe(5);
      expect(result.values[1][0]).toBe('Error');
      expect(result.values[2][0]).toBe(3);
    }
  });
});

describe('IFNA', () => {
  it('returns the fallback only for #N/A', () => {
    expect(evalF('=IFNA(A1, "missing")', { A1: createError(FormulaErrorType.NA) })).toBe('missing');
  });

  it('does not catch non-#N/A errors', () => {
    expectError(evalF('=IFNA(1/0, "missing")'), FormulaErrorType.DIV_ZERO);
  });
});

describe('LAMBDA', () => {
  it('evaluates inline LAMBDA invocation with single param', () => {
    expect(evalF('=LAMBDA(x, x+1)(5)')).toBe(6);
  });

  it('evaluates inline LAMBDA invocation with multiple params', () => {
    expect(evalF('=LAMBDA(a, b, a*b)(3, 7)')).toBe(21);
  });

  it('evaluates LAMBDA with string operations', () => {
    expect(evalF('=LAMBDA(x, x&" world")("hello")')).toBe('hello world');
  });

  it('evaluates LAMBDA referencing cells', () => {
    expect(evalF('=LAMBDA(x, x+A1)(10)', { A1: 5 })).toBe(15);
  });

  it('returns error for wrong number of invocation args', () => {
    expectError(evalF('=LAMBDA(x, y, x+y)(1)'), FormulaErrorType.VALUE);
  });
});

describe('IFS', () => {
  it('returns the first matching value', () => {
    expect(evalF('=IFS(FALSE, 1, 2>1, 3)')).toBe(3);
  });

  it('does not evaluate later pairs after a match is found', () => {
    expect(evalF('=IFS(TRUE, 1, 1/0, 2)')).toBe(1);
  });

  it('returns #N/A when no condition is true', () => {
    expectError(evalF('=IFS(FALSE, 1, FALSE, 2)'), FormulaErrorType.NA);
  });
});

describe('SWITCH', () => {
  it('returns the result for the matching case', () => {
    expect(evalF('=SWITCH("B", "A", 1, "B", 2, 0)')).toBe(2);
  });

  it('returns the default when no value matches', () => {
    expect(evalF('=SWITCH(5, 1, "a", 2, "b", "other")')).toBe('other');
  });
});

describe('LET', () => {
  it('evaluates variable bindings in order', () => {
    expect(evalF('=LET(x, 2, y, 3, x + y)')).toBe(5);
  });

  it('does not propagate errors from unused variables', () => {
    expect(evalF('=LET(a, 1/0, 5)')).toBe(5);
  });

  it('does not propagate errors from unused variables with multiple bindings', () => {
    expect(evalF('=LET(x, 10/2, y, 1/0, x)')).toBe(5);
  });

  it('propagates errors from used variables', () => {
    expectError(evalF('=LET(x, 1/0, x)'), FormulaErrorType.DIV_ZERO);
  });

  it('allows later variables to reference earlier ones', () => {
    expect(evalF('=LET(x, 3, y, x*2, y+1)')).toBe(7);
  });

  it('supports nested LET with outer variable access', () => {
    expect(evalF('=LET(x, 5, LET(y, 3, x+y))')).toBe(8);
  });

  it('supports deeply nested LET', () => {
    expect(evalF('=LET(a, 1, LET(b, 2, LET(c, 3, a+b+c)))')).toBe(6);
  });

  it('inner LET can shadow outer variables', () => {
    expect(evalF('=LET(x, 10, LET(x, 20, x))')).toBe(20);
  });

  it('supports array binding with element-wise operations', () => {
    const result = evalF('=LET(x, A1:A3, x*2)', { A1: 60 });
    expect(isFormulaMatrix(result)).toBe(true);
    if (isFormulaMatrix(result)) {
      expect(result.rows).toBe(3);
      expect(result.cols).toBe(1);
      expect(result.values).toEqual([[120], [0], [0]]);
    }
  });

  it('supports array binding with all values populated', () => {
    const result = evalF('=LET(x, A1:A3, x+10)', { A1: 1, A2: 2, A3: 3 });
    expect(isFormulaMatrix(result)).toBe(true);
    if (isFormulaMatrix(result)) {
      expect(result.values).toEqual([[11], [12], [13]]);
    }
  });
});

describe('BYROW', () => {
  it('applies a lambda to each row and returns a single-column matrix', () => {
    const result = evalF('=BYROW(A1:B2, LAMBDA(array, MAX(array)))', {
      A1: 1,
      B1: 2,
      A2: 3,
      B2: 4,
    });

    expect(isFormulaMatrix(result)).toBe(true);
    if (isFormulaMatrix(result)) {
      expect(result.values).toEqual([[2], [4]]);
    }
  });
});

describe('BYCOL', () => {
  it('applies a lambda to each column and returns a single-row matrix', () => {
    const result = evalF('=BYCOL(A1:B2, LAMBDA(array, SUM(array)))', {
      A1: 1,
      B1: 2,
      A2: 3,
      B2: 4,
    });

    expect(isFormulaMatrix(result)).toBe(true);
    if (isFormulaMatrix(result)) {
      expect(result.values).toEqual([[4, 6]]);
    }
  });
});

describe('MAKEARRAY', () => {
  it('builds a matrix from row and column indexes', () => {
    const result = evalF('=MAKEARRAY(2, 3, LAMBDA(r, c, r + c))');

    expect(isFormulaMatrix(result)).toBe(true);
    if (isFormulaMatrix(result)) {
      expect(result.values).toEqual([
        [2, 3, 4],
        [3, 4, 5],
      ]);
    }
  });

  it('returns #CALC! when LAMBDA returns an array', () => {
    const result = evalF('=MAKEARRAY(2, 2, LAMBDA(r, c, A1:A2))');
    expect(isFormulaMatrix(result)).toBe(true);
    if (isFormulaMatrix(result)) {
      expect(result.rows).toBe(2);
      expect(result.cols).toBe(2);
      // Every cell should be #CALC! since the lambda returns an array
      for (const row of result.values) {
        for (const cell of row) {
          expect(isFormulaError(cell)).toBe(true);
          if (isFormulaError(cell)) {
            expect(cell.type).toBe(FormulaErrorType.CALC);
          }
        }
      }
    }
  });

  it('stores per-cell errors instead of aborting the entire array', () => {
    const result = evalF('=MAKEARRAY(2, 2, LAMBDA(r, c, IF(r=1, 1/0, 1)))');

    expect(isFormulaMatrix(result)).toBe(true);
    if (isFormulaMatrix(result)) {
      expect(result.rows).toBe(2);
      expect(result.cols).toBe(2);
      // First row: #DIV/0! errors
      expect(isFormulaError(result.values[0][0])).toBe(true);
      expect(isFormulaError(result.values[0][1])).toBe(true);
      // Second row: value 1
      expect(result.values[1][0]).toBe(1);
      expect(result.values[1][1]).toBe(1);
    }
  });
});

describe('MAP', () => {
  it('applies a lambda to each value in an array', () => {
    const result = evalF('=MAP(A1:B2, LAMBDA(value, value * 2))', {
      A1: 1,
      B1: 2,
      A2: 3,
      B2: 4,
    });

    expect(isFormulaMatrix(result)).toBe(true);
    if (isFormulaMatrix(result)) {
      expect(result.values).toEqual([
        [2, 4],
        [6, 8],
      ]);
    }
  });

  it('supports mapping multiple arrays', () => {
    const result = evalF('=MAP(A1:B1, A2:B2, LAMBDA(left, right, left + right))', {
      A1: 1,
      B1: 2,
      A2: 3,
      B2: 4,
    });

    expect(isFormulaMatrix(result)).toBe(true);
    if (isFormulaMatrix(result)) {
      expect(result.values).toEqual([[4, 6]]);
    }
  });

  it('stores per-cell errors instead of aborting the entire array', () => {
    const result = evalF('=MAP(A1:A3, LAMBDA(x, IF(x=2, 1/0, x)))', {
      A1: 1,
      A2: 2,
      A3: 3,
    });

    expect(isFormulaMatrix(result)).toBe(true);
    if (isFormulaMatrix(result)) {
      expect(result.rows).toBe(3);
      expect(result.cols).toBe(1);
      expect(result.values[0][0]).toBe(1);
      expect(isFormulaError(result.values[1][0])).toBe(true);
      if (isFormulaError(result.values[1][0])) {
        expect(result.values[1][0].type).toBe(FormulaErrorType.DIV_ZERO);
      }
      expect(result.values[2][0]).toBe(3);
    }
  });

  it('returns #CALC! when LAMBDA produces an array result', () => {
    const result = evalF('=MAP(A1:A3, LAMBDA(x, A1:A3))', { A1: 1, A2: 2, A3: 3 });
    expect(isFormulaMatrix(result)).toBe(true);
    if (isFormulaMatrix(result)) {
      for (const row of result.values) {
        for (const cell of row) {
          expect(isFormulaError(cell)).toBe(true);
          if (isFormulaError(cell)) {
            expect(cell.type).toBe(FormulaErrorType.CALC);
          }
        }
      }
    }
  });
});

describe('REDUCE', () => {
  it('reduces an array to a single value', () => {
    expect(evalF('=REDUCE(0, A1:A3, LAMBDA(acc, value, acc + value))', {
      A1: 1,
      A2: 2,
      A3: 3,
    })).toBe(6);
  });
});

describe('SCAN', () => {
  it('returns each accumulation step as an array', () => {
    const result = evalF('=SCAN(0, A1:A3, LAMBDA(acc, value, acc + value))', {
      A1: 1,
      A2: 2,
      A3: 3,
    });

    expect(isFormulaMatrix(result)).toBe(true);
    if (isFormulaMatrix(result)) {
      expect(result.values).toEqual([[1], [3], [6]]);
    }
  });

  it('returns #CALC! when LAMBDA produces an array result', () => {
    const result = evalF('=SCAN(0, A1:A3, LAMBDA(acc, x, A1:A3))', { A1: 1, A2: 2, A3: 3 });
    expect(isFormulaMatrix(result)).toBe(true);
    if (isFormulaMatrix(result)) {
      for (const row of result.values) {
        for (const cell of row) {
          expect(isFormulaError(cell)).toBe(true);
          if (isFormulaError(cell)) {
            expect(cell.type).toBe(FormulaErrorType.CALC);
          }
        }
      }
    }
  });
});

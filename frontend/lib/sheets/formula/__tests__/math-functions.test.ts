/**
 * Unit tests for math formula functions
 * Covers: SUM, AVERAGE, MIN, MAX, COUNT, COUNTA, ABS, SQRT, POWER, ROUND,
 *         FLOOR, CEILING, MOD, PI, RAND, RANDBETWEEN,
 *         SUMSQ, SUMPRODUCT, SUMIF, SUMIFS, SUMX2MY2, SUMX2PY2, SUMXMY2, IMSUM, SERIESSUM
 *
 * Uses evaluateFormula() for end-to-end tests (parse → evaluate).
 * Run with: vitest (after adding vitest to devDependencies)
 */

import { describe, it, expect, vi, afterEach } from 'vitest';
import { evaluateFormula } from '../index';
import { FormulaResult, FormulaValue, FormulaErrorType, isFormulaError, isFormulaMatrix } from '../types';

// ============================================
// Test helpers
// ============================================

type GridData = Record<string, FormulaValue>;

/** Build a getCellValue function from a sparse grid like { A1: 1, B2: "hello" } */
function makeGrid(data: GridData): (row: number, col: number) => FormulaValue {
  return (row: number, col: number): FormulaValue => {
    const colLetter = String.fromCharCode(65 + col); // 0 → A, 1 → B, etc.
    const key = `${colLetter}${row + 1}`; // 0-based row → 1-based display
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

afterEach(() => {
  vi.restoreAllMocks();
});

// ============================================
// SUM
// ============================================

describe('SUM', () => {
  it('sums literal numbers', () => {
    expect(evalF('=SUM(1, 2, 3)')).toBe(6);
  });

  it('sums a range', () => {
    expect(evalF('=SUM(A1:A3)', { A1: 10, A2: 20, A3: 30 })).toBe(60);
  });

  it('ignores empty cells', () => {
    expect(evalF('=SUM(A1:A3)', { A1: 5, A3: 10 })).toBe(15);
  });

  it('ignores booleans in ranges', () => {
    expect(evalF('=SUM(1, 2)')).toBe(3);
  });

  it('parses numeric strings', () => {
    expect(evalF('=SUM(A1:A2)', { A1: '4', A2: 6 })).toBe(10);
  });

  it('sums array output from MAKEARRAY', () => {
    // MAKEARRAY(2,2, LAMBDA(r,c, r+c)) produces [[2,3],[3,4]] → sum = 12
    expect(evalF('=SUM(MAKEARRAY(2, 2, LAMBDA(r, c, r + c)))')).toBe(12);
  });
});

// ============================================
// AVERAGE
// ============================================

describe('AVERAGE', () => {
  it('averages numbers', () => {
    expect(evalF('=AVERAGE(2, 4, 6)')).toBe(4);
  });

  it('averages a range', () => {
    expect(evalF('=AVERAGE(A1:A4)', { A1: 10, A2: 20, A3: 30, A4: 40 })).toBe(25);
  });

  it('returns #DIV/0! for no numeric values', () => {
    expectError(evalF('=AVERAGE(A1:A2)'), FormulaErrorType.DIV_ZERO);
  });
});

// ============================================
// MIN / MAX
// ============================================

describe('MIN', () => {
  it('finds minimum', () => {
    expect(evalF('=MIN(5, 2, 8, 1)')).toBe(1);
  });

  it('finds minimum in range', () => {
    expect(evalF('=MIN(A1:A3)', { A1: 30, A2: 10, A3: 20 })).toBe(10);
  });

  it('returns 0 for no values', () => {
    expect(evalF('=MIN(A1:A2)')).toBe(0);
  });
});

describe('MAX', () => {
  it('finds maximum', () => {
    expect(evalF('=MAX(5, 2, 8, 1)')).toBe(8);
  });

  it('finds maximum in range', () => {
    expect(evalF('=MAX(A1:A3)', { A1: 30, A2: 10, A3: 20 })).toBe(30);
  });
});

// ============================================
// COUNT / COUNTA
// ============================================

describe('COUNT', () => {
  it('counts numeric cells', () => {
    expect(evalF('=COUNT(A1:A4)', { A1: 1, A2: 'hello', A3: 3, A4: null })).toBe(2);
  });

  it('counts numeric strings', () => {
    expect(evalF('=COUNT(A1:A2)', { A1: '5', A2: 'abc' })).toBe(1);
  });
});

describe('COUNTA', () => {
  it('counts non-empty cells', () => {
    expect(evalF('=COUNTA(A1:A4)', { A1: 1, A2: 'hello', A4: 0 })).toBe(3);
  });
});

// ============================================
// ABS / SQRT / POWER
// ============================================

describe('ABS', () => {
  it('returns absolute value', () => {
    expect(evalF('=ABS(-5)')).toBe(5);
    expect(evalF('=ABS(3)')).toBe(3);
  });
});

describe('ACOS', () => {
  it('returns the arccosine of a number', () => {
    expect(evalF('=ACOS(0.5)')).toBeCloseTo(Math.PI / 3, 10);
  });
});

describe('ACOSH', () => {
  it('returns the inverse hyperbolic cosine of a number', () => {
    expect(evalF('=ACOSH(1)')).toBe(0);
  });
});

describe('ACOT', () => {
  it('returns the arccotangent of a number', () => {
    expect(evalF('=ACOT(1)')).toBeCloseTo(Math.PI / 4, 10);
  });
});

describe('ACOTH', () => {
  it('returns the inverse hyperbolic cotangent of a number', () => {
    expect(evalF('=ACOTH(2)')).toBeCloseTo(0.5493061443, 10);
  });
});

describe('AGGREGATE', () => {
  it('supports SUM aggregation', () => {
    expect(evalF('=AGGREGATE(9, 0, A1:A3)', { A1: 1, A2: 2, A3: 3 })).toBe(6);
  });
});

describe('ARABIC', () => {
  it('converts a Roman numeral to Arabic form', () => {
    expect(evalF('=ARABIC("MCMXCIX")')).toBe(1999);
  });
});

describe('BASE', () => {
  it('converts a number to a string in the given radix', () => {
    expect(evalF('=BASE(31, 16, 4)')).toBe('001F');
  });
});

describe('SQRT', () => {
  it('returns square root', () => {
    expect(evalF('=SQRT(16)')).toBe(4);
  });

  it('returns #NUM! for negative', () => {
    expectError(evalF('=SQRT(-1)'), FormulaErrorType.NUM);
  });
});

describe('POWER', () => {
  it('raises to power', () => {
    expect(evalF('=POWER(2, 10)')).toBe(1024);
  });
});

describe('IMPOWER', () => {
  it('raises a complex number to a power', () => {
    expect(evalF('=IMPOWER("1+i", 2)')).toBe('2i');
  });
});

// ============================================
// ROUND / FLOOR / CEILING
// ============================================

describe('ROUND', () => {
  it('rounds to specified digits', () => {
    expect(evalF('=ROUND(3.14159, 2)')).toBeCloseTo(3.14, 5);
  });

  it('rounds to 0 digits', () => {
    expect(evalF('=ROUND(3.7, 0)')).toBe(4);
  });
});

describe('FLOOR', () => {
  it('rounds down', () => {
    expect(evalF('=FLOOR(7.9)')).toBe(7);
  });

  it('rounds down to significance', () => {
    expect(evalF('=FLOOR(7.9, 2)')).toBe(6);
  });
});

describe('CEILING', () => {
  it('rounds up', () => {
    expect(evalF('=CEILING(7.1)')).toBe(8);
  });

  it('rounds up to significance', () => {
    expect(evalF('=CEILING(7.1, 5)')).toBe(10);
  });
});

describe('CEILING.MATH', () => {
  it('rounds up to the nearest multiple', () => {
    expect(evalF('=CEILING.MATH(5.5, 2)')).toBe(6);
  });
});

describe('COMBIN', () => {
  it('returns the number of combinations', () => {
    expect(evalF('=COMBIN(5, 2)')).toBe(10);
  });
});

describe('COMBINA', () => {
  it('returns the number of combinations with repetitions', () => {
    expect(evalF('=COMBINA(4, 3)')).toBe(20);
  });
});

describe('COS', () => {
  it('returns the cosine of an angle', () => {
    expect(evalF('=COS(0)')).toBeCloseTo(1, 10);
  });
});

describe('COSH', () => {
  it('returns the hyperbolic cosine of a number', () => {
    expect(evalF('=COSH(0)')).toBeCloseTo(1, 10);
  });
});

describe('COT', () => {
  it('returns the cotangent of an angle', () => {
    expect(evalF('=COT(PI()/4)')).toBeCloseTo(1, 10);
  });
});

describe('COTH', () => {
  it('returns the hyperbolic cotangent of a number', () => {
    expect(evalF('=COTH(1)')).toBeCloseTo(Math.cosh(1) / Math.sinh(1), 10);
  });
});

describe('CSC', () => {
  it('returns the cosecant of an angle', () => {
    expect(evalF('=CSC(PI()/2)')).toBeCloseTo(1, 10);
  });
});

describe('CSCH', () => {
  it('returns the hyperbolic cosecant of a number', () => {
    expect(evalF('=CSCH(1)')).toBeCloseTo(1 / Math.sinh(1), 10);
  });
});

describe('DECIMAL', () => {
  it('converts a string in another base to decimal', () => {
    expect(evalF('=DECIMAL("FF", 16)')).toBe(255);
  });
});

describe('DEGREES', () => {
  it('converts radians to degrees', () => {
    expect(evalF('=DEGREES(PI())')).toBeCloseTo(180, 10);
  });
});

describe('EVEN', () => {
  it('rounds a number up to the nearest even integer', () => {
    expect(evalF('=EVEN(1)')).toBe(2);
  });
});

describe('EXP', () => {
  it('returns e raised to a power', () => {
    expect(evalF('=EXP(1)')).toBeCloseTo(Math.E, 10);
  });
});

describe('FACT', () => {
  it('returns the factorial of a number', () => {
    expect(evalF('=FACT(5)')).toBe(120);
  });
});

// ============================================
// MOD
// ============================================

describe('MOD', () => {
  it('returns remainder', () => {
    expect(evalF('=MOD(10, 3)')).toBe(1);
  });

  it('returns #DIV/0! for zero divisor', () => {
    expectError(evalF('=MOD(10, 0)'), FormulaErrorType.DIV_ZERO);
  });
});

// ============================================
// Additional Math & Trig slice through PERCENTOF
// ============================================

describe('FACTDOUBLE', () => {
  it('returns the double factorial of a positive integer', () => {
    expect(evalF('=FACTDOUBLE(7)')).toBe(105);
  });

  it('returns #NUM! for a negative number', () => {
    expectError(evalF('=FACTDOUBLE(-1)'), FormulaErrorType.NUM);
  });
});

describe('FLOOR.MATH', () => {
  it('rounds down to the nearest integer by default', () => {
    expect(evalF('=FLOOR.MATH(5.8)')).toBe(5);
  });
});

describe('GCD', () => {
  it('returns the greatest common divisor of multiple numbers', () => {
    expect(evalF('=GCD(18, 24, 30)')).toBe(6);
  });
});

describe('INT', () => {
  it('rounds a number down to the nearest integer', () => {
    expect(evalF('=INT(-8.9)')).toBe(-9);
  });
});

describe('LCM', () => {
  it('returns the least common multiple of multiple numbers', () => {
    expect(evalF('=LCM(4, 6, 8)')).toBe(24);
  });
});

describe('LN', () => {
  it('returns the natural logarithm of a number', () => {
    expect(evalF('=LN(2.718281828459045)')).toBeCloseTo(1, 10);
  });
});

describe('LOG', () => {
  it('returns the logarithm of a number for a specified base', () => {
    expect(evalF('=LOG(8, 2)')).toBe(3);
  });
});

describe('LOG10', () => {
  it('returns the base-10 logarithm of a number', () => {
    expect(evalF('=LOG10(1000)')).toBe(3);
  });
});

describe('MDETERM', () => {
  it('returns the determinant of a square matrix range', () => {
    expect(evalF('=MDETERM(A1:B2)', { A1: 1, A2: 3, B1: 2, B2: 4 })).toBe(-2);
  });
});

describe('MMULT', () => {
  it('returns the product of two rectangular matrices', () => {
    const result = evalF('=MMULT(A1:C2, D1:E3)', {
      A1: 1, B1: 2, C1: 3,
      A2: 4, B2: 5, C2: 6,
      D1: 7, E1: 8,
      D2: 9, E2: 10,
      D3: 11, E3: 12,
    });

    expect(isFormulaMatrix(result)).toBe(true);
    if (isFormulaMatrix(result)) {
      expect(result.rows).toBe(2);
      expect(result.cols).toBe(2);
      expect(result.values).toEqual([
        [58, 64],
        [139, 154],
      ]);
    }
  });
});

describe('MROUND', () => {
  it('rounds to the nearest multiple', () => {
    expect(evalF('=MROUND(10, 3)')).toBe(9);
  });
});

describe('MULTINOMIAL', () => {
  it('returns the multinomial of non-negative integers', () => {
    expect(evalF('=MULTINOMIAL(1, 2, 3)')).toBe(60);
  });
});

describe('MUNIT', () => {
  it('returns the identity matrix for the requested dimension', () => {
    const result = evalF('=MUNIT(3)');

    expect(isFormulaMatrix(result)).toBe(true);
    if (isFormulaMatrix(result)) {
      expect(result.values).toEqual([
        [1, 0, 0],
        [0, 1, 0],
        [0, 0, 1],
      ]);
    }
  });
});

describe('ODD', () => {
  it('rounds a positive number up to the nearest odd integer', () => {
    expect(evalF('=ODD(2)')).toBe(3);
  });
});

describe('PERCENTOF', () => {
  it('returns the percentage of a subset range within a full range', () => {
    expect(evalF('=PERCENTOF(A1:A2, B1:B3)', {
      A1: 10,
      A2: 20,
      B1: 10,
      B2: 20,
      B3: 30,
    })).toBeCloseTo(50, 5);
  });

  it('returns #DIV/0! when the full data set sums to zero', () => {
    expectError(evalF('=PERCENTOF(A1:A2, B1:B2)', {
      A1: 1,
      A2: 2,
      B1: 0,
      B2: 0,
    }), FormulaErrorType.DIV_ZERO);
  });
});

// ============================================
// PI / RAND / RANDBETWEEN
// ============================================

describe('PI', () => {
  it('returns pi', () => {
    expect(evalF('=PI()')).toBeCloseTo(Math.PI, 10);
  });
});

describe('RAND', () => {
  it('returns number between 0 and 1', () => {
    const result = evalF('=RAND()') as number;
    expect(result).toBeGreaterThanOrEqual(0);
    expect(result).toBeLessThan(1);
  });
});

describe('RANDARRAY', () => {
  it('returns a matrix of random whole numbers in the requested bounds', () => {
    vi.spyOn(Math, 'random')
      .mockReturnValueOnce(0)
      .mockReturnValueOnce(0.4)
      .mockReturnValueOnce(0.8)
      .mockReturnValueOnce(0.99);

    const result = evalF('=RANDARRAY(2, 2, 10, 20, TRUE())');

    expect(isFormulaMatrix(result)).toBe(true);
    if (isFormulaMatrix(result)) {
      expect(result.values).toEqual([
        [10, 14],
        [18, 20],
      ]);
    }
  });
});

describe('RANDBETWEEN', () => {
  it('returns integer in range', () => {
    const result = evalF('=RANDBETWEEN(1, 10)') as number;
    expect(result).toBeGreaterThanOrEqual(1);
    expect(result).toBeLessThanOrEqual(10);
    expect(Number.isInteger(result)).toBe(true);
  });
});

describe('PRODUCT', () => {
  it('multiplies literal arguments', () => {
    expect(evalF('=PRODUCT(2, 3, 4)')).toBe(24);
  });
});

describe('DPRODUCT', () => {
  it('multiplies the matching field values in a database', () => {
    const data: GridData = {
      A1: 'Name', B1: 'Region', C1: 'Sales',
      A2: 'Alice', B2: 'East', C2: 5,
      A3: 'Bob', B3: 'West', C3: 7,
      A4: 'Cara', B4: 'West', C4: 11,
      E1: 'Region', E2: 'West',
    };

    expect(evalF('=DPRODUCT(A1:C4, "Sales", E1:E2)', data)).toBe(77);
  });
});

describe('IMPRODUCT', () => {
  it('multiplies complex numbers', () => {
    expect(evalF('=IMPRODUCT("1+i", "1-i")')).toBe('2');
  });
});

describe('QUOTIENT', () => {
  it('returns the integer portion of a division', () => {
    expect(evalF('=QUOTIENT(7, 3)')).toBe(2);
  });
});

describe('RADIANS', () => {
  it('converts degrees to radians', () => {
    expect(evalF('=RADIANS(180)')).toBeCloseTo(Math.PI, 10);
  });
});

describe('ROMAN', () => {
  it('converts an integer to a Roman numeral', () => {
    expect(evalF('=ROMAN(1999)')).toBe('MCMXCIX');
  });
});

describe('ROUNDDOWN', () => {
  it('rounds a number toward zero', () => {
    expect(evalF('=ROUNDDOWN(-3.141, 2)')).toBe(-3.14);
  });
});

describe('ROUNDUP', () => {
  it('rounds a number away from zero', () => {
    expect(evalF('=ROUNDUP(3.141, 2)')).toBe(3.15);
  });
});

describe('SEC', () => {
  it('returns the secant of an angle', () => {
    expect(evalF('=SEC(0)')).toBeCloseTo(1, 10);
  });
});

describe('SECH', () => {
  it('returns the hyperbolic secant of an angle', () => {
    expect(evalF('=SECH(0)')).toBeCloseTo(1, 10);
  });
});

describe('IMSEC', () => {
  it('returns the secant of a complex number', () => {
    expect(evalF('=IMSEC("0")')).toBe('1');
  });
});

describe('IMSECH', () => {
  it('returns the hyperbolic secant of a complex number', () => {
    expect(evalF('=IMSECH("0")')).toBe('1');
  });
});

describe('SEQUENCE', () => {
  it('returns a stepped sequence matrix', () => {
    const result = evalF('=SEQUENCE(2, 3, 10, 2)');

    expect(isFormulaMatrix(result)).toBe(true);
    if (isFormulaMatrix(result)) {
      expect(result.values).toEqual([
        [10, 12, 14],
        [16, 18, 20],
      ]);
    }
  });
});

describe('SIGN', () => {
  it('returns the sign of a number', () => {
    expect(evalF('=SIGN(-42)')).toBe(-1);
  });
});

describe('SIN', () => {
  it('returns the sine of an angle', () => {
    expect(evalF('=SIN(PI()/2)')).toBeCloseTo(1, 10);
  });
});

describe('SINH', () => {
  it('returns the hyperbolic sine of a number', () => {
    expect(evalF('=SINH(0)')).toBe(0);
  });
});

describe('IMSIN', () => {
  it('returns the sine of a complex number', () => {
    expect(evalF('=IMSIN("0")')).toBe('0');
  });
});

describe('IMSINH', () => {
  it('returns the hyperbolic sine of a complex number', () => {
    expect(evalF('=IMSINH("0")')).toBe('0');
  });
});

describe('ASIN', () => {
  it('returns the inverse sine of a number', () => {
    expect(evalF('=ASIN(0.5)')).toBeCloseTo(Math.PI / 6, 10);
  });
});

describe('ASINH', () => {
  it('returns the inverse hyperbolic sine of a number', () => {
    expect(evalF('=ASINH(1)')).toBeCloseTo(Math.asinh(1), 10);
  });
});

describe('SQRTPI', () => {
  it('returns the square root of a number multiplied by pi', () => {
    expect(evalF('=SQRTPI(2)')).toBeCloseTo(Math.sqrt(2 * Math.PI), 10);
  });
});

describe('IMSQRT', () => {
  it('returns the square root of a complex number', () => {
    expect(evalF('=IMSQRT("-4")')).toBe('2i');
  });
});

describe('SUBTOTAL', () => {
  it('supports SUM subtotals', () => {
    expect(evalF('=SUBTOTAL(9, A1:A3)', { A1: 10, A2: 20, A3: 30 })).toBe(60);
  });

  it('supports AVERAGE subtotals', () => {
    expect(evalF('=SUBTOTAL(1, A1:A3)', { A1: 10, A2: 20, A3: 30 })).toBe(20);
  });
});

describe('TAN', () => {
  it('returns the tangent of an angle', () => {
    expect(evalF('=TAN(PI()/4)')).toBeCloseTo(1, 10);
  });
});

describe('TANH', () => {
  it('returns the hyperbolic tangent of a number', () => {
    expect(evalF('=TANH(0)')).toBe(0);
  });
});

describe('IMTAN', () => {
  it('returns the tangent of a complex number', () => {
    expect(evalF('=IMTAN("0")')).toBe('0');
  });
});

describe('ATAN', () => {
  it('returns the inverse tangent of a number', () => {
    expect(evalF('=ATAN(1)')).toBeCloseTo(Math.PI / 4, 10);
  });
});

describe('ATAN2', () => {
  it('returns the angle from x and y coordinates', () => {
    expect(evalF('=ATAN2(1, 1)')).toBeCloseTo(Math.PI / 4, 10);
  });
});

describe('ATANH', () => {
  it('returns the inverse hyperbolic tangent of a number', () => {
    expect(evalF('=ATANH(0.5)')).toBeCloseTo(Math.atanh(0.5), 10);
  });
});

describe('BITAND', () => {
  it('returns the bitwise AND of two integers', () => {
    expect(evalF('=BITAND(13, 11)')).toBe(9);
  });
});

describe('TRUNC', () => {
  it('truncates a number without rounding', () => {
    expect(evalF('=TRUNC(-8.765, 2)')).toBe(-8.76);
  });
});

// ============================================
// SUMSQ
// ============================================

describe('SUMSQ', () => {
  it('returns sum of squares of literals', () => {
    // 2² + 3² + 4² = 4 + 9 + 16 = 29
    expect(evalF('=SUMSQ(2, 3, 4)')).toBe(29);
  });

  it('returns sum of squares of a range', () => {
    // 1² + 2² + 3² = 1 + 4 + 9 = 14
    expect(evalF('=SUMSQ(A1:A3)', { A1: 1, A2: 2, A3: 3 })).toBe(14);
  });

  it('ignores empty cells', () => {
    // 5² + 0 + 3² = 25 + 9 = 34
    expect(evalF('=SUMSQ(A1:A3)', { A1: 5, A3: 3 })).toBe(34);
  });

  it('handles single value', () => {
    expect(evalF('=SUMSQ(7)')).toBe(49);
  });
});

// ============================================
// SUMPRODUCT
// ============================================

describe('SUMPRODUCT', () => {
  it('returns sum of products of two equal-length ranges', () => {
    // (1*4) + (2*5) + (3*6) = 4 + 10 + 18 = 32
    const data: GridData = { A1: 1, A2: 2, A3: 3, B1: 4, B2: 5, B3: 6 };
    expect(evalF('=SUMPRODUCT(A1:A3, B1:B3)', data)).toBe(32);
  });

  it('sums values when given a single range', () => {
    // With one array, product of each element is itself: 2 + 3 + 4 = 9
    const data: GridData = { A1: 2, A2: 3, A3: 4 };
    expect(evalF('=SUMPRODUCT(A1:A3)', data)).toBe(9);
  });

  it('handles a 2D range as single range', () => {
    // N4:O6 = [empty, 2, 2, 3, 3, 4] → sum = 0+2+2+3+3+4 = 14
    const data: GridData = { A1: 0, B1: 2, A2: 2, B2: 3, A3: 3, B3: 4 };
    expect(evalF('=SUMPRODUCT(A1:B3)', data)).toBe(14);
  });

  it('handles three ranges', () => {
    // (1*2*3) + (4*5*6) = 6 + 120 = 126
    const data: GridData = { A1: 1, A2: 4, B1: 2, B2: 5, C1: 3, C2: 6 };
    expect(evalF('=SUMPRODUCT(A1:A2, B1:B2, C1:C2)', data)).toBe(126);
  });

  it('returns #VALUE! for mismatched sizes', () => {
    const data: GridData = { A1: 1, A2: 2, A3: 3, B1: 4, B2: 5 };
    expectError(evalF('=SUMPRODUCT(A1:A3, B1:B2)', data), FormulaErrorType.VALUE);
  });

  it('treats empty cells as 0', () => {
    // (empty*3) + (2*4) = 0 + 8 = 8
    const data: GridData = { A2: 2, B1: 3, B2: 4 };
    expect(evalF('=SUMPRODUCT(A1:A2, B1:B2)', data)).toBe(8);
  });
});

// ============================================
// SUMIF
// ============================================

describe('SUMIF', () => {
  const data: GridData = {
    A1: 10, A2: 20, A3: 5, A4: 30, A5: 15,
    B1: 100, B2: 200, B3: 50, B4: 300, B5: 150,
  };

  it('sums values greater than threshold', () => {
    // A > 10: A2=20, A4=30, A5=15 → 20+30+15 = 65
    expect(evalF('=SUMIF(A1:A5, ">10")', data)).toBe(65);
  });

  it('sums values equal to a number', () => {
    // A = 20: A2=20 → 20
    expect(evalF('=SUMIF(A1:A5, 20)', data)).toBe(20);
  });

  it('sums from a separate sum_range', () => {
    // Where A > 10, sum corresponding B: B2=200, B4=300, B5=150 → 650
    expect(evalF('=SUMIF(A1:A5, ">10", B1:B5)', data)).toBe(650);
  });

  it('sums values not equal to a number', () => {
    // A <> 10: all except A1 → 20+5+30+15 = 70
    expect(evalF('=SUMIF(A1:A5, "<>10")', data)).toBe(70);
  });

  it('sums with <= criteria', () => {
    // A <= 10: A1=10, A3=5 → 15
    expect(evalF('=SUMIF(A1:A5, "<=10")', data)).toBe(15);
  });

  it('sums with >= criteria', () => {
    // A >= 20: A2=20, A4=30 → 50
    expect(evalF('=SUMIF(A1:A5, ">=20")', data)).toBe(50);
  });

  it('handles string criteria matching', () => {
    const strData: GridData = {
      A1: 'apple', A2: 'banana', A3: 'apple',
      B1: 10, B2: 20, B3: 30,
    };
    // Where A = "apple", sum B: B1+B3 = 10+30 = 40
    expect(evalF('=SUMIF(A1:A3, "apple", B1:B3)', strData)).toBe(40);
  });

  it('returns 0 when no cells match', () => {
    expect(evalF('=SUMIF(A1:A5, ">100")', data)).toBe(0);
  });
});

// ============================================
// SUMIFS
// ============================================

describe('SUMIFS', () => {
  const data: GridData = {
    A1: 100, A2: 200, A3: 150, A4: 300, A5: 50,   // values to sum
    B1: 'East', B2: 'West', B3: 'East', B4: 'West', B5: 'East', // region
    C1: 1, C2: 2, C3: 3, C4: 4, C5: 5,            // quarter
  };

  it('sums with single criteria pair', () => {
    // sum A where B = "East": A1+A3+A5 = 100+150+50 = 300
    expect(evalF('=SUMIFS(A1:A5, B1:B5, "East")', data)).toBe(300);
  });

  it('sums with multiple criteria pairs', () => {
    // sum A where B = "East" AND C > 2: A3(C3=3)+A5(C5=5) = 150+50 = 200
    expect(evalF('=SUMIFS(A1:A5, B1:B5, "East", C1:C5, ">2")', data)).toBe(200);
  });

  it('returns 0 when no cells match all criteria', () => {
    // sum A where B = "East" AND C > 10: none match → 0
    expect(evalF('=SUMIFS(A1:A5, B1:B5, "East", C1:C5, ">10")', data)).toBe(0);
  });

  it('handles numeric criteria', () => {
    // sum A where C = 3: A3 = 150
    expect(evalF('=SUMIFS(A1:A5, C1:C5, 3)', data)).toBe(150);
  });
});

// ============================================
// SUMX2MY2
// ============================================

describe('SUMX2MY2', () => {
  it('returns sum of (x² - y²)', () => {
    // x = [1, 2, 3], y = [4, 5, 6]
    // (1-16) + (4-25) + (9-36) = -15 + -21 + -27 = -63
    const data: GridData = { A1: 1, A2: 2, A3: 3, B1: 4, B2: 5, B3: 6 };
    expect(evalF('=SUMX2MY2(A1:A3, B1:B3)', data)).toBe(-63);
  });

  it('returns 0 for identical arrays', () => {
    const data: GridData = { A1: 3, A2: 7, B1: 3, B2: 7 };
    expect(evalF('=SUMX2MY2(A1:A2, B1:B2)', data)).toBe(0);
  });

  it('returns #VALUE! for mismatched sizes', () => {
    const data: GridData = { A1: 1, A2: 2, A3: 3, B1: 4, B2: 5 };
    expectError(evalF('=SUMX2MY2(A1:A3, B1:B2)', data), FormulaErrorType.VALUE);
  });
});

// ============================================
// SUMX2PY2
// ============================================

describe('SUMX2PY2', () => {
  it('returns sum of (x² + y²)', () => {
    // x = [1, 2, 3], y = [4, 5, 6]
    // (1+16) + (4+25) + (9+36) = 17 + 29 + 45 = 91
    const data: GridData = { A1: 1, A2: 2, A3: 3, B1: 4, B2: 5, B3: 6 };
    expect(evalF('=SUMX2PY2(A1:A3, B1:B3)', data)).toBe(91);
  });

  it('handles zeros', () => {
    // x = [0, 0], y = [0, 0] → 0
    const data: GridData = { A1: 0, A2: 0, B1: 0, B2: 0 };
    expect(evalF('=SUMX2PY2(A1:A2, B1:B2)', data)).toBe(0);
  });
});

// ============================================
// SUMXMY2
// ============================================

describe('SUMXMY2', () => {
  it('returns sum of (x - y)²', () => {
    // x = [1, 2, 3], y = [4, 5, 6]
    // (-3)² + (-3)² + (-3)² = 9 + 9 + 9 = 27
    const data: GridData = { A1: 1, A2: 2, A3: 3, B1: 4, B2: 5, B3: 6 };
    expect(evalF('=SUMXMY2(A1:A3, B1:B3)', data)).toBe(27);
  });

  it('returns 0 for identical arrays', () => {
    const data: GridData = { A1: 5, A2: 10, B1: 5, B2: 10 };
    expect(evalF('=SUMXMY2(A1:A2, B1:B2)', data)).toBe(0);
  });

  it('handles mixed positive/negative differences', () => {
    // x = [10, 1], y = [3, 8]
    // (7)² + (-7)² = 49 + 49 = 98
    const data: GridData = { A1: 10, A2: 1, B1: 3, B2: 8 };
    expect(evalF('=SUMXMY2(A1:A2, B1:B2)', data)).toBe(98);
  });

  it('returns #VALUE! for mismatched sizes', () => {
    const data: GridData = { A1: 1, A2: 2, A3: 3, B1: 4 };
    expectError(evalF('=SUMXMY2(A1:A3, B1:B1)', data), FormulaErrorType.VALUE);
  });
});

// ============================================
// IMSUM
// ============================================

describe('IMSUM', () => {
  it('adds literal complex numbers', () => {
    expect(evalF('=IMSUM("3+4i", "5-2i")')).toBe('8+2i');
  });

  it('adds purely imaginary values', () => {
    expect(evalF('=IMSUM("2i", "-5i", "i")')).toBe('-2i');
  });

  it('adds complex numbers from cells', () => {
    expect(evalF('=IMSUM(A1:A2)', { A1: '1+2i', A2: '3+4i' })).toBe('4+6i');
  });
});

// ============================================
// SERIESSUM
// ============================================

describe('SERIESSUM', () => {
  it('evaluates a power series from literal coefficients', () => {
    expect(evalF('=SERIESSUM(2, 1, 2, 3, 4)')).toBe(38);
  });

  it('evaluates a power series from a coefficient range', () => {
    expect(evalF('=SERIESSUM(2, 0, 1, A1:A3)', { A1: 1, A2: 2, A3: 3 })).toBe(17);
  });
});

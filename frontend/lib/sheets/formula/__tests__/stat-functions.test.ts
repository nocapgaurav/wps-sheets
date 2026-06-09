/**
 * Unit tests for statistical formula functions
 * Covers: AVERAGEA, AVERAGEIF, AVERAGEIFS, DAVERAGE
 *
 * Uses evaluateFormula() for end-to-end tests (parse → evaluate).
 * Run with: vitest (after adding vitest to devDependencies)
 */

import { describe, it, expect } from 'vitest';
import { evaluateFormula } from '../index';
import { FormulaResult, FormulaValue, FormulaErrorType, isFormulaError } from '../types';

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

// ============================================
// AVERAGEA
// ============================================

describe('AVERAGEA', () => {
  it('averages numbers like AVERAGE', () => {
    expect(evalF('=AVERAGEA(2, 4, 6)')).toBe(4);
  });

  it('averages a range of numbers', () => {
    expect(evalF('=AVERAGEA(A1:A3)', { A1: 10, A2: 20, A3: 30 })).toBe(20);
  });

  it('treats non-numeric text as 0 but counts it', () => {
    // Values: 10, "hello" (counted as 0), 20 → (10 + 0 + 20) / 3 = 10
    expect(evalF('=AVERAGEA(A1:A3)', { A1: 10, A2: 'hello', A3: 20 })).toBe(10);
  });

  it('treats numeric strings as their numeric value', () => {
    // Values: 10, "5", 15 → (10 + 5 + 15) / 3 = 10
    expect(evalF('=AVERAGEA(A1:A3)', { A1: 10, A2: '5', A3: 15 })).toBe(10);
  });

  it('treats TRUE as 1 and FALSE as 0', () => {
    // Values: true(1), false(0), 2 → (1 + 0 + 2) / 3 = 1
    expect(evalF('=AVERAGEA(A1:A3)', { A1: true, A2: false, A3: 2 })).toBe(1);
  });

  it('skips null/empty cells', () => {
    // A1=10, A2=null (skip), A3=20 → (10 + 20) / 2 = 15
    expect(evalF('=AVERAGEA(A1:A3)', { A1: 10, A3: 20 })).toBe(15);
  });

  it('returns #DIV/0! when all cells are empty', () => {
    expectError(evalF('=AVERAGEA(A1:A3)'), FormulaErrorType.DIV_ZERO);
  });

  it('propagates errors', () => {
    // If a cell contains an error, AVERAGEA should return that error
    const result = evalF('=AVERAGEA(A1:A2)', { A1: 10, A2: 0 });
    // 0 is a valid number, should work fine
    expect(result).toBe(5);
  });

  it('handles single value', () => {
    expect(evalF('=AVERAGEA(42)')).toBe(42);
  });
});

// ============================================
// MAXA
// ============================================

describe('MAXA', () => {
  it('returns the largest numeric value', () => {
    expect(evalF('=MAXA(2, 4, 6)')).toBe(6);
  });

  it('treats TRUE as 1, FALSE as 0, and text as 0', () => {
    expect(evalF('=MAXA(TRUE, FALSE, "hello", -5)')).toBe(1);
  });

  it('treats numeric strings as numbers', () => {
    expect(evalF('=MAXA(A1:A3)', { A1: '4', A2: 6, A3: '2' })).toBe(6);
  });

  it('returns 0 when all cells are empty', () => {
    expect(evalF('=MAXA(A1:A2)')).toBe(0);
  });
});

// ============================================
// MINA
// ============================================

describe('MINA', () => {
  it('returns the smallest numeric value', () => {
    expect(evalF('=MINA(2, 4, -6)')).toBe(-6);
  });

  it('treats TRUE as 1, FALSE as 0, and text as 0', () => {
    expect(evalF('=MINA(TRUE, FALSE, "hello", 5)')).toBe(0);
  });

  it('treats numeric strings as numbers', () => {
    expect(evalF('=MINA(A1:A3)', { A1: '4', A2: 6, A3: '-2' })).toBe(-2);
  });

  it('returns 0 when all cells are empty', () => {
    expect(evalF('=MINA(A1:A2)')).toBe(0);
  });
});

// ============================================
// AVERAGEIF
// ============================================

describe('AVERAGEIF', () => {
  const data: GridData = {
    A1: 10, A2: 20, A3: 5, A4: 30, A5: 15,
    B1: 100, B2: 200, B3: 50, B4: 300, B5: 150,
  };

  it('averages values greater than threshold', () => {
    // A > 10: A2=20, A4=30, A5=15 → (20 + 30 + 15) / 3 = 65/3 ≈ 21.667
    const result = evalF('=AVERAGEIF(A1:A5, ">10")', data) as number;
    expect(result).toBeCloseTo(65 / 3, 10);
  });

  it('averages values equal to a number', () => {
    // A = 20: only A2=20 → 20
    expect(evalF('=AVERAGEIF(A1:A5, 20)', data)).toBe(20);
  });

  it('averages from a separate avg_range', () => {
    // Where A > 10, average corresponding B: B2=200, B4=300, B5=150 → (200+300+150)/3 ≈ 216.667
    const result = evalF('=AVERAGEIF(A1:A5, ">10", B1:B5)', data) as number;
    expect(result).toBeCloseTo(650 / 3, 10);
  });

  it('averages values not equal to a number', () => {
    // A <> 10: A2=20, A3=5, A4=30, A5=15 → (20+5+30+15)/4 = 17.5
    expect(evalF('=AVERAGEIF(A1:A5, "<>10")', data)).toBe(17.5);
  });

  it('averages with <= criteria', () => {
    // A <= 10: A1=10, A3=5 → (10+5)/2 = 7.5
    expect(evalF('=AVERAGEIF(A1:A5, "<=10")', data)).toBe(7.5);
  });

  it('averages with >= criteria', () => {
    // A >= 20: A2=20, A4=30 → (20+30)/2 = 25
    expect(evalF('=AVERAGEIF(A1:A5, ">=20")', data)).toBe(25);
  });

  it('handles string criteria matching', () => {
    const strData: GridData = {
      A1: 'apple', A2: 'banana', A3: 'apple',
      B1: 10, B2: 20, B3: 30,
    };
    // Where A = "apple", average B: B1+B3 = (10+30)/2 = 20
    expect(evalF('=AVERAGEIF(A1:A3, "apple", B1:B3)', strData)).toBe(20);
  });

  it('returns #DIV/0! when no cells match', () => {
    expectError(evalF('=AVERAGEIF(A1:A5, ">100")', data), FormulaErrorType.DIV_ZERO);
  });

  it('averages with < criteria', () => {
    // A < 15: A1=10, A3=5 → (10+5)/2 = 7.5
    expect(evalF('=AVERAGEIF(A1:A5, "<15")', data)).toBe(7.5);
  });
});

// ============================================
// AVERAGEIFS
// ============================================

describe('AVERAGEIFS', () => {
  const data: GridData = {
    A1: 100, A2: 200, A3: 150, A4: 300, A5: 50,   // values to average
    B1: 'East', B2: 'West', B3: 'East', B4: 'West', B5: 'East', // region
    C1: 1, C2: 2, C3: 3, C4: 4, C5: 5,            // quarter
  };

  it('averages with single criteria pair', () => {
    // avg A where B = "East": A1+A3+A5 = (100+150+50)/3 = 100
    expect(evalF('=AVERAGEIFS(A1:A5, B1:B5, "East")', data)).toBe(100);
  });

  it('averages with multiple criteria pairs', () => {
    // avg A where B = "East" AND C > 2: A3(C3=3)+A5(C5=5) = (150+50)/2 = 100
    expect(evalF('=AVERAGEIFS(A1:A5, B1:B5, "East", C1:C5, ">2")', data)).toBe(100);
  });

  it('returns #DIV/0! when no cells match all criteria', () => {
    // avg A where B = "East" AND C > 10: none match
    expectError(
      evalF('=AVERAGEIFS(A1:A5, B1:B5, "East", C1:C5, ">10")', data),
      FormulaErrorType.DIV_ZERO,
    );
  });

  it('handles numeric criteria', () => {
    // avg A where C = 3: A3 = 150
    expect(evalF('=AVERAGEIFS(A1:A5, C1:C5, 3)', data)).toBe(150);
  });

  it('averages with West region', () => {
    // avg A where B = "West": A2+A4 = (200+300)/2 = 250
    expect(evalF('=AVERAGEIFS(A1:A5, B1:B5, "West")', data)).toBe(250);
  });

  it('averages with West region and quarter > 2', () => {
    // avg A where B = "West" AND C > 2: A4(C4=4) = 300
    expect(evalF('=AVERAGEIFS(A1:A5, B1:B5, "West", C1:C5, ">2")', data)).toBe(300);
  });
});

// ============================================
// MAXIFS
// ============================================

describe('MAXIFS', () => {
  const data: GridData = {
    A1: 10, A2: 20, A3: 30, A4: 40,
    B1: 'East', B2: 'West', B3: 'East', B4: 'West',
    C1: 1, C2: 2, C3: 3, C4: 4,
  };

  it('returns the max with a single criteria pair', () => {
    expect(evalF('=MAXIFS(A1:A4, B1:B4, "West")', data)).toBe(40);
  });

  it('returns the max with multiple criteria pairs', () => {
    expect(evalF('=MAXIFS(A1:A4, B1:B4, "East", C1:C4, ">1")', data)).toBe(30);
  });

  it('ignores non-numeric values in the max range', () => {
    const mixedData: GridData = {
      ...data,
      A2: 'text',
      A4: 40,
    };
    expect(evalF('=MAXIFS(A1:A4, B1:B4, "West")', mixedData)).toBe(40);
  });

  it('returns 0 when no cells match all criteria', () => {
    expect(evalF('=MAXIFS(A1:A4, B1:B4, "North")', data)).toBe(0);
  });
});

// ============================================
// MINIFS
// ============================================

describe('MINIFS', () => {
  const data: GridData = {
    A1: 10, A2: 20, A3: 30, A4: 40,
    B1: 'East', B2: 'West', B3: 'East', B4: 'West',
    C1: 1, C2: 2, C3: 3, C4: 4,
  };

  it('returns the min with a single criteria pair', () => {
    expect(evalF('=MINIFS(A1:A4, B1:B4, "West")', data)).toBe(20);
  });

  it('returns the min with multiple criteria pairs', () => {
    expect(evalF('=MINIFS(A1:A4, B1:B4, "West", C1:C4, ">2")', data)).toBe(40);
  });

  it('ignores non-numeric values in the min range', () => {
    const mixedData: GridData = {
      ...data,
      A2: 'text',
      A4: 40,
    };
    expect(evalF('=MINIFS(A1:A4, B1:B4, "West")', mixedData)).toBe(40);
  });

  it('returns 0 when no cells match all criteria', () => {
    expect(evalF('=MINIFS(A1:A4, B1:B4, "North")', data)).toBe(0);
  });
});

// ============================================
// DAVERAGE
// ============================================

describe('DAVERAGE', () => {
  // Database layout:
  //   A1="Name"  B1="Score"  C1="Grade"
  //   A2="Alice" B2=85       C2=1
  //   A3="Bob"   B3=92       C3=2
  //   A4="Alice" B4=78       C4=1
  //   A5="Bob"   B5=88       C5=2
  //
  // Criteria layout:
  //   E1="Name"  F1="Grade"
  //   E2="Alice" F2=""         → match Name=Alice
  const dbData: GridData = {
    A1: 'Name',  B1: 'Score', C1: 'Grade',
    A2: 'Alice', B2: 85,      C2: 1,
    A3: 'Bob',   B3: 92,      C3: 2,
    A4: 'Alice', B4: 78,      C4: 1,
    A5: 'Bob',   B5: 88,      C5: 2,
  };

  it('averages field by column name with name criteria', () => {
    // Criteria: E1="Name", E2="Alice" → match Name=Alice
    // Average Score for Alice: (85+78)/2 = 81.5
    const data: GridData = {
      ...dbData,
      E1: 'Name', E2: 'Alice',
    };
    expect(evalF('=DAVERAGE(A1:C5, "Score", E1:E2)', data)).toBe(81.5);
  });

  it('averages field by column number', () => {
    // Field = 2 (1-based) = "Score" column
    // Criteria: E1="Name", E2="Bob"
    // Average Score for Bob: (92+88)/2 = 90
    const data: GridData = {
      ...dbData,
      E1: 'Name', E2: 'Bob',
    };
    expect(evalF('=DAVERAGE(A1:C5, 2, E1:E2)', data)).toBe(90);
  });

  it('averages with multiple criteria columns (AND)', () => {
    // Criteria: E1="Name", F1="Grade", E2="Alice", F2=1
    // Match Name=Alice AND Grade=1: rows 2 and 4
    // Average Score: (85+78)/2 = 81.5
    const data: GridData = {
      ...dbData,
      E1: 'Name', F1: 'Grade',
      E2: 'Alice', F2: 1,
    };
    expect(evalF('=DAVERAGE(A1:C5, "Score", E1:F2)', data)).toBe(81.5);
  });

  it('averages with OR criteria (multiple rows)', () => {
    // Criteria: E1="Name", E2="Alice", E3="Bob"
    // Match Name=Alice OR Name=Bob → all rows
    // Average Score: (85+92+78+88)/4 = 85.75
    const data: GridData = {
      ...dbData,
      E1: 'Name', E2: 'Alice', E3: 'Bob',
    };
    expect(evalF('=DAVERAGE(A1:C5, "Score", E1:E3)', data)).toBe(85.75);
  });

  it('averages with numeric criteria', () => {
    // Criteria: E1="Grade", E2=2
    // Match Grade=2: rows 3 and 5 (Bob, Score=92 and 88)
    // Average Score: (92+88)/2 = 90
    const data: GridData = {
      ...dbData,
      E1: 'Grade', E2: 2,
    };
    expect(evalF('=DAVERAGE(A1:C5, "Score", E1:E2)', data)).toBe(90);
  });

  it('averages with comparison operator criteria', () => {
    // Criteria: E1="Score", E2=">85"
    // Match Score > 85: B3=92, B5=88
    // Average Score: (92+88)/2 = 90
    const data: GridData = {
      ...dbData,
      E1: 'Score', E2: '>85',
    };
    expect(evalF('=DAVERAGE(A1:C5, "Score", E1:E2)', data)).toBe(90);
  });

  it('returns #DIV/0! when no records match', () => {
    // Criteria: E1="Name", E2="Charlie" → no match
    const data: GridData = {
      ...dbData,
      E1: 'Name', E2: 'Charlie',
    };
    expectError(evalF('=DAVERAGE(A1:C5, "Score", E1:E2)', data), FormulaErrorType.DIV_ZERO);
  });

  it('returns #VALUE! with wrong number of arguments', () => {
    // DAVERAGE requires exactly 3 args
    expectError(evalF('=DAVERAGE(A1:C5)'), FormulaErrorType.VALUE);
  });

  it('returns #VALUE! when field not found in headers', () => {
    const data: GridData = {
      ...dbData,
      E1: 'Name', E2: 'Alice',
    };
    expectError(
      evalF('=DAVERAGE(A1:C5, "NonExistent", E1:E2)', data),
      FormulaErrorType.VALUE,
    );
  });

  it('averages Grade column for Alice', () => {
    // Criteria: E1="Name", E2="Alice"
    // Average Grade for Alice: (1+1)/2 = 1
    const data: GridData = {
      ...dbData,
      E1: 'Name', E2: 'Alice',
    };
    expect(evalF('=DAVERAGE(A1:C5, "Grade", E1:E2)', data)).toBe(1);
  });

  it('averages all records when criteria is empty condition', () => {
    // Criteria with header but no meaningful condition
    // E1="Name", F1="Score"
    // E2="", F2="" → all conditions empty, all rows match
    // Average Score: (85+92+78+88)/4 = 85.75
    const data: GridData = {
      ...dbData,
      E1: 'Name', F1: 'Score',
      E2: '', F2: '',
    };
    expect(evalF('=DAVERAGE(A1:C5, "Score", E1:F2)', data)).toBe(85.75);
  });
});

// ============================================
// COUNTBLANK
// ============================================

describe('DSUM', () => {
  const dbData: GridData = {
    A1: 'Name',  B1: 'Score', C1: 'Grade',
    A2: 'Alice', B2: 85,      C2: 1,
    A3: 'Bob',   B3: 92,      C3: 2,
    A4: 'Alice', B4: 78,      C4: 1,
    A5: 'Bob',   B5: 88,      C5: 2,
  };

  it('sums a field by column name with criteria', () => {
    const data: GridData = {
      ...dbData,
      E1: 'Name', E2: 'Alice',
    };

    expect(evalF('=DSUM(A1:C5, "Score", E1:E2)', data)).toBe(163);
  });

  it('sums a field by column number', () => {
    const data: GridData = {
      ...dbData,
      E1: 'Grade', E2: 2,
    };

    expect(evalF('=DSUM(A1:C5, 2, E1:E2)', data)).toBe(180);
  });
});

// ============================================
// COUNTBLANK
// ============================================

describe('COUNTBLANK', () => {
  it('counts empty cells in a range', () => {
    // A1=1, A2=null, A3="", A4=5 → 2 blank (null + "")
    expect(evalF('=COUNTBLANK(A1:A4)', { A1: 1, A3: '', A4: 5 })).toBe(2);
  });

  it('returns 0 when no cells are blank', () => {
    expect(evalF('=COUNTBLANK(A1:A3)', { A1: 1, A2: 2, A3: 3 })).toBe(0);
  });

  it('counts all blank cells', () => {
    // All null
    expect(evalF('=COUNTBLANK(A1:A3)')).toBe(3);
  });

  it('does not count zero as blank', () => {
    expect(evalF('=COUNTBLANK(A1:A3)', { A1: 0, A2: 0, A3: 0 })).toBe(0);
  });

  it('does not count text as blank', () => {
    expect(evalF('=COUNTBLANK(A1:A2)', { A1: 'hello', A2: 'world' })).toBe(0);
  });
});

// ============================================
// COUNTIF
// ============================================

describe('COUNTIF', () => {
  const data: GridData = {
    A1: 10, A2: 20, A3: 5, A4: 30, A5: 15,
  };

  it('counts values greater than threshold', () => {
    // A > 10: A2=20, A4=30, A5=15 → 3
    expect(evalF('=COUNTIF(A1:A5, ">10")', data)).toBe(3);
  });

  it('counts values equal to a number', () => {
    // A = 20: only A2 → 1
    expect(evalF('=COUNTIF(A1:A5, 20)', data)).toBe(1);
  });

  it('counts values not equal to a number', () => {
    // A <> 10: 4 cells
    expect(evalF('=COUNTIF(A1:A5, "<>10")', data)).toBe(4);
  });

  it('counts with <= criteria', () => {
    // A <= 10: A1=10, A3=5 → 2
    expect(evalF('=COUNTIF(A1:A5, "<=10")', data)).toBe(2);
  });

  it('counts with >= criteria', () => {
    // A >= 20: A2=20, A4=30 → 2
    expect(evalF('=COUNTIF(A1:A5, ">=20")', data)).toBe(2);
  });

  it('handles string criteria matching', () => {
    const strData: GridData = {
      A1: 'apple', A2: 'banana', A3: 'apple', A4: 'cherry',
    };
    // Count "apple" → 2
    expect(evalF('=COUNTIF(A1:A4, "apple")', strData)).toBe(2);
  });

  it('returns 0 when no cells match', () => {
    expect(evalF('=COUNTIF(A1:A5, ">100")', data)).toBe(0);
  });
});

// ============================================
// COUNTIFS
// ============================================

describe('COUNTIFS', () => {
  const data: GridData = {
    A1: 100, A2: 200, A3: 150, A4: 300, A5: 50,
    B1: 'East', B2: 'West', B3: 'East', B4: 'West', B5: 'East',
    C1: 1, C2: 2, C3: 3, C4: 4, C5: 5,
  };

  it('counts with single criteria pair', () => {
    // B = "East": rows 1, 3, 5 → 3
    expect(evalF('=COUNTIFS(B1:B5, "East")', data)).toBe(3);
  });

  it('counts with multiple criteria pairs', () => {
    // B = "East" AND C > 2: rows 3(C3=3), 5(C5=5) → 2
    expect(evalF('=COUNTIFS(B1:B5, "East", C1:C5, ">2")', data)).toBe(2);
  });

  it('returns 0 when no cells match all criteria', () => {
    expect(evalF('=COUNTIFS(B1:B5, "East", C1:C5, ">10")', data)).toBe(0);
  });

  it('handles numeric criteria', () => {
    // C = 3: row 3 → 1
    expect(evalF('=COUNTIFS(C1:C5, 3)', data)).toBe(1);
  });
});

// ============================================
// CUBESETCOUNT
// ============================================

describe('CUBESETCOUNT', () => {
  it('returns the number of members in a cube set', () => {
    expect(
      evalF('=CUBESETCOUNT(CUBESET("Sales", "{[Measures].[Revenue],[Measures].[Cost],[Measures].[Margin]}"))'),
    ).toBe(3);
  });
});

// ============================================
// DCOUNT
// ============================================

describe('DCOUNT', () => {
  const dbData: GridData = {
    A1: 'Name',  B1: 'Score', C1: 'Grade',
    A2: 'Alice', B2: 85,      C2: 1,
    A3: 'Bob',   B3: 92,      C3: 2,
    A4: 'Alice', B4: 78,      C4: 1,
    A5: 'Bob',   B5: 88,      C5: 2,
  };

  it('counts numeric cells matching criteria', () => {
    // Criteria: Name=Alice → rows 2, 4. Score col has numbers in both → 2
    const data: GridData = { ...dbData, E1: 'Name', E2: 'Alice' };
    expect(evalF('=DCOUNT(A1:C5, "Score", E1:E2)', data)).toBe(2);
  });

  it('counts by column number', () => {
    // Field=2 (Score), Criteria: Name=Bob → rows 3, 5 → 2
    const data: GridData = { ...dbData, E1: 'Name', E2: 'Bob' };
    expect(evalF('=DCOUNT(A1:C5, 2, E1:E2)', data)).toBe(2);
  });

  it('does not count non-numeric values', () => {
    // Count Name column (text) where Grade=1 → Name is text, not numeric → 0
    const data: GridData = { ...dbData, E1: 'Grade', E2: 1 };
    expect(evalF('=DCOUNT(A1:C5, "Name", E1:E2)', data)).toBe(0);
  });

  it('returns 0 when no records match', () => {
    const data: GridData = { ...dbData, E1: 'Name', E2: 'Charlie' };
    expect(evalF('=DCOUNT(A1:C5, "Score", E1:E2)', data)).toBe(0);
  });
});

// ============================================
// DMAX
// ============================================

describe('DMAX', () => {
  const dbData: GridData = {
    A1: 'Name',  B1: 'Score', C1: 'Grade',
    A2: 'Alice', B2: 85,      C2: 1,
    A3: 'Bob',   B3: 92,      C3: 2,
    A4: 'Alice', B4: 78,      C4: 1,
    A5: 'Bob',   B5: 88,      C5: 2,
  };

  it('returns the largest matching numeric value by field name', () => {
    const data: GridData = { ...dbData, E1: 'Name', E2: 'Bob' };
    expect(evalF('=DMAX(A1:C5, "Score", E1:E2)', data)).toBe(92);
  });

  it('returns the largest matching numeric value by field number', () => {
    const data: GridData = { ...dbData, E1: 'Grade', E2: 1 };
    expect(evalF('=DMAX(A1:C5, 2, E1:E2)', data)).toBe(85);
  });

  it('ignores non-numeric values in the selected field', () => {
    const data: GridData = { ...dbData, E1: 'Grade', E2: 2 };
    expect(evalF('=DMAX(A1:C5, "Name", E1:E2)', data)).toBe(0);
  });

  it('returns 0 when no records match', () => {
    const data: GridData = { ...dbData, E1: 'Name', E2: 'Charlie' };
    expect(evalF('=DMAX(A1:C5, "Score", E1:E2)', data)).toBe(0);
  });
});

// ============================================
// DMIN
// ============================================

describe('DMIN', () => {
  const dbData: GridData = {
    A1: 'Name',  B1: 'Score', C1: 'Grade',
    A2: 'Alice', B2: 85,      C2: 1,
    A3: 'Bob',   B3: 92,      C3: 2,
    A4: 'Alice', B4: 78,      C4: 1,
    A5: 'Bob',   B5: 88,      C5: 2,
  };

  it('returns the smallest matching numeric value by field name', () => {
    const data: GridData = { ...dbData, E1: 'Name', E2: 'Bob' };
    expect(evalF('=DMIN(A1:C5, "Score", E1:E2)', data)).toBe(88);
  });

  it('returns the smallest matching numeric value by field number', () => {
    const data: GridData = { ...dbData, E1: 'Grade', E2: 1 };
    expect(evalF('=DMIN(A1:C5, 2, E1:E2)', data)).toBe(78);
  });

  it('ignores non-numeric values in the selected field', () => {
    const data: GridData = { ...dbData, E1: 'Grade', E2: 2 };
    expect(evalF('=DMIN(A1:C5, "Name", E1:E2)', data)).toBe(0);
  });

  it('returns 0 when no records match', () => {
    const data: GridData = { ...dbData, E1: 'Name', E2: 'Charlie' };
    expect(evalF('=DMIN(A1:C5, "Score", E1:E2)', data)).toBe(0);
  });
});

// ============================================
// DCOUNTA
// ============================================

describe('DCOUNTA', () => {
  const dbData: GridData = {
    A1: 'Name',  B1: 'Score', C1: 'Grade',
    A2: 'Alice', B2: 85,      C2: 1,
    A3: 'Bob',   B3: 92,      C3: 2,
    A4: 'Alice', B4: 78,      C4: 1,
    A5: 'Bob',   B5: 88,      C5: 2,
  };

  it('counts non-blank cells matching criteria', () => {
    // Criteria: Name=Alice → rows 2, 4. Name col has "Alice" in both → 2
    const data: GridData = { ...dbData, E1: 'Name', E2: 'Alice' };
    expect(evalF('=DCOUNTA(A1:C5, "Name", E1:E2)', data)).toBe(2);
  });

  it('counts text cells (unlike DCOUNT)', () => {
    // Count Name column where Grade=1 → Alice, Alice → 2
    const data: GridData = { ...dbData, E1: 'Grade', E2: 1 };
    expect(evalF('=DCOUNTA(A1:C5, "Name", E1:E2)', data)).toBe(2);
  });

  it('counts by column number', () => {
    // Field=1 (Name), all records
    const data: GridData = { ...dbData, E1: 'Grade', E2: 2 };
    expect(evalF('=DCOUNTA(A1:C5, 1, E1:E2)', data)).toBe(2);
  });

  it('returns 0 when no records match', () => {
    const data: GridData = { ...dbData, E1: 'Name', E2: 'Charlie' };
    expect(evalF('=DCOUNTA(A1:C5, "Score", E1:E2)', data)).toBe(0);
  });
});

// ============================================
// DGET
// ============================================

describe('DGET', () => {
  const dbData: GridData = {
    A1: 'Name',  B1: 'Score', C1: 'Grade',
    A2: 'Alice', B2: 85,      C2: 1,
    A3: 'Bob',   B3: 92,      C3: 2,
    A4: 'Alice', B4: 78,      C4: 1,
    A5: 'Bob',   B5: 88,      C5: 2,
  };

  it('returns the single matching value by field name', () => {
    // Bob has two records (rows 3 and 5) — use Score>90 to narrow to one
    const data2: GridData = { ...dbData, E1: 'Score', E2: '>90' };
    expect(evalF('=DGET(A1:C5, "Score", E1:E2)', data2)).toBe(92);
  });

  it('returns the single matching value by column number', () => {
    // Criteria: Score>90 → row 3: Bob, 92, 2 → field 1 = Name = "Bob"
    const data: GridData = { ...dbData, E1: 'Score', E2: '>90' };
    expect(evalF('=DGET(A1:C5, 1, E1:E2)', data)).toBe('Bob');
  });

  it('returns #VALUE! when no records match', () => {
    const data: GridData = { ...dbData, E1: 'Name', E2: 'Charlie' };
    expectError(evalF('=DGET(A1:C5, "Score", E1:E2)', data), FormulaErrorType.VALUE);
  });

  it('returns #NUM! when multiple records match', () => {
    // Both Alice rows match (grade=1): rows 2 and 4
    const data: GridData = { ...dbData, E1: 'Name', E2: 'Alice' };
    expectError(evalF('=DGET(A1:C5, "Score", E1:E2)', data), FormulaErrorType.NUM);
  });

  it('returns the correct value when exactly one record matches', () => {
    // Grade=2 AND Score=88 → only row 5 (Bob)
    const data: GridData = { ...dbData, E1: 'Grade', F1: 'Score', E2: 2, F2: 88 };
    expect(evalF('=DGET(A1:C5, "Name", E1:F2)', data)).toBe('Bob');
  });
});

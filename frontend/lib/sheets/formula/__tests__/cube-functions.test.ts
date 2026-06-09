import { describe, expect, it } from 'vitest';

import { evaluateFormula, formatFormulaValue } from '../index';
import { FormulaErrorType, FormulaResult, FormulaValue, isFormulaError } from '../types';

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

describe('cube functions', () => {
  it('returns display-friendly cube members, sets, and KPI items', () => {
    expect(formatFormulaValue(evalF('=CUBEKPIMEMBER("Sales", "Revenue", 1)'))).toBe('Revenue');
    expect(formatFormulaValue(evalF('=CUBEMEMBER("Sales", "[Measures].[Revenue]")'))).toBe('Revenue');
    expect(
      formatFormulaValue(evalF('=CUBESET("Sales", "{[Measures].[Revenue],[Measures].[Cost]}", "Measures")')),
    ).toBe('Measures');
  });

  it('exposes basic member properties and ranked set members', () => {
    expect(
      evalF('=CUBEMEMBERPROPERTY("Sales", CUBEMEMBER("Sales", "[Measures].[Revenue]"), "CAPTION")'),
    ).toBe('Revenue');
    expect(
      evalF('=CUBEMEMBERPROPERTY("Sales", CUBEMEMBER("Sales", "[Measures].[Revenue]"), "UNIQUE_NAME")'),
    ).toBe('[Measures].[Revenue]');
    expect(
      formatFormulaValue(
        evalF('=CUBERANKEDMEMBER("Sales", CUBESET("Sales", "{[Measures].[Revenue],[Measures].[Cost]}"), 2)'),
      ),
    ).toBe('Cost');
  });

  it('counts set members and aggregates numeric cube values when available', () => {
    expect(
      evalF('=CUBESETCOUNT(CUBESET("Sales", "{[Measures].&[12],[Measures].&[18],[Measures].&[25]}"))'),
    ).toBe(3);
    expect(
      evalF('=CUBEVALUE("Sales", CUBEMEMBER("Sales", "[Measures].&[12]"), CUBEMEMBER("Sales", "[Measures].&[18]"))'),
    ).toBe(30);
    expect(evalF('=CUBEVALUE("Sales", 10, 20, 5)')).toBe(35);
  });

  it('returns a clear error when cube values are not numeric', () => {
    expectError(evalF('=CUBEVALUE("Sales", CUBEMEMBER("Sales", "[Measures].[Revenue]"))'), FormulaErrorType.NA);
  });
});

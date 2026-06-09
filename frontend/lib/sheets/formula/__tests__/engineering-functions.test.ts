import { describe, expect, it } from 'vitest';

import { evaluateFormula } from '../index';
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

describe('engineering functions', () => {
  it('evaluates Bessel functions', () => {
    expect(evalF('=BESSELI(0, 0)')).toBe(1);
    expect(evalF('=BESSELJ(0, 1)')).toBe(0);
    expect(evalF('=BESSELK(1, 0)')).toBeCloseTo(0.4210244382, 6);
    expect(evalF('=BESSELY(1, 0)')).toBeCloseTo(0.0882569642, 6);
  });

  it('evaluates binary and decimal conversion functions', () => {
    expect(evalF('=BIN2DEC("1111111111")')).toBe(-1);
    expect(evalF('=BIN2HEX("1111", 4)')).toBe('000F');
    expect(evalF('=BIN2OCT("1000")')).toBe('10');
    expect(evalF('=DEC2BIN(10, 8)')).toBe('00001010');
    expect(evalF('=DEC2HEX(255, 4)')).toBe('00FF');
    expect(evalF('=DEC2OCT(8, 4)')).toBe('0010');
  });

  it('evaluates bitwise helpers', () => {
    expect(evalF('=BITAND(6, 3)')).toBe(2);
    expect(evalF('=BITLSHIFT(5, 2)')).toBe(20);
    expect(evalF('=BITOR(6, 3)')).toBe(7);
    expect(evalF('=BITRSHIFT(20, 2)')).toBe(5);
    expect(evalF('=BITXOR(6, 3)')).toBe(5);
  });

  it('evaluates COMPLEX and CONVERT', () => {
    expect(evalF('=COMPLEX(3, 4)')).toBe('3+4i');
    expect(evalF('=CONVERT(1, "km", "m")')).toBe(1000);
    expect(evalF('=CONVERT(32, "F", "C")')).toBeCloseTo(0, 10);
  });

  it('evaluates DELTA, ERF-family, and GESTEP', () => {
    expect(evalF('=DELTA(5, 5)')).toBe(1);
    expect(evalF('=ERF(1)')).toBeCloseTo(0.84270079, 6);
    expect(evalF('=ERF.PRECISE(1)')).toBeCloseTo(0.84270079, 6);
    expect(evalF('=ERFC(1)')).toBeCloseTo(0.15729921, 6);
    expect(evalF('=ERFC.PRECISE(1)')).toBeCloseTo(0.15729921, 6);
    expect(evalF('=GESTEP(5, 4)')).toBe(1);
  });

  it('evaluates hexadecimal and octal conversion functions', () => {
    expect(evalF('=HEX2BIN("F", 8)')).toBe('00001111');
    expect(evalF('=HEX2DEC("FF")')).toBe(255);
    expect(evalF('=HEX2OCT("8")')).toBe('10');
    expect(evalF('=OCT2BIN("10", 8)')).toBe('00001000');
    expect(evalF('=OCT2DEC("10")')).toBe(8);
    expect(evalF('=OCT2HEX("17", 4)')).toBe('000F');
  });

  it('evaluates complex number helpers', () => {
    expect(evalF('=IMABS("3+4i")')).toBe(5);
    expect(evalF('=IMAGINARY("3-4i")')).toBe(-4);
    expect(evalF('=IMARGUMENT("1+i")')).toBeCloseTo(Math.PI / 4, 10);
    expect(evalF('=IMCONJUGATE("3+4i")')).toBe('3-4i');
    expect(evalF('=IMCOS(0)')).toBe('1');
    expect(evalF('=IMCOSH(0)')).toBe('1');
    expect(String(evalF('=IMCOT(1)')).startsWith('0.642092615934')).toBe(true);
    expect(evalF('=IMCSC(1.5707963267948966)')).toBe('1');
    expect(String(evalF('=IMCSCH(1)')).startsWith('0.850918128239')).toBe(true);
    expect(evalF('=IMDIV("3+4i", "1-i")')).toBe('-0.5+3.5i');
    expect(evalF('=IMEXP(0)')).toBe('1');
    expect(evalF('=IMLN(1)')).toBe('0');
    expect(evalF('=IMLOG10(10)')).toBe('1');
    expect(evalF('=IMLOG2(8)')).toBe('3');
    expect(evalF('=IMPOWER("1+i", 2)')).toBe('2i');
    expect(evalF('=IMPRODUCT("1+i", "1-i")')).toBe('2');
    expect(evalF('=IMREAL("3+4i")')).toBe(3);
    expect(evalF('=IMSEC(0)')).toBe('1');
    expect(evalF('=IMSECH(0)')).toBe('1');
    expect(evalF('=IMSIN(0)')).toBe('0');
    expect(evalF('=IMSINH(0)')).toBe('0');
    expect(evalF('=IMSQRT(-1)')).toBe('i');
    expect(evalF('=IMSUB("3+4i", "1+i")')).toBe('2+3i');
    expect(evalF('=IMSUM("1+i", "2-i")')).toBe('3');
    expect(evalF('=IMTAN(0)')).toBe('0');
  });

  it('returns unsupported conversion errors for invalid units', () => {
    expectError(evalF('=CONVERT(1, "m", "kg")'), FormulaErrorType.NA);
  });
});

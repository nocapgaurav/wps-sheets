import { describe, expect, it } from 'vitest';

import { evaluateFormula } from '../index';
import { FormulaResult, FormulaValue, isFormulaMatrix } from '../types';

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

describe('text functions', () => {
  it('evaluates ARRAYTOTEXT', () => {
    expect(evalF('=ARRAYTOTEXT(A1:B2)', { A1: 1, B1: 2, A2: 3, B2: 4 })).toBe('1, 2, 3, 4');
    expect(evalF('=ARRAYTOTEXT(A1:B2,1)', { A1: 1, B1: 2, A2: 3, B2: 4 })).toBe('{1,2;3,4}');
  });

  it('evaluates BAHTTEXT', () => {
    expect(evalF('=BAHTTEXT(1)')).toBe('หนึ่งบาทถ้วน');
  });

  it('evaluates CHAR', () => {
    expect(evalF('=CHAR(65)')).toBe('A');
  });

  it('evaluates CLEAN', () => {
    expect(evalF('=CLEAN("A"&CHAR(1)&"B")')).toBe('AB');
  });

  it('evaluates CODE', () => {
    expect(evalF('=CODE("Apple")')).toBe(65);
  });

  it('evaluates CONCAT', () => {
    expect(evalF('=CONCAT("Hello", " ", "World")')).toBe('Hello World');
  });

  it('evaluates DETECTLANGUAGE', () => {
    expect(evalF('=DETECTLANGUAGE("Hello world")')).toBe('en');
  });

  it('evaluates DOLLAR', () => {
    expect(evalF('=DOLLAR(1234.567, 1)')).toBe('$1,234.6');
  });

  it('evaluates EXACT', () => {
    expect(evalF('=EXACT("Test", "Test")')).toBe(true);
  });

  it('evaluates FIND', () => {
    expect(evalF('=FIND("lo", "Hello")')).toBe(4);
  });

  it('evaluates FIXED', () => {
    expect(evalF('=FIXED(1234.567, 1, TRUE())')).toBe('1234.6');
  });

  it('evaluates LEFT', () => {
    expect(evalF('=LEFT("Hello", 2)')).toBe('He');
  });

  it('evaluates LEN', () => {
    expect(evalF('=LEN("Hello")')).toBe(5);
  });

  it('evaluates LOWER', () => {
    expect(evalF('=LOWER("HELLO")')).toBe('hello');
    expect(evalF('=LOWER("HELLO"&CHAR(10)&"WORLD")')).toBe('hello\nworld');
  });

  it('evaluates MID', () => {
    expect(evalF('=MID("Hello", 2, 3)')).toBe('ell');
  });

  it('evaluates NUMBERVALUE', () => {
    expect(evalF('=NUMBERVALUE("1.234,56", ",", ".")')).toBe(1234.56);
  });

  it('evaluates PROPER', () => {
    expect(evalF('=PROPER("hello world")')).toBe('Hello World');
  });

  it('evaluates REGEXEXTRACT', () => {
    expect(evalF('=REGEXEXTRACT("abc-123", "[0-9]+")')).toBe('123');
  });

  it('evaluates REGEXREPLACE', () => {
    expect(evalF('=REGEXREPLACE("abc-123", "[0-9]+", "999")')).toBe('abc-999');
  });

  it('evaluates REGEXTEST', () => {
    expect(evalF('=REGEXTEST("abc-123", "[0-9]+")')).toBe(true);
  });

  it('evaluates REPLACE', () => {
    expect(evalF('=REPLACE("abcdef", 2, 3, "ZZ")')).toBe('aZZef');
  });

  it('evaluates REPT', () => {
    expect(evalF('=REPT("*", 5)')).toBe('*****');
  });

  it('evaluates RIGHT', () => {
    expect(evalF('=RIGHT("Hello", 2)')).toBe('lo');
  });

  it('evaluates SEARCH', () => {
    expect(evalF('=SEARCH("LO", "Hello")')).toBe(4);
  });

  it('evaluates SUBSTITUTE', () => {
    expect(evalF('=SUBSTITUTE("Hello World", "World", "Excel")')).toBe('Hello Excel');
  });

  it('evaluates T', () => {
    expect(evalF('=T("text")')).toBe('text');
  });

  it('evaluates TEXT', () => {
    expect(evalF('=TEXT(1234.5, "$#,##0.0")')).toBe('$1,234.5');
  });

  it('evaluates TEXTAFTER', () => {
    expect(evalF('=TEXTAFTER("a-b-c", "-")')).toBe('b-c');
  });

  it('evaluates TEXTBEFORE', () => {
    expect(evalF('=TEXTBEFORE("a-b-c", "-")')).toBe('a');
  });

  it('evaluates TEXTJOIN', () => {
    expect(evalF('=TEXTJOIN("-", TRUE(), "A", "", "B")')).toBe('A-B');
  });

  it('evaluates TEXTSPLIT', () => {
    const result = evalF('=TEXTSPLIT("a,b;c,d", ",", ";")');
    expect(isFormulaMatrix(result)).toBe(true);
    if (isFormulaMatrix(result)) {
      expect(result.values).toEqual([
        ['a', 'b'],
        ['c', 'd'],
      ]);
    }
  });

  it('evaluates TRANSLATE', () => {
    expect(evalF('=TRANSLATE("abc", "ac", "xz")')).toBe('xbz');
  });

  it('evaluates TRIM', () => {
    expect(evalF('=TRIM("  Hello   World  ")')).toBe('Hello World');
  });

  it('evaluates UNICHAR', () => {
    expect(evalF('=UNICHAR(65)')).toBe('A');
  });

  it('evaluates UNICODE', () => {
    expect(evalF('=UNICODE("A")')).toBe(65);
  });

  it('evaluates UPPER', () => {
    expect(evalF('=UPPER("hello")')).toBe('HELLO');
    expect(evalF('=UPPER("hello"&CHAR(10)&"world")')).toBe('HELLO\nWORLD');
  });

  it('evaluates VALUE', () => {
    expect(evalF('=VALUE("123.45")')).toBe(123.45);
  });

  it('evaluates VALUETOTEXT', () => {
    expect(evalF('=VALUETOTEXT(TRUE())')).toBe('TRUE');
  });
});

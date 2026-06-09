import { describe, expect, it } from 'vitest';

import { evaluateFormula } from '../index';
import {
  FormulaErrorType,
  FormulaResult,
  FormulaValue,
  isFormulaError,
  isFormulaMatrix,
} from '../types';

type GridData = Record<string, FormulaValue>;

function makeGrid(data: GridData): (row: number, col: number) => FormulaValue {
  return (row: number, col: number): FormulaValue => {
    const colLetter = String.fromCharCode(65 + col);
    return data[`${colLetter}${row + 1}`] ?? null;
  };
}

function evalF(formula: string, data: GridData = {}): FormulaResult {
  return evaluateFormula(formula, makeGrid(data));
}

function expectClose(result: FormulaResult, expected: number, precision = 8): void {
  expect(typeof result).toBe('number');
  if (typeof result === 'number') {
    expect(result).toBeCloseTo(expected, precision);
  }
}

describe('extended statistical functions', () => {
  it('evaluates scalar statistical functions', () => {
    const cases: Array<[string, number]> = [
      ['=AVEDEV(2,4,8,16)', 4.5],
      ['=BINOM.DIST(2,4,0.5,FALSE)', 0.375],
      ['=BINOM.DIST.RANGE(5,0.5,2,3)', 0.625],
      ['=BINOM.INV(10,0.5,0.6)', 5],
      ['=CONFIDENCE.NORM(0.05,1.5,100)', 0.293994],
      ['=CONFIDENCE.T(0.05,1.5,10)', 1.0730353581],
      ['=DEVSQ(1,2,3)', 2],
      ['=EXPON.DIST(2,0.5,TRUE)', 0.6321205588],
      ['=FISHER(0.5)', 0.5493061443],
      ['=FISHERINV(0.5493061443)', 0.5],
      ['=GAMMA(5)', 24],
      ['=GAMMALN(5)', 3.1780538303],
      ['=GAMMALN.PRECISE(5)', 3.1780538303],
      ['=GAUSS(1)', 0.3413447461],
      ['=GEOMEAN(4,16)', 8],
      ['=HARMEAN(2,4,8)', 3.4285714286],
      ['=HYPGEOM.DIST(1,4,8,20,FALSE)', 0.3632610939],
      ['=KURT(1,2,3,4,5,6)', -1.2],
      ['=LARGE(A1:A5,2)', 4],
      ['=LOGNORM.INV(LOGNORM.DIST(2,0,0.5,TRUE),0,0.5)', 2],
      ['=MEDIAN(1,9,3,7,5)', 5],
      ['=MODE.SNGL(1,2,2,3)', 2],
      ['=NEGBINOM.DIST(2,3,0.5,FALSE)', 0.1875],
      ['=NORM.INV(NORM.DIST(1.2,0,1,TRUE),0,1)', 1.2],
      ['=NORM.S.INV(NORM.S.DIST(1.1,TRUE))', 1.1],
      ['=PERCENTILE.EXC(A1:A5,0.25)', 1.5],
      ['=PERCENTILE.INC(A1:A5,0.25)', 2],
      ['=PERCENTRANK.EXC(A1:A5,4)', 2 / 3],
      ['=PERCENTRANK.INC(A1:A5,4)', 0.75],
      ['=PERMUT(5,2)', 20],
      ['=PERMUTATIONA(2,3)', 8],
      ['=PHI(0)', 0.3989422804],
      ['=POISSON.DIST(2,3,FALSE)', 0.2240418077],
      ['=QUARTILE.EXC(A1:A8,1)', 2.25],
      ['=QUARTILE.INC(A1:A8,1)', 2.75],
      ['=RANK.AVG(4,A1:A5)', 2],
      ['=RANK.EQ(4,A1:A5)', 2],
      ['=SKEW(2,8,0,4,1,9,9,0)', 0.3305821804],
      ['=SKEW.P(2,8,0,4,1,9,9,0)', 0.2650554123],
      ['=SMALL(A1:A5,2)', 2],
      ['=STDEV.P(1,2,3,4)', 1.1180339887],
      ['=STDEV.S(1,2,3,4)', 1.2909944487],
      ['=STDEVA(1,TRUE,FALSE,"3")', 1.2583057392],
      ['=STDEVPA(1,TRUE,FALSE,"3")', 1.0897247359],
      ['=T.DIST(1.5,10,TRUE)', 0.9177463368],
      ['=T.DIST.2T(1.5,10)', 0.1645073264],
      ['=T.DIST.RT(1.5,10)', 0.0822536632],
      ['=T.INV(T.DIST(1.5,10,TRUE),10)', 1.5],
      ['=T.INV.2T(T.DIST.2T(1.5,10),10)', 1.5],
      ['=TRIMMEAN(A1:A8,0.25)', 5],
      ['=VAR.P(1,2,3,4)', 1.25],
      ['=VAR.S(1,2,3,4)', 1.6666666667],
      ['=VARA(1,TRUE,FALSE,"3")', 1.5833333333],
      ['=VARPA(1,TRUE,FALSE,"3")', 1.1875],
      ['=WEIBULL.DIST(2,3,4,TRUE)', 0.1175030974],
    ];

    const data: GridData = {
      A1: 1,
      A2: 2,
      A3: 3,
      A4: 4,
      A5: 8,
      A6: 6,
      A7: 7,
      A8: 8,
    };

    for (const [formula, expected] of cases) {
      expectClose(evalF(formula, data), expected, 4);
    }
  });

  it('evaluates range-paired statistical functions', () => {
    const data: GridData = {
      A1: 1, A2: 2, A3: 3, A4: 4, A5: 5,
      B1: 2, B2: 4, B3: 5, B4: 4, B5: 5,
      C1: 0.2, C2: 0.3, C3: 0.5,
      D1: 10, D2: 20, D3: 30,
      E1: 12, E2: 18, E3: 33,
      F1: 1, F2: 2, F3: 3, F4: 4,
      G1: 1.5, G2: 2.5, G3: 3.5, G4: 4.5,
    };

    expectClose(evalF('=CORREL(A1:A5,B1:B5)', data), 0.7745966692, 6);
    expectClose(evalF('=COVARIANCE.P(A1:A5,B1:B5)', data), 1.2, 6);
    expectClose(evalF('=COVARIANCE.S(A1:A5,B1:B5)', data), 1.5, 6);
    expectClose(evalF('=FORECAST.LINEAR(6,B1:B5,A1:A5)', data), 5.8, 6);
    expectClose(evalF('=INTERCEPT(B1:B5,A1:A5)', data), 2.2, 6);
    expectClose(evalF('=PEARSON(A1:A5,B1:B5)', data), 0.7745966692, 6);
    expectClose(evalF('=PROB(A1:A3,C1:C3,2)', data), 0.3, 6);
    expectClose(evalF('=PROB(A1:A3,C1:C3,1,2)', data), 0.5, 6);
    expectClose(evalF('=RSQ(B1:B5,A1:A5)', data), 0.6, 6);
    expectClose(evalF('=SLOPE(B1:B5,A1:A5)', data), 0.6, 6);
    expectClose(evalF('=STEYX(B1:B5,A1:A5)', data), 0.894427191, 6);
    expectClose(evalF('=T.TEST(D1:D3,E1:E3,2,2)', data), 0.9120686165, 5);
    expectClose(evalF('=F.TEST(D1:D3,E1:E3)', data), 0.9216589862, 5);
    expectClose(evalF('=CHISQ.TEST(F1:F4,G1:G4)', data), 0.5303866051, 5);
    expectClose(evalF('=Z.TEST(A1:A5,3)', data), 0.5, 6);
  });

  it('evaluates distribution round-trips', () => {
    expectClose(evalF('=BETA.INV(BETA.DIST(0.4,2,3,TRUE),2,3)'), 0.4, 6);
    expectClose(evalF('=CHISQ.INV(CHISQ.DIST(3.5,4,TRUE),4)'), 3.5, 6);
    expectClose(evalF('=CHISQ.INV.RT(CHISQ.DIST.RT(3.5,4),4)'), 3.5, 6);
    expectClose(evalF('=F.INV(F.DIST(1.5,5,10,TRUE),5,10)'), 1.5, 6);
    expectClose(evalF('=F.INV.RT(F.DIST.RT(1.5,5,10),5,10)'), 1.5, 6);
    expectClose(evalF('=GAMMA.INV(GAMMA.DIST(2.5,3,2,TRUE),3,2)'), 2.5, 6);
    expectClose(evalF('=NORM.INV(NORM.DIST(2,1,3,TRUE),1,3)'), 2, 5);
    expectClose(evalF('=LOGNORM.INV(LOGNORM.DIST(3,0.3,0.8,TRUE),0.3,0.8)'), 3, 6);
  });

  it('returns matrix results for array statistical functions', () => {
    const data: GridData = {
      A1: 1, A2: 2, A3: 3, A4: 4, A5: 5,
      B1: 2, B2: 4, B3: 8, B4: 16, B5: 32,
      C1: 1, C2: 2, C3: 2, C4: 3, C5: 3, C6: 4,
      D1: 1, D2: 2, D3: 3, D4: 4, D5: 5,
      E1: 2, E2: 4, E3: 6, E4: 8, E5: 10,
      F1: 2, F2: 4,
      G1: 6, G2: 7,
    };

    const frequency = evalF('=FREQUENCY(A1:A5,F1:F2)', data);
    expect(isFormulaMatrix(frequency)).toBe(true);
    if (isFormulaMatrix(frequency)) {
      expect(frequency.values).toEqual([[2], [2], [1]]);
    }

    const modeMult = evalF('=MODE.MULT(C1:C6)', data);
    expect(isFormulaMatrix(modeMult)).toBe(true);
    if (isFormulaMatrix(modeMult)) {
      expect(modeMult.values).toEqual([[2], [3]]);
    }

    const linest = evalF('=LINEST(E1:E5,D1:D5)', data);
    expect(isFormulaMatrix(linest)).toBe(true);
    if (isFormulaMatrix(linest)) {
      expect(linest.values[0][0]).toBeCloseTo(2, 6);
      expect(linest.values[0][1]).toBeCloseTo(0, 6);
    }

    const logest = evalF('=LOGEST(B1:B5,A1:A5)', data);
    expect(isFormulaMatrix(logest)).toBe(true);
    if (isFormulaMatrix(logest)) {
      expect(logest.values[0][0]).toBeCloseTo(2, 6);
      expect(logest.values[0][1]).toBeCloseTo(1, 6);
    }

    const trend = evalF('=TREND(E1:E5,D1:D5,G1:G2)', data);
    expect(isFormulaMatrix(trend)).toBe(true);
    if (isFormulaMatrix(trend)) {
      expect(trend.values).toEqual([[12], [14]]);
    }

    const growth = evalF('=GROWTH(B1:B5,A1:A5,G1:G2)', data);
    expect(isFormulaMatrix(growth)).toBe(true);
    if (isFormulaMatrix(growth)) {
      expect(growth.values[0][0]).toBeCloseTo(64, 5);
      expect(growth.values[1][0]).toBeCloseTo(128, 5);
    }
  });

  it('evaluates remaining single-purpose statistical functions', () => {
    const data: GridData = {
      A1: 1, A2: 2, A3: 3,
      B1: 2, B2: 4, B3: 6,
      C1: 4,
    };

    expectClose(evalF('=GAMMA.DIST(2,3,2,FALSE)'), 0.0919698603, 6);
    expectClose(evalF('=NORM.DIST(1,0,1,FALSE)'), 0.2419707245, 6);
    expectClose(evalF('=NORM.S.DIST(1,FALSE)'), 0.2419707245, 6);
    expectClose(evalF('=POISSON.DIST(2,3,TRUE)'), 0.4231900811, 6);
    expectClose(evalF('=TREND(B1:B3,A1:A3,C1)', data), 8, 6);
  });

  it('preserves expected errors for invalid statistical inputs', () => {
    const geomean = evalF('=GEOMEAN(-1,2)');
    expect(isFormulaError(geomean)).toBe(true);
    if (isFormulaError(geomean)) {
      expect(geomean.type).toBe(FormulaErrorType.NUM);
    }
  });
});

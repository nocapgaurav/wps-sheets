import {
  FunctionDefinition,
  FormulaErrorType,
  createError,
  isFormulaError,
  toNumber,
} from '../types';
import {
  convertUnitValue,
  erfApprox,
  besselI,
  besselJ,
  besselK,
  besselY,
  toTruncatedInteger,
} from './engineering-helpers';

export const BESSELI: FunctionDefinition = {
  name: 'BESSELI',
  minArgs: 2,
  maxArgs: 2,
  description: 'Returns the modified Bessel function In(x)',
  calculate: (args) => {
    const x = toNumber(args[0]);
    const order = toTruncatedInteger(args[1], 'n');
    if (isFormulaError(x) || isFormulaError(order)) return isFormulaError(x) ? x : order;
    if (order < 0) return createError(FormulaErrorType.NUM, 'n must be non-negative');
    return besselI(order, x);
  },
};

export const BESSELJ: FunctionDefinition = {
  name: 'BESSELJ',
  minArgs: 2,
  maxArgs: 2,
  description: 'Returns the Bessel function Jn(x)',
  calculate: (args) => {
    const x = toNumber(args[0]);
    const order = toTruncatedInteger(args[1], 'n');
    if (isFormulaError(x) || isFormulaError(order)) return isFormulaError(x) ? x : order;
    if (order < 0) return createError(FormulaErrorType.NUM, 'n must be non-negative');
    return besselJ(order, x);
  },
};

export const BESSELK: FunctionDefinition = {
  name: 'BESSELK',
  minArgs: 2,
  maxArgs: 2,
  description: 'Returns the modified Bessel function Kn(x)',
  calculate: (args) => {
    const x = toNumber(args[0]);
    const order = toTruncatedInteger(args[1], 'n');
    if (isFormulaError(x) || isFormulaError(order)) return isFormulaError(x) ? x : order;
    if (x <= 0 || order < 0) return createError(FormulaErrorType.NUM, 'Invalid BESSELK arguments');
    return besselK(order, x);
  },
};

export const BESSELY: FunctionDefinition = {
  name: 'BESSELY',
  minArgs: 2,
  maxArgs: 2,
  description: 'Returns the Bessel function Yn(x)',
  calculate: (args) => {
    const x = toNumber(args[0]);
    const order = toTruncatedInteger(args[1], 'n');
    if (isFormulaError(x) || isFormulaError(order)) return isFormulaError(x) ? x : order;
    if (x <= 0 || order < 0) return createError(FormulaErrorType.NUM, 'Invalid BESSELY arguments');
    return besselY(order, x);
  },
};

export const CONVERT: FunctionDefinition = {
  name: 'CONVERT',
  minArgs: 3,
  maxArgs: 3,
  description: 'Converts a number from one measurement system to another',
  calculate: (args) => {
    const value = toNumber(args[0]);
    if (isFormulaError(value)) return value;
    return convertUnitValue(value, String(args[1] ?? ''), String(args[2] ?? ''));
  },
};

export const DELTA: FunctionDefinition = {
  name: 'DELTA',
  minArgs: 1,
  maxArgs: 2,
  description: 'Tests whether two values are equal',
  calculate: (args) => {
    const number1 = toNumber(args[0]);
    const number2 = args[1] === undefined ? 0 : toNumber(args[1]);
    if (isFormulaError(number1) || isFormulaError(number2)) return isFormulaError(number1) ? number1 : number2;
    return number1 === number2 ? 1 : 0;
  },
};

export const ERF: FunctionDefinition = {
  name: 'ERF',
  minArgs: 1,
  maxArgs: 2,
  description: 'Returns the error function',
  calculate: (args) => {
    const lowerLimit = toNumber(args[0]);
    if (isFormulaError(lowerLimit)) return lowerLimit;
    if (args.length === 1 || args[1] === undefined || args[1] === null) {
      return erfApprox(lowerLimit);
    }
    const upperLimit = toNumber(args[1]);
    if (isFormulaError(upperLimit)) return upperLimit;
    return erfApprox(upperLimit) - erfApprox(lowerLimit);
  },
};

export const ERF_PRECISE: FunctionDefinition = {
  name: 'ERF.PRECISE',
  minArgs: 1,
  maxArgs: 1,
  description: 'Returns the error function',
  calculate: (args) => {
    const x = toNumber(args[0]);
    return isFormulaError(x) ? x : erfApprox(x);
  },
};

export const ERFC: FunctionDefinition = {
  name: 'ERFC',
  minArgs: 1,
  maxArgs: 1,
  description: 'Returns the complementary error function',
  calculate: (args) => {
    const x = toNumber(args[0]);
    return isFormulaError(x) ? x : 1 - erfApprox(x);
  },
};

export const ERFC_PRECISE: FunctionDefinition = {
  name: 'ERFC.PRECISE',
  minArgs: 1,
  maxArgs: 1,
  description: 'Returns the complementary error function',
  calculate: (args) => {
    const x = toNumber(args[0]);
    return isFormulaError(x) ? x : 1 - erfApprox(x);
  },
};

export const GESTEP: FunctionDefinition = {
  name: 'GESTEP',
  minArgs: 1,
  maxArgs: 2,
  description: 'Tests whether a number is greater than or equal to a threshold value',
  calculate: (args) => {
    const number = toNumber(args[0]);
    const step = args[1] === undefined ? 0 : toNumber(args[1]);
    if (isFormulaError(number) || isFormulaError(step)) return isFormulaError(number) ? number : step;
    return number >= step ? 1 : 0;
  },
};

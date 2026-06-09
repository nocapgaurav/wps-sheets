/**
 * Math Functions
 * SUM, AVERAGE, MIN, MAX, COUNT, ABS, SQRT, ROUND, etc.
 */

import {
  FunctionDefinition,
  FormulaValue,
  FormulaMatrix,
  FormulaError,
  FormulaErrorType,
  ASTNodeType,
  isFormulaError,
  isFormulaMatrix,
  createError,
  toNumber,
} from '../types';
import type { ASTNode, RangeNode, RangeExpander, NodeEvaluator } from '../types';
import { columnLetterToIndex } from '../types';

type ComplexNumber = {
  real: number;
  imag: number;
};

function normalizeZero(value: number): number {
  if (Math.abs(value) < 1e-12 || Object.is(value, -0)) {
    return 0;
  }
  return value;
}

function normalizeDisplayNumber(value: number): number {
  const normalized = normalizeZero(value);
  if (normalized === 0) {
    return 0;
  }
  return normalizeZero(Number(normalized.toFixed(12)));
}

function parseComplexNumber(value: FormulaValue): ComplexNumber | FormulaError {
  if (typeof value === 'number') {
    return { real: value, imag: 0 };
  }
  if (value === null || value === '') {
    return { real: 0, imag: 0 };
  }
  if (isFormulaError(value)) {
    return value;
  }
  if (typeof value !== 'string') {
    return createError(FormulaErrorType.VALUE, 'Invalid complex number');
  }

  const normalized = value.trim().toLowerCase().replace(/\s+/g, '').replace(/j/g, 'i');
  if (!normalized) {
    return { real: 0, imag: 0 };
  }

  if (!normalized.includes('i')) {
    const real = Number(normalized);
    return Number.isFinite(real)
      ? { real, imag: 0 }
      : createError(FormulaErrorType.VALUE, `Invalid complex number: ${value}`);
  }

  if (!normalized.endsWith('i')) {
    return createError(FormulaErrorType.VALUE, `Invalid complex number: ${value}`);
  }

  const withoutSuffix = normalized.slice(0, -1);
  if (withoutSuffix === '' || withoutSuffix === '+') {
    return { real: 0, imag: 1 };
  }
  if (withoutSuffix === '-') {
    return { real: 0, imag: -1 };
  }

  let splitIndex = -1;
  for (let i = 1; i < withoutSuffix.length; i++) {
    const char = withoutSuffix[i];
    if ((char === '+' || char === '-') && withoutSuffix[i - 1] !== 'e') {
      splitIndex = i;
    }
  }

  if (splitIndex === -1) {
    const imag = Number(withoutSuffix);
    return Number.isFinite(imag)
      ? { real: 0, imag }
      : createError(FormulaErrorType.VALUE, `Invalid complex number: ${value}`);
  }

  const realPart = withoutSuffix.slice(0, splitIndex);
  const imagPart = withoutSuffix.slice(splitIndex);
  const real = Number(realPart);
  const imag = imagPart === '+' ? 1 : imagPart === '-' ? -1 : Number(imagPart);

  if (!Number.isFinite(real) || !Number.isFinite(imag)) {
    return createError(FormulaErrorType.VALUE, `Invalid complex number: ${value}`);
  }

  return { real, imag };
}

function formatComplexNumber(real: number, imag: number): string {
  const normalizedReal = normalizeDisplayNumber(real);
  const normalizedImag = normalizeDisplayNumber(imag);

  if (normalizedImag === 0) {
    return String(normalizedReal);
  }

  const imagMagnitude = Math.abs(normalizedImag);
  const imagText = imagMagnitude === 1 ? 'i' : `${imagMagnitude}i`;

  if (normalizedReal === 0) {
    return normalizedImag < 0 ? `-${imagText}` : imagText;
  }

  const sign = normalizedImag < 0 ? '-' : '+';
  return `${normalizedReal}${sign}${imagText}`;
}

function toMatrixResult(values: FormulaValue[][]): FormulaMatrix {
  return {
    kind: 'matrix',
    values,
    rows: values.length,
    cols: values[0]?.length ?? 0,
  };
}

function complexMultiply(left: ComplexNumber, right: ComplexNumber): ComplexNumber {
  return {
    real: left.real * right.real - left.imag * right.imag,
    imag: left.real * right.imag + left.imag * right.real,
  };
}

function complexDivide(left: ComplexNumber, right: ComplexNumber): ComplexNumber | FormulaError {
  const denominator = right.real * right.real + right.imag * right.imag;
  if (Math.abs(denominator) < 1e-12) {
    return createError(FormulaErrorType.NUM, 'Complex division by zero');
  }
  return {
    real: (left.real * right.real + left.imag * right.imag) / denominator,
    imag: (left.imag * right.real - left.real * right.imag) / denominator,
  };
}

function complexSin(value: ComplexNumber): ComplexNumber {
  return {
    real: Math.sin(value.real) * Math.cosh(value.imag),
    imag: Math.cos(value.real) * Math.sinh(value.imag),
  };
}

function complexCos(value: ComplexNumber): ComplexNumber {
  return {
    real: Math.cos(value.real) * Math.cosh(value.imag),
    imag: -Math.sin(value.real) * Math.sinh(value.imag),
  };
}

function complexSinh(value: ComplexNumber): ComplexNumber {
  return {
    real: Math.sinh(value.real) * Math.cos(value.imag),
    imag: Math.cosh(value.real) * Math.sin(value.imag),
  };
}

function complexCosh(value: ComplexNumber): ComplexNumber {
  return {
    real: Math.cosh(value.real) * Math.cos(value.imag),
    imag: Math.sinh(value.real) * Math.sin(value.imag),
  };
}

function complexSqrt(value: ComplexNumber): ComplexNumber {
  const magnitude = Math.hypot(value.real, value.imag);
  const real = Math.sqrt((magnitude + value.real) / 2);
  const imagSign = value.imag < 0 ? -1 : 1;
  const imag = imagSign * Math.sqrt(Math.max(0, (magnitude - value.real) / 2));
  return { real, imag };
}

function complexPower(value: ComplexNumber, exponent: number): ComplexNumber | FormulaError {
  if (value.real === 0 && value.imag === 0) {
    if (exponent === 0) return { real: 1, imag: 0 };
    if (exponent > 0) return { real: 0, imag: 0 };
    return createError(FormulaErrorType.NUM, 'Cannot raise zero to a negative power');
  }

  const radius = Math.hypot(value.real, value.imag);
  const angle = Math.atan2(value.imag, value.real);
  const poweredRadius = Math.pow(radius, exponent);
  const poweredAngle = angle * exponent;
  return {
    real: poweredRadius * Math.cos(poweredAngle),
    imag: poweredRadius * Math.sin(poweredAngle),
  };
}

function toPositiveInteger(
  value: FormulaValue,
  functionName: string,
  argumentName: string,
): number | FormulaError {
  const numericValue = toNumber(value);
  if (isFormulaError(numericValue)) return numericValue;
  const integer = Math.floor(numericValue);
  if (integer === 0) {
    // Excel returns #CALC! when SEQUENCE/RANDARRAY rows or cols is 0 (empty array)
    return createError(FormulaErrorType.CALC, `${functionName} ${argumentName} is 0, resulting in empty array`);
  }
  if (integer < 0) {
    return createError(FormulaErrorType.VALUE, `${functionName} requires ${argumentName} to be greater than 0`);
  }
  return integer;
}

function toTruncatedInteger(value: FormulaValue): number | FormulaError {
  const numericValue = toNumber(value);
  if (isFormulaError(numericValue)) return numericValue;
  return Math.trunc(numericValue);
}

function roundDown(value: number, digits: number): number {
  if (digits >= 0) {
    const factor = Math.pow(10, digits);
    return Math.sign(value) * Math.floor(Math.abs(value) * factor) / factor;
  }

  const factor = Math.pow(10, -digits);
  return Math.sign(value) * Math.floor(Math.abs(value) / factor) * factor;
}

function roundUp(value: number, digits: number): number {
  if (digits >= 0) {
    const factor = Math.pow(10, digits);
    return Math.sign(value) * Math.ceil(Math.abs(value) * factor) / factor;
  }

  const factor = Math.pow(10, -digits);
  return Math.sign(value) * Math.ceil(Math.abs(value) / factor) * factor;
}

function romanize(value: number): string {
  const numerals: Array<[number, string]> = [
    [1000, 'M'],
    [900, 'CM'],
    [500, 'D'],
    [400, 'CD'],
    [100, 'C'],
    [90, 'XC'],
    [50, 'L'],
    [40, 'XL'],
    [10, 'X'],
    [9, 'IX'],
    [5, 'V'],
    [4, 'IV'],
    [1, 'I'],
  ];

  let remaining = value;
  let result = '';
  for (const [threshold, numeral] of numerals) {
    while (remaining >= threshold) {
      result += numeral;
      remaining -= threshold;
    }
  }
  return result;
}

function factorial(n: number): number {
  let result = 1;
  for (let index = 2; index <= n; index += 1) {
    result *= index;
  }
  return result;
}

// Overflow-safe combination using multiplicative formula (from HyperFormula reference)
function combinOverflowSafe(n: number, m: number): number {
  if (2 * m > n) {
    m = n - m;
  }
  let ret = 1;
  for (let i = 1; i <= m; i++) {
    ret *= (n - m + i) / i;
  }
  return Math.round(ret);
}

function gcdPair(left: number, right: number): number {
  let a = Math.abs(Math.trunc(left));
  let b = Math.abs(Math.trunc(right));
  while (b !== 0) {
    const next = a % b;
    a = b;
    b = next;
  }
  return a;
}

function lcmPair(left: number, right: number): number {
  if (left === 0 || right === 0) return 0;
  return Math.abs(Math.trunc(left * right)) / gcdPair(left, right);
}

/**
 * SUM - Adds all numbers in a range
 */
const SUM: FunctionDefinition = {
  name: 'SUM',
  minArgs: 1,
  maxArgs: Infinity,
  description: 'Adds all the numbers in a range of cells',
  calculate: (args: FormulaValue[]): FormulaValue => {
    let sum = 0;

    for (const arg of args) {
      if (isFormulaError(arg)) continue;
      if (arg === null || arg === '') continue;
      if (typeof arg === 'boolean') continue; // SUM ignores booleans in ranges
      if (typeof arg === 'string') {
        // Use strict Number() parsing — partial matches like "10abc" must be ignored (NaN)
        const num = Number(arg.trim());
        if (!isNaN(num)) {
          sum += num;
          if (!Number.isFinite(sum)) {
            return createError(FormulaErrorType.NUM);
          }
        }
        continue;
      }
      if (typeof arg === 'number') {
        sum += arg;
        if (!Number.isFinite(sum)) {
          return createError(FormulaErrorType.NUM);
        }
      }
    }

    return sum;
  },
};

/**
 * AVERAGE - Returns the average of numbers
 */
const AVERAGE: FunctionDefinition = {
  name: 'AVERAGE',
  minArgs: 1,
  maxArgs: Infinity,
  description: 'Returns the average (arithmetic mean) of the arguments',
  calculate: (args: FormulaValue[]): FormulaValue => {
    let sum = 0;
    let count = 0;

    for (const arg of args) {
      if (isFormulaError(arg)) continue;
      if (arg === null || arg === '') continue;
      if (typeof arg === 'boolean') continue;
      if (typeof arg === 'string') {
        const num = Number(arg.trim());
        if (!isNaN(num)) {
          sum += num;
          count++;
        }
        continue;
      }
      if (typeof arg === 'number') {
        sum += arg;
        count++;
        if (!Number.isFinite(sum)) {
          return createError(FormulaErrorType.NUM);
        }
      }
    }

    if (count === 0) {
      return createError(FormulaErrorType.DIV_ZERO, 'AVERAGE requires at least one numeric value');
    }

    const result = sum / count;
    if (!Number.isFinite(result)) {
      return createError(FormulaErrorType.NUM);
    }
    return result;
  },
};

/**
 * MIN - Returns the smallest number
 */
const MIN: FunctionDefinition = {
  name: 'MIN',
  minArgs: 1,
  maxArgs: Infinity,
  description: 'Returns the smallest number in a set of values',
  calculate: (args: FormulaValue[]): FormulaValue => {
    let min: number | null = null;

    for (const arg of args) {
      if (isFormulaError(arg)) continue;
      if (arg === null || arg === '') continue;
      if (typeof arg === 'boolean') continue;
      if (typeof arg === 'string') {
        const num = Number(arg.trim());
        if (!isNaN(num)) {
          if (min === null || num < min) min = num;
        }
        continue;
      }
      if (typeof arg === 'number') {
        if (min === null || arg < min) min = arg;
      }
    }

    return min === null ? 0 : min;
  },
};

/**
 * MAX - Returns the largest number
 */
const MAX: FunctionDefinition = {
  name: 'MAX',
  minArgs: 1,
  maxArgs: Infinity,
  description: 'Returns the largest value in a set of values',
  calculate: (args: FormulaValue[]): FormulaValue => {
    let max: number | null = null;

    for (const arg of args) {
      if (isFormulaError(arg)) continue;
      if (arg === null || arg === '') continue;
      if (typeof arg === 'boolean') continue;
      if (typeof arg === 'string') {
        const num = Number(arg.trim());
        if (!isNaN(num)) {
          if (max === null || num > max) max = num;
        }
        continue;
      }
      if (typeof arg === 'number') {
        if (max === null || arg > max) max = arg;
      }
    }

    return max === null ? 0 : max;
  },
};

/**
 * COUNT - Counts cells containing numbers
 */
const COUNT: FunctionDefinition = {
  name: 'COUNT',
  minArgs: 1,
  maxArgs: Infinity,
  description: 'Counts the number of cells that contain numbers',
  calculate: (args: FormulaValue[]): FormulaValue => {
    let count = 0;

    for (const arg of args) {
      if (isFormulaError(arg)) continue;
      if (typeof arg === 'number') {
        count++;
      } else if (typeof arg === 'string') {
        const num = Number(arg.trim());
        if (!isNaN(num)) count++;
      }
    }

    return count;
  },
};

/**
 * COUNTA - Counts non-empty cells
 */
const COUNTA: FunctionDefinition = {
  name: 'COUNTA',
  minArgs: 1,
  maxArgs: Infinity,
  description: 'Counts the number of cells that are not empty',
  calculate: (args: FormulaValue[]): FormulaValue => {
    let count = 0;

    for (const arg of args) {
      if (arg !== null && arg !== '') {
        count++;
      }
    }

    return count;
  },
};

/**
 * ABS - Returns absolute value
 */
const ABS: FunctionDefinition = {
  name: 'ABS',
  minArgs: 1,
  maxArgs: 1,
  description: 'Returns the absolute value of a number',
  calculate: (args: FormulaValue[]): FormulaValue => {
    const num = toNumber(args[0]);
    if (isFormulaError(num)) return num;
    return Math.abs(num);
  },
};

const ACOS: FunctionDefinition = {
  name: 'ACOS',
  minArgs: 1,
  maxArgs: 1,
  description: 'Returns the arccosine of a number',
  calculate: (args: FormulaValue[]): FormulaValue => {
    const num = toNumber(args[0]);
    if (isFormulaError(num)) return num;
    if (num < -1 || num > 1) return createError(FormulaErrorType.NUM, 'ACOS requires a value between -1 and 1');
    return Math.acos(num);
  },
};

const ACOSH: FunctionDefinition = {
  name: 'ACOSH',
  minArgs: 1,
  maxArgs: 1,
  description: 'Returns the inverse hyperbolic cosine of a number',
  calculate: (args: FormulaValue[]): FormulaValue => {
    const num = toNumber(args[0]);
    if (isFormulaError(num)) return num;
    if (num < 1) return createError(FormulaErrorType.NUM, 'ACOSH requires a number greater than or equal to 1');
    return Math.acosh(num);
  },
};

const ACOT: FunctionDefinition = {
  name: 'ACOT',
  minArgs: 1,
  maxArgs: 1,
  description: 'Returns the arccotangent of a number',
  calculate: (args: FormulaValue[]): FormulaValue => {
    const num = toNumber(args[0]);
    if (isFormulaError(num)) return num;
    return num === 0 ? Math.PI / 2 : Math.atan(1 / num);
  },
};

const ACOTH: FunctionDefinition = {
  name: 'ACOTH',
  minArgs: 1,
  maxArgs: 1,
  description: 'Returns the inverse hyperbolic cotangent of a number',
  calculate: (args: FormulaValue[]): FormulaValue => {
    const num = toNumber(args[0]);
    if (isFormulaError(num)) return num;
    if (Math.abs(num) <= 1) return createError(FormulaErrorType.NUM, 'ACOTH requires |number| > 1');
    return Math.atanh(1 / num);
  },
};

const AGGREGATE: FunctionDefinition = {
  name: 'AGGREGATE',
  minArgs: 3,
  maxArgs: Infinity,
  description: 'Returns an aggregate from a list of values while ignoring specified options',
  calculate: (args: FormulaValue[]): FormulaValue => {
    const functionNum = toTruncatedInteger(args[0]);
    const options = toTruncatedInteger(args[1]);
    if (isFormulaError(functionNum)) return functionNum;
    if (isFormulaError(options)) return options;

    // options bit 6 (value 6) = ignore error values
    const ignoreErrors = options === 6;

    const values: number[] = [];
    for (const arg of args.slice(2)) {
      if (arg === null || arg === '') continue;
      if (isFormulaError(arg)) {
        if (ignoreErrors) continue;
        return arg;
      }
      const num = toNumber(arg);
      if (isFormulaError(num)) {
        if (ignoreErrors) continue;
        return num;
      }
      values.push(num);
    }

    switch (functionNum) {
      case 1:
        return values.length ? values.reduce((sum, value) => sum + value, 0) / values.length : createError(FormulaErrorType.DIV_ZERO);
      case 2:
        return values.length;
      case 3:
        return args.slice(2).filter((arg) => arg !== null && arg !== '').length;
      case 4:
        return values.length ? Math.max(...values) : 0;
      case 5:
        return values.length ? Math.min(...values) : 0;
      case 6:
        return values.reduce((product, value) => product * value, 1);
      case 9:
        return values.reduce((sum, value) => sum + value, 0);
      default:
        return createError(FormulaErrorType.VALUE, 'Unsupported AGGREGATE function_num');
    }
  },
};

const ARABIC: FunctionDefinition = {
  name: 'ARABIC',
  minArgs: 1,
  maxArgs: 1,
  description: 'Converts a Roman numeral to Arabic form',
  calculate: (args: FormulaValue[]): FormulaValue => {
    const value = args[0];
    if (typeof value !== 'string') return createError(FormulaErrorType.VALUE, 'ARABIC requires a Roman numeral string');
    const normalized = value.trim().toUpperCase();
    if (!normalized) return 0;

    const romanValues: Record<string, number> = {
      I: 1,
      V: 5,
      X: 10,
      L: 50,
      C: 100,
      D: 500,
      M: 1000,
    };

    let total = 0;
    for (let index = 0; index < normalized.length; index += 1) {
      const current = romanValues[normalized[index]];
      const next = romanValues[normalized[index + 1]] ?? 0;
      if (!current) return createError(FormulaErrorType.VALUE, 'Invalid Roman numeral');
      total += current < next ? -current : current;
    }
    return total;
  },
};

const BASE: FunctionDefinition = {
  name: 'BASE',
  minArgs: 2,
  maxArgs: 3,
  description: 'Converts a number into a text representation with the given radix',
  calculate: (args: FormulaValue[]): FormulaValue => {
    const number = toTruncatedInteger(args[0]);
    const radix = toTruncatedInteger(args[1]);
    if (isFormulaError(number)) return number;
    if (isFormulaError(radix)) return radix;
    if (number < 0 || radix < 2 || radix > 36) {
      return createError(FormulaErrorType.NUM, 'BASE requires a non-negative number and radix from 2 to 36');
    }
    const minLength = args[2] === undefined || args[2] === null || args[2] === ''
      ? 0
      : toTruncatedInteger(args[2]);
    if (isFormulaError(minLength)) return minLength;
    if (minLength < 0) return createError(FormulaErrorType.NUM, 'BASE minimum length cannot be negative');
    return number.toString(radix).toUpperCase().padStart(minLength, '0');
  },
};

const CEILING_MATH: FunctionDefinition = {
  name: 'CEILING.MATH',
  minArgs: 1,
  maxArgs: 3,
  description: 'Rounds a number up to the nearest integer or nearest multiple',
  calculate: (args: FormulaValue[]): FormulaValue => {
    const number = toNumber(args[0]);
    if (isFormulaError(number)) return number;
    const significanceValue = args[1] === undefined || args[1] === null || args[1] === ''
      ? 1
      : toNumber(args[1]);
    if (isFormulaError(significanceValue)) return significanceValue;
    const significance = Math.abs(significanceValue);
    if (significance === 0) return 0;
    const modeValue = args[2] === undefined || args[2] === null || args[2] === ''
      ? 0
      : toNumber(args[2]);
    if (isFormulaError(modeValue)) return modeValue;

    if (number >= 0) {
      return Math.ceil(number / significance) * significance;
    }

    if (modeValue !== 0) {
      return Math.floor(number / significance) * significance;
    }

    return Math.ceil(number / significance) * significance;
  },
};

const COMBIN: FunctionDefinition = {
  name: 'COMBIN',
  minArgs: 2,
  maxArgs: 2,
  description: 'Returns the number of combinations for a given number of items',
  calculate: (args: FormulaValue[]): FormulaValue => {
    const n = toTruncatedInteger(args[0]);
    const k = toTruncatedInteger(args[1]);
    if (isFormulaError(n)) return n;
    if (isFormulaError(k)) return k;
    if (n < 0 || k < 0 || n < k) return createError(FormulaErrorType.NUM, 'COMBIN requires non-negative numbers with n >= k');
    // Guard on the iteration count (min(k, n-k)), NOT n alone — COMBIN(2000,0)
    // and COMBIN(2000,1) are small valid results even though n is large.
    if (Math.min(k, n - k) > 1030) return createError(FormulaErrorType.NUM, 'COMBIN result too large');
    const result = combinOverflowSafe(n, k);
    if (!Number.isFinite(result)) return createError(FormulaErrorType.NUM, 'COMBIN result too large');
    return result;
  },
};

const COMBINA: FunctionDefinition = {
  name: 'COMBINA',
  minArgs: 2,
  maxArgs: 2,
  description: 'Returns the number of combinations with repetitions for a given number of items',
  calculate: (args: FormulaValue[]): FormulaValue => {
    const n = toTruncatedInteger(args[0]);
    const k = toTruncatedInteger(args[1]);
    if (isFormulaError(n)) return n;
    if (isFormulaError(k)) return k;
    if (n < 0 || k < 0) return createError(FormulaErrorType.NUM, 'COMBINA requires non-negative numbers');
    if (n + k - 1 >= 1030) return createError(FormulaErrorType.NUM, 'COMBINA value too large');
    if (n === 0 && k === 0) return 1;
    if (n === 0) return 0;
    return combinOverflowSafe(n + k - 1, k);
  },
};

const COS: FunctionDefinition = {
  name: 'COS',
  minArgs: 1,
  maxArgs: 1,
  description: 'Returns the cosine of an angle',
  calculate: (args: FormulaValue[]): FormulaValue => {
    const num = toNumber(args[0]);
    if (isFormulaError(num)) return num;
    return Math.cos(num);
  },
};

const COSH: FunctionDefinition = {
  name: 'COSH',
  minArgs: 1,
  maxArgs: 1,
  description: 'Returns the hyperbolic cosine of a number',
  calculate: (args: FormulaValue[]): FormulaValue => {
    const num = toNumber(args[0]);
    if (isFormulaError(num)) return num;
    const result = Math.cosh(num);
    if (!Number.isFinite(result)) return createError(FormulaErrorType.NUM, 'COSH: result is too large');
    return result;
  },
};

const COT: FunctionDefinition = {
  name: 'COT',
  minArgs: 1,
  maxArgs: 1,
  description: 'Returns the cotangent of an angle',
  calculate: (args: FormulaValue[]): FormulaValue => {
    const num = toNumber(args[0]);
    if (isFormulaError(num)) return num;
    if (num === 0) return createError(FormulaErrorType.DIV_ZERO, 'COT undefined at zero');
    return 1 / Math.tan(num);
  },
};

const COTH: FunctionDefinition = {
  name: 'COTH',
  minArgs: 1,
  maxArgs: 1,
  description: 'Returns the hyperbolic cotangent of a number',
  calculate: (args: FormulaValue[]): FormulaValue => {
    const num = toNumber(args[0]);
    if (isFormulaError(num)) return num;
    if (num === 0) return createError(FormulaErrorType.DIV_ZERO, 'COTH undefined at zero');
    return 1 / Math.tanh(num);
  },
};

const CSC: FunctionDefinition = {
  name: 'CSC',
  minArgs: 1,
  maxArgs: 1,
  description: 'Returns the cosecant of an angle',
  calculate: (args: FormulaValue[]): FormulaValue => {
    const num = toNumber(args[0]);
    if (isFormulaError(num)) return num;
    if (num === 0) return createError(FormulaErrorType.DIV_ZERO, 'CSC undefined at zero');
    return 1 / Math.sin(num);
  },
};

const CSCH: FunctionDefinition = {
  name: 'CSCH',
  minArgs: 1,
  maxArgs: 1,
  description: 'Returns the hyperbolic cosecant of an angle',
  calculate: (args: FormulaValue[]): FormulaValue => {
    const num = toNumber(args[0]);
    if (isFormulaError(num)) return num;
    if (num === 0) return createError(FormulaErrorType.DIV_ZERO, 'CSCH undefined at zero');
    return 1 / Math.sinh(num);
  },
};

const DECIMAL: FunctionDefinition = {
  name: 'DECIMAL',
  minArgs: 2,
  maxArgs: 2,
  description: 'Converts a text representation of a number in a given base to decimal',
  calculate: (args: FormulaValue[]): FormulaValue => {
    const value = String(args[0] ?? '').trim();
    const radix = toTruncatedInteger(args[1]);
    if (isFormulaError(radix)) return radix;
    if (!value || radix < 2 || radix > 36) {
      return createError(FormulaErrorType.NUM, 'DECIMAL requires text and radix from 2 to 36');
    }
    const result = parseInt(value, radix);
    if (!Number.isFinite(result)) return createError(FormulaErrorType.NUM, 'Invalid DECIMAL value');
    return result;
  },
};

const DEGREES: FunctionDefinition = {
  name: 'DEGREES',
  minArgs: 1,
  maxArgs: 1,
  description: 'Converts radians to degrees',
  calculate: (args: FormulaValue[]): FormulaValue => {
    const num = toNumber(args[0]);
    if (isFormulaError(num)) return num;
    return num * (180 / Math.PI);
  },
};

const EVEN: FunctionDefinition = {
  name: 'EVEN',
  minArgs: 1,
  maxArgs: 1,
  description: 'Rounds a number up to the nearest even integer',
  calculate: (args: FormulaValue[]): FormulaValue => {
    const num = toNumber(args[0]);
    if (isFormulaError(num)) return num;
    if (num === 0) return 0;
    const rounded = num > 0 ? Math.ceil(num) : Math.floor(num);
    if (rounded % 2 === 0) return rounded;
    return rounded + (num > 0 ? 1 : -1);
  },
};

const EXP: FunctionDefinition = {
  name: 'EXP',
  minArgs: 1,
  maxArgs: 1,
  description: 'Returns e raised to the power of a number',
  calculate: (args: FormulaValue[]): FormulaValue => {
    const num = toNumber(args[0]);
    if (isFormulaError(num)) return num;
    const result = Math.exp(num);
    if (!Number.isFinite(result)) return createError(FormulaErrorType.NUM, 'EXP: result is too large');
    return result;
  },
};

const FACT: FunctionDefinition = {
  name: 'FACT',
  minArgs: 1,
  maxArgs: 1,
  description: 'Returns the factorial of a number',
  calculate: (args: FormulaValue[]): FormulaValue => {
    const num = toNumber(args[0]);
    if (isFormulaError(num)) return num;
    const n = Math.trunc(num); // truncate like Excel, not floor
    if (n < 0) return createError(FormulaErrorType.NUM, 'FACT requires a non-negative number');
    if (n > 170) return createError(FormulaErrorType.NUM, 'FACT argument too large (max 170)');
    return factorial(n);
  },
};

/**
 * SQRT - Returns square root
 */
const SQRT: FunctionDefinition = {
  name: 'SQRT',
  minArgs: 1,
  maxArgs: 1,
  description: 'Returns the square root of a number',
  calculate: (args: FormulaValue[]): FormulaValue => {
    const num = toNumber(args[0]);
    if (isFormulaError(num)) return num;
    if (num < 0) return createError(FormulaErrorType.NUM, 'Cannot take square root of negative number');
    return Math.sqrt(num);
  },
};

/**
 * POWER - Returns number raised to a power
 */
const POWER: FunctionDefinition = {
  name: 'POWER',
  minArgs: 2,
  maxArgs: 2,
  description: 'Returns the result of a number raised to a power',
  calculate: (args: FormulaValue[]): FormulaValue => {
    const base = toNumber(args[0]);
    const exp = toNumber(args[1]);
    if (isFormulaError(base)) return base;
    if (isFormulaError(exp)) return exp;
    if (base === 0 && exp < 0) return createError(FormulaErrorType.DIV_ZERO, 'POWER: zero cannot be raised to a negative power');
    if (base < 0 && !Number.isInteger(exp)) return createError(FormulaErrorType.NUM, 'POWER: negative base with non-integer exponent');
    const result = Math.pow(base, exp);
    if (!isFinite(result) || isNaN(result)) return createError(FormulaErrorType.NUM);
    return result;
  },
};

/**
 * ROUND - Rounds to specified digits
 */
const ROUND: FunctionDefinition = {
  name: 'ROUND',
  minArgs: 2,
  maxArgs: 2,
  description: 'Rounds a number to a specified number of digits',
  calculate: (args: FormulaValue[]): FormulaValue => {
    const num = toNumber(args[0]);
    const digits = toNumber(args[1]);
    if (isFormulaError(num)) return num;
    if (isFormulaError(digits)) return digits;
    const d = Math.trunc(digits);
    const factor = Math.pow(10, d);
    // Sign-aware rounding to match Excel exactly
    return Math.sign(num) * Math.round(Math.abs(num) * factor) / factor;
  },
};

/**
 * FLOOR - Rounds down to nearest multiple
 */
const FLOOR: FunctionDefinition = {
  name: 'FLOOR',
  minArgs: 1,
  maxArgs: 2,
  description: 'Rounds a number down, toward zero',
  calculate: (args: FormulaValue[]): FormulaValue => {
    const num = toNumber(args[0]);
    if (isFormulaError(num)) return num;

    if (args.length === 1 || args[1] === undefined || args[1] === null || args[1] === '') {
      return Math.floor(num);
    }

    if (num === 0) return 0;
    const significance = toNumber(args[1]);
    if (isFormulaError(significance)) return significance;
    // Excel/WPS: significance 0 returns 0 (not an error) — matches CEILING.MATH.
    if (significance === 0) return 0;
    // Excel: only errors when number is positive and significance is negative
    if (num > 0 && significance < 0) {
      return createError(FormulaErrorType.NUM, 'FLOOR: number and significance must have the same sign');
    }
    return Math.floor(num / significance) * significance;
  },
};

/**
 * CEILING - Rounds up to nearest multiple
 */
const CEILING: FunctionDefinition = {
  name: 'CEILING',
  minArgs: 1,
  maxArgs: 2,
  description: 'Rounds a number up, away from zero',
  calculate: (args: FormulaValue[]): FormulaValue => {
    const num = toNumber(args[0]);
    if (isFormulaError(num)) return num;

    if (args.length === 1 || args[1] === undefined || args[1] === null || args[1] === '') {
      return Math.ceil(num);
    }

    if (num === 0) return 0;
    const significance = toNumber(args[1]);
    if (isFormulaError(significance)) return significance;
    // Excel/WPS: significance 0 returns 0 (not an error) — matches CEILING.MATH.
    if (significance === 0) return 0;
    // Excel: only errors when number is positive and significance is negative
    if (num > 0 && significance < 0) {
      return createError(FormulaErrorType.NUM, 'CEILING: number and significance must have the same sign');
    }
    return Math.ceil(num / significance) * significance;
  },
};

/**
 * MOD - Returns remainder
 */
const MOD: FunctionDefinition = {
  name: 'MOD',
  minArgs: 2,
  maxArgs: 2,
  description: 'Returns the remainder from division',
  calculate: (args: FormulaValue[]): FormulaValue => {
    const num = toNumber(args[0]);
    const divisor = toNumber(args[1]);
    if (isFormulaError(num)) return num;
    if (isFormulaError(divisor)) return divisor;
    if (divisor === 0) return createError(FormulaErrorType.DIV_ZERO);
    // Excel MOD result has same sign as divisor (unlike JS % which follows dividend)
    return num - divisor * Math.floor(num / divisor);
  },
};

const FACTDOUBLE: FunctionDefinition = {
  name: 'FACTDOUBLE',
  minArgs: 1,
  maxArgs: 1,
  description: 'Returns the double factorial of a number',
  calculate: (args: FormulaValue[]): FormulaValue => {
    const num = toNumber(args[0]);
    if (isFormulaError(num)) return num;
    const n = Math.trunc(num);
    if (n < 0) return createError(FormulaErrorType.NUM, 'FACTDOUBLE requires a non-negative number');
    if (n > 288) return createError(FormulaErrorType.NUM, 'FACTDOUBLE argument too large (max 288)');
    let result = 1;
    for (let index = n; index > 1; index -= 2) {
      result *= index;
    }
    return result;
  },
};

const FLOOR_MATH: FunctionDefinition = {
  name: 'FLOOR.MATH',
  minArgs: 1,
  maxArgs: 3,
  description: 'Rounds a number down to the nearest integer or nearest multiple',
  calculate: (args: FormulaValue[]): FormulaValue => {
    const number = toNumber(args[0]);
    if (isFormulaError(number)) return number;
    const significanceValue = args[1] === undefined || args[1] === null || args[1] === ''
      ? 1
      : toNumber(args[1]);
    if (isFormulaError(significanceValue)) return significanceValue;
    const significance = Math.abs(significanceValue);
    if (significance === 0) return 0;
    const modeValue = args[2] === undefined || args[2] === null || args[2] === ''
      ? 0
      : toNumber(args[2]);
    if (isFormulaError(modeValue)) return modeValue;

    if (number >= 0) {
      return Math.floor(number / significance) * significance;
    }

    if (modeValue !== 0) {
      return Math.ceil(number / significance) * significance;
    }

    return Math.floor(number / significance) * significance;
  },
};

const GCD: FunctionDefinition = {
  name: 'GCD',
  minArgs: 1,
  maxArgs: Infinity,
  description: 'Returns the greatest common divisor',
  calculate: (args: FormulaValue[]): FormulaValue => {
    let result = 0;
    for (const arg of args) {
      const num = toNumber(arg);
      if (isFormulaError(num)) return num;
      if (num < 0) return createError(FormulaErrorType.NUM, 'GCD requires non-negative numbers');
      result = gcdPair(result, Math.trunc(num));
    }
    if (result > Number.MAX_SAFE_INTEGER) return createError(FormulaErrorType.NUM, 'GCD result too large');
    return result;
  },
};

const INT_FN: FunctionDefinition = {
  name: 'INT',
  minArgs: 1,
  maxArgs: 1,
  description: 'Rounds a number down to the nearest integer',
  calculate: (args: FormulaValue[]): FormulaValue => {
    const num = toNumber(args[0]);
    if (isFormulaError(num)) return num;
    return Math.floor(num);
  },
};

const LCM: FunctionDefinition = {
  name: 'LCM',
  minArgs: 1,
  maxArgs: Infinity,
  description: 'Returns the least common multiple',
  calculate: (args: FormulaValue[]): FormulaValue => {
    let result = 1;
    for (const arg of args) {
      const num = toNumber(arg);
      if (isFormulaError(num)) return num;
      if (num < 0) return createError(FormulaErrorType.NUM, 'LCM requires non-negative numbers');
      result = lcmPair(result, Math.trunc(num));
    }
    if (result > Number.MAX_SAFE_INTEGER) return createError(FormulaErrorType.NUM, 'LCM result too large');
    return result;
  },
};

const LN: FunctionDefinition = {
  name: 'LN',
  minArgs: 1,
  maxArgs: 1,
  description: 'Returns the natural logarithm of a number',
  calculate: (args: FormulaValue[]): FormulaValue => {
    const num = toNumber(args[0]);
    if (isFormulaError(num)) return num;
    if (num <= 0) return createError(FormulaErrorType.NUM, 'LN requires a positive number');
    return Math.log(num);
  },
};

const LOG: FunctionDefinition = {
  name: 'LOG',
  minArgs: 1,
  maxArgs: 2,
  description: 'Returns the logarithm of a number to the base you specify',
  calculate: (args: FormulaValue[]): FormulaValue => {
    const num = toNumber(args[0]);
    if (isFormulaError(num)) return num;
    const base = args[1] === undefined || args[1] === null || args[1] === ''
      ? 10
      : toNumber(args[1]);
    if (isFormulaError(base)) return base;
    if (num <= 0 || base <= 0 || base === 1) {
      return createError(FormulaErrorType.NUM, 'LOG requires positive number and valid base');
    }
    return Math.log(num) / Math.log(base);
  },
};

const LOG10: FunctionDefinition = {
  name: 'LOG10',
  minArgs: 1,
  maxArgs: 1,
  description: 'Returns the base-10 logarithm of a number',
  calculate: (args: FormulaValue[]): FormulaValue => {
    const num = toNumber(args[0]);
    if (isFormulaError(num)) return num;
    if (num <= 0) return createError(FormulaErrorType.NUM, 'LOG10 requires a positive number');
    return Math.log10(num);
  },
};

const MROUND: FunctionDefinition = {
  name: 'MROUND',
  minArgs: 2,
  maxArgs: 2,
  description: 'Returns a number rounded to the desired multiple',
  calculate: (args: FormulaValue[]): FormulaValue => {
    const number = toNumber(args[0]);
    const multiple = toNumber(args[1]);
    if (isFormulaError(number)) return number;
    if (isFormulaError(multiple)) return multiple;
    if (multiple === 0) return 0;
    if (number !== 0 && Math.sign(number) !== Math.sign(multiple)) return createError(FormulaErrorType.NUM, 'MROUND: number and multiple must have the same sign');
    return Math.round(number / multiple) * multiple;
  },
};

const MULTINOMIAL: FunctionDefinition = {
  name: 'MULTINOMIAL',
  minArgs: 1,
  maxArgs: Infinity,
  description: 'Returns the ratio of the factorial of a sum to the product of factorials',
  calculate: (args: FormulaValue[]): FormulaValue => {
    // Use incremental algorithm (avoids factorial overflow like HyperFormula does)
    let n = 0;
    let ans = 1;
    for (const arg of args) {
      const num = toNumber(arg);
      if (isFormulaError(num)) return num;
      const val = Math.trunc(num);
      if (val < 0) return createError(FormulaErrorType.NUM, 'MULTINOMIAL requires non-negative numbers');
      for (let i = 1; i <= val; i++) {
        ans *= (n + i) / i;
      }
      n += val;
    }
    return Math.round(ans);
  },
};

const ODD: FunctionDefinition = {
  name: 'ODD',
  minArgs: 1,
  maxArgs: 1,
  description: 'Rounds a number up to the nearest odd integer',
  calculate: (args: FormulaValue[]): FormulaValue => {
    const num = toNumber(args[0]);
    if (isFormulaError(num)) return num;
    if (num === 0) return 1;
    const rounded = num > 0 ? Math.ceil(num) : Math.floor(num);
    if (Math.abs(rounded % 2) === 1) return rounded;
    return rounded + (num > 0 ? 1 : -1);
  },
};

const PERCENTOF: FunctionDefinition = {
  name: 'PERCENTOF',
  minArgs: 2,
  maxArgs: 2,
  description: 'Returns the percentage of a subset of a given data set',
  calculate: () => createError(FormulaErrorType.VALUE),
  calculateWithRanges: (
    args: ASTNode[],
    expandRange: RangeExpander,
    evaluateNode: NodeEvaluator,
  ): FormulaValue => {
    const sumSeries = (arg: ASTNode): number | FormulaError => {
      const values = arg.type === ASTNodeType.RANGE
        ? expandRange(arg)
        : [evaluateNode(arg)];
      if (isFormulaError(values)) return values;

      let total = 0;
      for (const value of values) {
        if (value === null || value === '') continue;
        const num = toNumber(value);
        if (isFormulaError(num)) return num;
        total += num;
      }
      return total;
    };

    const subsetTotal = sumSeries(args[0]);
    if (isFormulaError(subsetTotal)) return subsetTotal;

    const allTotal = sumSeries(args[1]);
    if (isFormulaError(allTotal)) return allTotal;

    if (allTotal === 0) {
      return createError(FormulaErrorType.DIV_ZERO, 'data_all must not be zero');
    }

    return (subsetTotal / allTotal) * 100;
  },
};

/**
 * PI - Returns the value of PI
 */
const PI: FunctionDefinition = {
  name: 'PI',
  minArgs: 0,
  maxArgs: 0,
  description: 'Returns the value of pi',
  calculate: (): FormulaValue => {
    return Math.PI;
  },
};

/**
 * RAND - Returns a random number between 0 and 1
 */
const RAND: FunctionDefinition = {
  name: 'RAND',
  minArgs: 0,
  maxArgs: 0,
  description: 'Returns a random number between 0 and 1',
  calculate: (): FormulaValue => {
    return Math.random();
  },
};

/**
 * RANDBETWEEN - Returns a random integer between two values
 */
const RANDBETWEEN: FunctionDefinition = {
  name: 'RANDBETWEEN',
  minArgs: 2,
  maxArgs: 2,
  description: 'Returns a random integer between two values',
  calculate: (args: FormulaValue[]): FormulaValue => {
    const bottom = toNumber(args[0]);
    const top = toNumber(args[1]);
    if (isFormulaError(bottom)) return bottom;
    if (isFormulaError(top)) return top;
    
    if (top < bottom) return createError(FormulaErrorType.NUM, 'RANDBETWEEN: bottom must be <= top');
    const min = Math.ceil(bottom);
    const max = Math.floor(top);
    return min + Math.floor(Math.random() * (max - min + 1));
  },
};

const PRODUCT: FunctionDefinition = {
  name: 'PRODUCT',
  minArgs: 1,
  maxArgs: Infinity,
  description: 'Multiplies all the numbers given as arguments',
  calculate: (args: FormulaValue[]): FormulaValue => {
    let product = 1;
    let hasNumericValue = false;

    for (const arg of args) {
      if (isFormulaError(arg)) continue;
      if (arg === null || arg === '' || typeof arg === 'boolean') continue;
      if (typeof arg === 'string') {
        const parsed = Number(arg.trim());
        if (Number.isNaN(parsed)) continue;
        product *= parsed;
        hasNumericValue = true;
        continue;
      }
      if (typeof arg === 'number') {
        product *= arg;
        hasNumericValue = true;
        if (!Number.isFinite(product)) {
          return createError(FormulaErrorType.NUM);
        }
      }
    }

    return hasNumericValue ? product : 0;
  },
};

const QUOTIENT: FunctionDefinition = {
  name: 'QUOTIENT',
  minArgs: 2,
  maxArgs: 2,
  description: 'Returns the integer portion of a division',
  calculate: (args: FormulaValue[]): FormulaValue => {
    const numerator = toNumber(args[0]);
    const denominator = toNumber(args[1]);
    if (isFormulaError(numerator)) return numerator;
    if (isFormulaError(denominator)) return denominator;
    if (denominator === 0) return createError(FormulaErrorType.DIV_ZERO);
    return Math.trunc(numerator / denominator);
  },
};

const RADIANS: FunctionDefinition = {
  name: 'RADIANS',
  minArgs: 1,
  maxArgs: 1,
  description: 'Converts degrees to radians',
  calculate: (args: FormulaValue[]): FormulaValue => {
    const degrees = toNumber(args[0]);
    if (isFormulaError(degrees)) return degrees;
    return degrees * (Math.PI / 180);
  },
};

const RANDARRAY: FunctionDefinition = {
  name: 'RANDARRAY',
  minArgs: 0,
  maxArgs: 5,
  description: 'Returns an array of random numbers',
  calculate: (args: FormulaValue[]): FormulaValue | FormulaMatrix => {
    const rows = args[0] === undefined ? 1 : toPositiveInteger(args[0], 'RANDARRAY', 'rows');
    if (isFormulaError(rows)) return rows;
    const cols = args[1] === undefined ? 1 : toPositiveInteger(args[1], 'RANDARRAY', 'columns');
    if (isFormulaError(cols)) return cols;

    const minimum = args[2] === undefined ? 0 : toNumber(args[2]);
    if (isFormulaError(minimum)) return minimum;
    const maximum = args[3] === undefined ? 1 : toNumber(args[3]);
    if (isFormulaError(maximum)) return maximum;
    const wholeNumbers = args[4] === undefined
      ? false
      : typeof args[4] === 'boolean'
        ? args[4]
        : toNumber(args[4]);
    if (isFormulaError(wholeNumbers)) return wholeNumbers;

    if (maximum < minimum) {
      return createError(FormulaErrorType.VALUE, 'RANDARRAY max must be greater than or equal to min');
    }

    const asWholeNumbers = typeof wholeNumbers === 'boolean' ? wholeNumbers : wholeNumbers !== 0;
    const values = Array.from({ length: rows }, () =>
      Array.from({ length: cols }, () => {
        if (asWholeNumbers) {
          const min = Math.ceil(minimum);
          const max = Math.floor(maximum);
          return Math.floor(Math.random() * (max - min + 1)) + min;
        }
        return minimum + Math.random() * (maximum - minimum);
      }),
    );

    return toMatrixResult(values);
  },
};

const ROMAN: FunctionDefinition = {
  name: 'ROMAN',
  minArgs: 1,
  maxArgs: 2,
  description: 'Converts an Arabic numeral to Roman text',
  calculate: (args: FormulaValue[]): FormulaValue => {
    const numericValue = toNumber(args[0]);
    if (isFormulaError(numericValue)) return numericValue;
    const number = Math.trunc(numericValue);
    if (number < 0 || number > 3999) {
      return createError(FormulaErrorType.NUM, 'ROMAN requires a number from 0 to 3999');
    }
    if (number === 0) return '';
    return romanize(number);
  },
};

const ROUNDDOWN: FunctionDefinition = {
  name: 'ROUNDDOWN',
  minArgs: 2,
  maxArgs: 2,
  description: 'Rounds a number down, toward zero',
  calculate: (args: FormulaValue[]): FormulaValue => {
    const number = toNumber(args[0]);
    const digits = toNumber(args[1]);
    if (isFormulaError(number)) return number;
    if (isFormulaError(digits)) return digits;
    return roundDown(number, Math.trunc(digits));
  },
};

const ROUNDUP: FunctionDefinition = {
  name: 'ROUNDUP',
  minArgs: 2,
  maxArgs: 2,
  description: 'Rounds a number up, away from zero',
  calculate: (args: FormulaValue[]): FormulaValue => {
    const number = toNumber(args[0]);
    const digits = toNumber(args[1]);
    if (isFormulaError(number)) return number;
    if (isFormulaError(digits)) return digits;
    return roundUp(number, Math.trunc(digits));
  },
};

const SEC: FunctionDefinition = {
  name: 'SEC',
  minArgs: 1,
  maxArgs: 1,
  description: 'Returns the secant of an angle',
  calculate: (args: FormulaValue[]): FormulaValue => {
    const angle = toNumber(args[0]);
    if (isFormulaError(angle)) return angle;
    return 1 / Math.cos(angle);
  },
};

const SECH: FunctionDefinition = {
  name: 'SECH',
  minArgs: 1,
  maxArgs: 1,
  description: 'Returns the hyperbolic secant of an angle',
  calculate: (args: FormulaValue[]): FormulaValue => {
    const value = toNumber(args[0]);
    if (isFormulaError(value)) return value;
    return 1 / Math.cosh(value);
  },
};

const SEQUENCE: FunctionDefinition = {
  name: 'SEQUENCE',
  minArgs: 1,
  maxArgs: 4,
  description: 'Generates a list or array of sequential numbers',
  calculate: (args: FormulaValue[]): FormulaValue | FormulaMatrix => {
    const rows = toPositiveInteger(args[0], 'SEQUENCE', 'rows');
    if (isFormulaError(rows)) return rows;
    const cols = args[1] === undefined ? 1 : toPositiveInteger(args[1], 'SEQUENCE', 'columns');
    if (isFormulaError(cols)) return cols;
    const start = args[2] === undefined ? 1 : toNumber(args[2]);
    if (isFormulaError(start)) return start;
    const step = args[3] === undefined ? 1 : toNumber(args[3]);
    if (isFormulaError(step)) return step;

    let current = start;
    const values = Array.from({ length: rows }, () =>
      Array.from({ length: cols }, () => {
        const next = current;
        current += step;
        return next;
      }),
    );

    return toMatrixResult(values);
  },
};

const SIGN: FunctionDefinition = {
  name: 'SIGN',
  minArgs: 1,
  maxArgs: 1,
  description: 'Returns the sign of a number',
  calculate: (args: FormulaValue[]): FormulaValue => {
    const number = toNumber(args[0]);
    if (isFormulaError(number)) return number;
    if (number === 0) return 0;
    return number > 0 ? 1 : -1;
  },
};

const SIN: FunctionDefinition = {
  name: 'SIN',
  minArgs: 1,
  maxArgs: 1,
  description: 'Returns the sine of an angle',
  calculate: (args: FormulaValue[]): FormulaValue => {
    const angle = toNumber(args[0]);
    if (isFormulaError(angle)) return angle;
    return Math.sin(angle);
  },
};

const SINH: FunctionDefinition = {
  name: 'SINH',
  minArgs: 1,
  maxArgs: 1,
  description: 'Returns the hyperbolic sine of a number',
  calculate: (args: FormulaValue[]): FormulaValue => {
    const value = toNumber(args[0]);
    if (isFormulaError(value)) return value;
    const result = Math.sinh(value);
    if (!Number.isFinite(result)) return createError(FormulaErrorType.NUM, 'SINH: result is too large');
    return result;
  },
};

const SQRTPI: FunctionDefinition = {
  name: 'SQRTPI',
  minArgs: 1,
  maxArgs: 1,
  description: 'Returns the square root of a number multiplied by pi',
  calculate: (args: FormulaValue[]): FormulaValue => {
    const value = toNumber(args[0]);
    if (isFormulaError(value)) return value;
    if (value < 0) return createError(FormulaErrorType.NUM, 'SQRTPI requires a non-negative number');
    return Math.sqrt(value * Math.PI);
  },
};

const SUBTOTAL: FunctionDefinition = {
  name: 'SUBTOTAL',
  minArgs: 2,
  maxArgs: Infinity,
  description: 'Returns a subtotal in a list or database',
  calculate: () => createError(FormulaErrorType.VALUE),
  calculateWithRanges: (
    args: ASTNode[],
    expandRange: RangeExpander,
    evaluateNode: NodeEvaluator,
  ): FormulaValue => {
    const functionNumber = toNumber(evaluateNode(args[0]));
    if (isFormulaError(functionNumber)) return functionNumber;

    const values: FormulaValue[] = [];
    for (const arg of args.slice(1)) {
      if (arg.type === ASTNodeType.RANGE) {
        const expanded = expandRange(arg);
        if (isFormulaError(expanded)) return expanded;
        values.push(...expanded);
      } else {
        const value = evaluateNode(arg);
        if (isFormulaError(value)) return value;
        values.push(value);
      }
    }

    const normalizedFunctionNumber = functionNumber >= 100 ? functionNumber - 100 : functionNumber;
    const numericValues: number[] = [];
    let nonBlankCount = 0;
    for (const value of values) {
      if (value !== null && value !== '') nonBlankCount += 1;
      if (value === null || value === '' || typeof value === 'boolean') continue;
      const numericValue = toNumber(value);
      if (!isFormulaError(numericValue)) numericValues.push(numericValue);
    }

    const sum = numericValues.reduce((total, value) => total + value, 0);
    const average = numericValues.length === 0
      ? createError(FormulaErrorType.DIV_ZERO, 'No numeric values')
      : sum / numericValues.length;
    const product = numericValues.reduce((total, value) => total * value, 1);
    const mean = numericValues.length === 0 ? 0 : sum / numericValues.length;
    const variancePopulation = numericValues.length === 0
      ? createError(FormulaErrorType.DIV_ZERO, 'No numeric values')
      : numericValues.reduce((total, value) => total + (value - mean) ** 2, 0) / numericValues.length;
    const varianceSample = numericValues.length <= 1
      ? createError(FormulaErrorType.DIV_ZERO, 'At least two numeric values are required')
      : numericValues.reduce((total, value) => total + (value - mean) ** 2, 0) / (numericValues.length - 1);

    switch (normalizedFunctionNumber) {
      case 1:
        return average;
      case 2:
        return numericValues.length;
      case 3:
        return nonBlankCount;
      case 4:
        return numericValues.length === 0 ? 0 : Math.max(...numericValues);
      case 5:
        return numericValues.length === 0 ? 0 : Math.min(...numericValues);
      case 6:
        return numericValues.length === 0 ? 0 : product;
      case 7:
        return isFormulaError(varianceSample) ? varianceSample : Math.sqrt(varianceSample);
      case 8:
        return isFormulaError(variancePopulation) ? variancePopulation : Math.sqrt(variancePopulation);
      case 9:
        return sum;
      case 10:
        return varianceSample;
      case 11:
        return variancePopulation;
      default:
        return createError(FormulaErrorType.VALUE, 'Unsupported SUBTOTAL function number');
    }
  },
};

const TAN: FunctionDefinition = {
  name: 'TAN',
  minArgs: 1,
  maxArgs: 1,
  description: 'Returns the tangent of an angle',
  calculate: (args: FormulaValue[]): FormulaValue => {
    const angle = toNumber(args[0]);
    if (isFormulaError(angle)) return angle;
    return Math.tan(angle);
  },
};

const TANH: FunctionDefinition = {
  name: 'TANH',
  minArgs: 1,
  maxArgs: 1,
  description: 'Returns the hyperbolic tangent of a number',
  calculate: (args: FormulaValue[]): FormulaValue => {
    const value = toNumber(args[0]);
    if (isFormulaError(value)) return value;
    return Math.tanh(value);
  },
};

const TRUNC: FunctionDefinition = {
  name: 'TRUNC',
  minArgs: 1,
  maxArgs: 2,
  description: 'Truncates a number to an integer or a specified number of digits',
  calculate: (args: FormulaValue[]): FormulaValue => {
    const value = toNumber(args[0]);
    if (isFormulaError(value)) return value;
    const digits = args[1] === undefined ? 0 : toNumber(args[1]);
    if (isFormulaError(digits)) return digits;
    const truncatedDigits = Math.trunc(digits);

    if (truncatedDigits >= 0) {
      const factor = Math.pow(10, truncatedDigits);
      return Math.trunc(value * factor) / factor;
    }

    const factor = Math.pow(10, -truncatedDigits);
    return Math.trunc(value / factor) * factor;
  },
};

const ASIN: FunctionDefinition = {
  name: 'ASIN',
  minArgs: 1,
  maxArgs: 1,
  description: 'Returns the arcsine of a number',
  calculate: (args: FormulaValue[]): FormulaValue => {
    const value = toNumber(args[0]);
    if (isFormulaError(value)) return value;
    if (value < -1 || value > 1) return createError(FormulaErrorType.NUM, 'ASIN requires a number between -1 and 1');
    return Math.asin(value);
  },
};

const ASINH: FunctionDefinition = {
  name: 'ASINH',
  minArgs: 1,
  maxArgs: 1,
  description: 'Returns the inverse hyperbolic sine of a number',
  calculate: (args: FormulaValue[]): FormulaValue => {
    const value = toNumber(args[0]);
    if (isFormulaError(value)) return value;
    return Math.asinh(value);
  },
};

const ATAN: FunctionDefinition = {
  name: 'ATAN',
  minArgs: 1,
  maxArgs: 1,
  description: 'Returns the arctangent of a number',
  calculate: (args: FormulaValue[]): FormulaValue => {
    const value = toNumber(args[0]);
    if (isFormulaError(value)) return value;
    return Math.atan(value);
  },
};

const ATAN2: FunctionDefinition = {
  name: 'ATAN2',
  minArgs: 2,
  maxArgs: 2,
  description: 'Returns the arctangent from x- and y-coordinates',
  calculate: (args: FormulaValue[]): FormulaValue => {
    const x = toNumber(args[0]);
    const y = toNumber(args[1]);
    if (isFormulaError(x)) return x;
    if (isFormulaError(y)) return y;
    if (x === 0 && y === 0) return createError(FormulaErrorType.DIV_ZERO, 'ATAN2 is undefined at (0, 0)');
    return Math.atan2(y, x);
  },
};

const ATANH: FunctionDefinition = {
  name: 'ATANH',
  minArgs: 1,
  maxArgs: 1,
  description: 'Returns the inverse hyperbolic tangent of a number',
  calculate: (args: FormulaValue[]): FormulaValue => {
    const value = toNumber(args[0]);
    if (isFormulaError(value)) return value;
    if (value <= -1 || value >= 1) {
      return createError(FormulaErrorType.NUM, 'ATANH requires a number between -1 and 1');
    }
    return Math.atanh(value);
  },
};

const BITAND: FunctionDefinition = {
  name: 'BITAND',
  minArgs: 2,
  maxArgs: 2,
  description: 'Returns a bitwise AND of two numbers',
  calculate: (args: FormulaValue[]): FormulaValue => {
    const left = toTruncatedInteger(args[0]);
    const right = toTruncatedInteger(args[1]);
    if (isFormulaError(left)) return left;
    if (isFormulaError(right)) return right;
    if (left < 0 || right < 0 || left > 281474976710655 || right > 281474976710655) {
      return createError(FormulaErrorType.NUM, 'BITAND requires non-negative integers no greater than 2^48-1');
    }
    return Number(BigInt(left) & BigInt(right));
  },
};

const BITOR: FunctionDefinition = {
  name: 'BITOR',
  minArgs: 2,
  maxArgs: 2,
  description: 'Returns a bitwise OR of two numbers',
  calculate: (args: FormulaValue[]): FormulaValue => {
    const left = toTruncatedInteger(args[0]);
    const right = toTruncatedInteger(args[1]);
    if (isFormulaError(left)) return left;
    if (isFormulaError(right)) return right;
    if (left < 0 || right < 0 || left > 281474976710655 || right > 281474976710655) {
      return createError(FormulaErrorType.NUM, 'BITOR requires non-negative integers no greater than 2^48-1');
    }
    return Number(BigInt(left) | BigInt(right));
  },
};

const BITXOR: FunctionDefinition = {
  name: 'BITXOR',
  minArgs: 2,
  maxArgs: 2,
  description: 'Returns a bitwise XOR of two numbers',
  calculate: (args: FormulaValue[]): FormulaValue => {
    const left = toTruncatedInteger(args[0]);
    const right = toTruncatedInteger(args[1]);
    if (isFormulaError(left)) return left;
    if (isFormulaError(right)) return right;
    if (left < 0 || right < 0 || left > 281474976710655 || right > 281474976710655) {
      return createError(FormulaErrorType.NUM, 'BITXOR requires non-negative integers no greater than 2^48-1');
    }
    return Number(BigInt(left) ^ BigInt(right));
  },
};

const BITLSHIFT: FunctionDefinition = {
  name: 'BITLSHIFT',
  minArgs: 2,
  maxArgs: 2,
  description: 'Returns a number shifted left by the specified number of bits',
  calculate: (args: FormulaValue[]): FormulaValue => {
    const number = toTruncatedInteger(args[0]);
    const shiftAmount = toTruncatedInteger(args[1]);
    if (isFormulaError(number)) return number;
    if (isFormulaError(shiftAmount)) return shiftAmount;
    if (number < 0 || number > 281474976710655) {
      return createError(FormulaErrorType.NUM, 'BITLSHIFT requires a non-negative integer no greater than 2^48-1');
    }
    if (shiftAmount < -53 || shiftAmount > 53) {
      return createError(FormulaErrorType.NUM, 'BITLSHIFT shift amount must be between -53 and 53');
    }
    if (shiftAmount < 0) {
      return Number(BigInt(number) >> BigInt(-shiftAmount));
    }
    return Number(BigInt(number) << BigInt(shiftAmount));
  },
};

const BITRSHIFT: FunctionDefinition = {
  name: 'BITRSHIFT',
  minArgs: 2,
  maxArgs: 2,
  description: 'Returns a number shifted right by the specified number of bits',
  calculate: (args: FormulaValue[]): FormulaValue => {
    const number = toTruncatedInteger(args[0]);
    const shiftAmount = toTruncatedInteger(args[1]);
    if (isFormulaError(number)) return number;
    if (isFormulaError(shiftAmount)) return shiftAmount;
    if (number < 0 || number > 281474976710655) {
      return createError(FormulaErrorType.NUM, 'BITRSHIFT requires a non-negative integer no greater than 2^48-1');
    }
    if (shiftAmount < -53 || shiftAmount > 53) {
      return createError(FormulaErrorType.NUM, 'BITRSHIFT shift amount must be between -53 and 53');
    }
    if (shiftAmount < 0) {
      return Number(BigInt(number) << BigInt(-shiftAmount));
    }
    return Number(BigInt(number) >> BigInt(shiftAmount));
  },
};

const IMPOWER: FunctionDefinition = {
  name: 'IMPOWER',
  minArgs: 2,
  maxArgs: 2,
  description: 'Returns a complex number raised to an integer power',
  calculate: (args: FormulaValue[]): FormulaValue => {
    const complex = parseComplexNumber(args[0]);
    if (isFormulaError(complex)) return complex;
    const exponent = toNumber(args[1]);
    if (isFormulaError(exponent)) return exponent;
    const result = complexPower(complex, exponent);
    if (isFormulaError(result)) return result;
    return formatComplexNumber(result.real, result.imag);
  },
};

const IMPRODUCT: FunctionDefinition = {
  name: 'IMPRODUCT',
  minArgs: 1,
  maxArgs: Infinity,
  description: 'Returns the product of complex numbers',
  calculate: (args: FormulaValue[]): FormulaValue => {
    let result: ComplexNumber = { real: 1, imag: 0 };
    for (const arg of args) {
      const complex = parseComplexNumber(arg);
      if (isFormulaError(complex)) return complex;
      result = complexMultiply(result, complex);
    }
    return formatComplexNumber(result.real, result.imag);
  },
};

const IMSEC: FunctionDefinition = {
  name: 'IMSEC',
  minArgs: 1,
  maxArgs: 1,
  description: 'Returns the secant of a complex number',
  calculate: (args: FormulaValue[]): FormulaValue => {
    const complex = parseComplexNumber(args[0]);
    if (isFormulaError(complex)) return complex;
    const cosine = complexCos(complex);
    const result = complexDivide({ real: 1, imag: 0 }, cosine);
    if (isFormulaError(result)) return result;
    return formatComplexNumber(result.real, result.imag);
  },
};

const IMSECH: FunctionDefinition = {
  name: 'IMSECH',
  minArgs: 1,
  maxArgs: 1,
  description: 'Returns the hyperbolic secant of a complex number',
  calculate: (args: FormulaValue[]): FormulaValue => {
    const complex = parseComplexNumber(args[0]);
    if (isFormulaError(complex)) return complex;
    const hyperbolicCosine = complexCosh(complex);
    const result = complexDivide({ real: 1, imag: 0 }, hyperbolicCosine);
    if (isFormulaError(result)) return result;
    return formatComplexNumber(result.real, result.imag);
  },
};

const IMSIN: FunctionDefinition = {
  name: 'IMSIN',
  minArgs: 1,
  maxArgs: 1,
  description: 'Returns the sine of a complex number',
  calculate: (args: FormulaValue[]): FormulaValue => {
    const complex = parseComplexNumber(args[0]);
    if (isFormulaError(complex)) return complex;
    const result = complexSin(complex);
    return formatComplexNumber(result.real, result.imag);
  },
};

const IMSINH: FunctionDefinition = {
  name: 'IMSINH',
  minArgs: 1,
  maxArgs: 1,
  description: 'Returns the hyperbolic sine of a complex number',
  calculate: (args: FormulaValue[]): FormulaValue => {
    const complex = parseComplexNumber(args[0]);
    if (isFormulaError(complex)) return complex;
    const result = complexSinh(complex);
    return formatComplexNumber(result.real, result.imag);
  },
};

const IMSQRT: FunctionDefinition = {
  name: 'IMSQRT',
  minArgs: 1,
  maxArgs: 1,
  description: 'Returns the square root of a complex number',
  calculate: (args: FormulaValue[]): FormulaValue => {
    const complex = parseComplexNumber(args[0]);
    if (isFormulaError(complex)) return complex;
    const result = complexSqrt(complex);
    return formatComplexNumber(result.real, result.imag);
  },
};

const IMTAN: FunctionDefinition = {
  name: 'IMTAN',
  minArgs: 1,
  maxArgs: 1,
  description: 'Returns the tangent of a complex number',
  calculate: (args: FormulaValue[]): FormulaValue => {
    const complex = parseComplexNumber(args[0]);
    if (isFormulaError(complex)) return complex;
    const numerator = complexSin(complex);
    const denominator = complexCos(complex);
    const result = complexDivide(numerator, denominator);
    if (isFormulaError(result)) return result;
    return formatComplexNumber(result.real, result.imag);
  },
};

// ============================================
// Helper: resolve an AST arg to a flat numeric array
// ============================================

function resolveToNumericArray(
  arg: ASTNode,
  expandRange: RangeExpander,
  evaluateNode: NodeEvaluator,
): number[] | FormulaError {
  if (arg.type === ASTNodeType.RANGE) {
    const values = expandRange(arg);
    if (isFormulaError(values)) return values;
    const nums: number[] = [];
    for (const v of values) {
      const n = toNumber(v);
      if (isFormulaError(n)) return n;
      nums.push(n);
    }
    return nums;
  }
  // Binary ops / function calls may return a matrix (e.g. (A1:A5>25)*B1:B5)
  const val = evaluateNode(arg) as FormulaValue | FormulaMatrix;
  if (isFormulaMatrix(val)) {
    const nums: number[] = [];
    for (const v of val.values.flat()) {
      const n = toNumber(v);
      if (isFormulaError(n)) return n;
      nums.push(n);
    }
    return nums;
  }
  const n = toNumber(val);
  if (isFormulaError(n)) return n;
  return [n];
}

/**
 * Like resolveToNumericArray but treats non-numeric text as 0 instead of error,
 * and treats boolean values as 0 (without --) to match Excel SUMPRODUCT behavior.
 * Actual errors (e.g. #DIV/0!) are still propagated.
 */
function resolveToNumericArrayForSumProduct(
  arg: ASTNode,
  expandRange: RangeExpander,
  evaluateNode: NodeEvaluator,
): number[] | FormulaError {
  const toNum = (v: FormulaValue): number | FormulaError => {
    if (isFormulaError(v)) return v;
    if (typeof v === 'string') return 0;
    if (typeof v === 'boolean') return 0;
    return toNumber(v);
  };

  if (arg.type === ASTNodeType.RANGE) {
    const values = expandRange(arg);
    if (isFormulaError(values)) return values;
    const nums: number[] = [];
    for (const v of values) {
      const n = toNum(v);
      if (isFormulaError(n)) return n;
      nums.push(n);
    }
    return nums;
  }
  const val = evaluateNode(arg) as FormulaValue | FormulaMatrix;
  if (isFormulaMatrix(val)) {
    const nums: number[] = [];
    for (const v of val.values.flat()) {
      const n = toNum(v);
      if (isFormulaError(n)) return n;
      nums.push(n);
    }
    return nums;
  }
  const n = toNum(val);
  if (isFormulaError(n)) return n;
  return [n];
}

/**
 * Convert an Excel wildcard pattern to a RegExp.
 * Excel wildcards: * = any sequence, ? = any single char, ~ escapes next char.
 */
function wildcardToRegExp(pattern: string): RegExp {
  let regStr = '';
  for (let i = 0; i < pattern.length; i++) {
    const c = pattern[i];
    if (c === '~' && i + 1 < pattern.length) {
      // ~ escapes the next character
      regStr += pattern[i + 1].replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      i++;
    } else if (c === '*') {
      regStr += '.*';
    } else if (c === '?') {
      regStr += '.';
    } else {
      regStr += c.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    }
  }
  return new RegExp(`^${regStr}$`, 'i');
}

function hasWildcard(pattern: string): boolean {
  for (let i = 0; i < pattern.length; i++) {
    if (pattern[i] === '~') { i++; continue; } // skip escaped chars
    if (pattern[i] === '*' || pattern[i] === '?') return true;
  }
  return false;
}

/**
 * Parse a criteria string like ">5", "<=10", "<>hello", "apples", "*apple*"
 * Returns a predicate function that tests a FormulaValue
 */
function parseCriteria(criteria: FormulaValue): (value: FormulaValue) => boolean {
  if (typeof criteria === 'number') {
    return (v) => {
      const n = toNumber(v);
      return !isFormulaError(n) && n === criteria;
    };
  }
  if (typeof criteria === 'boolean') {
    return (v) => v === criteria;
  }
  if (typeof criteria !== 'string') {
    return () => false;
  }

  // Extract comparison operator prefix
  let op = '';
  let rest = criteria;
  if (criteria.startsWith('>=')) { op = '>='; rest = criteria.slice(2); }
  else if (criteria.startsWith('<=')) { op = '<='; rest = criteria.slice(2); }
  else if (criteria.startsWith('<>')) { op = '<>'; rest = criteria.slice(2); }
  else if (criteria.startsWith('>')) { op = '>'; rest = criteria.slice(1); }
  else if (criteria.startsWith('<')) { op = '<'; rest = criteria.slice(1); }
  else if (criteria.startsWith('=')) { op = '='; rest = criteria.slice(1); }

  // Use Number() (not parseFloat) so strings like "0-30" or "12abc" are NOT
  // misclassified as numeric — parseFloat truncates at the first non-numeric
  // char ("0-30" → 0), but Number() requires the full string to parse.
  const numericTarget = Number(rest);
  const isNumericTarget = !isNaN(numericTarget) && rest.trim() !== '';

  if (op === '' || op === '=') {
    // Wildcard match (only for plain string criteria, not with operator)
    if (op === '' && hasWildcard(rest)) {
      const regexp = wildcardToRegExp(rest);
      return (v) => {
        if (v === null || v === '') return false;
        return regexp.test(String(v));
      };
    }
    // Numeric exact match
    if (isNumericTarget) {
      return (v) => {
        const n = toNumber(v);
        return !isFormulaError(n) && n === numericTarget;
      };
    }
    // String exact match (case-insensitive)
    const target = rest.toLowerCase();
    return (v) => {
      if (v === null || v === '') return target === '';
      return String(v).toLowerCase() === target;
    };
  }

  // Comparison operators
  if (!isNumericTarget) {
    const target = rest.toLowerCase();
    return (v) => {
      const s = v === null ? '' : String(v).toLowerCase();
      switch (op) {
        case '>': return s > target;
        case '<': return s < target;
        case '>=': return s >= target;
        case '<=': return s <= target;
        case '<>': return s !== target;
        default: return false;
      }
    };
  }

  return (v) => {
    const n = toNumber(v);
    if (isFormulaError(n)) return false;
    switch (op) {
      case '>': return n > numericTarget;
      case '<': return n < numericTarget;
      case '>=': return n >= numericTarget;
      case '<=': return n <= numericTarget;
      case '<>': return n !== numericTarget;
      default: return false;
    }
  };
}

// ============================================
// SUMSQ - Sum of squares
// ============================================

const SUMSQ: FunctionDefinition = {
  name: 'SUMSQ',
  minArgs: 1,
  maxArgs: Infinity,
  description: 'Returns the sum of the squares of the arguments',
  calculate: (args: FormulaValue[]): FormulaValue => {
    let sum = 0;
    for (const arg of args) {
      if (isFormulaError(arg)) continue;
      if (arg === null || arg === '' || typeof arg === 'boolean') continue;
      const n = toNumber(arg);
      if (isFormulaError(n)) continue;
      sum += n * n;
    }
    return sum;
  },
};

// ============================================
// SUMPRODUCT - Sum of products of corresponding arrays
// ============================================

const SUMPRODUCT: FunctionDefinition = {
  name: 'SUMPRODUCT',
  minArgs: 1,
  maxArgs: Infinity,
  description: 'Returns the sum of the products of corresponding ranges or arrays',
  calculate: () => createError(FormulaErrorType.VALUE),
  calculateWithRanges: (
    args: ASTNode[],
    expandRange: RangeExpander,
    evaluateNode: NodeEvaluator,
  ): FormulaValue => {
    // Resolve each arg to a numeric array, treating text/booleans as 0 (Excel behavior)
    const arrays: number[][] = [];
    for (const arg of args) {
      const arr = resolveToNumericArrayForSumProduct(arg, expandRange, evaluateNode);
      if (isFormulaError(arr)) return arr;
      arrays.push(arr);
    }

    if (arrays.length === 0) return 0;

    // All arrays must be the same length
    const len = arrays[0].length;
    for (let i = 1; i < arrays.length; i++) {
      if (arrays[i].length !== len) {
        return createError(FormulaErrorType.VALUE, 'SUMPRODUCT arrays must be the same size');
      }
    }

    let sum = 0;
    for (let i = 0; i < len; i++) {
      let product = 1;
      for (const arr of arrays) {
        product *= arr[i];
      }
      sum += product;
    }
    return sum;
  },
};

// ============================================
// SUMIF - Conditional sum
// ============================================

const SUMIF: FunctionDefinition = {
  name: 'SUMIF',
  minArgs: 2,
  maxArgs: 3,
  description: 'Adds the cells specified by a given condition or criteria',
  calculate: () => createError(FormulaErrorType.VALUE),
  calculateWithRanges: (
    args: ASTNode[],
    expandRange: RangeExpander,
    evaluateNode: NodeEvaluator,
  ): FormulaValue => {
    // args: range, criteria, [sum_range]
    // Resolve criteria range
    const rangeArg = args[0];
    const rangeValues = rangeArg.type === ASTNodeType.RANGE
      ? expandRange(rangeArg) : [evaluateNode(rangeArg)];
    if (isFormulaError(rangeValues)) return rangeValues;

    // Evaluate criteria
    const criteriaVal = evaluateNode(args[1]);
    if (isFormulaError(criteriaVal)) return criteriaVal;
    const test = parseCriteria(criteriaVal);

    // Resolve sum_range (defaults to range if not provided)
    let sumValues: FormulaValue[] | FormulaError;
    if (args.length >= 3) {
      const sumArg = args[2];
      sumValues = sumArg.type === ASTNodeType.RANGE
        ? expandRange(sumArg) : [evaluateNode(sumArg)];
    } else {
      sumValues = rangeValues;
    }
    if (isFormulaError(sumValues)) return sumValues;

    let sum = 0;
    const len = Math.min(rangeValues.length, sumValues.length);
    for (let i = 0; i < len; i++) {
      if (test(rangeValues[i])) {
        const val = sumValues[i];
        if (isFormulaError(val)) return val;
        const n = toNumber(val);
        if (isFormulaError(n)) {
          // Text cells in sum_range are skipped (Excel behavior)
          if (typeof val === 'string') continue;
          return n;
        }
        sum += n;
      }
    }
    return sum;
  },
};

// ============================================
// SUMIFS - Conditional sum with multiple criteria
// ============================================

const SUMIFS: FunctionDefinition = {
  name: 'SUMIFS',
  minArgs: 3,
  maxArgs: Infinity,
  description: 'Adds the cells specified by a given set of conditions or criteria',
  calculate: () => createError(FormulaErrorType.VALUE),
  calculateWithRanges: (
    args: ASTNode[],
    expandRange: RangeExpander,
    evaluateNode: NodeEvaluator,
  ): FormulaValue => {
    // args: sum_range, criteria_range1, criteria1, [criteria_range2, criteria2, ...]
    if ((args.length - 1) % 2 !== 0) {
      return createError(FormulaErrorType.VALUE, 'SUMIFS requires pairs of criteria_range and criteria');
    }

    // Helper to get range dimensions
    const getDims = (node: ASTNode): { rows: number; cols: number } => {
      if (node.type !== ASTNodeType.RANGE) return { rows: 1, cols: 1 };
      const range = node as RangeNode;
      const startRow = Math.min(range.start.row, range.end.row);
      const endRow = Math.max(range.start.row, range.end.row);
      const startCol = Math.min(
        columnLetterToIndex(range.start.column),
        columnLetterToIndex(range.end.column),
      );
      const endCol = Math.max(
        columnLetterToIndex(range.start.column),
        columnLetterToIndex(range.end.column),
      );
      return { rows: endRow - startRow + 1, cols: endCol - startCol + 1 };
    };

    // Resolve sum range
    const sumArg = args[0];
    const sumDims = getDims(sumArg);
    const sumValues = sumArg.type === ASTNodeType.RANGE
      ? expandRange(sumArg) : [evaluateNode(sumArg)];
    if (isFormulaError(sumValues)) return sumValues;

    // Build criteria tests
    const criteriaCount = (args.length - 1) / 2;
    const criteriaRanges: FormulaValue[][] = [];
    const criteriaTests: ((value: FormulaValue) => boolean)[] = [];

    for (let c = 0; c < criteriaCount; c++) {
      const rangeArg = args[1 + c * 2];

      // Validate that criteria_range has same dimensions as sum_range
      const critDims = getDims(rangeArg);
      if (critDims.rows !== sumDims.rows || critDims.cols !== sumDims.cols) {
        return createError(FormulaErrorType.VALUE, 'All ranges must have the same dimensions');
      }

      const rangeVals = rangeArg.type === ASTNodeType.RANGE
        ? expandRange(rangeArg) : [evaluateNode(rangeArg)];
      if (isFormulaError(rangeVals)) return rangeVals;
      criteriaRanges.push(rangeVals);

      const criteriaVal = evaluateNode(args[2 + c * 2]);
      if (isFormulaError(criteriaVal)) return criteriaVal;
      criteriaTests.push(parseCriteria(criteriaVal));
    }

    let sum = 0;
    for (let i = 0; i < sumValues.length; i++) {
      let allMatch = true;
      for (let c = 0; c < criteriaCount; c++) {
        if (i >= criteriaRanges[c].length || !criteriaTests[c](criteriaRanges[c][i])) {
          allMatch = false;
          break;
        }
      }
      if (allMatch) {
        const val = sumValues[i];
        if (isFormulaError(val)) return val;
        const n = toNumber(val);
        if (isFormulaError(n)) {
          if (typeof val === 'string') continue;
          return n;
        }
        sum += n;
      }
    }
    return sum;
  },
};

// ============================================
// SUMX2MY2 - Sum of x² - y² for corresponding elements
// ============================================

const SUMX2MY2: FunctionDefinition = {
  name: 'SUMX2MY2',
  minArgs: 2,
  maxArgs: 2,
  description: 'Returns the sum of the difference of squares of corresponding values in two arrays',
  calculate: () => createError(FormulaErrorType.VALUE),
  calculateWithRanges: (
    args: ASTNode[],
    expandRange: RangeExpander,
    evaluateNode: NodeEvaluator,
  ): FormulaValue => {
    const xArr = resolveToNumericArray(args[0], expandRange, evaluateNode);
    if (isFormulaError(xArr)) return xArr;
    const yArr = resolveToNumericArray(args[1], expandRange, evaluateNode);
    if (isFormulaError(yArr)) return yArr;

    if (xArr.length !== yArr.length) {
      return createError(FormulaErrorType.VALUE, 'Arrays must be the same size');
    }

    let sum = 0;
    for (let i = 0; i < xArr.length; i++) {
      sum += xArr[i] * xArr[i] - yArr[i] * yArr[i];
    }
    return sum;
  },
};

// ============================================
// SUMX2PY2 - Sum of x² + y² for corresponding elements
// ============================================

const SUMX2PY2: FunctionDefinition = {
  name: 'SUMX2PY2',
  minArgs: 2,
  maxArgs: 2,
  description: 'Returns the sum of the sum of squares of corresponding values in two arrays',
  calculate: () => createError(FormulaErrorType.VALUE),
  calculateWithRanges: (
    args: ASTNode[],
    expandRange: RangeExpander,
    evaluateNode: NodeEvaluator,
  ): FormulaValue => {
    const xArr = resolveToNumericArray(args[0], expandRange, evaluateNode);
    if (isFormulaError(xArr)) return xArr;
    const yArr = resolveToNumericArray(args[1], expandRange, evaluateNode);
    if (isFormulaError(yArr)) return yArr;

    if (xArr.length !== yArr.length) {
      return createError(FormulaErrorType.VALUE, 'Arrays must be the same size');
    }

    let sum = 0;
    for (let i = 0; i < xArr.length; i++) {
      sum += xArr[i] * xArr[i] + yArr[i] * yArr[i];
    }
    return sum;
  },
};

// ============================================
// SUMXMY2 - Sum of (x - y)² for corresponding elements
// ============================================

const SUMXMY2: FunctionDefinition = {
  name: 'SUMXMY2',
  minArgs: 2,
  maxArgs: 2,
  description: 'Returns the sum of squares of differences of corresponding values in two arrays',
  calculate: () => createError(FormulaErrorType.VALUE),
  calculateWithRanges: (
    args: ASTNode[],
    expandRange: RangeExpander,
    evaluateNode: NodeEvaluator,
  ): FormulaValue => {
    const xArr = resolveToNumericArray(args[0], expandRange, evaluateNode);
    if (isFormulaError(xArr)) return xArr;
    const yArr = resolveToNumericArray(args[1], expandRange, evaluateNode);
    if (isFormulaError(yArr)) return yArr;

    if (xArr.length !== yArr.length) {
      return createError(FormulaErrorType.VALUE, 'Arrays must be the same size');
    }

    let sum = 0;
    for (let i = 0; i < xArr.length; i++) {
      const diff = xArr[i] - yArr[i];
      sum += diff * diff;
    }
    return sum;
  },
};

// ============================================
// IMSUM - Sum of complex numbers
// ============================================

const IMSUM: FunctionDefinition = {
  name: 'IMSUM',
  minArgs: 1,
  maxArgs: Infinity,
  description: 'Returns the sum of complex numbers',
  calculate: (args: FormulaValue[]): FormulaValue => {
    let real = 0;
    let imag = 0;

    for (const arg of args) {
      const complex = parseComplexNumber(arg);
      if (isFormulaError(complex)) return complex;
      real += complex.real;
      imag += complex.imag;
    }

    return formatComplexNumber(real, imag);
  },
};

// ============================================
// SERIESSUM - Power series sum
// ============================================

const SERIESSUM: FunctionDefinition = {
  name: 'SERIESSUM',
  minArgs: 4,
  maxArgs: Infinity,
  description: 'Returns the sum of a power series based on a formula',
  calculate: (args: FormulaValue[]): FormulaValue => {
    const x = toNumber(args[0]);
    const n = toNumber(args[1]);
    const m = toNumber(args[2]);
    if (isFormulaError(x)) return x;
    if (isFormulaError(n)) return n;
    if (isFormulaError(m)) return m;

    let sum = 0;
    let termIndex = 0;
    for (let i = 3; i < args.length; i++) {
      const coefficient = toNumber(args[i]);
      if (isFormulaError(coefficient)) return coefficient;
      sum += coefficient * Math.pow(x, n + termIndex * m);
      termIndex += 1;
    }

    return sum;
  },
  calculateWithRanges: (
    args: ASTNode[],
    expandRange: RangeExpander,
    evaluateNode: NodeEvaluator,
  ): FormulaValue => {
    const xVal = evaluateNode(args[0]);
    const nVal = evaluateNode(args[1]);
    const mVal = evaluateNode(args[2]);
    const x = toNumber(xVal);
    const n = toNumber(nVal);
    const m = toNumber(mVal);
    if (isFormulaError(x)) return x;
    if (isFormulaError(n)) return n;
    if (isFormulaError(m)) return m;

    // Collect all coefficients from remaining args (may include ranges)
    const coefficients: number[] = [];
    for (let i = 3; i < args.length; i++) {
      const arg = args[i];
      if (arg.type === ASTNodeType.RANGE) {
        const values = expandRange(arg);
        if (isFormulaError(values)) return values;
        for (const v of values) {
          const c = toNumber(v);
          if (isFormulaError(c)) return c;
          coefficients.push(c);
        }
      } else {
        const v = evaluateNode(arg);
        if (isFormulaMatrix(v)) {
          for (const val of v.values.flat()) {
            const c = toNumber(val);
            if (isFormulaError(c)) return c;
            coefficients.push(c);
          }
        } else {
          const c = toNumber(v as FormulaValue);
          if (isFormulaError(c)) return c;
          coefficients.push(c);
        }
      }
    }

    let sum = 0;
    for (let i = 0; i < coefficients.length; i++) {
      sum += coefficients[i] * Math.pow(x, n + i * m);
    }
    return sum;
  },
};

const ISO_CEILING: FunctionDefinition = {
  name: 'ISO.CEILING',
  minArgs: 1,
  maxArgs: 2,
  description: 'Rounds a number up to the nearest integer or multiple of significance, toward positive infinity',
  calculate: (args: FormulaValue[]): FormulaValue => {
    const num = toNumber(args[0]);
    if (isFormulaError(num)) return num;
    if (num === 0) return 0;
    const sig = args[1] === undefined || args[1] === null || args[1] === '' ? 1 : toNumber(args[1]);
    if (isFormulaError(sig)) return sig;
    if (sig === 0) return 0;
    const significance = Math.abs(sig);
    // ISO.CEILING always rounds toward positive infinity regardless of sign
    return Math.ceil(num / significance) * significance;
  },
};

const CEILING_PRECISE: FunctionDefinition = {
  name: 'CEILING.PRECISE',
  minArgs: 1,
  maxArgs: 2,
  description: 'Rounds a number up to the nearest integer or multiple of significance, regardless of sign',
  calculate: (args: FormulaValue[]): FormulaValue => {
    const num = toNumber(args[0]);
    if (isFormulaError(num)) return num;
    if (num === 0) return 0;
    const sig = args[1] === undefined || args[1] === null || args[1] === '' ? 1 : toNumber(args[1]);
    if (isFormulaError(sig)) return sig;
    if (sig === 0) return 0;
    const significance = Math.abs(sig);
    return Math.ceil(num / significance) * significance;
  },
};

const FLOOR_PRECISE: FunctionDefinition = {
  name: 'FLOOR.PRECISE',
  minArgs: 1,
  maxArgs: 2,
  description: 'Rounds a number down to the nearest integer or multiple of significance, regardless of sign',
  calculate: (args: FormulaValue[]): FormulaValue => {
    const num = toNumber(args[0]);
    if (isFormulaError(num)) return num;
    if (num === 0) return 0;
    const sig = args[1] === undefined || args[1] === null || args[1] === '' ? 1 : toNumber(args[1]);
    if (isFormulaError(sig)) return sig;
    if (sig === 0) return 0;
    const significance = Math.abs(sig);
    return Math.floor(num / significance) * significance;
  },
};

// Export all math functions
export const mathFunctions: FunctionDefinition[] = [
  SUM,
  AVERAGE,
  MIN,
  MAX,
  COUNT,
  COUNTA,
  ABS,
  ACOS,
  ACOSH,
  ACOT,
  ACOTH,
  AGGREGATE,
  ARABIC,
  BASE,
  CEILING_MATH,
  COMBIN,
  COMBINA,
  COS,
  COSH,
  COT,
  COTH,
  CSC,
  CSCH,
  DECIMAL,
  DEGREES,
  EVEN,
  EXP,
  FACT,
  SQRT,
  POWER,
  ROUND,
  FLOOR,
  CEILING,
  FACTDOUBLE,
  FLOOR_MATH,
  GCD,
  INT_FN,
  LCM,
  LN,
  LOG,
  LOG10,
  MOD,
  MROUND,
  MULTINOMIAL,
  ODD,
  PERCENTOF,
  PI,
  PRODUCT,
  RAND,
  RANDARRAY,
  RANDBETWEEN,
  QUOTIENT,
  RADIANS,
  ROMAN,
  SUMSQ,
  SUMPRODUCT,
  SUMIF,
  SUMIFS,
  SUMX2MY2,
  SUMX2PY2,
  SUMXMY2,
  ROUNDDOWN,
  ROUNDUP,
  SEC,
  SECH,
  SEQUENCE,
  SIGN,
  SIN,
  SINH,
  SQRTPI,
  SUBTOTAL,
  TAN,
  TANH,
  TRUNC,
  ASIN,
  ASINH,
  ATAN,
  ATAN2,
  ATANH,
  BITAND,
  BITOR,
  BITXOR,
  BITLSHIFT,
  BITRSHIFT,
  IMPOWER,
  IMPRODUCT,
  IMSEC,
  IMSECH,
  IMSIN,
  IMSINH,
  IMSQRT,
  IMSUM,
  IMTAN,
  SERIESSUM,
  ISO_CEILING,
  CEILING_PRECISE,
  FLOOR_PRECISE,
];

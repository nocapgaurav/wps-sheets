import {
  FunctionDefinition,
  FormulaErrorType,
  createError,
  isFormulaError,
  toNumber,
} from '../types';
import {
  MAX_48BIT_INTEGER,
  ComplexNumber,
  parseComplexNumber,
  formatComplexNumber,
  complexMultiply,
  complexDivide,
  complexReciprocal,
  complexSin,
  complexCos,
  complexSinh,
  complexCosh,
  complexPower,
  complexExp,
  complexLn,
  complexTangent,
  decimalToBaseWithExactPadding,
  parseFromBase,
  validateBitNumber,
  validateShiftAmount,
  normalizeDisplayNumber,
  toTruncatedInteger,
} from './engineering-helpers';
import {
  BESSELI,
  BESSELJ,
  BESSELK,
  BESSELY,
  CONVERT,
  DELTA,
  ERF,
  ERF_PRECISE,
  ERFC,
  ERFC_PRECISE,
  GESTEP,
} from './engineering-misc';

const BIN2DEC: FunctionDefinition = {
  name: 'BIN2DEC',
  minArgs: 1,
  maxArgs: 1,
  description: 'Converts a binary number to decimal',
  calculate: (args) => parseFromBase(String(args[0] ?? ''), 2),
};

const BIN2HEX: FunctionDefinition = {
  name: 'BIN2HEX',
  minArgs: 1,
  maxArgs: 2,
  description: 'Converts a binary number to hexadecimal',
  calculate: (args) => {
    const decimal = parseFromBase(String(args[0] ?? ''), 2);
    if (isFormulaError(decimal)) return decimal;
    const places = args[1] === undefined || args[1] === null || args[1] === ''
      ? undefined
      : toTruncatedInteger(args[1], 'places');
    if (isFormulaError(places)) return places;
    return decimalToBaseWithExactPadding(decimal, 16, places);
  },
};

const BIN2OCT: FunctionDefinition = {
  name: 'BIN2OCT',
  minArgs: 1,
  maxArgs: 2,
  description: 'Converts a binary number to octal',
  calculate: (args) => {
    const decimal = parseFromBase(String(args[0] ?? ''), 2);
    if (isFormulaError(decimal)) return decimal;
    const places = args[1] === undefined || args[1] === null || args[1] === ''
      ? undefined
      : toTruncatedInteger(args[1], 'places');
    if (isFormulaError(places)) return places;
    return decimalToBaseWithExactPadding(decimal, 8, places);
  },
};

const BITAND: FunctionDefinition = {
  name: 'BITAND',
  minArgs: 2,
  maxArgs: 2,
  description: 'Returns a bitwise AND of two numbers',
  calculate: (args) => {
    const left = validateBitNumber(args[0], 'number1');
    const right = validateBitNumber(args[1], 'number2');
    if (isFormulaError(left) || isFormulaError(right)) return isFormulaError(left) ? left : right;
    const result = left & right;
    if (result > MAX_48BIT_INTEGER) return createError(FormulaErrorType.NUM, 'Result exceeds 2^48-1');
    return result;
  },
};

const BITOR: FunctionDefinition = {
  name: 'BITOR',
  minArgs: 2,
  maxArgs: 2,
  description: 'Returns a bitwise OR of two numbers',
  calculate: (args) => {
    const left = validateBitNumber(args[0], 'number1');
    const right = validateBitNumber(args[1], 'number2');
    if (isFormulaError(left) || isFormulaError(right)) return isFormulaError(left) ? left : right;
    const result = left | right;
    if (result > MAX_48BIT_INTEGER) return createError(FormulaErrorType.NUM, 'Result exceeds 2^48-1');
    return result;
  },
};

const BITXOR: FunctionDefinition = {
  name: 'BITXOR',
  minArgs: 2,
  maxArgs: 2,
  description: 'Returns a bitwise XOR of two numbers',
  calculate: (args) => {
    const left = validateBitNumber(args[0], 'number1');
    const right = validateBitNumber(args[1], 'number2');
    if (isFormulaError(left) || isFormulaError(right)) return isFormulaError(left) ? left : right;
    const result = left ^ right;
    if (result > MAX_48BIT_INTEGER) return createError(FormulaErrorType.NUM, 'Result exceeds 2^48-1');
    return result;
  },
};

const BITLSHIFT: FunctionDefinition = {
  name: 'BITLSHIFT',
  minArgs: 2,
  maxArgs: 2,
  description: 'Returns a number shifted left by shift_amount bits',
  calculate: (args) => {
    const number = validateBitNumber(args[0], 'number');
    const shiftAmount = validateShiftAmount(args[1]);
    if (isFormulaError(number) || isFormulaError(shiftAmount)) {
      return isFormulaError(number) ? number : shiftAmount;
    }
    const result = shiftAmount >= 0
      ? number * Math.pow(2, shiftAmount)
      : Math.floor(number / Math.pow(2, -shiftAmount));
    if (result > MAX_48BIT_INTEGER) {
      return createError(FormulaErrorType.NUM, 'Result exceeds 2^48-1');
    }
    return result;
  },
};

const BITRSHIFT: FunctionDefinition = {
  name: 'BITRSHIFT',
  minArgs: 2,
  maxArgs: 2,
  description: 'Returns a number shifted right by shift_amount bits',
  calculate: (args) => {
    const number = validateBitNumber(args[0], 'number');
    const shiftAmount = validateShiftAmount(args[1]);
    if (isFormulaError(number) || isFormulaError(shiftAmount)) {
      return isFormulaError(number) ? number : shiftAmount;
    }
    const result = shiftAmount >= 0
      ? Math.floor(number / Math.pow(2, shiftAmount))
      : number * Math.pow(2, -shiftAmount);
    if (result > MAX_48BIT_INTEGER) {
      return createError(FormulaErrorType.NUM, 'Result exceeds 2^48-1');
    }
    return result;
  },
};

const COMPLEX: FunctionDefinition = {
  name: 'COMPLEX',
  minArgs: 2,
  maxArgs: 3,
  description: 'Converts real and imaginary coefficients into a complex number',
  calculate: (args) => {
    const real = toNumber(args[0]);
    const imag = toNumber(args[1]);
    if (isFormulaError(real) || isFormulaError(imag)) return isFormulaError(real) ? real : imag;
    const suffix = args[2] === undefined || args[2] === null || args[2] === '' ? 'i' : String(args[2]).toLowerCase();
    if (suffix !== 'i' && suffix !== 'j') {
      return createError(FormulaErrorType.VALUE, 'suffix must be i or j');
    }
    return formatComplexNumber(real, imag, suffix);
  },
};

const IMABS: FunctionDefinition = {
  name: 'IMABS',
  minArgs: 1,
  maxArgs: 1,
  description: 'Returns the absolute value of a complex number',
  calculate: (args) => {
    const value = parseComplexNumber(args[0]);
    return isFormulaError(value) ? value : Math.hypot(value.real, value.imag);
  },
};

const IMAGINARY: FunctionDefinition = {
  name: 'IMAGINARY',
  minArgs: 1,
  maxArgs: 1,
  description: 'Returns the imaginary coefficient of a complex number',
  calculate: (args) => {
    const value = parseComplexNumber(args[0]);
    return isFormulaError(value) ? value : normalizeDisplayNumber(value.imag);
  },
};

const IMARGUMENT: FunctionDefinition = {
  name: 'IMARGUMENT',
  minArgs: 1,
  maxArgs: 1,
  description: 'Returns the theta argument of a complex number',
  calculate: (args) => {
    const value = parseComplexNumber(args[0]);
    if (isFormulaError(value)) return value;
    if (value.real === 0 && value.imag === 0) {
      return createError(FormulaErrorType.DIV_ZERO, 'IMARGUMENT: argument of zero is undefined');
    }
    return Math.atan2(value.imag, value.real);
  },
};

const IMCONJUGATE: FunctionDefinition = {
  name: 'IMCONJUGATE',
  minArgs: 1,
  maxArgs: 1,
  description: 'Returns the complex conjugate of a complex number',
  calculate: (args) => {
    const value = parseComplexNumber(args[0]);
    return isFormulaError(value) ? value : formatComplexNumber(value.real, -value.imag);
  },
};

const IMCOS: FunctionDefinition = {
  name: 'IMCOS',
  minArgs: 1,
  maxArgs: 1,
  description: 'Returns the cosine of a complex number',
  calculate: (args) => {
    const value = parseComplexNumber(args[0]);
    if (isFormulaError(value)) return value;
    const result = complexCos(value);
    return formatComplexNumber(result.real, result.imag);
  },
};

const IMCOSH: FunctionDefinition = {
  name: 'IMCOSH',
  minArgs: 1,
  maxArgs: 1,
  description: 'Returns the hyperbolic cosine of a complex number',
  calculate: (args) => {
    const value = parseComplexNumber(args[0]);
    if (isFormulaError(value)) return value;
    const result = complexCosh(value);
    return formatComplexNumber(result.real, result.imag);
  },
};

const IMCOT: FunctionDefinition = {
  name: 'IMCOT',
  minArgs: 1,
  maxArgs: 1,
  description: 'Returns the cotangent of a complex number',
  calculate: (args) => {
    const value = parseComplexNumber(args[0]);
    if (isFormulaError(value)) return value;
    const sinVal = complexSin(value);
    const cosVal = complexCos(value);
    const result = complexDivide(cosVal, sinVal);
    return isFormulaError(result) ? result : formatComplexNumber(result.real, result.imag);
  },
};

const IMCSC: FunctionDefinition = {
  name: 'IMCSC',
  minArgs: 1,
  maxArgs: 1,
  description: 'Returns the cosecant of a complex number',
  calculate: (args) => {
    const value = parseComplexNumber(args[0]);
    if (isFormulaError(value)) return value;
    const reciprocal = complexReciprocal(complexSin(value));
    return isFormulaError(reciprocal) ? reciprocal : formatComplexNumber(reciprocal.real, reciprocal.imag);
  },
};

const IMCSCH: FunctionDefinition = {
  name: 'IMCSCH',
  minArgs: 1,
  maxArgs: 1,
  description: 'Returns the hyperbolic cosecant of a complex number',
  calculate: (args) => {
    const value = parseComplexNumber(args[0]);
    if (isFormulaError(value)) return value;
    const reciprocal = complexReciprocal(complexSinh(value));
    return isFormulaError(reciprocal) ? reciprocal : formatComplexNumber(reciprocal.real, reciprocal.imag);
  },
};

const IMDIV: FunctionDefinition = {
  name: 'IMDIV',
  minArgs: 2,
  maxArgs: 2,
  description: 'Returns the quotient of two complex numbers',
  calculate: (args) => {
    const left = parseComplexNumber(args[0]);
    const right = parseComplexNumber(args[1]);
    if (isFormulaError(left)) return left;
    if (isFormulaError(right)) return right;
    const result = complexDivide(left, right);
    return isFormulaError(result) ? result : formatComplexNumber(result.real, result.imag);
  },
};

const IMEXP: FunctionDefinition = {
  name: 'IMEXP',
  minArgs: 1,
  maxArgs: 1,
  description: 'Returns e raised to the power of a complex number',
  calculate: (args) => {
    const value = parseComplexNumber(args[0]);
    if (isFormulaError(value)) return value;
    const result = complexExp(value);
    return formatComplexNumber(result.real, result.imag);
  },
};

const IMLN: FunctionDefinition = {
  name: 'IMLN',
  minArgs: 1,
  maxArgs: 1,
  description: 'Returns the natural logarithm of a complex number',
  calculate: (args) => {
    const value = parseComplexNumber(args[0]);
    if (isFormulaError(value)) return value;
    const result = complexLn(value);
    return isFormulaError(result) ? result : formatComplexNumber(result.real, result.imag);
  },
};

const IMLOG10: FunctionDefinition = {
  name: 'IMLOG10',
  minArgs: 1,
  maxArgs: 1,
  description: 'Returns the base-10 logarithm of a complex number',
  calculate: (args) => {
    const value = parseComplexNumber(args[0]);
    if (isFormulaError(value)) return value;
    const result = complexLn(value);
    if (isFormulaError(result)) return result;
    const c = Math.log(10);
    return formatComplexNumber(result.real / c, result.imag / c);
  },
};

const IMLOG2: FunctionDefinition = {
  name: 'IMLOG2',
  minArgs: 1,
  maxArgs: 1,
  description: 'Returns the base-2 logarithm of a complex number',
  calculate: (args) => {
    const value = parseComplexNumber(args[0]);
    if (isFormulaError(value)) return value;
    const result = complexLn(value);
    if (isFormulaError(result)) return result;
    const c = Math.log(2);
    return formatComplexNumber(result.real / c, result.imag / c);
  },
};

const IMPOWER: FunctionDefinition = {
  name: 'IMPOWER',
  minArgs: 2,
  maxArgs: 2,
  description: 'Returns a complex number raised to a power',
  calculate: (args) => {
    const value = parseComplexNumber(args[0]);
    if (isFormulaError(value)) return value;
    const exponent = toNumber(args[1]);
    if (isFormulaError(exponent)) return exponent;
    const result = complexPower(value, exponent);
    return isFormulaError(result) ? result : formatComplexNumber(result.real, result.imag);
  },
};

const IMPRODUCT: FunctionDefinition = {
  name: 'IMPRODUCT',
  minArgs: 1,
  maxArgs: 255,
  description: 'Returns the product of complex numbers',
  calculate: (args) => {
    let product: ComplexNumber = { real: 1, imag: 0 };
    for (const arg of args) {
      if (arg === undefined || arg === null || arg === '') continue;
      const value = parseComplexNumber(arg);
      if (isFormulaError(value)) return value;
      product = complexMultiply(product, value);
    }
    return formatComplexNumber(product.real, product.imag);
  },
};

const IMREAL: FunctionDefinition = {
  name: 'IMREAL',
  minArgs: 1,
  maxArgs: 1,
  description: 'Returns the real coefficient of a complex number',
  calculate: (args) => {
    const value = parseComplexNumber(args[0]);
    return isFormulaError(value) ? value : normalizeDisplayNumber(value.real);
  },
};

const IMSEC: FunctionDefinition = {
  name: 'IMSEC',
  minArgs: 1,
  maxArgs: 1,
  description: 'Returns the secant of a complex number',
  calculate: (args) => {
    const value = parseComplexNumber(args[0]);
    if (isFormulaError(value)) return value;
    const reciprocal = complexReciprocal(complexCos(value));
    return isFormulaError(reciprocal) ? reciprocal : formatComplexNumber(reciprocal.real, reciprocal.imag);
  },
};

const IMSECH: FunctionDefinition = {
  name: 'IMSECH',
  minArgs: 1,
  maxArgs: 1,
  description: 'Returns the hyperbolic secant of a complex number',
  calculate: (args) => {
    const value = parseComplexNumber(args[0]);
    if (isFormulaError(value)) return value;
    const reciprocal = complexReciprocal(complexCosh(value));
    return isFormulaError(reciprocal) ? reciprocal : formatComplexNumber(reciprocal.real, reciprocal.imag);
  },
};

const IMSIN: FunctionDefinition = {
  name: 'IMSIN',
  minArgs: 1,
  maxArgs: 1,
  description: 'Returns the sine of a complex number',
  calculate: (args) => {
    const value = parseComplexNumber(args[0]);
    if (isFormulaError(value)) return value;
    const result = complexSin(value);
    return formatComplexNumber(result.real, result.imag);
  },
};

const IMSINH: FunctionDefinition = {
  name: 'IMSINH',
  minArgs: 1,
  maxArgs: 1,
  description: 'Returns the hyperbolic sine of a complex number',
  calculate: (args) => {
    const value = parseComplexNumber(args[0]);
    if (isFormulaError(value)) return value;
    const result = complexSinh(value);
    return formatComplexNumber(result.real, result.imag);
  },
};

const IMSQRT: FunctionDefinition = {
  name: 'IMSQRT',
  minArgs: 1,
  maxArgs: 1,
  description: 'Returns the square root of a complex number',
  calculate: (args) => {
    const value = parseComplexNumber(args[0]);
    if (isFormulaError(value)) return value;
    const result = complexPower(value, 0.5);
    return isFormulaError(result) ? result : formatComplexNumber(result.real, result.imag);
  },
};

const IMSUB: FunctionDefinition = {
  name: 'IMSUB',
  minArgs: 2,
  maxArgs: 2,
  description: 'Returns the difference of two complex numbers',
  calculate: (args) => {
    const left = parseComplexNumber(args[0]);
    const right = parseComplexNumber(args[1]);
    if (isFormulaError(left)) return left;
    if (isFormulaError(right)) return right;
    return formatComplexNumber(left.real - right.real, left.imag - right.imag);
  },
};

const IMSUM: FunctionDefinition = {
  name: 'IMSUM',
  minArgs: 1,
  maxArgs: 255,
  description: 'Returns the sum of complex numbers',
  calculate: (args) => {
    let sumReal = 0;
    let sumImag = 0;
    for (const arg of args) {
      if (arg === undefined || arg === null || arg === '') continue;
      const value = parseComplexNumber(arg);
      if (isFormulaError(value)) return value;
      sumReal += value.real;
      sumImag += value.imag;
    }
    return formatComplexNumber(sumReal, sumImag);
  },
};

const IMTAN: FunctionDefinition = {
  name: 'IMTAN',
  minArgs: 1,
  maxArgs: 1,
  description: 'Returns the tangent of a complex number',
  calculate: (args) => {
    const value = parseComplexNumber(args[0]);
    if (isFormulaError(value)) return value;
    const result = complexTangent(value);
    return isFormulaError(result) ? result : formatComplexNumber(result.real, result.imag);
  },
};

const DEC2BIN: FunctionDefinition = {
  name: 'DEC2BIN',
  minArgs: 1,
  maxArgs: 2,
  description: 'Converts a decimal number to binary',
  calculate: (args) => {
    const number = toNumber(args[0]);
    if (isFormulaError(number)) return number;
    const places = args[1] === undefined || args[1] === null || args[1] === ''
      ? undefined
      : toTruncatedInteger(args[1], 'places');
    if (isFormulaError(places)) return places;
    return decimalToBaseWithExactPadding(number, 2, places);
  },
};

const DEC2HEX: FunctionDefinition = {
  name: 'DEC2HEX',
  minArgs: 1,
  maxArgs: 2,
  description: 'Converts a decimal number to hexadecimal',
  calculate: (args) => {
    const number = toNumber(args[0]);
    if (isFormulaError(number)) return number;
    const places = args[1] === undefined || args[1] === null || args[1] === ''
      ? undefined
      : toTruncatedInteger(args[1], 'places');
    if (isFormulaError(places)) return places;
    return decimalToBaseWithExactPadding(number, 16, places);
  },
};

const DEC2OCT: FunctionDefinition = {
  name: 'DEC2OCT',
  minArgs: 1,
  maxArgs: 2,
  description: 'Converts a decimal number to octal',
  calculate: (args) => {
    const number = toNumber(args[0]);
    if (isFormulaError(number)) return number;
    const places = args[1] === undefined || args[1] === null || args[1] === ''
      ? undefined
      : toTruncatedInteger(args[1], 'places');
    if (isFormulaError(places)) return places;
    return decimalToBaseWithExactPadding(number, 8, places);
  },
};

const HEX2BIN: FunctionDefinition = {
  name: 'HEX2BIN',
  minArgs: 1,
  maxArgs: 2,
  description: 'Converts a hexadecimal number to binary',
  calculate: (args) => {
    const decimal = parseFromBase(String(args[0] ?? ''), 16);
    if (isFormulaError(decimal)) return decimal;
    const places = args[1] === undefined || args[1] === null || args[1] === ''
      ? undefined
      : toTruncatedInteger(args[1], 'places');
    if (isFormulaError(places)) return places;
    return decimalToBaseWithExactPadding(decimal, 2, places);
  },
};

const HEX2DEC: FunctionDefinition = {
  name: 'HEX2DEC',
  minArgs: 1,
  maxArgs: 1,
  description: 'Converts a hexadecimal number to decimal',
  calculate: (args) => parseFromBase(String(args[0] ?? ''), 16),
};

const HEX2OCT: FunctionDefinition = {
  name: 'HEX2OCT',
  minArgs: 1,
  maxArgs: 2,
  description: 'Converts a hexadecimal number to octal',
  calculate: (args) => {
    const decimal = parseFromBase(String(args[0] ?? ''), 16);
    if (isFormulaError(decimal)) return decimal;
    const places = args[1] === undefined || args[1] === null || args[1] === ''
      ? undefined
      : toTruncatedInteger(args[1], 'places');
    if (isFormulaError(places)) return places;
    return decimalToBaseWithExactPadding(decimal, 8, places);
  },
};

const OCT2BIN: FunctionDefinition = {
  name: 'OCT2BIN',
  minArgs: 1,
  maxArgs: 2,
  description: 'Converts an octal number to binary',
  calculate: (args) => {
    const decimal = parseFromBase(String(args[0] ?? ''), 8);
    if (isFormulaError(decimal)) return decimal;
    const places = args[1] === undefined || args[1] === null || args[1] === ''
      ? undefined
      : toTruncatedInteger(args[1], 'places');
    if (isFormulaError(places)) return places;
    return decimalToBaseWithExactPadding(decimal, 2, places);
  },
};

const OCT2DEC: FunctionDefinition = {
  name: 'OCT2DEC',
  minArgs: 1,
  maxArgs: 1,
  description: 'Converts an octal number to decimal',
  calculate: (args) => parseFromBase(String(args[0] ?? ''), 8),
};

const OCT2HEX: FunctionDefinition = {
  name: 'OCT2HEX',
  minArgs: 1,
  maxArgs: 2,
  description: 'Converts an octal number to hexadecimal',
  calculate: (args) => {
    const decimal = parseFromBase(String(args[0] ?? ''), 8);
    if (isFormulaError(decimal)) return decimal;
    const places = args[1] === undefined || args[1] === null || args[1] === ''
      ? undefined
      : toTruncatedInteger(args[1], 'places');
    if (isFormulaError(places)) return places;
    return decimalToBaseWithExactPadding(decimal, 16, places);
  },
};

export const engineeringFunctions: FunctionDefinition[] = [
  BESSELI,
  BESSELJ,
  BESSELK,
  BESSELY,
  BIN2DEC,
  BIN2HEX,
  BIN2OCT,
  BITAND,
  BITLSHIFT,
  BITOR,
  BITRSHIFT,
  BITXOR,
  COMPLEX,
  CONVERT,
  DEC2BIN,
  DEC2HEX,
  DEC2OCT,
  DELTA,
  ERF,
  ERF_PRECISE,
  ERFC,
  ERFC_PRECISE,
  GESTEP,
  HEX2BIN,
  HEX2DEC,
  HEX2OCT,
  IMABS,
  IMAGINARY,
  IMARGUMENT,
  IMCONJUGATE,
  IMCOS,
  IMCOSH,
  IMCOT,
  IMCSC,
  IMCSCH,
  IMDIV,
  IMEXP,
  IMLN,
  IMLOG10,
  IMLOG2,
  IMPOWER,
  IMPRODUCT,
  IMREAL,
  IMSEC,
  IMSECH,
  IMSIN,
  IMSINH,
  IMSQRT,
  IMSUB,
  IMSUM,
  IMTAN,
  OCT2BIN,
  OCT2DEC,
  OCT2HEX,
];

import {
  FormulaError,
  FormulaErrorType,
  FormulaValue,
  createError,
  isFormulaError,
  toNumber,
} from '../types';

// Constants
export const BIN_WIDTH = 10;
export const OCT_WIDTH = 30;
export const HEX_WIDTH = 40;
export const MAX_LENGTH = 10;
export const MAX_48BIT_INTEGER = 281474976710655; // 2^48 - 1
export const SHIFT_MIN_POSITIONS = -53;
export const SHIFT_MAX_POSITIONS = 53;

export type ComplexNumber = {
  real: number;
  imag: number;
};

type UnitFactor = {
  category: string;
  toBase: number;
};

export const UNIT_FACTORS: Record<string, UnitFactor> = {
  m: { category: 'length', toBase: 1 },
  km: { category: 'length', toBase: 1000 },
  cm: { category: 'length', toBase: 0.01 },
  mm: { category: 'length', toBase: 0.001 },
  mi: { category: 'length', toBase: 1609.344 },
  yd: { category: 'length', toBase: 0.9144 },
  ft: { category: 'length', toBase: 0.3048 },
  in: { category: 'length', toBase: 0.0254 },
  g: { category: 'mass', toBase: 1 },
  kg: { category: 'mass', toBase: 1000 },
  lbm: { category: 'mass', toBase: 453.59237 },
  ozm: { category: 'mass', toBase: 28.349523125 },
  sec: { category: 'time', toBase: 1 },
  mn: { category: 'time', toBase: 60 },
  hr: { category: 'time', toBase: 3600 },
  day: { category: 'time', toBase: 86400 },
  l: { category: 'volume', toBase: 1 },
  ml: { category: 'volume', toBase: 0.001 },
  tsp: { category: 'volume', toBase: 0.00492892159375 },
  tbs: { category: 'volume', toBase: 0.01478676478125 },
  oz: { category: 'volume', toBase: 0.0295735295625 },
  cup: { category: 'volume', toBase: 0.2365882365 },
  pt: { category: 'volume', toBase: 0.473176473 },
  qt: { category: 'volume', toBase: 0.946352946 },
  gal: { category: 'volume', toBase: 3.785411784 },
  N: { category: 'force', toBase: 1 },
  dyn: { category: 'force', toBase: 0.00001 },
  Pa: { category: 'pressure', toBase: 1 },
  kPa: { category: 'pressure', toBase: 1000 },
  atm: { category: 'pressure', toBase: 101325 },
  J: { category: 'energy', toBase: 1 },
  kJ: { category: 'energy', toBase: 1000 },
  cal: { category: 'energy', toBase: 4.1868 },
  eV: { category: 'energy', toBase: 1.602176634e-19 },
  W: { category: 'power', toBase: 1 },
  kW: { category: 'power', toBase: 1000 },
  HP: { category: 'power', toBase: 745.6998715822702 },
};

export function normalizeZero(value: number): number {
  if (Math.abs(value) < 1e-12 || Object.is(value, -0)) {
    return 0;
  }
  return value;
}

export function normalizeDisplayNumber(value: number): number {
  const normalized = normalizeZero(value);
  if (normalized === 0) return 0;
  return normalizeZero(Number(normalized.toFixed(12)));
}

export function parseComplexNumber(value: FormulaValue): ComplexNumber | FormulaError {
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
  for (let i = 1; i < withoutSuffix.length; i += 1) {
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

export function formatComplexNumber(real: number, imag: number, suffix = 'i'): string {
  const normalizedReal = normalizeDisplayNumber(real);
  const normalizedImag = normalizeDisplayNumber(imag);

  if (normalizedImag === 0) {
    return String(normalizedReal);
  }

  const imagMagnitude = Math.abs(normalizedImag);
  const suffixText = imagMagnitude === 1 ? suffix : `${imagMagnitude}${suffix}`;

  if (normalizedReal === 0) {
    return normalizedImag < 0 ? `-${suffixText}` : suffixText;
  }

  const sign = normalizedImag < 0 ? '-' : '+';
  return `${normalizedReal}${sign}${suffixText}`;
}

export function complexMultiply(left: ComplexNumber, right: ComplexNumber): ComplexNumber {
  return {
    real: left.real * right.real - left.imag * right.imag,
    imag: left.real * right.imag + left.imag * right.real,
  };
}

export function complexDivide(left: ComplexNumber, right: ComplexNumber): ComplexNumber | FormulaError {
  const denominator = right.real * right.real + right.imag * right.imag;
  if (denominator === 0) {
    return createError(FormulaErrorType.NUM, 'Complex division by zero');
  }
  return {
    real: (left.real * right.real + left.imag * right.imag) / denominator,
    imag: (left.imag * right.real - left.real * right.imag) / denominator,
  };
}

export function complexReciprocal(value: ComplexNumber): ComplexNumber | FormulaError {
  return complexDivide({ real: 1, imag: 0 }, value);
}

export function complexSin(value: ComplexNumber): ComplexNumber {
  return {
    real: Math.sin(value.real) * Math.cosh(value.imag),
    imag: Math.cos(value.real) * Math.sinh(value.imag),
  };
}

export function complexCos(value: ComplexNumber): ComplexNumber {
  return {
    real: Math.cos(value.real) * Math.cosh(value.imag),
    imag: -Math.sin(value.real) * Math.sinh(value.imag),
  };
}

export function complexSinh(value: ComplexNumber): ComplexNumber {
  return {
    real: Math.sinh(value.real) * Math.cos(value.imag),
    imag: Math.cosh(value.real) * Math.sin(value.imag),
  };
}

export function complexCosh(value: ComplexNumber): ComplexNumber {
  return {
    real: Math.cosh(value.real) * Math.cos(value.imag),
    imag: Math.sinh(value.real) * Math.sin(value.imag),
  };
}

export function complexExp(value: ComplexNumber): ComplexNumber {
  const scalar = Math.exp(value.real);
  return {
    real: scalar * Math.cos(value.imag),
    imag: scalar * Math.sin(value.imag),
  };
}

export function complexLn(value: ComplexNumber): ComplexNumber | FormulaError {
  const radius = Math.hypot(value.real, value.imag);
  if (radius === 0) {
    return createError(FormulaErrorType.NUM, 'Complex logarithm undefined for zero');
  }
  return {
    real: Math.log(radius),
    imag: Math.atan2(value.imag, value.real),
  };
}

export function complexTangent(value: ComplexNumber): ComplexNumber | FormulaError {
  return complexDivide(complexSin(value), complexCos(value));
}

export function complexSqrt(value: ComplexNumber): ComplexNumber {
  const magnitude = Math.hypot(value.real, value.imag);
  const real = Math.sqrt((magnitude + value.real) / 2);
  const imagSign = value.imag < 0 ? -1 : 1;
  const imag = imagSign * Math.sqrt(Math.max(0, (magnitude - value.real) / 2));
  return { real, imag };
}

// HyperFormula uses ln-based power: exp(n * ln(arg))
export function complexPower(value: ComplexNumber, exponent: number): ComplexNumber | FormulaError {
  if (value.real === 0 && value.imag === 0) {
    if (exponent === 0) return { real: 1, imag: 0 };
    if (exponent > 0) return { real: 0, imag: 0 };
    return createError(FormulaErrorType.NUM, 'Cannot raise zero to a negative power');
  }
  const lnVal = complexLn(value);
  if (isFormulaError(lnVal)) return lnVal;
  return complexExp({ real: exponent * lnVal.real, imag: exponent * lnVal.imag });
}

// Radix conversion helpers matching HyperFormula's RadixConversionPlugin exactly

const ALPHABET = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ';

function coerceStringToBase(value: string, base: number, maxLength: number): string | undefined {
  const baseAlphabet = ALPHABET.substring(0, base);
  const regex = new RegExp(`^[${baseAlphabet}]+$`);
  if (value.length > maxLength || !regex.test(value)) {
    return undefined;
  }
  return value;
}

function twoComplementToDecimal(value: string, base: number): number {
  const parsed = parseInt(value, base);
  const offset = Math.pow(base, MAX_LENGTH);
  return (parsed >= offset / 2) ? parsed - offset : parsed;
}

function decimalToRadixComplement(value: number, base: number): string {
  const offset = value < 0 ? Math.pow(base, MAX_LENGTH) : 0;
  return (value + offset).toString(base).toUpperCase();
}

function minValFromBase(base: number): number {
  return -Math.pow(base, MAX_LENGTH) / 2;
}

function maxValFromBase(base: number): number {
  return -minValFromBase(base) - 1;
}

export function decimalToBaseWithExactPadding(
  value: number,
  base: number,
  places?: number,
): string | FormulaError {
  // Truncate non-integer inputs (HyperFormula uses NUMBER type which truncates)
  const truncated = Math.trunc(value);
  if (truncated > maxValFromBase(base)) {
    return createError(FormulaErrorType.NUM, 'Value is too large for this base');
  }
  if (truncated < minValFromBase(base)) {
    return createError(FormulaErrorType.NUM, 'Value is too small for this base');
  }
  const result = decimalToRadixComplement(truncated, base);
  if (places === undefined || truncated < 0) {
    return result;
  } else if (result.length > places) {
    return createError(FormulaErrorType.NUM, 'places is too small to hold the result');
  } else {
    return result.padStart(places, '0');
  }
}

export function parseFromBase(
  text: string,
  base: number,
): number | FormulaError {
  const normalized = String(text ?? '').trim().toUpperCase();
  const valid = coerceStringToBase(normalized, base, MAX_LENGTH);
  if (valid === undefined) {
    return createError(FormulaErrorType.NUM, `Invalid ${base}-base number: ${text}`);
  }
  return twoComplementToDecimal(valid, base);
}

// Bit operation validation
export function validateBitNumber(value: FormulaValue, name: string): number | FormulaError {
  const numeric = toNumber(value);
  if (isFormulaError(numeric)) return numeric;
  // Truncate like Excel does
  const truncated = Math.trunc(numeric);
  if (truncated < 0) {
    return createError(FormulaErrorType.NUM, `${name} must be non-negative`);
  }
  if (truncated > MAX_48BIT_INTEGER) {
    return createError(FormulaErrorType.NUM, `${name} must be <= 2^48 - 1`);
  }
  return truncated;
}

export function validateShiftAmount(value: FormulaValue): number | FormulaError {
  const numeric = toNumber(value);
  if (isFormulaError(numeric)) return numeric;
  const truncated = Math.trunc(numeric);
  if (truncated < SHIFT_MIN_POSITIONS || truncated > SHIFT_MAX_POSITIONS) {
    return createError(FormulaErrorType.NUM, `shift_amount must be between ${SHIFT_MIN_POSITIONS} and ${SHIFT_MAX_POSITIONS}`);
  }
  return truncated;
}

// Temperature conversion
function convertTemperature(value: number, from: string, to: string): number | FormulaError {
  const normalizedFrom = from.toUpperCase();
  const normalizedTo = to.toUpperCase();

  let kelvin: number;
  switch (normalizedFrom) {
    case 'C':
      kelvin = value + 273.15;
      break;
    case 'F':
      kelvin = ((value - 32) * 5) / 9 + 273.15;
      break;
    case 'K':
      kelvin = value;
      break;
    default:
      return createError(FormulaErrorType.NA, 'Unsupported temperature unit');
  }

  switch (normalizedTo) {
    case 'C':
      return kelvin - 273.15;
    case 'F':
      return ((kelvin - 273.15) * 9) / 5 + 32;
    case 'K':
      return kelvin;
    default:
      return createError(FormulaErrorType.NA, 'Unsupported temperature unit');
  }
}

export function convertUnitValue(value: number, fromUnit: string, toUnit: string): number | FormulaError {
  const normalizedFrom = fromUnit.trim();
  const normalizedTo = toUnit.trim();
  if (!normalizedFrom || !normalizedTo) {
    return createError(FormulaErrorType.NA, 'Both units are required');
  }

  if (['C', 'F', 'K'].includes(normalizedFrom.toUpperCase()) || ['C', 'F', 'K'].includes(normalizedTo.toUpperCase())) {
    return convertTemperature(value, normalizedFrom, normalizedTo);
  }

  const fromFactor = UNIT_FACTORS[normalizedFrom];
  const toFactor = UNIT_FACTORS[normalizedTo];
  if (!fromFactor || !toFactor || fromFactor.category !== toFactor.category) {
    return createError(FormulaErrorType.NA, 'Unsupported unit conversion');
  }

  return (value * fromFactor.toBase) / toFactor.toBase;
}

// ERF approximation
export function erfApprox(value: number): number {
  const sign = value < 0 ? -1 : 1;
  const x = Math.abs(value);
  const a1 = 0.254829592;
  const a2 = -0.284496736;
  const a3 = 1.421413741;
  const a4 = -1.453152027;
  const a5 = 1.061405429;
  const p = 0.3275911;
  const t = 1 / (1 + p * x);
  const y = 1 - (((((a5 * t + a4) * t) + a3) * t + a2) * t + a1) * t * Math.exp(-x * x);
  return sign * y;
}

function logGamma(value: number): number {
  const coefficients = [
    676.5203681218851,
    -1259.1392167224028,
    771.32342877765313,
    -176.61502916214059,
    12.507343278686905,
    -0.13857109526572012,
    9.9843695780195716e-6,
    1.5056327351493116e-7,
  ];

  if (value < 0.5) {
    return Math.log(Math.PI) - Math.log(Math.sin(Math.PI * value)) - logGamma(1 - value);
  }

  let x = 0.99999999999980993;
  const adjusted = value - 1;
  for (let i = 0; i < coefficients.length; i += 1) {
    x += coefficients[i] / (adjusted + i + 1);
  }

  const t = adjusted + coefficients.length - 0.5;
  return 0.5 * Math.log(2 * Math.PI) + (adjusted + 0.5) * Math.log(t) - t + Math.log(x);
}

function gamma(value: number): number {
  return Math.exp(logGamma(value));
}

function besselSeries(order: number, x: number, modified: boolean): number {
  const absX = Math.abs(x);
  if (absX === 0) {
    return order === 0 ? 1 : 0;
  }

  let term = Math.pow(absX / 2, order) / gamma(order + 1);
  let sum = term;
  const factor = (absX * absX) / 4;

  for (let k = 1; k < 100; k += 1) {
    term *= factor / (k * (order + k));
    const signedTerm = modified || k % 2 === 0 ? term : -term;
    sum += signedTerm;
    if (Math.abs(signedTerm) < 1e-14) break;
  }

  if (x < 0 && order % 2 === 1) {
    return -sum;
  }
  return sum;
}

export function besselJ(order: number, x: number): number {
  return besselSeries(order, x, false);
}

export function besselI(order: number, x: number): number {
  return besselSeries(order, x, true);
}

export function besselY(order: number, x: number): number {
  const epsilon = 1e-7;
  const v = order + epsilon;
  const numerator =
    Math.cos(Math.PI * v) * besselSeries(v, x, false) -
    besselSeries(-v, x, false);
  return numerator / Math.sin(Math.PI * v);
}

export function besselK(order: number, x: number): number {
  const epsilon = 1e-7;
  const v = order + epsilon;
  const numerator = besselSeries(-v, x, true) - besselSeries(v, x, true);
  return (Math.PI / 2) * (numerator / Math.sin(Math.PI * v));
}

// Truncate to integer (HyperFormula truncates, not rejects, non-integer number inputs)
export function toTruncatedInteger(value: FormulaValue, argName: string): number | FormulaError {
  const numeric = toNumber(value);
  if (isFormulaError(numeric)) return numeric;
  if (!Number.isFinite(numeric)) {
    return createError(FormulaErrorType.NUM, `${argName} must be a finite number`);
  }
  return Math.trunc(numeric);
}

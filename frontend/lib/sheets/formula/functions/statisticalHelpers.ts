import {
  FormulaError,
  FormulaErrorType,
  FormulaMatrix,
  FormulaResult,
  FormulaValue,
  createError,
  isFormulaError,
  toNumber,
} from '../types';

const LANCZOS_COEFFICIENTS = [
  676.5203681218851,
  -1259.1392167224028,
  771.3234287776531,
  -176.6150291621406,
  12.507343278686905,
  -0.13857109526572012,
  9.984369578019572e-6,
  1.5056327351493116e-7,
];

const SQRT_TWO_PI = Math.sqrt(2 * Math.PI);
const EPSILON = 1e-12;

export function makeMatrix(values: FormulaValue[][]): FormulaMatrix {
  return {
    kind: 'matrix',
    values,
    rows: values.length,
    cols: values[0]?.length ?? 0,
  };
}

export function scalarFromResult(result: FormulaResult): FormulaValue {
  if (typeof result === 'object' && result !== null && 'kind' in result) {
    return result.values[0]?.[0] ?? null;
  }
  return result;
}

export function toNumericValue(value: FormulaValue): number | FormulaError {
  if (value === null || value === '') {
    return createError(FormulaErrorType.VALUE, 'Expected a number');
  }
  return toNumber(value);
}

export function toStrictPositiveInteger(value: FormulaValue, label: string): number | FormulaError {
  const numeric = toNumericValue(value);
  if (isFormulaError(numeric)) return numeric;
  if (!Number.isFinite(numeric) || numeric <= 0 || Math.floor(numeric) !== numeric) {
    return createError(FormulaErrorType.NUM, `${label} must be a positive integer`);
  }
  return numeric;
}

export function toNonNegativeInteger(value: FormulaValue, label: string): number | FormulaError {
  const numeric = toNumericValue(value);
  if (isFormulaError(numeric)) return numeric;
  if (!Number.isFinite(numeric) || numeric < 0 || Math.floor(numeric) !== numeric) {
    return createError(FormulaErrorType.NUM, `${label} must be a non-negative integer`);
  }
  return numeric;
}

export function collectNumbers(args: FormulaValue[]): number[] | FormulaError {
  const values: number[] = [];
  for (const arg of args) {
    if (isFormulaError(arg)) continue;
    if (arg === null || arg === '' || typeof arg === 'boolean') continue;
    if (typeof arg === 'number') {
      values.push(arg);
      continue;
    }
    if (typeof arg === 'string') {
      const numeric = Number(arg);
      if (!Number.isNaN(numeric) && arg.trim() !== '') {
        values.push(numeric);
      }
    }
  }
  return values;
}

export function collectValuesA(args: FormulaValue[]): number[] | FormulaError {
  const values: number[] = [];
  for (const arg of args) {
    if (isFormulaError(arg)) continue;
    if (arg === null || arg === '') continue;
    if (typeof arg === 'number') {
      values.push(arg);
      continue;
    }
    if (typeof arg === 'boolean') {
      values.push(arg ? 1 : 0);
      continue;
    }
    if (typeof arg === 'string') {
      const numeric = Number(arg);
      values.push(Number.isNaN(numeric) ? 0 : numeric);
    }
  }
  return values;
}

export function mean(values: number[]): number {
  return values.reduce((sum, value) => sum + value, 0) / values.length;
}

export function variancePopulation(values: number[]): number {
  const avg = mean(values);
  return values.reduce((sum, value) => sum + (value - avg) ** 2, 0) / values.length;
}

export function varianceSample(values: number[]): number {
  if (values.length < 2) {
    return Number.NaN;
  }
  const avg = mean(values);
  return values.reduce((sum, value) => sum + (value - avg) ** 2, 0) / (values.length - 1);
}

export function standardDeviationPopulation(values: number[]): number {
  return Math.sqrt(variancePopulation(values));
}

export function standardDeviationSample(values: number[]): number {
  return Math.sqrt(varianceSample(values));
}

export function median(values: number[]): number {
  const sorted = [...values].sort((left, right) => left - right);
  const middle = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 0
    ? (sorted[middle - 1] + sorted[middle]) / 2
    : sorted[middle];
}

export function quantileInclusive(values: number[], probability: number): number {
  const sorted = [...values].sort((left, right) => left - right);
  if (sorted.length === 1) return sorted[0];
  if (probability <= 0) return sorted[0];
  if (probability >= 1) return sorted[sorted.length - 1];

  const rank = 1 + (sorted.length - 1) * probability;
  const lowerIndex = Math.floor(rank) - 1;
  const upperIndex = Math.ceil(rank) - 1;
  const fraction = rank - Math.floor(rank);
  if (lowerIndex === upperIndex) return sorted[lowerIndex];
  return sorted[lowerIndex] + fraction * (sorted[upperIndex] - sorted[lowerIndex]);
}

export function quantileExclusive(values: number[], probability: number): number | FormulaError {
  const sorted = [...values].sort((left, right) => left - right);
  if (sorted.length < 2) {
    return createError(FormulaErrorType.NUM, 'Exclusive percentile requires at least two values');
  }

  const rank = probability * (sorted.length + 1);
  if (rank < 1 || rank > sorted.length) {
    return createError(FormulaErrorType.NUM, 'Probability is out of range for exclusive percentile');
  }

  const lowerIndex = Math.floor(rank) - 1;
  const upperIndex = Math.ceil(rank) - 1;
  const fraction = rank - Math.floor(rank);
  if (lowerIndex === upperIndex) return sorted[lowerIndex];
  return sorted[lowerIndex] + fraction * (sorted[upperIndex] - sorted[lowerIndex]);
}

export function covariancePopulation(xValues: number[], yValues: number[]): number {
  const xMean = mean(xValues);
  const yMean = mean(yValues);
  let total = 0;
  for (let index = 0; index < xValues.length; index += 1) {
    total += (xValues[index] - xMean) * (yValues[index] - yMean);
  }
  return total / xValues.length;
}

export function covarianceSample(xValues: number[], yValues: number[]): number {
  const xMean = mean(xValues);
  const yMean = mean(yValues);
  let total = 0;
  for (let index = 0; index < xValues.length; index += 1) {
    total += (xValues[index] - xMean) * (yValues[index] - yMean);
  }
  return total / (xValues.length - 1);
}

export function correlation(xValues: number[], yValues: number[]): number {
  const covariance = covarianceSample(xValues, yValues);
  return covariance / (standardDeviationSample(xValues) * standardDeviationSample(yValues));
}

export function linearRegression(xValues: number[], yValues: number[]): {
  slope: number;
  intercept: number;
  rSquared: number;
  standardErrorY: number;
} | FormulaError {
  if (xValues.length !== yValues.length || xValues.length < 2) {
    return createError(FormulaErrorType.NA, 'Regression requires at least two paired values');
  }

  const xMean = mean(xValues);
  const yMean = mean(yValues);
  let numerator = 0;
  let denominator = 0;
  for (let index = 0; index < xValues.length; index += 1) {
    numerator += (xValues[index] - xMean) * (yValues[index] - yMean);
    denominator += (xValues[index] - xMean) ** 2;
  }
  if (Math.abs(denominator) < EPSILON) {
    return createError(FormulaErrorType.DIV_ZERO, 'Known X values cannot all be identical');
  }

  const slope = numerator / denominator;
  const intercept = yMean - slope * xMean;
  const fitted = xValues.map((value) => intercept + slope * value);
  const ssResidual = yValues.reduce((sum, value, index) => sum + (value - fitted[index]) ** 2, 0);
  const ssTotal = yValues.reduce((sum, value) => sum + (value - yMean) ** 2, 0);
  const rSquared = Math.abs(ssTotal) < EPSILON ? 1 : 1 - ssResidual / ssTotal;
  const standardErrorY = xValues.length <= 2 ? 0 : Math.sqrt(ssResidual / (xValues.length - 2));

  return { slope, intercept, rSquared, standardErrorY };
}

export function erf(value: number): number {
  const sign = value < 0 ? -1 : 1;
  const x = Math.abs(value);
  const a1 = 0.254829592;
  const a2 = -0.284496736;
  const a3 = 1.421413741;
  const a4 = -1.453152027;
  const a5 = 1.061405429;
  const p = 0.3275911;

  const t = 1 / (1 + p * x);
  const y = 1 - (((((a5 * t + a4) * t + a3) * t + a2) * t + a1) * t * Math.exp(-x * x));
  return sign * y;
}

export function normalPdf(value: number, meanValue = 0, standardDeviation = 1): number {
  const z = (value - meanValue) / standardDeviation;
  return Math.exp(-0.5 * z * z) / (standardDeviation * Math.sqrt(2 * Math.PI));
}

export function normalCdf(value: number, meanValue = 0, standardDeviation = 1): number {
  const z = (value - meanValue) / (standardDeviation * Math.sqrt(2));
  return 0.5 * (1 + erf(z));
}

export function inverseStandardNormal(probability: number): number {
  const a = [
    -39.69683028665376,
    220.9460984245205,
    -275.9285104469687,
    138.357751867269,
    -30.66479806614716,
    2.506628277459239,
  ];
  const b = [
    -54.47609879822406,
    161.5858368580409,
    -155.6989798598866,
    66.80131188771972,
    -13.28068155288572,
  ];
  const c = [
    -0.007784894002430293,
    -0.3223964580411365,
    -2.400758277161838,
    -2.549732539343734,
    4.374664141464968,
    2.938163982698783,
  ];
  const d = [
    0.007784695709041462,
    0.3224671290700398,
    2.445134137142996,
    3.754408661907416,
  ];
  const pLow = 0.02425;
  const pHigh = 1 - pLow;

  if (probability < pLow) {
    const q = Math.sqrt(-2 * Math.log(probability));
    return (
      (((((c[0] * q + c[1]) * q + c[2]) * q + c[3]) * q + c[4]) * q + c[5]) /
      ((((d[0] * q + d[1]) * q + d[2]) * q + d[3]) * q + 1)
    );
  }

  if (probability <= pHigh) {
    const q = probability - 0.5;
    const r = q * q;
    return (
      (((((a[0] * r + a[1]) * r + a[2]) * r + a[3]) * r + a[4]) * r + a[5]) * q /
      (((((b[0] * r + b[1]) * r + b[2]) * r + b[3]) * r + b[4]) * r + 1)
    );
  }

  const q = Math.sqrt(-2 * Math.log(1 - probability));
  return -(
    (((((c[0] * q + c[1]) * q + c[2]) * q + c[3]) * q + c[4]) * q + c[5]) /
    ((((d[0] * q + d[1]) * q + d[2]) * q + d[3]) * q + 1)
  );
}

export function logGamma(value: number): number {
  if (value < 0.5) {
    return Math.log(Math.PI) - Math.log(Math.sin(Math.PI * value)) - logGamma(1 - value);
  }

  let x = 0.9999999999998099;
  const z = value - 1;
  for (let index = 0; index < LANCZOS_COEFFICIENTS.length; index += 1) {
    x += LANCZOS_COEFFICIENTS[index] / (z + index + 1);
  }
  const t = z + LANCZOS_COEFFICIENTS.length - 0.5;
  return Math.log(SQRT_TWO_PI) + (z + 0.5) * Math.log(t) - t + Math.log(x);
}

export function gamma(value: number): number {
  return Math.exp(logGamma(value));
}

function regularizedGammaSeries(shape: number, value: number): number {
  let sum = 1 / shape;
  let term = sum;
  for (let n = 1; n < 1000; n += 1) {
    term *= value / (shape + n);
    sum += term;
    if (Math.abs(term) < Math.abs(sum) * EPSILON) break;
  }
  return sum * Math.exp(-value + shape * Math.log(value) - logGamma(shape));
}

function regularizedGammaContinuedFraction(shape: number, value: number): number {
  let b = value + 1 - shape;
  let c = 1 / 1e-30;
  let d = 1 / b;
  let h = d;
  for (let n = 1; n < 1000; n += 1) {
    const an = -n * (n - shape);
    b += 2;
    d = an * d + b;
    if (Math.abs(d) < 1e-30) d = 1e-30;
    c = b + an / c;
    if (Math.abs(c) < 1e-30) c = 1e-30;
    d = 1 / d;
    const delta = d * c;
    h *= delta;
    if (Math.abs(delta - 1) < EPSILON) break;
  }
  return Math.exp(-value + shape * Math.log(value) - logGamma(shape)) * h;
}

export function regularizedGammaP(shape: number, value: number): number {
  if (value <= 0) return 0;
  if (value < shape + 1) {
    return regularizedGammaSeries(shape, value);
  }
  return 1 - regularizedGammaContinuedFraction(shape, value);
}

export function regularizedGammaQ(shape: number, value: number): number {
  if (value <= 0) return 1;
  if (value < shape + 1) {
    return 1 - regularizedGammaSeries(shape, value);
  }
  return regularizedGammaContinuedFraction(shape, value);
}

function betaContinuedFraction(a: number, b: number, x: number): number {
  const qab = a + b;
  const qap = a + 1;
  const qam = a - 1;
  let c = 1;
  let d = 1 - (qab * x) / qap;
  if (Math.abs(d) < 1e-30) d = 1e-30;
  d = 1 / d;
  let h = d;

  for (let m = 1; m <= 200; m += 1) {
    const m2 = 2 * m;
    let aa = (m * (b - m) * x) / ((qam + m2) * (a + m2));
    d = 1 + aa * d;
    if (Math.abs(d) < 1e-30) d = 1e-30;
    c = 1 + aa / c;
    if (Math.abs(c) < 1e-30) c = 1e-30;
    d = 1 / d;
    h *= d * c;

    aa = (-(a + m) * (qab + m) * x) / ((a + m2) * (qap + m2));
    d = 1 + aa * d;
    if (Math.abs(d) < 1e-30) d = 1e-30;
    c = 1 + aa / c;
    if (Math.abs(c) < 1e-30) c = 1e-30;
    d = 1 / d;
    const delta = d * c;
    h *= delta;
    if (Math.abs(delta - 1) < EPSILON) break;
  }

  return h;
}

export function regularizedBeta(x: number, a: number, b: number): number {
  if (x <= 0) return 0;
  if (x >= 1) return 1;

  const bt = Math.exp(
    logGamma(a + b) - logGamma(a) - logGamma(b) + a * Math.log(x) + b * Math.log(1 - x),
  );

  if (x < (a + 1) / (a + b + 2)) {
    return (bt * betaContinuedFraction(a, b, x)) / a;
  }

  return 1 - (bt * betaContinuedFraction(b, a, 1 - x)) / b;
}

export function inverseMonotonic(
  target: number,
  low: number,
  high: number,
  fn: (value: number) => number,
): number {
  let left = low;
  let right = high;
  for (let iteration = 0; iteration < 200; iteration += 1) {
    const middle = (left + right) / 2;
    const value = fn(middle);
    if (Math.abs(value - target) < 1e-10) return middle;
    if (value < target) left = middle;
    else right = middle;
  }
  return (left + right) / 2;
}

export function tDistCdf(value: number, degreesOfFreedom: number): number {
  if (Math.abs(value) < EPSILON) return 0.5;
  const x = degreesOfFreedom / (degreesOfFreedom + value * value);
  const beta = regularizedBeta(x, degreesOfFreedom / 2, 0.5);
  return value > 0 ? 1 - 0.5 * beta : 0.5 * beta;
}

export function fDistCdf(value: number, degFreedom1: number, degFreedom2: number): number {
  if (value <= 0) return 0;
  const x = (degFreedom1 * value) / (degFreedom1 * value + degFreedom2);
  return regularizedBeta(x, degFreedom1 / 2, degFreedom2 / 2);
}

export function chiSquareCdf(value: number, degreesOfFreedom: number): number {
  if (value <= 0) return 0;
  return regularizedGammaP(degreesOfFreedom / 2, value / 2);
}

export function gammaDistCdf(value: number, alpha: number, beta: number): number {
  if (value <= 0) return 0;
  return regularizedGammaP(alpha, value / beta);
}

export function logCombination(n: number, k: number): number {
  if (k < 0 || k > n) return Number.NEGATIVE_INFINITY;
  return logGamma(n + 1) - logGamma(k + 1) - logGamma(n - k + 1);
}

export function combination(n: number, k: number): number {
  return Math.round(Math.exp(logCombination(n, k)));
}

export function binomialPmf(successes: number, trials: number, probability: number): number {
  if (successes < 0 || successes > trials) return 0;
  if (probability === 0) return successes === 0 ? 1 : 0;
  if (probability === 1) return successes === trials ? 1 : 0;
  return Math.exp(
    logCombination(trials, successes) +
      successes * Math.log(probability) +
      (trials - successes) * Math.log(1 - probability),
  );
}

export function poissonPmf(value: number, meanValue: number): number {
  if (value < 0) return 0;
  return Math.exp(-meanValue + value * Math.log(meanValue) - logGamma(value + 1));
}

export function hypergeometricPmf(
  sampleSuccesses: number,
  numberSample: number,
  populationSuccesses: number,
  numberPopulation: number,
): number {
  if (
    sampleSuccesses < 0 ||
    sampleSuccesses > populationSuccesses ||
    sampleSuccesses > numberSample ||
    numberSample > numberPopulation
  ) {
    return 0;
  }
  const logProbability =
    logCombination(populationSuccesses, sampleSuccesses) +
    logCombination(numberPopulation - populationSuccesses, numberSample - sampleSuccesses) -
    logCombination(numberPopulation, numberSample);
  return Math.exp(logProbability);
}

export function clampProbability(value: number): number {
  return Math.max(0, Math.min(1, value));
}

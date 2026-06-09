// eslint-disable-next-line @typescript-eslint/ban-ts-comment
// @ts-nocheck
import {
  ASTNodeType,
  FunctionDefinition,
  FormulaErrorType,
  FormulaResult,
  FormulaValue,
  RangeNode,
  createError,
  isFormulaError,
  toNumber,
} from '../types';
import type { ASTNode, NodeEvaluator, RangeExpander } from '../types';
import {
  binomialPmf,
  chiSquareCdf,
  collectNumbers,
  collectValuesA,
  correlation,
  covariancePopulation,
  covarianceSample,
  fDistCdf,
  gamma,
  gammaDistCdf,
  hypergeometricPmf,
  inverseMonotonic,
  inverseStandardNormal,
  linearRegression,
  logCombination,
  logGamma,
  makeMatrix,
  mean,
  median,
  normalCdf,
  normalPdf,
  poissonPmf,
  quantileExclusive,
  quantileInclusive,
  regularizedBeta,
  scalarFromResult,
  standardDeviationPopulation,
  standardDeviationSample,
  tDistCdf,
  toNonNegativeInteger,
  toNumericValue,
  toStrictPositiveInteger,
  variancePopulation,
  varianceSample,
} from './statisticalHelpers';

function evaluateArgValues(
  arg: ASTNode,
  expandRange: RangeExpander,
  evaluateNode: NodeEvaluator,
): FormulaValue[] | import('../types').FormulaError {
  if (arg.type === ASTNodeType.RANGE) {
    return expandRange(arg);
  }
  if (arg.type === ASTNodeType.ARRAY_LITERAL) {
    return expandRange(arg);
  }
  return [scalarFromResult(evaluateNode(arg) as FormulaResult)];
}

function evaluateArgNumbers(
  arg: ASTNode,
  expandRange: RangeExpander,
  evaluateNode: NodeEvaluator,
): number[] | import('../types').FormulaError {
  const values = evaluateArgValues(arg, expandRange, evaluateNode);
  if (isFormulaError(values)) return values;
  return collectNumbers(values);
}

function evaluatePairedNumberArrays(
  left: ASTNode,
  right: ASTNode,
  expandRange: RangeExpander,
  evaluateNode: NodeEvaluator,
): { leftNumbers: number[]; rightNumbers: number[] } | import('../types').FormulaError {
  const leftNumbers = evaluateArgNumbers(left, expandRange, evaluateNode);
  if (isFormulaError(leftNumbers)) return leftNumbers;
  const rightNumbers = evaluateArgNumbers(right, expandRange, evaluateNode);
  if (isFormulaError(rightNumbers)) return rightNumbers;
  if (leftNumbers.length !== rightNumbers.length || leftNumbers.length === 0) {
    return createError(FormulaErrorType.NA, 'Expected paired numeric arrays of equal length');
  }
  return { leftNumbers, rightNumbers };
}

function getRangeDimensions(node: ASTNode): { rows: number; cols: number } {
  if (node.type !== ASTNodeType.RANGE) {
    return { rows: 1, cols: 1 };
  }
  const range = node as RangeNode;
  const startRow = Math.min(range.start.row, range.end.row);
  const endRow = Math.max(range.start.row, range.end.row);
  const startCol = range.start.column.charCodeAt(0);
  const endCol = range.end.column.charCodeAt(0);
  return {
    rows: endRow - startRow + 1,
    cols: Math.abs(endCol - startCol) + 1,
  };
}

function frequencyCounts(data: number[], bins: number[]): number[] {
  const sortedBins = [...bins].sort((left, right) => left - right);
  const counts = new Array(sortedBins.length + 1).fill(0);
  for (const value of data) {
    const index = sortedBins.findIndex((bin) => value <= bin);
    if (index === -1) counts[counts.length - 1] += 1;
    else counts[index] += 1;
  }
  return counts;
}

function sampleKurtosis(values: number[]): number | import('../types').FormulaError {
  const n = values.length;
  const avg = mean(values);
  const s = standardDeviationSample(values);
  if (s === 0) return createError(FormulaErrorType.DIV_ZERO, 'All values are identical');
  const sum = values.reduce((total, value) => total + ((value - avg) / s) ** 4, 0);
  return ((n * (n + 1)) / ((n - 1) * (n - 2) * (n - 3))) * sum -
    (3 * (n - 1) ** 2) / ((n - 2) * (n - 3));
}

function sampleSkew(values: number[]): number | import('../types').FormulaError {
  const n = values.length;
  const avg = mean(values);
  const s = standardDeviationSample(values);
  if (s === 0) return createError(FormulaErrorType.DIV_ZERO, 'All values are identical');
  const sum = values.reduce((total, value) => total + ((value - avg) / s) ** 3, 0);
  return (n / ((n - 1) * (n - 2))) * sum;
}

function populationSkew(values: number[]): number {
  const avg = mean(values);
  const s = standardDeviationPopulation(values);
  if (s === 0) return 0;
  return values.reduce((total, value) => total + ((value - avg) / s) ** 3, 0) / values.length;
}

function percentRank(values: number[], target: number, exclusive: boolean): number | import('../types').FormulaError {
  const sorted = [...values].sort((left, right) => left - right);
  if (sorted.length === 0) return createError(FormulaErrorType.NUM, 'No numeric values');
  if (target < sorted[0] || target > sorted[sorted.length - 1]) {
    return createError(FormulaErrorType.NA, 'Value not found in array');
  }
  if (exclusive && (target <= sorted[0] || target >= sorted[sorted.length - 1])) {
    return createError(FormulaErrorType.NUM, 'Target is out of range for exclusive percent rank');
  }
  if (!exclusive && target <= sorted[0]) return 0;
  if (!exclusive && target >= sorted[sorted.length - 1]) return 1;

  for (let index = 0; index < sorted.length; index += 1) {
    if (sorted[index] === target) {
      return exclusive
        ? (index + 1) / (sorted.length + 1)
        : index / (sorted.length - 1);
    }
    if (sorted[index] > target) {
      const lower = sorted[index - 1];
      const upper = sorted[index];
      const lowerRank = exclusive
        ? index / (sorted.length + 1)
        : (index - 1) / (sorted.length - 1);
      const upperRank = exclusive
        ? (index + 1) / (sorted.length + 1)
        : index / (sorted.length - 1);
      const ratio = (target - lower) / (upper - lower);
      return lowerRank + ratio * (upperRank - lowerRank);
    }
  }
  return 1;
}

function weibullCdf(value: number, alpha: number, beta: number): number {
  return 1 - Math.exp(-((value / beta) ** alpha));
}

function weibullPdf(value: number, alpha: number, beta: number): number {
  return (alpha / beta) * ((value / beta) ** (alpha - 1)) * Math.exp(-((value / beta) ** alpha));
}

function tDistPdf(value: number, degreesOfFreedom: number): number {
  return (
    gamma((degreesOfFreedom + 1) / 2) /
    (Math.sqrt(degreesOfFreedom * Math.PI) * gamma(degreesOfFreedom / 2)) *
    (1 + (value * value) / degreesOfFreedom) ** (-(degreesOfFreedom + 1) / 2)
  );
}

function fDistPdf(value: number, deg1: number, deg2: number): number {
  if (value <= 0) return 0;
  const half1 = deg1 / 2;
  const half2 = deg2 / 2;
  const logPdf =
    half1 * Math.log(deg1 / deg2) +
    (half1 - 1) * Math.log(value) -
    logGamma(half1) -
    logGamma(half2) +
    logGamma(half1 + half2) -
    (half1 + half2) * Math.log(1 + (deg1 / deg2) * value);
  return Math.exp(logPdf);
}

function chiSquarePdf(value: number, degreesOfFreedom: number): number {
  if (value < 0) return 0;
  const k = degreesOfFreedom / 2;
  return Math.exp((k - 1) * Math.log(value) - value / 2 - k * Math.log(2) - logGamma(k));
}

function betaPdf(value: number, alpha: number, beta: number, lower: number, upper: number): number {
  if (value <= lower || value >= upper) return 0;
  const scaled = (value - lower) / (upper - lower);
  const logPdf =
    (alpha - 1) * Math.log(scaled) +
    (beta - 1) * Math.log(1 - scaled) -
    (alpha + beta - 1) * Math.log(upper - lower) -
    logGamma(alpha) -
    logGamma(beta) +
    logGamma(alpha + beta);
  return Math.exp(logPdf);
}

function gammaPdf(value: number, alpha: number, beta: number): number {
  if (value < 0) return 0;
  return Math.exp(
    (alpha - 1) * Math.log(value) - value / beta - alpha * Math.log(beta) - logGamma(alpha),
  );
}

function logNormPdf(value: number, meanValue: number, standardDeviation: number): number {
  if (value <= 0) return 0;
  const z = (Math.log(value) - meanValue) / standardDeviation;
  return Math.exp(-0.5 * z * z) / (value * standardDeviation * Math.sqrt(2 * Math.PI));
}

function negBinomialPmf(failures: number, successes: number, probability: number): number {
  return Math.exp(
    logCombination(failures + successes - 1, successes - 1) +
      successes * Math.log(probability) +
      failures * Math.log(1 - probability),
  );
}

function fisherPValue(variance1: number, variance2: number, sample1Size: number, sample2Size: number): number {
  const ratio = variance1 / variance2;
  const cdf = fDistCdf(ratio, sample1Size - 1, sample2Size - 1);
  return Math.min(1, 2 * Math.min(cdf, 1 - cdf));
}

const AVEDEV: FunctionDefinition = {
  name: 'AVEDEV',
  minArgs: 1,
  maxArgs: Number.POSITIVE_INFINITY,
  calculate: (args) => {
    const values = collectNumbers(args);
    if (isFormulaError(values)) return values;
    if (values.length === 0) return createError(FormulaErrorType.DIV_ZERO, 'No numeric values');
    const avg = mean(values);
    return values.reduce((sum, value) => sum + Math.abs(value - avg), 0) / values.length;
  },
};

const BETA_DIST: FunctionDefinition = {
  name: 'BETA.DIST',
  minArgs: 4,
  maxArgs: 6,
  calculate: (args) => {
    const x = toNumericValue(args[0]);
    const alpha = toNumericValue(args[1]);
    const beta = toNumericValue(args[2]);
    const cumulative = Boolean(args[3]);
    const lower = args.length >= 5 ? toNumericValue(args[4]) : 0;
    const upper = args.length >= 6 ? toNumericValue(args[5]) : 1;
    if ([x, alpha, beta, lower, upper].some(isFormulaError)) {
      return [x, alpha, beta, lower, upper].find(isFormulaError)!;
    }
    if (alpha <= 0 || beta <= 0 || upper <= lower) {
      return createError(FormulaErrorType.NUM, 'Invalid beta distribution parameters');
    }
    if (x <= lower || x >= upper) {
      return createError(FormulaErrorType.NUM, 'x must lie strictly between A and B');
    }
    const scaled = (x - lower) / (upper - lower);
    return cumulative
      ? regularizedBeta(scaled, alpha, beta)
      : betaPdf(x, alpha, beta, lower, upper);
  },
};

const BETA_INV: FunctionDefinition = {
  name: 'BETA.INV',
  minArgs: 3,
  maxArgs: 5,
  calculate: (args) => {
    const probability = toNumericValue(args[0]);
    const alpha = toNumericValue(args[1]);
    const beta = toNumericValue(args[2]);
    const lower = args.length >= 4 ? toNumericValue(args[3]) : 0;
    const upper = args.length >= 5 ? toNumericValue(args[4]) : 1;
    if ([probability, alpha, beta, lower, upper].some(isFormulaError)) {
      return [probability, alpha, beta, lower, upper].find(isFormulaError)!;
    }
    if (probability < 0 || probability > 1 || alpha <= 0 || beta <= 0 || upper <= lower) {
      return createError(FormulaErrorType.NUM, 'Invalid beta inverse parameters');
    }
    const scaled = inverseMonotonic(probability, 0, 1, (value) => regularizedBeta(value, alpha, beta));
    return lower + scaled * (upper - lower);
  },
};

const BINOM_DIST: FunctionDefinition = {
  name: 'BINOM.DIST',
  minArgs: 4,
  maxArgs: 4,
  calculate: (args) => {
    const successes = toNonNegativeInteger(args[0], 'number_s');
    const trials = toNonNegativeInteger(args[1], 'trials');
    const probability = toNumericValue(args[2]);
    const cumulative = Boolean(args[3]);
    if ([successes, trials, probability].some(isFormulaError)) {
      return [successes, trials, probability].find(isFormulaError)!;
    }
    if (probability < 0 || probability > 1 || successes > trials) {
      return createError(FormulaErrorType.NUM, 'Invalid binomial parameters');
    }
    if (!cumulative) return binomialPmf(successes, trials, probability);
    let total = 0;
    for (let value = 0; value <= successes; value += 1) {
      total += binomialPmf(value, trials, probability);
    }
    return total;
  },
};

const BINOM_DIST_RANGE: FunctionDefinition = {
  name: 'BINOM.DIST.RANGE',
  minArgs: 3,
  maxArgs: 4,
  calculate: (args) => {
    const trials = toNonNegativeInteger(args[0], 'trials');
    const probability = toNumericValue(args[1]);
    const lower = toNonNegativeInteger(args[2], 'number_s');
    const upper = args.length >= 4 ? toNonNegativeInteger(args[3], 'number_s2') : lower;
    if ([trials, probability, lower, upper].some(isFormulaError)) {
      return [trials, probability, lower, upper].find(isFormulaError)!;
    }
    if (probability < 0 || probability > 1 || lower > upper || upper > trials) {
      return createError(FormulaErrorType.NUM, 'Invalid binomial range parameters');
    }
    let total = 0;
    for (let value = lower; value <= upper; value += 1) {
      total += binomialPmf(value, trials, probability);
    }
    return total;
  },
};

const BINOM_INV: FunctionDefinition = {
  name: 'BINOM.INV',
  minArgs: 3,
  maxArgs: 3,
  calculate: (args) => {
    const trials = toNonNegativeInteger(args[0], 'trials');
    const probability = toNumericValue(args[1]);
    const alpha = toNumericValue(args[2]);
    if ([trials, probability, alpha].some(isFormulaError)) {
      return [trials, probability, alpha].find(isFormulaError)!;
    }
    if (probability < 0 || probability > 1 || alpha < 0 || alpha > 1) {
      return createError(FormulaErrorType.NUM, 'Invalid BINOM.INV parameters');
    }
    let cumulative = 0;
    for (let value = 0; value <= trials; value += 1) {
      cumulative += binomialPmf(value, trials, probability);
      if (cumulative >= alpha - 1e-12) return value;
    }
    return trials;
  },
};

const CHISQ_DIST: FunctionDefinition = {
  name: 'CHISQ.DIST',
  minArgs: 3,
  maxArgs: 3,
  calculate: (args) => {
    const x = toNumericValue(args[0]);
    const degFreedom = toStrictPositiveInteger(args[1], 'deg_freedom');
    const cumulative = Boolean(args[2]);
    if ([x, degFreedom].some(isFormulaError)) return [x, degFreedom].find(isFormulaError)!;
    if (x < 0) return createError(FormulaErrorType.NUM, 'x must be non-negative');
    return cumulative ? chiSquareCdf(x, degFreedom) : chiSquarePdf(x, degFreedom);
  },
};

const CHISQ_DIST_RT: FunctionDefinition = {
  name: 'CHISQ.DIST.RT',
  minArgs: 2,
  maxArgs: 2,
  calculate: (args) => {
    const x = toNumericValue(args[0]);
    const degFreedom = toStrictPositiveInteger(args[1], 'deg_freedom');
    if ([x, degFreedom].some(isFormulaError)) return [x, degFreedom].find(isFormulaError)!;
    if (x < 0) return createError(FormulaErrorType.NUM, 'x must be non-negative');
    return 1 - chiSquareCdf(x, degFreedom);
  },
};

const CHISQ_INV: FunctionDefinition = {
  name: 'CHISQ.INV',
  minArgs: 2,
  maxArgs: 2,
  calculate: (args) => {
    const probability = toNumericValue(args[0]);
    const degFreedom = toStrictPositiveInteger(args[1], 'deg_freedom');
    if ([probability, degFreedom].some(isFormulaError)) return [probability, degFreedom].find(isFormulaError)!;
    if (probability < 0 || probability > 1) return createError(FormulaErrorType.NUM, 'Probability must be between 0 and 1');
    let high = degFreedom;
    while (chiSquareCdf(high, degFreedom) < probability) high *= 2;
    return inverseMonotonic(probability, 0, high, (value) => chiSquareCdf(value, degFreedom));
  },
};

const CHISQ_INV_RT: FunctionDefinition = {
  name: 'CHISQ.INV.RT',
  minArgs: 2,
  maxArgs: 2,
  calculate: (args) => {
    const probability = toNumericValue(args[0]);
    const degFreedom = toStrictPositiveInteger(args[1], 'deg_freedom');
    if ([probability, degFreedom].some(isFormulaError)) return [probability, degFreedom].find(isFormulaError)!;
    if (probability < 0 || probability > 1) return createError(FormulaErrorType.NUM, 'Probability must be between 0 and 1');
    let high = degFreedom;
    while (1 - chiSquareCdf(high, degFreedom) > probability) high *= 2;
    return inverseMonotonic(1 - probability, 0, high, (value) => chiSquareCdf(value, degFreedom));
  },
};

const CHISQ_TEST: FunctionDefinition = {
  name: 'CHISQ.TEST',
  minArgs: 2,
  maxArgs: 2,
  calculate: () => createError(FormulaErrorType.VALUE),
  calculateWithRanges: (args, expandRange, evaluateNode) => {
    const actual = evaluateArgValues(args[0], expandRange, evaluateNode);
    if (isFormulaError(actual)) return actual;
    const expected = evaluateArgValues(args[1], expandRange, evaluateNode);
    if (isFormulaError(expected)) return expected;
    if (actual.length !== expected.length || actual.length === 0) {
      return createError(FormulaErrorType.NA, 'Actual and expected ranges must have the same size');
    }
    let chiSquare = 0;
    for (let index = 0; index < actual.length; index += 1) {
      const observed = toNumericValue(actual[index]);
      const exp = toNumericValue(expected[index]);
      if (isFormulaError(observed)) return observed;
      if (isFormulaError(exp)) return exp;
      if (exp <= 0) return createError(FormulaErrorType.DIV_ZERO, 'Expected values must be positive');
      chiSquare += ((observed - exp) ** 2) / exp;
    }
    const actualDims = getRangeDimensions(args[0]);
    const expectedDims = getRangeDimensions(args[1]);
    const rows = Math.max(actualDims.rows, expectedDims.rows);
    const cols = Math.max(actualDims.cols, expectedDims.cols);
    const degreesOfFreedom = Math.max(1, (rows - 1) * (cols - 1));
    return 1 - chiSquareCdf(chiSquare, degreesOfFreedom);
  },
};

const CONFIDENCE_NORM: FunctionDefinition = {
  name: 'CONFIDENCE.NORM',
  minArgs: 3,
  maxArgs: 3,
  calculate: (args) => {
    const alpha = toNumericValue(args[0]);
    const standardDev = toNumericValue(args[1]);
    const size = toStrictPositiveInteger(args[2], 'size');
    if ([alpha, standardDev, size].some(isFormulaError)) return [alpha, standardDev, size].find(isFormulaError)!;
    if (alpha <= 0 || alpha >= 1 || standardDev <= 0) return createError(FormulaErrorType.NUM, 'Invalid CONFIDENCE.NORM parameters');
    return inverseStandardNormal(1 - alpha / 2) * standardDev / Math.sqrt(size);
  },
};

const CONFIDENCE_T: FunctionDefinition = {
  name: 'CONFIDENCE.T',
  minArgs: 3,
  maxArgs: 3,
  calculate: (args) => {
    const alpha = toNumericValue(args[0]);
    const standardDev = toNumericValue(args[1]);
    const size = toStrictPositiveInteger(args[2], 'size');
    if ([alpha, standardDev, size].some(isFormulaError)) return [alpha, standardDev, size].find(isFormulaError)!;
    if (alpha <= 0 || alpha >= 1 || standardDev <= 0) return createError(FormulaErrorType.NUM, 'Invalid CONFIDENCE.T parameters');
    if (size === 1) return createError(FormulaErrorType.DIV_ZERO, 'size must be at least 2');
    if (size < 2) return createError(FormulaErrorType.NUM, 'Invalid CONFIDENCE.T parameters');
    const tCritical = inverseMonotonic(1 - alpha / 2, -100, 100, (value) => tDistCdf(value, size - 1));
    return Math.abs(tCritical) * standardDev / Math.sqrt(size);
  },
};

const CORREL: FunctionDefinition = {
  name: 'CORREL',
  minArgs: 2,
  maxArgs: 2,
  calculate: () => createError(FormulaErrorType.VALUE),
  calculateWithRanges: (args, expandRange, evaluateNode) => {
    const paired = evaluatePairedNumberArrays(args[0], args[1], expandRange, evaluateNode);
    if (isFormulaError(paired)) return paired;
    if (paired.leftNumbers.length <= 1) return createError(FormulaErrorType.DIV_ZERO, 'CORREL requires at least two paired values');
    const sdX = standardDeviationSample(paired.leftNumbers);
    const sdY = standardDeviationSample(paired.rightNumbers);
    if (sdX === 0 || sdY === 0) return createError(FormulaErrorType.DIV_ZERO, 'Standard deviation is zero');
    return correlation(paired.leftNumbers, paired.rightNumbers);
  },
};

const COVARIANCE_P: FunctionDefinition = {
  name: 'COVARIANCE.P',
  minArgs: 2,
  maxArgs: 2,
  calculate: () => createError(FormulaErrorType.VALUE),
  calculateWithRanges: (args, expandRange, evaluateNode) => {
    const paired = evaluatePairedNumberArrays(args[0], args[1], expandRange, evaluateNode);
    if (isFormulaError(paired)) return paired;
    return covariancePopulation(paired.leftNumbers, paired.rightNumbers);
  },
};

const COVARIANCE_S: FunctionDefinition = {
  name: 'COVARIANCE.S',
  minArgs: 2,
  maxArgs: 2,
  calculate: () => createError(FormulaErrorType.VALUE),
  calculateWithRanges: (args, expandRange, evaluateNode) => {
    const paired = evaluatePairedNumberArrays(args[0], args[1], expandRange, evaluateNode);
    if (isFormulaError(paired)) return paired;
    if (paired.leftNumbers.length < 2) return createError(FormulaErrorType.DIV_ZERO, 'Need at least two paired values');
    return covarianceSample(paired.leftNumbers, paired.rightNumbers);
  },
};

const DEVSQ: FunctionDefinition = {
  name: 'DEVSQ',
  minArgs: 1,
  maxArgs: Number.POSITIVE_INFINITY,
  calculate: (args) => {
    const values = collectNumbers(args);
    if (isFormulaError(values)) return values;
    if (values.length === 0) return 0;
    const avg = mean(values);
    return values.reduce((sum, value) => sum + (value - avg) ** 2, 0);
  },
};

const EXPON_DIST: FunctionDefinition = {
  name: 'EXPON.DIST',
  minArgs: 3,
  maxArgs: 3,
  calculate: (args) => {
    const x = toNumericValue(args[0]);
    const lambda = toNumericValue(args[1]);
    const cumulative = Boolean(args[2]);
    if ([x, lambda].some(isFormulaError)) return [x, lambda].find(isFormulaError)!;
    if (x < 0 || lambda <= 0) return createError(FormulaErrorType.NUM, 'Invalid EXPON.DIST parameters');
    return cumulative ? 1 - Math.exp(-lambda * x) : lambda * Math.exp(-lambda * x);
  },
};

const F_DIST: FunctionDefinition = {
  name: 'F.DIST',
  minArgs: 4,
  maxArgs: 4,
  calculate: (args) => {
    const x = toNumericValue(args[0]);
    const deg1 = toStrictPositiveInteger(args[1], 'deg_freedom1');
    const deg2 = toStrictPositiveInteger(args[2], 'deg_freedom2');
    const cumulative = Boolean(args[3]);
    if ([x, deg1, deg2].some(isFormulaError)) return [x, deg1, deg2].find(isFormulaError)!;
    if (x < 0) return createError(FormulaErrorType.NUM, 'x must be non-negative');
    return cumulative ? fDistCdf(x, deg1, deg2) : fDistPdf(x, deg1, deg2);
  },
};

const F_DIST_RT: FunctionDefinition = {
  name: 'F.DIST.RT',
  minArgs: 3,
  maxArgs: 3,
  calculate: (args) => {
    const x = toNumericValue(args[0]);
    const deg1 = toStrictPositiveInteger(args[1], 'deg_freedom1');
    const deg2 = toStrictPositiveInteger(args[2], 'deg_freedom2');
    if ([x, deg1, deg2].some(isFormulaError)) return [x, deg1, deg2].find(isFormulaError)!;
    if (x < 0) return createError(FormulaErrorType.NUM, 'x must be non-negative');
    return 1 - fDistCdf(x, deg1, deg2);
  },
};

const F_INV: FunctionDefinition = {
  name: 'F.INV',
  minArgs: 3,
  maxArgs: 3,
  calculate: (args) => {
    const probability = toNumericValue(args[0]);
    const deg1 = toStrictPositiveInteger(args[1], 'deg_freedom1');
    const deg2 = toStrictPositiveInteger(args[2], 'deg_freedom2');
    if ([probability, deg1, deg2].some(isFormulaError)) return [probability, deg1, deg2].find(isFormulaError)!;
    if (probability < 0 || probability > 1) return createError(FormulaErrorType.NUM, 'Probability must be between 0 and 1');
    let high = 1;
    while (fDistCdf(high, deg1, deg2) < probability) high *= 2;
    return inverseMonotonic(probability, 0, high, (value) => fDistCdf(value, deg1, deg2));
  },
};

const F_INV_RT: FunctionDefinition = {
  name: 'F.INV.RT',
  minArgs: 3,
  maxArgs: 3,
  calculate: (args) => {
    const probability = toNumericValue(args[0]);
    const deg1 = toStrictPositiveInteger(args[1], 'deg_freedom1');
    const deg2 = toStrictPositiveInteger(args[2], 'deg_freedom2');
    if ([probability, deg1, deg2].some(isFormulaError)) return [probability, deg1, deg2].find(isFormulaError)!;
    if (probability < 0 || probability > 1) return createError(FormulaErrorType.NUM, 'Probability must be between 0 and 1');
    let high = 1;
    while (1 - fDistCdf(high, deg1, deg2) > probability) high *= 2;
    return inverseMonotonic(1 - probability, 0, high, (value) => fDistCdf(value, deg1, deg2));
  },
};

const F_TEST: FunctionDefinition = {
  name: 'F.TEST',
  minArgs: 2,
  maxArgs: 2,
  calculate: () => createError(FormulaErrorType.VALUE),
  calculateWithRanges: (args, expandRange, evaluateNode) => {
    const leftNumbers = evaluateArgNumbers(args[0], expandRange, evaluateNode);
    if (isFormulaError(leftNumbers)) return leftNumbers;
    const rightNumbers = evaluateArgNumbers(args[1], expandRange, evaluateNode);
    if (isFormulaError(rightNumbers)) return rightNumbers;
    if (leftNumbers.length <= 1 || rightNumbers.length <= 1) {
      return createError(FormulaErrorType.DIV_ZERO, 'Need at least two values in each sample');
    }
    const vx = varianceSample(leftNumbers);
    const vy = varianceSample(rightNumbers);
    if (vx === 0 || vy === 0) return createError(FormulaErrorType.DIV_ZERO, 'Variance is zero');
    return fisherPValue(vx, vy, leftNumbers.length, rightNumbers.length);
  },
};

const FISHER: FunctionDefinition = {
  name: 'FISHER',
  minArgs: 1,
  maxArgs: 1,
  calculate: (args) => {
    const value = toNumericValue(args[0]);
    if (isFormulaError(value)) return value;
    if (value <= -1 || value >= 1) return createError(FormulaErrorType.NUM, 'Value must be between -1 and 1');
    return 0.5 * Math.log((1 + value) / (1 - value));
  },
};

const FISHERINV: FunctionDefinition = {
  name: 'FISHERINV',
  minArgs: 1,
  maxArgs: 1,
  calculate: (args) => {
    const value = toNumericValue(args[0]);
    if (isFormulaError(value)) return value;
    const expValue = Math.exp(2 * value);
    return (expValue - 1) / (expValue + 1);
  },
};

const FORECAST_LINEAR: FunctionDefinition = {
  name: 'FORECAST.LINEAR',
  minArgs: 3,
  maxArgs: 3,
  calculate: () => createError(FormulaErrorType.VALUE),
  calculateWithRanges: (args, expandRange, evaluateNode) => {
    const x = toNumericValue(scalarFromResult(evaluateNode(args[0]) as FormulaResult));
    if (isFormulaError(x)) return x;
    const paired = evaluatePairedNumberArrays(args[1], args[2], expandRange, evaluateNode);
    if (isFormulaError(paired)) return paired;
    const regression = linearRegression(paired.rightNumbers, paired.leftNumbers);
    if (isFormulaError(regression)) return regression;
    return regression.intercept + regression.slope * x;
  },
};

const FREQUENCY: FunctionDefinition = {
  name: 'FREQUENCY',
  minArgs: 2,
  maxArgs: 2,
  calculate: () => createError(FormulaErrorType.VALUE),
  calculateWithRanges: (args, expandRange, evaluateNode) => {
    const data = evaluateArgNumbers(args[0], expandRange, evaluateNode);
    if (isFormulaError(data)) return data;
    const bins = evaluateArgNumbers(args[1], expandRange, evaluateNode);
    if (isFormulaError(bins)) return bins;
    const counts = frequencyCounts(data, bins);
    return makeMatrix(counts.map((value) => [value]));
  },
};

const GAMMA_FN: FunctionDefinition = {
  name: 'GAMMA',
  minArgs: 1,
  maxArgs: 1,
  calculate: (args) => {
    const value = toNumericValue(args[0]);
    if (isFormulaError(value)) return value;
    if (value <= 0 && Math.floor(value) === value) {
      return createError(FormulaErrorType.NUM, 'GAMMA is undefined for non-positive integers');
    }
    // Negative non-integers: the log-gamma path can't take a log of a negative
    // sine, so use Euler's reflection formula Γ(v)=π/(sin(πv)·Γ(1−v)) directly.
    if (value < 0) {
      return Math.PI / (Math.sin(Math.PI * value) * gamma(1 - value));
    }
    return gamma(value);
  },
};

const GAMMA_DIST: FunctionDefinition = {
  name: 'GAMMA.DIST',
  minArgs: 4,
  maxArgs: 4,
  calculate: (args) => {
    const x = toNumericValue(args[0]);
    const alpha = toNumericValue(args[1]);
    const beta = toNumericValue(args[2]);
    const cumulative = Boolean(args[3]);
    if ([x, alpha, beta].some(isFormulaError)) return [x, alpha, beta].find(isFormulaError)!;
    if (x < 0 || alpha <= 0 || beta <= 0) return createError(FormulaErrorType.NUM, 'Invalid GAMMA.DIST parameters');
    return cumulative ? gammaDistCdf(x, alpha, beta) : gammaPdf(x, alpha, beta);
  },
};

const GAMMA_INV: FunctionDefinition = {
  name: 'GAMMA.INV',
  minArgs: 3,
  maxArgs: 3,
  calculate: (args) => {
    const probability = toNumericValue(args[0]);
    const alpha = toNumericValue(args[1]);
    const beta = toNumericValue(args[2]);
    if ([probability, alpha, beta].some(isFormulaError)) return [probability, alpha, beta].find(isFormulaError)!;
    if (probability < 0 || probability > 1 || alpha <= 0 || beta <= 0) {
      return createError(FormulaErrorType.NUM, 'Invalid GAMMA.INV parameters');
    }
    let high = Math.max(1, alpha * beta);
    while (gammaDistCdf(high, alpha, beta) < probability) high *= 2;
    return inverseMonotonic(probability, 0, high, (value) => gammaDistCdf(value, alpha, beta));
  },
};

const GAMMALN: FunctionDefinition = {
  name: 'GAMMALN',
  minArgs: 1,
  maxArgs: 1,
  calculate: (args) => {
    const value = toNumericValue(args[0]);
    if (isFormulaError(value)) return value;
    if (value <= 0) return createError(FormulaErrorType.NUM, 'Value must be positive');
    return logGamma(value);
  },
};

const GAMMALN_PRECISE: FunctionDefinition = {
  name: 'GAMMALN.PRECISE',
  minArgs: 1,
  maxArgs: 1,
  calculate: (args) => GAMMALN.calculate(args, () => null),
};

const GAUSS: FunctionDefinition = {
  name: 'GAUSS',
  minArgs: 1,
  maxArgs: 1,
  calculate: (args) => {
    const value = toNumericValue(args[0]);
    if (isFormulaError(value)) return value;
    return normalCdf(value) - 0.5;
  },
};

const GEOMEAN: FunctionDefinition = {
  name: 'GEOMEAN',
  minArgs: 1,
  maxArgs: Number.POSITIVE_INFINITY,
  calculate: (args) => {
    const values = collectNumbers(args);
    if (isFormulaError(values)) return values;
    if (values.length === 0) return createError(FormulaErrorType.NUM, 'GEOMEAN requires at least one value');
    if (values.some((value) => value <= 0)) return createError(FormulaErrorType.NUM, 'GEOMEAN requires positive values');
    return Math.exp(values.reduce((sum, value) => sum + Math.log(value), 0) / values.length);
  },
};

const GROWTH: FunctionDefinition = {
  name: 'GROWTH',
  minArgs: 1,
  maxArgs: 4,
  calculate: () => createError(FormulaErrorType.VALUE),
  calculateWithRanges: (args, expandRange, evaluateNode) => {
    const knownY = evaluateArgNumbers(args[0], expandRange, evaluateNode);
    if (isFormulaError(knownY)) return knownY;
    if (knownY.some((value) => value <= 0)) return createError(FormulaErrorType.NUM, 'GROWTH requires positive known_y values');
    const knownX = args.length >= 2 ? evaluateArgNumbers(args[1], expandRange, evaluateNode) : knownY.map((_, index) => index + 1);
    if (isFormulaError(knownX)) return knownX;
    const newX = args.length >= 3 ? evaluateArgNumbers(args[2], expandRange, evaluateNode) : knownX;
    if (isFormulaError(newX)) return newX;
    const regression = linearRegression(knownX, knownY.map((value) => Math.log(value)));
    if (isFormulaError(regression)) return regression;
    const predicted = newX.map((value) => Math.exp(regression.intercept + regression.slope * value));
    return predicted.length === 1 ? predicted[0] : makeMatrix(predicted.map((value) => [value]));
  },
};

const HARMEAN: FunctionDefinition = {
  name: 'HARMEAN',
  minArgs: 1,
  maxArgs: Number.POSITIVE_INFINITY,
  calculate: (args) => {
    const values = collectNumbers(args);
    if (isFormulaError(values)) return values;
    if (values.length === 0) return createError(FormulaErrorType.NUM, 'HARMEAN requires at least one value');
    if (values.some((value) => value <= 0)) return createError(FormulaErrorType.NUM, 'HARMEAN requires positive values');
    return values.length / values.reduce((sum, value) => sum + 1 / value, 0);
  },
};

const HYPGEOM_DIST: FunctionDefinition = {
  name: 'HYPGEOM.DIST',
  minArgs: 5,
  maxArgs: 5,
  calculate: (args) => {
    const sampleS = toNonNegativeInteger(args[0], 'sample_s');
    const numberSample = toNonNegativeInteger(args[1], 'number_sample');
    const populationS = toNonNegativeInteger(args[2], 'population_s');
    const numberPop = toStrictPositiveInteger(args[3], 'number_pop');
    const cumulative = Boolean(args[4]);
    if ([sampleS, numberSample, populationS, numberPop].some(isFormulaError)) {
      return [sampleS, numberSample, populationS, numberPop].find(isFormulaError)!;
    }
    if (populationS > numberPop || numberSample > numberPop) {
      return createError(FormulaErrorType.NUM, 'Invalid hypergeometric parameters');
    }
    if (!cumulative) {
      return hypergeometricPmf(sampleS, numberSample, populationS, numberPop);
    }
    let total = 0;
    for (let value = 0; value <= sampleS; value += 1) {
      total += hypergeometricPmf(value, numberSample, populationS, numberPop);
    }
    return total;
  },
};

const INTERCEPT: FunctionDefinition = {
  name: 'INTERCEPT',
  minArgs: 2,
  maxArgs: 2,
  calculate: () => createError(FormulaErrorType.VALUE),
  calculateWithRanges: (args, expandRange, evaluateNode) => {
    const paired = evaluatePairedNumberArrays(args[0], args[1], expandRange, evaluateNode);
    if (isFormulaError(paired)) return paired;
    const regression = linearRegression(paired.rightNumbers, paired.leftNumbers);
    if (isFormulaError(regression)) return regression;
    return regression.intercept;
  },
};

const KURT: FunctionDefinition = {
  name: 'KURT',
  minArgs: 1,
  maxArgs: Number.POSITIVE_INFINITY,
  calculate: (args) => {
    const values = collectNumbers(args);
    if (isFormulaError(values)) return values;
    if (values.length < 4) return createError(FormulaErrorType.DIV_ZERO, 'KURT requires at least four values');
    const result = sampleKurtosis(values);
    if (isFormulaError(result)) return result;
    return result;
  },
};

const LARGE: FunctionDefinition = {
  name: 'LARGE',
  minArgs: 2,
  maxArgs: 2,
  calculate: () => createError(FormulaErrorType.VALUE),
  calculateWithRanges: (args, expandRange, evaluateNode) => {
    const values = evaluateArgNumbers(args[0], expandRange, evaluateNode);
    if (isFormulaError(values)) return values;
    const k = toStrictPositiveInteger(
      scalarFromResult(evaluateNode(args[1]) as FormulaResult),
      'k',
    );
    if (isFormulaError(k)) return k;
    if (k > values.length) return createError(FormulaErrorType.NUM, 'k is out of range');
    return [...values].sort((left, right) => right - left)[k - 1];
  },
};

const LINEST: FunctionDefinition = {
  name: 'LINEST',
  minArgs: 1,
  maxArgs: 4,
  calculate: () => createError(FormulaErrorType.VALUE),
  calculateWithRanges: (args, expandRange, evaluateNode) => {
    const knownY = evaluateArgNumbers(args[0], expandRange, evaluateNode);
    if (isFormulaError(knownY)) return knownY;
    const knownX = args.length >= 2 ? evaluateArgNumbers(args[1], expandRange, evaluateNode) : knownY.map((_, index) => index + 1);
    if (isFormulaError(knownX)) return knownX;
    const regression = linearRegression(knownX, knownY);
    if (isFormulaError(regression)) return regression;
    return makeMatrix([[regression.slope, regression.intercept]]);
  },
};

const LOGEST: FunctionDefinition = {
  name: 'LOGEST',
  minArgs: 1,
  maxArgs: 4,
  calculate: () => createError(FormulaErrorType.VALUE),
  calculateWithRanges: (args, expandRange, evaluateNode) => {
    const knownY = evaluateArgNumbers(args[0], expandRange, evaluateNode);
    if (isFormulaError(knownY)) return knownY;
    if (knownY.some((value) => value <= 0)) return createError(FormulaErrorType.NUM, 'LOGEST requires positive known_y values');
    const knownX = args.length >= 2 ? evaluateArgNumbers(args[1], expandRange, evaluateNode) : knownY.map((_, index) => index + 1);
    if (isFormulaError(knownX)) return knownX;
    const regression = linearRegression(knownX, knownY.map((value) => Math.log(value)));
    if (isFormulaError(regression)) return regression;
    return makeMatrix([[Math.exp(regression.slope), Math.exp(regression.intercept)]]);
  },
};

const LOGNORM_DIST: FunctionDefinition = {
  name: 'LOGNORM.DIST',
  minArgs: 4,
  maxArgs: 4,
  calculate: (args) => {
    const x = toNumericValue(args[0]);
    const meanValue = toNumericValue(args[1]);
    const standardDeviation = toNumericValue(args[2]);
    const cumulative = Boolean(args[3]);
    if ([x, meanValue, standardDeviation].some(isFormulaError)) return [x, meanValue, standardDeviation].find(isFormulaError)!;
    if (x <= 0 || standardDeviation <= 0) return createError(FormulaErrorType.NUM, 'Invalid LOGNORM.DIST parameters');
    const z = (Math.log(x) - meanValue) / standardDeviation;
    return cumulative ? normalCdf(z) : logNormPdf(x, meanValue, standardDeviation);
  },
};

const LOGNORM_INV: FunctionDefinition = {
  name: 'LOGNORM.INV',
  minArgs: 3,
  maxArgs: 3,
  calculate: (args) => {
    const probability = toNumericValue(args[0]);
    const meanValue = toNumericValue(args[1]);
    const standardDeviation = toNumericValue(args[2]);
    if ([probability, meanValue, standardDeviation].some(isFormulaError)) return [probability, meanValue, standardDeviation].find(isFormulaError)!;
    if (probability <= 0 || probability >= 1 || standardDeviation <= 0) return createError(FormulaErrorType.NUM, 'Invalid LOGNORM.INV parameters');
    return Math.exp(meanValue + standardDeviation * inverseStandardNormal(probability));
  },
};

const MEDIAN: FunctionDefinition = {
  name: 'MEDIAN',
  minArgs: 1,
  maxArgs: Number.POSITIVE_INFINITY,
  calculate: (args) => {
    const values = collectNumbers(args);
    if (isFormulaError(values)) return values;
    if (values.length === 0) return createError(FormulaErrorType.NUM, 'No numeric values');
    return median(values);
  },
};

const MODE_MULT: FunctionDefinition = {
  name: 'MODE.MULT',
  minArgs: 1,
  maxArgs: Number.POSITIVE_INFINITY,
  calculate: (args) => {
    const values = collectNumbers(args);
    if (isFormulaError(values)) return values;
    const counts = new Map<number, number>();
    for (const value of values) {
      counts.set(value, (counts.get(value) ?? 0) + 1);
    }
    const maxCount = Math.max(...counts.values(), 0);
    if (maxCount <= 1) return createError(FormulaErrorType.NA, 'No mode');
    // Excel returns modes in FIRST-OCCURRENCE order (not sorted); the Map
    // preserves insertion = first-seen order, so don't re-sort.
    const modes = [...counts.entries()]
      .filter(([, count]) => count === maxCount)
      .map(([value]) => value);
    return makeMatrix(modes.map((value) => [value]));
  },
};

const MODE_SNGL: FunctionDefinition = {
  name: 'MODE.SNGL',
  minArgs: 1,
  maxArgs: Number.POSITIVE_INFINITY,
  calculate: (args) => {
    const result = MODE_MULT.calculate(args, () => null);
    if (isFormulaError(result)) return result;
    return scalarFromResult(result);
  },
};

const NEGBINOM_DIST: FunctionDefinition = {
  name: 'NEGBINOM.DIST',
  minArgs: 4,
  maxArgs: 4,
  calculate: (args) => {
    const failures = toNonNegativeInteger(args[0], 'number_f');
    const successes = toStrictPositiveInteger(args[1], 'number_s');
    const probability = toNumericValue(args[2]);
    const cumulative = Boolean(args[3]);
    if ([failures, successes, probability].some(isFormulaError)) return [failures, successes, probability].find(isFormulaError)!;
    if (probability <= 0 || probability > 1) return createError(FormulaErrorType.NUM, 'Probability must be in (0,1]');
    if (!cumulative) return negBinomialPmf(failures, successes, probability);
    let total = 0;
    for (let value = 0; value <= failures; value += 1) {
      total += negBinomialPmf(value, successes, probability);
    }
    return total;
  },
};

const NORM_DIST: FunctionDefinition = {
  name: 'NORM.DIST',
  minArgs: 4,
  maxArgs: 4,
  calculate: (args) => {
    const x = toNumericValue(args[0]);
    const meanValue = toNumericValue(args[1]);
    const standardDeviation = toNumericValue(args[2]);
    const cumulative = Boolean(args[3]);
    if ([x, meanValue, standardDeviation].some(isFormulaError)) return [x, meanValue, standardDeviation].find(isFormulaError)!;
    if (standardDeviation <= 0) return createError(FormulaErrorType.NUM, 'Standard deviation must be positive');
    return cumulative
      ? normalCdf(x, meanValue, standardDeviation)
      : normalPdf(x, meanValue, standardDeviation);
  },
};

const NORM_INV: FunctionDefinition = {
  name: 'NORM.INV',
  minArgs: 3,
  maxArgs: 3,
  calculate: (args) => {
    const probability = toNumericValue(args[0]);
    const meanValue = toNumericValue(args[1]);
    const standardDeviation = toNumericValue(args[2]);
    if ([probability, meanValue, standardDeviation].some(isFormulaError)) return [probability, meanValue, standardDeviation].find(isFormulaError)!;
    if (probability <= 0 || probability >= 1 || standardDeviation <= 0) return createError(FormulaErrorType.NUM, 'Invalid NORM.INV parameters');
    return meanValue + standardDeviation * inverseStandardNormal(probability);
  },
};

const NORM_S_DIST: FunctionDefinition = {
  name: 'NORM.S.DIST',
  minArgs: 2,
  maxArgs: 2,
  calculate: (args) => {
    const z = toNumericValue(args[0]);
    if (isFormulaError(z)) return z;
    return Boolean(args[1]) ? normalCdf(z) : normalPdf(z);
  },
};

const NORM_S_INV: FunctionDefinition = {
  name: 'NORM.S.INV',
  minArgs: 1,
  maxArgs: 1,
  calculate: (args) => {
    const probability = toNumericValue(args[0]);
    if (isFormulaError(probability)) return probability;
    if (probability <= 0 || probability >= 1) return createError(FormulaErrorType.NUM, 'Probability must be between 0 and 1');
    return inverseStandardNormal(probability);
  },
};

const PEARSON: FunctionDefinition = {
  name: 'PEARSON',
  minArgs: 2,
  maxArgs: 2,
  calculate: () => createError(FormulaErrorType.VALUE),
  calculateWithRanges: CORREL.calculateWithRanges as typeof CORREL.calculateWithRanges,
};

const PERCENTILE_EXC: FunctionDefinition = {
  name: 'PERCENTILE.EXC',
  minArgs: 2,
  maxArgs: 2,
  calculate: () => createError(FormulaErrorType.VALUE),
  calculateWithRanges: (args, expandRange, evaluateNode) => {
    const values = evaluateArgNumbers(args[0], expandRange, evaluateNode);
    if (isFormulaError(values)) return values;
    const percentile = toNumericValue(
      scalarFromResult(evaluateNode(args[1]) as FormulaResult),
    );
    if (isFormulaError(percentile)) return percentile;
    if (percentile <= 0 || percentile >= 1) return createError(FormulaErrorType.NUM, 'Probability must be between 0 and 1');
    return quantileExclusive(values, percentile);
  },
};

const PERCENTILE_INC: FunctionDefinition = {
  name: 'PERCENTILE.INC',
  minArgs: 2,
  maxArgs: 2,
  calculate: () => createError(FormulaErrorType.VALUE),
  calculateWithRanges: (args, expandRange, evaluateNode) => {
    const values = evaluateArgNumbers(args[0], expandRange, evaluateNode);
    if (isFormulaError(values)) return values;
    const percentile = toNumericValue(
      scalarFromResult(evaluateNode(args[1]) as FormulaResult),
    );
    if (isFormulaError(percentile)) return percentile;
    if (percentile < 0 || percentile > 1) return createError(FormulaErrorType.NUM, 'Probability must be between 0 and 1');
    return quantileInclusive(values, percentile);
  },
};

const PERCENTRANK_EXC: FunctionDefinition = {
  name: 'PERCENTRANK.EXC',
  minArgs: 2,
  maxArgs: 3,
  calculate: () => createError(FormulaErrorType.VALUE),
  calculateWithRanges: (args, expandRange, evaluateNode) => {
    const values = evaluateArgNumbers(args[0], expandRange, evaluateNode);
    if (isFormulaError(values)) return values;
    const x = toNumericValue(scalarFromResult(evaluateNode(args[1]) as FormulaResult));
    if (isFormulaError(x)) return x;
    return percentRank(values, x, true);
  },
};

const PERCENTRANK_INC: FunctionDefinition = {
  name: 'PERCENTRANK.INC',
  minArgs: 2,
  maxArgs: 3,
  calculate: () => createError(FormulaErrorType.VALUE),
  calculateWithRanges: (args, expandRange, evaluateNode) => {
    const values = evaluateArgNumbers(args[0], expandRange, evaluateNode);
    if (isFormulaError(values)) return values;
    const x = toNumericValue(scalarFromResult(evaluateNode(args[1]) as FormulaResult));
    if (isFormulaError(x)) return x;
    return percentRank(values, x, false);
  },
};

const PERMUT: FunctionDefinition = {
  name: 'PERMUT',
  minArgs: 2,
  maxArgs: 2,
  calculate: (args) => {
    const number = toNonNegativeInteger(args[0], 'number');
    const chosen = toNonNegativeInteger(args[1], 'number_chosen');
    if ([number, chosen].some(isFormulaError)) return [number, chosen].find(isFormulaError)!;
    if (chosen > number) return createError(FormulaErrorType.NUM, 'number_chosen cannot exceed number');
    return Math.round(Math.exp(logGamma(number + 1) - logGamma(number - chosen + 1)));
  },
};

const PERMUTATIONA: FunctionDefinition = {
  name: 'PERMUTATIONA',
  minArgs: 2,
  maxArgs: 2,
  calculate: (args) => {
    const number = toNonNegativeInteger(args[0], 'number');
    const chosen = toNonNegativeInteger(args[1], 'number_chosen');
    if ([number, chosen].some(isFormulaError)) return [number, chosen].find(isFormulaError)!;
    return number ** chosen;
  },
};

const PHI: FunctionDefinition = {
  name: 'PHI',
  minArgs: 1,
  maxArgs: 1,
  calculate: (args) => {
    const value = toNumericValue(args[0]);
    if (isFormulaError(value)) return value;
    return normalPdf(value);
  },
};

const POISSON_DIST: FunctionDefinition = {
  name: 'POISSON.DIST',
  minArgs: 3,
  maxArgs: 3,
  calculate: (args) => {
    const x = toNonNegativeInteger(args[0], 'x');
    const meanValue = toNumericValue(args[1]);
    const cumulative = Boolean(args[2]);
    if ([x, meanValue].some(isFormulaError)) return [x, meanValue].find(isFormulaError)!;
    if (meanValue < 0) return createError(FormulaErrorType.NUM, 'mean must be non-negative');
    if (!cumulative) return poissonPmf(x, meanValue);
    let total = 0;
    for (let value = 0; value <= x; value += 1) {
      total += poissonPmf(value, meanValue);
    }
    return total;
  },
};

const PROB: FunctionDefinition = {
  name: 'PROB',
  minArgs: 3,
  maxArgs: 4,
  calculate: () => createError(FormulaErrorType.VALUE),
  calculateWithRanges: (args, expandRange, evaluateNode) => {
    const xValues = evaluateArgNumbers(args[0], expandRange, evaluateNode);
    if (isFormulaError(xValues)) return xValues;
    const probabilities = evaluateArgNumbers(args[1], expandRange, evaluateNode);
    if (isFormulaError(probabilities)) return probabilities;
    if (xValues.length !== probabilities.length || xValues.length === 0) {
      return createError(FormulaErrorType.NA, 'x_range and prob_range must have the same size');
    }
    const lower = toNumericValue(scalarFromResult(evaluateNode(args[2]) as FormulaResult));
    if (isFormulaError(lower)) return lower;
    const upper = args.length >= 4
      ? toNumericValue(scalarFromResult(evaluateNode(args[3]) as FormulaResult))
      : lower;
    if (isFormulaError(upper)) return upper;
    let total = 0;
    for (let index = 0; index < xValues.length; index += 1) {
      if (xValues[index] >= lower && xValues[index] <= upper) {
        total += probabilities[index];
      }
    }
    return total;
  },
};

const QUARTILE_EXC: FunctionDefinition = {
  name: 'QUARTILE.EXC',
  minArgs: 2,
  maxArgs: 2,
  calculate: () => createError(FormulaErrorType.VALUE),
  calculateWithRanges: (args, expandRange, evaluateNode) => {
    const values = evaluateArgNumbers(args[0], expandRange, evaluateNode);
    if (isFormulaError(values)) return values;
    const quart = toNumericValue(scalarFromResult(evaluateNode(args[1]) as FormulaResult));
    if (isFormulaError(quart)) return quart;
    if (quart <= 0 || quart >= 4) return createError(FormulaErrorType.NUM, 'quart must be between 1 and 3 for QUARTILE.EXC');
    return quantileExclusive(values, quart / 4);
  },
};

const QUARTILE_INC: FunctionDefinition = {
  name: 'QUARTILE.INC',
  minArgs: 2,
  maxArgs: 2,
  calculate: () => createError(FormulaErrorType.VALUE),
  calculateWithRanges: (args, expandRange, evaluateNode) => {
    const values = evaluateArgNumbers(args[0], expandRange, evaluateNode);
    if (isFormulaError(values)) return values;
    const quart = toNumericValue(scalarFromResult(evaluateNode(args[1]) as FormulaResult));
    if (isFormulaError(quart)) return quart;
    if (quart < 0 || quart > 4) return createError(FormulaErrorType.NUM, 'quart must be between 0 and 4 for QUARTILE.INC');
    return quantileInclusive(values, quart / 4);
  },
};

function rankValue(target: number, values: number[], ascending: boolean, average: boolean): number | import('../types').FormulaError {
  const sorted = [...values].sort((left, right) => ascending ? left - right : right - left);
  const matches = sorted
    .map((value, index) => (value === target ? index + 1 : null))
    .filter((value): value is number => value !== null);
  if (matches.length === 0) return createError(FormulaErrorType.NA, 'Value not found in array');
  return average ? mean(matches) : matches[0];
}

const RANK_AVG: FunctionDefinition = {
  name: 'RANK.AVG',
  minArgs: 2,
  maxArgs: 3,
  calculate: () => createError(FormulaErrorType.VALUE),
  calculateWithRanges: (args, expandRange, evaluateNode) => {
    const number = toNumericValue(scalarFromResult(evaluateNode(args[0]) as FormulaResult));
    if (isFormulaError(number)) return number;
    const values = evaluateArgNumbers(args[1], expandRange, evaluateNode);
    if (isFormulaError(values)) return values;
    const order = args.length >= 3
      ? toNumber(scalarFromResult(evaluateNode(args[2]) as FormulaResult))
      : 0;
    if (isFormulaError(order)) return order;
    return rankValue(number, values, order !== 0, true);
  },
};

const RANK_EQ: FunctionDefinition = {
  name: 'RANK.EQ',
  minArgs: 2,
  maxArgs: 3,
  calculate: () => createError(FormulaErrorType.VALUE),
  calculateWithRanges: (args, expandRange, evaluateNode) => {
    const number = toNumericValue(scalarFromResult(evaluateNode(args[0]) as FormulaResult));
    if (isFormulaError(number)) return number;
    const values = evaluateArgNumbers(args[1], expandRange, evaluateNode);
    if (isFormulaError(values)) return values;
    const order = args.length >= 3
      ? toNumber(scalarFromResult(evaluateNode(args[2]) as FormulaResult))
      : 0;
    if (isFormulaError(order)) return order;
    return rankValue(number, values, order !== 0, false);
  },
};

const RSQ: FunctionDefinition = {
  name: 'RSQ',
  minArgs: 2,
  maxArgs: 2,
  calculate: () => createError(FormulaErrorType.VALUE),
  calculateWithRanges: (args, expandRange, evaluateNode) => {
    const paired = evaluatePairedNumberArrays(args[0], args[1], expandRange, evaluateNode);
    if (isFormulaError(paired)) return paired;
    const regression = linearRegression(paired.rightNumbers, paired.leftNumbers);
    if (isFormulaError(regression)) return regression;
    return regression.rSquared;
  },
};

const SKEW: FunctionDefinition = {
  name: 'SKEW',
  minArgs: 1,
  maxArgs: Number.POSITIVE_INFINITY,
  calculate: (args) => {
    const values = collectNumbers(args);
    if (isFormulaError(values)) return values;
    if (values.length < 3) return createError(FormulaErrorType.DIV_ZERO, 'SKEW requires at least three values');
    const result = sampleSkew(values);
    if (isFormulaError(result)) return result;
    return result;
  },
};

const SKEW_P: FunctionDefinition = {
  name: 'SKEW.P',
  minArgs: 1,
  maxArgs: Number.POSITIVE_INFINITY,
  calculate: (args) => {
    const values = collectNumbers(args);
    if (isFormulaError(values)) return values;
    if (values.length < 3) return createError(FormulaErrorType.DIV_ZERO, 'SKEW.P requires at least three values');
    return populationSkew(values);
  },
};

const SLOPE: FunctionDefinition = {
  name: 'SLOPE',
  minArgs: 2,
  maxArgs: 2,
  calculate: () => createError(FormulaErrorType.VALUE),
  calculateWithRanges: (args, expandRange, evaluateNode) => {
    const paired = evaluatePairedNumberArrays(args[0], args[1], expandRange, evaluateNode);
    if (isFormulaError(paired)) return paired;
    const regression = linearRegression(paired.rightNumbers, paired.leftNumbers);
    if (isFormulaError(regression)) return regression;
    return regression.slope;
  },
};

const SMALL: FunctionDefinition = {
  name: 'SMALL',
  minArgs: 2,
  maxArgs: 2,
  calculate: () => createError(FormulaErrorType.VALUE),
  calculateWithRanges: (args, expandRange, evaluateNode) => {
    const values = evaluateArgNumbers(args[0], expandRange, evaluateNode);
    if (isFormulaError(values)) return values;
    const k = toStrictPositiveInteger(
      scalarFromResult(evaluateNode(args[1]) as FormulaResult),
      'k',
    );
    if (isFormulaError(k)) return k;
    if (k > values.length) return createError(FormulaErrorType.NUM, 'k is out of range');
    return [...values].sort((left, right) => left - right)[k - 1];
  },
};

const STDEV_P: FunctionDefinition = {
  name: 'STDEV.P',
  minArgs: 1,
  maxArgs: Number.POSITIVE_INFINITY,
  calculate: (args) => {
    const values = collectNumbers(args);
    if (isFormulaError(values)) return values;
    return standardDeviationPopulation(values);
  },
};

const STDEV_S: FunctionDefinition = {
  name: 'STDEV.S',
  minArgs: 1,
  maxArgs: Number.POSITIVE_INFINITY,
  calculate: (args) => {
    const values = collectNumbers(args);
    if (isFormulaError(values)) return values;
    if (values.length < 2) return createError(FormulaErrorType.DIV_ZERO, 'Need at least two values');
    return standardDeviationSample(values);
  },
};

const STDEVA: FunctionDefinition = {
  name: 'STDEVA',
  minArgs: 1,
  maxArgs: Number.POSITIVE_INFINITY,
  calculate: (args) => {
    const values = collectValuesA(args);
    if (isFormulaError(values)) return values;
    if (values.length < 2) return createError(FormulaErrorType.DIV_ZERO, 'Need at least two values');
    return standardDeviationSample(values);
  },
};

const STDEVPA: FunctionDefinition = {
  name: 'STDEVPA',
  minArgs: 1,
  maxArgs: Number.POSITIVE_INFINITY,
  calculate: (args) => {
    const values = collectValuesA(args);
    if (isFormulaError(values)) return values;
    return standardDeviationPopulation(values);
  },
};

const STEYX: FunctionDefinition = {
  name: 'STEYX',
  minArgs: 2,
  maxArgs: 2,
  calculate: () => createError(FormulaErrorType.VALUE),
  calculateWithRanges: (args, expandRange, evaluateNode) => {
    const paired = evaluatePairedNumberArrays(args[0], args[1], expandRange, evaluateNode);
    if (isFormulaError(paired)) return paired;
    if (paired.leftNumbers.length <= 2) return createError(FormulaErrorType.DIV_ZERO, 'STEYX requires at least three paired values');
    const regression = linearRegression(paired.rightNumbers, paired.leftNumbers);
    if (isFormulaError(regression)) return regression;
    return regression.standardErrorY;
  },
};

const T_DIST: FunctionDefinition = {
  name: 'T.DIST',
  minArgs: 3,
  maxArgs: 3,
  calculate: (args) => {
    const x = toNumericValue(args[0]);
    const degFreedom = toStrictPositiveInteger(args[1], 'deg_freedom');
    const cumulative = Boolean(args[2]);
    if ([x, degFreedom].some(isFormulaError)) return [x, degFreedom].find(isFormulaError)!;
    return cumulative ? tDistCdf(x, degFreedom) : tDistPdf(x, degFreedom);
  },
};

const T_DIST_2T: FunctionDefinition = {
  name: 'T.DIST.2T',
  minArgs: 2,
  maxArgs: 2,
  calculate: (args) => {
    const x = toNumericValue(args[0]);
    const degFreedom = toStrictPositiveInteger(args[1], 'deg_freedom');
    if ([x, degFreedom].some(isFormulaError)) return [x, degFreedom].find(isFormulaError)!;
    if (typeof x === 'number' && x < 0) return createError(FormulaErrorType.NUM, 'x must be non-negative for T.DIST.2T');
    return 2 * (1 - tDistCdf(Math.abs(x), degFreedom));
  },
};

const T_DIST_RT: FunctionDefinition = {
  name: 'T.DIST.RT',
  minArgs: 2,
  maxArgs: 2,
  calculate: (args) => {
    const x = toNumericValue(args[0]);
    const degFreedom = toStrictPositiveInteger(args[1], 'deg_freedom');
    if ([x, degFreedom].some(isFormulaError)) return [x, degFreedom].find(isFormulaError)!;
    return 1 - tDistCdf(x, degFreedom);
  },
};

const T_INV: FunctionDefinition = {
  name: 'T.INV',
  minArgs: 2,
  maxArgs: 2,
  calculate: (args) => {
    const probability = toNumericValue(args[0]);
    const degFreedom = toStrictPositiveInteger(args[1], 'deg_freedom');
    if ([probability, degFreedom].some(isFormulaError)) return [probability, degFreedom].find(isFormulaError)!;
    if (probability <= 0 || probability >= 1) return createError(FormulaErrorType.NUM, 'Probability must be between 0 and 1');
    return inverseMonotonic(probability, -100, 100, (value) => tDistCdf(value, degFreedom));
  },
};

const T_INV_2T: FunctionDefinition = {
  name: 'T.INV.2T',
  minArgs: 2,
  maxArgs: 2,
  calculate: (args) => {
    const probability = toNumericValue(args[0]);
    const degFreedom = toStrictPositiveInteger(args[1], 'deg_freedom');
    if ([probability, degFreedom].some(isFormulaError)) return [probability, degFreedom].find(isFormulaError)!;
    if (probability <= 0 || probability >= 1) return createError(FormulaErrorType.NUM, 'Probability must be between 0 and 1');
    return Math.abs(inverseMonotonic(1 - probability / 2, -100, 100, (value) => tDistCdf(value, degFreedom)));
  },
};

const T_TEST: FunctionDefinition = {
  name: 'T.TEST',
  minArgs: 4,
  maxArgs: 4,
  calculate: () => createError(FormulaErrorType.VALUE),
  calculateWithRanges: (args, expandRange, evaluateNode) => {
    const sample1 = evaluateArgNumbers(args[0], expandRange, evaluateNode);
    if (isFormulaError(sample1)) return sample1;
    const sample2 = evaluateArgNumbers(args[1], expandRange, evaluateNode);
    if (isFormulaError(sample2)) return sample2;
    const tails = toStrictPositiveInteger(scalarFromResult(evaluateNode(args[2]) as FormulaResult), 'tails');
    const type = toStrictPositiveInteger(scalarFromResult(evaluateNode(args[3]) as FormulaResult), 'type');
    if ([tails, type].some(isFormulaError)) return [tails, type].find(isFormulaError)!;
    if (tails !== 1 && tails !== 2) return createError(FormulaErrorType.NUM, 'tails must be 1 or 2');

    let tStatistic = 0;
    let degreesOfFreedom = 0;

    if (type === 1) {
      if (sample1.length !== sample2.length || sample1.length < 2) {
        return createError(FormulaErrorType.NA, 'Paired test requires equal-length arrays with at least two values');
      }
      const differences = sample1.map((value, index) => value - sample2[index]);
      const differenceMean = mean(differences);
      const differenceStd = standardDeviationSample(differences);
      tStatistic = differenceMean / (differenceStd / Math.sqrt(differences.length));
      degreesOfFreedom = differences.length - 1;
    } else if (type === 2) {
      if (sample1.length < 2 || sample2.length < 2) {
        return createError(FormulaErrorType.DIV_ZERO, 'T.TEST requires at least two values in each array');
      }
      const variance1 = varianceSample(sample1);
      const variance2 = varianceSample(sample2);
      const pooled =
        (((sample1.length - 1) * variance1) + ((sample2.length - 1) * variance2)) /
        (sample1.length + sample2.length - 2);
      tStatistic =
        (mean(sample1) - mean(sample2)) /
        Math.sqrt(pooled * (1 / sample1.length + 1 / sample2.length));
      degreesOfFreedom = sample1.length + sample2.length - 2;
    } else {
      if (sample1.length < 2 || sample2.length < 2) {
        return createError(FormulaErrorType.DIV_ZERO, 'T.TEST requires at least two values in each array');
      }
      const variance1 = varianceSample(sample1);
      const variance2 = varianceSample(sample2);
      tStatistic =
        (mean(sample1) - mean(sample2)) /
        Math.sqrt(variance1 / sample1.length + variance2 / sample2.length);
      const numerator = (variance1 / sample1.length + variance2 / sample2.length) ** 2;
      const denominator =
        ((variance1 / sample1.length) ** 2) / (sample1.length - 1) +
        ((variance2 / sample2.length) ** 2) / (sample2.length - 1);
      degreesOfFreedom = numerator / denominator;
    }

    const rightTail = 1 - tDistCdf(Math.abs(tStatistic), degreesOfFreedom);
    return tails === 1 ? rightTail : 2 * rightTail;
  },
};

const TREND: FunctionDefinition = {
  name: 'TREND',
  minArgs: 1,
  maxArgs: 4,
  calculate: () => createError(FormulaErrorType.VALUE),
  calculateWithRanges: (args, expandRange, evaluateNode) => {
    const knownY = evaluateArgNumbers(args[0], expandRange, evaluateNode);
    if (isFormulaError(knownY)) return knownY;
    const knownX = args.length >= 2 ? evaluateArgNumbers(args[1], expandRange, evaluateNode) : knownY.map((_, index) => index + 1);
    if (isFormulaError(knownX)) return knownX;
    const newX = args.length >= 3 ? evaluateArgNumbers(args[2], expandRange, evaluateNode) : knownX;
    if (isFormulaError(newX)) return newX;
    const regression = linearRegression(knownX, knownY);
    if (isFormulaError(regression)) return regression;
    const predicted = newX.map((value) => regression.intercept + regression.slope * value);
    return predicted.length === 1 ? predicted[0] : makeMatrix(predicted.map((value) => [value]));
  },
};

const TRIMMEAN: FunctionDefinition = {
  name: 'TRIMMEAN',
  minArgs: 2,
  maxArgs: 2,
  calculate: () => createError(FormulaErrorType.VALUE),
  calculateWithRanges: (args, expandRange, evaluateNode) => {
    const values = evaluateArgNumbers(args[0], expandRange, evaluateNode);
    if (isFormulaError(values)) return values;
    const percent = toNumericValue(scalarFromResult(evaluateNode(args[1]) as FormulaResult));
    if (isFormulaError(percent)) return percent;
    if (percent < 0 || percent >= 1) return createError(FormulaErrorType.NUM, 'Percent must be >= 0 and < 1');
    const sorted = [...values].sort((left, right) => left - right);
    let trimCount = Math.floor(sorted.length * percent);
    trimCount -= trimCount % 2;
    const trimEachSide = trimCount / 2;
    const trimmed = sorted.slice(trimEachSide, sorted.length - trimEachSide);
    return mean(trimmed);
  },
};

const VAR_P: FunctionDefinition = {
  name: 'VAR.P',
  minArgs: 1,
  maxArgs: Number.POSITIVE_INFINITY,
  calculate: (args) => {
    const values = collectNumbers(args);
    if (isFormulaError(values)) return values;
    return variancePopulation(values);
  },
};

const VAR_S: FunctionDefinition = {
  name: 'VAR.S',
  minArgs: 1,
  maxArgs: Number.POSITIVE_INFINITY,
  calculate: (args) => {
    const values = collectNumbers(args);
    if (isFormulaError(values)) return values;
    if (values.length < 2) return createError(FormulaErrorType.DIV_ZERO, 'Need at least two values');
    return varianceSample(values);
  },
};

const VARA: FunctionDefinition = {
  name: 'VARA',
  minArgs: 1,
  maxArgs: Number.POSITIVE_INFINITY,
  calculate: (args) => {
    const values = collectValuesA(args);
    if (isFormulaError(values)) return values;
    if (values.length < 2) return createError(FormulaErrorType.DIV_ZERO, 'Need at least two values');
    return varianceSample(values);
  },
};

const VARPA: FunctionDefinition = {
  name: 'VARPA',
  minArgs: 1,
  maxArgs: Number.POSITIVE_INFINITY,
  calculate: (args) => {
    const values = collectValuesA(args);
    if (isFormulaError(values)) return values;
    return variancePopulation(values);
  },
};

const WEIBULL_DIST: FunctionDefinition = {
  name: 'WEIBULL.DIST',
  minArgs: 4,
  maxArgs: 4,
  calculate: (args) => {
    const x = toNumericValue(args[0]);
    const alpha = toNumericValue(args[1]);
    const beta = toNumericValue(args[2]);
    const cumulative = Boolean(args[3]);
    if ([x, alpha, beta].some(isFormulaError)) return [x, alpha, beta].find(isFormulaError)!;
    if (x < 0 || alpha <= 0 || beta <= 0) return createError(FormulaErrorType.NUM, 'Invalid WEIBULL.DIST parameters');
    return cumulative ? weibullCdf(x, alpha, beta) : weibullPdf(x, alpha, beta);
  },
};

const Z_TEST: FunctionDefinition = {
  name: 'Z.TEST',
  minArgs: 2,
  maxArgs: 3,
  calculate: () => createError(FormulaErrorType.VALUE),
  calculateWithRanges: (args, expandRange, evaluateNode) => {
    const values = evaluateArgNumbers(args[0], expandRange, evaluateNode);
    if (isFormulaError(values)) return values;
    const n = values.length;
    const x = toNumericValue(scalarFromResult(evaluateNode(args[1]) as FormulaResult));
    if (isFormulaError(x)) return x;
    let sigma: number;
    if (args.length >= 3) {
      const sigmaArg = toNumericValue(scalarFromResult(evaluateNode(args[2]) as FormulaResult));
      if (isFormulaError(sigmaArg)) return sigmaArg;
      sigma = sigmaArg;
    } else {
      if (n < 2) return createError(FormulaErrorType.DIV_ZERO, 'Need at least two values to compute sigma');
      sigma = standardDeviationSample(values);
    }
    if (n < 1) return createError(FormulaErrorType.NA, 'Need at least one value');
    if (sigma === 0) return createError(FormulaErrorType.DIV_ZERO, 'sigma cannot be zero');
    if (sigma < 0) return createError(FormulaErrorType.NUM, 'sigma must be positive');
    const z = (mean(values) - x) / (sigma / Math.sqrt(n));
    return 1 - normalCdf(z);
  },
};

export const statisticalExtendedFunctions: FunctionDefinition[] = [
  AVEDEV,
  BETA_DIST,
  BETA_INV,
  BINOM_DIST,
  BINOM_DIST_RANGE,
  BINOM_INV,
  CHISQ_DIST,
  CHISQ_DIST_RT,
  CHISQ_INV,
  CHISQ_INV_RT,
  CHISQ_TEST,
  CONFIDENCE_NORM,
  CONFIDENCE_T,
  CORREL,
  COVARIANCE_P,
  COVARIANCE_S,
  DEVSQ,
  EXPON_DIST,
  F_DIST,
  F_DIST_RT,
  F_INV,
  F_INV_RT,
  F_TEST,
  FISHER,
  FISHERINV,
  FORECAST_LINEAR,
  FREQUENCY,
  GAMMA_FN,
  GAMMA_DIST,
  GAMMA_INV,
  GAMMALN,
  GAMMALN_PRECISE,
  GAUSS,
  GEOMEAN,
  GROWTH,
  HARMEAN,
  HYPGEOM_DIST,
  INTERCEPT,
  KURT,
  LARGE,
  LINEST,
  LOGEST,
  LOGNORM_DIST,
  LOGNORM_INV,
  MEDIAN,
  MODE_MULT,
  MODE_SNGL,
  NEGBINOM_DIST,
  NORM_DIST,
  NORM_INV,
  NORM_S_DIST,
  NORM_S_INV,
  PEARSON,
  PERCENTILE_EXC,
  PERCENTILE_INC,
  PERCENTRANK_EXC,
  PERCENTRANK_INC,
  PERMUT,
  PERMUTATIONA,
  PHI,
  POISSON_DIST,
  PROB,
  QUARTILE_EXC,
  QUARTILE_INC,
  RANK_AVG,
  RANK_EQ,
  RSQ,
  SKEW,
  SKEW_P,
  SLOPE,
  SMALL,
  STDEV_P,
  STDEV_S,
  STDEVA,
  STDEVPA,
  STEYX,
  T_DIST,
  T_DIST_2T,
  T_DIST_RT,
  T_INV,
  T_INV_2T,
  T_TEST,
  TREND,
  TRIMMEAN,
  VAR_P,
  VAR_S,
  VARA,
  VARPA,
  WEIBULL_DIST,
  Z_TEST,
];

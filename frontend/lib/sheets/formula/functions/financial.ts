/**
 * Financial Functions
 * NOMINAL, ACCRINT, ACCRINTM, AMORLINC, coupon helpers, depreciation, discount, duration helpers
 */

import {
  FunctionDefinition,
  FormulaValue,
  FormulaError,
  FormulaErrorType,
  ASTNodeType,
  isFormulaError,
  createError,
  toNumber,
} from '../types';
import type { ASTNode, RangeExpander, NodeEvaluator } from '../types';

type DayCountBasis = 0 | 1 | 2 | 3 | 4;

const MS_PER_DAY = 24 * 60 * 60 * 1000;
const EXCEL_EPOCH_MS = Date.UTC(1899, 11, 31);

function isLeapYear(year: number): boolean {
  return (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
}

function stripUtcTime(date: Date): Date {
  return new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));
}

function daysInUtcMonth(year: number, month: number): number {
  return new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
}

function addMonthsUtc(date: Date, months: number): Date {
  const year = date.getUTCFullYear();
  const month = date.getUTCMonth();
  const day = date.getUTCDate();
  const isMonthEnd = day === daysInUtcMonth(year, month);
  const nextMonthIndex = month + months;
  const nextYear = year + Math.floor(nextMonthIndex / 12);
  const normalizedMonth = ((nextMonthIndex % 12) + 12) % 12;
  const nextMonthDays = daysInUtcMonth(nextYear, normalizedMonth);
  const clampedDay = isMonthEnd ? nextMonthDays : Math.min(day, nextMonthDays);

  return new Date(Date.UTC(nextYear, normalizedMonth, clampedDay));
}

function diffDays(start: Date, end: Date): number {
  return Math.round((stripUtcTime(end).getTime() - stripUtcTime(start).getTime()) / MS_PER_DAY);
}

function isLastDayOfFebruary(date: Date): boolean {
  return date.getUTCMonth() === 1 && date.getUTCDate() === daysInUtcMonth(date.getUTCFullYear(), 1);
}

function days360Us(start: Date, end: Date): number {
  const startYear = start.getUTCFullYear();
  const endYear = end.getUTCFullYear();
  const startMonth = start.getUTCMonth();
  const endMonth = end.getUTCMonth();

  let startDay = start.getUTCDate();
  let endDay = end.getUTCDate();

  if (startDay === 31 || isLastDayOfFebruary(start)) {
    startDay = 30;
  }

  if ((endDay === 31 && startDay >= 30) || (isLastDayOfFebruary(end) && startDay >= 30)) {
    endDay = 30;
  }

  return (
    (endYear - startYear) * 360 +
    (endMonth - startMonth) * 30 +
    (endDay - startDay)
  );
}

function days360European(start: Date, end: Date): number {
  const startDay = Math.min(start.getUTCDate(), 30);
  const endDay = Math.min(end.getUTCDate(), 30);

  return (
    (end.getUTCFullYear() - start.getUTCFullYear()) * 360 +
    (end.getUTCMonth() - start.getUTCMonth()) * 30 +
    (endDay - startDay)
  );
}

function excelSerialToDate(serial: number): Date | FormulaError {
  if (!Number.isFinite(serial)) {
    return createError(FormulaErrorType.VALUE, 'Date serial must be a finite number');
  }

  const wholeDays = Math.floor(serial);
  const adjustedDays = wholeDays >= 60 ? wholeDays - 1 : wholeDays;
  return new Date(EXCEL_EPOCH_MS + adjustedDays * MS_PER_DAY);
}

function dateToExcelSerial(date: Date): number {
  const normalized = stripUtcTime(date).getTime();
  let serial = Math.round((normalized - EXCEL_EPOCH_MS) / MS_PER_DAY);
  if (normalized >= Date.UTC(1900, 2, 1)) {
    serial += 1;
  }
  return serial;
}

function parseFinancialDateArg(
  value: FormulaValue | undefined,
  argName: string,
): Date | FormulaError {
  if (value === undefined || value === null || value === '') {
    return createError(FormulaErrorType.VALUE, `${argName} is required`);
  }
  if (isFormulaError(value)) {
    return value;
  }

  // Handle booleans: Excel treats TRUE=1, FALSE=0 as serial dates
  if (typeof value === 'boolean') {
    return excelSerialToDate(value ? 1 : 0);
  }

  if (typeof value === 'number') {
    return excelSerialToDate(value);
  }

  // Handle Date objects that may arrive from other code paths
  if (
    typeof value === 'object' &&
    value !== null &&
    'getTime' in value &&
    typeof (value as Date).getTime === 'function' &&
    Number.isFinite((value as Date).getTime())
  ) {
    return stripUtcTime(value as Date);
  }

  if (typeof value !== 'string') {
    return createError(FormulaErrorType.VALUE, `${argName} must be a valid date`);
  }

  const trimmed = value.trim();
  if (!trimmed) {
    return createError(FormulaErrorType.VALUE, `${argName} must be a valid date`);
  }

  const numeric = Number(trimmed);
  if (!Number.isNaN(numeric) && /^-?\d+(\.\d+)?$/.test(trimmed)) {
    return excelSerialToDate(numeric);
  }

  // YYYY-MM-DD or YYYY/MM/DD
  const ymdMatch = trimmed.match(/^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})$/);
  if (ymdMatch) {
    const year = Number(ymdMatch[1]);
    const month = Number(ymdMatch[2]) - 1;
    const day = Number(ymdMatch[3]);
    const candidate = new Date(Date.UTC(year, month, day));
    if (
      candidate.getUTCFullYear() === year &&
      candidate.getUTCMonth() === month &&
      candidate.getUTCDate() === day
    ) {
      return candidate;
    }
  }

  const monthNames: Record<string, number> = {
    jan: 0, feb: 1, mar: 2, apr: 3, may: 4, jun: 5,
    jul: 6, aug: 7, sep: 8, oct: 9, nov: 10, dec: 11,
  };

  // DD-Mon-YYYY or DD/Mon/YYYY
  const dmyMatch = trimmed.match(/^(\d{1,2})[-/.\s]([A-Za-z]{3,9})[-/.\s](\d{4})$/);
  if (dmyMatch) {
    const day = Number(dmyMatch[1]);
    const monthKey = dmyMatch[2].slice(0, 3).toLowerCase();
    const year = Number(dmyMatch[3]);
    const month: number | undefined = monthNames[monthKey];
    if (month !== undefined) {
      const candidate = new Date(Date.UTC(year, month, day));
      if (
        candidate.getUTCFullYear() === year &&
        candidate.getUTCMonth() === month &&
        candidate.getUTCDate() === day
      ) {
        return candidate;
      }
    }
  }

  // Mon-DD-YYYY or Mon/DD/YYYY
  const mdyMatch = trimmed.match(/^([A-Za-z]{3,9})[-/.\s](\d{1,2})[-/.\s,]\s*(\d{4})$/);
  if (mdyMatch) {
    const monthKey = mdyMatch[1].slice(0, 3).toLowerCase();
    const day = Number(mdyMatch[2]);
    const year = Number(mdyMatch[3]);
    const month: number | undefined = monthNames[monthKey];
    if (month !== undefined) {
      const candidate = new Date(Date.UTC(year, month, day));
      if (
        candidate.getUTCFullYear() === year &&
        candidate.getUTCMonth() === month &&
        candidate.getUTCDate() === day
      ) {
        return candidate;
      }
    }
  }

  // M/D/YYYY, M-D-YYYY, M.D.YYYY (numeric month-day-year)
  const mdySlashMatch = trimmed.match(/^(\d{1,2})[-/.](\d{1,2})[-/.](\d{4})$/);
  if (mdySlashMatch) {
    const month = Number(mdySlashMatch[1]) - 1;
    const day = Number(mdySlashMatch[2]);
    const year = Number(mdySlashMatch[3]);
    const candidate = new Date(Date.UTC(year, month, day));
    if (
      candidate.getUTCFullYear() === year &&
      candidate.getUTCMonth() === month &&
      candidate.getUTCDate() === day
    ) {
      return candidate;
    }
  }

  // M/D/YY, M-D-YY (2-digit year)
  const mdyShortYear = trimmed.match(/^(\d{1,2})[-/.](\d{1,2})[-/.](\d{2})$/);
  if (mdyShortYear) {
    const month = Number(mdyShortYear[1]) - 1;
    const day = Number(mdyShortYear[2]);
    let year = Number(mdyShortYear[3]);
    // Excel windowing: 00-29 → 2000-2029, 30-99 → 1930-1999
    year = year < 30 ? 2000 + year : 1900 + year;
    const candidate = new Date(Date.UTC(year, month, day));
    if (
      candidate.getUTCFullYear() === year &&
      candidate.getUTCMonth() === month &&
      candidate.getUTCDate() === day
    ) {
      return candidate;
    }
  }

  const parsed = Date.parse(trimmed);
  if (!Number.isNaN(parsed)) {
    return stripUtcTime(new Date(parsed));
  }

  return createError(FormulaErrorType.VALUE, `${argName} must be a valid date`);
}

function parseRequiredNumberArg(
  value: FormulaValue | undefined,
  _argName: string,
): number | FormulaError {
  if (value === undefined || value === null || value === '') {
    return 0;
  }

  const number = toNumber(value);
  if (isFormulaError(number)) {
    return number;
  }

  return number;
}

function parseBasisArg(value: FormulaValue | undefined, defaultBasis: DayCountBasis = 0): DayCountBasis | FormulaError {
  if (value === undefined || value === null || value === '') {
    return defaultBasis;
  }

  const basisValue = parseRequiredNumberArg(value, 'basis');
  if (isFormulaError(basisValue)) {
    return basisValue;
  }

  const basis = Math.trunc(basisValue);
  if (basis < 0 || basis > 4) {
    return createError(FormulaErrorType.NUM, 'basis must be between 0 and 4');
  }

  return basis as DayCountBasis;
}

function parseFrequencyArg(value: FormulaValue | undefined): 1 | 2 | 4 | FormulaError {
  if (value === undefined || value === null || value === '') {
    return createError(FormulaErrorType.VALUE, 'frequency is required');
  }
  const frequencyValue = parseRequiredNumberArg(value, 'frequency');
  if (isFormulaError(frequencyValue)) {
    return frequencyValue;
  }

  const frequency = Math.trunc(frequencyValue);
  if (frequency !== 1 && frequency !== 2 && frequency !== 4) {
    return createError(FormulaErrorType.NUM, 'frequency must be 1, 2, or 4');
  }

  return frequency as 1 | 2 | 4;
}

function parseCalcMethodArg(value: FormulaValue | undefined): boolean | FormulaError {
  if (value === undefined || value === null || value === '') {
    return true;
  }
  if (typeof value === 'boolean') {
    return value;
  }

  const numeric = toNumber(value);
  if (isFormulaError(numeric)) {
    return numeric;
  }

  return numeric !== 0;
}

function yearFraction(start: Date, end: Date, basis: DayCountBasis): number {
  switch (basis) {
    case 0:
      return days360Us(start, end) / 360;
    case 1: {
      let fraction = 0;
      let cursor = stripUtcTime(start);
      const target = stripUtcTime(end);

      while (cursor < target) {
        const nextYear = new Date(Date.UTC(cursor.getUTCFullYear() + 1, 0, 1));
        const segmentEnd = nextYear < target ? nextYear : target;
        const denominator = isLeapYear(cursor.getUTCFullYear()) ? 366 : 365;
        fraction += diffDays(cursor, segmentEnd) / denominator;
        cursor = segmentEnd;
      }

      return fraction;
    }
    case 2:
      return diffDays(start, end) / 360;
    case 3:
      return diffDays(start, end) / 365;
    case 4:
      return days360European(start, end) / 360;
  }
}

function getCouponPeriod(
  settlement: Date,
  maturity: Date,
  frequency: 1 | 2 | 4,
): { previous: Date; next: Date } | FormulaError {
  if (settlement >= maturity) {
    return createError(FormulaErrorType.NUM, 'settlement must be before maturity');
  }

  const months = 12 / frequency;
  let next = stripUtcTime(maturity);
  let previous = addMonthsUtc(next, -months);

  while (settlement < previous) {
    next = previous;
    previous = addMonthsUtc(next, -months);
  }

  return { previous, next };
}

function getCouponDayCount(start: Date, end: Date, basis: DayCountBasis): number {
  if (basis === 0) return days360Us(start, end);
  if (basis === 4) return days360European(start, end);
  return diffDays(start, end);
}

function getCouponCountRemaining(nextCouponDate: Date, maturity: Date, frequency: 1 | 2 | 4): number {
  const months = 12 / frequency;
  let count = 0;
  let cursor = stripUtcTime(nextCouponDate);
  const maturityDate = stripUtcTime(maturity);

  while (cursor <= maturityDate) {
    count += 1;
    cursor = addMonthsUtc(cursor, months);
  }

  return count;
}

function computePaymentAmount(rate: number, nper: number, pv: number, type: 0 | 1): number {
  if (rate === 0) {
    return pv / nper;
  }

  const growth = Math.pow(1 + rate, nper);
  return (pv * rate * growth) / ((1 + rate * type) * (growth - 1));
}

function computeSignedPaymentAmount(
  rate: number,
  nper: number,
  pv: number,
  fv = 0,
  type: 0 | 1 = 0,
): number | FormulaError {
  if (rate === -1) {
    return createError(FormulaErrorType.DIV_ZERO, 'rate of -100% causes division by zero');
  }
  if (rate === 0) {
    return -(pv + fv) / nper;
  }

  const growth = Math.pow(1 + rate, nper);
  return -(rate * (fv + growth * pv)) / ((1 + rate * type) * (growth - 1));
}

function computeCumulativeLoanComponents(
  rate: number,
  nper: number,
  pv: number,
  startPeriod: number,
  endPeriod: number,
  type: 0 | 1,
): { cumulativeInterest: number; cumulativePrincipal: number } {
  const payment = computePaymentAmount(rate, nper, pv, type);
  let balance = pv;
  let cumulativeInterest = 0;
  let cumulativePrincipal = 0;

  for (let period = 1; period <= endPeriod; period += 1) {
    const interestPaid = type === 1 && period === 1 ? 0 : balance * rate;
    const principalPaid = payment - interestPaid;

    if (period >= startPeriod) {
      cumulativeInterest -= interestPaid;
      cumulativePrincipal -= principalPaid;
    }

    balance -= principalPaid;
  }

  return { cumulativeInterest, cumulativePrincipal };
}

function computeIrr(cashFlows: number[], guess: number, userProvidedGuess = false): number | FormulaError {
  const hasPositive = cashFlows.some((value) => value > 0);
  const hasNegative = cashFlows.some((value) => value < 0);
  if (!hasPositive || !hasNegative) {
    return createError(FormulaErrorType.NUM, 'IRR requires at least one positive and one negative cash flow');
  }

  const npv = (rate: number): number =>
    cashFlows.reduce((sum, cashFlow, index) => sum + cashFlow / Math.pow(1 + rate, index), 0);

  const npvDerivative = (rate: number): number =>
    cashFlows.reduce(
      (sum, cashFlow, index) =>
        index === 0 ? sum : sum - (index * cashFlow) / Math.pow(1 + rate, index + 1),
      0,
    );

  // Newton-Raphson (tolerance matches Excel's ~1e-7)
  let rate = guess;
  for (let iteration = 0; iteration < 100; iteration += 1) {
    const value = npv(rate);
    const derivative = npvDerivative(rate);

    if (Math.abs(value) < 1e-7) {
      return rate;
    }
    if (Math.abs(derivative) < 1e-12) {
      break;
    }

    let nextRate = rate - value / derivative;
    if (!Number.isFinite(nextRate) || nextRate <= -1) {
      if (userProvidedGuess) {
        // User-provided guess: fail like Excel when Newton overshoots
        break;
      }
      // Default guess: clamp and continue to find a solution
      nextRate = (rate + -1) / 2;
    }

    if (Math.abs(nextRate - rate) < 1e-7) {
      return nextRate;
    }

    rate = nextRate;
  }

  // Bisection fallback only for default guess (not user-provided)
  if (!userProvidedGuess) {
    let lo = -0.999;
    let hi = 10.0;
    let fLo = npv(lo);
    const fHi = npv(hi);
    if (fLo * fHi <= 0) {
      for (let iteration = 0; iteration < 200; iteration += 1) {
        const mid = (lo + hi) / 2;
        const fMid = npv(mid);
        if (Math.abs(fMid) < 1e-7 || (hi - lo) < 1e-10) {
          return mid;
        }
        if (fMid * fLo < 0) {
          hi = mid;
        } else {
          lo = mid;
          fLo = fMid;
        }
      }
    }
  }

  return createError(FormulaErrorType.NUM, 'IRR did not converge');
}

function parseOptionalNumberArg(
  value: FormulaValue | undefined,
  argName: string,
  defaultValue: number,
): number | FormulaError {
  if (value === undefined || value === null || value === '') {
    return defaultValue;
  }

  return parseRequiredNumberArg(value, argName);
}

function parsePaymentTypeArg(value: FormulaValue | undefined): 0 | 1 | FormulaError {
  const parsed = parseOptionalNumberArg(value, 'type', 0);
  if (isFormulaError(parsed)) {
    return parsed;
  }

  // Excel treats type as boolean: 0 = end of period, any non-zero = beginning of period
  return Math.trunc(parsed) !== 0 ? 1 : 0;
}

function parseOptionalBooleanArg(
  value: FormulaValue | undefined,
  defaultValue: boolean,
): boolean | FormulaError {
  if (value === undefined || value === null || value === '') {
    return defaultValue;
  }

  if (typeof value === 'boolean') {
    return value;
  }

  const numeric = toNumber(value);
  if (isFormulaError(numeric)) {
    return numeric;
  }

  return numeric !== 0;
}

function solveNumericRoot(
  initialGuess: number,
  fn: (value: number) => number | FormulaError,
  maxIterations = 100,
): number | FormulaError {
  let guess = initialGuess;

  // Excel's XIRR/RATE uses Newton-Raphson with convergence when
  // the rate change is within 0.0000001 (1e-7 absolute tolerance on rate).
  // If Newton-Raphson doesn't converge from the given guess, return #NUM!
  // (matching Excel: no clamping or bisection fallback with user-provided guess).
  for (let iteration = 0; iteration < maxIterations; iteration += 1) {
    const currentValue = fn(guess);
    if (isFormulaError(currentValue)) {
      return currentValue;
    }
    if (Math.abs(currentValue) < 1e-7) {
      return guess;
    }

    // Numerical derivative with step proportional to guess magnitude (matches Excel's precision)
    const step = Math.max(1e-3, Math.abs(guess) * 1e-3);
    const forwardValue = fn(guess + step);
    if (isFormulaError(forwardValue)) {
      return forwardValue;
    }

    const derivative = (forwardValue - currentValue) / step;
    if (!Number.isFinite(derivative) || Math.abs(derivative) < 1e-12) {
      break;
    }

    const nextGuess = guess - currentValue / derivative;
    // Rate must be > -1; if Newton overshoots, fail (like Excel)
    if (!Number.isFinite(nextGuess) || nextGuess <= -1) {
      break;
    }

    if (Math.abs(nextGuess - guess) < 1e-7) {
      return nextGuess;
    }

    guess = nextGuess;
  }

  return createError(FormulaErrorType.NUM, 'Calculation did not converge');
}

function computeBondPrice(
  settlement: Date,
  maturity: Date,
  rate: number,
  yld: number,
  redemption: number,
  frequency: 1 | 2 | 4,
  basis: DayCountBasis,
): number | FormulaError {
  if (settlement >= maturity || rate < 0 || yld < 0 || redemption <= 0) {
    return createError(FormulaErrorType.NUM, 'Bond arguments are out of range');
  }

  const period = getCouponPeriod(settlement, maturity, frequency);
  if (isFormulaError(period)) {
    return period;
  }

  const remainingCoupons = getCouponCountRemaining(period.next, maturity, frequency);
  const periodDays = getCouponDayCount(period.previous, period.next, basis);
  const daysToNext = getCouponDayCount(settlement, period.next, basis);
  const daysAccrued = getCouponDayCount(period.previous, settlement, basis);

  if (periodDays <= 0) {
    return createError(FormulaErrorType.NUM, 'Invalid coupon period');
  }

  const timeToNextCoupon = daysToNext / periodDays;
  const periodicYield = yld / frequency;
  const couponPayment = (100 * rate) / frequency;

  let price = 0;
  for (let index = 0; index < remainingCoupons; index += 1) {
    const periodsUntilPayment = timeToNextCoupon + index;
    const cashFlow = index === remainingCoupons - 1
      ? couponPayment + redemption
      : couponPayment;
    price += cashFlow / Math.pow(1 + periodicYield, periodsUntilPayment);
  }

  return price - couponPayment * (daysAccrued / periodDays);
}

function getCouponPeriodToAnchor(
  settlement: Date,
  anchor: Date,
  frequency: 1 | 2 | 4,
): { previous: Date; next: Date } | FormulaError {
  if (settlement >= anchor) {
    return createError(FormulaErrorType.NUM, 'settlement must be before anchor date');
  }

  const months = 12 / frequency;
  let next = stripUtcTime(anchor);
  let previous = addMonthsUtc(next, -months);

  while (settlement < previous) {
    next = previous;
    previous = addMonthsUtc(next, -months);
  }

  return { previous, next };
}

function computeOddFirstBondPrice(
  settlement: Date,
  maturity: Date,
  issue: Date,
  firstCoupon: Date,
  rate: number,
  yld: number,
  redemption: number,
  frequency: 1 | 2 | 4,
  basis: DayCountBasis,
): number | FormulaError {
  if (
    settlement >= maturity ||
    issue >= firstCoupon ||
    firstCoupon > maturity ||
    rate < 0 ||
    yld < 0 ||
    redemption <= 0
  ) {
    return createError(FormulaErrorType.NUM, 'Odd first bond arguments are out of range');
  }

  if (settlement >= firstCoupon) {
    return computeBondPrice(settlement, maturity, rate, yld, redemption, frequency, basis);
  }

  const months = 12 / frequency;
  const couponPayment = (100 * rate) / frequency;
  const regularPrevious = addMonthsUtc(firstCoupon, -months);
  const regularPeriodDays = getCouponDayCount(regularPrevious, firstCoupon, basis);
  const oddFirstPeriodDays = getCouponDayCount(issue, firstCoupon, basis);
  const daysToFirstCoupon = getCouponDayCount(settlement, firstCoupon, basis);
  const accruedDays = getCouponDayCount(issue, settlement, basis);

  if (regularPeriodDays <= 0 || oddFirstPeriodDays <= 0 || daysToFirstCoupon < 0 || accruedDays < 0) {
    return createError(FormulaErrorType.NUM, 'Invalid odd first coupon period');
  }

  const periodicYield = yld / frequency;
  const timeToFirstCoupon = daysToFirstCoupon / regularPeriodDays;
  const firstCouponAmount = couponPayment * (oddFirstPeriodDays / regularPeriodDays);
  const accruedInterest = couponPayment * (accruedDays / regularPeriodDays);

  let price = firstCouponAmount / Math.pow(1 + periodicYield, timeToFirstCoupon);
  let paymentDate = addMonthsUtc(firstCoupon, months);
  let periodOffset = 1;

  while (paymentDate <= maturity) {
    const cashFlow =
      paymentDate.getTime() === maturity.getTime() ? couponPayment + redemption : couponPayment;
    price += cashFlow / Math.pow(1 + periodicYield, timeToFirstCoupon + periodOffset);
    paymentDate = addMonthsUtc(paymentDate, months);
    periodOffset += 1;
  }

  return price - accruedInterest;
}

function computeOddLastBondPrice(
  settlement: Date,
  maturity: Date,
  lastInterest: Date,
  rate: number,
  yld: number,
  redemption: number,
  frequency: 1 | 2 | 4,
  basis: DayCountBasis,
): number | FormulaError {
  if (
    settlement >= maturity ||
    lastInterest >= maturity ||
    rate < 0 ||
    yld < 0 ||
    redemption <= 0
  ) {
    return createError(FormulaErrorType.NUM, 'Odd last bond arguments are out of range');
  }

  const months = 12 / frequency;
  const couponPayment = (100 * rate) / frequency;
  const regularNext = addMonthsUtc(lastInterest, months);
  const regularPeriodDays = getCouponDayCount(lastInterest, regularNext, basis);
  const oddLastPeriodDays = getCouponDayCount(lastInterest, maturity, basis);

  if (regularPeriodDays <= 0 || oddLastPeriodDays <= 0) {
    return createError(FormulaErrorType.NUM, 'Invalid odd last coupon period');
  }

  const periodicYield = yld / frequency;
  const finalCouponAmount = couponPayment * (oddLastPeriodDays / regularPeriodDays);

  if (settlement >= lastInterest) {
    const accruedDays = getCouponDayCount(lastInterest, settlement, basis);
    const daysToMaturity = getCouponDayCount(settlement, maturity, basis);
    const accruedInterest = couponPayment * (accruedDays / regularPeriodDays);
    const timeToMaturity = daysToMaturity / regularPeriodDays;

    return (finalCouponAmount + redemption) / Math.pow(1 + periodicYield, timeToMaturity) - accruedInterest;
  }

  const period = getCouponPeriodToAnchor(settlement, lastInterest, frequency);
  if (isFormulaError(period)) {
    return period;
  }

  const periodDays = getCouponDayCount(period.previous, period.next, basis);
  const daysToNext = getCouponDayCount(settlement, period.next, basis);
  const daysAccrued = getCouponDayCount(period.previous, settlement, basis);
  if (periodDays <= 0) {
    return createError(FormulaErrorType.NUM, 'Invalid regular coupon period');
  }

  const timeToNextCoupon = daysToNext / periodDays;
  const accruedInterest = couponPayment * (daysAccrued / periodDays);

  let price = 0;
  let paymentDate = stripUtcTime(period.next);
  let periodOffset = 0;

  while (paymentDate <= lastInterest) {
    price += couponPayment / Math.pow(1 + periodicYield, timeToNextCoupon + periodOffset);
    paymentDate = addMonthsUtc(paymentDate, months);
    periodOffset += 1;
  }

  const oddFinalOffset = oddLastPeriodDays / regularPeriodDays;
  price +=
    (finalCouponAmount + redemption) /
    Math.pow(1 + periodicYield, timeToNextCoupon + periodOffset - 1 + oddFinalOffset);

  return price - accruedInterest;
}

function computeMaturityPrice(
  settlement: Date,
  maturity: Date,
  issue: Date,
  rate: number,
  yld: number,
  basis: DayCountBasis,
): number | FormulaError {
  if (issue >= settlement || settlement >= maturity || rate < 0 || yld < 0) {
    return createError(FormulaErrorType.NUM, 'PRICEMAT arguments are out of range');
  }

  const accrualFraction = yearFraction(issue, maturity, basis);
  const discountFraction = yearFraction(settlement, maturity, basis);
  const accruedInterestFraction = yearFraction(issue, settlement, basis);
  if (accrualFraction <= 0 || discountFraction <= 0) {
    return createError(FormulaErrorType.NUM, 'Date difference must be positive');
  }

  return (
    (100 + 100 * rate * accrualFraction) / (1 + yld * discountFraction) -
    100 * rate * accruedInterestFraction
  );
}

function validateTBillDates(settlement: Date, maturity: Date): number | FormulaError {
  const days = diffDays(settlement, maturity);
  if (settlement >= maturity || days > 365) {
    return createError(FormulaErrorType.NUM, 'Treasury bill dates are out of range');
  }
  return days;
}

function computeMirr(cashFlows: number[], financeRate: number, reinvestRate: number): number | FormulaError {
  const hasPositive = cashFlows.some((value) => value > 0);
  const hasNegative = cashFlows.some((value) => value < 0);
  if (!hasPositive || !hasNegative) {
    return createError(FormulaErrorType.NUM, 'MIRR requires at least one positive and one negative cash flow');
  }

  const lastIndex = cashFlows.length - 1;
  let positiveFutureValue = 0;
  let negativePresentValue = 0;

  for (let index = 0; index < cashFlows.length; index += 1) {
    const value = cashFlows[index];
    if (value > 0) {
      positiveFutureValue += value * Math.pow(1 + reinvestRate, lastIndex - index);
    } else if (value < 0) {
      negativePresentValue += value / Math.pow(1 + financeRate, index);
    }
  }

  return Math.pow(-positiveFutureValue / negativePresentValue, 1 / lastIndex) - 1;
}

function computeXnpv(rate: number, values: number[], dates: Date[]): number {
  const baseDate = stripUtcTime(dates[0]);
  return values.reduce((sum, value, index) => {
    const days = diffDays(baseDate, stripUtcTime(dates[index]));
    const years = days / 365;
    return sum + value / Math.pow(1 + rate, years);
  }, 0);
}

function collectRangeAwareArgs(
  arg: ASTNode,
  expandRange: RangeExpander,
  evaluateNode: NodeEvaluator,
): FormulaValue[] | FormulaError {
  if (arg.type === ASTNodeType.RANGE || arg.type === ASTNodeType.ARRAY_LITERAL) {
    return expandRange(arg);
  }

  return [evaluateNode(arg)];
}

function parsePositiveIntegerArg(
  value: FormulaValue | undefined,
  argName: string,
): number | FormulaError {
  const numeric = parseRequiredNumberArg(value, argName);
  if (isFormulaError(numeric)) {
    return numeric;
  }

  const integer = Math.trunc(numeric);
  if (integer < 1) {
    return createError(FormulaErrorType.NUM, `${argName} must be greater than or equal to 1`);
  }

  return integer;
}

/** Compute day count between two dates for a given basis (used per coupon period) */
function _basisDays(start: Date, end: Date, basis: DayCountBasis): number {
  switch (basis) {
    case 0: return days360Us(start, end);
    case 1: case 2: case 3: return diffDays(start, end);
    case 4: return days360European(start, end);
  }
}

/**
 * ACCRINT-specific year fraction. Bases 2 and 4 use a "next-day accrual"
 * convention where interest starts the day after the start date, effectively
 * subtracting 1 from the numerator day count.
 */
function accrintYearFrac(start: Date, end: Date, basis: DayCountBasis): number {
  switch (basis) {
    case 0: return days360Us(start, end) / 360;
    case 1: return yearFraction(start, end, 1);
    case 2: return Math.max(0, diffDays(start, end) - 1) / 360;
    case 3: return diffDays(start, end) / 365;
    case 4: return Math.max(0, days360European(start, end) - 1) / 360;
  }
}

/**
 * Find the quasi-coupon period containing a date, working backwards from
 * firstInterest using the given frequency.
 */
function _findQuasiCouponPeriod(
  targetDate: Date,
  firstInterest: Date,
  frequency: 1 | 2 | 4,
): { periodStart: Date; periodEnd: Date } {
  const months = 12 / frequency;
  let periodStart = stripUtcTime(firstInterest);

  // Walk backwards to find the period start <= targetDate
  while (periodStart > stripUtcTime(targetDate)) {
    periodStart = addMonthsUtc(periodStart, -months);
  }

  const periodEnd = addMonthsUtc(periodStart, months);
  return { periodStart, periodEnd };
}

function getAccrintStartDate(
  issue: Date,
  firstInterest: Date,
  settlement: Date,
  frequency: 1 | 2 | 4,
): Date {
  // For calcMethod=FALSE and settlement >= firstInterest:
  // find the coupon period start containing settlement
  const months = 12 / frequency;
  let periodStart = firstInterest;
  let periodEnd = addMonthsUtc(periodStart, months);

  while (settlement > periodEnd) {
    periodStart = periodEnd;
    periodEnd = addMonthsUtc(periodEnd, months);
  }

  return periodStart;
}

const ACCRINT: FunctionDefinition = {
  name: 'ACCRINT',
  minArgs: 6,
  maxArgs: 8,
  description: 'Returns the accrued interest for a security that pays periodic interest',
  calculate: (args: FormulaValue[]): FormulaValue => {
    const issue = parseFinancialDateArg(args[0], 'issue');
    const firstInterest = parseFinancialDateArg(args[1], 'first_interest');
    const settlement = parseFinancialDateArg(args[2], 'settlement');
    const rate = parseRequiredNumberArg(args[3], 'rate');
    const par = parseOptionalNumberArg(args[4], 'par', 1000);
    const frequency = parseFrequencyArg(args[5]);
    const basis = parseBasisArg(args[6], 0);
    const calcMethod = parseCalcMethodArg(args[7]);

    if (isFormulaError(issue)) return issue;
    if (isFormulaError(firstInterest)) return firstInterest;
    if (isFormulaError(settlement)) return settlement;
    if (isFormulaError(rate)) return rate;
    if (isFormulaError(par)) return par;
    if (isFormulaError(frequency)) return frequency;
    if (isFormulaError(basis)) return basis;
    if (isFormulaError(calcMethod)) return calcMethod;

    if (rate <= 0 || par <= 0) {
      return createError(FormulaErrorType.NUM, 'rate must be positive and par must be positive');
    }
    if (firstInterest <= issue || settlement <= issue) {
      return createError(FormulaErrorType.NUM, 'Dates must satisfy issue < first_interest and issue < settlement');
    }

    // calcMethod=TRUE: accrue from issue to settlement
    // calcMethod=FALSE with settlement < firstInterest: accrue from issue (first partial period)
    // calcMethod=FALSE with settlement >= firstInterest: accrue from last coupon period start
    const accrualStart = calcMethod || settlement < firstInterest
      ? issue
      : getAccrintStartDate(issue, firstInterest, settlement, frequency);

    return par * rate * accrintYearFrac(accrualStart, settlement, basis);
  },
};

const ACCRINTM: FunctionDefinition = {
  name: 'ACCRINTM',
  minArgs: 3,
  maxArgs: 5,
  description: 'Returns the accrued interest for a security that pays interest at maturity',
  calculate: (args: FormulaValue[]): FormulaValue => {
    const issue = parseFinancialDateArg(args[0], 'issue');
    const settlement = parseFinancialDateArg(args[1], 'settlement');
    const rate = parseRequiredNumberArg(args[2], 'rate');
    const par = parseOptionalNumberArg(args[3], 'par', 1000);
    const basis = parseBasisArg(args[4], 0);

    if (isFormulaError(issue)) return issue;
    if (isFormulaError(settlement)) return settlement;
    if (isFormulaError(rate)) return rate;
    if (isFormulaError(par)) return par;
    if (isFormulaError(basis)) return basis;

    if (settlement < issue) {
      return createError(FormulaErrorType.NUM, 'settlement must be on or after issue');
    }
    if (rate <= 0 || par <= 0) {
      return createError(FormulaErrorType.NUM, 'rate must be positive and par must be positive');
    }

    return par * rate * yearFraction(issue, settlement, basis);
  },
};

const AMORLINC: FunctionDefinition = {
  name: 'AMORLINC',
  minArgs: 6,
  maxArgs: 7,
  description: 'Returns the depreciation for each accounting period',
  calculate: (args: FormulaValue[]): FormulaValue => {
    const cost = parseRequiredNumberArg(args[0], 'cost');
    const datePurchased = parseFinancialDateArg(args[1], 'date_purchased');
    const firstPeriod = parseFinancialDateArg(args[2], 'first_period');
    const salvage = parseRequiredNumberArg(args[3], 'salvage');

    // Empty/missing period returns #N/A (matches Excel behavior)
    if (args[4] === undefined || args[4] === null || args[4] === '') {
      return createError(FormulaErrorType.NA, 'period is required');
    }
    const periodValue = parseRequiredNumberArg(args[4], 'period');
    const rate = parseRequiredNumberArg(args[5], 'rate');
    const basis = parseBasisArg(args[6], 0);

    if (isFormulaError(cost)) return cost;
    if (isFormulaError(datePurchased)) return datePurchased;
    if (isFormulaError(firstPeriod)) return firstPeriod;
    if (isFormulaError(salvage)) return salvage;
    if (isFormulaError(periodValue)) return periodValue;
    if (isFormulaError(rate)) return rate;
    if (isFormulaError(basis)) return basis;

    const period = Math.trunc(periodValue);
    if (period < 0 || rate <= 0 || cost <= 0 || salvage < 0 || salvage > cost || firstPeriod <= datePurchased) {
      return createError(FormulaErrorType.NUM, 'AMORLINC arguments are out of range');
    }

    const yf: number = yearFraction(datePurchased, firstPeriod, basis);
    // Year fraction > 1 is invalid (e.g. basis=2 Actual/360 for full-year periods)
    if (yf > 1) {
      return createError(FormulaErrorType.NUM, 'AMORLINC first period year fraction exceeds 1');
    }

    const depreciableAmount = Math.max(cost - salvage, 0);
    const firstPeriodDepreciation = Math.min(
      depreciableAmount,
      cost * rate * yf,
    );
    const standardPeriodDepreciation = cost * rate;

    if (period === 0) {
      return firstPeriodDepreciation;
    }

    let consumed = firstPeriodDepreciation;
    for (let index = 1; index <= period; index++) {
      const depreciation = Math.min(standardPeriodDepreciation, Math.max(depreciableAmount - consumed, 0));
      if (index === period) {
        return depreciation;
      }
      consumed += depreciation;
    }

    return 0;
  },
};

const COUPDAYBS: FunctionDefinition = {
  name: 'COUPDAYBS',
  minArgs: 3,
  maxArgs: 4,
  description: 'Returns the number of days from the beginning of the coupon period to the settlement date',
  calculate: (args: FormulaValue[]): FormulaValue => {
    const settlement = parseFinancialDateArg(args[0], 'settlement');
    const maturity = parseFinancialDateArg(args[1], 'maturity');
    const frequency = parseFrequencyArg(args[2]);
    const basis = parseBasisArg(args[3], 0);

    if (isFormulaError(settlement)) return settlement;
    if (isFormulaError(maturity)) return maturity;
    if (isFormulaError(frequency)) return frequency;
    if (isFormulaError(basis)) return basis;

    const period = getCouponPeriod(settlement, maturity, frequency);
    if (isFormulaError(period)) return period;

    if (basis === 0) return days360Us(period.previous, settlement);
    if (basis === 4) return days360European(period.previous, settlement);
    return diffDays(period.previous, settlement);
  },
};

const COUPDAYS: FunctionDefinition = {
  name: 'COUPDAYS',
  minArgs: 3,
  maxArgs: 4,
  description: 'Returns the number of days in the coupon period that contains the settlement date',
  calculate: (args: FormulaValue[]): FormulaValue => {
    const settlement = parseFinancialDateArg(args[0], 'settlement');
    const maturity = parseFinancialDateArg(args[1], 'maturity');
    const frequency = parseFrequencyArg(args[2]);
    const basis = parseBasisArg(args[3], 0);

    if (isFormulaError(settlement)) return settlement;
    if (isFormulaError(maturity)) return maturity;
    if (isFormulaError(frequency)) return frequency;
    if (isFormulaError(basis)) return basis;

    const period = getCouponPeriod(settlement, maturity, frequency);
    if (isFormulaError(period)) return period;

    if (basis === 1) {
      return diffDays(period.previous, period.next);
    }
    if (basis === 3) {
      return 365 / frequency;
    }
    return 360 / frequency;
  },
};

const COUPDAYSNC: FunctionDefinition = {
  name: 'COUPDAYSNC',
  minArgs: 3,
  maxArgs: 4,
  description: 'Returns the number of days from the settlement date to the next coupon date',
  calculate: (args: FormulaValue[]): FormulaValue => {
    const settlement = parseFinancialDateArg(args[0], 'settlement');
    const maturity = parseFinancialDateArg(args[1], 'maturity');
    const frequency = parseFrequencyArg(args[2]);
    const basis = parseBasisArg(args[3], 0);

    if (isFormulaError(settlement)) return settlement;
    if (isFormulaError(maturity)) return maturity;
    if (isFormulaError(frequency)) return frequency;
    if (isFormulaError(basis)) return basis;

    const period = getCouponPeriod(settlement, maturity, frequency);
    if (isFormulaError(period)) return period;

    return getCouponDayCount(settlement, period.next, basis);
  },
};

const COUPNCD: FunctionDefinition = {
  name: 'COUPNCD',
  minArgs: 3,
  maxArgs: 4,
  description: 'Returns the next coupon date after the settlement date',
  calculate: (args: FormulaValue[]): FormulaValue => {
    const settlement = parseFinancialDateArg(args[0], 'settlement');
    const maturity = parseFinancialDateArg(args[1], 'maturity');
    const frequency = parseFrequencyArg(args[2]);
    const basis = parseBasisArg(args[3], 0);

    if (isFormulaError(settlement)) return settlement;
    if (isFormulaError(maturity)) return maturity;
    if (isFormulaError(frequency)) return frequency;
    if (isFormulaError(basis)) return basis;

    const period = getCouponPeriod(settlement, maturity, frequency);
    if (isFormulaError(period)) return period;

    return dateToExcelSerial(period.next);
  },
};

const COUPNUM: FunctionDefinition = {
  name: 'COUPNUM',
  minArgs: 3,
  maxArgs: 4,
  description: 'Returns the number of coupons payable between settlement and maturity',
  calculate: (args: FormulaValue[]): FormulaValue => {
    const settlement = parseFinancialDateArg(args[0], 'settlement');
    const maturity = parseFinancialDateArg(args[1], 'maturity');
    const frequency = parseFrequencyArg(args[2]);
    const basis = parseBasisArg(args[3], 0);

    if (isFormulaError(settlement)) return settlement;
    if (isFormulaError(maturity)) return maturity;
    if (isFormulaError(frequency)) return frequency;
    if (isFormulaError(basis)) return basis;

    const period = getCouponPeriod(settlement, maturity, frequency);
    if (isFormulaError(period)) return period;

    return getCouponCountRemaining(period.next, maturity, frequency);
  },
};

const COUPPCD: FunctionDefinition = {
  name: 'COUPPCD',
  minArgs: 3,
  maxArgs: 4,
  description: 'Returns the previous coupon date before the settlement date',
  calculate: (args: FormulaValue[]): FormulaValue => {
    const settlement = parseFinancialDateArg(args[0], 'settlement');
    const maturity = parseFinancialDateArg(args[1], 'maturity');
    const frequency = parseFrequencyArg(args[2]);
    const basis = parseBasisArg(args[3], 0);

    if (isFormulaError(settlement)) return settlement;
    if (isFormulaError(maturity)) return maturity;
    if (isFormulaError(frequency)) return frequency;
    if (isFormulaError(basis)) return basis;

    const period = getCouponPeriod(settlement, maturity, frequency);
    if (isFormulaError(period)) return period;

    return dateToExcelSerial(period.previous);
  },
};

const CUMIPMT: FunctionDefinition = {
  name: 'CUMIPMT',
  minArgs: 6,
  maxArgs: 6,
  description: 'Returns the cumulative interest paid between two payment periods',
  calculate: (args: FormulaValue[]): FormulaValue => {
    const rate = parseRequiredNumberArg(args[0], 'rate');
    const nperValue = parseRequiredNumberArg(args[1], 'nper');
    const pv = parseRequiredNumberArg(args[2], 'pv');
    const startPeriodValue = parseRequiredNumberArg(args[3], 'start_period');
    const endPeriodValue = parseRequiredNumberArg(args[4], 'end_period');
    const typeValue = parseRequiredNumberArg(args[5], 'type');

    if (isFormulaError(rate)) return rate;
    if (isFormulaError(nperValue)) return nperValue;
    if (isFormulaError(pv)) return pv;
    if (isFormulaError(startPeriodValue)) return startPeriodValue;
    if (isFormulaError(endPeriodValue)) return endPeriodValue;
    if (isFormulaError(typeValue)) return typeValue;

    const nper = Math.trunc(nperValue);
    const startPeriod = Math.trunc(startPeriodValue);
    const endPeriod = Math.trunc(endPeriodValue);
    const type = Math.trunc(typeValue);

    if (rate <= 0 || nper <= 0 || pv <= 0) {
      return createError(FormulaErrorType.NUM, 'rate must be positive, and nper and pv must be positive');
    }
    if (startPeriod < 1 || endPeriod < 1 || startPeriod > endPeriod || endPeriod > nper) {
      return createError(FormulaErrorType.NUM, 'start_period and end_period must be within the payment schedule');
    }
    if (type !== 0 && type !== 1) {
      return createError(FormulaErrorType.NUM, 'type must be 0 or 1');
    }

    return computeCumulativeLoanComponents(rate, nper, pv, startPeriod, endPeriod, type as 0 | 1).cumulativeInterest;
  },
};

const CUMPRINC: FunctionDefinition = {
  name: 'CUMPRINC',
  minArgs: 6,
  maxArgs: 6,
  description: 'Returns the cumulative principal paid on a loan between two payment periods',
  calculate: (args: FormulaValue[]): FormulaValue => {
    const rate = parseRequiredNumberArg(args[0], 'rate');
    const nperValue = parseRequiredNumberArg(args[1], 'nper');
    const pv = parseRequiredNumberArg(args[2], 'pv');
    const startPeriodValue = parseRequiredNumberArg(args[3], 'start_period');
    const endPeriodValue = parseRequiredNumberArg(args[4], 'end_period');
    const typeValue = parseRequiredNumberArg(args[5], 'type');

    if (isFormulaError(rate)) return rate;
    if (isFormulaError(nperValue)) return nperValue;
    if (isFormulaError(pv)) return pv;
    if (isFormulaError(startPeriodValue)) return startPeriodValue;
    if (isFormulaError(endPeriodValue)) return endPeriodValue;
    if (isFormulaError(typeValue)) return typeValue;

    const nper = Math.trunc(nperValue);
    const startPeriod = Math.trunc(startPeriodValue);
    const endPeriod = Math.trunc(endPeriodValue);
    const type = Math.trunc(typeValue);

    if (rate <= 0 || nper <= 0 || pv <= 0) {
      return createError(FormulaErrorType.NUM, 'rate must be positive, and nper and pv must be positive');
    }
    if (startPeriod < 1 || endPeriod < 1 || startPeriod > endPeriod || endPeriod > nper) {
      return createError(FormulaErrorType.NUM, 'start_period and end_period must be within the payment schedule');
    }
    if (type !== 0 && type !== 1) {
      return createError(FormulaErrorType.NUM, 'type must be 0 or 1');
    }

    return computeCumulativeLoanComponents(rate, nper, pv, startPeriod, endPeriod, type as 0 | 1).cumulativePrincipal;
  },
};

const DB: FunctionDefinition = {
  name: 'DB',
  minArgs: 4,
  maxArgs: 5,
  description: 'Returns the depreciation of an asset for a specified period using the fixed-declining balance method',
  calculate: (args: FormulaValue[]): FormulaValue => {
    const cost = parseRequiredNumberArg(args[0], 'cost');
    const salvage = parseRequiredNumberArg(args[1], 'salvage');
    const life = parseRequiredNumberArg(args[2], 'life');
    const period = parsePositiveIntegerArg(args[3], 'period');
    const month = args[4] === undefined || args[4] === null || args[4] === ''
      ? 12
      : parsePositiveIntegerArg(args[4], 'month');

    if (isFormulaError(cost)) return cost;
    if (isFormulaError(salvage)) return salvage;
    if (isFormulaError(life)) return life;
    if (isFormulaError(period)) return period;
    if (isFormulaError(month)) return month;

    if (cost <= 0 || salvage < 0 || life <= 0 || salvage > cost || month > 12) {
      return createError(FormulaErrorType.NUM, 'DB arguments are out of range');
    }

    const depreciationRate = Math.round((1 - Math.pow(salvage / cost, 1 / life)) * 1000) / 1000;
    const depreciableAmount = Math.max(cost - salvage, 0);
    const wholeLife = Math.floor(life);
    const firstPeriodDepreciation = Math.min(depreciableAmount, cost * depreciationRate * month / 12);

    if (period === 1) {
      return firstPeriodDepreciation;
    }

    let accumulated = firstPeriodDepreciation;
    for (let currentPeriod = 2; currentPeriod < period; currentPeriod += 1) {
      const depreciation = Math.min(
        Math.max(depreciableAmount - accumulated, 0),
        (cost - accumulated) * depreciationRate,
      );
      accumulated += depreciation;
    }

    let depreciation = Math.min(
      Math.max(depreciableAmount - accumulated, 0),
      (cost - accumulated) * depreciationRate,
    );

    if (period === wholeLife + 1 && month < 12) {
      depreciation *= (12 - month) / 12;
    }

    return depreciation;
  },
};

const DDB: FunctionDefinition = {
  name: 'DDB',
  minArgs: 4,
  maxArgs: 5,
  description: 'Returns the depreciation of an asset for a specified period using the double-declining balance method or another factor',
  calculate: (args: FormulaValue[]): FormulaValue => {
    const cost = parseRequiredNumberArg(args[0], 'cost');
    const salvage = parseRequiredNumberArg(args[1], 'salvage');
    const life = parseRequiredNumberArg(args[2], 'life');
    const period = parsePositiveIntegerArg(args[3], 'period');
    const factor = args[4] === undefined || args[4] === null || args[4] === ''
      ? 2
      : parseRequiredNumberArg(args[4], 'factor');

    if (isFormulaError(cost)) return cost;
    if (isFormulaError(salvage)) return salvage;
    if (isFormulaError(life)) return life;
    if (isFormulaError(period)) return period;
    if (isFormulaError(factor)) return factor;

    if (cost <= 0 || salvage < 0 || life <= 0 || salvage > cost || factor <= 0) {
      return createError(FormulaErrorType.NUM, 'DDB arguments are out of range');
    }

    let bookValue = cost;
    for (let currentPeriod = 1; currentPeriod <= period; currentPeriod += 1) {
      const depreciation = Math.min(
        (bookValue * factor) / life,
        Math.max(bookValue - salvage, 0),
      );

      if (currentPeriod === period) {
        return depreciation;
      }

      bookValue -= depreciation;
    }

    return 0;
  },
};

const DISC: FunctionDefinition = {
  name: 'DISC',
  minArgs: 4,
  maxArgs: 5,
  description: 'Returns the discount rate for a security',
  calculate: (args: FormulaValue[]): FormulaValue => {
    const settlement = parseFinancialDateArg(args[0], 'settlement');
    const maturity = parseFinancialDateArg(args[1], 'maturity');
    const pr = parseRequiredNumberArg(args[2], 'pr');
    const redemption = parseRequiredNumberArg(args[3], 'redemption');
    const basis = parseBasisArg(args[4], 0);

    if (isFormulaError(settlement)) return settlement;
    if (isFormulaError(maturity)) return maturity;
    if (isFormulaError(pr)) return pr;
    if (isFormulaError(redemption)) return redemption;
    if (isFormulaError(basis)) return basis;

    if (settlement >= maturity || pr <= 0 || redemption <= 0) {
      return createError(FormulaErrorType.NUM, 'DISC arguments are out of range');
    }

    const fraction = yearFraction(settlement, maturity, basis);
    if (fraction <= 0) {
      return createError(FormulaErrorType.NUM, 'Date difference must be positive');
    }

    return ((redemption - pr) / redemption) / fraction;
  },
};

const DOLLARDE: FunctionDefinition = {
  name: 'DOLLARDE',
  minArgs: 2,
  maxArgs: 2,
  description: 'Converts a dollar price expressed as a fraction into a decimal number',
  calculate: (args: FormulaValue[]): FormulaValue => {
    const fractionalDollar = parseRequiredNumberArg(args[0], 'fractional_dollar');
    const fractionValue = parseRequiredNumberArg(args[1], 'fraction');

    if (isFormulaError(fractionalDollar)) return fractionalDollar;
    if (isFormulaError(fractionValue)) return fractionValue;

    const fraction = Math.trunc(fractionValue);
    if (fraction < 1) {
      return createError(FormulaErrorType.NUM, 'fraction must be greater than or equal to 1');
    }

    const sign = fractionalDollar < 0 ? -1 : 1;
    const absoluteDollar = Math.abs(fractionalDollar);
    const integerPart = Math.floor(absoluteDollar);
    const decimalPart = absoluteDollar - integerPart;
    const digits = Math.ceil(Math.log10(fraction));
    const numerator = Math.round(decimalPart * Math.pow(10, digits));

    return sign * (integerPart + numerator / fraction);
  },
};

const DOLLARFR: FunctionDefinition = {
  name: 'DOLLARFR',
  minArgs: 2,
  maxArgs: 2,
  description: 'Converts a dollar price expressed as a decimal number into a fraction',
  calculate: (args: FormulaValue[]): FormulaValue => {
    const decimalDollar = parseRequiredNumberArg(args[0], 'decimal_dollar');
    const fractionValue = parseRequiredNumberArg(args[1], 'fraction');

    if (isFormulaError(decimalDollar)) return decimalDollar;
    if (isFormulaError(fractionValue)) return fractionValue;

    const fraction = Math.trunc(fractionValue);
    if (fraction < 1) {
      return createError(FormulaErrorType.NUM, 'fraction must be greater than or equal to 1');
    }

    const sign = decimalDollar < 0 ? -1 : 1;
    const absoluteDollar = Math.abs(decimalDollar);
    const integerPart = Math.floor(absoluteDollar);
    const decimalPart = absoluteDollar - integerPart;
    const digits = Math.ceil(Math.log10(fraction));

    return sign * (integerPart + (decimalPart * fraction) / Math.pow(10, digits));
  },
};

const DURATION: FunctionDefinition = {
  name: 'DURATION',
  minArgs: 6,
  maxArgs: 7,
  description: 'Returns the annual duration of a security with periodic interest payments',
  calculate: (args: FormulaValue[]): FormulaValue => {
    const settlement = parseFinancialDateArg(args[0], 'settlement');
    const maturity = parseFinancialDateArg(args[1], 'maturity');
    const coupon = parseRequiredNumberArg(args[2], 'coupon');
    const yld = parseRequiredNumberArg(args[3], 'yld');
    const frequency = parseFrequencyArg(args[4]);
    const basis = parseBasisArg(args[5], 0);

    if (isFormulaError(settlement)) return settlement;
    if (isFormulaError(maturity)) return maturity;
    if (isFormulaError(coupon)) return coupon;
    if (isFormulaError(yld)) return yld;
    if (isFormulaError(frequency)) return frequency;
    if (isFormulaError(basis)) return basis;

    if (settlement >= maturity || coupon < 0 || yld < 0) {
      return createError(FormulaErrorType.NUM, 'DURATION arguments are out of range');
    }

    const period = getCouponPeriod(settlement, maturity, frequency);
    if (isFormulaError(period)) return period;

    const remainingCoupons = getCouponCountRemaining(period.next, maturity, frequency);
    const periodDays = getCouponDayCount(period.previous, period.next, basis);
    const daysToNext = getCouponDayCount(settlement, period.next, basis);

    if (periodDays <= 0) {
      return createError(FormulaErrorType.NUM, 'Invalid coupon period');
    }

    const timeToNextCoupon = daysToNext / periodDays;
    const periodicYield = yld / frequency;
    const periodicCoupon = (100 * coupon) / frequency;

    let price = 0;
    let weightedPresentValue = 0;

    for (let index = 0; index < remainingCoupons; index += 1) {
      const periodsUntilPayment = timeToNextCoupon + index;
      const cashFlow = index === remainingCoupons - 1 ? periodicCoupon + 100 : periodicCoupon;
      const presentValue = cashFlow / Math.pow(1 + periodicYield, periodsUntilPayment);

      price += presentValue;
      weightedPresentValue += (periodsUntilPayment / frequency) * presentValue;
    }

    return weightedPresentValue / price;
  },
};

const EFFECT: FunctionDefinition = {
  name: 'EFFECT',
  minArgs: 2,
  maxArgs: 2,
  description: 'Returns the effective annual interest rate',
  calculate: (args: FormulaValue[]): FormulaValue => {
    const nominalRate = parseRequiredNumberArg(args[0], 'nominal_rate');
    const nperyValue = parseRequiredNumberArg(args[1], 'npery');

    if (isFormulaError(nominalRate)) return nominalRate;
    if (isFormulaError(nperyValue)) return nperyValue;

    const npery = Math.trunc(nperyValue);
    if (nominalRate <= 0 || npery < 1) {
      return createError(FormulaErrorType.NUM, 'nominal_rate must be positive and npery must be at least 1');
    }

    return Math.pow(1 + nominalRate / npery, npery) - 1;
  },
};

const FV: FunctionDefinition = {
  name: 'FV',
  minArgs: 3,
  maxArgs: 5,
  description: 'Returns the future value of an investment',
  calculate: (args: FormulaValue[]): FormulaValue => {
    const rate = parseRequiredNumberArg(args[0], 'rate');
    const nper = parseRequiredNumberArg(args[1], 'nper');
    const pmt = parseRequiredNumberArg(args[2], 'pmt');
    const pv = args[3] === undefined || args[3] === null || args[3] === ''
      ? 0
      : parseRequiredNumberArg(args[3], 'pv');
    const typeValue = args[4] === undefined || args[4] === null || args[4] === ''
      ? 0
      : parseRequiredNumberArg(args[4], 'type');

    if (isFormulaError(rate)) return rate;
    if (isFormulaError(nper)) return nper;
    if (isFormulaError(pmt)) return pmt;
    if (isFormulaError(pv)) return pv;
    if (isFormulaError(typeValue)) return typeValue;

    const type = Math.trunc(typeValue);
    if (type !== 0 && type !== 1) {
      return createError(FormulaErrorType.NUM, 'type must be 0 or 1');
    }

    if (rate === -1) {
      return createError(FormulaErrorType.DIV_ZERO, 'rate of -100% causes division by zero');
    }
    if (rate === 0) {
      return -(pv + pmt * nper);
    }

    const growth = Math.pow(1 + rate, nper);
    return -(pv * growth + pmt * (1 + rate * type) * (growth - 1) / rate);
  },
};

const FVSCHEDULE: FunctionDefinition = {
  name: 'FVSCHEDULE',
  minArgs: 2,
  maxArgs: Infinity,
  description: 'Returns the future value of an initial principal after applying a series of compound interest rates',
  calculate: (args: FormulaValue[]): FormulaValue => {
    const principal = parseRequiredNumberArg(args[0], 'principal');
    if (isFormulaError(principal)) return principal;

    let futureValue = principal;
    for (let index = 1; index < args.length; index += 1) {
      const scheduleRate = parseRequiredNumberArg(args[index], `schedule${index}`);
      if (isFormulaError(scheduleRate)) return scheduleRate;
      futureValue *= 1 + scheduleRate;
    }

    return futureValue;
  },
};

const INTRATE: FunctionDefinition = {
  name: 'INTRATE',
  minArgs: 4,
  maxArgs: 5,
  description: 'Returns the interest rate for a fully invested security',
  calculate: (args: FormulaValue[]): FormulaValue => {
    const settlement = parseFinancialDateArg(args[0], 'settlement');
    const maturity = parseFinancialDateArg(args[1], 'maturity');
    const investment = parseRequiredNumberArg(args[2], 'investment');
    const redemption = parseRequiredNumberArg(args[3], 'redemption');
    const basis = parseBasisArg(args[4], 0);

    if (isFormulaError(settlement)) return settlement;
    if (isFormulaError(maturity)) return maturity;
    if (isFormulaError(investment)) return investment;
    if (isFormulaError(redemption)) return redemption;
    if (isFormulaError(basis)) return basis;

    if (settlement >= maturity || investment <= 0 || redemption <= 0) {
      return createError(FormulaErrorType.NUM, 'INTRATE arguments are out of range');
    }

    const fraction = yearFraction(settlement, maturity, basis);
    if (fraction <= 0) {
      return createError(FormulaErrorType.NUM, 'Date difference must be positive');
    }

    return ((redemption - investment) / investment) / fraction;
  },
};

const IPMT: FunctionDefinition = {
  name: 'IPMT',
  minArgs: 4,
  maxArgs: 6,
  description: 'Returns the interest payment for an investment for a given period',
  calculate: (args: FormulaValue[]): FormulaValue => {
    const rate = parseRequiredNumberArg(args[0], 'rate');
    const perValue = parseRequiredNumberArg(args[1], 'per');
    const nperValue = parseRequiredNumberArg(args[2], 'nper');
    const pv = parseRequiredNumberArg(args[3], 'pv');
    const fv = args[4] === undefined || args[4] === null || args[4] === ''
      ? 0
      : parseRequiredNumberArg(args[4], 'fv');
    const typeValue = args[5] === undefined || args[5] === null || args[5] === ''
      ? 0
      : parseRequiredNumberArg(args[5], 'type');

    if (isFormulaError(rate)) return rate;
    if (isFormulaError(perValue)) return perValue;
    if (isFormulaError(nperValue)) return nperValue;
    if (isFormulaError(pv)) return pv;
    if (isFormulaError(fv)) return fv;
    if (isFormulaError(typeValue)) return typeValue;

    const per = Math.trunc(perValue);
    const nper = Math.trunc(nperValue);
    const type = Math.trunc(typeValue);

    if (per < 1 || per > nper || nper < 1) {
      return createError(FormulaErrorType.NUM, 'per must be between 1 and nper');
    }
    if (type !== 0 && type !== 1) {
      return createError(FormulaErrorType.NUM, 'type must be 0 or 1');
    }

    if (type === 1 && per === 1) {
      // First annuity-due payment is at time 0 — no interest has accrued yet.
      return 0;
    }

    const payment = computeSignedPaymentAmount(rate, nper, pv, fv, type as 0 | 1);
    if (isFormulaError(payment)) return payment;

    if (type === 1) {
      // Annuity-due: payment `per` (at the start of period `per`) carries the
      // interest accrued over the PRIOR period on the post-payment balance.
      // Balance recurrence: B_k = (B_{k-1} + payment) * (1+rate), B_0 = pv.
      // IPMT(per) = -((B_{per-2} + payment) * rate).
      let bd = pv;
      for (let k = 1; k <= per - 2; k += 1) {
        bd = (bd + payment) * (1 + rate);
      }
      return -((bd + payment) * rate);
    }

    // Ordinary annuity (type 0): interest accrues on the balance at the START
    // of period `per`, i.e. after per-1 end-of-period payments.
    let balance = pv;
    for (let period = 1; period < per; period += 1) {
      balance = balance * (1 + rate) + payment;
    }
    return -(balance * rate);
  },
};

const IRR: FunctionDefinition = {
  name: 'IRR',
  minArgs: 1,
  maxArgs: 2,
  description: 'Returns the internal rate of return for a series of cash flows',
  calculate: () => createError(FormulaErrorType.VALUE),
  calculateWithRanges: (
    args: ASTNode[],
    expandRange: RangeExpander,
    evaluateNode: NodeEvaluator,
  ): FormulaValue => {
    if (args.length === 0) {
      return createError(FormulaErrorType.VALUE, 'IRR requires at least one value');
    }

    const valuesArg = args[0];
    const guessArg = args[1];
    const guessValue = guessArg ? toNumber(evaluateNode(guessArg)) : 0.1;
    if (isFormulaError(guessValue)) return guessValue;

    const cashFlows: number[] = [];

    if (valuesArg.type === ASTNodeType.RANGE || valuesArg.type === ASTNodeType.ARRAY_LITERAL) {
      const rangeValues = expandRange(valuesArg);
      if (isFormulaError(rangeValues)) return rangeValues;

      for (const value of rangeValues) {
        // Excel skips text, booleans, and empty cells in ranges for IRR
        if (value === null || value === '' || typeof value === 'boolean') continue;
        if (typeof value === 'string') {
          // Non-numeric text values in cell ranges are silently skipped
          const numeric = toNumber(value);
          if (isFormulaError(numeric)) continue;
          cashFlows.push(numeric);
        } else if (typeof value === 'number') {
          cashFlows.push(value);
        } else if (isFormulaError(value)) {
          return value;
        }
      }
    } else {
      const numeric = toNumber(evaluateNode(valuesArg));
      if (isFormulaError(numeric)) return numeric;
      cashFlows.push(numeric);
    }

    return computeIrr(cashFlows, guessValue, !!guessArg);
  },
};

const ISPMT: FunctionDefinition = {
  name: 'ISPMT',
  minArgs: 4,
  maxArgs: 4,
  description: 'Returns the interest paid during a specific period of an investment',
  calculate: (args: FormulaValue[]): FormulaValue => {
    const rate = parseRequiredNumberArg(args[0], 'rate');
    const per = parseRequiredNumberArg(args[1], 'per');
    const nper = parseRequiredNumberArg(args[2], 'nper');
    const pv = parseRequiredNumberArg(args[3], 'pv');

    if (isFormulaError(rate)) return rate;
    if (isFormulaError(per)) return per;
    if (isFormulaError(nper)) return nper;
    if (isFormulaError(pv)) return pv;

    if (nper === 0) {
      return createError(FormulaErrorType.NUM, 'nper must not be zero');
    }

    return pv * rate * (per / nper - 1);
  },
};

const MDURATION: FunctionDefinition = {
  name: 'MDURATION',
  minArgs: 6,
  maxArgs: 7,
  description: 'Returns the modified Macaulay duration for a security',
  calculate: (args: FormulaValue[]): FormulaValue => {
    const duration = DURATION.calculate(args, () => null);
    if (isFormulaError(duration)) return duration;
    if (typeof duration !== 'number') {
      return createError(FormulaErrorType.VALUE, 'MDURATION requires a numeric duration');
    }

    const yld = parseRequiredNumberArg(args[3], 'yld');
    const frequency = parseFrequencyArg(args[4]);
    if (isFormulaError(yld)) return yld;
    if (isFormulaError(frequency)) return frequency;

    return duration / (1 + yld / frequency);
  },
};

const MIRR: FunctionDefinition = {
  name: 'MIRR',
  minArgs: 3,
  maxArgs: 3,
  description: 'Returns the modified internal rate of return for a series of periodic cash flows',
  calculate: () => createError(FormulaErrorType.VALUE),
  calculateWithRanges: (
    args: ASTNode[],
    expandRange: RangeExpander,
    evaluateNode: NodeEvaluator,
  ): FormulaValue => {
    const valuesArg = collectRangeAwareArgs(args[0], expandRange, evaluateNode);
    if (isFormulaError(valuesArg)) return valuesArg;

    const financeRate = parseRequiredNumberArg(evaluateNode(args[1]), 'finance_rate');
    const reinvestRate = parseRequiredNumberArg(evaluateNode(args[2]), 'reinvest_rate');
    if (isFormulaError(financeRate)) return financeRate;
    if (isFormulaError(reinvestRate)) return reinvestRate;

    const cashFlows: number[] = [];
    for (const value of valuesArg) {
      // Excel skips text, empty cells, and booleans in range references for MIRR
      if (value === null || value === '') continue;
      if (typeof value === 'boolean') continue;
      if (typeof value === 'string') {
        const numeric = toNumber(value);
        if (isFormulaError(numeric)) continue;
        cashFlows.push(numeric);
      } else if (typeof value === 'number') {
        cashFlows.push(value);
      } else if (isFormulaError(value)) {
        return value;
      }
    }

    return computeMirr(cashFlows, financeRate, reinvestRate);
  },
};

const NPER: FunctionDefinition = {
  name: 'NPER',
  minArgs: 3,
  maxArgs: 5,
  description: 'Returns the number of periods for an investment',
  calculate: (args: FormulaValue[]): FormulaValue => {
    const rate = parseRequiredNumberArg(args[0], 'rate');
    const pmt = parseRequiredNumberArg(args[1], 'pmt');
    const pv = parseRequiredNumberArg(args[2], 'pv');
    const fv = parseOptionalNumberArg(args[3], 'fv', 0);
    const type = parsePaymentTypeArg(args[4]);

    if (isFormulaError(rate)) return rate;
    if (isFormulaError(pmt)) return pmt;
    if (isFormulaError(pv)) return pv;
    if (isFormulaError(fv)) return fv;
    if (isFormulaError(type)) return type;

    if (rate === -1) {
      return createError(FormulaErrorType.NUM, 'rate of -100% causes division by zero');
    }
    if (rate === 0) {
      if (pmt === 0) {
        return createError(FormulaErrorType.NUM, 'pmt must not be zero when rate is zero');
      }
      return -(pv + fv) / pmt;
    }

    const numerator = pmt * (1 + rate * type) - fv * rate;
    const denominator = pmt * (1 + rate * type) + pv * rate;
    if (denominator === 0 || numerator / denominator <= 0) {
      return createError(FormulaErrorType.NUM, 'NPER arguments are out of range');
    }

    return Math.log(numerator / denominator) / Math.log(1 + rate);
  },
};

const NPV: FunctionDefinition = {
  name: 'NPV',
  minArgs: 2,
  maxArgs: Infinity,
  description: 'Returns the net present value of an investment',
  calculate: (args: FormulaValue[]): FormulaValue => {
    const rate = parseRequiredNumberArg(args[0], 'rate');
    if (isFormulaError(rate)) return rate;
    if (rate === -1) {
      return createError(FormulaErrorType.DIV_ZERO, 'rate of -100% causes division by zero');
    }
    if (rate < -1) {
      return createError(FormulaErrorType.NUM, 'rate must be greater than -1');
    }

    let total = 0;
    let period = 0;
    for (let index = 1; index < args.length; index += 1) {
      const arg = args[index];
      // Excel skips text, booleans, and empty cells from ranges in NPV
      if (arg === null || arg === '' || typeof arg === 'boolean') continue;
      if (typeof arg === 'string') {
        const numeric = toNumber(arg);
        if (isFormulaError(numeric)) continue;
        period += 1;
        total += numeric / Math.pow(1 + rate, period);
      } else if (typeof arg === 'number') {
        period += 1;
        total += arg / Math.pow(1 + rate, period);
      } else if (isFormulaError(arg)) {
        return arg;
      }
    }
    return total;
  },
};

const ODDFPRICE: FunctionDefinition = {
  name: 'ODDFPRICE',
  minArgs: 8,
  maxArgs: 9,
  description: 'Returns the price per $100 face value of a security with an odd first period',
  calculate: (args: FormulaValue[]): FormulaValue => {
    const issue = parseFinancialDateArg(args[2], 'issue');
    const firstCoupon = parseFinancialDateArg(args[3], 'first_coupon');
    if (isFormulaError(issue)) return issue;
    if (isFormulaError(firstCoupon)) return firstCoupon;
    if (issue >= firstCoupon) {
      return createError(FormulaErrorType.NUM, 'issue must be before first_coupon');
    }

    const settlement = parseFinancialDateArg(args[0], 'settlement');
    const maturity = parseFinancialDateArg(args[1], 'maturity');
    const rate = parseRequiredNumberArg(args[4], 'rate');
    const yld = parseRequiredNumberArg(args[5], 'yld');
    const redemption = parseRequiredNumberArg(args[6], 'redemption');
    const frequency = parseFrequencyArg(args[7]);
    const basis = parseBasisArg(args[8], 0);

    if (isFormulaError(settlement)) return settlement;
    if (isFormulaError(maturity)) return maturity;
    if (isFormulaError(rate)) return rate;
    if (isFormulaError(yld)) return yld;
    if (isFormulaError(redemption)) return redemption;
    if (isFormulaError(frequency)) return frequency;
    if (isFormulaError(basis)) return basis;

    return computeOddFirstBondPrice(
      settlement,
      maturity,
      issue,
      firstCoupon,
      rate,
      yld,
      redemption,
      frequency,
      basis,
    );
  },
};

const ODDFYIELD: FunctionDefinition = {
  name: 'ODDFYIELD',
  minArgs: 8,
  maxArgs: 9,
  description: 'Returns the yield of a security with an odd first period',
  calculate: (args: FormulaValue[]): FormulaValue => {
    const issue = parseFinancialDateArg(args[2], 'issue');
    const firstCoupon = parseFinancialDateArg(args[3], 'first_coupon');
    if (isFormulaError(issue)) return issue;
    if (isFormulaError(firstCoupon)) return firstCoupon;
    if (issue >= firstCoupon) {
      return createError(FormulaErrorType.NUM, 'issue must be before first_coupon');
    }

    const settlement = parseFinancialDateArg(args[0], 'settlement');
    const maturity = parseFinancialDateArg(args[1], 'maturity');
    const rate = parseRequiredNumberArg(args[4], 'rate');
    const pr = parseRequiredNumberArg(args[5], 'pr');
    const redemption = parseRequiredNumberArg(args[6], 'redemption');
    const frequency = parseFrequencyArg(args[7]);
    const basis = parseBasisArg(args[8], 0);

    if (isFormulaError(settlement)) return settlement;
    if (isFormulaError(maturity)) return maturity;
    if (isFormulaError(rate)) return rate;
    if (isFormulaError(pr)) return pr;
    if (isFormulaError(redemption)) return redemption;
    if (isFormulaError(frequency)) return frequency;
    if (isFormulaError(basis)) return basis;

    return solveNumericRoot(0.1, (guess) => {
      const price = computeOddFirstBondPrice(
        settlement,
        maturity,
        issue,
        firstCoupon,
        rate,
        guess,
        redemption,
        frequency,
        basis,
      );
      if (isFormulaError(price)) return price;
      return price - pr;
    });
  },
};

const ODDLPRICE: FunctionDefinition = {
  name: 'ODDLPRICE',
  minArgs: 7,
  maxArgs: 8,
  description: 'Returns the price per $100 face value of a security with an odd last period',
  calculate: (args: FormulaValue[]): FormulaValue => {
    const lastInterest = parseFinancialDateArg(args[2], 'last_interest');
    if (isFormulaError(lastInterest)) return lastInterest;

    const settlement = parseFinancialDateArg(args[0], 'settlement');
    const maturity = parseFinancialDateArg(args[1], 'maturity');
    const rate = parseRequiredNumberArg(args[3], 'rate');
    const yld = parseRequiredNumberArg(args[4], 'yld');
    const redemption = parseRequiredNumberArg(args[5], 'redemption');
    const frequency = parseFrequencyArg(args[6]);
    const basis = parseBasisArg(args[7], 0);

    if (isFormulaError(settlement)) return settlement;
    if (isFormulaError(maturity)) return maturity;
    if (isFormulaError(rate)) return rate;
    if (isFormulaError(yld)) return yld;
    if (isFormulaError(redemption)) return redemption;
    if (isFormulaError(frequency)) return frequency;
    if (isFormulaError(basis)) return basis;

    if (lastInterest >= maturity) {
      return createError(FormulaErrorType.NUM, 'last_interest must be before maturity');
    }

    return computeOddLastBondPrice(
      settlement,
      maturity,
      lastInterest,
      rate,
      yld,
      redemption,
      frequency,
      basis,
    );
  },
};

const ODDLYIELD: FunctionDefinition = {
  name: 'ODDLYIELD',
  minArgs: 7,
  maxArgs: 8,
  description: 'Returns the yield of a security with an odd last period',
  calculate: (args: FormulaValue[]): FormulaValue => {
    const lastInterest = parseFinancialDateArg(args[2], 'last_interest');
    if (isFormulaError(lastInterest)) return lastInterest;

    const settlement = parseFinancialDateArg(args[0], 'settlement');
    const maturity = parseFinancialDateArg(args[1], 'maturity');
    const rate = parseRequiredNumberArg(args[3], 'rate');
    const pr = parseRequiredNumberArg(args[4], 'pr');
    const redemption = parseRequiredNumberArg(args[5], 'redemption');
    const frequency = parseFrequencyArg(args[6]);
    const basis = parseBasisArg(args[7], 0);

    if (isFormulaError(settlement)) return settlement;
    if (isFormulaError(maturity)) return maturity;
    if (isFormulaError(rate)) return rate;
    if (isFormulaError(pr)) return pr;
    if (isFormulaError(redemption)) return redemption;
    if (isFormulaError(frequency)) return frequency;
    if (isFormulaError(basis)) return basis;

    if (lastInterest >= maturity) {
      return createError(FormulaErrorType.NUM, 'last_interest must be before maturity');
    }

    return solveNumericRoot(0.1, (guess) => {
      const price = computeOddLastBondPrice(
        settlement,
        maturity,
        lastInterest,
        rate,
        guess,
        redemption,
        frequency,
        basis,
      );
      if (isFormulaError(price)) return price;
      return price - pr;
    });
  },
};

const PDURATION: FunctionDefinition = {
  name: 'PDURATION',
  minArgs: 3,
  maxArgs: 3,
  description: 'Returns the number of periods required for an investment to reach a specified value',
  calculate: (args: FormulaValue[]): FormulaValue => {
    const rate = parseRequiredNumberArg(args[0], 'rate');
    const pv = parseRequiredNumberArg(args[1], 'pv');
    const fv = parseRequiredNumberArg(args[2], 'fv');

    if (isFormulaError(rate)) return rate;
    if (isFormulaError(pv)) return pv;
    if (isFormulaError(fv)) return fv;

    if (rate <= 0 || pv <= 0 || fv <= 0) {
      return createError(FormulaErrorType.NUM, 'PDURATION arguments are out of range');
    }

    return Math.log(fv / pv) / Math.log(1 + rate);
  },
};

const PMT: FunctionDefinition = {
  name: 'PMT',
  minArgs: 3,
  maxArgs: 5,
  description: 'Calculates the payment for a loan based on constant payments and a constant interest rate',
  calculate: (args: FormulaValue[]): FormulaValue => {
    const rate = parseRequiredNumberArg(args[0], 'rate');
    const nper = parseRequiredNumberArg(args[1], 'nper');
    const pv = parseRequiredNumberArg(args[2], 'pv');
    const fv = parseOptionalNumberArg(args[3], 'fv', 0);
    const type = parsePaymentTypeArg(args[4]);

    if (isFormulaError(rate)) return rate;
    if (isFormulaError(nper)) return nper;
    if (isFormulaError(pv)) return pv;
    if (isFormulaError(fv)) return fv;
    if (isFormulaError(type)) return type;
    if (nper === 0) {
      return createError(FormulaErrorType.NUM, 'nper must not be zero');
    }

    return computeSignedPaymentAmount(rate, nper, pv, fv, type);
  },
};

const PPMT: FunctionDefinition = {
  name: 'PPMT',
  minArgs: 4,
  maxArgs: 6,
  description: 'Returns the payment on the principal for an investment for a given period',
  calculate: (args: FormulaValue[]): FormulaValue => {
    const rate = parseRequiredNumberArg(args[0], 'rate');
    const perValue = parseRequiredNumberArg(args[1], 'per');
    const nperValue = parseRequiredNumberArg(args[2], 'nper');
    const pv = parseRequiredNumberArg(args[3], 'pv');
    const fv = parseOptionalNumberArg(args[4], 'fv', 0);
    const type = parsePaymentTypeArg(args[5]);

    if (isFormulaError(rate)) return rate;
    if (isFormulaError(perValue)) return perValue;
    if (isFormulaError(nperValue)) return nperValue;
    if (isFormulaError(pv)) return pv;
    if (isFormulaError(fv)) return fv;
    if (isFormulaError(type)) return type;

    const payment = computeSignedPaymentAmount(rate, nperValue, pv, fv, type);
    if (isFormulaError(payment)) return payment;
    const interestPayment = IPMT.calculate(args, () => null);
    if (isFormulaError(interestPayment)) return interestPayment;
    if (typeof interestPayment !== 'number') {
      return createError(FormulaErrorType.VALUE, 'PPMT requires a numeric interest payment');
    }

    return payment - interestPayment;
  },
};

const PRICE: FunctionDefinition = {
  name: 'PRICE',
  minArgs: 6,
  maxArgs: 7,
  description: 'Returns the price per $100 face value of a security that pays periodic interest',
  calculate: (args: FormulaValue[]): FormulaValue => {
    const settlement = parseFinancialDateArg(args[0], 'settlement');
    const maturity = parseFinancialDateArg(args[1], 'maturity');
    const rate = parseRequiredNumberArg(args[2], 'rate');
    const yld = parseRequiredNumberArg(args[3], 'yld');
    const redemption = parseRequiredNumberArg(args[4], 'redemption');
    const frequency = parseFrequencyArg(args[5]);
    const basis = parseBasisArg(args[6], 0);

    if (isFormulaError(settlement)) return settlement;
    if (isFormulaError(maturity)) return maturity;
    if (isFormulaError(rate)) return rate;
    if (isFormulaError(yld)) return yld;
    if (isFormulaError(redemption)) return redemption;
    if (isFormulaError(frequency)) return frequency;
    if (isFormulaError(basis)) return basis;

    return computeBondPrice(settlement, maturity, rate, yld, redemption, frequency, basis);
  },
};

const PRICEDISC: FunctionDefinition = {
  name: 'PRICEDISC',
  minArgs: 4,
  maxArgs: 5,
  description: 'Returns the price per $100 face value of a discounted security',
  calculate: (args: FormulaValue[]): FormulaValue => {
    const settlement = parseFinancialDateArg(args[0], 'settlement');
    const maturity = parseFinancialDateArg(args[1], 'maturity');
    const discount = parseRequiredNumberArg(args[2], 'discount');
    const redemption = parseRequiredNumberArg(args[3], 'redemption');
    const basis = parseBasisArg(args[4], 0);

    if (isFormulaError(settlement)) return settlement;
    if (isFormulaError(maturity)) return maturity;
    if (isFormulaError(discount)) return discount;
    if (isFormulaError(redemption)) return redemption;
    if (isFormulaError(basis)) return basis;

    if (settlement >= maturity || discount <= 0 || redemption <= 0) {
      return createError(FormulaErrorType.NUM, 'PRICEDISC arguments are out of range');
    }

    const fraction = yearFraction(settlement, maturity, basis);
    return redemption * (1 - discount * fraction);
  },
};

const PRICEMAT: FunctionDefinition = {
  name: 'PRICEMAT',
  minArgs: 5,
  maxArgs: 6,
  description: 'Returns the price per $100 face value of a security that pays interest at maturity',
  calculate: (args: FormulaValue[]): FormulaValue => {
    const settlement = parseFinancialDateArg(args[0], 'settlement');
    const maturity = parseFinancialDateArg(args[1], 'maturity');
    const issue = parseFinancialDateArg(args[2], 'issue');
    const rate = parseRequiredNumberArg(args[3], 'rate');
    const yld = parseRequiredNumberArg(args[4], 'yld');
    const basis = parseBasisArg(args[5], 0);

    if (isFormulaError(settlement)) return settlement;
    if (isFormulaError(maturity)) return maturity;
    if (isFormulaError(issue)) return issue;
    if (isFormulaError(rate)) return rate;
    if (isFormulaError(yld)) return yld;
    if (isFormulaError(basis)) return basis;

    return computeMaturityPrice(settlement, maturity, issue, rate, yld, basis);
  },
};

const PV: FunctionDefinition = {
  name: 'PV',
  minArgs: 3,
  maxArgs: 5,
  description: 'Returns the present value of an investment',
  calculate: (args: FormulaValue[]): FormulaValue => {
    const rate = parseRequiredNumberArg(args[0], 'rate');
    const nper = parseRequiredNumberArg(args[1], 'nper');
    const pmt = parseRequiredNumberArg(args[2], 'pmt');
    const fv = parseOptionalNumberArg(args[3], 'fv', 0);
    const type = parsePaymentTypeArg(args[4]);

    if (isFormulaError(rate)) return rate;
    if (isFormulaError(nper)) return nper;
    if (isFormulaError(pmt)) return pmt;
    if (isFormulaError(fv)) return fv;
    if (isFormulaError(type)) return type;

    if (rate === -1) {
      return createError(FormulaErrorType.DIV_ZERO, 'rate of -100% causes division by zero');
    }
    if (rate === 0) {
      return -(fv + pmt * nper);
    }

    const growth = Math.pow(1 + rate, nper);
    return -(fv + pmt * (1 + rate * type) * (growth - 1) / rate) / growth;
  },
};

const RATE: FunctionDefinition = {
  name: 'RATE',
  minArgs: 3,
  maxArgs: 6,
  description: 'Returns the interest rate per period of an annuity',
  calculate: (args: FormulaValue[]): FormulaValue => {
    const nper = parseRequiredNumberArg(args[0], 'nper');
    const pmt = parseRequiredNumberArg(args[1], 'pmt');
    const pv = parseRequiredNumberArg(args[2], 'pv');
    const fv = parseOptionalNumberArg(args[3], 'fv', 0);
    const type = parsePaymentTypeArg(args[4]);
    const guess = parseOptionalNumberArg(args[5], 'guess', 0.1);

    if (isFormulaError(nper)) return nper;
    if (isFormulaError(pmt)) return pmt;
    if (isFormulaError(pv)) return pv;
    if (isFormulaError(fv)) return fv;
    if (isFormulaError(type)) return type;
    if (isFormulaError(guess)) return guess;
    if (nper === 0) {
      return createError(FormulaErrorType.NUM, 'nper must not be zero');
    }

    // RATE uses Newton-Raphson with analytical derivative (matching Excel's approach)
    let rate = guess;
    for (let iteration = 0; iteration < 100; iteration += 1) {
      const growth = Math.pow(1 + rate, nper);
      const growthDeriv = nper * Math.pow(1 + rate, nper - 1);

      let val: number;
      let deriv: number;

      if (Math.abs(rate) < 1e-10) {
        // Near zero: linear approximation avoids 0/0
        val = pv + pmt * nper + fv;
        deriv = pv * nper + pmt * nper * (nper - 1) / 2;
      } else {
        val = fv + pv * growth + pmt * (1 + rate * type) * (growth - 1) / rate;
        deriv = pv * growthDeriv
          + pmt * (type * (growth - 1) / rate + (1 + rate * type) * (growthDeriv * rate - (growth - 1)) / (rate * rate));
      }

      if (Math.abs(val) < 1e-7) {
        return rate;
      }
      if (Math.abs(deriv) < 1e-14) {
        break;
      }

      const nextRate = rate - val / deriv;
      if (!Number.isFinite(nextRate) || nextRate <= -1) {
        break;
      }
      if (Math.abs(nextRate - rate) < 1e-7) {
        return nextRate;
      }
      rate = nextRate;
    }

    return createError(FormulaErrorType.NUM, 'RATE did not converge');
  },
};

const RECEIVED: FunctionDefinition = {
  name: 'RECEIVED',
  minArgs: 4,
  maxArgs: 5,
  description: 'Returns the amount received at maturity for a fully invested security',
  calculate: (args: FormulaValue[]): FormulaValue => {
    const settlement = parseFinancialDateArg(args[0], 'settlement');
    const maturity = parseFinancialDateArg(args[1], 'maturity');
    const investment = parseRequiredNumberArg(args[2], 'investment');
    const discount = parseRequiredNumberArg(args[3], 'discount');
    const basis = parseBasisArg(args[4], 0);

    if (isFormulaError(settlement)) return settlement;
    if (isFormulaError(maturity)) return maturity;
    if (isFormulaError(investment)) return investment;
    if (isFormulaError(discount)) return discount;
    if (isFormulaError(basis)) return basis;

    if (settlement >= maturity || investment <= 0 || discount <= 0) {
      return createError(FormulaErrorType.NUM, 'RECEIVED arguments are out of range');
    }

    const fraction = yearFraction(settlement, maturity, basis);
    return investment / (1 - discount * fraction);
  },
};

const RRI: FunctionDefinition = {
  name: 'RRI',
  minArgs: 3,
  maxArgs: 3,
  description: 'Returns an equivalent interest rate for the growth of an investment',
  calculate: (args: FormulaValue[]): FormulaValue => {
    const nper = parseRequiredNumberArg(args[0], 'nper');
    const pv = parseRequiredNumberArg(args[1], 'pv');
    const fv = parseRequiredNumberArg(args[2], 'fv');

    if (isFormulaError(nper)) return nper;
    if (isFormulaError(pv)) return pv;
    if (isFormulaError(fv)) return fv;
    if (nper <= 0 || pv <= 0 || fv <= 0) {
      return createError(FormulaErrorType.NUM, 'RRI arguments are out of range');
    }

    return Math.pow(fv / pv, 1 / nper) - 1;
  },
};

const SLN: FunctionDefinition = {
  name: 'SLN',
  minArgs: 3,
  maxArgs: 3,
  description: 'Returns the straight-line depreciation of an asset for one period',
  calculate: (args: FormulaValue[]): FormulaValue => {
    const cost = parseRequiredNumberArg(args[0], 'cost');
    const salvage = parseRequiredNumberArg(args[1], 'salvage');
    const life = parseRequiredNumberArg(args[2], 'life');

    if (isFormulaError(cost)) return cost;
    if (isFormulaError(salvage)) return salvage;
    if (isFormulaError(life)) return life;
    if (life <= 0) {
      return createError(FormulaErrorType.NUM, 'life must be positive');
    }

    return (cost - salvage) / life;
  },
};

const STOCKHISTORY: FunctionDefinition = {
  name: 'STOCKHISTORY',
  minArgs: 2,
  maxArgs: Infinity,
  description: 'Returns historical data about a financial instrument',
  calculate: (): FormulaValue =>
    createError(FormulaErrorType.NA, 'STOCKHISTORY requires an online market data provider'),
};

const SYD: FunctionDefinition = {
  name: 'SYD',
  minArgs: 4,
  maxArgs: 4,
  description: 'Returns the sum-of-years digits depreciation of an asset for a specified period',
  calculate: (args: FormulaValue[]): FormulaValue => {
    const cost = parseRequiredNumberArg(args[0], 'cost');
    const salvage = parseRequiredNumberArg(args[1], 'salvage');
    const life = parseRequiredNumberArg(args[2], 'life');
    const period = parseRequiredNumberArg(args[3], 'per');

    if (isFormulaError(cost)) return cost;
    if (isFormulaError(salvage)) return salvage;
    if (isFormulaError(life)) return life;
    if (isFormulaError(period)) return period;
    if (life <= 0 || period <= 0 || period > life) {
      return createError(FormulaErrorType.NUM, 'SYD arguments are out of range');
    }

    return ((cost - salvage) * (life - period + 1) * 2) / (life * (life + 1));
  },
};

const TBILLEQ: FunctionDefinition = {
  name: 'TBILLEQ',
  minArgs: 3,
  maxArgs: 3,
  description: 'Returns the bond-equivalent yield for a Treasury bill',
  calculate: (args: FormulaValue[]): FormulaValue => {
    const settlement = parseFinancialDateArg(args[0], 'settlement');
    const maturity = parseFinancialDateArg(args[1], 'maturity');
    const discount = parseRequiredNumberArg(args[2], 'discount');

    if (isFormulaError(settlement)) return settlement;
    if (isFormulaError(maturity)) return maturity;
    if (isFormulaError(discount)) return discount;

    const days = validateTBillDates(settlement, maturity);
    if (isFormulaError(days)) return days;
    if (discount <= 0) {
      return createError(FormulaErrorType.NUM, 'discount must be positive');
    }

    return (365 * discount) / (360 - discount * days);
  },
};

const TBILLPRICE: FunctionDefinition = {
  name: 'TBILLPRICE',
  minArgs: 3,
  maxArgs: 3,
  description: 'Returns the price per $100 face value for a Treasury bill',
  calculate: (args: FormulaValue[]): FormulaValue => {
    const settlement = parseFinancialDateArg(args[0], 'settlement');
    const maturity = parseFinancialDateArg(args[1], 'maturity');
    const discount = parseRequiredNumberArg(args[2], 'discount');

    if (isFormulaError(settlement)) return settlement;
    if (isFormulaError(maturity)) return maturity;
    if (isFormulaError(discount)) return discount;

    const days = validateTBillDates(settlement, maturity);
    if (isFormulaError(days)) return days;
    if (discount <= 0) {
      return createError(FormulaErrorType.NUM, 'discount must be positive');
    }

    return 100 * (1 - (discount * days) / 360);
  },
};

const TBILLYIELD: FunctionDefinition = {
  name: 'TBILLYIELD',
  minArgs: 3,
  maxArgs: 3,
  description: 'Returns the yield for a Treasury bill',
  calculate: (args: FormulaValue[]): FormulaValue => {
    const settlement = parseFinancialDateArg(args[0], 'settlement');
    const maturity = parseFinancialDateArg(args[1], 'maturity');
    const pr = parseRequiredNumberArg(args[2], 'pr');

    if (isFormulaError(settlement)) return settlement;
    if (isFormulaError(maturity)) return maturity;
    if (isFormulaError(pr)) return pr;

    const days = validateTBillDates(settlement, maturity);
    if (isFormulaError(days)) return days;
    if (pr <= 0) {
      return createError(FormulaErrorType.NUM, 'pr must be positive');
    }

    return ((100 - pr) / pr) * (360 / days);
  },
};

const VDB: FunctionDefinition = {
  name: 'VDB',
  minArgs: 5,
  maxArgs: 7,
  description: 'Returns the depreciation of an asset using the variable declining balance method',
  calculate: (args: FormulaValue[]): FormulaValue => {
    const cost = parseRequiredNumberArg(args[0], 'cost');
    const salvage = parseRequiredNumberArg(args[1], 'salvage');
    const life = parseRequiredNumberArg(args[2], 'life');
    const startPeriod = parseRequiredNumberArg(args[3], 'start_period');
    const endPeriod = parseRequiredNumberArg(args[4], 'end_period');
    const factor = parseOptionalNumberArg(args[5], 'factor', 2);
    const noSwitch = parseOptionalBooleanArg(args[6], false);

    if (isFormulaError(cost)) return cost;
    if (isFormulaError(salvage)) return salvage;
    if (isFormulaError(life)) return life;
    if (isFormulaError(startPeriod)) return startPeriod;
    if (isFormulaError(endPeriod)) return endPeriod;
    if (isFormulaError(factor)) return factor;
    if (isFormulaError(noSwitch)) return noSwitch;

    if (life <= 0 || factor <= 0 || startPeriod < 0 || endPeriod <= startPeriod || cost < salvage) {
      return createError(FormulaErrorType.NUM, 'VDB arguments are out of range');
    }

    let balance = cost;
    let total = 0;
    const finalPeriod = Math.ceil(endPeriod);

    for (let period = 1; period <= finalPeriod && balance > salvage; period += 1) {
      const remainingLife = life - (period - 1);
      if (remainingLife <= 0) break;

      const ddbDepreciation = Math.min((balance * factor) / life, balance - salvage);
      const straightLineDepreciation = (balance - salvage) / remainingLife;
      const depreciation = noSwitch
        ? ddbDepreciation
        : Math.min(balance - salvage, Math.max(ddbDepreciation, straightLineDepreciation));

      const overlapStart = Math.max(startPeriod, period - 1);
      const overlapEnd = Math.min(endPeriod, period);
      if (overlapEnd > overlapStart) {
        total += depreciation * (overlapEnd - overlapStart);
      }

      balance -= depreciation;
    }

    return total;
  },
};

const XNPV: FunctionDefinition = {
  name: 'XNPV',
  minArgs: 3,
  maxArgs: 3,
  description: 'Returns the net present value for a schedule of cash flows that is not necessarily periodic',
  calculate: () => createError(FormulaErrorType.VALUE),
  calculateWithRanges: (
    args: ASTNode[],
    expandRange: RangeExpander,
    evaluateNode: NodeEvaluator,
  ): FormulaValue => {
    const rate = parseRequiredNumberArg(evaluateNode(args[0]), 'rate');
    if (isFormulaError(rate)) return rate;
    if (rate <= -1) {
      return createError(FormulaErrorType.NUM, 'rate must be greater than -1');
    }

    const rawValues = collectRangeAwareArgs(args[1], expandRange, evaluateNode);
    const rawDates = collectRangeAwareArgs(args[2], expandRange, evaluateNode);
    if (isFormulaError(rawValues)) return rawValues;
    if (isFormulaError(rawDates)) return rawDates;
    if (rawValues.length !== rawDates.length || rawValues.length === 0) {
      return createError(FormulaErrorType.NUM, 'values and dates must have the same length');
    }

    const values: number[] = [];
    const dates: Date[] = [];
    for (let index = 0; index < rawValues.length; index += 1) {
      const rawDate = rawDates[index];
      // Date arg accepts numeric serials AND ISO strings like "2024-01-01"
      // (Excel-online & WPS auto-coerce — parseFinancialDateArg does both).
      const numeric = toNumber(rawValues[index]);
      const date = parseFinancialDateArg(rawDate, `date${index + 1}`);
      if (isFormulaError(numeric)) return numeric;
      if (isFormulaError(date)) return date;
      values.push(numeric);
      dates.push(date);
    }

    return computeXnpv(rate, values, dates);
  },
};

const XIRR: FunctionDefinition = {
  name: 'XIRR',
  minArgs: 2,
  maxArgs: 3,
  description: 'Returns the internal rate of return for a schedule of cash flows that is not necessarily periodic',
  calculate: () => createError(FormulaErrorType.VALUE),
  calculateWithRanges: (
    args: ASTNode[],
    expandRange: RangeExpander,
    evaluateNode: NodeEvaluator,
  ): FormulaValue => {
    const rawValues = collectRangeAwareArgs(args[0], expandRange, evaluateNode);
    const rawDates = collectRangeAwareArgs(args[1], expandRange, evaluateNode);
    const guess = args[2] ? parseRequiredNumberArg(evaluateNode(args[2]), 'guess') : 0.1;

    if (isFormulaError(rawValues)) return rawValues;
    if (isFormulaError(rawDates)) return rawDates;
    if (isFormulaError(guess)) return guess;
    // Excel rejects guesses too close to -1 (causes numerical instability)
    if (guess <= -0.99) {
      return createError(FormulaErrorType.NUM, 'guess is too close to -1');
    }
    if (rawValues.length !== rawDates.length || rawValues.length === 0) {
      return createError(FormulaErrorType.NUM, 'values and dates must have the same length');
    }

    const values: number[] = [];
    const dates: Date[] = [];
    for (let index = 0; index < rawValues.length; index += 1) {
      const rawVal = rawValues[index];
      const rawDate = rawDates[index];
      // Excel skips text, booleans, and empty cells in ranges
      if (rawVal === null || rawVal === '' || typeof rawVal === 'boolean') continue;

      // Date arg accepts ISO strings — parseFinancialDateArg coerces them.

      if (typeof rawVal === 'string') {
        const numeric = toNumber(rawVal);
        if (isFormulaError(numeric)) continue;
        const date = parseFinancialDateArg(rawDate, `date${index + 1}`);
        if (isFormulaError(date)) return date;
        values.push(numeric);
        dates.push(date);
      } else if (typeof rawVal === 'number') {
        const date = parseFinancialDateArg(rawDate, `date${index + 1}`);
        if (isFormulaError(date)) return date;
        values.push(rawVal);
        dates.push(date);
      } else if (isFormulaError(rawVal)) {
        return rawVal;
      }
    }

    const hasPositive = values.some((value) => value > 0);
    const hasNegative = values.some((value) => value < 0);
    if (!hasPositive || !hasNegative) {
      return createError(FormulaErrorType.NUM, 'XIRR requires at least one positive and one negative cash flow');
    }

    return solveNumericRoot(guess, (rateGuess) => computeXnpv(rateGuess, values, dates));
  },
};

const YIELD: FunctionDefinition = {
  name: 'YIELD',
  minArgs: 6,
  maxArgs: 7,
  description: 'Returns the yield on a security that pays periodic interest',
  calculate: (args: FormulaValue[]): FormulaValue => {
    const settlement = parseFinancialDateArg(args[0], 'settlement');
    const maturity = parseFinancialDateArg(args[1], 'maturity');
    const rate = parseRequiredNumberArg(args[2], 'rate');
    const pr = parseRequiredNumberArg(args[3], 'pr');
    const redemption = parseRequiredNumberArg(args[4], 'redemption');
    const frequency = parseFrequencyArg(args[5]);
    const basis = parseBasisArg(args[6], 0);

    if (isFormulaError(settlement)) return settlement;
    if (isFormulaError(maturity)) return maturity;
    if (isFormulaError(rate)) return rate;
    if (isFormulaError(pr)) return pr;
    if (isFormulaError(redemption)) return redemption;
    if (isFormulaError(frequency)) return frequency;
    if (isFormulaError(basis)) return basis;

    return solveNumericRoot(0.1, (guess) => {
      const price = computeBondPrice(settlement, maturity, rate, guess, redemption, frequency, basis);
      if (isFormulaError(price)) return price;
      return price - pr;
    });
  },
};

const YIELDDISC: FunctionDefinition = {
  name: 'YIELDDISC',
  minArgs: 4,
  maxArgs: 5,
  description: 'Returns the annual yield for a discounted security',
  calculate: (args: FormulaValue[]): FormulaValue => {
    const settlement = parseFinancialDateArg(args[0], 'settlement');
    const maturity = parseFinancialDateArg(args[1], 'maturity');
    const pr = parseRequiredNumberArg(args[2], 'pr');
    const redemption = parseRequiredNumberArg(args[3], 'redemption');
    const basis = parseBasisArg(args[4], 0);

    if (isFormulaError(settlement)) return settlement;
    if (isFormulaError(maturity)) return maturity;
    if (isFormulaError(pr)) return pr;
    if (isFormulaError(redemption)) return redemption;
    if (isFormulaError(basis)) return basis;

    if (settlement >= maturity || pr <= 0 || redemption <= 0) {
      return createError(FormulaErrorType.NUM, 'YIELDDISC arguments are out of range');
    }

    const fraction = yearFraction(settlement, maturity, basis);
    return ((redemption - pr) / pr) / fraction;
  },
};

const YIELDMAT: FunctionDefinition = {
  name: 'YIELDMAT',
  minArgs: 5,
  maxArgs: 6,
  description: 'Returns the annual yield of a security that pays interest at maturity',
  calculate: (args: FormulaValue[]): FormulaValue => {
    const settlement = parseFinancialDateArg(args[0], 'settlement');
    const maturity = parseFinancialDateArg(args[1], 'maturity');
    const issue = parseFinancialDateArg(args[2], 'issue');
    const rate = parseRequiredNumberArg(args[3], 'rate');
    const pr = parseRequiredNumberArg(args[4], 'pr');
    const basis = parseBasisArg(args[5], 0);

    if (isFormulaError(settlement)) return settlement;
    if (isFormulaError(maturity)) return maturity;
    if (isFormulaError(issue)) return issue;
    if (isFormulaError(rate)) return rate;
    if (isFormulaError(pr)) return pr;
    if (isFormulaError(basis)) return basis;

    if (issue >= settlement || settlement >= maturity || pr <= 0 || rate < 0) {
      return createError(FormulaErrorType.NUM, 'YIELDMAT arguments are out of range');
    }

    const accrualFraction = yearFraction(issue, maturity, basis);
    const discountFraction = yearFraction(settlement, maturity, basis);
    const accruedInterestFraction = yearFraction(issue, settlement, basis);
    return (
      (100 + 100 * rate * accrualFraction) / (pr + 100 * rate * accruedInterestFraction) - 1
    ) / discountFraction;
  },
};

const NOMINAL: FunctionDefinition = {
  name: 'NOMINAL',
  minArgs: 2,
  maxArgs: 2,
  description: 'Returns the annual nominal interest rate',
  calculate: (args: FormulaValue[]): FormulaValue => {
    const effectRate = parseRequiredNumberArg(args[0], 'effect_rate');
    const nperyValue = parseRequiredNumberArg(args[1], 'npery');

    if (isFormulaError(effectRate)) return effectRate;
    if (isFormulaError(nperyValue)) return nperyValue;

    const npery = Math.trunc(nperyValue);
    if (effectRate <= 0 || npery <= 0) {
      return createError(FormulaErrorType.NUM, 'effect_rate and npery must be positive');
    }

    return npery * (Math.pow(1 + effectRate, 1 / npery) - 1);
  },
};

export const financialFunctions: FunctionDefinition[] = [
  ACCRINT,
  ACCRINTM,
  AMORLINC,
  COUPDAYBS,
  COUPDAYS,
  COUPDAYSNC,
  COUPNCD,
  COUPNUM,
  COUPPCD,
  CUMIPMT,
  CUMPRINC,
  DB,
  DDB,
  DISC,
  DOLLARDE,
  DOLLARFR,
  DURATION,
  EFFECT,
  FV,
  FVSCHEDULE,
  INTRATE,
  IPMT,
  IRR,
  ISPMT,
  MDURATION,
  MIRR,
  NPER,
  NPV,
  ODDFPRICE,
  ODDFYIELD,
  ODDLPRICE,
  ODDLYIELD,
  PDURATION,
  PMT,
  PPMT,
  PRICE,
  PRICEDISC,
  PRICEMAT,
  PV,
  RATE,
  RECEIVED,
  RRI,
  SLN,
  STOCKHISTORY,
  SYD,
  TBILLEQ,
  TBILLPRICE,
  TBILLYIELD,
  VDB,
  XIRR,
  XNPV,
  YIELD,
  YIELDDISC,
  YIELDMAT,
  NOMINAL,
];

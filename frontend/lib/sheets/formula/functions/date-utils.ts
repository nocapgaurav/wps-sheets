/**
 * Shared utility helpers for date formula implementations.
 * Exported for use by date.ts.
 */

import {
  FormulaValue,
  FormulaError,
  FormulaErrorType,
  isFormulaError,
  createError,
  toNumber,
} from '../types';

export type WeekendMatcher = (day: number) => boolean;

export const MS_PER_DAY = 24 * 60 * 60 * 1000;
export const EXCEL_EPOCH_MS = Date.UTC(1899, 11, 31);

export function stripUtcTime(date: Date): Date {
  return new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));
}

export function daysInUtcMonth(year: number, month: number): number {
  return new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
}

export function addMonthsUtc(date: Date, months: number): Date {
  const year = date.getUTCFullYear();
  const month = date.getUTCMonth();
  const day = date.getUTCDate();
  const nextMonthIndex = month + months;
  const nextYear = year + Math.floor(nextMonthIndex / 12);
  const normalizedMonth = ((nextMonthIndex % 12) + 12) % 12;
  const clampedDay = Math.min(day, daysInUtcMonth(nextYear, normalizedMonth));

  return new Date(Date.UTC(nextYear, normalizedMonth, clampedDay));
}

export function diffDays(start: Date, end: Date): number {
  return Math.round((stripUtcTime(end).getTime() - stripUtcTime(start).getTime()) / MS_PER_DAY);
}

export function isLastDayOfFebruary(date: Date): boolean {
  return date.getUTCMonth() === 1 && date.getUTCDate() === daysInUtcMonth(date.getUTCFullYear(), 1);
}

export function days360Us(start: Date, end: Date): number {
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

export function days360European(start: Date, end: Date): number {
  const startDay = Math.min(start.getUTCDate(), 30);
  const endDay = Math.min(end.getUTCDate(), 30);

  return (
    (end.getUTCFullYear() - start.getUTCFullYear()) * 360 +
    (end.getUTCMonth() - start.getUTCMonth()) * 30 +
    (endDay - startDay)
  );
}

export function excelSerialToDate(serial: number): Date | FormulaError {
  if (!Number.isFinite(serial)) {
    return createError(FormulaErrorType.VALUE, 'Date serial must be a finite number');
  }

  const wholeDays = Math.floor(serial);
  const adjustedDays = wholeDays >= 60 ? wholeDays - 1 : wholeDays;
  return new Date(EXCEL_EPOCH_MS + adjustedDays * MS_PER_DAY);
}

export function dateToExcelSerial(date: Date): number {
  const normalized = stripUtcTime(date).getTime();
  let serial = Math.round((normalized - EXCEL_EPOCH_MS) / MS_PER_DAY);
  if (normalized >= Date.UTC(1900, 2, 1)) {
    serial += 1;
  }
  return serial;
}

export function localDateToExcelSerial(date: Date): number {
  const millis = Date.UTC(date.getFullYear(), date.getMonth(), date.getDate());
  let serial = Math.round((millis - EXCEL_EPOCH_MS) / MS_PER_DAY);
  if (millis >= Date.UTC(1900, 2, 1)) {
    serial += 1;
  }
  return serial;
}

export function localDateTimeToExcelSerial(date: Date): number {
  const millis = Date.UTC(
    date.getFullYear(),
    date.getMonth(),
    date.getDate(),
    date.getHours(),
    date.getMinutes(),
    date.getSeconds(),
    date.getMilliseconds(),
  );
  let serial = (millis - EXCEL_EPOCH_MS) / MS_PER_DAY;
  if (millis >= Date.UTC(1900, 2, 1)) {
    serial += 1;
  }
  return serial;
}

const MONTH_NAMES: Record<string, number> = {
  january: 1, february: 2, march: 3, april: 4, may: 5, june: 6,
  july: 7, august: 8, september: 9, october: 10, november: 11, december: 12,
  jan: 1, feb: 2, mar: 3, apr: 4, jun: 6, jul: 7, aug: 8,
  sep: 9, sept: 9, oct: 10, nov: 11, dec: 12,
};

function buildUtcDate(year: number, month: number, day: number): Date | null {
  const monthIndex = month - 1;
  const candidate = new Date(Date.UTC(year, monthIndex, day));
  if (
    candidate.getUTCFullYear() === year &&
    candidate.getUTCMonth() === monthIndex &&
    candidate.getUTCDate() === day
  ) {
    return candidate;
  }
  return null;
}

function parseDateString(value: string): Date | null {
  const trimmed = value.trim();
  if (!trimmed) return null;

  const numeric = Number(trimmed);
  if (!Number.isNaN(numeric) && /^-?\d+(\.\d+)?$/.test(trimmed)) {
    const serial = excelSerialToDate(numeric);
    return isFormulaError(serial) ? null : serial;
  }

  // YYYY-MM-DD
  const ymdMatch = trimmed.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/);
  if (ymdMatch) {
    return buildUtcDate(Number(ymdMatch[1]), Number(ymdMatch[2]), Number(ymdMatch[3]));
  }

  // M/D/YYYY or MM/DD/YYYY
  const mdyMatch = trimmed.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
  if (mdyMatch) {
    return buildUtcDate(Number(mdyMatch[3]), Number(mdyMatch[1]), Number(mdyMatch[2]));
  }

  // "Month DD, YYYY" or "Month D, YYYY" (e.g. "December 31, 2000")
  const monthNameMatch = trimmed.match(/^([A-Za-z]+)\s+(\d{1,2}),?\s+(\d{4})$/);
  if (monthNameMatch) {
    const monthNum = MONTH_NAMES[monthNameMatch[1].toLowerCase()];
    if (monthNum !== undefined) {
      return buildUtcDate(Number(monthNameMatch[3]), monthNum, Number(monthNameMatch[2]));
    }
  }

  // DD-Mon-YYYY (e.g. "31-Mar-2025", "14/Jan/2012")
  const dMonYMatch = trimmed.match(/^(\d{1,2})[\/\-]([A-Za-z]+)[\/\-](\d{4})$/);
  if (dMonYMatch) {
    const monthNum = MONTH_NAMES[dMonYMatch[2].toLowerCase()];
    if (monthNum !== undefined) {
      return buildUtcDate(Number(dMonYMatch[3]), monthNum, Number(dMonYMatch[1]));
    }
  }

  // DD-Mon-YY (e.g. "31-Mar-25", "14/Jan/12")
  const dMonY2Match = trimmed.match(/^(\d{1,2})[\/\-]([A-Za-z]+)[\/\-](\d{2})$/);
  if (dMonY2Match) {
    const monthNum = MONTH_NAMES[dMonY2Match[2].toLowerCase()];
    if (monthNum !== undefined) {
      const shortYear = Number(dMonY2Match[3]);
      const year = shortYear >= 30 ? 1900 + shortYear : 2000 + shortYear;
      return buildUtcDate(year, monthNum, Number(dMonY2Match[1]));
    }
  }

  // Fallback: use Date.parse but extract LOCAL date components to avoid timezone shift
  const parsed = Date.parse(trimmed);
  if (!Number.isNaN(parsed)) {
    const d = new Date(parsed);
    return buildUtcDate(d.getFullYear(), d.getMonth() + 1, d.getDate());
  }

  return null;
}

export function parseDateArg(value: FormulaValue | undefined, argName: string): Date | FormulaError {
  // A blank CELL reference (null/undefined) coerces to Excel serial 0, which
  // Excel labels "1900-01-00" → YEAR=1900, MONTH=1 (matches the reference's
  // =YEAR(<empty cell>) → 1900). JS can't hold "Jan 0", so use 1900-01-01,
  // which yields the same YEAR/MONTH. NOTE: an explicit empty STRING ("") is
  // NOT blank — Excel's =YEAR("") is #VALUE!, so it falls through to error.
  if (value === undefined || value === null) {
    return new Date(Date.UTC(1900, 0, 1));
  }
  if (value === '') {
    return createError(FormulaErrorType.VALUE, `${argName} is required`);
  }
  if (isFormulaError(value)) {
    return value;
  }
  if (typeof value === 'number') {
    return excelSerialToDate(value);
  }
  if (typeof value !== 'string') {
    return createError(FormulaErrorType.VALUE, `${argName} must be a valid date`);
  }

  const parsed = parseDateString(value);
  if (!parsed) {
    return createError(FormulaErrorType.VALUE, `${argName} must be a valid date`);
  }
  return parsed;
}

export function getHourFromSerial(serial: number): number {
  const fractionalDay = ((serial % 1) + 1) % 1;
  const totalHours = Math.floor(fractionalDay * 24 + 1e-9);
  return totalHours % 24;
}

export function getMinuteFromSerial(serial: number): number {
  const fractionalDay = ((serial % 1) + 1) % 1;
  const totalMinutes = Math.floor(fractionalDay * 24 * 60 + 1e-9);
  return totalMinutes % 60;
}

export function getSecondFromSerial(serial: number): number {
  const fractionalDay = ((serial % 1) + 1) % 1;
  const totalSeconds = Math.floor(fractionalDay * 24 * 60 * 60 + 1e-9);
  return totalSeconds % 60;
}

export function parseTimeValue(
  value: FormulaValue | undefined,
): { hour: number; minute: number; second: number } | FormulaError {
  if (value === undefined || value === null || value === '') {
    return { hour: 0, minute: 0, second: 0 };
  }
  if (isFormulaError(value)) return value;

  // Excel treats booleans as numbers: TRUE=1, FALSE=0
  if (typeof value === 'boolean') {
    const serial = value ? 1 : 0;
    return { hour: getHourFromSerial(serial), minute: getMinuteFromSerial(serial), second: getSecondFromSerial(serial) };
  }

  if (typeof value === 'number') {
    if (value < 0) {
      return createError(FormulaErrorType.NUM, 'Time serial number must not be negative');
    }
    return {
      hour: getHourFromSerial(value),
      minute: getMinuteFromSerial(value),
      second: getSecondFromSerial(value),
    };
  }

  if (typeof value !== 'string') {
    return createError(FormulaErrorType.VALUE, 'Expected a time, date-time, or serial number');
  }

  const trimmed = value.trim();
  if (!trimmed) return { hour: 0, minute: 0, second: 0 };

  const numeric = Number(trimmed);
  if (!Number.isNaN(numeric) && /^-?\d+(\.\d+)?$/.test(trimmed)) {
    if (numeric < 0) {
      return createError(FormulaErrorType.NUM, 'Time serial number must not be negative');
    }
    return {
      hour: getHourFromSerial(numeric),
      minute: getMinuteFromSerial(numeric),
      second: getSecondFromSerial(numeric),
    };
  }

  // H:MM or H:MM:SS with optional AM/PM suffix
  const timeOnlyMatch = trimmed.match(/^(\d{1,4}):(\d{2})(?::(\d{2})(?:\.\d+)?)?\s*(AM|PM)?$/i);
  if (timeOnlyMatch) {
    let hours = Number(timeOnlyMatch[1]);
    let minutes = Number(timeOnlyMatch[2]);
    let seconds = timeOnlyMatch[3] ? Number(timeOnlyMatch[3]) : 0;
    const ampm = timeOnlyMatch[4] ? timeOnlyMatch[4].toUpperCase() : null;
    if (ampm) {
      // 12-hour clock conversion
      if (ampm === 'AM') {
        if (hours === 12) hours = 0;
      } else {
        if (hours !== 12) hours += 12;
      }
      // AM/PM format: strict range validation
      if (hours > 23 || minutes > 59 || seconds > 59) {
        return createError(FormulaErrorType.VALUE, 'Invalid time');
      }
    }
    // 24hr format: allow overflow (Excel wraps hours >= 24, e.g., "25:00" → hour=1)
    // Normalize: carry overflow minutes→hours, seconds→minutes
    minutes += Math.floor(seconds / 60);
    seconds = seconds % 60;
    hours += Math.floor(minutes / 60);
    minutes = minutes % 60;
    hours = hours % 24;
    return { hour: hours, minute: minutes, second: seconds };
  }

  const dateTimeMatch = trimmed.match(
    /^\d{4}-\d{1,2}-\d{1,2}[ T](\d{1,2}):(\d{2})(?::(\d{2})(?:\.\d+)?)?(?:Z)?$/
  );
  if (dateTimeMatch) {
    const hours = Number(dateTimeMatch[1]);
    const minutes = Number(dateTimeMatch[2]);
    const seconds = dateTimeMatch[3] ? Number(dateTimeMatch[3]) : 0;
    if (hours > 23 || minutes > 59 || seconds > 59) {
      return createError(FormulaErrorType.VALUE, 'Invalid time');
    }
    return { hour: hours, minute: minutes, second: seconds };
  }

  const parsed = Date.parse(trimmed);
  if (!Number.isNaN(parsed)) {
    const date = new Date(parsed);
    return {
      hour: date.getUTCHours(),
      minute: date.getUTCMinutes(),
      second: date.getUTCSeconds(),
    };
  }

  return createError(FormulaErrorType.VALUE, 'Expected a valid time or date-time');
}

export function parseRequiredNumberArg(value: FormulaValue | undefined, argName: string): number | FormulaError {
  if (value === undefined || value === null || value === '') {
    return createError(FormulaErrorType.VALUE, `${argName} is required`);
  }
  const number = toNumber(value);
  return isFormulaError(number) ? number : number;
}

export function parseWeekendMatcher(value: FormulaValue | undefined): WeekendMatcher | FormulaError {
  if (value === undefined || value === null || value === '') {
    return (day: number) => day === 0 || day === 6;
  }
  if (isFormulaError(value)) return value;

  if (typeof value === 'number') {
    const code = Math.floor(value);
    const codeMap: Record<number, number[]> = {
      1: [0, 6],
      2: [0, 1],
      3: [1, 2],
      4: [2, 3],
      5: [3, 4],
      6: [4, 5],
      7: [5, 6],
      11: [0],
      12: [1],
      13: [2],
      14: [3],
      15: [4],
      16: [5],
      17: [6],
    };
    const weekendDays = codeMap[code];
    if (!weekendDays) {
      return createError(FormulaErrorType.VALUE, 'Invalid weekend code');
    }
    return (day: number) => weekendDays.includes(day);
  }

  const text = String(value).trim();
  if (!/^[01]{7}$/.test(text)) {
    return createError(FormulaErrorType.VALUE, 'Weekend must be a valid code or 7-character mask');
  }
  const weekendFlags = text.split('').map((char) => char === '1');
  return (day: number) => weekendFlags[(day + 6) % 7] ?? false;
}

export function parseHolidayDates(values: FormulaValue[]): Date[] | FormulaError {
  const dates: Date[] = [];
  for (const value of values) {
    if (value === null || value === '') continue;
    const parsed = parseDateArg(value, 'holiday');
    if (isFormulaError(parsed)) return parsed;
    dates.push(stripUtcTime(parsed));
  }
  return dates;
}

export function countWorkingDays(
  start: Date,
  end: Date,
  weekendMatcher: WeekendMatcher,
  holidays: Date[],
): number {
  const holidaySet = new Set(holidays.map((date) => stripUtcTime(date).getTime()));
  const forward = start.getTime() <= end.getTime();
  let current = stripUtcTime(forward ? start : end);
  const target = stripUtcTime(forward ? end : start);
  let count = 0;

  while (current.getTime() <= target.getTime()) {
    const day = current.getUTCDay();
    if (!weekendMatcher(day) && !holidaySet.has(current.getTime())) {
      count += 1;
    }
    current = new Date(current.getTime() + MS_PER_DAY);
  }

  return forward ? count : -count;
}

export function getIsoWeekNumber(date: Date): number {
  const target = stripUtcTime(date);
  const dayNumber = (target.getUTCDay() + 6) % 7;
  target.setUTCDate(target.getUTCDate() - dayNumber + 3);
  const firstThursday = new Date(Date.UTC(target.getUTCFullYear(), 0, 4));
  const firstDayNumber = (firstThursday.getUTCDay() + 6) % 7;
  firstThursday.setUTCDate(firstThursday.getUTCDate() - firstDayNumber + 3);
  return 1 + Math.round((target.getTime() - firstThursday.getTime()) / (7 * MS_PER_DAY));
}

export function getWeekNumber(date: Date, weekStart: number): number {
  const target = stripUtcTime(date);
  const yearStart = new Date(Date.UTC(target.getUTCFullYear(), 0, 1));
  const offset = (yearStart.getUTCDay() - weekStart + 7) % 7;
  const firstWeekStart = new Date(yearStart.getTime() - offset * MS_PER_DAY);
  return Math.floor((target.getTime() - firstWeekStart.getTime()) / (7 * MS_PER_DAY)) + 1;
}

export function parseWeekStartFromReturnType(returnType?: FormulaValue): number | 'iso' | FormulaError {
  if (returnType === undefined || returnType === null || returnType === '') {
    return 0;
  }

  const numeric = toNumber(returnType);
  if (isFormulaError(numeric)) {
    return numeric;
  }

  const code = Math.trunc(numeric);
  if (code === 21) return 'iso';

  const codeMap: Record<number, number> = {
    1: 0,
    2: 1,
    3: 1,
    11: 1,
    12: 2,
    13: 3,
    14: 4,
    15: 5,
    16: 6,
    17: 0,
  };
  const weekStart = codeMap[code];
  if (weekStart === undefined) {
    return createError(FormulaErrorType.NUM, 'Invalid return_type');
  }
  return weekStart;
}

export function parseWeekNumStartFromReturnType(returnType?: FormulaValue): number | 'iso' | FormulaError {
  if (returnType === undefined || returnType === null || returnType === '') {
    return 0;
  }

  const numeric = toNumber(returnType);
  if (isFormulaError(numeric)) {
    return numeric;
  }

  const code = Math.trunc(numeric);
  if (code === 21) return 'iso';

  const codeMap: Record<number, number> = {
    1: 0,
    2: 1,
    11: 1,
    12: 2,
    13: 3,
    14: 4,
    15: 5,
    16: 6,
    17: 0,
  };
  const weekStart = codeMap[code];
  if (weekStart === undefined) {
    return createError(FormulaErrorType.NUM, 'Invalid return_type');
  }
  return weekStart;
}

export function formatWeekday(date: Date, returnType?: FormulaValue): FormulaValue {
  // Excel's serial 1–59 (Jan 1, 1900 – Feb 28, 1900) have a weekday offset of -1
  // relative to the actual calendar day, due to Excel's phantom Feb 29, 1900 bug.
  const EXCEL_1900_MAR01_UTC = Date.UTC(1900, 2, 1); // March 1, 1900 00:00:00 UTC
  const rawDay = date.getUTCDay();
  const day = date.getTime() < EXCEL_1900_MAR01_UTC ? (rawDay + 6) % 7 : rawDay;

  if (returnType === undefined || returnType === null || returnType === '') {
    return day + 1;
  }

  const numeric = toNumber(returnType);
  if (isFormulaError(numeric)) {
    return numeric;
  }

  const code = Math.trunc(numeric);
  if (code === 1) return day + 1;
  if (code === 2) return ((day + 6) % 7) + 1;
  if (code === 3) return (day + 6) % 7;

  const weekStart = parseWeekStartFromReturnType(code);
  if (isFormulaError(weekStart) || weekStart === 'iso') {
    return createError(FormulaErrorType.NUM, 'Invalid return_type');
  }

  return ((day - weekStart + 7) % 7) + 1;
}

export function parseBasis(value: FormulaValue | undefined): number | FormulaError {
  if (value === undefined || value === null || value === '') {
    return 0;
  }
  const numeric = toNumber(value);
  if (isFormulaError(numeric)) return numeric;
  const basis = Math.trunc(numeric);
  if (basis < 0 || basis > 4) {
    return createError(FormulaErrorType.NUM, 'Invalid basis');
  }
  return basis;
}

export function addWorkdays(
  startDate: Date,
  days: number,
  weekendMatcher: WeekendMatcher,
  holidays: Date[],
): Date {
  const holidaySet = new Set(holidays.map((date) => stripUtcTime(date).getTime()));
  let current = stripUtcTime(startDate);
  let remaining = Math.abs(Math.trunc(days));
  const step = days >= 0 ? 1 : -1;

  while (remaining > 0) {
    current = new Date(current.getTime() + step * MS_PER_DAY);
    const day = current.getUTCDay();
    if (!weekendMatcher(day) && !holidaySet.has(current.getTime())) {
      remaining -= 1;
    }
  }

  return current;
}

export function getDaysInYear(year: number): number {
  return new Date(Date.UTC(year + 1, 0, 1)).getTime() - new Date(Date.UTC(year, 0, 1)).getTime() === 366 * MS_PER_DAY
    ? 366
    : 365;
}

export function yearFracActualActual(start: Date, end: Date): number {
  if (start.getTime() === end.getTime()) {
    return 0;
  }

  const forward = start.getTime() <= end.getTime();
  let current = forward ? stripUtcTime(start) : stripUtcTime(end);
  const target = forward ? stripUtcTime(end) : stripUtcTime(start);
  let fraction = 0;

  while (current.getUTCFullYear() < target.getUTCFullYear()) {
    const nextYear = new Date(Date.UTC(current.getUTCFullYear() + 1, 0, 1));
    fraction += diffDays(current, nextYear) / getDaysInYear(current.getUTCFullYear());
    current = nextYear;
  }

  fraction += diffDays(current, target) / getDaysInYear(target.getUTCFullYear());
  return forward ? fraction : -fraction;
}

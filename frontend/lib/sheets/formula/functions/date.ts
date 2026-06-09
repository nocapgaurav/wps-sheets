/**
 * Date & Time Functions
 * DATE, DATEVALUE, DAY, DATEDIF, DAYS, DAYS360, EDATE, EOMONTH, HOUR, ISOWEEKNUM,
 * MINUTE, MONTH, NETWORKDAYS, NETWORKDAYS.INTL, NOW, SECOND, TIME, TIMEVALUE,
 * TODAY, WEEKDAY, WEEKNUM, WORKDAY, WORKDAY.INTL, YEAR, YEARFRAC
 */

import {
  FunctionDefinition,
  FormulaValue,
  FormulaErrorType,
  isFormulaError,
  createError,
} from '../types';
import {
  addMonthsUtc,
  addWorkdays,
  countWorkingDays,
  dateToExcelSerial,
  days360European,
  days360Us,
  daysInUtcMonth,
  diffDays,
  formatWeekday,
  getIsoWeekNumber,
  getWeekNumber,
  localDateTimeToExcelSerial,
  localDateToExcelSerial,
  parseBasis,
  parseDateArg,
  parseHolidayDates,
  parseRequiredNumberArg,
  parseTimeValue,
  parseWeekendMatcher,
  parseWeekNumStartFromReturnType,
  yearFracActualActual,
} from './date-utils';

const DATE_FN: FunctionDefinition = {
  name: 'DATE',
  minArgs: 3,
  maxArgs: 3,
  description: 'Returns the serial number of a particular date',
  calculate: (args: FormulaValue[]): FormulaValue => {
    const year = parseRequiredNumberArg(args[0], 'year');
    const month = parseRequiredNumberArg(args[1], 'month');
    const day = parseRequiredNumberArg(args[2], 'day');
    // Propagate upstream errors (e.g. #DIV/0!) instead of masking with #NUM!
    if (isFormulaError(year)) return year;
    if (isFormulaError(month)) return month;
    if (isFormulaError(day)) return day;

    const d = Math.trunc(day);
    const m = Math.trunc(month);
    let y = Math.trunc(year);

    // HyperFormula: year 0-1899 → add 1900 (Excel compatibility)
    if (y < 1900) {
      y += 1900;
    }

    // Construct date letting JS handle month and day overflow/underflow naturally.
    // e.g. month=13 → JS rolls into next year; month=0 → rolls back to December.
    const date = new Date(Date.UTC(y, m - 1, d));

    // Validate year is within Excel bounds (1900-9999)
    const resultYear = date.getUTCFullYear();
    if (resultYear < 1900 || resultYear > 9999) {
      return createError(FormulaErrorType.NUM, 'DATE result is out of valid range');
    }

    return dateToExcelSerial(date);
  },
};

const DATEVALUE_FN: FunctionDefinition = {
  name: 'DATEVALUE',
  minArgs: 1,
  maxArgs: 1,
  description: 'Converts a date in the form of text to a serial number',
  calculate: (args: FormulaValue[]): FormulaValue => {
    const date = parseDateArg(args[0], 'date_text');
    if (isFormulaError(date)) return date;
    return dateToExcelSerial(date);
  },
};

const DAY_FN: FunctionDefinition = {
  name: 'DAY',
  minArgs: 1,
  maxArgs: 1,
  description: 'Returns the day of a date',
  calculate: (args: FormulaValue[]): FormulaValue => {
    const date = parseDateArg(args[0], 'serial_number');
    if (isFormulaError(date)) return date;
    return date.getUTCDate();
  },
};

const DATEDIF_FN: FunctionDefinition = {
  name: 'DATEDIF',
  minArgs: 3,
  maxArgs: 3,
  description: 'Calculates the number of days, months, or years between two dates',
  calculate: (args: FormulaValue[]): FormulaValue => {
    const startDate = parseDateArg(args[0], 'start_date');
    const endDate = parseDateArg(args[1], 'end_date');
    if (isFormulaError(startDate)) return startDate;
    if (isFormulaError(endDate)) return endDate;

    // HyperFormula: start > end → #NUM!
    if (startDate.getTime() > endDate.getTime()) {
      return createError(FormulaErrorType.NUM, 'start_date must be less than or equal to end_date');
    }

    if (args[2] === undefined || args[2] === null || args[2] === '') {
      return createError(FormulaErrorType.VALUE, 'unit is required');
    }
    const unit = String(args[2]).trim().toUpperCase();

    const startSerial = dateToExcelSerial(startDate);
    const endSerial = dateToExcelSerial(endDate);
    const sy = startDate.getUTCFullYear();
    const sm = startDate.getUTCMonth() + 1;
    const sd = startDate.getUTCDate();
    const ey = endDate.getUTCFullYear();
    const em = endDate.getUTCMonth() + 1;
    const ed = endDate.getUTCDate();

    switch (unit) {
      case 'D':
        return Math.floor(endSerial) - Math.floor(startSerial);
      case 'M':
        return (ey - sy) * 12 + (em - sm) - (ed < sd ? 1 : 0);
      case 'Y':
        if (em > sm || (em === sm && ed >= sd)) {
          return ey - sy;
        }
        return ey - sy - 1;
      case 'MD': {
        if (ed >= sd) {
          return ed - sd;
        }
        const prevMonth = em === 1 ? 12 : em - 1;
        const prevYear = em === 1 ? ey - 1 : ey;
        return daysInUtcMonth(prevYear, prevMonth - 1) + ed - sd;
      }
      case 'YM':
        return ((12 + (em - sm) - (ed < sd ? 1 : 0)) % 12);
      case 'YD': {
        const anchorYear = (em > sm || (em === sm && ed >= sd)) ? ey : ey - 1;
        const anchorSerial = dateToExcelSerial(new Date(Date.UTC(anchorYear, sm - 1, sd)));
        return Math.floor(endSerial) - Math.floor(anchorSerial);
      }
      default:
        return createError(FormulaErrorType.NUM, 'unit must be one of: Y, M, D, MD, YM, YD');
    }
  },
};

const DAYS_FN: FunctionDefinition = {
  name: 'DAYS',
  minArgs: 2,
  maxArgs: 2,
  description: 'Returns the number of days between two dates',
  calculate: (args: FormulaValue[]): FormulaValue => {
    // HyperFormula: DAYS(end_date, start_date) = Math.trunc(end) - Math.trunc(start) on serial numbers
    const endArg = args[0];
    const startArg = args[1];
    if (isFormulaError(endArg)) return endArg as FormulaValue;
    if (isFormulaError(startArg)) return startArg as FormulaValue;

    let endSerial: number;
    let startSerial: number;

    if (typeof endArg === 'number') {
      endSerial = endArg;
    } else {
      const endDate = parseDateArg(endArg, 'end_date');
      if (isFormulaError(endDate)) return endDate;
      endSerial = dateToExcelSerial(endDate);
    }

    if (typeof startArg === 'number') {
      startSerial = startArg;
    } else {
      const startDate = parseDateArg(startArg, 'start_date');
      if (isFormulaError(startDate)) return startDate;
      startSerial = dateToExcelSerial(startDate);
    }

    return Math.trunc(endSerial) - Math.trunc(startSerial);
  },
};

const DAYS360_FN: FunctionDefinition = {
  name: 'DAYS360',
  minArgs: 2,
  maxArgs: 3,
  description: 'Calculates the number of days between two dates based on a 360-day year',
  calculate: (args: FormulaValue[]): FormulaValue => {
    const startDate = parseDateArg(args[0], 'start_date');
    const endDate = parseDateArg(args[1], 'end_date');
    if (isFormulaError(startDate)) return startDate;
    if (isFormulaError(endDate)) return endDate;

    const european = args.length > 2
      ? (() => {
          if (args[2] === undefined || args[2] === null || args[2] === '') return false;
          if (isFormulaError(args[2])) return args[2];
          if (typeof args[2] === 'boolean') return args[2];
          if (typeof args[2] === 'number') return args[2] !== 0;
          const normalized = String(args[2]).trim().toUpperCase();
          if (normalized === 'TRUE') return true;
          if (normalized === 'FALSE') return false;
          return createError(FormulaErrorType.VALUE, 'method must be TRUE or FALSE');
        })()
      : false;
    if (isFormulaError(european)) return european;

    return european ? days360European(startDate, endDate) : days360Us(startDate, endDate);
  },
};

const EDATE_FN: FunctionDefinition = {
  name: 'EDATE',
  minArgs: 2,
  maxArgs: 2,
  description: 'Returns the serial number of the date that is the indicated number of months before or after the start date',
  calculate: (args: FormulaValue[]): FormulaValue => {
    const startDate = parseDateArg(args[0], 'start_date');
    const months = parseRequiredNumberArg(args[1], 'months');
    if (isFormulaError(startDate)) return startDate;
    if (isFormulaError(months)) return months;
    return dateToExcelSerial(addMonthsUtc(startDate, Math.trunc(months)));
  },
};

const EOMONTH_FN: FunctionDefinition = {
  name: 'EOMONTH',
  minArgs: 2,
  maxArgs: 2,
  description: 'Returns the serial number for the last day of the month before or after a specified number of months',
  calculate: (args: FormulaValue[]): FormulaValue => {
    const startDate = parseDateArg(args[0], 'start_date');
    const months = parseRequiredNumberArg(args[1], 'months');
    if (isFormulaError(startDate)) return startDate;
    if (isFormulaError(months)) return months;
    const shifted = addMonthsUtc(startDate, Math.trunc(months));
    const lastDay = daysInUtcMonth(shifted.getUTCFullYear(), shifted.getUTCMonth());
    return dateToExcelSerial(new Date(Date.UTC(shifted.getUTCFullYear(), shifted.getUTCMonth(), lastDay)));
  },
};

const HOUR_FN: FunctionDefinition = {
  name: 'HOUR',
  minArgs: 1,
  maxArgs: 1,
  description: 'Returns the hour of a time value',
  calculate: (args: FormulaValue[]): FormulaValue => {
    const time = parseTimeValue(args[0]);
    if (isFormulaError(time)) return time;
    return time.hour;
  },
};

const ISOWEEKNUM_FN: FunctionDefinition = {
  name: 'ISOWEEKNUM',
  minArgs: 1,
  maxArgs: 1,
  description: 'Returns the ISO week number for a given date',
  calculate: (args: FormulaValue[]): FormulaValue => {
    const date = parseDateArg(args[0], 'date');
    if (isFormulaError(date)) return date;
    return getIsoWeekNumber(date);
  },
};

const MINUTE_FN: FunctionDefinition = {
  name: 'MINUTE',
  minArgs: 1,
  maxArgs: 1,
  description: 'Returns the minute of a time value',
  calculate: (args: FormulaValue[]): FormulaValue => {
    const time = parseTimeValue(args[0]);
    if (isFormulaError(time)) return time;
    return time.minute;
  },
};

const MONTH_FN: FunctionDefinition = {
  name: 'MONTH',
  minArgs: 1,
  maxArgs: 1,
  description: 'Returns the month of a date',
  calculate: (args: FormulaValue[]): FormulaValue => {
    const date = parseDateArg(args[0], 'serial_number');
    if (isFormulaError(date)) return date;
    return date.getUTCMonth() + 1;
  },
};

const NETWORKDAYS_FN: FunctionDefinition = {
  name: 'NETWORKDAYS',
  minArgs: 2,
  maxArgs: 3,
  description: 'Returns the number of whole workdays between two dates',
  calculate: (args: FormulaValue[]): FormulaValue => {
    const startDate = parseDateArg(args[0], 'start_date');
    const endDate = parseDateArg(args[1], 'end_date');
    if (isFormulaError(startDate)) return startDate;
    if (isFormulaError(endDate)) return endDate;
    const holidays = args.length > 2 ? parseHolidayDates(args.slice(2)) : [];
    if (isFormulaError(holidays)) return holidays;
    return countWorkingDays(startDate, endDate, (day) => day === 0 || day === 6, holidays);
  },
};

const NETWORKDAYS_INTL_FN: FunctionDefinition = {
  name: 'NETWORKDAYS.INTL',
  minArgs: 2,
  maxArgs: 4,
  description: 'Returns the number of whole workdays between two dates with custom weekend parameters',
  calculate: (args: FormulaValue[]): FormulaValue => {
    const startDate = parseDateArg(args[0], 'start_date');
    const endDate = parseDateArg(args[1], 'end_date');
    if (isFormulaError(startDate)) return startDate;
    if (isFormulaError(endDate)) return endDate;
    const weekendMatcher = parseWeekendMatcher(args[2]);
    if (isFormulaError(weekendMatcher)) return weekendMatcher;
    const holidays = args.length > 3 ? parseHolidayDates(args.slice(3)) : [];
    if (isFormulaError(holidays)) return holidays;
    return countWorkingDays(startDate, endDate, weekendMatcher, holidays);
  },
};

const NOW_FN: FunctionDefinition = {
  name: 'NOW',
  minArgs: 0,
  maxArgs: 0,
  description: 'Returns the current date and time',
  calculate: (): FormulaValue => localDateTimeToExcelSerial(new Date()),
};

const SECOND_FN: FunctionDefinition = {
  name: 'SECOND',
  minArgs: 1,
  maxArgs: 1,
  description: 'Returns the second of a time value',
  calculate: (args: FormulaValue[]): FormulaValue => {
    const time = parseTimeValue(args[0]);
    if (isFormulaError(time)) return time;
    return time.second;
  },
};

const TIME_FN: FunctionDefinition = {
  name: 'TIME',
  minArgs: 3,
  maxArgs: 3,
  description: 'Converts numerical time to a serial number',
  calculate: (args: FormulaValue[]): FormulaValue => {
    const hour = parseRequiredNumberArg(args[0], 'hour');
    const minute = parseRequiredNumberArg(args[1], 'minute');
    const second = parseRequiredNumberArg(args[2], 'second');
    if (isFormulaError(hour)) return hour;
    if (isFormulaError(minute)) return minute;
    if (isFormulaError(second)) return second;
    if (hour < 0 || hour > 32767) {
      return createError(FormulaErrorType.NUM, 'Hour must be between 0 and 32767');
    }

    // Excel allows individual negative components as long as the NET time is
    // non-negative (e.g. TIME(2,-30,0)=1:30); a net-negative total is #NUM!.
    const totalSeconds =
      Math.trunc(hour) * 60 * 60 +
      Math.trunc(minute) * 60 +
      Math.trunc(second);
    if (totalSeconds < 0) {
      return createError(FormulaErrorType.NUM, 'TIME cannot be negative');
    }
    // Positive overflow (hour ≥ 24) wraps into the 0..86399 range.
    const wrapped = totalSeconds % (24 * 60 * 60);
    return wrapped / (24 * 60 * 60);
  },
};

const TIMEVALUE_FN: FunctionDefinition = {
  name: 'TIMEVALUE',
  minArgs: 1,
  maxArgs: 1,
  description: 'Converts a time in the form of text to a serial number',
  calculate: (args: FormulaValue[]): FormulaValue => {
    const time = parseTimeValue(args[0]);
    if (isFormulaError(time)) return time;
    return (time.hour * 60 * 60 + time.minute * 60 + time.second) / (24 * 60 * 60);
  },
};

const TODAY_FN: FunctionDefinition = {
  name: 'TODAY',
  minArgs: 0,
  maxArgs: 0,
  description: 'Returns the current date',
  calculate: (): FormulaValue => localDateToExcelSerial(new Date()),
};

const WEEKDAY_FN: FunctionDefinition = {
  name: 'WEEKDAY',
  minArgs: 1,
  maxArgs: 2,
  description: 'Returns the day of the week corresponding to a date',
  calculate: (args: FormulaValue[]): FormulaValue => {
    const date = parseDateArg(args[0], 'serial_number');
    if (isFormulaError(date)) return date;
    return formatWeekday(date, args[1]);
  },
};

const WEEKNUM_FN: FunctionDefinition = {
  name: 'WEEKNUM',
  minArgs: 1,
  maxArgs: 2,
  description: 'Returns the week number in the year',
  calculate: (args: FormulaValue[]): FormulaValue => {
    const date = parseDateArg(args[0], 'serial_number');
    if (isFormulaError(date)) return date;
    const weekStart = parseWeekNumStartFromReturnType(args[1]);
    if (isFormulaError(weekStart)) return weekStart;
    if (weekStart === 'iso') return getIsoWeekNumber(date);
    return getWeekNumber(date, weekStart);
  },
};

const WORKDAY_FN: FunctionDefinition = {
  name: 'WORKDAY',
  minArgs: 2,
  maxArgs: 3,
  description: 'Returns a date from a number of workdays',
  calculate: (args: FormulaValue[]): FormulaValue => {
    const startDate = parseDateArg(args[0], 'start_date');
    const days = parseRequiredNumberArg(args[1], 'days');
    if (isFormulaError(startDate)) return startDate;
    if (isFormulaError(days)) return days;
    const holidays = args.length > 2 ? parseHolidayDates(args.slice(2)) : [];
    if (isFormulaError(holidays)) return holidays;
    return dateToExcelSerial(addWorkdays(startDate, days, (day) => day === 0 || day === 6, holidays));
  },
};

const WORKDAY_INTL_FN: FunctionDefinition = {
  name: 'WORKDAY.INTL',
  minArgs: 2,
  maxArgs: 4,
  description: 'Returns a date from a number of workdays with custom weekend parameters',
  calculate: (args: FormulaValue[]): FormulaValue => {
    const startDate = parseDateArg(args[0], 'start_date');
    const days = parseRequiredNumberArg(args[1], 'days');
    if (isFormulaError(startDate)) return startDate;
    if (isFormulaError(days)) return days;
    const weekendMatcher = parseWeekendMatcher(args[2]);
    if (isFormulaError(weekendMatcher)) return weekendMatcher;
    const holidays = args.length > 3 ? parseHolidayDates(args.slice(3)) : [];
    if (isFormulaError(holidays)) return holidays;
    return dateToExcelSerial(addWorkdays(startDate, days, weekendMatcher, holidays));
  },
};

const YEAR_FN: FunctionDefinition = {
  name: 'YEAR',
  minArgs: 1,
  maxArgs: 1,
  description: 'Returns the year of a date',
  calculate: (args: FormulaValue[]): FormulaValue => {
    const date = parseDateArg(args[0], 'serial_number');
    if (isFormulaError(date)) return date;
    return date.getUTCFullYear();
  },
};

const YEARFRAC_FN: FunctionDefinition = {
  name: 'YEARFRAC',
  minArgs: 2,
  maxArgs: 3,
  description: 'Returns the fraction of the year represented by the number of whole days between two dates',
  calculate: (args: FormulaValue[]): FormulaValue => {
    let startDate = parseDateArg(args[0], 'start_date');
    let endDate = parseDateArg(args[1], 'end_date');
    if (isFormulaError(startDate)) return startDate;
    if (isFormulaError(endDate)) return endDate;
    const basis = parseBasis(args[2]);
    if (isFormulaError(basis)) return basis;

    // HyperFormula: if start > end, swap them (does not error)
    if (startDate.getTime() > endDate.getTime()) {
      [startDate, endDate] = [endDate, startDate];
    }

    switch (basis) {
      case 0:
        return days360Us(startDate, endDate) / 360;
      case 1:
        return yearFracActualActual(startDate, endDate);
      case 2:
        return diffDays(startDate, endDate) / 360;
      case 3:
        return diffDays(startDate, endDate) / 365;
      case 4:
        return days360European(startDate, endDate) / 360;
      default:
        return createError(FormulaErrorType.NUM, 'Invalid basis');
    }
  },
};

export const dateFunctions: FunctionDefinition[] = [
  DATE_FN,
  DATEVALUE_FN,
  DAY_FN,
  DATEDIF_FN,
  DAYS_FN,
  DAYS360_FN,
  EDATE_FN,
  EOMONTH_FN,
  HOUR_FN,
  ISOWEEKNUM_FN,
  MINUTE_FN,
  MONTH_FN,
  NETWORKDAYS_FN,
  NETWORKDAYS_INTL_FN,
  NOW_FN,
  SECOND_FN,
  TIME_FN,
  TIMEVALUE_FN,
  TODAY_FN,
  WEEKDAY_FN,
  WEEKNUM_FN,
  WORKDAY_FN,
  WORKDAY_INTL_FN,
  YEAR_FN,
  YEARFRAC_FN,
];

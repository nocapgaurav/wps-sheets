import { describe, expect, it, vi } from 'vitest';

import { evaluateFormula } from '../index';
import { FormulaErrorType, FormulaResult, FormulaValue, isFormulaError, isFormulaMatrix } from '../types';

type GridData = Record<string, FormulaValue>;
const MS_PER_DAY = 24 * 60 * 60 * 1000;
const EXCEL_EPOCH_MS = Date.UTC(1899, 11, 31);

function localDateToExcelSerial(date: Date): number {
  const millis = Date.UTC(date.getFullYear(), date.getMonth(), date.getDate());
  let serial = Math.round((millis - EXCEL_EPOCH_MS) / MS_PER_DAY);
  if (millis >= Date.UTC(1900, 2, 1)) serial += 1;
  return serial;
}

function localDateTimeToExcelSerial(date: Date): number {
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
  if (millis >= Date.UTC(1900, 2, 1)) serial += 1;
  return serial;
}

function makeGrid(data: GridData): (row: number, col: number) => FormulaValue {
  return (row: number, col: number): FormulaValue => {
    const colLetter = String.fromCharCode(65 + col);
    const key = `${colLetter}${row + 1}`;
    return data[key] ?? null;
  };
}

function evalF(formula: string, data: GridData = {}): FormulaResult {
  return evaluateFormula(formula, makeGrid(data));
}

function expectError(result: FormulaResult, errorType: FormulaErrorType): void {
  expect(isFormulaError(result)).toBe(true);
  if (isFormulaError(result)) {
    expect(result.type).toBe(errorType);
  }
}

describe('MINUTE', () => {
  it('extracts the minute from a time string', () => {
    expect(evalF('=MINUTE("12:34:56")')).toBe(34);
  });

  it('extracts the minute from a serial number', () => {
    expect(evalF('=MINUTE(0.5242592593)')).toBe(34);
  });

  it('extracts the minute from an ISO-like datetime string', () => {
    expect(evalF('=MINUTE("2024-01-01 09:08:07")')).toBe(8);
  });

  it('returns #VALUE! for invalid time text', () => {
    expectError(evalF('=MINUTE("not-a-time")'), FormulaErrorType.VALUE);
  });
});

describe('DATE', () => {
  it('returns the Excel serial number for a date', () => {
    expect(evalF('=DATE(2024, 1, 15)')).toBe(45306);
  });
});

describe('DATEVALUE', () => {
  it('converts date text to an Excel serial number', () => {
    expect(evalF('=DATEVALUE("2024-01-15")')).toBe(45306);
  });
});

describe('DAY', () => {
  it('returns the day of a date', () => {
    expect(evalF('=DAY("2024-01-15")')).toBe(15);
  });
});

describe('DAYS', () => {
  it('returns the number of days between two dates', () => {
    expect(evalF('=DAYS("2024-01-31", "2024-01-01")')).toBe(30);
  });
});

describe('DAYS360', () => {
  it('returns the number of days based on a 360-day year using the U.S. method', () => {
    expect(evalF('=DAYS360("2024-01-01", "2024-12-31")')).toBe(360);
  });

  it('returns the number of days based on a 360-day year using the European method', () => {
    expect(evalF('=DAYS360("2024-01-31", "2024-02-28", TRUE())')).toBe(28);
  });
});

describe('EDATE', () => {
  it('returns the serial number shifted by whole months', () => {
    expect(evalF('=EDATE("2024-01-31", 1)')).toBe(45351);
  });
});

describe('EOMONTH', () => {
  it('returns the serial number of the month end after shifting months', () => {
    expect(evalF('=EOMONTH("2024-01-15", 1)')).toBe(45351);
  });
});

describe('HOUR', () => {
  it('extracts the hour from a time string', () => {
    expect(evalF('=HOUR("12:34:56")')).toBe(12);
  });
});

describe('ISOWEEKNUM', () => {
  it('returns the ISO week number for a date', () => {
    expect(evalF('=ISOWEEKNUM("2024-01-15")')).toBe(3);
  });
});

describe('MONTH', () => {
  it('returns the month of a date', () => {
    expect(evalF('=MONTH("2024-01-15")')).toBe(1);
  });
});

describe('NETWORKDAYS', () => {
  it('counts weekdays between two dates inclusively', () => {
    expect(evalF('=NETWORKDAYS("2024-01-01", "2024-01-10")')).toBe(8);
  });

  it('excludes holidays from the workday count', () => {
    expect(evalF('=NETWORKDAYS("2024-01-01", "2024-01-10", "2024-01-03")')).toBe(7);
  });
});

describe('NETWORKDAYS.INTL', () => {
  it('counts weekdays using the default weekend pattern', () => {
    expect(evalF('=NETWORKDAYS.INTL("2024-01-01", "2024-01-10")')).toBe(8);
  });

  it('supports a custom weekend mask', () => {
    expect(evalF('=NETWORKDAYS.INTL("2024-01-01", "2024-01-10", "0000011")')).toBe(8);
  });
});

describe('NOW', () => {
  it('returns the current date and time serial', () => {
    vi.useFakeTimers();
    try {
      const current = new Date('2026-03-15T13:08:09Z');
      vi.setSystemTime(current);

      expect(evalF('=NOW()')).toBeCloseTo(localDateTimeToExcelSerial(current), 10);
    } finally {
      vi.useRealTimers();
    }
  });
});

describe('SECOND', () => {
  it('extracts the second from a time string', () => {
    expect(evalF('=SECOND("12:34:56")')).toBe(56);
  });
});

describe('TIME', () => {
  it('converts hour, minute, and second to a time serial', () => {
    expect(evalF('=TIME(13, 30, 0)')).toBeCloseTo(0.5625, 10);
  });
});

describe('TIMEVALUE', () => {
  it('converts time text to a time serial', () => {
    expect(evalF('=TIMEVALUE("13:30:00")')).toBeCloseTo(0.5625, 10);
  });
});

describe('TODAY', () => {
  it('returns the current date serial', () => {
    vi.useFakeTimers();
    try {
      const current = new Date('2026-03-15T13:08:09Z');
      vi.setSystemTime(current);

      expect(evalF('=TODAY()')).toBe(localDateToExcelSerial(current));
    } finally {
      vi.useRealTimers();
    }
  });
});

describe('WEEKDAY', () => {
  it('returns the default weekday number', () => {
    expect(evalF('=WEEKDAY("2024-01-15")')).toBe(2);
  });

  it('supports Monday-based return types', () => {
    expect(evalF('=WEEKDAY("2024-01-15", 2)')).toBe(1);
    expect(evalF('=WEEKDAY("2024-01-15", 3)')).toBe(0);
  });
});

describe('WEEKNUM', () => {
  it('returns the week number in the year', () => {
    expect(evalF('=WEEKNUM("2024-01-15")')).toBe(3);
  });

  it('supports ISO week numbering', () => {
    expect(evalF('=WEEKNUM("2022-01-01", 21)')).toBe(52);
  });
});

describe('WORKDAY', () => {
  it('returns the date after a number of workdays', () => {
    expect(evalF('=WORKDAY("2024-01-01", 10)')).toBe(45306);
  });
});

describe('WORKDAY.INTL', () => {
  it('returns the date after a number of workdays with custom weekends', () => {
    expect(evalF('=WORKDAY.INTL("2024-01-01", 5, 11)')).toBe(45297);
  });
});

describe('YEAR', () => {
  it('returns the year of a date', () => {
    expect(evalF('=YEAR("2024-01-15")')).toBe(2024);
  });
});

describe('YEARFRAC', () => {
  it('returns the year fraction using the default basis', () => {
    expect(evalF('=YEARFRAC("2024-01-01", "2024-07-01")')).toBeCloseTo(0.5, 10);
  });

  it('supports actual/actual basis', () => {
    expect(evalF('=YEARFRAC("2024-01-01", "2024-07-01", 1)')).toBeCloseTo(0.4972677596, 10);
  });
});

describe('NOMINAL', () => {
  it('converts effective annual rate to nominal annual rate', () => {
    expect(evalF('=NOMINAL(0.0616778118645, 12)')).toBeCloseTo(0.06, 10);
  });

  it('truncates periods per year like Excel', () => {
    expect(evalF('=NOMINAL(0.0616778118645, 12.9)')).toBeCloseTo(0.06, 10);
  });

  it('returns #NUM! for invalid periods per year', () => {
    expectError(evalF('=NOMINAL(0.05, 0)'), FormulaErrorType.NUM);
  });
});

describe('NORMSINV', () => {
  it('returns the inverse standard normal distribution', () => {
    expect(evalF('=NORMSINV(0.8413447460685429)')).toBeCloseTo(1, 6);
  });
});

describe('STANDARDIZE', () => {
  it('returns the normalized value for a mean and standard deviation', () => {
    expect(evalF('=STANDARDIZE(42, 40, 2)')).toBe(1);
  });
});

describe('ACCRINT', () => {
  it('accrues from issue when calc_method is TRUE', () => {
    expect(
      evalF('=ACCRINT("2024-01-01", "2024-07-01", "2024-04-01", 0.1, 1000, 2, 3, TRUE)')
    ).toBeCloseTo(24.9315068493, 10);
  });

  it('accrues from the prior coupon date when calc_method is FALSE', () => {
    expect(
      evalF('=ACCRINT("2024-01-01", "2024-07-01", "2024-10-01", 0.1, 1000, 2, 3, FALSE)')
    ).toBeCloseTo(25.2054794521, 10);
  });

  it('defaults par to 1000 when it is omitted', () => {
    expect(
      evalF('=ACCRINT("2024-01-01", "2024-07-01", "2024-04-01", 0.1, , 2, 3, TRUE)')
    ).toBeCloseTo(24.9315068493, 10);
  });
});

describe('ACCRINTM', () => {
  it('returns accrued interest to maturity', () => {
    expect(
      evalF('=ACCRINTM("2024-01-01", "2024-07-01", 0.1, 1000, 3)')
    ).toBeCloseTo(49.8630136986, 10);
  });
});

describe('AMORLINC', () => {
  it('returns the first period depreciation', () => {
    expect(
      evalF('=AMORLINC(1000, "2024-01-01", "2024-12-31", 100, 0, 0.1, 3)')
    ).toBeCloseTo(100, 10);
  });

  it('returns the later period depreciation until salvage is reached', () => {
    expect(
      evalF('=AMORLINC(1000, "2024-01-01", "2024-12-31", 100, 1, 0.1, 3)')
    ).toBeCloseTo(100, 10);
  });
});

describe('COUPDAYBS', () => {
  it('returns the days from the coupon period start to settlement', () => {
    expect(evalF('=COUPDAYBS("2024-03-15", "2025-01-01", 2, 1)')).toBe(74);
  });

  it('preserves month-end coupon anchors when stepping backwards', () => {
    expect(evalF('=COUPDAYBS("2025-01-15", "2025-08-31", 2, 1)')).toBe(137);
  });
});

describe('COUPDAYS', () => {
  it('returns the number of days in the coupon period', () => {
    expect(evalF('=COUPDAYS("2024-03-15", "2025-01-01", 2, 1)')).toBe(182);
  });

  it('keeps month-end coupon periods aligned after multiple backward steps', () => {
    expect(evalF('=COUPDAYS("2025-01-15", "2025-08-31", 2, 1)')).toBe(181);
  });
});

describe('COUPDAYSNC', () => {
  it('returns the number of days to the next coupon date', () => {
    expect(evalF('=COUPDAYSNC("2011-01-25", "2011-11-15", 2, 0)')).toBe(110);
  });
});

describe('COUPNCD', () => {
  it('returns the next coupon date as an Excel serial number', () => {
    expect(evalF('=COUPNCD("2011-01-25", "2011-11-15", 2, 0)')).toBe(40678);
  });
});

describe('COUPNUM', () => {
  it('returns the number of coupons remaining until maturity', () => {
    expect(evalF('=COUPNUM("2011-01-25", "2011-11-15", 2, 0)')).toBe(2);
  });

  it('returns 4 for settlement 15-Mar-2024, maturity 31-Dec-2025, freq 2', () => {
    expect(evalF('=COUPNUM("2024-03-15", "2025-12-31", 2, 0)')).toBe(4);
  });

  it('returns 3 for settlement 01-Jul-2024, maturity 31-Dec-2025, freq 2', () => {
    expect(evalF('=COUPNUM("2024-07-01", "2025-12-31", 2, 0)')).toBe(3);
  });

  it('returns 2 for settlement 01-Jan-2025, maturity 31-Dec-2025, freq 2', () => {
    expect(evalF('=COUPNUM("2025-01-01", "2025-12-31", 2, 0)')).toBe(2);
  });

  it('returns 4 for DD-Mon-YYYY format: 15-Mar-2024, 31-Dec-2025', () => {
    expect(evalF('=COUPNUM("15-Mar-2024", "31-Dec-2025", 2, 0)')).toBe(4);
  });

  it('returns 3 for DD-Mon-YYYY format: 01-Jul-2024, 31-Dec-2025', () => {
    expect(evalF('=COUPNUM("01-Jul-2024", "31-Dec-2025", 2, 0)')).toBe(3);
  });

  it('returns 2 for DD-Mon-YYYY format: 01-Jan-2025, 31-Dec-2025', () => {
    expect(evalF('=COUPNUM("01-Jan-2025", "31-Dec-2025", 2, 0)')).toBe(2);
  });
});

describe('COUPPCD', () => {
  it('returns the previous coupon date as an Excel serial number', () => {
    expect(evalF('=COUPPCD("2011-01-25", "2011-11-15", 2, 0)')).toBe(40497);
  });

  it('returns settlement date itself when settlement falls exactly on a coupon date', () => {
    expect(evalF('=COUPPCD("30-Jun-2024", "31-Dec-2025", 2, 0)')).toBe(45473);
  });

  it('returns settlement date itself when on coupon date (YYYY-MM-DD)', () => {
    expect(evalF('=COUPPCD("2024-06-30", "2025-12-31", 2, 0)')).toBe(45473);
  });

  it('returns correct previous coupon date for each frequency', () => {
    // freq=2 (semi-annual): coupon dates are Jun 30 & Dec 31 — settlement IS on a coupon date
    expect(evalF('=COUPPCD("2024-06-30", "2025-12-31", 2, 0)')).toBe(45473); // 30-Jun-2024
    // freq=4 (quarterly): coupon dates are Mar 31, Jun 30, Sep 30, Dec 31 — settlement IS on a coupon date
    expect(evalF('=COUPPCD("2024-06-30", "2025-12-31", 4, 0)')).toBe(45473); // 30-Jun-2024
    // freq=1 (annual): coupon dates are only Dec 31 — Jun 30 is NOT a coupon date
    // previous coupon is 31-Dec-2023 = serial 45291
    expect(evalF('=COUPPCD("2024-06-30", "2025-12-31", 1, 0)')).toBe(45291); // 31-Dec-2023
  });

  it('returns correct previous coupon date for freq=1 with DD-Mon-YYYY format', () => {
    // This was returning 45290 (Dec 30) due to timezone parsing bug — should be 45291 (Dec 31)
    expect(evalF('=COUPPCD("30-Jun-2024", "31-Dec-2025", 1, 0)')).toBe(45291);
  });
});

describe('CUMIPMT', () => {
  it('returns cumulative interest paid across the selected periods', () => {
    expect(evalF('=CUMIPMT(0.09/12, 30*12, 125000, 13, 24, 0)')).toBeCloseTo(-11135.23213, 5);
  });

  it('returns #NUM! for zero rate', () => {
    expectError(evalF('=CUMIPMT(0, 10, 1000, 1, 3, 0)'), FormulaErrorType.NUM);
  });

  it('returns #NUM! for zero rate with realistic args', () => {
    expectError(evalF('=CUMIPMT(0, 12, 1000, 1, 6, 0)'), FormulaErrorType.NUM);
  });
});

describe('CUMPRINC', () => {
  it('returns cumulative principal paid across the selected periods', () => {
    expect(evalF('=CUMPRINC(0.09/12, 30*12, 125000, 13, 24, 0)')).toBeCloseTo(-934.1071234, 7);
  });

  it('returns #NUM! for zero rate', () => {
    expectError(evalF('=CUMPRINC(0, 10, 1000, 1, 3, 0)'), FormulaErrorType.NUM);
  });
});

describe('DB', () => {
  it('returns the fixed-declining balance depreciation for the first period', () => {
    expect(evalF('=DB(1000, 100, 5, 1, 12)')).toBeCloseTo(369, 10);
  });

  it('returns #NUM! when period is empty (treated as 0)', () => {
    expectError(evalF('=DB(1000, 100, 5, , 12)'), FormulaErrorType.NUM);
  });
});

describe('DDB', () => {
  it('returns the double-declining balance depreciation for a period', () => {
    expect(evalF('=DDB(2400, 300, 10, 2, 2)')).toBeCloseTo(384, 10);
  });
});

describe('DISC', () => {
  it('returns the discount rate for a discounted security', () => {
    expect(evalF('=DISC("2024-01-01", "2024-07-01", 97, 100, 3)')).toBeCloseTo(0.0601648352, 10);
  });
});

describe('DOLLARDE', () => {
  it('converts a fractional dollar price to decimal format', () => {
    expect(evalF('=DOLLARDE(1.02, 16)')).toBeCloseTo(1.125, 10);
  });
});

describe('DOLLARFR', () => {
  it('converts a decimal dollar price to fractional format', () => {
    expect(evalF('=DOLLARFR(1.125, 16)')).toBeCloseTo(1.02, 10);
  });
});

describe('DURATION', () => {
  it('returns the annual duration for a coupon-paying security', () => {
    expect(evalF('=DURATION("2018-07-01", "2048-01-01", 0.08, 0.09, 2, 0)')).toBeCloseTo(10.9191452816, 10);
  });
});

describe('EFFECT', () => {
  it('returns the effective annual interest rate', () => {
    expect(evalF('=EFFECT(0.0525, 4)')).toBeCloseTo(0.0535426674, 10);
  });
});

describe('FV', () => {
  it('returns the future value of an annuity with payments at the beginning of the period', () => {
    expect(evalF('=FV(0.06/12, 10, -200, -500, 1)')).toBeCloseTo(2581.4033740601362, 10);
  });
});

describe('FVSCHEDULE', () => {
  it('returns the future value after applying a rate schedule from a range', () => {
    expect(evalF('=FVSCHEDULE(A1, B1:D1)', { A1: 1, B1: 0.09, C1: 0.11, D1: 0.1 })).toBeCloseTo(1.33089, 10);
  });
});

describe('INTRATE', () => {
  it('returns the interest rate for a fully invested security', () => {
    expect(evalF('=INTRATE("2024-01-01", "2024-07-01", 970, 1000, 3)')).toBeCloseTo(0.062025603262716666, 10);
  });
});

describe('IPMT', () => {
  it('returns the interest payment for the first period', () => {
    expect(evalF('=IPMT(0.1/12, 1, 36, 8000)')).toBeCloseTo(-66.66666666666667, 10);
  });
});

describe('IRR', () => {
  it('returns the internal rate of return for a range of cash flows', () => {
    expect(
      evalF('=IRR(A1:A6)', {
        A1: -70000,
        A2: 12000,
        A3: 15000,
        A4: 18000,
        A5: 21000,
        A6: 26000,
      })
    ).toBeCloseTo(0.08663094803653162, 10);
  });

  it('returns #NUM! when cash flows do not contain both positive and negative values', () => {
    expectError(evalF('=IRR(A1:A3)', { A1: 100, A2: 25, A3: 10 }), FormulaErrorType.NUM);
  });
});

describe('ISPMT', () => {
  it('returns the interest paid for a specific period', () => {
    expect(evalF('=ISPMT(0.1/12, 1, 36, 8000)')).toBeCloseTo(-64.81481481481482, 10);
  });
});

describe('MDURATION', () => {
  it('returns the modified duration based on DURATION', () => {
    const duration = evalF('=DURATION("2018-07-01", "2048-01-01", 0.08, 0.09, 2, 0)');
    expect(evalF('=MDURATION("2018-07-01", "2048-01-01", 0.08, 0.09, 2, 0)')).toBeCloseTo(
      (duration as number) / (1 + 0.09 / 2),
      10
    );
  });
});

describe('MIRR', () => {
  it('returns the modified internal rate of return for a range of cash flows', () => {
    expect(
      evalF('=MIRR(A1:A6, 0.1, 0.12)', {
        A1: -120000,
        A2: 39000,
        A3: 30000,
        A4: 21000,
        A5: 37000,
        A6: 46000,
      })
    ).toBeCloseTo(0.1260941303659051, 10);
  });
});

describe('NPER', () => {
  it('returns the number of periods for an investment', () => {
    expect(evalF('=NPER(0.12/12, -100, 1000)')).toBeCloseTo(10.58864445942323, 10);
  });
});

describe('NPV', () => {
  it('returns the net present value of a cash-flow stream', () => {
    expect(evalF('=NPV(0.1, -10000, 3000, 4200, 6800)')).toBeCloseTo(1188.4434123352216, 10);
  });
});

describe('ODDFPRICE', () => {
  it('matches PRICE when the first coupon period is regular', () => {
    const regularPrice = evalF('=PRICE("2024-03-15", "2026-01-01", 0.08, 0.09, 100, 2, 0)');
    expect(
      evalF('=ODDFPRICE("2024-03-15", "2026-01-01", "2024-01-01", "2024-07-01", 0.08, 0.09, 100, 2, 0)')
    ).toBeCloseTo(regularPrice as number, 10);
  });

  it('does not collapse to PRICE when the first coupon period is odd', () => {
    const regularPrice = evalF('=PRICE("2024-03-15", "2026-01-01", 0.08, 0.09, 100, 2, 0)');
    const oddPrice = evalF(
      '=ODDFPRICE("2024-03-15", "2026-01-01", "2023-12-01", "2024-07-01", 0.08, 0.09, 100, 2, 0)',
    );
    expect(oddPrice).not.toBeCloseTo(regularPrice as number, 10);
  });
});

describe('ODDFYIELD', () => {
  it('matches YIELD when the first coupon period is regular', () => {
    const price = evalF('=ODDFPRICE("2024-03-15", "2026-01-01", "2024-01-01", "2024-07-01", 0.08, 0.09, 100, 2, 0)');
    expect(
      evalF(`=ODDFYIELD("2024-03-15", "2026-01-01", "2024-01-01", "2024-07-01", 0.08, ${price}, 100, 2, 0)`)
    ).toBeCloseTo(0.09, 8);
  });

  it('round-trips an odd first coupon schedule', () => {
    const price = evalF(
      '=ODDFPRICE("2024-03-15", "2026-01-01", "2023-12-01", "2024-07-01", 0.08, 0.09, 100, 2, 0)',
    );
    expect(
      evalF(`=ODDFYIELD("2024-03-15", "2026-01-01", "2023-12-01", "2024-07-01", 0.08, ${price}, 100, 2, 0)`),
    ).toBeCloseTo(0.09, 8);
  });
});

describe('ODDLPRICE', () => {
  it('matches PRICE when the last coupon period is regular', () => {
    const regularPrice = evalF('=PRICE("2024-03-15", "2026-01-01", 0.08, 0.09, 100, 2, 0)');
    expect(
      evalF('=ODDLPRICE("2024-03-15", "2026-01-01", "2025-07-01", 0.08, 0.09, 100, 2, 0)')
    ).toBeCloseTo(regularPrice as number, 10);
  });

  it('does not collapse to PRICE when the last coupon period is odd', () => {
    const regularPrice = evalF('=PRICE("2024-03-15", "2026-01-01", 0.08, 0.09, 100, 2, 0)');
    const oddPrice = evalF(
      '=ODDLPRICE("2024-03-15", "2026-01-01", "2025-08-15", 0.08, 0.09, 100, 2, 0)',
    );
    expect(oddPrice).not.toBeCloseTo(regularPrice as number, 10);
  });
});

describe('ODDLYIELD', () => {
  it('matches YIELD when the last coupon period is regular', () => {
    const price = evalF('=ODDLPRICE("2024-03-15", "2026-01-01", "2025-07-01", 0.08, 0.09, 100, 2, 0)');
    expect(
      evalF(`=ODDLYIELD("2024-03-15", "2026-01-01", "2025-07-01", 0.08, ${price}, 100, 2, 0)`)
    ).toBeCloseTo(0.09, 8);
  });

  it('round-trips an odd last coupon schedule', () => {
    const price = evalF(
      '=ODDLPRICE("2024-03-15", "2026-01-01", "2025-08-15", 0.08, 0.09, 100, 2, 0)',
    );
    expect(
      evalF(`=ODDLYIELD("2024-03-15", "2026-01-01", "2025-08-15", 0.08, ${price}, 100, 2, 0)`),
    ).toBeCloseTo(0.09, 8);
  });
});

describe('PDURATION', () => {
  it('returns the number of periods required to grow an investment', () => {
    expect(evalF('=PDURATION(0.1, 1000, 2000)')).toBeCloseTo(7.272540897341713, 10);
  });
});

describe('PMT', () => {
  it('returns the periodic payment for a loan', () => {
    expect(evalF('=PMT(0.08/12, 10, 10000)')).toBeCloseTo(-1037.0320893591636, 10);
  });
});

describe('PPMT', () => {
  it('returns the principal payment for the first period', () => {
    expect(evalF('=PPMT(0.1/12, 1, 36, 8000)')).toBeCloseTo(-191.47083088403394, 10);
  });
});

describe('PRICE', () => {
  it('round-trips with YIELD for a coupon-paying security', () => {
    const price = evalF('=PRICE("2024-03-15", "2026-01-01", 0.08, 0.09, 100, 2, 0)');
    expect(evalF(`=YIELD("2024-03-15", "2026-01-01", 0.08, ${price}, 100, 2, 0)`)).toBeCloseTo(0.09, 8);
  });
});

describe('PRICEDISC', () => {
  it('returns the price of a discounted security', () => {
    expect(evalF('=PRICEDISC("2024-01-01", "2024-07-01", 0.05, 100, 3)')).toBeCloseTo(97.5068493150685, 10);
  });
});

describe('PRICEMAT', () => {
  it('round-trips with YIELDMAT for a security that pays interest at maturity', () => {
    const price = evalF('=PRICEMAT("2024-02-01", "2024-08-01", "2024-01-01", 0.06, 0.08, 3)');
    expect(evalF(`=YIELDMAT("2024-02-01", "2024-08-01", "2024-01-01", 0.06, ${price}, 3)`)).toBeCloseTo(0.08, 8);
  });

  it('subtracts accrued interest to return the clean price', () => {
    expect(evalF('=PRICEMAT("2024-02-01", "2024-08-01", "2024-01-01", 0.06, 0.08, 3)')).toBeCloseTo(
      99.02144689525146,
      10,
    );
  });
});

describe('PV', () => {
  it('returns the present value of an annuity', () => {
    expect(evalF('=PV(0.05/12, 60, -500)')).toBeCloseTo(26495.35316196358, 10);
  });
});

describe('RATE', () => {
  it('returns the interest rate per period of an annuity', () => {
    expect(evalF('=RATE(10, -1037.0320893591636, 10000)')).toBeCloseTo(0.08 / 12, 10);
  });
});

describe('RECEIVED', () => {
  it('returns the amount received at maturity for a discounted security', () => {
    expect(evalF('=RECEIVED("2024-01-01", "2024-07-01", 950, 0.05, 3)')).toBeCloseTo(974.2905310480472, 10);
  });
});

describe('RRI', () => {
  it('returns an equivalent interest rate for the growth of an investment', () => {
    expect(evalF('=RRI(8, 10000, 16000)')).toBeCloseTo(0.060510561183007905, 10);
  });
});

describe('SLN', () => {
  it('returns straight-line depreciation', () => {
    expect(evalF('=SLN(30000, 7500, 10)')).toBeCloseTo(2250, 10);
  });
});

describe('STOCKHISTORY', () => {
  it('returns #N/A because no market data provider is configured', () => {
    expectError(evalF('=STOCKHISTORY("MSFT", "2024-01-01")'), FormulaErrorType.NA);
  });
});

describe('SYD', () => {
  it('returns sum-of-years digits depreciation', () => {
    expect(evalF('=SYD(30000, 7500, 10, 1)')).toBeCloseTo(4090.909090909091, 10);
  });
});

describe('TBILLEQ', () => {
  it('returns the bond-equivalent yield for a Treasury bill', () => {
    expect(evalF('=TBILLEQ("2024-01-01", "2024-07-01", 0.08)')).toBeCloseTo(0.08452987494210282, 10);
  });
});

describe('TBILLPRICE', () => {
  it('returns the price per $100 face value for a Treasury bill', () => {
    expect(evalF('=TBILLPRICE("2024-01-01", "2024-07-01", 0.08)')).toBeCloseTo(95.95555555555555, 10);
  });
});

describe('TBILLYIELD', () => {
  it('returns the yield for a Treasury bill', () => {
    expect(evalF('=TBILLYIELD("2024-01-01", "2024-07-01", 95.95555555555555)')).toBeCloseTo(0.0833719314497454, 10);
  });
});

describe('VDB', () => {
  it('matches DDB for the first full period with the default factor', () => {
    const ddbFirstPeriod = evalF('=DDB(2400, 300, 10, 1, 2)');
    expect(evalF('=VDB(2400, 300, 10, 0, 1, 2, FALSE)')).toBeCloseTo(ddbFirstPeriod as number, 10);
  });
});

describe('XIRR', () => {
  it('returns the internal rate of return for irregular cash flows', () => {
    expect(
      evalF('=XIRR(A1:A5, B1:B5)', {
        A1: -10000,
        A2: 2750,
        A3: 4250,
        A4: 3250,
        A5: 2750,
        B1: '2018-01-01',
        B2: '2018-03-01',
        B3: '2018-06-01',
        B4: '2018-12-01',
        B5: '2019-03-01',
      })
    ).toBeCloseTo(0.5331332830058768, 10);
  });
});

describe('XNPV', () => {
  it('returns the net present value for irregular cash flows', () => {
    expect(
      evalF('=XNPV(0.09, A1:A5, B1:B5)', {
        A1: -10000,
        A2: 2750,
        A3: 4250,
        A4: 3250,
        A5: 2750,
        B1: '2018-01-01',
        B2: '2018-03-01',
        B3: '2018-06-01',
        B4: '2018-12-01',
        B5: '2019-03-01',
      })
    ).toBeCloseTo(2304.697128287537, 10);
  });
});

describe('YIELD', () => {
  it('returns the yield on a security that pays periodic interest', () => {
    const price = evalF('=PRICE("2024-03-15", "2026-01-01", 0.08, 0.09, 100, 2, 0)');
    expect(evalF(`=YIELD("2024-03-15", "2026-01-01", 0.08, ${price}, 100, 2, 0)`)).toBeCloseTo(0.09, 8);
  });
});

describe('YIELDDISC', () => {
  it('returns the annual yield for a discounted security', () => {
    const price = evalF('=PRICEDISC("2024-01-01", "2024-07-01", 0.05, 100, 3)');
    expect(evalF(`=YIELDDISC("2024-01-01", "2024-07-01", ${price}, 100, 3)`)).toBeCloseTo(0.05127844900252881, 10);
  });
});

describe('YIELDMAT', () => {
  it('returns the annual yield of a security that pays interest at maturity', () => {
    const price = evalF('=PRICEMAT("2024-02-01", "2024-08-01", "2024-01-01", 0.06, 0.08, 3)');
    expect(evalF(`=YIELDMAT("2024-02-01", "2024-08-01", "2024-01-01", 0.06, ${price}, 3)`)).toBeCloseTo(0.08, 8);
  });
});

describe('NORMINV', () => {
  it('returns the mean when probability is 0.5', () => {
    expect(evalF('=NORMINV(0.5, 10, 2)')).toBeCloseTo(10, 10);
  });

  it('matches the standard normal inverse distribution', () => {
    expect(evalF('=NORMINV(0.841344746, 0, 1)')).toBeCloseTo(1, 4);
  });

  it('returns #NUM! for out-of-range probability', () => {
    expectError(evalF('=NORMINV(1, 0, 1)'), FormulaErrorType.NUM);
  });

  it('returns #NUM! for non-positive standard deviation', () => {
    expectError(evalF('=NORMINV(0.5, 0, 0)'), FormulaErrorType.NUM);
  });
});

describe('MINVERSE', () => {
  it('returns the inverse matrix for a square range', () => {
    const result = evalF('=MINVERSE(A1:B2)', { A1: 1, A2: 3, B1: 2, B2: 4 });
    expect(isFormulaMatrix(result)).toBe(true);
    if (isFormulaMatrix(result)) {
      expect(result.rows).toBe(2);
      expect(result.cols).toBe(2);
      expect(result.values[0][0]).toBeCloseTo(-2, 10);
      expect(result.values[0][1]).toBeCloseTo(1, 10);
      expect(result.values[1][0]).toBeCloseTo(1.5, 10);
      expect(result.values[1][1]).toBeCloseTo(-0.5, 10);
    }
  });

  it('returns #NUM! for a singular matrix', () => {
    expectError(evalF('=MINVERSE(A1:B2)', { A1: 1, A2: 2, B1: 2, B2: 4 }), FormulaErrorType.NUM);
  });
});

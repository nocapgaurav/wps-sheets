import { describe, expect, it } from 'vitest';

import { getFunctionMetadata, searchFunctions } from '../function-metadata';
import { hasFunction } from '../functions/registry';
import {
  DATE_TIME_FUNCTIONS,
  ENGINEERING_FUNCTIONS,
  FINANCIAL_FUNCTIONS,
  INFORMATION_FUNCTIONS,
  LOOKUP_REFERENCE_FUNCTIONS,
  MATH_TRIG_FUNCTIONS,
  STATISTICAL_FUNCTIONS,
  TEXT_FUNCTIONS,
  CUBE_FUNCTIONS,
} from './_categoryConstants';

const AUTOCOMPLETE_FAMILIES = {
  SUM: ['SUM', 'SUMIF', 'SUMIFS', 'SUMPRODUCT', 'SUMSQ', 'SUMX2MY2', 'SUMX2PY2', 'SUMXMY2', 'DSUM', 'IMSUM', 'SERIESSUM'],
  AVERAGE: ['AVERAGE', 'AVERAGEA', 'AVERAGEIF', 'AVERAGEIFS', 'DAVERAGE'],
  COUNT: ['COUNT', 'COUNTA', 'COUNTIF', 'COUNTIFS', 'COUNTBLANK', 'CUBESETCOUNT', 'DCOUNT', 'DCOUNTA'],
  BY: ['BYCOL', 'BYROW'],
  IF: ['IF', 'IFERROR', 'IFNA', 'IFS'],
  IFS: ['IFS', 'AVERAGEIFS', 'COUNTIFS', 'MAXIFS', 'MINIFS', 'SUMIFS'],
  POWER: ['POWER', 'IMPOWER'],
  PRODUCT: ['PRODUCT', 'DPRODUCT', 'IMPRODUCT', 'SUMPRODUCT'],
  ROUND: ['ROUND', 'ROUNDDOWN', 'ROUNDUP', 'MROUND'],
  SEC: ['SEC', 'SECH', 'SECOND', 'CHOOSECOLS', 'IMSEC', 'IMSECH'],
  SECH: ['SECH', 'IMSECH'],
  SIN: ['SIN', 'SINH', 'ASIN', 'ASINH', 'IMSIN', 'IMSINH', 'NORMSINV'],
  SINH: ['SINH', 'ASINH', 'IMSINH'],
  SQRT: ['SQRT', 'SQRTPI', 'IMSQRT'],
  SUMIF: ['SUMIF', 'SUMIFS'],
  TAN: ['TAN', 'TANH', 'ATAN', 'ATAN2', 'ATANH', 'BITAND', 'IMTAN', 'STANDARDIZE'],
  TIME: ['TIME', 'TIMEVALUE'],
  TYPE: ['TYPE', 'ERROR.TYPE'],
  WEEKNUM: ['WEEKNUM', 'ISOWEEKNUM'],
  WORKDAY: ['WORKDAY', 'WORKDAY.INTL', 'NETWORKDAYS', 'NETWORKDAYS.INTL'],
  XOR: ['XOR', 'BITXOR'],
  MIN: ['MIN', 'MINA', 'MINIFS', 'MINUTE', 'MINVERSE', 'DMIN', 'NOMINAL', 'NORMINV'],
  MAX: ['MAX', 'MAXA', 'MAXIFS', 'DMAX'],
  YEAR: ['YEAR', 'YEARFRAC'],
} as const;

const ABS_IDX = MATH_TRIG_FUNCTIONS.indexOf('ABS');
const PERCENTOF_IDX = MATH_TRIG_FUNCTIONS.indexOf('PERCENTOF');
const PI_IDX = MATH_TRIG_FUNCTIONS.indexOf('PI');
if (ABS_IDX === -1) throw new Error("'ABS' not found in MATH_TRIG_FUNCTIONS");
if (PERCENTOF_IDX === -1) throw new Error("'PERCENTOF' not found in MATH_TRIG_FUNCTIONS");
if (PI_IDX === -1) throw new Error("'PI' not found in MATH_TRIG_FUNCTIONS");
const MATH_TRIG_FUNCTIONS_THROUGH_PERCENTOF = MATH_TRIG_FUNCTIONS.slice(
  ABS_IDX,
  PERCENTOF_IDX + 1,
);
const MATH_TRIG_FUNCTIONS_FROM_PI = MATH_TRIG_FUNCTIONS.slice(PI_IDX);

describe('function metadata search', () => {
  it('returns the SUM autocomplete family in Excel-like order', () => {
    const results = searchFunctions('SUM').map((fn) => fn.name);

    expect(results.slice(0, AUTOCOMPLETE_FAMILIES.SUM.length)).toEqual(AUTOCOMPLETE_FAMILIES.SUM);
  });

  it('returns the AVERAGE autocomplete family in Excel-like order', () => {
    const results = searchFunctions('AVERAGE').map((fn) => fn.name);

    expect(results.slice(0, AUTOCOMPLETE_FAMILIES.AVERAGE.length)).toEqual(AUTOCOMPLETE_FAMILIES.AVERAGE);
  });

  it('returns the COUNT autocomplete family in Excel-like order', () => {
    const results = searchFunctions('COUNT').map((fn) => fn.name);

    expect(results.slice(0, AUTOCOMPLETE_FAMILIES.COUNT.length)).toEqual(AUTOCOMPLETE_FAMILIES.COUNT);
  });

  it('returns the BY autocomplete family in Excel-like order', () => {
    const results = searchFunctions('BY').map((fn) => fn.name);

    expect(results.slice(0, AUTOCOMPLETE_FAMILIES.BY.length)).toEqual(AUTOCOMPLETE_FAMILIES.BY);
  });

  it('returns the IF autocomplete family in Excel-like order', () => {
    const results = searchFunctions('IF').map((fn) => fn.name);

    expect(results).toEqual(AUTOCOMPLETE_FAMILIES.IF);
  });

  it('returns the IFS autocomplete family in Excel-like order', () => {
    const results = searchFunctions('IFS').map((fn) => fn.name);

    expect(results.slice(0, AUTOCOMPLETE_FAMILIES.IFS.length)).toEqual(AUTOCOMPLETE_FAMILIES.IFS);
  });

  it('returns the POWER autocomplete family in Excel-like order', () => {
    const results = searchFunctions('POWER').map((fn) => fn.name);

    expect(results).toEqual(AUTOCOMPLETE_FAMILIES.POWER);
  });

  it('returns the PRODUCT autocomplete family in Excel-like order', () => {
    const results = searchFunctions('PRODUCT').map((fn) => fn.name);

    expect(results).toEqual(AUTOCOMPLETE_FAMILIES.PRODUCT);
  });

  it('returns the ROUND autocomplete family in Excel-like order', () => {
    const results = searchFunctions('ROUND').map((fn) => fn.name);

    expect(results).toEqual(AUTOCOMPLETE_FAMILIES.ROUND);
  });

  it('returns the SEC autocomplete family in Excel-like order', () => {
    const results = searchFunctions('SEC').map((fn) => fn.name);

    expect(results).toEqual(AUTOCOMPLETE_FAMILIES.SEC);
  });

  it('returns the SECH autocomplete family in Excel-like order', () => {
    const results = searchFunctions('SECH').map((fn) => fn.name);

    expect(results).toEqual(AUTOCOMPLETE_FAMILIES.SECH);
  });

  it('returns the SIN autocomplete family in Excel-like order', () => {
    const results = searchFunctions('SIN').map((fn) => fn.name);

    expect(results).toEqual(AUTOCOMPLETE_FAMILIES.SIN);
  });

  it('returns the SINH autocomplete family in Excel-like order', () => {
    const results = searchFunctions('SINH').map((fn) => fn.name);

    expect(results).toEqual(AUTOCOMPLETE_FAMILIES.SINH);
  });

  it('returns the SQRT autocomplete family in Excel-like order', () => {
    const results = searchFunctions('SQRT').map((fn) => fn.name);

    expect(results).toEqual(AUTOCOMPLETE_FAMILIES.SQRT);
  });

  it('returns the SUMIF autocomplete family in Excel-like order', () => {
    const results = searchFunctions('SUMIF').map((fn) => fn.name);

    expect(results).toEqual(AUTOCOMPLETE_FAMILIES.SUMIF);
  });

  it('returns the TAN autocomplete family in Excel-like order', () => {
    const results = searchFunctions('TAN').map((fn) => fn.name);

    expect(results).toEqual(AUTOCOMPLETE_FAMILIES.TAN);
  });

  it('returns the XOR autocomplete family in Excel-like order', () => {
    const results = searchFunctions('XOR').map((fn) => fn.name);

    expect(results).toEqual(AUTOCOMPLETE_FAMILIES.XOR);
  });

  it('returns the TIME autocomplete family in Excel-like order', () => {
    const results = searchFunctions('TIME').map((fn) => fn.name);

    expect(results).toEqual(AUTOCOMPLETE_FAMILIES.TIME);
  });

  it('returns the WEEKNUM autocomplete family in Excel-like order', () => {
    const results = searchFunctions('WEEKNUM').map((fn) => fn.name);

    expect(results).toEqual(AUTOCOMPLETE_FAMILIES.WEEKNUM);
  });

  it('returns the WORKDAY autocomplete family in Excel-like order', () => {
    const results = searchFunctions('WORKDAY').map((fn) => fn.name);

    expect(results).toEqual(AUTOCOMPLETE_FAMILIES.WORKDAY);
  });

  it('returns the MIN autocomplete family in Excel-like order', () => {
    const results = searchFunctions('MIN').map((fn) => fn.name);

    expect(results.slice(0, AUTOCOMPLETE_FAMILIES.MIN.length)).toEqual(AUTOCOMPLETE_FAMILIES.MIN);
  });

  it('returns the MAX autocomplete family in Excel-like order', () => {
    const results = searchFunctions('MAX').map((fn) => fn.name);

    expect(results.slice(0, AUTOCOMPLETE_FAMILIES.MAX.length)).toEqual(AUTOCOMPLETE_FAMILIES.MAX);
  });

  it('returns the YEAR autocomplete family in Excel-like order', () => {
    const results = searchFunctions('YEAR').map((fn) => fn.name);

    expect(results).toEqual(AUTOCOMPLETE_FAMILIES.YEAR);
  });

  it('returns the TYPE autocomplete family in Excel-like order', () => {
    const results = searchFunctions('TYPE').map((fn) => fn.name);

    expect(results).toEqual(AUTOCOMPLETE_FAMILIES.TYPE);
  });

  it('keeps every SUM/AVERAGE/COUNT/MIN/MAX autocomplete suggestion backed by the engine', () => {
    for (const names of Object.values(AUTOCOMPLETE_FAMILIES)) {
      for (const name of names) {
        expect(hasFunction(name)).toBe(true);
      }
    }
  });

  it('provides metadata for MINA, MINIFS, and DMIN', () => {
    expect(getFunctionMetadata('MINA')?.description).toContain('including logical values and text');
    expect(getFunctionMetadata('MINIFS')?.syntax).toBe(
      'MINIFS(min_range, criteria_range1, criteria1, [criteria_range2, criteria2], ...)'
    );
    expect(getFunctionMetadata('DMIN')?.category).toBe('Database');
  });

  it('provides metadata for MINUTE, MINVERSE, NOMINAL, and NORMINV', () => {
    expect(getFunctionMetadata('MINUTE')?.category).toBe('Date & Time');
    expect(getFunctionMetadata('MINVERSE')?.syntax).toBe('MINVERSE(array)');
    expect(getFunctionMetadata('NOMINAL')?.category).toBe('Financial');
    expect(getFunctionMetadata('NORMINV')?.category).toBe('Statistical');
  });

  it('keeps ACCRINT metadata aligned with its optional par default', () => {
    const metadata = getFunctionMetadata('ACCRINT');

    expect(metadata?.syntax).toBe('ACCRINT(issue, first_interest, settlement, rate, [par], frequency, [basis], [calc_method])');
    expect(metadata?.parameters?.find((parameter) => parameter.name === 'par')?.optional).toBe(true);
  });

  it('provides metadata for MAXA, MAXIFS, and DMAX', () => {
    expect(getFunctionMetadata('MAXA')?.description).toContain('including logical values and text');
    expect(getFunctionMetadata('MAXIFS')?.syntax).toBe(
      'MAXIFS(max_range, criteria_range1, criteria1, [criteria_range2, criteria2], ...)'
    );
    expect(getFunctionMetadata('DMAX')?.category).toBe('Database');
  });

  it('provides metadata for DSUM, IMSUM, and SERIESSUM', () => {
    expect(getFunctionMetadata('DSUM')?.category).toBe('Database');
    expect(getFunctionMetadata('IMSUM')?.description).toContain('complex numbers');
    expect(getFunctionMetadata('SERIESSUM')?.syntax).toBe('SERIESSUM(x, n, m, coefficients)');
  });

  it('provides metadata for the Math & Trig tail functions and related families', () => {
    expect(getFunctionMetadata('RANDARRAY')?.syntax).toBe('RANDARRAY([rows], [columns], [min], [max], [whole_number])');
    expect(getFunctionMetadata('SEQUENCE')?.syntax).toBe('SEQUENCE(rows, [columns], [start], [step])');
    expect(getFunctionMetadata('SUBTOTAL')?.syntax).toBe('SUBTOTAL(function_num, ref1, [ref2], ...)');
    expect(getFunctionMetadata('TRUNC')?.syntax).toBe('TRUNC(number, [num_digits])');
    expect(getFunctionMetadata('DPRODUCT')?.category).toBe('Database');
    expect(getFunctionMetadata('NORMSINV')?.category).toBe('Statistical');
    expect(getFunctionMetadata('STANDARDIZE')?.category).toBe('Statistical');
    expect(getFunctionMetadata('IMPOWER')?.category).toBe('Engineering');
    expect(getFunctionMetadata('IMPRODUCT')?.category).toBe('Engineering');
    expect(getFunctionMetadata('IMSEC')?.category).toBe('Engineering');
    expect(getFunctionMetadata('IMSECH')?.category).toBe('Engineering');
    expect(getFunctionMetadata('IMSIN')?.category).toBe('Engineering');
    expect(getFunctionMetadata('IMSINH')?.category).toBe('Engineering');
    expect(getFunctionMetadata('IMSQRT')?.category).toBe('Engineering');
    expect(getFunctionMetadata('IMTAN')?.category).toBe('Engineering');
    expect(getFunctionMetadata('ASIN')?.syntax).toBe('ASIN(number)');
    expect(getFunctionMetadata('ASINH')?.syntax).toBe('ASINH(number)');
    expect(getFunctionMetadata('ATAN')?.syntax).toBe('ATAN(number)');
    expect(getFunctionMetadata('ATAN2')?.syntax).toBe('ATAN2(x_num, y_num)');
    expect(getFunctionMetadata('ATANH')?.syntax).toBe('ATANH(number)');
    expect(getFunctionMetadata('BITAND')?.category).toBe('Engineering');
  });

  it('provides metadata for the Math & Trig palette functions before PI', () => {
    expect(getFunctionMetadata('ACOS')?.syntax).toBe('ACOS(number)');
    expect(getFunctionMetadata('ACOSH')?.syntax).toBe('ACOSH(number)');
    expect(getFunctionMetadata('ACOT')?.syntax).toBe('ACOT(number)');
    expect(getFunctionMetadata('ACOTH')?.syntax).toBe('ACOTH(number)');
    expect(getFunctionMetadata('AGGREGATE')?.syntax).toBe('AGGREGATE(function_num, options, ref1, [ref2], ...)');
    expect(getFunctionMetadata('ARABIC')?.syntax).toBe('ARABIC(text)');
    expect(getFunctionMetadata('BASE')?.syntax).toBe('BASE(number, radix, [min_length])');
    expect(getFunctionMetadata('CEILING.MATH')?.syntax).toBe('CEILING.MATH(number, [significance], [mode])');
    expect(getFunctionMetadata('COMBIN')?.syntax).toBe('COMBIN(number, number_chosen)');
    expect(getFunctionMetadata('COMBINA')?.syntax).toBe('COMBINA(number, number_chosen)');
    expect(getFunctionMetadata('COS')?.syntax).toBe('COS(number)');
    expect(getFunctionMetadata('COSH')?.syntax).toBe('COSH(number)');
    expect(getFunctionMetadata('COT')?.syntax).toBe('COT(number)');
    expect(getFunctionMetadata('COTH')?.syntax).toBe('COTH(number)');
    expect(getFunctionMetadata('CSC')?.syntax).toBe('CSC(number)');
    expect(getFunctionMetadata('CSCH')?.syntax).toBe('CSCH(number)');
    expect(getFunctionMetadata('DECIMAL')?.syntax).toBe('DECIMAL(text, radix)');
    expect(getFunctionMetadata('DEGREES')?.syntax).toBe('DEGREES(angle)');
    expect(getFunctionMetadata('EVEN')?.syntax).toBe('EVEN(number)');
    expect(getFunctionMetadata('EXP')?.syntax).toBe('EXP(number)');
    expect(getFunctionMetadata('FACT')?.syntax).toBe('FACT(number)');
  });

  it('provides metadata for FALSE, IFERROR, IFNA, and IFS', () => {
    expect(getFunctionMetadata('FALSE')?.syntax).toBe('FALSE()');
    expect(getFunctionMetadata('IFERROR')?.category).toBe('Logical');
    expect(getFunctionMetadata('IFNA')?.syntax).toBe('IFNA(value, value_if_na)');
    expect(getFunctionMetadata('IFS')?.description).toBe('Returns a first TRUE value of multiple Ifs');
  });

  it('provides metadata for the Information ribbon functions', () => {
    expect(getFunctionMetadata('ERROR.TYPE')?.syntax).toBe('ERROR.TYPE(error_val)');
    expect(getFunctionMetadata('ISFORMULA')?.syntax).toBe('ISFORMULA(reference)');
    expect(getFunctionMetadata('N')?.syntax).toBe('N(value)');
    expect(getFunctionMetadata('NA')?.syntax).toBe('NA()');
    expect(getFunctionMetadata('SHEET')?.syntax).toBe('SHEET([value])');
    expect(getFunctionMetadata('SHEETS')?.syntax).toBe('SHEETS([reference])');
    expect(getFunctionMetadata('TYPE')?.syntax).toBe('TYPE(value)');
  });

  it('provides metadata for AND, BYCOL, and BYROW', () => {
    expect(getFunctionMetadata('AND')?.syntax).toBe('AND(logical1, [logical2], ...)');
    expect(getFunctionMetadata('BYCOL')?.syntax).toBe('BYCOL(array, [function])');
    expect(getFunctionMetadata('BYROW')?.syntax).toBe('BYROW(array, [function])');
  });

  it('provides metadata for the remaining logical lambda functions', () => {
    expect(getFunctionMetadata('TRUE')?.syntax).toBe('TRUE()');
    expect(getFunctionMetadata('NOT')?.description).toBe('Changes FALSE to TRUE, or TRUE to FALSE');
    expect(getFunctionMetadata('OR')?.description).toBe('Returns TRUE if any of the arguments are TRUE');
    expect(getFunctionMetadata('LAMBDA')?.syntax).toBe('LAMBDA(parameter1, calculation)');
    expect(getFunctionMetadata('LET')?.syntax).toBe('LET(name1, value1, calculation_or_name2, [value2], ...)');
    expect(getFunctionMetadata('MAKEARRAY')?.syntax).toBe('MAKEARRAY(rows, columns, lambda)');
    expect(getFunctionMetadata('MAP')?.syntax).toBe('MAP(array1, lambda_or_array2, [array3], ...)');
    expect(getFunctionMetadata('REDUCE')?.syntax).toBe('REDUCE([initial_value], array, lambda)');
    expect(getFunctionMetadata('SCAN')?.syntax).toBe('SCAN([initial_value], array, lambda)');
    expect(getFunctionMetadata('SWITCH')?.syntax).toBe(
      'SWITCH(expression, value1, result1, [default_or_value2, result2], ...)'
    );
    expect(getFunctionMetadata('XOR')?.syntax).toBe('XOR(logical1, [logical2], ...)');
    expect(getFunctionMetadata('BITXOR')?.category).toBe('Engineering');
  });

  it('provides metadata for the new financial coupon and accrual functions', () => {
    expect(getFunctionMetadata('ACCRINT')?.syntax).toBe(
      'ACCRINT(issue, first_interest, settlement, rate, [par], frequency, [basis], [calc_method])'
    );
    expect(getFunctionMetadata('ACCRINTM')?.parameters?.[0]?.name).toBe('issue');
    expect(getFunctionMetadata('AMORLINC')?.parameters?.[1]?.name).toBe('date_purchased');
    expect(getFunctionMetadata('COUPDAYBS')?.category).toBe('Financial');
    expect(getFunctionMetadata('COUPDAYS')?.category).toBe('Financial');
  });

  it('provides metadata for the next coupon and cumulative payment functions', () => {
    expect(getFunctionMetadata('COUPDAYSNC')?.syntax).toBe('COUPDAYSNC(settlement, maturity, frequency, [basis])');
    expect(getFunctionMetadata('COUPNCD')?.parameters?.[0]?.name).toBe('settlement');
    expect(getFunctionMetadata('COUPNUM')?.parameters?.[2]?.name).toBe('frequency');
    expect(getFunctionMetadata('COUPPCD')?.category).toBe('Financial');
    expect(getFunctionMetadata('CUMIPMT')?.parameters?.[3]?.name).toBe('start_period');
    expect(getFunctionMetadata('CUMPRINC')?.parameters?.[5]?.name).toBe('type');
  });

  it('provides metadata for the depreciation, discount, and duration functions', () => {
    expect(getFunctionMetadata('DB')?.syntax).toBe('DB(cost, salvage, life, period, [month])');
    expect(getFunctionMetadata('DDB')?.parameters?.[4]?.name).toBe('factor');
    expect(getFunctionMetadata('DISC')?.parameters?.[2]?.name).toBe('pr');
    expect(getFunctionMetadata('DOLLARDE')?.parameters?.[0]?.name).toBe('fractional_dollar');
    expect(getFunctionMetadata('DOLLARFR')?.parameters?.[0]?.name).toBe('decimal_dollar');
    expect(getFunctionMetadata('DURATION')?.parameters?.[3]?.name).toBe('yld');
    expect(getFunctionMetadata('EFFECT')?.category).toBe('Financial');
  });

  it('spells Macaulay duration correctly in metadata', () => {
    expect(getFunctionMetadata('MDURATION')?.description).toContain('Macaulay');
  });

  it('provides metadata for the remaining financial value and rate functions', () => {
    expect(getFunctionMetadata('FV')?.syntax).toBe('FV(rate, nper, pmt, [pv], [type])');
    expect(getFunctionMetadata('FVSCHEDULE')?.parameters?.[1]?.name).toBe('schedule');
    expect(getFunctionMetadata('INTRATE')?.parameters?.[2]?.name).toBe('investment');
    expect(getFunctionMetadata('IPMT')?.parameters?.[1]?.name).toBe('per');
    expect(getFunctionMetadata('IRR')?.parameters?.[0]?.name).toBe('values');
    expect(getFunctionMetadata('ISPMT')?.syntax).toBe('ISPMT(rate, per, nper, pv)');
  });

  it('backs every Financial dropdown function with engine registration and metadata', () => {
    for (const name of FINANCIAL_FUNCTIONS) {
      expect(hasFunction(name)).toBe(true);
      expect(getFunctionMetadata(name)).toBeTruthy();
    }
  });

  it('backs every Text dropdown function with engine registration and metadata', () => {
    for (const name of TEXT_FUNCTIONS) {
      expect(hasFunction(name)).toBe(true);
      expect(getFunctionMetadata(name)).toBeTruthy();
    }
  });

  it('backs every Date & Time dropdown function with engine registration and metadata', () => {
    for (const name of DATE_TIME_FUNCTIONS) {
      expect(hasFunction(name)).toBe(true);
      expect(getFunctionMetadata(name)).toBeTruthy();
    }
  });

  it('backs every Lookup & Reference dropdown function with engine registration and metadata', () => {
    for (const name of LOOKUP_REFERENCE_FUNCTIONS) {
      expect(hasFunction(name)).toBe(true);
      expect(getFunctionMetadata(name)).toBeTruthy();
    }
  });

  it('backs every Statistical dropdown function with engine registration and metadata', () => {
    for (const name of STATISTICAL_FUNCTIONS) {
      expect(hasFunction(name)).toBe(true);
      expect(getFunctionMetadata(name)).toBeTruthy();
    }
  });

  it('backs every Engineering dropdown function with engine registration and metadata', () => {
    for (const name of ENGINEERING_FUNCTIONS) {
      expect(hasFunction(name)).toBe(true);
      expect(getFunctionMetadata(name)).toBeTruthy();
    }
  });

  it('backs every Cube dropdown function with engine registration and metadata', () => {
    for (const name of CUBE_FUNCTIONS) {
      expect(hasFunction(name)).toBe(true);
      expect(getFunctionMetadata(name)).toBeTruthy();
    }
  });

  it('backs every Information dropdown function with engine registration and metadata', () => {
    for (const name of INFORMATION_FUNCTIONS) {
      expect(hasFunction(name)).toBe(true);
      expect(getFunctionMetadata(name)).toBeTruthy();
    }
  });

  it('backs the Math & Trig dropdown slice through PERCENTOF with engine registration and metadata', () => {
    for (const name of MATH_TRIG_FUNCTIONS_THROUGH_PERCENTOF) {
      expect(hasFunction(name)).toBe(true);
      expect(getFunctionMetadata(name)).toBeTruthy();
    }
  });

  it('backs the Math & Trig dropdown slice from PI onward with engine registration and metadata', () => {
    for (const name of MATH_TRIG_FUNCTIONS_FROM_PI) {
      expect(hasFunction(name)).toBe(true);
      expect(getFunctionMetadata(name)).toBeTruthy();
    }
  });

  it('provides signature-selection metadata for INDEX and PY', () => {
    expect(getFunctionMetadata('INDEX')?.signatures?.map((signature) => signature.label)).toEqual([
      'array, row_num, [column_num]',
      'reference, row_num, [column_num], [area_num]',
    ]);
    expect(getFunctionMetadata('PY')?.signatures?.map((signature) => signature.label)).toEqual([
      'Use Ctrl+Enter to commit Python code',
      'Creates Python formulas',
    ]);
  });

  it('documents the repeated criteria pair for SUMIFS', () => {
    expect(getFunctionMetadata('SUMIFS')?.parameters).toEqual([
      { name: 'sum_range', description: 'is the range of cells to sum', optional: false },
      { name: 'criteria_range1', description: 'is the range of cells you want evaluated for the particular condition', optional: false },
      { name: 'criteria1', description: 'is the condition or criteria that defines which cells will be added', optional: false },
      { name: '[criteria_range2]', description: 'additional ranges to evaluate for more conditions', optional: true },
      { name: '[criteria2]', description: 'additional conditions that define which cells will be added', optional: true },
    ]);
  });
});

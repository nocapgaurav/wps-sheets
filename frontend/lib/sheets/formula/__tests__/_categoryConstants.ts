// Test-only category constants. Mirrors the function lists the FormulasRibbon
// surfaces in its category dropdowns. Kept here (not imported from the ribbon
// component) so the engine test suite stays decoupled from the UI layer.
//
// If the ribbon lists in `app/(editor)/sheets/[workbookId]/components/
// FormulasRibbon/FormulasRibbon.tsx` ever drift, update both. The
// `function-metadata.test.ts` suite cross-checks that every name here has
// metadata + a registered impl, so any drift surfaces immediately.

export const FINANCIAL_FUNCTIONS = [
  "ACCRINT", "DB", "DDB", "EFFECT", "FV", "INTRATE", "IPMT", "IRR",
  "MIRR", "NOMINAL", "NPER", "NPV", "PMT", "PPMT", "PV",
  "RATE", "RRI", "SLN", "SYD", "XIRR", "XNPV", "YIELD",
];

export const LOOKUP_REFERENCE_FUNCTIONS = [
  "ADDRESS", "CHOOSE", "COLUMN", "COLUMNS", "FILTER", "FORMULATEXT",
  "HLOOKUP", "INDEX", "INDIRECT", "LOOKUP", "MATCH", "OFFSET",
  "ROW", "ROWS", "SORT", "SORTBY", "TRANSPOSE", "UNIQUE",
  "VLOOKUP", "XLOOKUP", "XMATCH",
];

export const MATH_TRIG_FUNCTIONS = [
  "ABS", "CEILING.MATH", "COMBIN", "EXP", "FACT", "FLOOR.MATH",
  "INT", "LN", "LOG", "LOG10", "MOD", "PI", "POWER",
  "PRODUCT", "QUOTIENT", "RAND", "RANDBETWEEN", "ROUND", "ROUNDDOWN",
  "ROUNDUP", "SEQUENCE", "SIGN", "SIN", "SQRT", "SUM",
  "SUMIF", "SUMIFS", "SUMPRODUCT", "TAN", "TRUNC",
];

export const STATISTICAL_FUNCTIONS = [
  "AVERAGE", "AVERAGEIF", "AVERAGEIFS", "COUNT", "COUNTA", "COUNTBLANK",
  "COUNTIF", "COUNTIFS", "LARGE", "MAX", "MAXIFS", "MEDIAN",
  "MIN", "MINIFS", "MODE.SNGL", "PERCENTILE.INC", "RANK.EQ",
  "SMALL", "STDEV.P", "STDEV.S", "VAR.P", "VAR.S",
];

export const TEXT_FUNCTIONS = [
  "CHAR", "CLEAN", "CODE", "CONCAT", "DOLLAR", "EXACT", "FIND",
  "FIXED", "LEFT", "LEN", "LOWER", "MID", "PROPER", "REPLACE",
  "REPT", "RIGHT", "SEARCH", "SUBSTITUTE", "TEXT", "TEXTJOIN",
  "TEXTSPLIT", "TRIM", "UPPER", "VALUE",
];

export const DATE_TIME_FUNCTIONS = [
  "DATE", "DATEVALUE", "DAY", "DAYS", "EDATE", "EOMONTH", "HOUR",
  "MINUTE", "MONTH", "NETWORKDAYS", "NOW", "SECOND", "TIME",
  "TODAY", "WEEKDAY", "WEEKNUM", "WORKDAY", "YEAR", "YEARFRAC",
];

export const ENGINEERING_FUNCTIONS = [
  "BIN2DEC", "BIN2HEX", "DEC2BIN", "DEC2HEX", "DELTA", "ERF",
  "GESTEP", "HEX2BIN", "HEX2DEC", "IMABS", "IMAGINARY", "IMREAL",
  "IMSUM", "IMSUB", "IMPRODUCT",
];

export const INFORMATION_FUNCTIONS = [
  "ERROR.TYPE", "ISBLANK", "ISERR", "ISERROR", "ISEVEN", "ISFORMULA",
  "ISLOGICAL", "ISNA", "ISNONTEXT", "ISNUMBER", "ISODD", "ISREF",
  "ISTEXT", "N", "NA", "SHEET", "SHEETS", "TYPE",
];

export const CUBE_FUNCTIONS = [
  "CUBEMEMBER", "CUBEMEMBERPROPERTY", "CUBERANKEDMEMBER",
  "CUBESET", "CUBESETCOUNT", "CUBEVALUE",
];

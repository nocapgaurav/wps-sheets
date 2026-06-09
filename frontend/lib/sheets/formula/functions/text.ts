import {
  FunctionDefinition,
  FormulaError,
  FormulaErrorType,
  FormulaMatrix,
  FormulaValue,
  RangeExpander,
  NodeEvaluator,
  ASTNodeType,
  createError,
  isFormulaError,
  isFormulaMatrix,
  toNumber,
} from '../types';
import type { ASTNode, CellValueGetter, RangeNode } from '../types';
import { columnLetterToIndex } from '../types';
import { excelSerialToDate } from './date-utils';

function toText(value: FormulaValue): string {
  if (value === null) return '';
  if (typeof value === 'boolean') return value ? 'TRUE' : 'FALSE';
  if (isFormulaError(value)) return value.type;
  return String(value);
}

function scalarText(value: FormulaValue): string | FormulaError {
  if (isFormulaError(value)) return value;
  return toText(value);
}

function toBoolean(value: FormulaValue): boolean | FormulaError {
  if (isFormulaError(value)) return value;
  if (typeof value === 'boolean') return value;
  if (typeof value === 'number') return value !== 0;
  if (value === null || value === '') return false;
  if (typeof value === 'string') {
    const normalized = value.trim().toUpperCase();
    if (normalized === 'TRUE') return true;
    if (normalized === 'FALSE') return false;
    const numeric = toNumber(value);
    if (!isFormulaError(numeric)) return numeric !== 0;
  }
  return createError(FormulaErrorType.VALUE, 'Cannot convert value to boolean');
}

function buildMatrix(
  node: ASTNode,
  evaluateNode: NodeEvaluator,
  getCellValue: CellValueGetter,
): FormulaValue[][] | FormulaError {
  if (node.type === ASTNodeType.RANGE) {
    const range = node as RangeNode;
    const startCol = Math.min(
      columnLetterToIndex(range.start.column),
      columnLetterToIndex(range.end.column),
    );
    const endCol = Math.max(
      columnLetterToIndex(range.start.column),
      columnLetterToIndex(range.end.column),
    );
    const startRow = Math.min(range.start.row, range.end.row);
    const endRow = Math.max(range.start.row, range.end.row);
    const matrix: FormulaValue[][] = [];
    for (let row = startRow - 1; row <= endRow - 1; row++) {
      const values: FormulaValue[] = [];
      for (let col = startCol; col <= endCol; col++) {
        values.push(getCellValue(row, col));
      }
      matrix.push(values);
    }
    return matrix;
  }

  const value = evaluateNode(node);
  if (isFormulaError(value)) return value;
  if (isFormulaMatrix(value)) return value.values;
  return [[value]];
}

function toMatrixResult(values: FormulaValue[][]): FormulaMatrix {
  return {
    kind: 'matrix',
    values,
    rows: values.length,
    cols: values[0]?.length ?? 0,
  };
}

function formatNumberForText(value: number, decimals = 2, useGrouping = true): string {
  return new Intl.NumberFormat('en-US', {
    minimumFractionDigits: Math.max(0, decimals),
    maximumFractionDigits: Math.max(0, decimals),
    useGrouping,
  }).format(value);
}

/** Month names for TEXT date formatting */
const TEXT_MONTHS_SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const TEXT_MONTHS_FULL = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const TEXT_DAYS_FULL = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const TEXT_DAYS_SHORT = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

/** Check if a format pattern is a date/time pattern */
function isDateTimePattern(fmt: string): boolean {
  const lower = fmt.toLowerCase();
  return /(?:^|[^\\])(y{2,4}|m{3,5}|d{1,4}|h{1,2}|s{1,2}|am\/pm)/i.test(lower) ||
    (lower.includes('m') && (lower.includes('d') || lower.includes('y') || lower.includes('h') || lower.includes(':')));
}

/** Format a date/time value using a TEXT format pattern */
function formatDateTimeForText(serial: number, pattern: string): string {
  const dateResult = excelSerialToDate(serial);
  if (isFormulaError(dateResult)) return '';
  const wholeDays = Math.floor(serial);
  const timeFraction = serial - wholeDays;
  const totalMs = Math.round(timeFraction * 24 * 60 * 60 * 1000);
  const hours = Math.floor(totalMs / (60 * 60 * 1000));
  const minutes = Math.floor((totalMs % (60 * 60 * 1000)) / (60 * 1000));
  const seconds = Math.floor((totalMs % (60 * 1000)) / 1000);

  const y = dateResult.getUTCFullYear();
  const m = dateResult.getUTCMonth(); // 0-based
  const d = dateResult.getUTCDate();
  const dayOfWeek = dateResult.getUTCDay();

  const isAMPM = /am\/pm/i.test(pattern);
  let h = hours;
  let ampm = '';
  if (isAMPM) {
    ampm = h >= 12 ? 'PM' : 'AM';
    h = h % 12 || 12;
  }

  // Buddhist calendar year (b token in Excel): Gregorian + 543
  const buddhistYear = y + 543;

  // Use placeholder approach to avoid token replacement conflicts.
  // First pass: identify all tokens and replace with placeholders,
  // then substitute placeholders with actual values.
  const tokens: { pattern: RegExp; value: string }[] = [];
  const ph = (idx: number) => `\x01${idx}\x01`;

  // Order: longest tokens first to prevent partial matches
  tokens.push({ pattern: /yyyy/gi, value: String(y) });
  tokens.push({ pattern: /yy/gi, value: String(y).slice(-2) });
  tokens.push({ pattern: /bb/gi, value: String(buddhistYear).slice(-2) });
  tokens.push({ pattern: /mmmm/gi, value: TEXT_MONTHS_FULL[m] });
  tokens.push({ pattern: /mmm/gi, value: TEXT_MONTHS_SHORT[m] });
  tokens.push({ pattern: /dddd/gi, value: TEXT_DAYS_FULL[dayOfWeek] });
  tokens.push({ pattern: /ddd/gi, value: TEXT_DAYS_SHORT[dayOfWeek] });
  tokens.push({ pattern: /dd/gi, value: String(d).padStart(2, '0') });
  tokens.push({ pattern: /hh/gi, value: String(h).padStart(2, '0') });
  tokens.push({ pattern: /ss/gi, value: String(seconds).padStart(2, '0') });
  tokens.push({ pattern: /AM\/PM/gi, value: ampm });
  // Single-letter tokens last
  tokens.push({ pattern: /b/gi, value: String(buddhistYear).slice(-2) });
  tokens.push({ pattern: /d/gi, value: String(d) });
  tokens.push({ pattern: /h/gi, value: String(h) });
  tokens.push({ pattern: /s/gi, value: String(seconds) });

  // Pre-classify each m/mm in the ORIGINAL pattern as month vs minutes
  // by checking local context (adjacent h/s/colon = minutes, else month)
  const monthPadded = String(m + 1).padStart(2, '0');
  const minutePadded = String(minutes).padStart(2, '0');
  const monthVal = String(m + 1);
  const minuteVal = String(minutes);

  const pLower = pattern.toLowerCase();
  // Build ordered list: for each m/mm occurrence, record if it's minute or month
  const mClassifications: boolean[] = []; // true = minute, false = month
  let scanIdx = 0;
  while (scanIdx < pLower.length) {
    if (pLower[scanIdx] === 'm') {
      const mRun = pLower.substring(scanIdx).match(/^m+/)?.[0].length ?? 1;
      if (mRun >= 3) { scanIdx += mRun; continue; } // mmm/mmmm handled by earlier tokens
      const before = pLower.substring(Math.max(0, scanIdx - 2), scanIdx);
      const after = pLower.substring(scanIdx + mRun, scanIdx + mRun + 2);
      const isMinute = /[h:]$/.test(before) || /^[:s]/.test(after);
      mClassifications.push(isMinute);
      scanIdx += mRun;
    } else {
      scanIdx++;
    }
  }

  // Replace all non-m tokens with placeholders
  let result = pattern;
  for (let i = 0; i < tokens.length; i++) {
    result = result.replace(tokens[i].pattern, ph(i));
  }

  // Now replace remaining m/mm in the MODIFIED string using regex,
  // consuming classifications in order (left to right)
  let mIdx = 0;
  result = result.replace(/mm?/gi, (match) => {
    const isMinute = mClassifications[mIdx++] ?? false;
    if (match.length === 2) {
      return isMinute ? minutePadded : monthPadded;
    }
    return isMinute ? minuteVal : monthVal;
  });

  // Substitute all placeholders with actual values
  for (let i = 0; i < tokens.length; i++) {
    result = result.replaceAll(ph(i), tokens[i].value);
  }

  return result;
}

function applyTextFormat(value: FormulaValue, formatText: string): string | FormulaError {
  if (isFormulaError(value)) return value;

  // Excel TEXT returns boolean as-is ("TRUE"/"FALSE"), does NOT convert to number
  if (typeof value === 'boolean') {
    return value ? 'TRUE' : 'FALSE';
  }

  const numeric = toNumber(value);
  if (!isFormulaError(numeric)) {
    // Scientific notation (e.g., "0.00E+00")
    if (formatText.includes('E+') || formatText.includes('E-')) {
      if (!isFinite(numeric)) return String(numeric);
      const mantissaMatch = formatText.match(/0\.(0+)E/i);
      const decimals = mantissaMatch ? mantissaMatch[1].length : 2;
      const jsExp = numeric.toExponential(decimals);
      const parts = jsExp.split('e');
      const mantissa = parts[0];
      const expSign = parts[1].charAt(0) === '-' ? '-' : '+';
      const expVal = Math.abs(parseInt(parts[1], 10));
      const expStr = expVal < 10 ? '0' + expVal : String(expVal);
      return `${mantissa}E${expSign}${expStr}`;
    }

    const hasPercent = formatText.includes('%');

    // Leading zero format (e.g., "0000" → pad with zeros)
    const leadingZeroMatch = formatText.match(/^(0+)$/);
    if (leadingZeroMatch && !hasPercent) {
      const width = leadingZeroMatch[1].length;
      const intVal = Math.floor(Math.abs(numeric));
      const padded = String(intVal).padStart(width, '0');
      return numeric < 0 ? `-${padded}` : padded;
    }

    // Check if format is a date/time pattern OR has no numeric placeholders.
    // Excel treats numeric values with non-numeric formats (e.g., "abc") as date
    // serials and interprets letters as date/time tokens (unrecognized = literal).
    const strippedForCheck = formatText.replace(/"[^"]*"/g, '');
    if (isDateTimePattern(formatText) || (!/[0#?]/.test(strippedForCheck) && !hasPercent)) {
      return formatDateTimeForText(numeric, formatText);
    }

    // Extract currency/literal prefix and suffix
    // Support any currency symbol (₹, $, €, £, ¥, etc.)
    let prefix = '';
    let suffix = '';
    let numPattern = formatText;

    // Extract quoted literal strings
    const literals: string[] = [];
    numPattern = numPattern.replace(/"([^"]*)"/g, (_match, content: string) => {
      literals.push(content);
      return `\x00LIT${literals.length - 1}\x00`;
    });

    // Extract leading currency symbols (any non-ASCII or known currency chars)
    const leadingCurrencyMatch = numPattern.match(/^([₹$€£¥₩₪₫₱₿]+)/);
    if (leadingCurrencyMatch) {
      prefix = leadingCurrencyMatch[1];
      numPattern = numPattern.slice(prefix.length);
    }

    // Extract trailing currency symbols
    const trailingCurrencyMatch = numPattern.match(/([₹$€£¥₩₪₫₱₿]+)$/);
    if (trailingCurrencyMatch) {
      suffix = trailingCurrencyMatch[1];
      numPattern = numPattern.slice(0, -suffix.length);
    }

    // The percent sign is re-rendered via percentSuffix below; strip it from
    // the working pattern so the numeric-placeholder replace doesn't leave a
    // second '%' (e.g. "0%" → "50%" + "%" = "50%%").
    if (hasPercent) numPattern = numPattern.replace(/%/g, '');

    const decimalMatch = numPattern.match(/\.([0#]+)/);
    const decimals = decimalMatch ? decimalMatch[1].length : 0;
    const useGrouping = numPattern.includes(',');
    const percentSuffix = hasPercent ? '%' : '';
    const scaled = hasPercent ? numeric * 100 : numeric;

    // Handle negative numbers with currency: minus goes before the currency symbol
    const isNegative = numeric < 0;
    const absFormatted = formatNumberForText(Math.abs(scaled), decimals, useGrouping);
    const sign = isNegative ? '-' : '';

    // Build result by replacing the numeric placeholder portion in numPattern
    // with the formatted number, preserving LIT tokens and currency symbols.
    // Replace all numeric placeholders (0, #, ?, comma, decimal) with the formatted number
    const numericPlaceholderRe = /[0#?,]+(?:\.[0#?]+)?/;
    let result: string;
    if (numericPlaceholderRe.test(numPattern)) {
      // Replace the first numeric placeholder group with the formatted value
      result = `${sign}${prefix}${numPattern.replace(numericPlaceholderRe, absFormatted)}${suffix}${percentSuffix}`;
    } else {
      result = `${sign}${prefix}${absFormatted}${suffix}${percentSuffix}`;
    }

    // Restore quoted literal strings
    result = result.replace(/\x00LIT(\d+)\x00/g, (_m, idx: string) => literals[parseInt(idx, 10)] ?? '');

    return result;
  }
  return toText(value);
}

function wildcardToRegex(pattern: string): string {
  let regex = '';
  let escaping = false;
  for (const char of pattern) {
    if (escaping) {
      regex += char.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      escaping = false;
      continue;
    }
    if (char === '~') {
      escaping = true;
    } else if (char === '*') {
      regex += '.*';
    } else if (char === '?') {
      regex += '.';
    } else {
      regex += char.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    }
  }
  return regex;
}

function thaiNumberToText(value: number): string {
  const digits = ['ศูนย์', 'หนึ่ง', 'สอง', 'สาม', 'สี่', 'ห้า', 'หก', 'เจ็ด', 'แปด', 'เก้า'];
  const positions = ['', 'สิบ', 'ร้อย', 'พัน', 'หมื่น', 'แสน'];

  const convertUnderMillion = (num: number): string => {
    if (num === 0) return '';
    const chars = String(num).split('').map(Number);
    let result = '';
    for (let i = 0; i < chars.length; i++) {
      const digit = chars[i];
      const pos = chars.length - i - 1;
      if (digit === 0) continue;
      if (pos === 0 && digit === 1 && chars.length > 1) {
        result += 'เอ็ด';
      } else if (pos === 1 && digit === 1) {
        result += 'สิบ';
      } else if (pos === 1 && digit === 2) {
        result += 'ยี่สิบ';
      } else {
        result += digits[digit] + positions[pos];
      }
    }
    return result;
  };

  if (value === 0) return digits[0];

  const parts: string[] = [];
  let remaining = value;
  while (remaining > 0) {
    const segment = remaining % 1_000_000;
    parts.unshift(convertUnderMillion(segment));
    remaining = Math.floor(remaining / 1_000_000);
  }

  return parts.reduce((acc, part, index) => {
    if (!part) return acc;
    return acc + part + (index < parts.length - 1 ? 'ล้าน' : '');
  }, '');
}

const LEN: FunctionDefinition = {
  name: 'LEN',
  minArgs: 1,
  maxArgs: 1,
  description: 'Returns the number of characters',
  calculate: (args) => {
    const text = scalarText(args[0]);
    if (isFormulaError(text)) return text;
    return text.length;
  },
};

const LEFT: FunctionDefinition = {
  name: 'LEFT',
  minArgs: 1,
  maxArgs: 2,
  description: 'Returns the leftmost characters',
  calculate: (args) => {
    const text = scalarText(args[0]);
    if (isFormulaError(text)) return text;
    const numChars = args.length > 1 ? toNumber(args[1]) : 1;
    if (isFormulaError(numChars)) return numChars;
    if (numChars < 0) return createError(FormulaErrorType.VALUE, 'num_chars must be non-negative');
    return text.slice(0, Math.floor(numChars));
  },
};

const RIGHT: FunctionDefinition = {
  name: 'RIGHT',
  minArgs: 1,
  maxArgs: 2,
  description: 'Returns the rightmost characters',
  calculate: (args) => {
    const text = scalarText(args[0]);
    if (isFormulaError(text)) return text;
    const numChars = args.length > 1 ? toNumber(args[1]) : 1;
    if (isFormulaError(numChars)) return numChars;
    if (numChars < 0) return createError(FormulaErrorType.VALUE, 'num_chars must be non-negative');
    return text.slice(Math.max(0, text.length - Math.floor(numChars)));
  },
};

const MID: FunctionDefinition = {
  name: 'MID',
  minArgs: 3,
  maxArgs: 3,
  description: 'Returns characters from the middle of text',
  calculate: (args) => {
    const text = scalarText(args[0]);
    if (isFormulaError(text)) return text;
    const start = toNumber(args[1]);
    const length = toNumber(args[2]);
    if (isFormulaError(start)) return start;
    if (isFormulaError(length)) return length;
    if (start < 1) return createError(FormulaErrorType.VALUE, 'start_num must be >= 1');
    if (length < 0) return createError(FormulaErrorType.VALUE, 'num_chars must be >= 0');
    const s = Math.floor(start) - 1;
    return text.substring(s, s + Math.floor(length));
  },
};

const TRIM: FunctionDefinition = {
  name: 'TRIM',
  minArgs: 1,
  maxArgs: 1,
  description: 'Removes extra spaces from text',
  calculate: (args) => {
    const text = scalarText(args[0]);
    if (isFormulaError(text)) return text;
    return text.trim().replace(/ {2,}/g, ' ');
  },
};

const UPPER: FunctionDefinition = {
  name: 'UPPER',
  minArgs: 1,
  maxArgs: 1,
  description: 'Converts text to uppercase',
  calculate: (args) => {
    const text = scalarText(args[0]);
    if (isFormulaError(text)) return text;
    return text.toUpperCase();
  },
};

const LOWER: FunctionDefinition = {
  name: 'LOWER',
  minArgs: 1,
  maxArgs: 1,
  description: 'Converts text to lowercase',
  calculate: (args) => {
    const text = scalarText(args[0]);
    if (isFormulaError(text)) return text;
    return text.toLowerCase();
  },
};

const CONCAT: FunctionDefinition = {
  name: 'CONCAT',
  minArgs: 1,
  maxArgs: Infinity,
  description: 'Joins text strings together',
  calculate: (args) => args.map(toText).join(''),
};

const CONCATENATE: FunctionDefinition = {
  name: 'CONCATENATE',
  minArgs: 1,
  maxArgs: Infinity,
  description: 'Joins several text strings into one text string',
  calculate: (args) => args.map(toText).join(''),
};

const EXACT: FunctionDefinition = {
  name: 'EXACT',
  minArgs: 2,
  maxArgs: 2,
  description: 'Checks whether two text values are identical',
  calculate: (args) => toText(args[0]) === toText(args[1]),
};

const FIND: FunctionDefinition = {
  name: 'FIND',
  minArgs: 2,
  maxArgs: 3,
  description: 'Finds one text value within another (case-sensitive)',
  calculate: (args) => {
    const findText = scalarText(args[0]);
    const withinText = scalarText(args[1]);
    if (isFormulaError(findText)) return findText;
    if (isFormulaError(withinText)) return withinText;
    const start = args.length > 2 ? toNumber(args[2]) : 1;
    if (isFormulaError(start)) return start;
    const startFloor = Math.floor(start);
    // Allow start_num up to len+1 (empty find_text can match at the end position)
    if (startFloor < 1 || startFloor > withinText.length + 1) return createError(FormulaErrorType.VALUE, 'start_num out of bounds');
    const shiftedText = withinText.substring(startFloor - 1);
    const index = shiftedText.indexOf(findText);
    return index >= 0 ? index + startFloor : createError(FormulaErrorType.VALUE, 'Text not found');
  },
};

const SEARCH: FunctionDefinition = {
  name: 'SEARCH',
  minArgs: 2,
  maxArgs: 3,
  description: 'Finds one text value within another (not case-sensitive)',
  calculate: (args) => {
    const findText = scalarText(args[0]);
    const withinText = scalarText(args[1]);
    if (isFormulaError(findText)) return findText;
    if (isFormulaError(withinText)) return withinText;
    const start = args.length > 2 ? toNumber(args[2]) : 1;
    if (isFormulaError(start)) return start;
    const startFloor = Math.floor(start);
    // Allow start_num up to len+1 (empty find_text can match at the end position)
    if (startFloor < 1 || startFloor > withinText.length + 1) return createError(FormulaErrorType.VALUE, 'start_num out of bounds');
    const regex = new RegExp(wildcardToRegex(findText), 'i');
    const slice = withinText.slice(startFloor - 1);
    const match = slice.match(regex);
    return match?.index !== undefined
      ? match.index + startFloor
      : createError(FormulaErrorType.VALUE, 'Text not found');
  },
};

const SUBSTITUTE: FunctionDefinition = {
  name: 'SUBSTITUTE',
  minArgs: 3,
  maxArgs: 4,
  description: 'Substitutes new text for old text in a text string',
  calculate: (args) => {
    const text = scalarText(args[0]);
    const oldText = scalarText(args[1]);
    const newText = scalarText(args[2]);
    if (isFormulaError(text)) return text;
    if (isFormulaError(oldText)) return oldText;
    if (isFormulaError(newText)) return newText;

    // Excel: an empty old_text matches nothing → original text unchanged.
    if (oldText === '') return text;

    if (args.length === 4) {
      const instance = toNumber(args[3]);
      if (isFormulaError(instance)) return instance;
      if (instance < 1) return createError(FormulaErrorType.VALUE, 'instance_num must be >= 1');
      let count = 0;
      return text.replace(new RegExp(oldText.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'g'), (match) => {
        count += 1;
        return count === Math.floor(instance) ? newText : match;
      });
    }

    return text.split(oldText).join(newText);
  },
};

const REPLACE: FunctionDefinition = {
  name: 'REPLACE',
  minArgs: 4,
  maxArgs: 4,
  description: 'Replaces part of a text string with a different text string',
  calculate: (args) => {
    const oldText = scalarText(args[0]);
    const start = toNumber(args[1]);
    const numChars = toNumber(args[2]);
    const newText = scalarText(args[3]);
    if (isFormulaError(oldText)) return oldText;
    if (isFormulaError(start)) return start;
    if (isFormulaError(numChars)) return numChars;
    if (isFormulaError(newText)) return newText;
    if (start < 1) return createError(FormulaErrorType.VALUE, 'start_num must be >= 1');
    if (numChars < 0) return createError(FormulaErrorType.VALUE, 'num_chars must be >= 0');
    const startIndex = Math.floor(start) - 1;
    return oldText.substring(0, startIndex) + newText + oldText.substring(startIndex + Math.floor(numChars));
  },
};

const PROPER: FunctionDefinition = {
  name: 'PROPER',
  minArgs: 1,
  maxArgs: 1,
  description: 'Capitalizes the first letter in each word',
  calculate: (args) => {
    const text = scalarText(args[0]);
    if (isFormulaError(text)) return text;
    return text.replace(/\p{L}+/gu, (word) => word.charAt(0).toUpperCase() + word.substring(1).toLowerCase());
  },
};

const REPT: FunctionDefinition = {
  name: 'REPT',
  minArgs: 2,
  maxArgs: 2,
  description: 'Repeats text a given number of times',
  calculate: (args) => {
    const text = scalarText(args[0]);
    const count = toNumber(args[1]);
    if (isFormulaError(text)) return text;
    if (isFormulaError(count)) return count;
    if (count < 0) return createError(FormulaErrorType.VALUE, 'number_times must be non-negative');
    return text.repeat(Math.floor(count));
  },
};

const VALUE_FN: FunctionDefinition = {
  name: 'VALUE',
  minArgs: 1,
  maxArgs: 1,
  description: 'Converts a text argument to a number',
  calculate: (args) => {
    const raw = args[0];
    // Excel VALUE only works on text - booleans return #VALUE!
    if (typeof raw === 'boolean') {
      return createError(FormulaErrorType.VALUE, 'Cannot convert boolean to number with VALUE');
    }
    // Numbers pass through
    if (typeof raw === 'number') return raw;
    if (raw === null) return 0;
    if (isFormulaError(raw)) return raw;
    if (typeof raw !== 'string') {
      return createError(FormulaErrorType.VALUE, 'Cannot convert to number');
    }
    const trimmed = raw.trim();
    if (trimmed === '') return createError(FormulaErrorType.VALUE, 'Cannot convert empty string to number');

    // Handle percentage strings like "50%" → 0.5
    if (trimmed.endsWith('%')) {
      const num = Number(trimmed.slice(0, -1).trim());
      if (!isNaN(num)) return num / 100;
    }

    // Strip currency symbols ($, ₹, €, £, ¥) and thousands commas
    const stripped = trimmed
      .replace(/^[₹$€£¥₩₪₫₱₿]+\s*/, '')  // Leading currency symbols
      .replace(/\s*[₹$€£¥₩₪₫₱₿]+$/, '')  // Trailing currency symbols
      .replace(/,/g, '');                    // Thousands separators

    const num = Number(stripped);
    if (!isNaN(num) && stripped !== '') return num;

    // Try standard toNumber as fallback (handles TRUE/FALSE strings)
    const numeric = toNumber(raw);
    return isFormulaError(numeric) ? createError(FormulaErrorType.VALUE, 'Cannot convert text to number') : numeric;
  },
};

const CHAR_FN: FunctionDefinition = {
  name: 'CHAR',
  minArgs: 1,
  maxArgs: 1,
  description: 'Returns the character specified by a number',
  calculate: (args) => {
    const code = toNumber(args[0]);
    if (isFormulaError(code)) return code;
    if (code < 1 || code > 255) return createError(FormulaErrorType.VALUE, 'Invalid character code');
    return String.fromCodePoint(Math.floor(code));
  },
};

const CODE_FN: FunctionDefinition = {
  name: 'CODE',
  minArgs: 1,
  maxArgs: 1,
  description: 'Returns a numeric code for the first character in a text string',
  calculate: (args) => {
    const text = scalarText(args[0]);
    if (isFormulaError(text)) return text;
    return text.length > 0 ? text.codePointAt(0) ?? createError(FormulaErrorType.VALUE) : createError(FormulaErrorType.VALUE);
  },
};

const CLEAN_FN: FunctionDefinition = {
  name: 'CLEAN',
  minArgs: 1,
  maxArgs: 1,
  description: 'Removes nonprintable characters from text',
  calculate: (args) => {
    const text = scalarText(args[0]);
    if (isFormulaError(text)) return text;
    return text.replace(/[\x00-\x1F]/g, '');
  },
};

const DOLLAR_FN: FunctionDefinition = {
  name: 'DOLLAR',
  minArgs: 1,
  maxArgs: 2,
  description: 'Converts a number to text using currency format',
  calculate: (args) => {
    const value = toNumber(args[0]);
    if (isFormulaError(value)) return value;
    const decimals = args.length > 1 ? toNumber(args[1]) : 2;
    if (isFormulaError(decimals)) return decimals;
    const d = Math.floor(decimals);
    // Excel wraps negative values in parentheses: DOLLAR(-9.5, 0) → "($10)"
    if (value < 0) {
      return `($${formatNumberForText(-value, d, true)})`;
    }
    return `$${formatNumberForText(value, d, true)}`;
  },
};

const FIXED_FN: FunctionDefinition = {
  name: 'FIXED',
  minArgs: 1,
  maxArgs: 3,
  description: 'Rounds a number and formats it as text',
  calculate: (args) => {
    const value = toNumber(args[0]);
    if (isFormulaError(value)) return value;
    const decimals = args.length > 1 ? toNumber(args[1]) : 2;
    if (isFormulaError(decimals)) return decimals;
    const noCommas = args.length > 2 ? toBoolean(args[2]) : false;
    if (isFormulaError(noCommas)) return noCommas;
    return formatNumberForText(value, Math.floor(decimals), !noCommas);
  },
};

const NUMBERVALUE_FN: FunctionDefinition = {
  name: 'NUMBERVALUE',
  minArgs: 1,
  maxArgs: 3,
  description: 'Converts text to number in a locale-independent way',
  calculate: (args) => {
    const text = scalarText(args[0]);
    if (isFormulaError(text)) return text;
    const decimalSeparator = args.length > 1 ? toText(args[1]) : '.';
    const groupSeparator = args.length > 2 ? toText(args[2]) : ',';
    let cleaned = text
      .split(groupSeparator).join('')
      .split(decimalSeparator).join('.');
    // Handle percentage suffix: "50%" → 0.5
    let percentCount = 0;
    while (cleaned.trim().endsWith('%')) {
      cleaned = cleaned.trim().slice(0, -1);
      percentCount += 1;
    }
    const numeric = Number(cleaned.trim());
    if (!Number.isFinite(numeric)) {
      return createError(FormulaErrorType.VALUE, 'Cannot convert text to number');
    }
    return numeric / Math.pow(100, percentCount);
  },
};

const T_FN: FunctionDefinition = {
  name: 'T',
  minArgs: 1,
  maxArgs: 1,
  description: 'Returns text referred to by value',
  calculate: (args) => (typeof args[0] === 'string' ? args[0] : ''),
};

const TEXT_FN: FunctionDefinition = {
  name: 'TEXT',
  minArgs: 2,
  maxArgs: 2,
  description: 'Formats a number and converts it to text',
  calculate: (args) => {
    const formatText = scalarText(args[1]);
    if (isFormulaError(formatText)) return formatText;
    return applyTextFormat(args[0], formatText);
  },
};

const TEXTJOIN_FN: FunctionDefinition = {
  name: 'TEXTJOIN',
  minArgs: 3,
  maxArgs: Infinity,
  description: 'Combines text from multiple ranges or strings',
  calculate: (args) => {
    const delimiter = toText(args[0]);
    const ignoreEmpty = toBoolean(args[1]);
    if (isFormulaError(ignoreEmpty)) return ignoreEmpty;
    const parts = args.slice(2)
      .filter((value) => !(ignoreEmpty && (value === null || value === '')))
      .map(toText);
    return parts.join(delimiter);
  },
};

const TEXTAFTER_FN: FunctionDefinition = {
  name: 'TEXTAFTER',
  minArgs: 2,
  maxArgs: 6,
  description: 'Returns text that occurs after a given delimiter',
  calculate: (args) => {
    const text = scalarText(args[0]);
    const delimiter = scalarText(args[1]);
    if (isFormulaError(text)) return text;
    if (isFormulaError(delimiter)) return delimiter;
    const instance = args.length > 2 ? toNumber(args[2]) : 1;
    if (isFormulaError(instance)) return instance;
    const matchMode = args.length > 3 ? toNumber(args[3]) : 0;
    if (isFormulaError(matchMode)) return matchMode;
    const matchEnd = args.length > 4 ? toBoolean(args[4]) : false;
    if (isFormulaError(matchEnd)) return matchEnd;
    const ifNotFound = args.length > 5 ? args[5] : createError(FormulaErrorType.NA);

    const source = matchMode === 1 ? text.toLowerCase() : text;
    const needle = matchMode === 1 ? delimiter.toLowerCase() : delimiter;
    if (matchEnd) {
      const suffix = source.endsWith(needle) ? text.slice(text.length) : null;
      if (suffix !== null) return suffix;
    }

    if (instance >= 0) {
      let fromIndex = 0;
      let foundIndex = -1;
      for (let i = 0; i < Math.floor(instance); i++) {
        foundIndex = source.indexOf(needle, fromIndex);
        if (foundIndex < 0) return ifNotFound;
        fromIndex = foundIndex + needle.length;
      }
      return text.slice(foundIndex + needle.length);
    }

    let fromIndex = source.length;
    let foundIndex = -1;
    for (let i = 0; i < Math.abs(Math.floor(instance)); i++) {
      foundIndex = source.lastIndexOf(needle, fromIndex - 1);
      if (foundIndex < 0) return ifNotFound;
      fromIndex = foundIndex;
    }
    return text.slice(foundIndex + needle.length);
  },
};

const TEXTBEFORE_FN: FunctionDefinition = {
  name: 'TEXTBEFORE',
  minArgs: 2,
  maxArgs: 6,
  description: 'Returns text that occurs before a given delimiter',
  calculate: (args) => {
    const text = scalarText(args[0]);
    const delimiter = scalarText(args[1]);
    if (isFormulaError(text)) return text;
    if (isFormulaError(delimiter)) return delimiter;
    const instance = args.length > 2 ? toNumber(args[2]) : 1;
    if (isFormulaError(instance)) return instance;
    const matchMode = args.length > 3 ? toNumber(args[3]) : 0;
    if (isFormulaError(matchMode)) return matchMode;
    const matchEnd = args.length > 4 ? toBoolean(args[4]) : false;
    if (isFormulaError(matchEnd)) return matchEnd;
    const ifNotFound = args.length > 5 ? args[5] : createError(FormulaErrorType.NA);

    const source = matchMode === 1 ? text.toLowerCase() : text;
    const needle = matchMode === 1 ? delimiter.toLowerCase() : delimiter;
    if (matchEnd) {
      const prefix = source.endsWith(needle) ? text : null;
      if (prefix !== null) return text.slice(0, text.length - delimiter.length);
    }

    if (instance >= 0) {
      let fromIndex = 0;
      let foundIndex = -1;
      for (let i = 0; i < Math.floor(instance); i++) {
        foundIndex = source.indexOf(needle, fromIndex);
        if (foundIndex < 0) return ifNotFound;
        fromIndex = foundIndex + needle.length;
      }
      return text.slice(0, foundIndex);
    }

    let fromIndex = source.length;
    let foundIndex = -1;
    for (let i = 0; i < Math.abs(Math.floor(instance)); i++) {
      foundIndex = source.lastIndexOf(needle, fromIndex - 1);
      if (foundIndex < 0) return ifNotFound;
      fromIndex = foundIndex;
    }
    return text.slice(0, foundIndex);
  },
};

const TEXTSPLIT_FN: FunctionDefinition = {
  name: 'TEXTSPLIT',
  minArgs: 2,
  maxArgs: 6,
  description: 'Splits text strings by row and column delimiters',
  calculate: (args) => {
    const text = scalarText(args[0]);
    const colDelimiter = scalarText(args[1]);
    if (isFormulaError(text)) return text;
    if (isFormulaError(colDelimiter)) return colDelimiter;
    const rowDelimiter = args.length > 2 && args[2] !== null ? toText(args[2]) : null;
    const ignoreEmpty = args.length > 3 ? toBoolean(args[3]) : false;
    if (isFormulaError(ignoreEmpty)) return ignoreEmpty;
    const padWith = args.length > 5 ? args[5] : createError(FormulaErrorType.NA);

    const rowParts = rowDelimiter ? text.split(rowDelimiter) : [text];
    const matrix = rowParts.map((rowText) => rowText.split(colDelimiter));
    const normalizedRows = ignoreEmpty
      ? matrix.map((row) => row.filter((item) => item !== ''))
      : matrix;
    const maxCols = Math.max(...normalizedRows.map((row) => row.length), 0);
    const values = normalizedRows.map((row) => {
      const padded = row.slice();
      while (padded.length < maxCols) {
        padded.push(padWith as FormulaValue as string);
      }
      return padded as FormulaValue[];
    });
    return toMatrixResult(values);
  },
};

const ARRAYTOTEXT_FN: FunctionDefinition = {
  name: 'ARRAYTOTEXT',
  minArgs: 1,
  maxArgs: 2,
  description: 'Returns a text representation of an array',
  calculate: () => createError(FormulaErrorType.VALUE, 'ARRAYTOTEXT requires expression-aware evaluation'),
  calculateWithRanges: (
    args: ASTNode[],
    _expandRange: RangeExpander,
    evaluateNode: NodeEvaluator,
    getCellValue: CellValueGetter,
  ) => {
    const matrix = buildMatrix(args[0], evaluateNode, getCellValue);
    if (isFormulaError(matrix)) return matrix;
    const format = args.length > 1 ? evaluateNode(args[1]) : 0;
    if (isFormulaError(format) || isFormulaMatrix(format)) return format;
    const strict = toNumber(format);
    const render = (value: FormulaValue) => {
      if (typeof value === 'string') {
        return strict === 1 ? `"${value}"` : value;
      }
      return toText(value);
    };
    if (strict === 0) {
      // Format 0: flat comma+space separated list of all values
      return matrix.map((row) => row.map(render).join(', ')).join(', ');
    }
    // Format 1: strict array notation with braces, commas for columns, semicolons for rows
    return `{${matrix.map((row) => row.map(render).join(',')).join(';')}}`;
  },
};

const VALUETOTEXT_FN: FunctionDefinition = {
  name: 'VALUETOTEXT',
  minArgs: 1,
  maxArgs: 2,
  description: 'Returns text from any specified value',
  calculate: (args) => {
    const format = args.length > 1 ? toNumber(args[1]) : 0;
    if (isFormulaError(format)) return format;
    const value = args[0];
    if (isFormulaError(value)) return value.type;
    if (typeof value === 'string' && format === 1) return `"${value}"`;
    return toText(value);
  },
};

const REGEXEXTRACT_FN: FunctionDefinition = {
  name: 'REGEXEXTRACT',
  minArgs: 2,
  maxArgs: 4,
  description: 'Extracts matching substrings using a regular expression',
  calculate: (args) => {
    const text = scalarText(args[0]);
    const pattern = scalarText(args[1]);
    if (isFormulaError(text)) return text;
    if (isFormulaError(pattern)) return pattern;
    const returnMode = args.length > 2 ? toNumber(args[2]) : 0;
    if (isFormulaError(returnMode)) return returnMode;
    const caseSensitivity = args.length > 3 ? toNumber(args[3]) : 0;
    if (isFormulaError(caseSensitivity)) return caseSensitivity;
    const regex = new RegExp(pattern, caseSensitivity === 1 ? '' : 'i');
    const match = text.match(regex);
    if (!match) return createError(FormulaErrorType.NA, 'No regex match found');
    return returnMode === 1 ? (match[1] ?? match[0]) : match[0];
  },
};

const REGEXREPLACE_FN: FunctionDefinition = {
  name: 'REGEXREPLACE',
  minArgs: 3,
  maxArgs: 5,
  description: 'Replaces text using a regular expression',
  calculate: (args) => {
    const text = scalarText(args[0]);
    const pattern = scalarText(args[1]);
    const replacement = scalarText(args[2]);
    if (isFormulaError(text)) return text;
    if (isFormulaError(pattern)) return pattern;
    if (isFormulaError(replacement)) return replacement;
    const occurrence = args.length > 3 ? toNumber(args[3]) : 0;
    if (isFormulaError(occurrence)) return occurrence;
    const caseSensitivity = args.length > 4 ? toNumber(args[4]) : 0;
    if (isFormulaError(caseSensitivity)) return caseSensitivity;
    const flags = caseSensitivity === 1 ? 'g' : 'gi';
    const regex = new RegExp(pattern, flags);
    if (occurrence === 0) return text.replace(regex, replacement);
    let count = 0;
    return text.replace(regex, (match) => {
      count += 1;
      return count === Math.floor(occurrence) ? replacement : match;
    });
  },
};

const REGEXTEST_FN: FunctionDefinition = {
  name: 'REGEXTEST',
  minArgs: 2,
  maxArgs: 3,
  description: 'Tests whether text matches a regular expression',
  calculate: (args) => {
    const text = scalarText(args[0]);
    const pattern = scalarText(args[1]);
    if (isFormulaError(text)) return text;
    if (isFormulaError(pattern)) return pattern;
    const caseSensitivity = args.length > 2 ? toNumber(args[2]) : 0;
    if (isFormulaError(caseSensitivity)) return caseSensitivity;
    // Default (0) is case-sensitive; caseSensitivity=1 means case-insensitive
    const regex = new RegExp(pattern, caseSensitivity === 1 ? 'i' : '');
    return regex.test(text);
  },
};

const UNICHAR_FN: FunctionDefinition = {
  name: 'UNICHAR',
  minArgs: 1,
  maxArgs: 1,
  description: 'Returns the Unicode character referenced by the given value',
  calculate: (args) => {
    const code = toNumber(args[0]);
    if (isFormulaError(code)) return code;
    if (code < 1 || code > 1114111) return createError(FormulaErrorType.VALUE, 'Invalid Unicode code point');
    return String.fromCodePoint(Math.floor(code));
  },
};

const UNICODE_FN: FunctionDefinition = {
  name: 'UNICODE',
  minArgs: 1,
  maxArgs: 1,
  description: 'Returns the number corresponding to the first character of the text',
  calculate: (args) => {
    const text = scalarText(args[0]);
    if (isFormulaError(text)) return text;
    return text.codePointAt(0) ?? createError(FormulaErrorType.VALUE, 'Text is empty');
  },
};

const TRANSLATE_FN: FunctionDefinition = {
  name: 'TRANSLATE',
  minArgs: 3,
  maxArgs: 3,
  description: 'Replaces characters in text using a one-to-one mapping',
  calculate: (args) => {
    const text = scalarText(args[0]);
    const oldText = scalarText(args[1]);
    const newText = scalarText(args[2]);
    if (isFormulaError(text)) return text;
    if (isFormulaError(oldText)) return oldText;
    if (isFormulaError(newText)) return newText;
    const map = new Map<string, string>();
    for (let i = 0; i < oldText.length; i++) {
      map.set(oldText[i], newText[i] ?? '');
    }
    return [...text].map((char) => map.get(char) ?? char).join('');
  },
};

const DETECTLANGUAGE_FN: FunctionDefinition = {
  name: 'DETECTLANGUAGE',
  minArgs: 1,
  maxArgs: 1,
  description: 'Returns a heuristic language code for the supplied text',
  calculate: (args) => {
    const text = scalarText(args[0]);
    if (isFormulaError(text)) return text;
    if (/[\u0E00-\u0E7F]/.test(text)) return 'th';
    if (/[\u0900-\u097F]/.test(text)) return 'hi';
    if (/[A-Za-z]/.test(text)) return 'en';
    return 'unknown';
  },
};

const BAHTTEXT_FN: FunctionDefinition = {
  name: 'BAHTTEXT',
  minArgs: 1,
  maxArgs: 1,
  description: 'Converts a number to Thai text and adds a suffix of Baht',
  calculate: (args) => {
    const value = toNumber(args[0]);
    if (isFormulaError(value)) return value;
    const rounded = Math.round(value * 100) / 100;
    const baht = Math.floor(rounded);
    const satang = Math.round((rounded - baht) * 100);
    const bahtText = `${thaiNumberToText(baht)}บาท`;
    if (satang === 0) return `${bahtText}ถ้วน`;
    return `${bahtText}${thaiNumberToText(satang)}สตางค์`;
  },
};


const REPLACE_SET: FunctionDefinition = {
  name: 'REPLACE',
  minArgs: 4,
  maxArgs: 4,
  description: 'Replaces part of a text string with a different text string',
  calculate: REPLACE.calculate,
};

const TEXTAFTER_SET = TEXTAFTER_FN;
const TEXTBEFORE_SET = TEXTBEFORE_FN;

export const textFunctions: FunctionDefinition[] = [
  ARRAYTOTEXT_FN,
  BAHTTEXT_FN,
  CHAR_FN,
  CLEAN_FN,
  CODE_FN,
  CONCAT,
  CONCATENATE,
  DETECTLANGUAGE_FN,
  DOLLAR_FN,
  EXACT,
  FIND,
  FIXED_FN,
  LEFT,
  LEN,
  LOWER,
  MID,
  NUMBERVALUE_FN,
  PROPER,
  REGEXEXTRACT_FN,
  REGEXREPLACE_FN,
  REGEXTEST_FN,
  REPLACE_SET,
  REPT,
  RIGHT,
  SEARCH,
  SUBSTITUTE,
  T_FN,
  TEXT_FN,
  TEXTAFTER_SET,
  TEXTBEFORE_SET,
  TEXTJOIN_FN,
  TEXTSPLIT_FN,
  TRANSLATE_FN,
  TRIM,
  UNICHAR_FN,
  UNICODE_FN,
  UPPER,
  VALUE_FN,
  VALUETOTEXT_FN,
];

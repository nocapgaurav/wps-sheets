/**
 * Statistical Functions
 * AVERAGEA, AVERAGEIF, AVERAGEIFS, DAVERAGE, MINA, MINIFS, DMIN, MAXA, MAXIFS, DMAX
 */

import {
  FunctionDefinition,
  FormulaValue,
  FormulaErrorType,
  ASTNodeType,
  isFormulaError,
  createError,
  toNumber,
} from '../types';
import type { ASTNode, RangeExpander, NodeEvaluator } from '../types';
import { coerceCubeSet } from './cubeHelpers';
import { makeDatabaseFunctions } from './stat-database';

// ============================================
// Criteria parser (shared with math.ts — inlined to avoid circular deps)
// ============================================

function wildcardToRegExpStat(pattern: string): RegExp {
  let regStr = '';
  for (let i = 0; i < pattern.length; i++) {
    const c = pattern[i];
    if (c === '~' && i + 1 < pattern.length) {
      regStr += pattern[i + 1].replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      i++;
    } else if (c === '*') {
      regStr += '.*';
    } else if (c === '?') {
      regStr += '.';
    } else {
      regStr += c.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    }
  }
  return new RegExp(`^${regStr}$`, 'i');
}

function hasWildcardStat(pattern: string): boolean {
  for (let i = 0; i < pattern.length; i++) {
    if (pattern[i] === '~') { i++; continue; }
    if (pattern[i] === '*' || pattern[i] === '?') return true;
  }
  return false;
}

const ERROR_CODE_SET: Set<string> = new Set(Object.values(FormulaErrorType));

function parseCriteria(criteria: FormulaValue): (value: FormulaValue) => boolean {
  if (typeof criteria === 'number') {
    return (v) => {
      const n = toNumber(v);
      return !isFormulaError(n) && n === criteria;
    };
  }
  if (typeof criteria === 'boolean') {
    return (v) => v === criteria;
  }
  // FormulaError criteria passed directly (e.g. from a cell containing an error)
  if (isFormulaError(criteria)) {
    return (v) => isFormulaError(v) && v.type === criteria.type;
  }
  if (typeof criteria !== 'string') {
    return () => false;
  }

  let op = '';
  let rest = criteria;
  if (criteria.startsWith('>=')) { op = '>='; rest = criteria.slice(2); }
  else if (criteria.startsWith('<=')) { op = '<='; rest = criteria.slice(2); }
  else if (criteria.startsWith('<>')) { op = '<>'; rest = criteria.slice(2); }
  else if (criteria.startsWith('>')) { op = '>'; rest = criteria.slice(1); }
  else if (criteria.startsWith('<')) { op = '<'; rest = criteria.slice(1); }
  else if (criteria.startsWith('=')) { op = '='; rest = criteria.slice(1); }

  // Number() (not parseFloat) so strings like "0-30" don't get misread as numeric.
  const numericTarget = Number(rest);
  const isNumericTarget = !isNaN(numericTarget) && rest.trim() !== '';

  // Check if the rest (after operator) is an error code like "#DIV/0!"
  const restUpper = rest.toUpperCase().trim();
  const isErrorTarget = ERROR_CODE_SET.has(restUpper as FormulaErrorType);

  // Wildcards apply to equality-style criteria: '', '=', and negated '<>'
  // (Excel honors '*'/'?' for all three, not just bare criteria).
  if ((op === '' || op === '=' || op === '<>') && !isErrorTarget && hasWildcardStat(rest)) {
    const regexp = wildcardToRegExpStat(rest);
    const negate = op === '<>';
    return (v) => {
      if (isFormulaError(v)) return false;
      const matched = v !== null && v !== '' && regexp.test(String(v));
      return negate ? !matched : matched;
    };
  }

  if (op === '' || op === '=') {
    // Error code matching: criteria like "#DIV/0!" or "=#N/A"
    if (isErrorTarget) {
      return (v) => isFormulaError(v) && v.type === restUpper;
    }
    if (isNumericTarget) {
      return (v) => {
        const n = toNumber(v);
        return !isFormulaError(n) && n === numericTarget;
      };
    }
    const target = rest.toLowerCase();
    return (v) => {
      if (v === null || v === '') return target === '';
      if (isFormulaError(v)) return v.type.toLowerCase() === target;
      return String(v).toLowerCase() === target;
    };
  }

  if (!isNumericTarget) {
    const target = rest.toLowerCase();
    return (v) => {
      const s = v === null ? '' : String(v).toLowerCase();
      switch (op) {
        case '>': return s > target;
        case '<': return s < target;
        case '>=': return s >= target;
        case '<=': return s <= target;
        case '<>': return s !== target;
        default: return false;
      }
    };
  }

  return (v) => {
    const n = toNumber(v);
    if (isFormulaError(n)) {
      // A non-numeric cell can never equal a number, so only "<>" is satisfied
      // (Excel counts text cells for "<>5"); ordering ops exclude text.
      return op === '<>';
    }
    switch (op) {
      case '>': return n > numericTarget;
      case '<': return n < numericTarget;
      case '>=': return n >= numericTarget;
      case '<=': return n <= numericTarget;
      case '<>': return n !== numericTarget;
      default: return false;
    }
  };
}

// ============================================
// AVERAGEA - Average including text (as 0) and booleans (TRUE=1, FALSE=0)
// ============================================

const AVERAGEA: FunctionDefinition = {
  name: 'AVERAGEA',
  minArgs: 1,
  maxArgs: Infinity,
  description: 'Returns the average of its arguments, including numbers, text, and logicals',
  calculate: (args: FormulaValue[]): FormulaValue => {
    let sum = 0;
    let count = 0;

    for (const arg of args) {
      if (isFormulaError(arg)) continue;
      if (arg === null) continue; // skip empty cells
      if (typeof arg === 'boolean') {
        sum += arg ? 1 : 0;
        count++;
      } else if (typeof arg === 'string') {
        // Text values count as 0
        if (arg !== '') {
          count++;
          const num = parseFloat(arg);
          if (!isNaN(num)) sum += num;
          // non-numeric text counts as 0 but IS counted
        }
      } else if (typeof arg === 'number') {
        sum += arg;
        count++;
      }
    }

    if (count === 0) {
      return createError(FormulaErrorType.DIV_ZERO, 'No values to average');
    }
    return sum / count;
  },
};

// ============================================
// MINA - Minimum including text (as 0) and booleans (TRUE=1, FALSE=0)
// ============================================

const MINA: FunctionDefinition = {
  name: 'MINA',
  minArgs: 1,
  maxArgs: Infinity,
  description: 'Returns the smallest value in a list of arguments, including numbers, text, and logicals',
  calculate: (args: FormulaValue[]): FormulaValue => {
    let min: number | null = null;

    for (const arg of args) {
      if (isFormulaError(arg)) continue;
      if (arg === null || arg === '') continue;

      let candidate: number;
      if (typeof arg === 'boolean') {
        candidate = arg ? 1 : 0;
      } else if (typeof arg === 'string') {
        const parsed = parseFloat(arg);
        candidate = isNaN(parsed) ? 0 : parsed;
      } else if (typeof arg === 'number') {
        candidate = arg;
      } else {
        continue;
      }

      if (min === null || candidate < min) {
        min = candidate;
      }
    }

    return min === null ? 0 : min;
  },
};

// ============================================
// MAXA - Maximum including text (as 0) and booleans (TRUE=1, FALSE=0)
// ============================================

const MAXA: FunctionDefinition = {
  name: 'MAXA',
  minArgs: 1,
  maxArgs: Infinity,
  description: 'Returns the largest value in a list of arguments, including numbers, text, and logicals',
  calculate: (args: FormulaValue[]): FormulaValue => {
    let max: number | null = null;

    for (const arg of args) {
      if (isFormulaError(arg)) continue;
      if (arg === null || arg === '') continue;

      let candidate: number;
      if (typeof arg === 'boolean') {
        candidate = arg ? 1 : 0;
      } else if (typeof arg === 'string') {
        const parsed = parseFloat(arg);
        candidate = isNaN(parsed) ? 0 : parsed;
      } else if (typeof arg === 'number') {
        candidate = arg;
      } else {
        continue;
      }

      if (max === null || candidate > max) {
        max = candidate;
      }
    }

    return max === null ? 0 : max;
  },
};

// ============================================
// AVERAGEIF - Average cells matching a criterion
// ============================================

const AVERAGEIF: FunctionDefinition = {
  name: 'AVERAGEIF',
  minArgs: 2,
  maxArgs: 3,
  description: 'Returns the average of cells that meet a criterion',
  calculate: () => createError(FormulaErrorType.VALUE),
  calculateWithRanges: (
    args: ASTNode[],
    expandRange: RangeExpander,
    evaluateNode: NodeEvaluator,
  ): FormulaValue => {
    const rangeArg = args[0];
    const rangeValues = (rangeArg.type === ASTNodeType.RANGE || rangeArg.type === ASTNodeType.ARRAY_LITERAL)
      ? expandRange(rangeArg) : [evaluateNode(rangeArg)];
    if (isFormulaError(rangeValues)) return rangeValues;

    const criteriaVal = evaluateNode(args[1]);
    const test = parseCriteria(criteriaVal);

    let avgValues: FormulaValue[] | import('../types').FormulaError;
    if (args.length >= 3) {
      const avgArg = args[2];
      avgValues = avgArg.type === ASTNodeType.RANGE
        ? expandRange(avgArg) : [evaluateNode(avgArg)];
    } else {
      avgValues = rangeValues;
    }
    if (isFormulaError(avgValues)) return avgValues;

    let sum = 0;
    let count = 0;
    const len = Math.min(rangeValues.length, avgValues.length);
    for (let i = 0; i < len; i++) {
      // Propagate errors in criteria range cells
      if (isFormulaError(rangeValues[i])) return rangeValues[i] as import('../types').FormulaError;
      if (test(rangeValues[i])) {
        const val = avgValues[i];
        // Propagate errors from matching avg range cells
        if (isFormulaError(val)) return val;
        // Excel AVERAGEIF ignores booleans and non-numeric text in the average range
        if (typeof val === 'boolean' || val === null || val === '') continue;
        if (typeof val === 'string') {
          const parsed = parseFloat(val);
          if (isNaN(parsed)) continue;
          sum += parsed;
          count++;
        } else if (typeof val === 'number') {
          sum += val;
          count++;
        }
      }
    }

    if (count === 0) {
      return createError(FormulaErrorType.DIV_ZERO, 'No cells match the criteria');
    }
    return sum / count;
  },
};

// ============================================
// AVERAGEIFS - Average cells matching multiple criteria
// ============================================

const AVERAGEIFS: FunctionDefinition = {
  name: 'AVERAGEIFS',
  minArgs: 3,
  maxArgs: Infinity,
  description: 'Returns the average of cells that meet multiple criteria',
  calculate: () => createError(FormulaErrorType.VALUE),
  calculateWithRanges: (
    args: ASTNode[],
    expandRange: RangeExpander,
    evaluateNode: NodeEvaluator,
  ): FormulaValue => {
    if ((args.length - 1) % 2 !== 0) {
      return createError(FormulaErrorType.VALUE, 'AVERAGEIFS requires pairs of criteria_range and criteria');
    }

    const avgArg = args[0];
    const avgValues = avgArg.type === ASTNodeType.RANGE
      ? expandRange(avgArg) : [evaluateNode(avgArg)];
    if (isFormulaError(avgValues)) return avgValues;

    const criteriaCount = (args.length - 1) / 2;
    const criteriaRanges: FormulaValue[][] = [];
    const criteriaTests: ((value: FormulaValue) => boolean)[] = [];

    for (let c = 0; c < criteriaCount; c++) {
      const rangeArg = args[1 + c * 2];
      const rangeVals = rangeArg.type === ASTNodeType.RANGE
        ? expandRange(rangeArg) : [evaluateNode(rangeArg)];
      if (isFormulaError(rangeVals)) return rangeVals;
      criteriaRanges.push(rangeVals);

      const criteriaVal = evaluateNode(args[2 + c * 2]);
      criteriaTests.push(parseCriteria(criteriaVal));
    }

    let sum = 0;
    let count = 0;
    for (let i = 0; i < avgValues.length; i++) {
      let allMatch = true;
      for (let c = 0; c < criteriaCount; c++) {
        const critVal = criteriaRanges[c][i];
        // Propagate errors in criteria range cells
        if (critVal !== undefined && isFormulaError(critVal)) return critVal;
        if (i >= criteriaRanges[c].length || !criteriaTests[c](critVal)) {
          allMatch = false;
          break;
        }
      }
      if (allMatch) {
        const val = avgValues[i];
        // Propagate errors from matching avg range cells
        if (isFormulaError(val)) return val;
        // Excel AVERAGEIFS ignores booleans and non-numeric text in the average range
        if (typeof val === 'boolean' || val === null || val === '') continue;
        if (typeof val === 'string') {
          const parsed = parseFloat(val);
          if (isNaN(parsed)) continue;
          sum += parsed;
          count++;
        } else if (typeof val === 'number') {
          sum += val;
          count++;
        }
      }
    }

    if (count === 0) {
      return createError(FormulaErrorType.DIV_ZERO, 'No cells match the criteria');
    }
    return sum / count;
  },
};

// ============================================
// MINIFS - Minimum cells matching multiple criteria
// ============================================

const MINIFS: FunctionDefinition = {
  name: 'MINIFS',
  minArgs: 3,
  maxArgs: Infinity,
  description: 'Returns the minimum value of cells that meet multiple criteria',
  calculate: () => createError(FormulaErrorType.VALUE),
  calculateWithRanges: (
    args: ASTNode[],
    expandRange: RangeExpander,
    evaluateNode: NodeEvaluator,
  ): FormulaValue => {
    if ((args.length - 1) % 2 !== 0) {
      return createError(FormulaErrorType.VALUE, 'MINIFS requires pairs of criteria_range and criteria');
    }

    const minArg = args[0];
    const minValues = minArg.type === ASTNodeType.RANGE
      ? expandRange(minArg) : [evaluateNode(minArg)];
    if (isFormulaError(minValues)) return minValues;

    const criteriaCount = (args.length - 1) / 2;
    const criteriaRanges: FormulaValue[][] = [];
    const criteriaTests: ((value: FormulaValue) => boolean)[] = [];

    for (let c = 0; c < criteriaCount; c++) {
      const rangeArg = args[1 + c * 2];
      const rangeVals = rangeArg.type === ASTNodeType.RANGE
        ? expandRange(rangeArg) : [evaluateNode(rangeArg)];
      if (isFormulaError(rangeVals)) return rangeVals;
      criteriaRanges.push(rangeVals);

      const criteriaVal = evaluateNode(args[2 + c * 2]);
      criteriaTests.push(parseCriteria(criteriaVal));
    }

    let min: number | null = null;
    for (let i = 0; i < minValues.length; i++) {
      let allMatch = true;
      for (let c = 0; c < criteriaCount; c++) {
        if (i >= criteriaRanges[c].length || !criteriaTests[c](criteriaRanges[c][i])) {
          allMatch = false;
          break;
        }
      }
      if (!allMatch) continue;

      const value = minValues[i];
      if (value === null || value === '' || typeof value === 'boolean') continue;

      let candidate: number | null = null;
      if (typeof value === 'number') {
        candidate = value;
      } else if (typeof value === 'string') {
        const parsed = parseFloat(value);
        if (!isNaN(parsed)) candidate = parsed;
      }

      if (candidate !== null && (min === null || candidate < min)) {
        min = candidate;
      }
    }

    return min === null ? 0 : min;
  },
};

// ============================================
// MAXIFS - Maximum cells matching multiple criteria
// ============================================

const MAXIFS: FunctionDefinition = {
  name: 'MAXIFS',
  minArgs: 3,
  maxArgs: Infinity,
  description: 'Returns the maximum value of cells that meet multiple criteria',
  calculate: () => createError(FormulaErrorType.VALUE),
  calculateWithRanges: (
    args: ASTNode[],
    expandRange: RangeExpander,
    evaluateNode: NodeEvaluator,
  ): FormulaValue => {
    if ((args.length - 1) % 2 !== 0) {
      return createError(FormulaErrorType.VALUE, 'MAXIFS requires pairs of criteria_range and criteria');
    }

    const maxArg = args[0];
    const maxValues = maxArg.type === ASTNodeType.RANGE
      ? expandRange(maxArg) : [evaluateNode(maxArg)];
    if (isFormulaError(maxValues)) return maxValues;

    const criteriaCount = (args.length - 1) / 2;
    const criteriaRanges: FormulaValue[][] = [];
    const criteriaTests: ((value: FormulaValue) => boolean)[] = [];

    for (let c = 0; c < criteriaCount; c++) {
      const rangeArg = args[1 + c * 2];
      const rangeVals = rangeArg.type === ASTNodeType.RANGE
        ? expandRange(rangeArg) : [evaluateNode(rangeArg)];
      if (isFormulaError(rangeVals)) return rangeVals;
      criteriaRanges.push(rangeVals);

      const criteriaVal = evaluateNode(args[2 + c * 2]);
      criteriaTests.push(parseCriteria(criteriaVal));
    }

    let max: number | null = null;
    for (let i = 0; i < maxValues.length; i++) {
      let allMatch = true;
      for (let c = 0; c < criteriaCount; c++) {
        if (i >= criteriaRanges[c].length || !criteriaTests[c](criteriaRanges[c][i])) {
          allMatch = false;
          break;
        }
      }
      if (!allMatch) continue;

      const value = maxValues[i];
      if (value === null || value === '' || typeof value === 'boolean') continue;

      let candidate: number | null = null;
      if (typeof value === 'number') {
        candidate = value;
      } else if (typeof value === 'string') {
        const parsed = parseFloat(value);
        if (!isNaN(parsed)) candidate = parsed;
      }

      if (candidate !== null && (max === null || candidate > max)) {
        max = candidate;
      }
    }

    return max === null ? 0 : max;
  },
};

// Database functions (DAVERAGE, DSUM, DPRODUCT, DMIN, DMAX, DCOUNT, DCOUNTA, DGET)
// are defined in stat-database.ts and created via the factory below.
const dbFunctions: FunctionDefinition[] = makeDatabaseFunctions(parseCriteria);


// ============================================
// COUNTBLANK - Count empty cells in a range
// ============================================

const COUNTBLANK: FunctionDefinition = {
  name: 'COUNTBLANK',
  minArgs: 1,
  maxArgs: 1,
  description: 'Counts the number of empty cells in a range',
  calculate: (args: FormulaValue[]): FormulaValue => {
    let count = 0;
    for (const arg of args) {
      if (arg === null || arg === '') {
        count++;
      }
    }
    return count;
  },
  // Must use calculateWithRanges so the range is aggregated (not vectorized)
  calculateWithRanges: (
    args: ASTNode[],
    expandRange: RangeExpander,
    evaluateNode: NodeEvaluator,
  ): FormulaValue => {
    let count = 0;
    for (const arg of args) {
      if (arg.type === ASTNodeType.RANGE) {
        const values = expandRange(arg);
        if (isFormulaError(values)) return values;
        for (const v of values) {
          if (v === null || v === '') count++;
        }
      } else {
        const v = evaluateNode(arg) as FormulaValue;
        if (v === null || v === '') count++;
      }
    }
    return count;
  },
};

// ============================================
// COUNTIF - Count cells matching a criterion
// ============================================

const COUNTIF: FunctionDefinition = {
  name: 'COUNTIF',
  minArgs: 2,
  maxArgs: 2,
  description: 'Counts the number of cells that meet a criterion',
  calculate: () => createError(FormulaErrorType.VALUE),
  calculateWithRanges: (
    args: ASTNode[],
    expandRange: RangeExpander,
    evaluateNode: NodeEvaluator,
  ): FormulaValue => {
    const rangeArg = args[0];
    const rangeValues = (rangeArg.type === ASTNodeType.RANGE || rangeArg.type === ASTNodeType.ARRAY_LITERAL)
      ? expandRange(rangeArg) : [evaluateNode(rangeArg)];
    if (isFormulaError(rangeValues)) return rangeValues;

    const criteriaVal = evaluateNode(args[1]);
    const test = parseCriteria(criteriaVal);

    let count = 0;
    for (const val of rangeValues) {
      if (test(val)) count++;
    }
    return count;
  },
};

// ============================================
// COUNTIFS - Count cells matching multiple criteria
// ============================================

const COUNTIFS: FunctionDefinition = {
  name: 'COUNTIFS',
  minArgs: 2,
  maxArgs: Infinity,
  description: 'Counts the number of cells that meet multiple criteria',
  calculate: () => createError(FormulaErrorType.VALUE),
  calculateWithRanges: (
    args: ASTNode[],
    expandRange: RangeExpander,
    evaluateNode: NodeEvaluator,
  ): FormulaValue => {
    if (args.length % 2 !== 0) {
      return createError(FormulaErrorType.VALUE, 'COUNTIFS requires pairs of range and criteria');
    }

    const pairCount = args.length / 2;
    const ranges: FormulaValue[][] = [];
    const tests: ((value: FormulaValue) => boolean)[] = [];

    for (let p = 0; p < pairCount; p++) {
      const rangeArg = args[p * 2];
      const rangeVals = rangeArg.type === ASTNodeType.RANGE
        ? expandRange(rangeArg) : [evaluateNode(rangeArg)];
      if (isFormulaError(rangeVals)) return rangeVals;
      ranges.push(rangeVals);

      const criteriaVal = evaluateNode(args[p * 2 + 1]);
      tests.push(parseCriteria(criteriaVal));
    }

    const len = ranges[0].length;
    let count = 0;
    for (let i = 0; i < len; i++) {
      let allMatch = true;
      for (let p = 0; p < pairCount; p++) {
        if (i >= ranges[p].length || !tests[p](ranges[p][i])) {
          allMatch = false;
          break;
        }
      }
      if (allMatch) count++;
    }
    return count;
  },
};

// ============================================
// CUBESETCOUNT - Returns the number of members in a cube set
// ============================================

const CUBESETCOUNT: FunctionDefinition = {
  name: 'CUBESETCOUNT',
  minArgs: 1,
  maxArgs: 1,
  description: 'Returns the number of items in a set',
  calculate: (args: FormulaValue[]): FormulaValue => {
    const set = coerceCubeSet(args[0]);
    if (isFormulaError(set)) return set;
    return set.members.length;
  },
};


// Export all statistical functions
export const statFunctions: FunctionDefinition[] = [
  AVERAGEA,
  MINA,
  MAXA,
  AVERAGEIF,
  AVERAGEIFS,
  MINIFS,
  MAXIFS,
  COUNTBLANK,
  COUNTIF,
  COUNTIFS,
  CUBESETCOUNT,
  ...dbFunctions,
];

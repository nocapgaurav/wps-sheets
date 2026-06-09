/**
 * Database Statistical Functions
 * DAVERAGE, DCOUNT, DCOUNTA, DGET, DMAX, DMIN, DPRODUCT, DSUM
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
import type { ASTNode, RangeExpander, NodeEvaluator, RangeNode } from '../types';

// Import the shared criteria parser from stat.ts via a helper signature
type CriteriaTest = (value: FormulaValue) => boolean;

function columnLetterToIdx(column: string): number {
  let result = 0;
  for (let i = 0; i < column.length; i++) {
    result = result * 26 + (column.toUpperCase().charCodeAt(i) - 64);
  }
  return result - 1;
}

interface DbParsed {
  dbValues: FormulaValue[];
  headers: string[];
  dbCols: number;
  dbRows: number;
  fieldColIdx: number;
  criteriaRows: { colIdx: number; test: CriteriaTest }[][];
}

// parseCriteria must be passed in to avoid circular dependency with stat.ts
export function parseDatabase(
  args: ASTNode[],
  expandRange: RangeExpander,
  evaluateNode: NodeEvaluator,
  parseCriteria: (criteria: FormulaValue) => CriteriaTest,
): DbParsed | FormulaValue {
  if (args[0].type !== ASTNodeType.RANGE) {
    return createError(FormulaErrorType.VALUE, 'Database must be a range');
  }
  if (args[2].type !== ASTNodeType.RANGE) {
    return createError(FormulaErrorType.VALUE, 'Criteria must be a range');
  }

  const dbValues = expandRange(args[0]);
  if (isFormulaError(dbValues)) return dbValues;

  const critValues = expandRange(args[2]);
  if (isFormulaError(critValues)) return critValues;

  const fieldArg = evaluateNode(args[1]);
  if (isFormulaError(fieldArg)) return fieldArg;

  const dbRange = args[0] as RangeNode;
  const dbStartCol = columnLetterToIdx(dbRange.start.column);
  const dbEndCol = columnLetterToIdx(dbRange.end.column);
  const dbStartRow = dbRange.start.row;
  const dbEndRow = dbRange.end.row;
  const dbCols = dbEndCol - dbStartCol + 1;
  const dbRows = dbEndRow - dbStartRow + 1;

  if (dbRows < 2) {
    return createError(FormulaErrorType.VALUE, 'Database must have a header row and data rows');
  }

  const headers: string[] = [];
  for (let c = 0; c < dbCols; c++) {
    const val = dbValues[c];
    headers.push(val === null ? '' : String(val).toLowerCase());
  }

  let fieldColIdx: number;
  if (typeof fieldArg === 'number') {
    fieldColIdx = fieldArg - 1;
  } else if (typeof fieldArg === 'string') {
    fieldColIdx = headers.indexOf(fieldArg.toLowerCase());
    if (fieldColIdx === -1) {
      return createError(FormulaErrorType.VALUE, `Field "${fieldArg}" not found in database headers`);
    }
  } else {
    return createError(FormulaErrorType.VALUE, 'Field must be a column name or number');
  }

  if (fieldColIdx < 0 || fieldColIdx >= dbCols) {
    return createError(FormulaErrorType.VALUE, 'Field index out of range');
  }

  const critRange = args[2] as RangeNode;
  const critStartCol = columnLetterToIdx(critRange.start.column);
  const critEndCol = columnLetterToIdx(critRange.end.column);
  const critCols = critEndCol - critStartCol + 1;
  const critRowCount = Math.floor(critValues.length / critCols);

  if (critRowCount < 2) {
    return createError(FormulaErrorType.VALUE, 'Criteria must have a header row and condition rows');
  }

  const critHeaders: string[] = [];
  for (let c = 0; c < critCols; c++) {
    const val = critValues[c];
    critHeaders.push(val === null ? '' : String(val).toLowerCase());
  }

  const critColMap: number[] = [];
  for (let c = 0; c < critCols; c++) {
    critColMap.push(headers.indexOf(critHeaders[c]));
  }

  const criteriaRows: { colIdx: number; test: CriteriaTest }[][] = [];
  for (let r = 1; r < critRowCount; r++) {
    const row: { colIdx: number; test: CriteriaTest }[] = [];
    for (let c = 0; c < critCols; c++) {
      if (critColMap[c] === -1) continue;
      const val = critValues[r * critCols + c];
      if (val === null || val === '') continue;
      row.push({ colIdx: critColMap[c], test: parseCriteria(val) });
    }
    if (row.length > 0) criteriaRows.push(row);
  }

  return { dbValues, headers, dbCols, dbRows, fieldColIdx, criteriaRows };
}

export function makeDatabaseFunctions(
  parseCriteria: (criteria: FormulaValue) => (value: FormulaValue) => boolean,
): FunctionDefinition[] {
  function getDb(
    args: ASTNode[],
    expandRange: RangeExpander,
    evaluateNode: NodeEvaluator,
  ): DbParsed | FormulaValue {
    return parseDatabase(args, expandRange, evaluateNode, parseCriteria);
  }

  const DAVERAGE: FunctionDefinition = {
    name: 'DAVERAGE',
    minArgs: 3,
    maxArgs: 3,
    description: 'Averages the values in a field of records that match conditions',
    calculate: () => createError(FormulaErrorType.VALUE),
    calculateWithRanges: (args, expandRange, evaluateNode): FormulaValue => {
      const parsed = getDb(args, expandRange, evaluateNode);
      if (!parsed || typeof parsed !== 'object' || !('dbValues' in parsed)) return parsed as FormulaValue;
      const { dbValues, dbCols, dbRows, fieldColIdx, criteriaRows } = parsed;

      let sum = 0;
      let count = 0;
      for (let r = 1; r < dbRows; r++) {
        const rowOffset = r * dbCols;
        const matches = criteriaRows.length === 0 || criteriaRows.some(critRow =>
          critRow.every(crit => crit.test(dbValues[rowOffset + crit.colIdx]))
        );
        if (matches) {
          const val = dbValues[rowOffset + fieldColIdx];
          const n = toNumber(val);
          if (!isFormulaError(n)) { sum += n; count++; }
        }
      }

      if (count === 0) return createError(FormulaErrorType.DIV_ZERO, 'No matching records');
      return sum / count;
    },
  };

  const DSUM: FunctionDefinition = {
    name: 'DSUM',
    minArgs: 3,
    maxArgs: 3,
    description: 'Adds the numbers in a column in a database that match conditions',
    calculate: () => createError(FormulaErrorType.VALUE),
    calculateWithRanges: (args, expandRange, evaluateNode): FormulaValue => {
      const parsed = getDb(args, expandRange, evaluateNode);
      if (!parsed || typeof parsed !== 'object' || !('dbValues' in parsed)) return parsed as FormulaValue;
      const { dbValues, dbCols, dbRows, fieldColIdx, criteriaRows } = parsed;

      let sum = 0;
      for (let r = 1; r < dbRows; r++) {
        const rowOffset = r * dbCols;
        const matches = criteriaRows.length === 0 || criteriaRows.some(critRow =>
          critRow.every(crit => crit.test(dbValues[rowOffset + crit.colIdx]))
        );
        if (!matches) continue;
        const n = toNumber(dbValues[rowOffset + fieldColIdx]);
        if (!isFormulaError(n)) sum += n;
      }
      return sum;
    },
  };

  const DPRODUCT: FunctionDefinition = {
    name: 'DPRODUCT',
    minArgs: 3,
    maxArgs: 3,
    description: 'Multiplies the values in a column in a database that match conditions',
    calculate: () => createError(FormulaErrorType.VALUE),
    calculateWithRanges: (args, expandRange, evaluateNode): FormulaValue => {
      const parsed = getDb(args, expandRange, evaluateNode);
      if (!parsed || typeof parsed !== 'object' || !('dbValues' in parsed)) return parsed as FormulaValue;
      const { dbValues, dbCols, dbRows, fieldColIdx, criteriaRows } = parsed;

      let product = 1;
      let hasMatch = false;
      for (let r = 1; r < dbRows; r++) {
        const rowOffset = r * dbCols;
        const matches = criteriaRows.length === 0 || criteriaRows.some(critRow =>
          critRow.every(crit => crit.test(dbValues[rowOffset + crit.colIdx]))
        );
        if (!matches) continue;
        const num = toNumber(dbValues[rowOffset + fieldColIdx]);
        if (!isFormulaError(num)) { product *= num; hasMatch = true; }
      }
      return hasMatch ? product : 0;
    },
  };

  const DMIN: FunctionDefinition = {
    name: 'DMIN',
    minArgs: 3,
    maxArgs: 3,
    description: 'Returns the smallest number in a column in a database that matches conditions',
    calculate: () => createError(FormulaErrorType.VALUE),
    calculateWithRanges: (args, expandRange, evaluateNode): FormulaValue => {
      const parsed = getDb(args, expandRange, evaluateNode);
      if (!parsed || typeof parsed !== 'object' || !('dbValues' in parsed)) return parsed as FormulaValue;
      const { dbValues, dbCols, dbRows, fieldColIdx, criteriaRows } = parsed;

      let min: number | null = null;
      for (let r = 1; r < dbRows; r++) {
        const rowOffset = r * dbCols;
        const matches = criteriaRows.length === 0 || criteriaRows.some(critRow =>
          critRow.every(crit => crit.test(dbValues[rowOffset + crit.colIdx]))
        );
        if (!matches) continue;
        const val = dbValues[rowOffset + fieldColIdx];
        let candidate: number | null = null;
        if (typeof val === 'number') candidate = val;
        else if (typeof val === 'string') {
          const p = parseFloat(val);
          if (!isNaN(p)) candidate = p;
        }
        if (candidate !== null && (min === null || candidate < min)) min = candidate;
      }
      return min === null ? 0 : min;
    },
  };

  const DMAX: FunctionDefinition = {
    name: 'DMAX',
    minArgs: 3,
    maxArgs: 3,
    description: 'Returns the largest number in a column in a database that matches conditions',
    calculate: () => createError(FormulaErrorType.VALUE),
    calculateWithRanges: (args, expandRange, evaluateNode): FormulaValue => {
      const parsed = getDb(args, expandRange, evaluateNode);
      if (!parsed || typeof parsed !== 'object' || !('dbValues' in parsed)) return parsed as FormulaValue;
      const { dbValues, dbCols, dbRows, fieldColIdx, criteriaRows } = parsed;

      let max: number | null = null;
      for (let r = 1; r < dbRows; r++) {
        const rowOffset = r * dbCols;
        const matches = criteriaRows.length === 0 || criteriaRows.some(critRow =>
          critRow.every(crit => crit.test(dbValues[rowOffset + crit.colIdx]))
        );
        if (!matches) continue;
        const val = dbValues[rowOffset + fieldColIdx];
        let candidate: number | null = null;
        if (typeof val === 'number') candidate = val;
        else if (typeof val === 'string') {
          const p = parseFloat(val);
          if (!isNaN(p)) candidate = p;
        }
        if (candidate !== null && (max === null || candidate > max)) max = candidate;
      }
      return max === null ? 0 : max;
    },
  };

  const DCOUNT: FunctionDefinition = {
    name: 'DCOUNT',
    minArgs: 3,
    maxArgs: 3,
    description: 'Counts cells containing numbers in a field of records that match conditions',
    calculate: () => createError(FormulaErrorType.VALUE),
    calculateWithRanges: (args, expandRange, evaluateNode): FormulaValue => {
      const parsed = getDb(args, expandRange, evaluateNode);
      if (!parsed || typeof parsed !== 'object' || !('dbValues' in parsed)) return parsed as FormulaValue;
      const { dbValues, dbCols, dbRows, fieldColIdx, criteriaRows } = parsed;

      let count = 0;
      for (let r = 1; r < dbRows; r++) {
        const rowOffset = r * dbCols;
        const matches = criteriaRows.length === 0 || criteriaRows.some(critRow =>
          critRow.every(crit => crit.test(dbValues[rowOffset + crit.colIdx]))
        );
        if (!matches) continue;
        const val = dbValues[rowOffset + fieldColIdx];
        if (typeof val === 'number') count++;
        else if (typeof val === 'string' && !isNaN(parseFloat(val))) count++;
      }
      return count;
    },
  };

  const DCOUNTA: FunctionDefinition = {
    name: 'DCOUNTA',
    minArgs: 3,
    maxArgs: 3,
    description: 'Counts nonblank cells in a field of records that match conditions',
    calculate: () => createError(FormulaErrorType.VALUE),
    calculateWithRanges: (args, expandRange, evaluateNode): FormulaValue => {
      const parsed = getDb(args, expandRange, evaluateNode);
      if (!parsed || typeof parsed !== 'object' || !('dbValues' in parsed)) return parsed as FormulaValue;
      const { dbValues, dbCols, dbRows, fieldColIdx, criteriaRows } = parsed;

      let count = 0;
      for (let r = 1; r < dbRows; r++) {
        const rowOffset = r * dbCols;
        const matches = criteriaRows.length === 0 || criteriaRows.some(critRow =>
          critRow.every(crit => crit.test(dbValues[rowOffset + crit.colIdx]))
        );
        if (matches && dbValues[rowOffset + fieldColIdx] !== null && dbValues[rowOffset + fieldColIdx] !== '') {
          count++;
        }
      }
      return count;
    },
  };

  const DGET: FunctionDefinition = {
    name: 'DGET',
    minArgs: 3,
    maxArgs: 3,
    description: 'Extracts a single value from a column in a database that matches conditions',
    calculate: () => createError(FormulaErrorType.VALUE),
    calculateWithRanges: (args, expandRange, evaluateNode): FormulaValue => {
      const parsed = getDb(args, expandRange, evaluateNode);
      if (!parsed || typeof parsed !== 'object' || !('dbValues' in parsed)) return parsed as FormulaValue;
      const { dbValues, dbCols, dbRows, fieldColIdx, criteriaRows } = parsed;

      const matches: FormulaValue[] = [];
      for (let r = 1; r < dbRows; r++) {
        const rowOffset = r * dbCols;
        const rowMatches = criteriaRows.length === 0 || criteriaRows.some(critRow =>
          critRow.every(crit => crit.test(dbValues[rowOffset + crit.colIdx]))
        );
        if (rowMatches) matches.push(dbValues[rowOffset + fieldColIdx]);
      }

      if (matches.length === 0) return createError(FormulaErrorType.VALUE, 'DGET: no records match the criteria');
      if (matches.length > 1) return createError(FormulaErrorType.NUM, 'DGET: multiple records match the criteria');
      return matches[0];
    },
  };

  return [DAVERAGE, DSUM, DPRODUCT, DMIN, DMAX, DCOUNT, DCOUNTA, DGET];
}

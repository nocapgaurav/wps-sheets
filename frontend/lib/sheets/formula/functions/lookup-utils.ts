/**
 * Shared utility functions for lookup formula implementations.
 * Exported for use by lookup.ts and lookup-array.ts.
 */

import {
  ASTNodeType,
  FormulaError,
  FormulaErrorType,
  FormulaMatrix,
  FormulaResult,
  FormulaValue,
  FormulaVariableValue,
  NodeEvaluator,
  createError,
  isFormulaError,
  isFormulaMatrix,
  toNumber,
} from '../types';
import type {
  ASTNode,
  CellRefNode,
  CellValueGetter,
  FormulaArrayValue,
  FunctionCallNode,
  IdentifierNode,
  RangeNode,
  StringNode,
} from '../types';
import { Evaluator } from '../evaluator';
import { getFunctionRegistry } from './registry';

export function toMatrixResult(values: FormulaValue[][]): FormulaMatrix {
  return {
    kind: 'matrix',
    values,
    rows: values.length,
    cols: values[0]?.length ?? 0,
  };
}

export function blankMatrix(): FormulaMatrix {
  return toMatrixResult([[]]);
}

export function scalarFromResult(value: FormulaResult): FormulaValue {
  if (!isFormulaMatrix(value)) return value;
  if (value.rows === 1 && value.cols === 1) {
    return value.values[0]?.[0] ?? null;
  }
  return createError(
    FormulaErrorType.VALUE,
    'Array result cannot be used in a scalar formula context',
  );
}

export function isBlankValue(value: FormulaValue): boolean {
  return value === null || value === '';
}

export function normalizeComparable(value: FormulaValue): FormulaValue {
  if (typeof value === 'string') {
    const numeric = toNumber(value);
    if (!isFormulaError(numeric)) return numeric;
    return value.toUpperCase();
  }
  if (typeof value === 'boolean') return value ? 1 : 0;
  if (value === null) return 0;
  return value;
}

export function compareValues(left: FormulaValue, right: FormulaValue): number {
  const normalizedLeft = normalizeComparable(left);
  const normalizedRight = normalizeComparable(right);

  const leftIsError = isFormulaError(normalizedLeft);
  const rightIsError = isFormulaError(normalizedRight);
  // Excel sort order: errors sort after everything else
  if (leftIsError && rightIsError) return 0;
  if (leftIsError) return 1;
  if (rightIsError) return -1;

  if (typeof normalizedLeft === 'number' && typeof normalizedRight === 'number') {
    return normalizedLeft === normalizedRight ? 0 : normalizedLeft < normalizedRight ? -1 : 1;
  }

  const leftText = String(normalizedLeft ?? '');
  const rightText = String(normalizedRight ?? '');
  return leftText === rightText ? 0 : leftText < rightText ? -1 : 1;
}

export function valuesEqual(left: FormulaValue, right: FormulaValue): boolean {
  // Excel exact match is type-strict: string "2" ≠ number 2, boolean TRUE ≠ number 1.
  // Only values of the same type category can be equal.
  // Null/empty is compatible with any type (treated as 0 for numbers, "" for strings).
  if (left !== null && left !== '' && right !== null && right !== '') {
    const leftType = typeof left;
    const rightType = typeof right;
    if (leftType !== rightType) return false;
  }
  return compareValues(left, right) === 0;
}

export function hasWildcard(pattern: string): boolean {
  for (let i = 0; i < pattern.length; i++) {
    if (pattern[i] === '~') { i++; continue; }
    if (pattern[i] === '*' || pattern[i] === '?') return true;
  }
  return false;
}

export function wildcardToRegex(pattern: string): RegExp {
  let regex = '^';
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
  regex += '$';
  return new RegExp(regex, 'i');
}

export function columnIndex(cell: Pick<CellRefNode, 'column'>): number {
  let result = 0;
  for (let index = 0; index < cell.column.length; index += 1) {
    result = result * 26 + (cell.column.charCodeAt(index) - 64);
  }
  return result - 1;
}

export function matrixFromNode(
  node: ASTNode,
  evaluateNode: NodeEvaluator,
  getCellValue: CellValueGetter,
): FormulaValue[][] | FormulaError {
  if (node.type === ASTNodeType.RANGE) {
    const range = node as RangeNode;
    const startRow = Math.min(range.start.row, range.end.row) - 1;
    const endRow = Math.max(range.start.row, range.end.row) - 1;
    const startCol = Math.min(
      columnIndex(range.start),
      columnIndex(range.end),
    );
    const endCol = Math.max(
      columnIndex(range.start),
      columnIndex(range.end),
    );
    const values: FormulaValue[][] = [];
    for (let row = startRow; row <= endRow; row += 1) {
      const currentRow: FormulaValue[] = [];
      for (let col = startCol; col <= endCol; col += 1) {
        currentRow.push(getCellValue(row, col));
      }
      values.push(currentRow);
    }
    return values;
  }

  if (node.type === ASTNodeType.CELL_REF) {
    const cell = node as CellRefNode;
    return [[getCellValue(cell.row - 1, columnIndex(cell))]];
  }

  const value = evaluateNode(node) as FormulaResult;
  if (isFormulaError(value)) return value;
  if (isFormulaMatrix(value)) return value.values;
  return [[value]];
}

export function vectorFromNode(
  node: ASTNode,
  evaluateNode: NodeEvaluator,
  getCellValue: CellValueGetter,
): FormulaArrayValue | FormulaError {
  const matrix = matrixFromNode(node, evaluateNode, getCellValue);
  if (isFormulaError(matrix)) return matrix;
  return matrix.flat();
}

export function normalizeIndex(indexValue: FormulaValue, size: number, argName: string): number | FormulaError {
  const index = toNumber(indexValue);
  if (isFormulaError(index)) return createError(FormulaErrorType.VALUE, `${argName} must be numeric`);
  if (!Number.isFinite(index) || index === 0) {
    return createError(FormulaErrorType.VALUE, `${argName} must not be zero`);
  }
  const normalized = Math.floor(index);
  return normalized < 0 ? size + normalized + 1 : normalized;
}

export function truthy(value: FormulaValue): boolean | FormulaError {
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
  return createError(FormulaErrorType.VALUE, 'Cannot convert value to logical');
}

export function toMatrixDimensions(matrix: FormulaValue[][]): { rows: number; cols: number } {
  return {
    rows: matrix.length,
    cols: matrix[0]?.length ?? 0,
  };
}

export function placeholderError(message: string): FormulaError {
  return createError(FormulaErrorType.NA, message);
}

export function firstColumn(matrix: FormulaValue[][]): FormulaArrayValue {
  return matrix.map((row) => row[0] ?? null);
}

export function firstRow(matrix: FormulaValue[][]): FormulaArrayValue {
  return matrix[0] ? [...matrix[0]] : [];
}

export function findApproximateMatch(values: FormulaArrayValue, lookupValue: FormulaValue, direction: 'lte' | 'gte'): number {
  // Excel uses binary search for approximate match (assumes sorted data).
  // For 'lte' (match_type=1, ascending): find largest value ≤ lookupValue.
  // For 'gte' (match_type=-1, descending): find smallest value ≥ lookupValue.
  // On equality, continue searching for the boundary (handles duplicates correctly).
  let low = 0;
  let high = values.length - 1;
  let candidate = -1;

  while (low <= high) {
    const mid = Math.floor((low + high) / 2);
    const comparison = compareValues(values[mid], lookupValue);

    if (direction === 'lte') {
      // Ascending data: qualifying values are ≤ lookupValue (comparison <= 0)
      if (comparison <= 0) {
        candidate = mid;
        low = mid + 1; // search right for a larger qualifying value
      } else {
        high = mid - 1;
      }
    } else {
      // direction === 'gte'
      // Descending data: qualifying values are ≥ lookupValue (comparison >= 0)
      if (comparison >= 0) {
        candidate = mid;
        low = mid + 1; // search right for a smaller qualifying value (still ≥)
      } else {
        high = mid - 1;
      }
    }
  }

  return candidate;
}

/**
 * Linear approximate match — used by XLOOKUP/XMATCH search_mode 1/-1, which (unlike
 * VLOOKUP/MATCH binary) work on UNSORTED data. Scans every element and returns the
 * best qualifying one: for 'lte' the LARGEST value ≤ lookup; for 'gte' the SMALLEST
 * value ≥ lookup. Returns the first index on ties (search order is set by the caller).
 */
export function findApproximateMatchLinear(
  values: FormulaArrayValue,
  lookupValue: FormulaValue,
  direction: 'lte' | 'gte',
): number {
  let bestIdx = -1;
  let bestVal: FormulaValue = null;
  for (let i = 0; i < values.length; i++) {
    const v = values[i];
    if (v === null || v === undefined) continue;
    const cmp = compareValues(v, lookupValue);
    const qualifies = direction === 'lte' ? cmp <= 0 : cmp >= 0;
    if (!qualifies) continue;
    if (bestIdx < 0) {
      bestIdx = i;
      bestVal = v;
      continue;
    }
    const vsBest = compareValues(v, bestVal);
    // 'lte' wants the max qualifier; 'gte' wants the min qualifier.
    if ((direction === 'lte' && vsBest > 0) || (direction === 'gte' && vsBest < 0)) {
      bestIdx = i;
      bestVal = v;
    }
  }
  return bestIdx;
}

// ---- GROUPBY/PIVOTBY helpers ----

export interface ParsedLambda {
  parameterNames: string[];
  body: ASTNode;
}

export function parseLambda(
  node: ASTNode | undefined,
  minParameterCount: number,
  maxParameterCount = minParameterCount,
): ParsedLambda | FormulaError {
  if (!node || node.type !== ASTNodeType.FUNCTION_CALL) {
    return createError(FormulaErrorType.VALUE, 'Expected a LAMBDA function');
  }

  const fn = node as FunctionCallNode;
  if (fn.name !== 'LAMBDA') {
    return createError(FormulaErrorType.VALUE, 'Expected a LAMBDA function');
  }
  if (fn.args.length < 2) {
    return createError(FormulaErrorType.VALUE, 'LAMBDA requires at least one parameter and a body');
  }

  const parameterNodes = fn.args.slice(0, -1);
  if (parameterNodes.length < minParameterCount || parameterNodes.length > maxParameterCount) {
    return createError(
      FormulaErrorType.VALUE,
      `LAMBDA requires between ${minParameterCount} and ${maxParameterCount} parameter(s)`,
    );
  }

  const parameterNames = parameterNodes.map((parameterNode) => {
    if (parameterNode.type !== ASTNodeType.IDENTIFIER) return null;
    return (parameterNode as IdentifierNode).name;
  });

  if (parameterNames.some((name) => !name)) {
    return createError(FormulaErrorType.VALUE, 'LAMBDA parameter must be a name');
  }

  const uniqueNames = new Set(parameterNames);
  if (uniqueNames.size !== parameterNames.length) {
    return createError(FormulaErrorType.VALUE, 'LAMBDA parameter names must be unique');
  }

  return {
    parameterNames: parameterNames as string[],
    body: fn.args[fn.args.length - 1],
  };
}

export function evaluateLambda(
  lambda: ParsedLambda,
  values: FormulaVariableValue[],
  getCellValue: CellValueGetter,
): FormulaResult {
  if (values.length !== lambda.parameterNames.length) {
    return createError(FormulaErrorType.VALUE, 'Incorrect number of LAMBDA arguments');
  }

  const variables = Object.fromEntries(
    lambda.parameterNames.map((parameterName, index) => [parameterName, values[index]])
  ) as Record<string, FormulaVariableValue>;

  return new Evaluator({ getCellValue, variables }).evaluate(lambda.body);
}

export function evaluateLambdaScalar(
  lambda: ParsedLambda,
  values: FormulaVariableValue[],
  getCellValue: CellValueGetter,
  contextName: string,
): FormulaValue {
  const result = evaluateLambda(lambda, values, getCellValue);
  if (isFormulaMatrix(result)) {
    return createError(
      FormulaErrorType.VALUE,
      `${contextName} requires the lambda to return a single value`,
    );
  }
  return result;
}

export type GroupAggregator =
  | { kind: 'named'; name: string }
  | { kind: 'lambda'; lambda: ParsedLambda };

export function parseAggregator(node: ASTNode | undefined): GroupAggregator | FormulaError {
  if (!node) {
    return createError(FormulaErrorType.VALUE, 'Aggregation function is required');
  }

  if (node.type === ASTNodeType.FUNCTION_CALL) {
    const lambda = parseLambda(node, 1, 2);
    if (!isFormulaError(lambda)) {
      return { kind: 'lambda', lambda };
    }
  }

  if (node.type === ASTNodeType.IDENTIFIER) {
    return { kind: 'named', name: (node as IdentifierNode).name };
  }

  if (node.type === ASTNodeType.STRING) {
    return { kind: 'named', name: ((node as StringNode).value || '').trim().toUpperCase() };
  }

  return createError(FormulaErrorType.VALUE, 'Unsupported aggregation function');
}

export function normalizeKeyPart(value: FormulaValue): string {
  if (isFormulaError(value)) return `error:${value.type}`;
  if (typeof value === 'string') return `string:${value.toUpperCase()}`;
  if (typeof value === 'boolean') return `boolean:${value ? 1 : 0}`;
  if (value === null) return 'null:';
  return `number:${String(value)}`;
}

export function buildGroupKey(values: FormulaValue[]): string {
  return JSON.stringify(values.map(normalizeKeyPart));
}

export function firstTruthyValue(row: FormulaValue[]): FormulaValue {
  return row.find((value) => value !== null && value !== '') ?? row[0] ?? null;
}

export function filteredRowIndexes(
  totalRows: number,
  filterMatrix: FormulaValue[][] | null,
): number[] | FormulaError {
  if (!filterMatrix) {
    return Array.from({ length: totalRows }, (_, index) => index);
  }

  if (filterMatrix.length !== totalRows) {
    return createError(FormulaErrorType.VALUE, 'filter_array row count must match the grouped data');
  }

  const indexes: number[] = [];
  for (let rowIndex = 0; rowIndex < totalRows; rowIndex += 1) {
    const include = truthy(firstTruthyValue(filterMatrix[rowIndex] ?? []));
    if (isFormulaError(include)) return include;
    if (include) indexes.push(rowIndex);
  }
  return indexes;
}

export function aggregateColumnValues(
  values: FormulaValue[],
  aggregator: GroupAggregator,
  getCellValue: CellValueGetter,
): FormulaValue {
  if (aggregator.kind === 'named') {
    const funcDef = getFunctionRegistry().get(aggregator.name.toUpperCase());
    if (!funcDef) {
      return createError(FormulaErrorType.NAME, `Unknown aggregation function: ${aggregator.name}`);
    }
    if (funcDef.calculateWithRanges) {
      return createError(
        FormulaErrorType.VALUE,
        `${aggregator.name} is not supported as a GROUPBY/PIVOTBY aggregator`,
      );
    }
    const result = funcDef.calculate(values, getCellValue);
    if (isFormulaMatrix(result)) {
      return createError(
        FormulaErrorType.VALUE,
        `${aggregator.name} must return a single value when used as an aggregator`,
      );
    }
    return result;
  }
  const lambdaArg: FormulaVariableValue =
    values.length <= 1
      ? values[0] ?? null
      : values;
  return evaluateLambdaScalar(aggregator.lambda, [lambdaArg], getCellValue, 'GROUPBY');
}

export function aggregateValueMatrix(
  matrix: FormulaValue[][],
  aggregator: GroupAggregator,
  keyValues: FormulaValue[],
  getCellValue: CellValueGetter,
  contextName: 'GROUPBY' | 'PIVOTBY',
): FormulaValue[] | FormulaError {
  if (aggregator.kind === 'lambda') {
    const valuesArg: FormulaVariableValue =
      (matrix[0]?.length ?? 0) <= 1
        ? matrix.map((row) => row[0] ?? null)
        : toMatrixResult(matrix);
    const keyArg: FormulaVariableValue = keyValues.length === 1 ? keyValues[0] ?? null : keyValues;
    const lambdaArgs =
      aggregator.lambda.parameterNames.length >= 2
        ? [keyArg, valuesArg]
        : [valuesArg];
    const result = evaluateLambdaScalar(aggregator.lambda, lambdaArgs, getCellValue, contextName);
    return isFormulaError(result) ? result : [result];
  }

  if (matrix.length === 0) {
    const emptyResult = aggregateColumnValues([], aggregator, getCellValue);
    return isFormulaError(emptyResult) ? emptyResult : [emptyResult];
  }

  const columnCount = matrix[0]?.length ?? 0;
  const outputs: FormulaValue[] = [];
  for (let col = 0; col < columnCount; col += 1) {
    const result = aggregateColumnValues(
      matrix.map((row) => row[col] ?? null),
      aggregator,
      getCellValue,
    );
    if (isFormulaError(result)) return result;
    outputs.push(result);
  }
  return outputs;
}

export function labelFromKey(values: FormulaValue[]): FormulaValue {
  if (values.length === 1) return values[0] ?? null;
  return values.map((value) => String(value ?? '')).join(' / ');
}

export interface GroupBucket {
  keyValues: FormulaValue[];
  rowIndexes: number[];
}

export function collectGroups(matrix: FormulaValue[][], rowIndexes: number[]): GroupBucket[] {
  const groups = new Map<string, GroupBucket>();
  for (const rowIndex of rowIndexes) {
    const keyValues = [...(matrix[rowIndex] ?? [])];
    const key = buildGroupKey(keyValues);
    const existing = groups.get(key);
    if (existing) {
      existing.rowIndexes.push(rowIndex);
      continue;
    }
    groups.set(key, { keyValues, rowIndexes: [rowIndex] });
  }
  return Array.from(groups.values());
}

export function rowsFromIndexes(matrix: FormulaValue[][], rowIndexes: number[]): FormulaValue[][] {
  return rowIndexes.map((rowIndex) => [...(matrix[rowIndex] ?? [])]);
}

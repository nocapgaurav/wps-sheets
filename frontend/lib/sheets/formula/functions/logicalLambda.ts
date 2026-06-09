/**
 * Lambda-based array functions: LAMBDA, LET, BYCOL, BYROW, MAKEARRAY, MAP, REDUCE, SCAN
 * Extracted from logical.ts to stay within the 800-line limit.
 */

import {
  ASTNodeType,
  FunctionDefinition,
  FormulaErrorType,
  FormulaMatrix,
  FormulaResult,
  FormulaValue,
  FormulaVariableValue,
  RangeExpander,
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
  FormulaError,
  FunctionCallNode,
  IdentifierNode,
  RangeNode,
} from '../types';
import { columnLetterToIndex } from '../types';
import { Evaluator } from '../evaluator';

interface ParsedLambda {
  parameterNames: string[];
  body: ASTNode;
}

export function toMatrixResult(values: FormulaValue[][]): FormulaMatrix {
  return {
    kind: 'matrix',
    values,
    rows: values.length,
    cols: values[0]?.length ?? 0,
  };
}

export function flattenMatrix(values: FormulaValue[][]): FormulaValue[] {
  return values.flat();
}

export function buildArrayMatrix(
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

  if (node.type === ASTNodeType.CELL_REF) {
    const cell = node as CellRefNode;
    return [[getCellValue(cell.row - 1, columnLetterToIndex(cell.column))]];
  }

  const value = evaluateNode(node);
  if (isFormulaError(value)) return value;
  if (isFormulaMatrix(value)) return value.values;
  return [[value]];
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
    if (parameterNode.type !== ASTNodeType.IDENTIFIER) {
      return null;
    }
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

  const evaluator = new Evaluator({
    getCellValue,
    variables,
  });

  return evaluator.evaluate(lambda.body);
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
      FormulaErrorType.CALC,
      `${contextName} requires the lambda to return a single value`,
    );
  }
  return result;
}

export function parsePositiveIntegerArg(value: FormulaResult, argName: string): number | FormulaError {
  if (isFormulaMatrix(value)) {
    return createError(FormulaErrorType.VALUE, `${argName} must be a scalar value`);
  }
  const numeric = toNumber(value);
  if (isFormulaError(numeric)) {
    return createError(FormulaErrorType.VALUE, `${argName} must be numeric`);
  }
  if (!Number.isFinite(numeric) || numeric < 1) {
    return createError(FormulaErrorType.NUM, `${argName} must be greater than zero`);
  }
  return Math.floor(numeric);
}

export function getCompatibleMatrixShape(matrices: FormulaValue[][][]): { rows: number; cols: number } | FormulaError {
  let rows = 1;
  let cols = 1;

  for (const matrix of matrices) {
    rows = Math.max(rows, matrix.length || 1);
    cols = Math.max(cols, matrix[0]?.length || 1);
  }

  for (const matrix of matrices) {
    const matrixRows = matrix.length || 1;
    const matrixCols = matrix[0]?.length || 1;
    const isScalar = matrixRows === 1 && matrixCols === 1;
    if (!isScalar && (matrixRows !== rows || matrixCols !== cols)) {
      return createError(FormulaErrorType.VALUE, 'Array arguments must have matching dimensions');
    }
  }

  return { rows, cols };
}

export const LAMBDA_FN: FunctionDefinition = {
  name: 'LAMBDA',
  minArgs: 2,
  maxArgs: 255,
  description: 'Creates a custom reusable function',
  calculate: () => createError(FormulaErrorType.VALUE, 'LAMBDA must be used inside a lambda-enabled function'),
};

export const LET_FN: FunctionDefinition = {
  name: 'LET',
  minArgs: 3,
  maxArgs: 255,
  description: 'Assigns names to calculation results',
  calculate: () => createError(FormulaErrorType.VALUE, 'LET requires expression-aware evaluation'),
  calculateWithRanges: (
    args: ASTNode[],
    _expandRange: RangeExpander,
    _evaluateNode: NodeEvaluator,
    getCellValue: CellValueGetter,
    parentVariables?: Record<string, FormulaVariableValue>,
  ): FormulaResult => {
    if (args.length < 3 || args.length % 2 === 0) {
      return createError(FormulaErrorType.VALUE, 'LET requires name/value pairs followed by a calculation');
    }

    const variables: Record<string, FormulaVariableValue> = { ...(parentVariables ?? {}) };
    for (let index = 0; index < args.length - 1; index += 2) {
      const nameNode = args[index];
      if (nameNode.type !== ASTNodeType.IDENTIFIER) {
        return createError(FormulaErrorType.VALUE, 'LET variable names must be identifiers');
      }

      const varName: string = (nameNode as IdentifierNode).name;
      // Variable names must start with a letter or underscore (not a digit)
      if (/^\d/.test(varName)) {
        return createError(FormulaErrorType.VALUE, 'LET variable names must start with a letter or underscore');
      }

      const valueEvaluator = new Evaluator({ getCellValue, variables });
      const value = valueEvaluator.evaluate(args[index + 1]);
      // Store the value even if it's an error — Excel only propagates errors
      // when the variable is actually REFERENCED by the result expression
      // (or by a later binding that itself gets referenced). Eagerly returning
      // here makes `=LET(a, 1/0, 5)` fail when it should return 5.
      variables[varName] = value as FormulaVariableValue;
    }

    return new Evaluator({ getCellValue, variables }).evaluate(args[args.length - 1]);
  },
};

export const BYCOL_FN: FunctionDefinition = {
  name: 'BYCOL',
  minArgs: 1,
  maxArgs: 2,
  description: 'Applies a LAMBDA function to each column and returns an array of the results',
  calculate: () => createError(FormulaErrorType.CALC, 'BYCOL requires expression-aware evaluation'),
  calculateWithRanges: (
    args: ASTNode[],
    _expandRange: RangeExpander,
    evaluateNode: NodeEvaluator,
    getCellValue: CellValueGetter,
  ): FormulaResult => {
    if (args.length < 2) {
      return createError(FormulaErrorType.CALC, 'BYCOL requires an array and a LAMBDA function');
    }

    if (args[0].type === ASTNodeType.OMITTED) {
      return createError(FormulaErrorType.VALUE, 'BYCOL requires an array argument');
    }

    const matrix = buildArrayMatrix(args[0], evaluateNode, getCellValue);
    if (isFormulaError(matrix)) return matrix;

    const lambda = parseLambda(args[1], 1);
    if (isFormulaError(lambda)) return lambda;

    const columnCount = matrix[0]?.length ?? 0;
    const values: FormulaValue[] = [];
    for (let col = 0; col < columnCount; col++) {
      const columnValues = matrix.map((row) => row[col] ?? null);
      const result = evaluateLambdaScalar(lambda, [columnValues], getCellValue, 'BYCOL');
      if (isFormulaError(result)) return result;
      values.push(result);
    }

    return toMatrixResult([values]);
  },
};

export const BYROW_FN: FunctionDefinition = {
  name: 'BYROW',
  minArgs: 1,
  maxArgs: 2,
  description: 'Applies a LAMBDA function to each row and returns an array of the results',
  calculate: () => createError(FormulaErrorType.CALC, 'BYROW requires expression-aware evaluation'),
  calculateWithRanges: (
    args: ASTNode[],
    _expandRange: RangeExpander,
    evaluateNode: NodeEvaluator,
    getCellValue: CellValueGetter,
  ): FormulaResult => {
    if (args.length < 2) {
      return createError(FormulaErrorType.CALC, 'BYROW requires an array and a LAMBDA function');
    }

    if (args[0].type === ASTNodeType.OMITTED) {
      return createError(FormulaErrorType.VALUE, 'BYROW requires an array argument');
    }

    const matrix = buildArrayMatrix(args[0], evaluateNode, getCellValue);
    if (isFormulaError(matrix)) return matrix;

    const lambda = parseLambda(args[1], 1);
    if (isFormulaError(lambda)) return lambda;

    const values: FormulaValue[][] = [];
    for (const rowValues of matrix) {
      const result = evaluateLambdaScalar(lambda, [rowValues], getCellValue, 'BYROW');
      if (isFormulaError(result)) return result;
      values.push([result]);
    }

    return toMatrixResult(values);
  },
};

export const MAKEARRAY_FN: FunctionDefinition = {
  name: 'MAKEARRAY',
  minArgs: 3,
  maxArgs: 3,
  description: 'Applies a LAMBDA to each row/column index pair',
  calculate: () => createError(FormulaErrorType.VALUE, 'MAKEARRAY requires expression-aware evaluation'),
  calculateWithRanges: (
    args: ASTNode[],
    _expandRange: RangeExpander,
    evaluateNode: NodeEvaluator,
    getCellValue: CellValueGetter,
  ): FormulaResult => {
    const rows = parsePositiveIntegerArg(evaluateNode(args[0]), 'rows');
    if (isFormulaError(rows)) return rows;
    const cols = parsePositiveIntegerArg(evaluateNode(args[1]), 'columns');
    if (isFormulaError(cols)) return cols;

    const lambda = parseLambda(args[2], 2);
    if (isFormulaError(lambda)) return lambda;

    const values: FormulaValue[][] = [];
    for (let row = 1; row <= rows; row++) {
      const currentRow: FormulaValue[] = [];
      for (let col = 1; col <= cols; col++) {
        const result = evaluateLambdaScalar(lambda, [row, col], getCellValue, 'MAKEARRAY');
        // Per-cell errors (Excel parity): store the error in the cell rather
        // than aborting the whole matrix. Lambda returning an array → each
        // cell gets #CALC! from evaluateLambdaScalar; divide-by-zero / etc.
        // get their respective error codes per cell.
        currentRow.push(result);
      }
      values.push(currentRow);
    }

    return toMatrixResult(values);
  },
};

export const MAP_FN: FunctionDefinition = {
  name: 'MAP',
  minArgs: 2,
  maxArgs: 254,
  description: 'Applies a LAMBDA to each value of an array',
  calculate: () => createError(FormulaErrorType.VALUE, 'MAP requires expression-aware evaluation'),
  calculateWithRanges: (
    args: ASTNode[],
    _expandRange: RangeExpander,
    evaluateNode: NodeEvaluator,
    getCellValue: CellValueGetter,
  ): FormulaResult => {
    const sourceArgs = args.slice(0, -1);
    const lambda = parseLambda(args[args.length - 1], sourceArgs.length);
    if (isFormulaError(lambda)) return lambda;

    const matrices = sourceArgs.map((arg) => buildArrayMatrix(arg, evaluateNode, getCellValue));
    const matrixError = matrices.find((matrix) => isFormulaError(matrix));
    if (matrixError && isFormulaError(matrixError)) return matrixError;

    const usableMatrices = matrices as FormulaValue[][][];
    const shape = getCompatibleMatrixShape(usableMatrices);
    if (isFormulaError(shape)) return shape;

    const values: FormulaValue[][] = [];
    for (let row = 0; row < shape.rows; row++) {
      const currentRow: FormulaValue[] = [];
      for (let col = 0; col < shape.cols; col++) {
        const lambdaArgs = usableMatrices.map((matrix) => {
          const matrixRows = matrix.length || 1;
          const matrixCols = matrix[0]?.length || 1;
          if (matrixRows === 1 && matrixCols === 1) {
            return matrix[0][0] ?? null;
          }
          return matrix[row][col] ?? null;
        });
        const result = evaluateLambdaScalar(lambda, lambdaArgs, getCellValue, 'MAP');
        currentRow.push(result);
      }
      values.push(currentRow);
    }

    return toMatrixResult(values);
  },
};

export const REDUCE_FN: FunctionDefinition = {
  name: 'REDUCE',
  minArgs: 2,
  maxArgs: 3,
  description: 'Reduces an array to a single value using a LAMBDA',
  calculate: () => createError(FormulaErrorType.VALUE, 'REDUCE requires expression-aware evaluation'),
  calculateWithRanges: (
    args: ASTNode[],
    _expandRange: RangeExpander,
    evaluateNode: NodeEvaluator,
    getCellValue: CellValueGetter,
  ): FormulaResult => {
    const hasInitialValue = args.length === 3;
    const arrayArg = hasInitialValue ? args[1] : args[0];
    const lambdaArg = hasInitialValue ? args[2] : args[1];
    const lambda = parseLambda(lambdaArg, 2);
    if (isFormulaError(lambda)) return lambda;

    let accumulator: FormulaValue = null;
    if (hasInitialValue) {
      const initialValue = evaluateNode(args[0]);
      if (isFormulaError(initialValue) || isFormulaMatrix(initialValue)) return initialValue;
      accumulator = initialValue;
    }

    const matrix = buildArrayMatrix(arrayArg, evaluateNode, getCellValue);
    if (isFormulaError(matrix)) return matrix;

    for (const value of flattenMatrix(matrix)) {
      const result = evaluateLambdaScalar(lambda, [accumulator, value], getCellValue, 'REDUCE');
      if (isFormulaError(result)) return result;
      accumulator = result;
    }

    return accumulator;
  },
};

export const SCAN_FN: FunctionDefinition = {
  name: 'SCAN',
  minArgs: 2,
  maxArgs: 3,
  description: 'Returns each step of a LAMBDA accumulation',
  calculate: () => createError(FormulaErrorType.VALUE, 'SCAN requires expression-aware evaluation'),
  calculateWithRanges: (
    args: ASTNode[],
    _expandRange: RangeExpander,
    evaluateNode: NodeEvaluator,
    getCellValue: CellValueGetter,
  ): FormulaResult => {
    const hasInitialValue = args.length === 3;
    const arrayArg = hasInitialValue ? args[1] : args[0];
    const lambdaArg = hasInitialValue ? args[2] : args[1];
    const lambda = parseLambda(lambdaArg, 2);
    if (isFormulaError(lambda)) return lambda;

    let accumulator: FormulaValue = null;
    if (hasInitialValue) {
      const initialValue = evaluateNode(args[0]);
      if (isFormulaError(initialValue) || isFormulaMatrix(initialValue)) return initialValue;
      accumulator = initialValue;
    }

    const matrix = buildArrayMatrix(arrayArg, evaluateNode, getCellValue);
    if (isFormulaError(matrix)) return matrix;

    const values: FormulaValue[][] = [];
    for (const rowValues of matrix) {
      const currentRow: FormulaValue[] = [];
      for (const value of rowValues) {
        const result = evaluateLambdaScalar(lambda, [accumulator, value], getCellValue, 'SCAN');
        // Per-cell errors (Excel parity): store the error rather than abort.
        // Lambda-returns-array → each cell gets #CALC! from
        // evaluateLambdaScalar. Don't propagate error into `accumulator` —
        // pass through the previous accumulator so the chain stays usable.
        currentRow.push(result);
        if (!isFormulaError(result)) accumulator = result;
      }
      values.push(currentRow);
    }

    return toMatrixResult(values);
  },
};

export const lambdaFunctions: FunctionDefinition[] = [
  BYCOL_FN,
  BYROW_FN,
  LAMBDA_FN,
  LET_FN,
  MAKEARRAY_FN,
  MAP_FN,
  REDUCE_FN,
  SCAN_FN,
];

/**
 * Matrix Functions
 * MINVERSE, MDETERM, MMULT, MUNIT
 */

import {
  ASTNodeType,
  ArrayLiteralNode,
  FunctionDefinition,
  FormulaError,
  FormulaErrorType,
  FormulaMatrix,
  FormulaValue,
  columnLetterToIndex,
  createError,
  isFormulaError,

  toNumber,
} from '../types';
import type { ASTNode, CellValueGetter, NodeEvaluator, RangeExpander, RangeNode } from '../types';

function buildNumericMatrix(
  node: ASTNode,
  expandRange: RangeExpander,
  evaluateNode: NodeEvaluator,
  getCellValue: CellValueGetter,
  options?: {
    functionName?: string;
    requireSquare?: boolean;
  },
): number[][] | FormulaError {
  const functionName = options?.functionName ?? 'Matrix';
  const requireSquare = options?.requireSquare ?? true;

  // Handle inline array literals like {1,2;3,4}
  if (node.type === ASTNodeType.ARRAY_LITERAL) {
    const arrayNode = node as ArrayLiteralNode;
    const numRows = arrayNode.rows.length;
    const numCols = arrayNode.rows[0]?.length ?? 0;

    if (requireSquare && numRows !== numCols) {
      return createError(FormulaErrorType.VALUE, `${functionName} requires a square matrix`);
    }

    // Use expandRange to get flat values (it handles ARRAY_LITERAL)
    const flat = expandRange(node);
    if (isFormulaError(flat)) return flat;

    const numeric: number[][] = [];
    let idx = 0;
    for (let r = 0; r < numRows; r++) {
      const numRow: number[] = [];
      for (let c = 0; c < numCols; c++) {
        const val = flat[idx++] ?? null;
        if (isFormulaError(val)) return val;
        if (val === null || val === '') {
          return createError(FormulaErrorType.VALUE, `${functionName} requires numeric values`);
        }
        const n = toNumber(val);
        if (isFormulaError(n)) {
          return createError(FormulaErrorType.VALUE, `${functionName} requires numeric values`);
        }
        numRow.push(n);
      }
      numeric.push(numRow);
    }
    return numeric;
  }

  if (node.type !== ASTNodeType.RANGE) {
    const scalar = evaluateNode(node);
    if (isFormulaError(scalar)) return scalar;
    return createError(FormulaErrorType.VALUE, `${functionName} requires a cell range or array`);
  }

  const range = node as RangeNode;
  const startCol = Math.min(columnLetterToIndex(range.start.column), columnLetterToIndex(range.end.column));
  const endCol = Math.max(columnLetterToIndex(range.start.column), columnLetterToIndex(range.end.column));
  const startRow = Math.min(range.start.row, range.end.row);
  const endRow = Math.max(range.start.row, range.end.row);

  const rows = endRow - startRow + 1;
  const cols = endCol - startCol + 1;

  if (requireSquare && rows !== cols) {
    return createError(FormulaErrorType.VALUE, `${functionName} requires a square matrix`);
  }

  const matrix: number[][] = [];

  for (let row = startRow - 1; row <= endRow - 1; row++) {
    const values: number[] = [];
    for (let col = startCol; col <= endCol; col++) {
      const value = getCellValue(row, col);
      if (isFormulaError(value)) return value;
      if (value === null || value === '') {
        return createError(FormulaErrorType.VALUE, `${functionName} requires numeric values`);
      }
      const numericValue = toNumber(value);
      if (isFormulaError(numericValue)) {
        return createError(FormulaErrorType.VALUE, `${functionName} requires numeric values`);
      }
      values.push(numericValue);
    }
    matrix.push(values);
  }

  return matrix;
}

function invertMatrix(matrix: number[][]): number[][] | FormulaError {
  const size = matrix.length;
  const augmented = matrix.map((row, rowIndex) => [
    ...row.map((value) => value),
    ...Array.from({ length: size }, (_, colIndex) => (rowIndex === colIndex ? 1 : 0)),
  ]);

  for (let pivotIndex = 0; pivotIndex < size; pivotIndex++) {
    let bestRow = pivotIndex;
    let bestValue = Math.abs(augmented[pivotIndex][pivotIndex]);

    for (let row = pivotIndex + 1; row < size; row++) {
      const candidate = Math.abs(augmented[row][pivotIndex]);
      if (candidate > bestValue) {
        bestValue = candidate;
        bestRow = row;
      }
    }

    if (bestValue < 1e-12) {
      return createError(FormulaErrorType.NUM, 'Matrix is singular');
    }

    if (bestRow !== pivotIndex) {
      [augmented[pivotIndex], augmented[bestRow]] = [augmented[bestRow], augmented[pivotIndex]];
    }

    const pivot = augmented[pivotIndex][pivotIndex];
    for (let col = 0; col < size * 2; col++) {
      augmented[pivotIndex][col] /= pivot;
    }

    for (let row = 0; row < size; row++) {
      if (row === pivotIndex) continue;
      const factor = augmented[row][pivotIndex];
      if (factor === 0) continue;
      for (let col = 0; col < size * 2; col++) {
        augmented[row][col] -= factor * augmented[pivotIndex][col];
      }
    }
  }

  return augmented.map((row) =>
    row.slice(size).map((value) => {
      if (Math.abs(value) < 1e-12) return 0;
      return value;
    }),
  );
}

function determinant(matrix: number[][]): number | FormulaError {
  const size = matrix.length;
  const working = matrix.map((row) => [...row]);
  let det = 1;
  let sign = 1;

  for (let pivotIndex = 0; pivotIndex < size; pivotIndex++) {
    let bestRow = pivotIndex;
    let bestValue = Math.abs(working[pivotIndex][pivotIndex]);

    for (let row = pivotIndex + 1; row < size; row++) {
      const candidate = Math.abs(working[row][pivotIndex]);
      if (candidate > bestValue) {
        bestValue = candidate;
        bestRow = row;
      }
    }

    if (bestValue < 1e-12) return 0;
    if (bestRow !== pivotIndex) {
      [working[pivotIndex], working[bestRow]] = [working[bestRow], working[pivotIndex]];
      sign *= -1;
    }

    const pivot = working[pivotIndex][pivotIndex];
    det *= pivot;

    for (let row = pivotIndex + 1; row < size; row++) {
      const factor = working[row][pivotIndex] / pivot;
      for (let col = pivotIndex; col < size; col++) {
        working[row][col] -= factor * working[pivotIndex][col];
      }
    }
  }

  return det * sign;
}

function multiplyMatrices(left: number[][], right: number[][]): number[][] | FormulaError {
  const leftCols = left[0]?.length ?? 0;
  const rightRows = right.length;
  const rightCols = right[0]?.length ?? 0;

  if (leftCols !== rightRows) {
    return createError(FormulaErrorType.VALUE, 'MMULT array dimensions must match');
  }

  const result = Array.from({ length: left.length }, () =>
    Array.from({ length: rightCols }, () => 0),
  );

  for (let row = 0; row < left.length; row++) {
    for (let col = 0; col < rightCols; col++) {
      let sum = 0;
      for (let index = 0; index < leftCols; index++) {
        sum += left[row][index] * right[index][col];
      }
      result[row][col] = Math.abs(sum) < 1e-12 ? 0 : sum;
    }
  }

  return result;
}

function toMatrixResult(values: number[][]): FormulaMatrix {
  return {
    kind: 'matrix',
    values,
    rows: values.length,
    cols: values[0]?.length ?? 0,
  };
}

const MINVERSE: FunctionDefinition = {
  name: 'MINVERSE',
  minArgs: 1,
  maxArgs: 1,
  description: 'Returns the matrix inverse of an array',
  calculate: () => createError(FormulaErrorType.VALUE, 'MINVERSE requires a cell range'),
  calculateWithRanges: (
    args: ASTNode[],
    expandRange: RangeExpander,
    evaluateNode: NodeEvaluator,
    getCellValue: CellValueGetter,
  ): FormulaValue | FormulaMatrix => {
    const matrix = buildNumericMatrix(args[0], expandRange, evaluateNode, getCellValue, {
      functionName: 'MINVERSE',
      requireSquare: true,
    });
    if (isFormulaError(matrix)) return matrix;

    const inverse = invertMatrix(matrix);
    if (isFormulaError(inverse)) return inverse;

    return toMatrixResult(inverse);
  },
};

const MDETERM: FunctionDefinition = {
  name: 'MDETERM',
  minArgs: 1,
  maxArgs: 1,
  description: 'Returns the matrix determinant of an array',
  calculate: () => createError(FormulaErrorType.VALUE, 'MDETERM requires a cell range'),
  calculateWithRanges: (
    args: ASTNode[],
    expandRange: RangeExpander,
    evaluateNode: NodeEvaluator,
    getCellValue: CellValueGetter,
  ): FormulaValue => {
    const matrix = buildNumericMatrix(args[0], expandRange, evaluateNode, getCellValue, {
      functionName: 'MDETERM',
      requireSquare: true,
    });
    if (isFormulaError(matrix)) return matrix;

    const det = determinant(matrix);
    if (isFormulaError(det)) return det;
    return det;
  },
};

const MMULT: FunctionDefinition = {
  name: 'MMULT',
  minArgs: 2,
  maxArgs: 2,
  description: 'Returns the matrix product of two arrays',
  calculate: () => createError(FormulaErrorType.VALUE, 'MMULT requires cell ranges'),
  calculateWithRanges: (
    args: ASTNode[],
    expandRange: RangeExpander,
    evaluateNode: NodeEvaluator,
    getCellValue: CellValueGetter,
  ): FormulaValue | FormulaMatrix => {
    const left = buildNumericMatrix(args[0], expandRange, evaluateNode, getCellValue, {
      functionName: 'MMULT',
      requireSquare: false,
    });
    if (isFormulaError(left)) return left;
    const right = buildNumericMatrix(args[1], expandRange, evaluateNode, getCellValue, {
      functionName: 'MMULT',
      requireSquare: false,
    });
    if (isFormulaError(right)) return right;

    const product = multiplyMatrices(left, right);
    if (isFormulaError(product)) return product;
    return toMatrixResult(product);
  },
};

const MUNIT: FunctionDefinition = {
  name: 'MUNIT',
  minArgs: 1,
  maxArgs: 1,
  description: 'Returns the unit matrix for the dimension specified',
  calculate: (args) => {
    const size = toNumber(args[0]);
    if (isFormulaError(size)) return size;
    const dimension = Math.floor(size);
    if (dimension < 1) {
      return createError(FormulaErrorType.VALUE, 'MUNIT requires a positive integer');
    }
    return toMatrixResult(
      Array.from({ length: dimension }, (_, row) =>
        Array.from({ length: dimension }, (_, col) => (row === col ? 1 : 0)),
      ),
    );
  },
};

export const matrixFunctions: FunctionDefinition[] = [MDETERM, MINVERSE, MMULT, MUNIT];

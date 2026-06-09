/**
 * Array manipulation formula functions: CHOOSECOLS, CHOOSEROWS, DROP, EXPAND,
 * FILTER, HSTACK, SORT, SORTBY, TAKE, TOCOL, TOROW, TRANSPOSE, TRIMRANGE,
 * UNIQUE, VSTACK, WRAPCOLS, WRAPROWS
 */

import {
  FunctionDefinition,
  FormulaErrorType,
  FormulaResult,
  FormulaValue,
  createError,
  isFormulaError,
  toNumber,
} from '../types';
import type { FormulaArrayValue } from '../types';
import {
  compareValues,
  isBlankValue,
  matrixFromNode,
  normalizeIndex,
  scalarFromResult,
  toMatrixDimensions,
  toMatrixResult,
  blankMatrix,
  truthy,
} from './lookup-utils';

const CHOOSECOLS: FunctionDefinition = {
  name: 'CHOOSECOLS',
  minArgs: 2,
  maxArgs: 255,
  description: 'Returns selected columns from an array',
  calculate: () => createError(FormulaErrorType.VALUE),
  calculateWithRanges: (args, _expandRange, evaluateNode, getCellValue) => {
    const source = matrixFromNode(args[0], evaluateNode, getCellValue);
    if (isFormulaError(source)) return source;
    const { cols } = toMatrixDimensions(source);
    const selectedIndexes: number[] = [];

    for (const arg of args.slice(1)) {
      const index = normalizeIndex(scalarFromResult(evaluateNode(arg) as FormulaResult), cols, 'column_num');
      if (isFormulaError(index)) return index;
      if (index < 1 || index > cols) {
        return createError(FormulaErrorType.VALUE, 'column_num is out of range');
      }
      selectedIndexes.push(index - 1);
    }

    return toMatrixResult(
      source.map((row) => selectedIndexes.map((index) => row[index] ?? null)),
    );
  },
};

const CHOOSEROWS: FunctionDefinition = {
  name: 'CHOOSEROWS',
  minArgs: 2,
  maxArgs: 255,
  description: 'Returns selected rows from an array',
  calculate: () => createError(FormulaErrorType.VALUE),
  calculateWithRanges: (args, _expandRange, evaluateNode, getCellValue) => {
    const source = matrixFromNode(args[0], evaluateNode, getCellValue);
    if (isFormulaError(source)) return source;
    const { rows } = toMatrixDimensions(source);
    const selectedIndexes: number[] = [];

    for (const arg of args.slice(1)) {
      const index = normalizeIndex(scalarFromResult(evaluateNode(arg) as FormulaResult), rows, 'row_num');
      if (isFormulaError(index)) return index;
      if (index < 1 || index > rows) {
        return createError(FormulaErrorType.VALUE, 'row_num is out of range');
      }
      selectedIndexes.push(index - 1);
    }

    return toMatrixResult(selectedIndexes.map((index) => [...(source[index] ?? [])]));
  },
};

const DROP: FunctionDefinition = {
  name: 'DROP',
  minArgs: 2,
  maxArgs: 3,
  description: 'Drops rows or columns from an array',
  calculate: () => createError(FormulaErrorType.VALUE),
  calculateWithRanges: (args, _expandRange, evaluateNode, getCellValue) => {
    const source = matrixFromNode(args[0], evaluateNode, getCellValue);
    if (isFormulaError(source)) return source;

    const rowCount = source.length;
    const colCount = source[0]?.length ?? 0;
    const rowsArg = toNumber(scalarFromResult(evaluateNode(args[1]) as FormulaResult));
    if (isFormulaError(rowsArg)) return rowsArg;
    const colsArg = args[2] !== undefined
      ? toNumber(scalarFromResult(evaluateNode(args[2]) as FormulaResult))
      : 0;
    if (isFormulaError(colsArg)) return colsArg;

    const startRow = rowsArg >= 0 ? Math.floor(rowsArg) : 0;
    const endRow = rowsArg >= 0 ? rowCount : rowCount + Math.floor(rowsArg);
    const startCol = colsArg >= 0 ? Math.floor(colsArg) : 0;
    const endCol = colsArg >= 0 ? colCount : colCount + Math.floor(colsArg);

    const trimmed = source
      .slice(Math.max(0, startRow), Math.max(Math.max(0, startRow), endRow))
      .map((row) => row.slice(Math.max(0, startCol), Math.max(Math.max(0, startCol), endCol)));

    if (trimmed.length === 0 || trimmed[0]?.length === 0) {
      return createError(FormulaErrorType.CALC, 'DROP resulted in an empty array');
    }

    return toMatrixResult(trimmed);
  },
};

const EXPAND: FunctionDefinition = {
  name: 'EXPAND',
  minArgs: 3,
  maxArgs: 4,
  description: 'Expands an array to the specified dimensions',
  calculate: () => createError(FormulaErrorType.VALUE),
  calculateWithRanges: (args, _expandRange, evaluateNode, getCellValue) => {
    const source = matrixFromNode(args[0], evaluateNode, getCellValue);
    if (isFormulaError(source)) return source;

    const rows = toNumber(scalarFromResult(evaluateNode(args[1]) as FormulaResult));
    const cols = toNumber(scalarFromResult(evaluateNode(args[2]) as FormulaResult));
    if (isFormulaError(rows)) return rows;
    if (isFormulaError(cols)) return cols;

    const targetRows = Math.floor(rows);
    const targetCols = Math.floor(cols);
    if (targetRows < source.length || targetCols < (source[0]?.length ?? 0)) {
      return createError(FormulaErrorType.VALUE, 'Target dimensions must be larger than the source');
    }

    const padWith = args[3] !== undefined
      ? scalarFromResult(evaluateNode(args[3]) as FormulaResult)
      : createError(FormulaErrorType.NA, 'Padded cell');

    const result = Array.from({ length: targetRows }, (_, rowIndex) =>
      Array.from({ length: targetCols }, (_, colIndex) => source[rowIndex]?.[colIndex] ?? padWith),
    );
    return toMatrixResult(result);
  },
};

const FILTER: FunctionDefinition = {
  name: 'FILTER',
  minArgs: 2,
  maxArgs: 3,
  description: 'Filters an array using a Boolean include array',
  calculate: () => createError(FormulaErrorType.VALUE),
  calculateWithRanges: (args, _expandRange, evaluateNode, getCellValue) => {
    const source = matrixFromNode(args[0], evaluateNode, getCellValue);
    const include = matrixFromNode(args[1], evaluateNode, getCellValue);
    if (isFormulaError(source)) return source;
    if (isFormulaError(include)) return include;

    const rowCount = source.length;
    const colCount = source[0]?.length ?? 0;
    // HyperFormula: no results → #CALC! (if no if_empty arg provided), dimension mismatch → #NA!
    const ifEmpty = args[2] !== undefined
      ? scalarFromResult(evaluateNode(args[2]) as FormulaResult)
      : createError(FormulaErrorType.CALC, 'FILTER returned no results');

    const includeRows = include.length;
    const includeCols = include[0]?.length ?? 0;
    const canFilterRows = includeRows === rowCount;
    const canFilterCols = includeCols === colCount;

    // When both dimensions match (e.g. 1×5 source with 1×5 include), decide by shape:
    // row-like include (wider than tall) → column filter; column-like → row filter
    const shouldFilterRows = canFilterRows && (!canFilterCols || includeCols <= includeRows);

    if (shouldFilterRows) {
      // include matches source rows → filter rows (use first col of each include row)
      const filteredRows = source.filter((_, index) => {
        const result = truthy(include[index]?.[0] ?? include[index]?.find((value) => value !== null) ?? false);
        return !isFormulaError(result) && result;
      });
      return filteredRows.length > 0 ? toMatrixResult(filteredRows) : ifEmpty;
    }

    if (canFilterCols) {
      // include matches source columns → filter columns (use first row of include)
      const keepColumns = (include[0] ?? []).map((value) => {
        const result = truthy(value);
        return !isFormulaError(result) && result;
      });
      const filteredCols = source.map((row) => row.filter((_, index) => keepColumns[index]));
      return filteredCols[0]?.length ? toMatrixResult(filteredCols) : ifEmpty;
    }

    // Excel: include-array dimension mismatch → #VALUE!
    return createError(FormulaErrorType.VALUE, 'include array dimensions must match the source');
  },
};

const HSTACK: FunctionDefinition = {
  name: 'HSTACK',
  minArgs: 1,
  maxArgs: 255,
  description: 'Stacks arrays horizontally',
  calculate: () => createError(FormulaErrorType.VALUE),
  calculateWithRanges: (args, _expandRange, evaluateNode, getCellValue) => {
    const matrices: FormulaValue[][][] = [];
    let maxRows = 0;
    for (const arg of args) {
      const matrix = matrixFromNode(arg, evaluateNode, getCellValue);
      if (isFormulaError(matrix)) return matrix;
      matrices.push(matrix);
      maxRows = Math.max(maxRows, matrix.length);
    }

    const result = Array.from({ length: maxRows }, (_, rowIndex) => {
      const values: FormulaValue[] = [];
      for (const matrix of matrices) {
        const width = matrix[0]?.length ?? 0;
        if (!matrix[rowIndex]) {
          values.push(...Array.from({ length: width }, () => createError(FormulaErrorType.NA)));
          continue;
        }
        values.push(...matrix[rowIndex]);
      }
      return values;
    });
    return toMatrixResult(result);
  },
};

const SORT: FunctionDefinition = {
  name: 'SORT',
  minArgs: 1,
  maxArgs: 4,
  description: 'Sorts the contents of an array',
  calculate: () => createError(FormulaErrorType.VALUE),
  calculateWithRanges: (args, _expandRange, evaluateNode, getCellValue) => {
    const source = matrixFromNode(args[0], evaluateNode, getCellValue);
    if (isFormulaError(source)) return source;
    if (source.length === 0 || source[0]?.length === 0) {
      return createError(FormulaErrorType.CALC, 'SORT cannot operate on an empty array');
    }
    const sortIndex = args[1] !== undefined
      ? toNumber(scalarFromResult(evaluateNode(args[1]) as FormulaResult))
      : 1;
    if (isFormulaError(sortIndex)) return sortIndex;
    const sortOrder = args[2] !== undefined
      ? toNumber(scalarFromResult(evaluateNode(args[2]) as FormulaResult))
      : 1;
    if (isFormulaError(sortOrder)) return sortOrder;
    const byCol = args[3] !== undefined
      ? truthy(scalarFromResult(evaluateNode(args[3]) as FormulaResult))
      : false;
    if (isFormulaError(byCol)) return byCol;

    // Excel: sort_index must be within the sorted dimension (1..N), else #VALUE!
    // (it's NOT silently clamped). byCol sorts across rows, otherwise columns.
    const sortDim = byCol ? source.length : source[0]?.length ?? 0;
    if (Math.floor(sortIndex) < 1 || Math.floor(sortIndex) > sortDim) {
      return createError(FormulaErrorType.VALUE, 'sort_index is out of range');
    }

    if (byCol) {
      const rowIndex = Math.max(0, Math.floor(sortIndex) - 1);
      const columnIndexes = source[0]?.map((_, index) => index) ?? [];
      columnIndexes.sort((leftIndex, rightIndex) => {
        const comparison = compareValues(
          source[rowIndex]?.[leftIndex] ?? null,
          source[rowIndex]?.[rightIndex] ?? null,
        );
        // sort_order > 0 = ascending, ≤ 0 = descending
        return sortOrder > 0 ? comparison : -comparison;
      });
      return toMatrixResult(
        source.map((row) => columnIndexes.map((index) => row[index] ?? null)),
      );
    }

    const columnIndexValue = Math.max(0, Math.floor(sortIndex) - 1);
    const sortedRows = [...source];
    sortedRows.sort((leftRow, rightRow) => {
      const comparison = compareValues(
        leftRow[columnIndexValue] ?? null,
        rightRow[columnIndexValue] ?? null,
      );
      // sort_order > 0 = ascending, ≤ 0 = descending
      return sortOrder > 0 ? comparison : -comparison;
    });
    return toMatrixResult(sortedRows);
  },
};

const SORTBY: FunctionDefinition = {
  name: 'SORTBY',
  minArgs: 2,
  maxArgs: 255,
  description: 'Sorts the contents of a range based on values in another range',
  calculate: () => createError(FormulaErrorType.VALUE),
  calculateWithRanges: (args, _expandRange, evaluateNode, getCellValue) => {
    const source = matrixFromNode(args[0], evaluateNode, getCellValue);
    if (isFormulaError(source)) return source;
    if (source.length === 0 || source[0]?.length === 0) {
      return createError(FormulaErrorType.CALC, 'SORTBY cannot operate on an empty array');
    }

    const keys: Array<{ byArray: FormulaValue[][]; sortOrder: number }> = [];
    for (let index = 1; index < args.length; index += 2) {
      const byArray = matrixFromNode(args[index], evaluateNode, getCellValue);
      if (isFormulaError(byArray)) return byArray;
      const sortOrderRaw = args[index + 1] !== undefined
        ? toNumber(scalarFromResult(evaluateNode(args[index + 1]) as FormulaResult))
        : 1;
      if (isFormulaError(sortOrderRaw)) return sortOrderRaw;
      keys.push({ byArray, sortOrder: sortOrderRaw });
    }

    const rowCount = source.length;
    const colCount = source[0]?.length ?? 0;

    // Validate all sort keys have compatible dimensions with source.
    // Each key must be a 1D vector: either a column vector (N×1) matching source rows,
    // or a row vector (1×M) matching source columns.
    // All keys must agree on the sort orientation.
    let sortOrientation: 'row' | 'col' | null = null;
    for (const key of keys) {
      const keyRows = key.byArray.length;
      const keyCols = key.byArray[0]?.length ?? 0;
      const isRowKey = keyRows === rowCount && keyCols === 1;
      const isColKey = keyCols === colCount && keyRows === 1;
      // When source is a single row/col vector, both may be true — resolve by shape
      let keyOrientation: 'row' | 'col' | null = null;
      if (isRowKey && isColKey) {
        // Ambiguous (e.g. 1×1): prefer row sort
        keyOrientation = 'row';
      } else if (isRowKey) {
        keyOrientation = 'row';
      } else if (isColKey) {
        keyOrientation = 'col';
      } else {
        // Key is not a 1D vector with matching dimension
        return createError(FormulaErrorType.VALUE, 'SORTBY sort key dimensions must align with the source array');
      }
      if (sortOrientation === null) {
        sortOrientation = keyOrientation;
      } else if (sortOrientation !== keyOrientation) {
        return createError(FormulaErrorType.VALUE, 'SORTBY sort key dimensions must align with the source array');
      }
    }

    if (sortOrientation === 'col') {
      const columnIndexes = Array.from({ length: colCount }, (_, index) => index);
      columnIndexes.sort((leftIndex, rightIndex) => {
        for (const key of keys) {
          const comparison = compareValues(
            key.byArray[0]?.[leftIndex] ?? null,
            key.byArray[0]?.[rightIndex] ?? null,
          );
          if (comparison !== 0) {
            return key.sortOrder > 0 ? comparison : -comparison;
          }
        }
        return 0;
      });
      return toMatrixResult(source.map((row) => columnIndexes.map((index) => row[index] ?? null)));
    }

    const sortedRows = [...source];
    sortedRows.sort((leftRow, rightRow) => {
      const leftIndex = source.indexOf(leftRow);
      const rightIndex = source.indexOf(rightRow);
      for (const key of keys) {
        const comparison = compareValues(
          key.byArray[leftIndex]?.[0] ?? null,
          key.byArray[rightIndex]?.[0] ?? null,
        );
        if (comparison !== 0) {
          return key.sortOrder > 0 ? comparison : -comparison;
        }
      }
      return 0;
    });
    return toMatrixResult(sortedRows);
  },
};

const TAKE: FunctionDefinition = {
  name: 'TAKE',
  minArgs: 2,
  maxArgs: 3,
  description: 'Returns a specified number of rows or columns from the start or end of an array',
  calculate: () => createError(FormulaErrorType.VALUE),
  calculateWithRanges: (args, _expandRange, evaluateNode, getCellValue) => {
    const source = matrixFromNode(args[0], evaluateNode, getCellValue);
    if (isFormulaError(source)) return source;

    const rowCount = source.length;
    const colCount = source[0]?.length ?? 0;
    const rowsArg = toNumber(scalarFromResult(evaluateNode(args[1]) as FormulaResult));
    if (isFormulaError(rowsArg)) return rowsArg;
    const colsArg = args[2] !== undefined
      ? toNumber(scalarFromResult(evaluateNode(args[2]) as FormulaResult))
      : colCount;
    if (isFormulaError(colsArg)) return colsArg;

    const rows = Math.min(rowCount, Math.abs(Math.floor(rowsArg)));
    const cols = Math.min(colCount, Math.abs(Math.floor(colsArg)));
    if (rows === 0 || cols === 0) {
      return createError(FormulaErrorType.CALC, 'TAKE resulted in an empty array');
    }
    const rowSlice = rowsArg >= 0 ? source.slice(0, rows) : source.slice(Math.max(0, rowCount - rows));
    const result = rowSlice.map((row) =>
      colsArg >= 0 ? row.slice(0, cols) : row.slice(Math.max(0, colCount - cols)),
    );
    return toMatrixResult(result);
  },
};

function toIgnoreMode(value: FormulaValue): number | ReturnType<typeof createError> {
  if (value === undefined || value === null || value === '') return 0;
  const numeric = toNumber(value);
  if (isFormulaError(numeric)) return numeric;
  return Math.floor(numeric);
}

function shouldIgnoreValue(value: FormulaValue, mode: number): boolean {
  const blank = isBlankValue(value);
  const error = isFormulaError(value);
  if (mode === 1) return blank;
  if (mode === 2) return error;
  if (mode === 3) return blank || error;
  return false;
}

function flattenByOrientation(
  matrix: FormulaValue[][],
  byColumn: boolean,
  ignoreMode: number,
): FormulaArrayValue {
  const values: FormulaArrayValue = [];
  if (byColumn) {
    const colCount = matrix[0]?.length ?? 0;
    for (let col = 0; col < colCount; col += 1) {
      for (let row = 0; row < matrix.length; row += 1) {
        const value = matrix[row]?.[col] ?? null;
        if (!shouldIgnoreValue(value, ignoreMode)) values.push(value);
      }
    }
    return values;
  }

  for (const row of matrix) {
    for (const value of row) {
      if (!shouldIgnoreValue(value, ignoreMode)) values.push(value);
    }
  }
  return values;
}

const TOCOL: FunctionDefinition = {
  name: 'TOCOL',
  minArgs: 1,
  maxArgs: 3,
  description: 'Returns the array in a single column',
  calculate: () => createError(FormulaErrorType.VALUE),
  calculateWithRanges: (args, _expandRange, evaluateNode, getCellValue) => {
    const source = matrixFromNode(args[0], evaluateNode, getCellValue);
    if (isFormulaError(source)) return source;
    const ignoreMode = toIgnoreMode(
      args[1] !== undefined ? scalarFromResult(evaluateNode(args[1]) as FormulaResult) : 0,
    );
    if (isFormulaError(ignoreMode)) return ignoreMode;
    const byColumn = args[2] !== undefined
      ? truthy(scalarFromResult(evaluateNode(args[2]) as FormulaResult))
      : false;
    if (isFormulaError(byColumn)) return byColumn;

    const values = flattenByOrientation(source, byColumn, ignoreMode);
    return toMatrixResult(values.map((value) => [value]));
  },
};

const TOROW: FunctionDefinition = {
  name: 'TOROW',
  minArgs: 1,
  maxArgs: 3,
  description: 'Returns the array in a single row',
  calculate: () => createError(FormulaErrorType.VALUE),
  calculateWithRanges: (args, _expandRange, evaluateNode, getCellValue) => {
    const source = matrixFromNode(args[0], evaluateNode, getCellValue);
    if (isFormulaError(source)) return source;
    const ignoreMode = toIgnoreMode(
      args[1] !== undefined ? scalarFromResult(evaluateNode(args[1]) as FormulaResult) : 0,
    );
    if (isFormulaError(ignoreMode)) return ignoreMode;
    const byColumn = args[2] !== undefined
      ? truthy(scalarFromResult(evaluateNode(args[2]) as FormulaResult))
      : false;
    if (isFormulaError(byColumn)) return byColumn;

    const values = flattenByOrientation(source, byColumn, ignoreMode);
    return toMatrixResult([values]);
  },
};

const TRANSPOSE_FN: FunctionDefinition = {
  name: 'TRANSPOSE',
  minArgs: 1,
  maxArgs: 1,
  description: 'Returns the transpose of an array',
  calculate: () => createError(FormulaErrorType.VALUE),
  calculateWithRanges: (args, _expandRange, evaluateNode, getCellValue) => {
    const source = matrixFromNode(args[0], evaluateNode, getCellValue);
    if (isFormulaError(source)) return source;
    const rows = source.length;
    const cols = source[0]?.length ?? 0;
    const result = Array.from({ length: cols }, (_, colIndex) =>
      Array.from({ length: rows }, (_, rowIndex) => source[rowIndex]?.[colIndex] ?? null),
    );
    return toMatrixResult(result);
  },
};

const TRIMRANGE: FunctionDefinition = {
  name: 'TRIMRANGE',
  minArgs: 1,
  maxArgs: 1,
  description: 'Removes empty outer rows and columns from a range',
  calculate: () => createError(FormulaErrorType.VALUE),
  calculateWithRanges: (args, _expandRange, evaluateNode, getCellValue) => {
    const source = matrixFromNode(args[0], evaluateNode, getCellValue);
    if (isFormulaError(source)) return source;

    let top = 0;
    let bottom = source.length - 1;
    let left = 0;
    let right = (source[0]?.length ?? 1) - 1;

    while (top <= bottom && source[top]?.every(isBlankValue)) top += 1;
    while (bottom >= top && source[bottom]?.every(isBlankValue)) bottom -= 1;
    while (
      left <= right &&
      source.every((row, rowIndex) => (rowIndex < top || rowIndex > bottom ? true : isBlankValue(row[left] ?? null)))
    ) {
      left += 1;
    }
    while (
      right >= left &&
      source.every((row, rowIndex) => (rowIndex < top || rowIndex > bottom ? true : isBlankValue(row[right] ?? null)))
    ) {
      right -= 1;
    }

    if (top > bottom || left > right) {
      return blankMatrix();
    }

    return toMatrixResult(
      source.slice(top, bottom + 1).map((row) => row.slice(left, right + 1)),
    );
  },
};

const UNIQUE: FunctionDefinition = {
  name: 'UNIQUE',
  minArgs: 1,
  maxArgs: 3,
  description: 'Returns unique rows or columns from an array',
  calculate: () => createError(FormulaErrorType.VALUE),
  calculateWithRanges: (args, _expandRange, evaluateNode, getCellValue) => {
    const source = matrixFromNode(args[0], evaluateNode, getCellValue);
    if (isFormulaError(source)) return source;
    const byCol = args[1] !== undefined
      ? truthy(scalarFromResult(evaluateNode(args[1]) as FormulaResult))
      : false;
    if (isFormulaError(byCol)) return byCol;
    const exactlyOnce = args[2] !== undefined
      ? truthy(scalarFromResult(evaluateNode(args[2]) as FormulaResult))
      : false;
    if (isFormulaError(exactlyOnce)) return exactlyOnce;

    const serialize = (vals: FormulaArrayValue): string =>
      JSON.stringify(vals.map((value) => {
        if (isFormulaError(value)) return `error:${value.type}`;
        if (typeof value === 'string') return `string:${value.toUpperCase()}`;
        if (typeof value === 'boolean') return `boolean:${value ? 1 : 0}`;
        if (value === null) return 'null:';
        return `number:${String(value)}`;
      }));

    if (byCol) {
      const colCount = source[0]?.length ?? 0;
      const columns = Array.from({ length: colCount }, (_, i) => source.map((row) => row[i] ?? null));
      const counts = new Map<string, number>();
      columns.forEach((col) => counts.set(serialize(col), (counts.get(serialize(col)) ?? 0) + 1));
      const filtered = columns.filter((col) => exactlyOnce ? (counts.get(serialize(col)) ?? 0) === 1 : true);
      const uniqueColumns = exactlyOnce
        ? filtered
        : filtered.filter((col, i) =>
            filtered.findIndex((c) => serialize(c) === serialize(col)) === i,
          );
      if (!uniqueColumns.length) return createError(FormulaErrorType.CALC, 'UNIQUE returned no results');
      const result = source.map((_, rowIndex) => uniqueColumns.map((col) => col[rowIndex] ?? null));
      return toMatrixResult(result);
    }

    const counts = new Map<string, number>();
    source.forEach((row) => counts.set(serialize(row), (counts.get(serialize(row)) ?? 0) + 1));
    const filteredRows = source.filter((row, index) => {
      const count = counts.get(serialize(row)) ?? 0;
      if (exactlyOnce) return count === 1;
      return source.findIndex((candidate) => serialize(candidate) === serialize(row)) === index;
    });
    if (!filteredRows.length) return createError(FormulaErrorType.CALC, 'UNIQUE returned no results');
    return toMatrixResult(filteredRows);
  },
};

const VSTACK: FunctionDefinition = {
  name: 'VSTACK',
  minArgs: 1,
  maxArgs: 255,
  description: 'Stacks arrays vertically',
  calculate: () => createError(FormulaErrorType.VALUE),
  calculateWithRanges: (args, _expandRange, evaluateNode, getCellValue) => {
    const matrices: FormulaValue[][][] = [];
    let maxCols = 0;
    for (const arg of args) {
      const matrix = matrixFromNode(arg, evaluateNode, getCellValue);
      if (isFormulaError(matrix)) return matrix;
      matrices.push(matrix);
      maxCols = Math.max(maxCols, matrix[0]?.length ?? 0);
    }

    const result: FormulaValue[][] = [];
    for (const matrix of matrices) {
      for (const row of matrix) {
        result.push([
          ...row,
          ...Array.from({ length: Math.max(0, maxCols - row.length) }, () => createError(FormulaErrorType.NA)),
        ]);
      }
    }
    return toMatrixResult(result);
  },
};

function wrapValuesAsColumns(values: FormulaArrayValue, wrapCount: number, padWith: FormulaValue): FormulaValue[][] {
  const columnCount = Math.ceil(values.length / wrapCount);
  return Array.from({ length: wrapCount }, (_, rowIndex) =>
    Array.from({ length: columnCount }, (_, colIndex) => values[colIndex * wrapCount + rowIndex] ?? padWith),
  );
}

function wrapValuesAsRows(values: FormulaArrayValue, wrapCount: number, padWith: FormulaValue): FormulaValue[][] {
  const rowCount = Math.ceil(values.length / wrapCount);
  return Array.from({ length: rowCount }, (_, rowIndex) =>
    Array.from({ length: wrapCount }, (_, colIndex) => values[rowIndex * wrapCount + colIndex] ?? padWith),
  );
}

const WRAPCOLS: FunctionDefinition = {
  name: 'WRAPCOLS',
  minArgs: 2,
  maxArgs: 3,
  description: 'Wraps a row or column vector after a specified number of elements',
  calculate: () => createError(FormulaErrorType.VALUE),
  calculateWithRanges: (args, _expandRange, evaluateNode, getCellValue) => {
    const source = matrixFromNode(args[0], evaluateNode, getCellValue);
    if (isFormulaError(source)) return source;
    const wrapCount = toNumber(scalarFromResult(evaluateNode(args[1]) as FormulaResult));
    if (isFormulaError(wrapCount)) return wrapCount;
    if (wrapCount < 1) return createError(FormulaErrorType.VALUE, 'wrap_count must be greater than zero');
    const padWith = args[2] !== undefined
      ? scalarFromResult(evaluateNode(args[2]) as FormulaResult)
      : createError(FormulaErrorType.NA);
    const values = source.flat();
    return toMatrixResult(wrapValuesAsColumns(values, Math.floor(wrapCount), padWith));
  },
};

const WRAPROWS: FunctionDefinition = {
  name: 'WRAPROWS',
  minArgs: 2,
  maxArgs: 3,
  description: 'Wraps a row or column vector after a specified number of elements',
  calculate: () => createError(FormulaErrorType.VALUE),
  calculateWithRanges: (args, _expandRange, evaluateNode, getCellValue) => {
    const source = matrixFromNode(args[0], evaluateNode, getCellValue);
    if (isFormulaError(source)) return source;
    const wrapCount = toNumber(scalarFromResult(evaluateNode(args[1]) as FormulaResult));
    if (isFormulaError(wrapCount)) return wrapCount;
    if (wrapCount < 1) return createError(FormulaErrorType.VALUE, 'wrap_count must be greater than zero');
    const padWith = args[2] !== undefined
      ? scalarFromResult(evaluateNode(args[2]) as FormulaResult)
      : createError(FormulaErrorType.NA);
    const values = source.flat();
    return toMatrixResult(wrapValuesAsRows(values, Math.floor(wrapCount), padWith));
  },
};

export const lookupArrayFunctions: FunctionDefinition[] = [
  CHOOSECOLS,
  CHOOSEROWS,
  DROP,
  EXPAND,
  FILTER,
  HSTACK,
  SORT,
  SORTBY,
  TAKE,
  TOCOL,
  TOROW,
  TRANSPOSE_FN,
  TRIMRANGE,
  UNIQUE,
  VSTACK,
  WRAPCOLS,
  WRAPROWS,
];

/**
 * Core Lookup & Reference Functions:
 * ADDRESS, AREAS, CHOOSE, COLUMN, COLUMNS, HLOOKUP, HYPERLINK, IMAGE,
 * INDEX, INDIRECT, LOOKUP, MATCH, OFFSET, ROW, ROWS, VLOOKUP, XLOOKUP, XMATCH
 */

import {
  ASTNodeType,
  FunctionDefinition,
  FormulaErrorType,
  FormulaMatrix,
  FormulaResult,
  FormulaValue,
  createError,
  indexToColumnLetter,
  isFormulaError,
  isFormulaMatrix,
  parseCellReference,
  toNumber,
} from '../types';
import type {
  CellRefNode,
  RangeNode,
  FunctionCallNode,
} from '../types';
import {
  columnIndex,
  findApproximateMatch,
  findApproximateMatchLinear,
  firstColumn,
  firstRow,
  matrixFromNode,
  placeholderError,
  scalarFromResult,
  toMatrixResult,
  truthy,
  hasWildcard,
  valuesEqual,
  vectorFromNode,
  wildcardToRegex,
} from './lookup-utils';
import { lookupArrayFunctions } from './lookup-array';
import { lookupGroupByFunctions } from './lookup-groupby';
import { getCellPositionContext } from '../informationRuntimeContext';

const ADDRESS: FunctionDefinition = {
  name: 'ADDRESS',
  minArgs: 2,
  maxArgs: 5,
  description: 'Creates a cell reference as text',
  calculate: (args) => {
    const rowNum = toNumber(args[0]);
    const colNum = toNumber(args[1]);
    if (isFormulaError(rowNum)) return rowNum;
    if (isFormulaError(colNum)) return colNum;
    if (rowNum < 1 || colNum < 1) {
      return createError(FormulaErrorType.VALUE, 'row_num and column_num must be greater than zero');
    }

    const absNumRaw = args[2] === undefined || args[2] === null || args[2] === ''
      ? 1
      : toNumber(args[2]);
    if (isFormulaError(absNumRaw)) return absNumRaw;
    const absNum = Math.floor(absNumRaw);
    // HyperFormula: abs_num must be 1-4
    if (absNum < 1 || absNum > 4) {
      return createError(FormulaErrorType.VALUE, 'abs_num must be between 1 and 4');
    }

    const a1StyleRaw = args[3] === undefined || args[3] === null || args[3] === ''
      ? true
      : truthy(args[3]);
    if (isFormulaError(a1StyleRaw)) return a1StyleRaw;
    const a1Style = a1StyleRaw !== false;
    const sheetText = args[4];
    const column = indexToColumnLetter(Math.floor(colNum) - 1);

    let reference: string;
    if (a1Style) {
      const absoluteColumn = absNum === 1 || absNum === 3 ? '$' : '';
      const absoluteRow = absNum === 1 || absNum === 2 ? '$' : '';
      reference = `${absoluteColumn}${column}${absoluteRow}${Math.floor(rowNum)}`;
    } else {
      const absoluteRow = absNum === 1 || absNum === 2;
      const absoluteColumn = absNum === 1 || absNum === 3;
      reference = `R${absoluteRow ? Math.floor(rowNum) : `[${Math.floor(rowNum)}]`}C${
        absoluteColumn ? Math.floor(colNum) : `[${Math.floor(colNum)}]`
      }`;
    }

    if (typeof sheetText === 'string' && sheetText.trim()) {
      const escapedSheet = /[\s'!]/.test(sheetText)
        ? `'${sheetText.replace(/'/g, "''")}'`
        : sheetText;
      return `${escapedSheet}!${reference}`;
    }

    return reference;
  },
};

const AREAS: FunctionDefinition = {
  name: 'AREAS',
  minArgs: 1,
  maxArgs: 255,
  description: 'Returns the number of areas in a reference',
  calculate: () => 1,
  calculateWithRanges: (args) => {
    // If the single argument is a __UNION node (from parenthesized union reference),
    // count its children. Otherwise count top-level args.
    if (args.length === 1 && args[0].type === ASTNodeType.FUNCTION_CALL) {
      const fn = args[0] as FunctionCallNode;
      if (fn.name === '__UNION') {
        return fn.args.length;
      }
    }
    return args.length;
  },
};

const CHOOSE: FunctionDefinition = {
  name: 'CHOOSE',
  minArgs: 2,
  maxArgs: 255,
  description: 'Chooses a value from a list',
  calculate: (args) => {
    const index = toNumber(args[0]);
    if (isFormulaError(index)) return index;
    const normalized = Math.floor(index);
    if (normalized < 1 || normalized > args.length - 1) {
      return createError(FormulaErrorType.VALUE, 'index_num is out of range');
    }
    return args[normalized];
  },
  calculateWithRanges: (args, _expandRange, evaluateNode, getCellValue) => {
    const indexRaw = evaluateNode(args[0]) as FormulaResult;

    // Array index: CHOOSE({1,2}, A1:A3, C1:C3) constructs a matrix by selecting
    // each index element's corresponding argument and combining them.
    if (isFormulaMatrix(indexRaw)) {
      const indexMatrix = indexRaw as FormulaMatrix;

      // Process index matrix preserving its 2-D shape:
      // Each cell in the index matrix selects a value/matrix.
      // Results are combined horizontally within each index row,
      // and vertically across index rows, preserving the grid shape.
      const combinedRows: FormulaValue[][] = [];
      for (let r = 0; r < indexMatrix.rows; r++) {
        // Collect selected matrices for this row of the index array
        const rowMatrices: FormulaValue[][][] = [];
        for (let c = 0; c < indexMatrix.cols; c++) {
          const idxVal = toNumber(indexMatrix.values[r]?.[c] ?? null);
          if (isFormulaError(idxVal)) return idxVal;
          const norm = Math.floor(idxVal);
          if (norm < 1 || norm > args.length - 1) {
            return createError(FormulaErrorType.VALUE, 'index_num is out of range');
          }
          const selected = matrixFromNode(args[norm], evaluateNode, getCellValue);
          if (isFormulaError(selected)) return selected;
          rowMatrices.push(selected);
        }
        // Combine horizontally within this index row
        const maxSubRows = Math.max(...rowMatrices.map((m) => m.length));
        for (let sr = 0; sr < maxSubRows; sr++) {
          const row: FormulaValue[] = [];
          for (const mat of rowMatrices) {
            const matRow = mat[sr] ?? [];
            row.push(...matRow);
          }
          combinedRows.push(row);
        }
      }
      return toMatrixResult(combinedRows);
    }

    // Scalar index: CHOOSE(2, A1:A3, B1:B3) → select one argument
    const indexValue = toNumber(indexRaw as FormulaValue);
    if (isFormulaError(indexValue)) return indexValue;
    const normalized = Math.floor(indexValue);
    if (normalized < 1 || normalized > args.length - 1) {
      return createError(FormulaErrorType.VALUE, 'index_num is out of range');
    }
    const selectedArg = args[normalized];
    // If the selected argument is a range, return it as a matrix so aggregate
    // functions like SUM can process the full range
    const matrix = matrixFromNode(selectedArg, evaluateNode, getCellValue);
    if (isFormulaError(matrix)) return matrix;
    if (matrix.length === 1 && matrix[0]?.length === 1) {
      return matrix[0]![0] ?? null;
    }
    return toMatrixResult(matrix);
  },
};

const COLUMN: FunctionDefinition = {
  name: 'COLUMN',
  minArgs: 0,
  maxArgs: 1,
  description: 'Returns the column number of a reference',
  calculate: () => {
    const ctx = getCellPositionContext();
    return ctx !== null ? ctx.currentCol + 1 : 1;
  },
  calculateWithRanges: (args, _expandRange, evaluateNode, getCellValue) => {
    if (args.length === 0) {
      const ctx = getCellPositionContext();
      return ctx !== null ? ctx.currentCol + 1 : 1;
    }
    const ref = args[0];
    if (ref.type === ASTNodeType.CELL_REF) {
      return columnIndex(ref as CellRefNode) + 1;
    }
    if (ref.type === ASTNodeType.RANGE) {
      const range = ref as RangeNode;
      const startCol = Math.min(columnIndex(range.start), columnIndex(range.end));
      const endCol = Math.max(columnIndex(range.start), columnIndex(range.end));
      // Single-column range returns a scalar
      if (startCol === endCol) return startCol + 1;
      // Multi-column range returns a row array of column numbers
      const row: FormulaValue[] = [];
      for (let c = startCol; c <= endCol; c++) {
        row.push(c + 1);
      }
      return toMatrixResult([row]);
    }
    const matrix = matrixFromNode(ref, evaluateNode, getCellValue);
    if (isFormulaError(matrix)) return matrix;
    return 1;
  },
};

const COLUMNS: FunctionDefinition = {
  name: 'COLUMNS',
  minArgs: 1,
  maxArgs: 1,
  description: 'Returns the number of columns in an array or reference',
  calculate: () => createError(FormulaErrorType.VALUE),
  calculateWithRanges: (args, _expandRange, evaluateNode, getCellValue) => {
    const matrix = matrixFromNode(args[0], evaluateNode, getCellValue);
    if (isFormulaError(matrix)) return matrix;
    return matrix[0]?.length ?? 0;
  },
};

const HLOOKUP: FunctionDefinition = {
  name: 'HLOOKUP',
  minArgs: 3,
  maxArgs: 4,
  description: 'Looks in the first row and returns a value',
  calculate: () => createError(FormulaErrorType.VALUE),
  calculateWithRanges: (args, _expandRange, evaluateNode, getCellValue) => {
    const lookupValue = scalarFromResult(evaluateNode(args[0]) as FormulaResult);
    const table = matrixFromNode(args[1], evaluateNode, getCellValue);
    const rowIndex = toNumber(scalarFromResult(evaluateNode(args[2]) as FormulaResult));
    if (isFormulaError(lookupValue)) return lookupValue;
    if (isFormulaError(table)) return table;
    if (isFormulaError(rowIndex)) return rowIndex;

    const matchMode = (args[3] === undefined || args[3].type === ASTNodeType.OMITTED) ? true : truthy(scalarFromResult(evaluateNode(args[3]) as FormulaResult));
    if (isFormulaError(matchMode)) return matchMode;
    const rowIndexFloor = Math.floor(rowIndex);
    // HyperFormula: row_index_num < 1 → #VALUE!, > range height → #REF!
    if (rowIndexFloor < 1) {
      return createError(FormulaErrorType.VALUE, 'row_index_num must be greater than or equal to 1');
    }
    const targetRow = rowIndexFloor - 1;
    if (targetRow >= table.length) {
      return createError(FormulaErrorType.REF, 'row_index_num is out of range');
    }

    const topRow = firstRow(table);
    let matchIndex = -1;
    if (typeof lookupValue === 'string' && hasWildcard(lookupValue)) {
      const regexp = wildcardToRegex(lookupValue);
      matchIndex = topRow.findIndex((v) => typeof v === 'string' && regexp.test(v));
    } else {
      matchIndex = topRow.findIndex((value) => valuesEqual(value, lookupValue));
    }
    if (matchIndex < 0 && matchMode) {
      matchIndex = findApproximateMatch(topRow, lookupValue, 'lte');
    }
    if (matchIndex < 0) {
      return createError(FormulaErrorType.NA, 'Value not found');
    }
    // Excel returns 0 (not blank) for an empty matched cell — parity with VLOOKUP.
    return table[targetRow]?.[matchIndex] ?? 0;
  },
};

const HYPERLINK: FunctionDefinition = {
  name: 'HYPERLINK',
  minArgs: 1,
  maxArgs: 2,
  description: 'Creates a hyperlink',
  calculate: (args) => args[1] ?? args[0] ?? '',
};

const IMAGE: FunctionDefinition = {
  name: 'IMAGE',
  minArgs: 1,
  maxArgs: 5,
  description: 'Embeds an image inside a cell',
  calculate: (args) => args[1] ?? args[0] ?? '',
};

const INDEX_FN: FunctionDefinition = {
  name: 'INDEX',
  minArgs: 2,
  maxArgs: 4,
  description: 'Returns a value or reference from a range',
  calculate: () => createError(FormulaErrorType.VALUE),
  calculateWithRanges: (args, _expandRange, evaluateNode, getCellValue) => {
    const source = matrixFromNode(args[0], evaluateNode, getCellValue);
    if (isFormulaError(source)) return source;

    const rowValue = toNumber(scalarFromResult(evaluateNode(args[1]) as FormulaResult));
    if (isFormulaError(rowValue)) return rowValue;
    const rowIndex = Math.floor(rowValue);

    const columnValue = (args[2] !== undefined && args[2].type !== ASTNodeType.OMITTED)
      ? toNumber(scalarFromResult(evaluateNode(args[2]) as FormulaResult))
      : 1;
    if (isFormulaError(columnValue)) return columnValue;
    const columnIndexValue = Math.floor(columnValue);

    const rowCount = source.length;
    const colCount = source[0]?.length ?? 0;

    // Excel: a negative index is #VALUE!; only too-large is #REF! (handled below).
    if (rowIndex < 0 || columnIndexValue < 0) {
      return createError(FormulaErrorType.VALUE, 'row_num/column_num cannot be negative');
    }

    if (rowIndex === 0 && columnIndexValue === 0) {
      return createError(FormulaErrorType.VALUE, 'row_num and column_num cannot both be zero');
    }

    if (rowIndex === 0) {
      if (columnIndexValue < 1 || columnIndexValue > colCount) {
        return createError(FormulaErrorType.REF, 'column_num is out of range');
      }
      return toMatrixResult(source.map((row) => [row[columnIndexValue - 1] ?? null]));
    }

    if (columnIndexValue === 0) {
      if (rowIndex < 1 || rowIndex > rowCount) {
        return createError(FormulaErrorType.REF, 'row_num is out of range');
      }
      return toMatrixResult([source[rowIndex - 1] ?? []]);
    }

    if (rowIndex < 1 || rowIndex > rowCount || columnIndexValue < 1 || columnIndexValue > colCount) {
      return createError(FormulaErrorType.REF, 'INDEX is out of range');
    }

    return source[rowIndex - 1]?.[columnIndexValue - 1] ?? null;
  },
};

const INDIRECT: FunctionDefinition = {
  name: 'INDIRECT',
  minArgs: 1,
  maxArgs: 2,
  description: 'Returns the reference specified by a text string',
  calculate: () => createError(FormulaErrorType.VALUE),
  calculateWithRanges: (args, _expandRange, evaluateNode, getCellValue) => {
    const refTextValue = scalarFromResult(evaluateNode(args[0]) as FormulaResult);
    if (isFormulaError(refTextValue)) return refTextValue;
    if (typeof refTextValue !== 'string') {
      return createError(FormulaErrorType.REF, 'ref_text must be a string');
    }

    const a1Value = (args[1] !== undefined && args[1].type !== ASTNodeType.OMITTED) ? truthy(scalarFromResult(evaluateNode(args[1]) as FormulaResult)) : true;
    if (isFormulaError(a1Value)) return a1Value;
    if (!a1Value) {
      return placeholderError('INDIRECT only supports A1 references');
    }

    const rawReference = refTextValue.includes('!')
      ? refTextValue.slice(refTextValue.lastIndexOf('!') + 1)
      : refTextValue;
    const trimmed = rawReference.trim().replace(/^'/, '').replace(/'$/, '');
    const [startRef, endRef] = trimmed.split(':');
    const start = parseCellReference(startRef);
    if (!start) return createError(FormulaErrorType.REF, 'Invalid reference');

    if (!endRef) {
      // Excel INDIRECT returns 0 for empty cells
      const cellVal = getCellValue(start.row - 1, columnIndex(start));
      return cellVal === null ? 0 : cellVal;
    }

    const end = parseCellReference(endRef);
    if (!end) return createError(FormulaErrorType.REF, 'Invalid reference');
    const matrix = matrixFromNode(
      {
        type: ASTNodeType.RANGE,
        start: { type: ASTNodeType.CELL_REF, ...start },
        end: { type: ASTNodeType.CELL_REF, ...end },
      } as RangeNode,
      evaluateNode,
      getCellValue,
    );
    if (isFormulaError(matrix)) return matrix;
    return toMatrixResult(matrix);
  },
};

const LOOKUP_FN: FunctionDefinition = {
  name: 'LOOKUP',
  minArgs: 2,
  maxArgs: 3,
  description: 'Looks up a value in a one-row or one-column range',
  calculate: () => createError(FormulaErrorType.VALUE),
  calculateWithRanges: (args, _expandRange, evaluateNode, getCellValue) => {
    const lookupValue = scalarFromResult(evaluateNode(args[0]) as FormulaResult);
    if (isFormulaError(lookupValue)) return lookupValue;

    const lookupVector = vectorFromNode(args[1], evaluateNode, getCellValue);
    if (isFormulaError(lookupVector)) return lookupVector;
    const resultVector = (args[2] && args[2].type !== ASTNodeType.OMITTED)
      ? vectorFromNode(args[2], evaluateNode, getCellValue)
      : lookupVector;
    if (isFormulaError(resultVector)) return resultVector;

    if (lookupVector.length !== resultVector.length) {
      return createError(FormulaErrorType.NA, 'lookup_vector and result_vector must have the same length');
    }

    let matchIndex = -1;
    if (typeof lookupValue === 'string' && hasWildcard(lookupValue)) {
      const regexp = wildcardToRegex(lookupValue);
      matchIndex = lookupVector.findIndex((v) => typeof v === 'string' && regexp.test(v));
    } else {
      matchIndex = lookupVector.findIndex((value) => valuesEqual(value, lookupValue));
    }
    if (matchIndex < 0) {
      matchIndex = findApproximateMatch(lookupVector, lookupValue, 'lte');
    }
    if (matchIndex < 0) return createError(FormulaErrorType.NA, 'Value not found');
    return resultVector[matchIndex] ?? null;
  },
};

const MATCH_FN: FunctionDefinition = {
  name: 'MATCH',
  minArgs: 2,
  maxArgs: 3,
  description: 'Returns the position of a lookup value',
  calculate: () => createError(FormulaErrorType.VALUE),
  calculateWithRanges: (args, _expandRange, evaluateNode, getCellValue) => {
    const lookupValue = scalarFromResult(evaluateNode(args[0]) as FormulaResult);
    if (isFormulaError(lookupValue)) return lookupValue;

    const lookupArray = vectorFromNode(args[1], evaluateNode, getCellValue);
    if (isFormulaError(lookupArray)) return lookupArray;

    const matchTypeRaw = (args[2] !== undefined && args[2].type !== ASTNodeType.OMITTED)
      ? toNumber(scalarFromResult(evaluateNode(args[2]) as FormulaResult))
      : 1;
    if (isFormulaError(matchTypeRaw)) return matchTypeRaw;
    const matchType = Math.trunc(matchTypeRaw);
    // HyperFormula: matchType must be -1, 0, or 1
    if (![-1, 0, 1].includes(matchType)) {
      return createError(FormulaErrorType.VALUE, 'match_type must be -1, 0, or 1');
    }

    if (matchType === 0) {
      if (typeof lookupValue === 'string') {
        const hasWild = lookupValue.split('').some((c, i, a) => {
          if (i > 0 && a[i - 1] === '~') return false;
          return c === '*' || c === '?';
        });
        if (hasWild) {
          const regexp = wildcardToRegex(lookupValue);
          const wildcardIndex = lookupArray.findIndex((value) => {
            return typeof value === 'string' && regexp.test(value);
          });
          return wildcardIndex >= 0 ? wildcardIndex + 1 : createError(FormulaErrorType.NA, 'Value not found');
        }
      }
      const exactIndex = lookupArray.findIndex((value) => valuesEqual(value, lookupValue));
      return exactIndex >= 0 ? exactIndex + 1 : createError(FormulaErrorType.NA, 'Value not found');
    }

    if (matchType < 0) {
      const index = findApproximateMatch(lookupArray, lookupValue, 'gte');
      return index >= 0 ? index + 1 : createError(FormulaErrorType.NA, 'Value not found');
    }

    const index = findApproximateMatch(lookupArray, lookupValue, 'lte');
    return index >= 0 ? index + 1 : createError(FormulaErrorType.NA, 'Value not found');
  },
};

const OFFSET_FN: FunctionDefinition = {
  name: 'OFFSET',
  minArgs: 3,
  maxArgs: 5,
  description: 'Returns a reference offset from a starting reference',
  calculate: () => createError(FormulaErrorType.VALUE),
  calculateWithRanges: (args, _expandRange, evaluateNode, getCellValue) => {
    const reference = args[0];
    let startRow = 0;
    let startCol = 0;
    let baseHeight = 1;
    let baseWidth = 1;

    if (reference.type === ASTNodeType.CELL_REF) {
      const cell = reference as CellRefNode;
      startRow = cell.row - 1;
      startCol = columnIndex(cell);
    } else if (reference.type === ASTNodeType.RANGE) {
      const range = reference as RangeNode;
      startRow = Math.min(range.start.row, range.end.row) - 1;
      startCol = Math.min(columnIndex(range.start), columnIndex(range.end));
      baseHeight = Math.abs(range.end.row - range.start.row) + 1;
      baseWidth = Math.abs(columnIndex(range.end) - columnIndex(range.start)) + 1;
    } else {
      return createError(FormulaErrorType.REF, 'reference must be a cell or range');
    }

    const rowOffset = toNumber(scalarFromResult(evaluateNode(args[1]) as FormulaResult));
    const colOffset = toNumber(scalarFromResult(evaluateNode(args[2]) as FormulaResult));
    if (isFormulaError(rowOffset)) return rowOffset;
    if (isFormulaError(colOffset)) return colOffset;

    const height = (args[3] !== undefined && args[3].type !== ASTNodeType.OMITTED)
      ? toNumber(scalarFromResult(evaluateNode(args[3]) as FormulaResult))
      : baseHeight;
    const width = (args[4] !== undefined && args[4].type !== ASTNodeType.OMITTED)
      ? toNumber(scalarFromResult(evaluateNode(args[4]) as FormulaResult))
      : baseWidth;
    if (isFormulaError(height)) return height;
    if (isFormulaError(width)) return width;

    const targetHeight = Math.floor(height);
    const targetWidth = Math.floor(width);
    // HyperFormula: height/width ≤ 0 → #VALUE!
    if (targetHeight < 1 || targetWidth < 1) {
      return createError(FormulaErrorType.VALUE, 'height and width must be greater than zero');
    }

    const targetRow = startRow + Math.floor(rowOffset);
    const targetCol = startCol + Math.floor(colOffset);

    if (targetRow < 0 || targetCol < 0) {
      return createError(FormulaErrorType.REF, 'OFFSET reference is out of bounds');
    }

    const result = Array.from({ length: targetHeight }, (_, rowIndex) =>
      Array.from({ length: targetWidth }, (_, colIndex) =>
        getCellValue(targetRow + rowIndex, targetCol + colIndex),
      ),
    );

    if (targetHeight === 1 && targetWidth === 1) {
      return result[0]?.[0] ?? null;
    }
    return toMatrixResult(result);
  },
};

const ROW: FunctionDefinition = {
  name: 'ROW',
  minArgs: 0,
  maxArgs: 1,
  description: 'Returns the row number of a reference',
  calculate: () => {
    const ctx = getCellPositionContext();
    return ctx !== null ? ctx.currentRow + 1 : 1;
  },
  calculateWithRanges: (args) => {
    if (args.length === 0) {
      const ctx = getCellPositionContext();
      return ctx !== null ? ctx.currentRow + 1 : 1;
    }
    const ref = args[0];
    if (ref.type === ASTNodeType.CELL_REF) {
      return (ref as CellRefNode).row;
    }
    if (ref.type === ASTNodeType.RANGE) {
      const range = ref as RangeNode;
      const startRow = Math.min(range.start.row, range.end.row);
      const endRow = Math.max(range.start.row, range.end.row);
      // Single-row range returns a scalar
      if (startRow === endRow) return startRow;
      // Multi-row range returns a column array of row numbers
      const values: FormulaValue[][] = [];
      for (let r = startRow; r <= endRow; r++) {
        values.push([r]);
      }
      return toMatrixResult(values);
    }
    return 1;
  },
};

const ROWS: FunctionDefinition = {
  name: 'ROWS',
  minArgs: 1,
  maxArgs: 1,
  description: 'Returns the number of rows in an array or reference',
  calculate: () => createError(FormulaErrorType.VALUE),
  calculateWithRanges: (args, _expandRange, evaluateNode, getCellValue) => {
    // Optimized path for range nodes: compute row count directly without building a matrix
    // This handles full-row references (1:1, 1:5) efficiently
    if (args[0].type === ASTNodeType.RANGE) {
      const range = args[0] as RangeNode;
      const startRow = Math.min(range.start.row, range.end.row);
      const endRow = Math.max(range.start.row, range.end.row);
      return endRow - startRow + 1;
    }
    const matrix = matrixFromNode(args[0], evaluateNode, getCellValue);
    if (isFormulaError(matrix)) return matrix;
    return matrix.length;
  },
};

const VLOOKUP: FunctionDefinition = {
  name: 'VLOOKUP',
  minArgs: 3,
  maxArgs: 4,
  description: 'Looks in the first column and returns a value',
  calculate: () => createError(FormulaErrorType.VALUE),
  calculateWithRanges: (args, _expandRange, evaluateNode, getCellValue) => {
    const lookupValue = scalarFromResult(evaluateNode(args[0]) as FormulaResult);
    const table = matrixFromNode(args[1], evaluateNode, getCellValue);
    const columnIndexValue = toNumber(scalarFromResult(evaluateNode(args[2]) as FormulaResult));
    if (isFormulaError(lookupValue)) return lookupValue;
    if (isFormulaError(table)) return table;
    if (isFormulaError(columnIndexValue)) return columnIndexValue;

    const exact = (args[3] === undefined || args[3].type === ASTNodeType.OMITTED) ? false : !truthy(scalarFromResult(evaluateNode(args[3]) as FormulaResult));
    if (isFormulaError(exact)) return exact;

    const colIndexFloor = Math.floor(columnIndexValue);
    // HyperFormula: col_index_num < 1 → #VALUE!, > range width → #REF!
    if (colIndexFloor < 1) {
      return createError(FormulaErrorType.VALUE, 'col_index_num must be greater than or equal to 1');
    }
    const targetColumn = colIndexFloor - 1;
    if (targetColumn >= (table[0]?.length ?? 0)) {
      return createError(FormulaErrorType.REF, 'col_index_num is out of range');
    }

    const firstColumnValues = firstColumn(table);
    let matchIndex = -1;
    if (typeof lookupValue === 'string' && hasWildcard(lookupValue)) {
      const regexp = wildcardToRegex(lookupValue);
      matchIndex = firstColumnValues.findIndex((v) => typeof v === 'string' && regexp.test(v));
    } else {
      matchIndex = firstColumnValues.findIndex((value) => valuesEqual(value, lookupValue));
    }
    if (matchIndex < 0 && !exact) {
      matchIndex = findApproximateMatch(firstColumnValues, lookupValue, 'lte');
    }
    if (matchIndex < 0) return createError(FormulaErrorType.NA, 'Value not found');
    // Excel VLOOKUP returns 0 for empty cells in results
    const vlookupResult = table[matchIndex]?.[targetColumn];
    return vlookupResult === null || vlookupResult === undefined ? 0 : vlookupResult;
  },
};

const XLOOKUP: FunctionDefinition = {
  name: 'XLOOKUP',
  minArgs: 3,
  maxArgs: 6,
  description: 'Searches a range or array and returns a matching item',
  calculate: () => createError(FormulaErrorType.VALUE),
  calculateWithRanges: (args, _expandRange, evaluateNode, getCellValue) => {
    const lookupValue = scalarFromResult(evaluateNode(args[0]) as FormulaResult);
    if (isFormulaError(lookupValue)) return lookupValue;

    const lookupArrayMatrix = matrixFromNode(args[1], evaluateNode, getCellValue);
    const returnArrayMatrix = matrixFromNode(args[2], evaluateNode, getCellValue);
    if (isFormulaError(lookupArrayMatrix)) return lookupArrayMatrix;
    if (isFormulaError(returnArrayMatrix)) return returnArrayMatrix;

    const matchModeRaw = (args[4] !== undefined && args[4].type !== ASTNodeType.OMITTED)
      ? toNumber(scalarFromResult(evaluateNode(args[4]) as FormulaResult))
      : 0;
    const searchModeRaw = (args[5] !== undefined && args[5].type !== ASTNodeType.OMITTED)
      ? toNumber(scalarFromResult(evaluateNode(args[5]) as FormulaResult))
      : 1;
    if (isFormulaError(matchModeRaw)) return matchModeRaw;
    if (isFormulaError(searchModeRaw)) return searchModeRaw;
    const matchMode = Math.trunc(matchModeRaw);
    const searchMode = Math.trunc(searchModeRaw);

    // HyperFormula: matchMode must be 0, -1, 1, or 2; searchMode must be 1, -1, 2, or -2
    if (![0, -1, 1, 2].includes(matchMode)) {
      return createError(FormulaErrorType.VALUE, 'match_mode must be 0, -1, 1, or 2');
    }
    if (![1, -1, 2, -2].includes(searchMode)) {
      return createError(FormulaErrorType.VALUE, 'search_mode must be 1, -1, 2, or -2');
    }

    // Determine search orientation
    const isVerticalSearch = lookupArrayMatrix[0]?.length === 1
      && returnArrayMatrix.length === lookupArrayMatrix.length;
    const isHorizontalSearch = lookupArrayMatrix.length === 1
      && (returnArrayMatrix[0]?.length ?? 0) === (lookupArrayMatrix[0]?.length ?? 0);
    if (!isVerticalSearch && !isHorizontalSearch) {
      return createError(FormulaErrorType.VALUE, 'lookup_array and return_array dimensions do not match');
    }

    const byColumn = !isVerticalSearch;
    const lookupVector = byColumn ? firstRow(lookupArrayMatrix) : firstColumn(lookupArrayMatrix);

    const searchIndexes = Array.from({ length: lookupVector.length }, (_, index) => index);
    // searchMode -1 = search from last; -2 = reverse binary search
    if (searchMode === -1 || searchMode === -2) searchIndexes.reverse();

    let matchIndex = -1;
    const isWildcard = matchMode === 2;
    const lookupText = typeof lookupValue === 'string' ? lookupValue : '';
    // For exact/wildcard match (matchMode 0 or 2), do a linear scan
    for (const index of searchIndexes) {
      const current = lookupVector[index];
      const exactMatch = isWildcard && typeof lookupValue === 'string'
        ? (typeof current === 'string' && wildcardToRegex(lookupText).test(current))
        : valuesEqual(current, lookupValue);
      if (exactMatch) {
        matchIndex = index;
        break;
      }
    }

    // search_mode ±2 = binary search (sorted data); ±1 = linear scan (unsorted).
    const useBinary = searchMode === 2 || searchMode === -2;
    if (matchIndex < 0 && matchMode === -1) {
      matchIndex = useBinary
        ? findApproximateMatch(lookupVector, lookupValue, 'lte')
        : findApproximateMatchLinear(lookupVector, lookupValue, 'lte');
    } else if (matchIndex < 0 && matchMode === 1) {
      matchIndex = useBinary
        ? findApproximateMatch(lookupVector, lookupValue, 'gte')
        : findApproximateMatchLinear(lookupVector, lookupValue, 'gte');
    }

    if (matchIndex < 0) {
      // Omitted if_not_found (empty arg) should return #N/A, not evaluate the empty node
      if (args[3] !== undefined && args[3].type !== ASTNodeType.OMITTED) {
        return scalarFromResult(evaluateNode(args[3]) as FormulaResult);
      }
      return createError(FormulaErrorType.NA, 'Value not found');
    }

    if (byColumn) {
      const column = returnArrayMatrix.map((row) => row[matchIndex] ?? null);
      return column.length === 1 ? column[0] ?? null : toMatrixResult(column.map((value) => [value]));
    }

    const row = returnArrayMatrix[matchIndex] ?? [];
    return row.length <= 1 ? row[0] ?? null : toMatrixResult([row]);
  },
};

const XMATCH: FunctionDefinition = {
  name: 'XMATCH',
  minArgs: 2,
  maxArgs: 4,
  description: 'Searches for a specified item and returns its position',
  calculate: () => createError(FormulaErrorType.VALUE),
  calculateWithRanges: (args, _expandRange, evaluateNode, getCellValue) => {
    const lookupValue = scalarFromResult(evaluateNode(args[0]) as FormulaResult);
    if (isFormulaError(lookupValue)) return lookupValue;

    const lookupArray = vectorFromNode(args[1], evaluateNode, getCellValue);
    if (isFormulaError(lookupArray)) return lookupArray;

    const matchModeRaw = (args[2] !== undefined && args[2].type !== ASTNodeType.OMITTED)
      ? toNumber(scalarFromResult(evaluateNode(args[2]) as FormulaResult))
      : 0;
    const searchModeRaw = (args[3] !== undefined && args[3].type !== ASTNodeType.OMITTED)
      ? toNumber(scalarFromResult(evaluateNode(args[3]) as FormulaResult))
      : 1;
    if (isFormulaError(matchModeRaw)) return matchModeRaw;
    if (isFormulaError(searchModeRaw)) return searchModeRaw;
    const matchMode = Math.trunc(matchModeRaw);
    const searchMode = Math.trunc(searchModeRaw);

    // HyperFormula: matchMode must be 0, -1, 1, or 2; searchMode must be 1, -1, 2, or -2
    if (![0, -1, 1, 2].includes(matchMode)) {
      return createError(FormulaErrorType.VALUE, 'match_mode must be 0, -1, 1, or 2');
    }
    if (![1, -1, 2, -2].includes(searchMode)) {
      return createError(FormulaErrorType.VALUE, 'search_mode must be 1, -1, 2, or -2');
    }

    const indexes = Array.from({ length: lookupArray.length }, (_, index) => index);
    // searchMode -1 = from last; -2 = reverse binary search
    if (searchMode === -1 || searchMode === -2) indexes.reverse();

    let matchIndex = -1;
    const isWildcard = matchMode === 2;
    const lookupText = typeof lookupValue === 'string' ? lookupValue : '';
    for (const index of indexes) {
      const current = lookupArray[index];
      const matches = isWildcard && typeof lookupValue === 'string'
        ? (typeof current === 'string' && wildcardToRegex(lookupText).test(current))
        : valuesEqual(current, lookupValue);
      if (matches) {
        matchIndex = index;
        break;
      }
    }

    const useBinary = searchMode === 2 || searchMode === -2;
    if (matchIndex < 0 && matchMode === -1) {
      matchIndex = useBinary
        ? findApproximateMatch(lookupArray, lookupValue, 'lte')
        : findApproximateMatchLinear(lookupArray, lookupValue, 'lte');
    } else if (matchIndex < 0 && matchMode === 1) {
      matchIndex = useBinary
        ? findApproximateMatch(lookupArray, lookupValue, 'gte')
        : findApproximateMatchLinear(lookupArray, lookupValue, 'gte');
    }

    return matchIndex >= 0 ? matchIndex + 1 : createError(FormulaErrorType.NA, 'Value not found');
  },
};

export const lookupFunctions: FunctionDefinition[] = [
  ADDRESS,
  AREAS,
  CHOOSE,
  COLUMN,
  COLUMNS,
  HLOOKUP,
  HYPERLINK,
  IMAGE,
  INDEX_FN,
  INDIRECT,
  LOOKUP_FN,
  MATCH_FN,
  OFFSET_FN,
  ROW,
  ROWS,
  VLOOKUP,
  XLOOKUP,
  XMATCH,
  ...lookupArrayFunctions,
  ...lookupGroupByFunctions,
];

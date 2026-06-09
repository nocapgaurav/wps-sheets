/**
 * GROUPBY and PIVOTBY formula functions
 */

import {
  FunctionDefinition,
  FormulaErrorType,
  FormulaValue,
  createError,
  isFormulaError,
} from '../types';
import {
  aggregateValueMatrix,
  blankMatrix,
  buildGroupKey,
  collectGroups,
  filteredRowIndexes,
  labelFromKey,
  matrixFromNode,
  parseAggregator,
  rowsFromIndexes,
  toMatrixResult,
} from './lookup-utils';

const FIELDVALUE: FunctionDefinition = {
  name: 'FIELDVALUE',
  minArgs: 2,
  maxArgs: 2,
  description: 'Returns a field from a linked data type',
  calculate: () => createError(FormulaErrorType.NA, 'FIELDVALUE is not supported'),
};

const FORMULATEXT: FunctionDefinition = {
  name: 'FORMULATEXT',
  minArgs: 1,
  maxArgs: 1,
  description: 'Returns a formula as text',
  calculate: (args) => {
    const value = args[0];
    return typeof value === 'string' && value.startsWith('=')
      ? value
      : createError(FormulaErrorType.NA, 'FORMULATEXT is not supported for referenced cells');
  },
};

const GETPIVOTDATA: FunctionDefinition = {
  name: 'GETPIVOTDATA',
  minArgs: 2,
  maxArgs: 255,
  description: 'Returns data stored in a PivotTable',
  calculate: () => createError(FormulaErrorType.NA, 'GETPIVOTDATA is not supported'),
};

const GROUPBY: FunctionDefinition = {
  name: 'GROUPBY',
  minArgs: 3,
  maxArgs: 255,
  description: 'Groups an array by one or more columns',
  calculate: () => createError(FormulaErrorType.VALUE),
  calculateWithRanges: (args, _expandRange, evaluateNode, getCellValue) => {
    const rowFields = matrixFromNode(args[0], evaluateNode, getCellValue);
    const values = matrixFromNode(args[1], evaluateNode, getCellValue);
    if (isFormulaError(rowFields)) return rowFields;
    if (isFormulaError(values)) return values;
    if (rowFields.length !== values.length) {
      return createError(FormulaErrorType.VALUE, 'row_fields and values must have the same number of rows');
    }

    const aggregator = parseAggregator(args[2]);
    if (isFormulaError(aggregator)) return aggregator;

    const filterMatrix = args[6] ? matrixFromNode(args[6], evaluateNode, getCellValue) : null;
    if (filterMatrix && isFormulaError(filterMatrix)) return filterMatrix;

    const rowIndexes = filteredRowIndexes(rowFields.length, filterMatrix);
    if (isFormulaError(rowIndexes)) return rowIndexes;

    const groups = collectGroups(rowFields, rowIndexes);
    if (groups.length === 0) return blankMatrix();

    const resultRows: FormulaValue[][] = [];
    for (const group of groups) {
      const groupedValues = rowsFromIndexes(values, group.rowIndexes);
      const aggregated = aggregateValueMatrix(
        groupedValues,
        aggregator,
        group.keyValues,
        getCellValue,
        'GROUPBY',
      );
      if (isFormulaError(aggregated)) return aggregated;
      resultRows.push([...group.keyValues, ...aggregated]);
    }

    return toMatrixResult(resultRows);
  },
};

const PIVOTBY: FunctionDefinition = {
  name: 'PIVOTBY',
  minArgs: 4,
  maxArgs: 255,
  description: 'Creates a pivoted summary from array data',
  calculate: () => createError(FormulaErrorType.VALUE),
  calculateWithRanges: (args, _expandRange, evaluateNode, getCellValue) => {
    const rowFields = matrixFromNode(args[0], evaluateNode, getCellValue);
    const colFields = matrixFromNode(args[1], evaluateNode, getCellValue);
    const values = matrixFromNode(args[2], evaluateNode, getCellValue);
    if (isFormulaError(rowFields)) return rowFields;
    if (isFormulaError(colFields)) return colFields;
    if (isFormulaError(values)) return values;
    if (rowFields.length !== colFields.length || rowFields.length !== values.length) {
      return createError(
        FormulaErrorType.VALUE,
        'row_fields, col_fields, and values must have the same number of rows',
      );
    }

    const aggregator = parseAggregator(args[3]);
    if (isFormulaError(aggregator)) return aggregator;

    const filterMatrix = args[9] ? matrixFromNode(args[9], evaluateNode, getCellValue) : null;
    if (filterMatrix && isFormulaError(filterMatrix)) return filterMatrix;

    const rowIndexes = filteredRowIndexes(rowFields.length, filterMatrix);
    if (isFormulaError(rowIndexes)) return rowIndexes;

    const rowGroups = collectGroups(rowFields, rowIndexes);
    const colGroups = collectGroups(colFields, rowIndexes);
    if (rowGroups.length === 0 || colGroups.length === 0) return blankMatrix();

    const rowKeyWidth = rowFields[0]?.length ?? 0;
    const valueColumnCount = values[0]?.length ?? 0;
    const headerRow: FormulaValue[] = [
      ...Array.from({ length: rowKeyWidth }, () => null),
      ...colGroups.flatMap((group) => {
        if (valueColumnCount <= 1) {
          return [labelFromKey(group.keyValues)];
        }
        return Array.from({ length: valueColumnCount }, (_, index) => {
          const label = labelFromKey(group.keyValues);
          return `${String(label ?? '')} ${index + 1}`;
        });
      }),
    ];

    const resultRows: FormulaValue[][] = [headerRow];
    for (const rowGroup of rowGroups) {
      const currentRow: FormulaValue[] = [...rowGroup.keyValues];
      for (const colGroup of colGroups) {
        const matchingIndexes = rowGroup.rowIndexes.filter((rowIndex) =>
          buildGroupKey(colFields[rowIndex] ?? []) === buildGroupKey(colGroup.keyValues),
        );
        const groupedValues = rowsFromIndexes(values, matchingIndexes);
        const aggregated = aggregateValueMatrix(
          groupedValues,
          aggregator,
          [...rowGroup.keyValues, ...colGroup.keyValues],
          getCellValue,
          'PIVOTBY',
        );
        if (isFormulaError(aggregated)) return aggregated;
        currentRow.push(...aggregated);
      }
      resultRows.push(currentRow);
    }

    return toMatrixResult(resultRows);
  },
};

const PY: FunctionDefinition = {
  name: 'PY',
  minArgs: 1,
  maxArgs: 255,
  description: 'Creates Python formulas',
  calculate: () => createError(FormulaErrorType.NA, 'PY formulas are not supported'),
};

export const lookupGroupByFunctions: FunctionDefinition[] = [
  FIELDVALUE,
  FORMULATEXT,
  GETPIVOTDATA,
  GROUPBY,
  PIVOTBY,
  PY,
];

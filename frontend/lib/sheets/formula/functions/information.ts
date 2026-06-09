import { getInformationRuntimeContext } from '../informationRuntimeContext';
import {
  ASTNodeType,
  columnLetterToIndex,
  createError,
  FormulaErrorType,
  FunctionDefinition,
  isFormulaError,
  toNumber,
} from '../types';
import type {
  ASTNode,
  FunctionCallNode,
  FormulaError,
  FormulaValue,
  NodeEvaluator,
  RangeExpander,
  CellValueGetter,
} from '../types';

const ERROR_TYPE_CODES: Record<FormulaErrorType, number> = {
  [FormulaErrorType.NULL]: 1,
  [FormulaErrorType.DIV_ZERO]: 2,
  [FormulaErrorType.VALUE]: 3,
  [FormulaErrorType.REF]: 4,
  [FormulaErrorType.NAME]: 5,
  [FormulaErrorType.NUM]: 6,
  [FormulaErrorType.NA]: 7,
  [FormulaErrorType.ERROR]: 8,
  [FormulaErrorType.SPILL]: 9,
  [FormulaErrorType.CALC]: 14,
};

function isReferenceNode(node: ASTNode | undefined): boolean {
  if (!node) return false;
  if (node.type === ASTNodeType.CELL_REF || node.type === ASTNodeType.RANGE) return true;
  // INDIRECT() and other reference-returning functions are also references
  if (node.type === ASTNodeType.FUNCTION_CALL) {
    const name = (node as FunctionCallNode).name?.toUpperCase();
    return name === 'INDIRECT' || name === 'OFFSET' || name === 'INDEX';
  }
  return false;
}

function isRangeNode(node: ASTNode | undefined): boolean {
  return node?.type === ASTNodeType.RANGE;
}

function getReferenceAnchor(node: ASTNode): { row: number; col: number } | null {
  if (node.type === ASTNodeType.CELL_REF) {
    return {
      row: node.row - 1,
      col: columnLetterToIndex(node.column),
    };
  }

  if (node.type === ASTNodeType.RANGE) {
    return {
      row: Math.min(node.start.row, node.end.row) - 1,
      col: Math.min(
        columnLetterToIndex(node.start.column),
        columnLetterToIndex(node.end.column),
      ),
    };
  }

  return null;
}

function isEvenOdd(
  value: FormulaValue,
  parity: 'even' | 'odd',
): boolean | FormulaError {
  const numeric = toNumber(value);
  if (isFormulaError(numeric)) return numeric;
  const truncated = Math.trunc(Math.abs(numeric));
  return parity === 'even' ? truncated % 2 === 0 : truncated % 2 === 1;
}

function mapErrorType(value: FormulaValue): number | FormulaError {
  if (!isFormulaError(value)) {
    return createError(FormulaErrorType.NA, 'ERROR.TYPE requires an error value');
  }

  return ERROR_TYPE_CODES[value.type] ?? 8;
}

function typeOfValue(value: FormulaValue): number {
  if (isFormulaError(value)) return 16;
  if (typeof value === 'number' || value === null) return 1;
  if (typeof value === 'string') return 2;
  if (typeof value === 'boolean') return 4;
  return 16;
}

export const informationFunctions: FunctionDefinition[] = [
  {
    name: 'CELL',
    minArgs: 1,
    maxArgs: 2,
    calculate: () => createError(FormulaErrorType.VALUE, 'CELL requires a reference argument'),
    calculateWithRanges: (
      args: ASTNode[],
      _expandRange: RangeExpander,
      evaluateNode: NodeEvaluator,
      getCellValue: CellValueGetter,
    ): FormulaValue => {
      const infoTypeVal = evaluateNode(args[0]);
      if (isFormulaError(infoTypeVal)) return infoTypeVal;
      const infoType = typeof infoTypeVal === 'string' ? infoTypeVal.toLowerCase().trim() : '';

      // Determine the reference anchor (row/col)
      let refRow = 0;
      let refCol = 0;
      let cellValue: FormulaValue = null;

      if (args.length >= 2 && args[1]) {
        const refArg = args[1];
        const anchor = getReferenceAnchor(refArg);
        if (anchor) {
          refRow = anchor.row;
          refCol = anchor.col;
          cellValue = getCellValue(refRow, refCol);
        } else {
          // Evaluate to get value
          cellValue = evaluateNode(refArg);
        }
      }

      switch (infoType) {
        case 'row':
          return refRow + 1; // 1-based
        case 'col':
          return refCol + 1; // 1-based
        case 'type': {
          if (cellValue === null || cellValue === '') return 'b'; // blank
          if (typeof cellValue === 'string') return 'l'; // label (text)
          return 'v'; // value (number, boolean, error)
        }
        case 'contents':
          return cellValue;
        case 'address': {
          const colLetter = String.fromCharCode(65 + refCol);
          return `$${colLetter}$${refRow + 1}`;
        }
        case 'filename':
          return '';
        case 'format':
          return 'G';
        case 'protect':
          return 0;
        case 'parentheses':
          return 0;
        case 'prefix':
          return '';
        case 'width':
          return 8;
        default:
          return createError(FormulaErrorType.VALUE, `CELL: unsupported info_type "${infoType}"`);
      }
    },
  },
  {
    name: 'ERROR.TYPE',
    minArgs: 1,
    maxArgs: 1,
    calculate: (args) => mapErrorType(args[0] ?? null),
  },
  {
    name: 'ISBLANK',
    minArgs: 1,
    maxArgs: 1,
    calculate: (args) => args[0] === null,
  },
  {
    name: 'ISERR',
    minArgs: 1,
    maxArgs: 1,
    calculate: (args) => isFormulaError(args[0]) && args[0].type !== FormulaErrorType.NA,
  },
  {
    name: 'ISERROR',
    minArgs: 1,
    maxArgs: 1,
    calculate: (args) => isFormulaError(args[0]),
  },
  {
    name: 'ISEVEN',
    minArgs: 1,
    maxArgs: 1,
    calculate: (args) => isEvenOdd(args[0] ?? null, 'even'),
  },
  {
    name: 'ISFORMULA',
    minArgs: 1,
    maxArgs: 1,
    calculate: () => false,
    calculateWithRanges: (args) => {
      const context = getInformationRuntimeContext();
      const firstArg = args[0];
      if (!context?.hasFormulaAt || !firstArg) return false;
      const referenceAnchor = getReferenceAnchor(firstArg);
      return referenceAnchor
        ? context.hasFormulaAt(referenceAnchor.row, referenceAnchor.col)
        : false;
    },
  },
  {
    name: 'ISLOGICAL',
    minArgs: 1,
    maxArgs: 1,
    calculate: (args) => typeof args[0] === 'boolean',
  },
  {
    name: 'ISNA',
    minArgs: 1,
    maxArgs: 1,
    calculate: (args) => isFormulaError(args[0]) && args[0].type === FormulaErrorType.NA,
  },
  {
    name: 'ISNONTEXT',
    minArgs: 1,
    maxArgs: 1,
    calculate: (args) => typeof args[0] !== 'string',
  },
  {
    name: 'ISNUMBER',
    minArgs: 1,
    maxArgs: 1,
    calculate: (args) => typeof args[0] === 'number',
  },
  {
    name: 'ISODD',
    minArgs: 1,
    maxArgs: 1,
    calculate: (args) => isEvenOdd(args[0] ?? null, 'odd'),
  },
  {
    name: 'ISOMITTED',
    minArgs: 1,
    maxArgs: 1,
    calculate: () => false,
  },
  {
    name: 'ISREF',
    minArgs: 1,
    maxArgs: 1,
    calculate: () => false,
    calculateWithRanges: (args) => isReferenceNode(args[0]),
  },
  {
    name: 'ISTEXT',
    minArgs: 1,
    maxArgs: 1,
    calculate: (args) => typeof args[0] === 'string',
  },
  {
    name: 'N',
    minArgs: 1,
    maxArgs: 1,
    calculate: (args) => {
      const value = args[0] ?? null;
      if (isFormulaError(value)) return value;
      if (typeof value === 'number') return value;
      if (typeof value === 'boolean') return value ? 1 : 0;
      return 0;
    },
  },
  {
    name: 'NA',
    minArgs: 0,
    maxArgs: 0,
    calculate: () => createError(FormulaErrorType.NA),
  },
  {
    name: 'SHEET',
    minArgs: 0,
    maxArgs: 1,
    calculate: (args) => {
      const context = getInformationRuntimeContext();
      if (!context) return createError(FormulaErrorType.VALUE, 'SHEET requires workbook context');
      if (args.length === 0 || args[0] === null) return context.currentSheetIndex + 1;

      if (typeof args[0] === 'string') {
        const sheetArg = args[0];
        const targetIndex = context.sheetNames.findIndex(
          (sheetName) => sheetName.toUpperCase() === sheetArg.toUpperCase(),
        );
        return targetIndex >= 0
          ? targetIndex + 1
          : createError(FormulaErrorType.NA, 'Unknown sheet name');
      }

      return createError(FormulaErrorType.VALUE, 'SHEET expects a reference or sheet name');
    },
    calculateWithRanges: (args, _expandRange, evaluateNode) => {
      const context = getInformationRuntimeContext();
      if (!context) return createError(FormulaErrorType.VALUE, 'SHEET requires workbook context');
      if (args.length === 0 || !args[0]) return context.currentSheetIndex + 1;
      if (isReferenceNode(args[0])) return context.currentSheetIndex + 1;
      const value = evaluateNode(args[0]);
      if (typeof value === 'string') {
        const targetIndex = context.sheetNames.findIndex(
          (sheetName) => sheetName.toUpperCase() === value.toUpperCase(),
        );
        return targetIndex >= 0
          ? targetIndex + 1
          : createError(FormulaErrorType.NA, 'Unknown sheet name');
      }
      return createError(FormulaErrorType.VALUE, 'SHEET expects a reference or sheet name');
    },
  },
  {
    name: 'SHEETS',
    minArgs: 0,
    maxArgs: 1,
    calculate: (args) => {
      const context = getInformationRuntimeContext();
      if (!context) return createError(FormulaErrorType.VALUE, 'SHEETS requires workbook context');
      if (args.length === 0 || args[0] === null) return context.totalSheets;

      if (typeof args[0] === 'string') {
        const sheetArg = args[0];
        const matchesSheet = context.sheetNames.some(
          (sheetName) => sheetName.toUpperCase() === sheetArg.toUpperCase(),
        );
        return matchesSheet
          ? 1
          : createError(FormulaErrorType.NA, 'Unknown sheet name');
      }

      return createError(FormulaErrorType.VALUE, 'SHEETS expects a reference or sheet name');
    },
    calculateWithRanges: (args, _expandRange, evaluateNode) => {
      const context = getInformationRuntimeContext();
      if (!context) return createError(FormulaErrorType.VALUE, 'SHEETS requires workbook context');
      if (args.length === 0 || !args[0]) return context.totalSheets;
      if (isReferenceNode(args[0])) return 1;
      const value = evaluateNode(args[0]);
      if (typeof value === 'string') {
        const matchesSheet = context.sheetNames.some(
          (sheetName) => sheetName.toUpperCase() === value.toUpperCase(),
        );
        return matchesSheet ? 1 : createError(FormulaErrorType.NA, 'Unknown sheet name');
      }
      return createError(FormulaErrorType.VALUE, 'SHEETS expects a reference or sheet name');
    },
  },
  {
    name: 'TYPE',
    minArgs: 1,
    maxArgs: 1,
    calculate: (args) => typeOfValue(args[0] ?? null),
    calculateWithRanges: (args, _expandRange, evaluateNode) => {
      const firstArg = args[0];
      if (!firstArg) return 1;
      if (isRangeNode(firstArg)) return 64;
      const value = evaluateNode(firstArg);
      return typeOfValue(value);
    },
  },
];

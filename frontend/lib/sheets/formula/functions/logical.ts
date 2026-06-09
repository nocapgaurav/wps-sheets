import {
  ASTNodeType,
  FunctionDefinition,
  FormulaErrorType,
  FormulaMatrix,
  FormulaResult,
  FormulaValue,
  RangeExpander,
  NodeEvaluator,
  createError,
  isFormulaError,
  isFormulaMatrix,
  toNumber,
} from '../types';
import type {
  ASTNode,
  BinaryOpNode,
  CellValueGetter,
  RangeNode,
} from '../types';
import { columnLetterToIndex } from '../types';
import { Evaluator } from '../evaluator';
import { toMatrixResult, lambdaFunctions } from './logicalLambda';

function toLogicalValue(value: FormulaValue): boolean | ReturnType<typeof createError> {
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

function normalizeComparable(value: FormulaValue): FormulaValue {
  // Excel SWITCH uses strict type matching: number 1 !== string "1"
  // Only case-insensitive for strings; null/blank coerces to 0
  if (value === null) return 0;
  if (typeof value === 'string') return value.toUpperCase();
  return value;
}

/**
 * Strict logical coercion for IFS conditions — only booleans and numbers are valid.
 * Empty strings and non-numeric text produce #VALUE!.
 */
function toStrictLogical(value: FormulaValue): boolean | ReturnType<typeof createError> {
  if (isFormulaError(value)) return value;
  if (typeof value === 'boolean') return value;
  if (typeof value === 'number') return value !== 0;
  if (value === null) return false;
  return createError(FormulaErrorType.VALUE, 'Cannot convert value to logical');
}

function logicalNodeToBoolean(
  node: ASTNode,
  evaluateNode: NodeEvaluator,
  strict?: boolean,
): boolean | ReturnType<typeof createError> {
  const value = evaluateNode(node);
  if (isFormulaMatrix(value)) {
    return createError(FormulaErrorType.VALUE, 'Array result cannot be used as a logical value');
  }
  return strict ? toStrictLogical(value) : toLogicalValue(value);
}

function evaluateResultNode(
  node: ASTNode,
  expandRange: RangeExpander,
  evaluateNode: NodeEvaluator,
): FormulaResult {
  if (node.type === ASTNodeType.RANGE) {
    const rangeValues = expandRange(node);
    if (isFormulaError(rangeValues)) return rangeValues;
    if (rangeValues.length === 0) return null;
    if (rangeValues.length === 1) return rangeValues[0] ?? null;
    return createError(FormulaErrorType.VALUE, 'Range cannot be used as a scalar value');
  }

  return evaluateNode(node);
}

/** Extract a RangeNode from an AST node, checking direct range or binary-op children */
function findRangeInCondition(node: ASTNode): RangeNode | null {
  if (node.type === ASTNodeType.RANGE) return node as RangeNode;
  if (node.type === ASTNodeType.BINARY_OP) {
    const binOp = node as BinaryOpNode;
    if (binOp.left.type === ASTNodeType.RANGE) return binOp.left as RangeNode;
    if (binOp.right.type === ASTNodeType.RANGE) return binOp.right as RangeNode;
  }
  return null;
}

/** Get range dimensions from a RangeNode */
function getRangeDimensions(rangeNode: RangeNode): { rows: number; cols: number; startRow: number; startCol: number } {
  const startRow = rangeNode.start.row - 1;
  const startCol = columnLetterToIndex(rangeNode.start.column);
  const endRow = rangeNode.end.row - 1;
  const endCol = columnLetterToIndex(rangeNode.end.column);
  return {
    startRow: Math.min(startRow, endRow),
    startCol: Math.min(startCol, endCol),
    rows: Math.abs(endRow - startRow) + 1,
    cols: Math.abs(endCol - startCol) + 1,
  };
}

/**
 * Evaluate a branch node as a matrix for array IF.
 * RANGE/ARRAY_LITERAL → flat values reshaped to rows×cols.
 * Everything else → scalar or matrix from evaluateNode.
 */
function evaluateBranchAsMatrix(
  node: ASTNode,
  rows: number,
  cols: number,
  expandRange: RangeExpander,
  evaluateNode: NodeEvaluator,
): FormulaMatrix | FormulaValue {
  if (node.type === ASTNodeType.RANGE || node.type === ASTNodeType.ARRAY_LITERAL) {
    const flat = expandRange(node);
    if (isFormulaError(flat)) return flat;
    const values: FormulaValue[][] = [];
    let idx = 0;
    for (let r = 0; r < rows; r++) {
      const row: FormulaValue[] = [];
      for (let c = 0; c < cols; c++) {
        row.push(flat[idx++] ?? null);
      }
      values.push(row);
    }
    return { kind: 'matrix', rows, cols, values } as FormulaMatrix;
  }
  return evaluateNode(node) as FormulaResult;
}

/**
 * Coerce a value to boolean for AND/OR/XOR from a range-expanded context.
 * Returns null when the value should be ignored (non-coercible text in a range).
 * Returns a FormulaError when the value is an error.
 * Returns boolean otherwise.
 */
function toLogicalFromRange(value: FormulaValue): boolean | null | ReturnType<typeof createError> {
  if (isFormulaError(value)) return value;
  if (typeof value === 'boolean') return value;
  if (typeof value === 'number') return value !== 0;
  if (value === null) return false;
  if (typeof value === 'string') {
    if (value === '') return false;
    const normalized = value.trim().toUpperCase();
    if (normalized === 'TRUE') return true;
    if (normalized === 'FALSE') return false;
    const numeric = toNumber(value);
    if (!isFormulaError(numeric)) return numeric !== 0;
    // Non-coercible text in a range is ignored (not an error) — matches HyperFormula behavior
    return null;
  }
  return createError(FormulaErrorType.VALUE, 'Cannot convert value to logical');
}

/**
 * Collect boolean values from a mix of range and scalar args.
 * Range values: non-coercible text is silently ignored.
 * Direct args: non-coercible text returns #VALUE!.
 */
function expandAndCoerceBooleans(
  args: ASTNode[],
  expandRange: RangeExpander,
  evaluateNode: NodeEvaluator,
): boolean[] | ReturnType<typeof createError> {
  const results: boolean[] = [];
  for (const arg of args) {
    if (arg.type === ASTNodeType.RANGE) {
      const rangeValues = expandRange(arg);
      if (isFormulaError(rangeValues)) return rangeValues;
      for (const v of rangeValues) {
        const coerced = toLogicalFromRange(v);
        if (isFormulaError(coerced)) return coerced;
        if (coerced !== null) results.push(coerced);
      }
    } else {
      const v = evaluateNode(arg);
      // Direct (non-range) args: Excel AND/OR skip text (including "")
      // but coerce "TRUE"/"FALSE" strings
      if (typeof v === 'string') {
        const normalized = v.trim().toUpperCase();
        if (normalized === 'TRUE') { results.push(true); continue; }
        if (normalized === 'FALSE') { results.push(false); continue; }
        // All other text (including "", numeric strings) is ignored. NOTE:
        // Excel returns #VALUE! for a directly-passed non-boolean text arg, but
        // this project deliberately ignores it (see qa-fixes/logical-functions
        // tests) — keeping that established behavior to match the WPS reference.
        continue;
      }
      const coerced = toLogicalValue(v);
      if (isFormulaError(coerced)) return coerced;
      results.push(coerced);
    }
  }
  return results;
}

const TRUE_FN: FunctionDefinition = {
  name: 'TRUE',
  minArgs: 0,
  maxArgs: 0,
  description: 'Returns the logical value TRUE',
  calculate: () => true,
};

const FALSE_FN: FunctionDefinition = {
  name: 'FALSE',
  minArgs: 0,
  maxArgs: 0,
  description: 'Returns the logical value FALSE',
  calculate: () => false,
};

const NOT_FN: FunctionDefinition = {
  name: 'NOT',
  minArgs: 1,
  maxArgs: 1,
  description: 'Changes FALSE to TRUE, or TRUE to FALSE',
  calculate: (args) => {
    const val = args[0];
    // NOT does not accept text strings (including "") — Excel returns #VALUE!
    if (typeof val === 'string') {
      const normalized = val.trim().toUpperCase();
      if (normalized === 'TRUE') return false;
      if (normalized === 'FALSE') return true;
      // Empty string and all other text → #VALUE! in Excel
      return createError(FormulaErrorType.VALUE, 'Cannot convert value to logical');
    }
    const logical = toLogicalValue(val);
    if (isFormulaError(logical)) return logical;
    return !logical;
  },
};

const AND_FN: FunctionDefinition = {
  name: 'AND',
  minArgs: 1,
  maxArgs: 255,
  description: 'Returns TRUE if all arguments are TRUE',
  calculate: (args) => {
    for (const value of args) {
      const logical = toLogicalValue(value);
      if (isFormulaError(logical)) return logical;
      if (!logical) return false;
    }
    return true;
  },
  calculateWithRanges: (args, expandRange, evaluateNode): FormulaResult => {
    const booleans = expandAndCoerceBooleans(args, expandRange, evaluateNode);
    if (isFormulaError(booleans)) return booleans;
    if (booleans.length === 0) return createError(FormulaErrorType.VALUE, 'AND requires at least one logical value');
    return booleans.every((b) => b);
  },
};

const OR_FN: FunctionDefinition = {
  name: 'OR',
  minArgs: 1,
  maxArgs: 255,
  description: 'Returns TRUE if any of the arguments are TRUE',
  calculate: (args) => {
    let sawTrue = false;
    for (const value of args) {
      const logical = toLogicalValue(value);
      if (isFormulaError(logical)) return logical;
      if (logical) sawTrue = true;
    }
    return sawTrue;
  },
  calculateWithRanges: (args, expandRange, evaluateNode): FormulaResult => {
    const booleans = expandAndCoerceBooleans(args, expandRange, evaluateNode);
    if (isFormulaError(booleans)) return booleans;
    if (booleans.length === 0) return createError(FormulaErrorType.VALUE, 'OR requires at least one logical value');
    return booleans.some((b) => b);
  },
};

const XOR_FN: FunctionDefinition = {
  name: 'XOR',
  minArgs: 1,
  maxArgs: 255,
  description: "Returns a logical 'Exclusive Or' of all arguments",
  calculate: (args) => {
    let trueCount = 0;
    for (const value of args) {
      const logical = toLogicalValue(value);
      if (isFormulaError(logical)) return logical;
      if (logical) trueCount += 1;
    }
    return trueCount % 2 === 1;
  },
  calculateWithRanges: (args, expandRange, evaluateNode): FormulaResult => {
    const booleans = expandAndCoerceBooleans(args, expandRange, evaluateNode);
    if (isFormulaError(booleans)) return booleans;
    if (booleans.length === 0) return createError(FormulaErrorType.VALUE, 'XOR requires at least one logical value');
    const trueCount = booleans.filter((b) => b).length;
    return trueCount % 2 === 1;
  },
};

const BITXOR_FN: FunctionDefinition = {
  name: 'BITXOR',
  minArgs: 2,
  maxArgs: 2,
  description: 'Returns a bitwise XOR of two numbers',
  calculate: (args) => {
    const left = toNumber(args[0]);
    const right = toNumber(args[1]);
    if (isFormulaError(left)) return left;
    if (isFormulaError(right)) return right;
    const l = Math.trunc(left), r = Math.trunc(right);
    if (l < 0 || r < 0 || l > 281474976710655 || r > 281474976710655) {
      return createError(FormulaErrorType.NUM, 'BITXOR requires non-negative integers no greater than 2^48-1');
    }
    return Number(BigInt(l) ^ BigInt(r));
  },
};

const BITOR_FN: FunctionDefinition = {
  name: 'BITOR',
  minArgs: 2,
  maxArgs: 2,
  description: 'Returns a bitwise OR of two numbers',
  calculate: (args) => {
    const left = toNumber(args[0]);
    const right = toNumber(args[1]);
    if (isFormulaError(left)) return left;
    if (isFormulaError(right)) return right;
    const l = Math.trunc(left), r = Math.trunc(right);
    if (l < 0 || r < 0 || l > 281474976710655 || r > 281474976710655)
      return createError(FormulaErrorType.NUM, 'BITOR requires non-negative integers no greater than 2^48-1');
    return Number(BigInt(l) | BigInt(r));
  },
};

const BITLSHIFT_FN: FunctionDefinition = {
  name: 'BITLSHIFT',
  minArgs: 2,
  maxArgs: 2,
  description: 'Returns a number shifted left by a specified number of bits',
  calculate: (args) => {
    const num = toNumber(args[0]);
    const shift = toNumber(args[1]);
    if (isFormulaError(num)) return num;
    if (isFormulaError(shift)) return shift;
    const n = Math.trunc(num), s = Math.trunc(shift);
    if (n < 0 || n > 281474976710655 || Math.abs(s) > 53)
      return createError(FormulaErrorType.NUM, 'BITLSHIFT: number out of range');
    if (s < 0) return Number(BigInt(n) >> BigInt(-s));
    const result = Number(BigInt(n) << BigInt(s));
    if (result > 281474976710655) return createError(FormulaErrorType.NUM, 'BITLSHIFT: result exceeds 2^48-1');
    return result;
  },
};

const BITRSHIFT_FN: FunctionDefinition = {
  name: 'BITRSHIFT',
  minArgs: 2,
  maxArgs: 2,
  description: 'Returns a number shifted right by a specified number of bits',
  calculate: (args) => {
    const num = toNumber(args[0]);
    const shift = toNumber(args[1]);
    if (isFormulaError(num)) return num;
    if (isFormulaError(shift)) return shift;
    const n = Math.trunc(num), s = Math.trunc(shift);
    if (n < 0 || n > 281474976710655 || Math.abs(s) > 53)
      return createError(FormulaErrorType.NUM, 'BITRSHIFT: number out of range');
    if (s < 0) return Number(BigInt(n) << BigInt(-s));
    return Number(BigInt(n) >> BigInt(s));
  },
};

const IF_FN: FunctionDefinition = {
  name: 'IF',
  minArgs: 2,
  maxArgs: 3,
  description: 'Returns one value if a condition is TRUE and another if it is FALSE',
  calculate: () => createError(FormulaErrorType.VALUE, 'IF requires expression-aware evaluation'),
  calculateWithRanges: (
    args: ASTNode[],
    expandRange: RangeExpander,
    evaluateNode: NodeEvaluator,
    _getCellValue: CellValueGetter,
  ): FormulaResult => {
    const condResult = evaluateNode(args[0]);

    // Array IF: condition is a matrix — evaluate each element independently
    if (isFormulaMatrix(condResult)) {
      const condMatrix = condResult as FormulaMatrix;
      const { rows, cols } = condMatrix;
      const trueBranch = evaluateBranchAsMatrix(args[1], rows, cols, expandRange, evaluateNode);
      const falseBranch = args[2]
        ? evaluateBranchAsMatrix(args[2], rows, cols, expandRange, evaluateNode)
        : (false as FormulaValue);

      const values: FormulaValue[][] = [];
      for (let r = 0; r < rows; r++) {
        const row: FormulaValue[] = [];
        for (let c = 0; c < cols; c++) {
          const cond = toLogicalValue(condMatrix.values[r]?.[c] as FormulaValue ?? null);
          if (isFormulaError(cond)) { row.push(cond); continue; }
          const branch = cond ? trueBranch : falseBranch;
          row.push(isFormulaMatrix(branch) ? (branch.values[r]?.[c] ?? null) : branch as FormulaValue);
        }
        values.push(row);
      }
      return { kind: 'matrix', rows, cols, values } as FormulaMatrix;
    }

    // Scalar condition (original behavior)
    const condition = toLogicalValue(condResult as FormulaValue);
    if (isFormulaError(condition)) return condition;

    if (condition) {
      return evaluateResultNode(args[1], expandRange, evaluateNode);
    }

    if (args[2]) {
      return evaluateResultNode(args[2], expandRange, evaluateNode);
    }

    return false;
  },
};

/**
 * Evaluate a per-cell expression from a BinaryOp that contains a range.
 * Substitutes the cell value into the correct side of the operator.
 */
function evaluateArrayExpressionForCell(
  exprNode: ASTNode,
  cellValue: FormulaValue,
  evaluateNode: NodeEvaluator,
): FormulaValue {
  if (exprNode.type === ASTNodeType.BINARY_OP) {
    const binOp = exprNode as BinaryOpNode;
    const hasLeftRange = binOp.left.type === ASTNodeType.RANGE;
    const scalarSide = hasLeftRange ? evaluateNode(binOp.right) : evaluateNode(binOp.left);
    const left = hasLeftRange ? cellValue : scalarSide;
    const right = hasLeftRange ? scalarSide : cellValue;
    return Evaluator.computeBinaryOp(left, right, binOp.operator);
  }
  return cellValue;
}

/**
 * Generic array-aware wrapper for IFERROR / IFNA.
 * When the first arg contains a range, evaluates per-cell and returns a matrix.
 */
function arrayAwareErrorHandler(
  args: ASTNode[],
  expandRange: RangeExpander,
  evaluateNode: NodeEvaluator,
  getCellValue: CellValueGetter,
  matchError: (val: FormulaValue | FormulaMatrix) => boolean,
): FormulaResult {
  const rangeNode = findRangeInCondition(args[0]);
  if (rangeNode) {
    const dims = getRangeDimensions(rangeNode);
    const fallbackValue = evaluateNode(args[1]);
    const resultRows: FormulaValue[][] = [];

    for (let r = 0; r < dims.rows; r++) {
      const row: FormulaValue[] = [];
      for (let c = 0; c < dims.cols; c++) {
        const cellVal: FormulaValue = getCellValue(dims.startRow + r, dims.startCol + c);
        const computed = evaluateArrayExpressionForCell(args[0], cellVal, evaluateNode);
        row.push(matchError(computed) ? fallbackValue : computed);
      }
      resultRows.push(row);
    }

    return toMatrixResult(resultRows);
  }

  // Matrix path: handle array literals like {1,#N/A,3}
  const primary = evaluateResultNode(args[0], expandRange, evaluateNode);
  if (isFormulaMatrix(primary)) {
    const fallbackResult = evaluateNode(args[1]);
    const fallbackIsMatrix = isFormulaMatrix(fallbackResult);
    const fallbackScalar = fallbackIsMatrix ? null : fallbackResult as FormulaValue;
    const values: FormulaValue[][] = primary.values.map((row, rowIndex) =>
      row.map((v, colIndex) => {
        if (!matchError(v)) return v;
        if (fallbackIsMatrix) {
          return (fallbackResult as FormulaMatrix).values[rowIndex]?.[colIndex] ?? null;
        }
        return fallbackScalar;
      }) as FormulaValue[],
    );
    return toMatrixResult(values);
  }

  // Scalar path
  if (matchError(primary)) {
    return evaluateResultNode(args[1], expandRange, evaluateNode);
  }
  return primary;
}

const IFERROR_FN: FunctionDefinition = {
  name: 'IFERROR',
  minArgs: 2,
  maxArgs: 2,
  description: 'Returns a fallback value when the first expression evaluates to an error',
  calculate: () => createError(FormulaErrorType.VALUE, 'IFERROR requires expression-aware evaluation'),
  calculateWithRanges: (
    args: ASTNode[],
    expandRange: RangeExpander,
    evaluateNode: NodeEvaluator,
    getCellValue: CellValueGetter,
  ): FormulaResult => {
    return arrayAwareErrorHandler(args, expandRange, evaluateNode, getCellValue, isFormulaError);
  },
};

const IFNA_FN: FunctionDefinition = {
  name: 'IFNA',
  minArgs: 2,
  maxArgs: 2,
  description: 'Returns a fallback value only when the first expression evaluates to #N/A',
  calculate: () => createError(FormulaErrorType.VALUE, 'IFNA requires expression-aware evaluation'),
  calculateWithRanges: (
    args: ASTNode[],
    expandRange: RangeExpander,
    evaluateNode: NodeEvaluator,
    getCellValue: CellValueGetter,
  ): FormulaResult => {
    return arrayAwareErrorHandler(
      args, expandRange, evaluateNode, getCellValue,
      (val) => isFormulaError(val) && val.type === FormulaErrorType.NA,
    );
  },
};

const IFS_FN: FunctionDefinition = {
  name: 'IFS',
  minArgs: 2,
  maxArgs: 254,
  description: 'Returns the value for the first TRUE condition',
  calculate: () => createError(FormulaErrorType.VALUE, 'IFS requires expression-aware evaluation'),
  calculateWithRanges: (
    args: ASTNode[],
    expandRange: RangeExpander,
    evaluateNode: NodeEvaluator,
  ): FormulaResult => {
    if (args.length % 2 !== 0) {
      return createError(FormulaErrorType.VALUE, 'IFS requires condition/value pairs');
    }

    for (let index = 0; index < args.length; index += 2) {
      // IFS uses strict coercion: strings (including "") are #VALUE!, not false
      const condition = logicalNodeToBoolean(args[index], evaluateNode, true);
      if (isFormulaError(condition)) return condition;
      if (condition) {
        return evaluateResultNode(args[index + 1], expandRange, evaluateNode);
      }
    }

    return createError(FormulaErrorType.NA, 'No condition in IFS evaluated to TRUE');
  },
};

/** Evaluate SWITCH for a single scalar expression value */
function switchScalar(
  expression: FormulaValue,
  args: ASTNode[],
  expandRange: RangeExpander,
  evaluateNode: NodeEvaluator,
): FormulaResult {
  if (isFormulaError(expression)) return expression;

  const hasDefault = (args.length - 1) % 2 === 1;
  const pairLimit = hasDefault ? args.length - 1 : args.length;

  for (let index = 1; index < pairLimit; index += 2) {
    const candidate = evaluateResultNode(args[index], expandRange, evaluateNode);
    if (isFormulaError(candidate)) continue;
    if (isFormulaMatrix(candidate)) return createError(FormulaErrorType.VALUE, 'Array cannot be used as a SWITCH value');

    if (normalizeComparable(expression) === normalizeComparable(candidate)) {
      return evaluateResultNode(args[index + 1], expandRange, evaluateNode);
    }
  }

  if (hasDefault) {
    return evaluateResultNode(args[args.length - 1], expandRange, evaluateNode);
  }

  return createError(FormulaErrorType.NA, 'No matching value in SWITCH');
}

const SWITCH_FN: FunctionDefinition = {
  name: 'SWITCH',
  minArgs: 3,
  maxArgs: 255,
  description: 'Evaluates an expression against a list of values',
  calculate: () => createError(FormulaErrorType.VALUE, 'SWITCH requires expression-aware evaluation'),
  calculateWithRanges: (
    args: ASTNode[],
    expandRange: RangeExpander,
    evaluateNode: NodeEvaluator,
  ): FormulaResult => {
    const expression = evaluateResultNode(args[0], expandRange, evaluateNode);

    // Support dynamic arrays: if expression is a matrix, evaluate SWITCH element-wise
    if (isFormulaMatrix(expression)) {
      const resultValues: FormulaValue[][] = [];
      for (let r = 0; r < expression.rows; r++) {
        const row: FormulaValue[] = [];
        for (let c = 0; c < expression.cols; c++) {
          const val = expression.values[r][c];
          const res = switchScalar(val, args, expandRange, evaluateNode);
          if (isFormulaMatrix(res)) return createError(FormulaErrorType.VALUE, 'Nested array in SWITCH result');
          row.push(res as FormulaValue);
        }
        resultValues.push(row);
      }
      return { kind: 'matrix', values: resultValues, rows: expression.rows, cols: expression.cols };
    }

    return switchScalar(expression, args, expandRange, evaluateNode);
  },
};

export const logicalFunctions: FunctionDefinition[] = [
  AND_FN,
  BITLSHIFT_FN,
  BITOR_FN,
  BITRSHIFT_FN,
  BITXOR_FN,
  FALSE_FN,
  IF_FN,
  IFERROR_FN,
  IFNA_FN,
  IFS_FN,
  NOT_FN,
  OR_FN,
  SWITCH_FN,
  TRUE_FN,
  XOR_FN,
  ...lambdaFunctions,
];

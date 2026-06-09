/**
 * Formula Evaluator
 * Tree-walking interpreter that evaluates AST nodes
 */

import {
  ASTNode,
  ASTNodeType,
  NumberNode,
  StringNode,
  BooleanNode,
  CellRefNode,
  IdentifierNode,
  RangeNode,
  OmittedNode,
  BinaryOpNode,
  UnaryOpNode,
  FunctionCallNode,
  LambdaInvokeNode,
  ArrayLiteralNode,
  ErrorNode,
  FormulaValue,
  FormulaResult,
  FormulaMatrix,
  FormulaError,
  FormulaErrorType,
  CellValueGetter,
  CellRange,
  FormulaVariableValue,
  isFormulaError,
  isFormulaMatrix,
  createError,
  toNumber,
  columnLetterToIndex,
} from './types';
import type { InformationRuntimeContext } from './informationRuntimeContext';
import { getFunctionRegistry } from './functions/registry';
import { parseDateArg, dateToExcelSerial } from './functions/date-utils';

export interface EvaluatorContext {
  getCellValue: CellValueGetter;
  currentRow?: number;
  currentCol?: number;
  /** Row offset applied to relative cell references (for data validation formulas) */
  rowOffset?: number;
  /** Column offset applied to relative cell references (for data validation formulas) */
  colOffset?: number;
  variables?: Record<string, FormulaVariableValue>;
  informationContext?: InformationRuntimeContext;
  /**
   * Name of the sheet the formula is being evaluated on. Used to determine
   * whether a sheet-qualified ref is actually local (so circular-ref detection
   * still applies) and as the implicit fallback for unqualified refs.
   */
  currentSheet?: string;
}

export class Evaluator {
  private context: EvaluatorContext;
  /** Set to true when the formula references its own cell (direct circular ref) */
  private circularRefDetected = false;

  constructor(context: EvaluatorContext) {
    this.context = context;
  }

  /** Returns true if a circular reference was detected during evaluation */
  hasCircularReference(): boolean {
    return this.circularRefDetected;
  }

  /** Check if a cell is the one currently being evaluated */
  private isSelfReference(row: number, col: number, sheet?: string): boolean {
    if (
      this.context.currentRow === undefined ||
      this.context.currentCol === undefined ||
      row !== this.context.currentRow ||
      col !== this.context.currentCol
    ) {
      return false;
    }
    // A sheet-qualified ref is only "self" if it names the current sheet.
    // If the caller didn't supply currentSheet, we can't prove the ref is
    // local — treat it as foreign (safer than a false self-ref → 0).
    if (sheet) {
      if (!this.context.currentSheet) return false;
      if (sheet.toLowerCase() !== this.context.currentSheet.toLowerCase()) return false;
    }
    return true;
  }

  evaluate(node: ASTNode): FormulaResult {
    switch (node.type) {
      case ASTNodeType.NUMBER:
        return this.evaluateNumber(node as NumberNode);
      case ASTNodeType.STRING:
        return this.evaluateString(node as StringNode);
      case ASTNodeType.BOOLEAN:
        return this.evaluateBoolean(node as BooleanNode);
      case ASTNodeType.CELL_REF:
        return this.evaluateCellRef(node as CellRefNode);
      case ASTNodeType.IDENTIFIER:
        return this.evaluateIdentifier(node as IdentifierNode);
      case ASTNodeType.RANGE:
        return this.evaluateRangeAsMatrix(node as RangeNode);
      case ASTNodeType.OMITTED:
        return this.evaluateOmitted(node as OmittedNode);
      case ASTNodeType.BINARY_OP:
        return this.evaluateBinaryOp(node as BinaryOpNode);
      case ASTNodeType.UNARY_OP:
        return this.evaluateUnaryOp(node as UnaryOpNode);
      case ASTNodeType.FUNCTION_CALL:
        return this.evaluateFunctionCall(node as FunctionCallNode);
      case ASTNodeType.LAMBDA_INVOKE:
        return this.evaluateLambdaInvoke(node as LambdaInvokeNode);
      case ASTNodeType.ARRAY_LITERAL:
        return this.evaluateArrayLiteral(node as ArrayLiteralNode);
      case ASTNodeType.ERROR:
        return (node as ErrorNode).error;
      default:
        return createError(FormulaErrorType.ERROR, 'Unknown node type');
    }
  }

  private evaluateScalar(node: ASTNode): FormulaValue {
    const result = this.evaluate(node);
    if (isFormulaMatrix(result)) {
      return createError(
        FormulaErrorType.VALUE,
        'Array result cannot be used in a scalar formula context',
      );
    }
    return result;
  }

  private evaluateNumber(node: NumberNode): FormulaValue {
    return node.value;
  }

  private evaluateString(node: StringNode): FormulaValue {
    return node.value;
  }

  private evaluateBoolean(node: BooleanNode): FormulaValue {
    return node.value;
  }

  private evaluateCellRef(node: CellRefNode): FormulaValue {
    let col = columnLetterToIndex(node.column);
    let row = node.row - 1; // Convert to 0-based

    // Apply offsets for relative references (used by data validation formulas).
    // Cross-sheet refs are absolute by sheet identity — don't apply offsets.
    if (!node.sheet) {
      if (this.context.rowOffset && !node.absoluteRow) {
        row += this.context.rowOffset;
      }
      if (this.context.colOffset && !node.absoluteColumn) {
        col += this.context.colOffset;
      }
    }

    if (row < 0 || col < 0) {
      return createError(FormulaErrorType.REF, 'Reference out of bounds');
    }

    if (this.isSelfReference(row, col, node.sheet)) {
      this.circularRefDetected = true;
      return 0;
    }
    return this.context.getCellValue(row, col, node.sheet);
  }

  private evaluateOmitted(_node: OmittedNode): FormulaValue {
    return null;
  }

  private evaluateArrayLiteral(node: ArrayLiteralNode): FormulaMatrix {
    const values: FormulaValue[][] = node.rows.map((row) =>
      row.map((cell) => {
        const result = this.evaluate(cell);
        // Array literal cells must be scalar — flatten matrix to its first cell
        if (isFormulaMatrix(result)) {
          return result.values[0]?.[0] ?? null;
        }
        return result as FormulaValue;
      })
    );
    const rows = values.length;
    const cols = values[0]?.length ?? 0;
    return { kind: 'matrix', values, rows, cols };
  }

  private evaluateIdentifier(node: IdentifierNode): FormulaResult {
    const value = this.context.variables?.[node.name];
    if (value === undefined) {
      return createError(FormulaErrorType.NAME);
    }
    if (Array.isArray(value)) {
      // Convert array variable to a column matrix so lambda-based functions
      // (BYCOL, BYROW, etc.) can detect it as a matrix and return #CALC!
      const rows = value.map((v) => [v as FormulaValue]);
      return { kind: 'matrix' as const, values: rows, rows: rows.length, cols: 1 };
    }
    if (isFormulaMatrix(value)) {
      return value;
    }
    return value;
  }

  private applyScalarOp(op: string, l: FormulaValue, r: FormulaValue): FormulaValue {
    if (isFormulaError(l)) return l;
    if (isFormulaError(r)) return r;
    switch (op) {
      case '+': return this.add(l, r);
      case '-': return this.subtract(l, r);
      case '*': return this.multiply(l, r);
      case '/': return this.divide(l, r);
      case '^': return this.power(l, r);
      case '&': return this.concat(l, r);
      case '=': return this.equals(l, r);
      case '<>': return this.notEquals(l, r);
      case '<': return this.lessThan(l, r);
      case '>': return this.greaterThan(l, r);
      case '<=': return this.lessEqual(l, r);
      case '>=': return this.greaterEqual(l, r);
      default: return createError(FormulaErrorType.ERROR, `Unknown operator: ${op}`);
    }
  }

  private rangeToMatrix(node: BinaryOpNode['left']): FormulaMatrix | null {
    if (node.type !== ASTNodeType.RANGE) return null;
    const rn = node as RangeNode;
    const startCol = columnLetterToIndex(rn.start.column);
    const startRow = rn.start.row - 1;
    const endCol = columnLetterToIndex(rn.end.column);
    const endRow = rn.end.row - 1;
    const minCol = Math.min(startCol, endCol);
    const maxCol = Math.max(startCol, endCol);
    const minRow = Math.min(startRow, endRow);
    const maxRow = Math.max(startRow, endRow);
    const rows = maxRow - minRow + 1;
    const cols = maxCol - minCol + 1;
    const sheet = rn.sheet;
    const values: FormulaValue[][] = [];
    for (let r = minRow; r <= maxRow; r++) {
      const row: FormulaValue[] = [];
      for (let c = minCol; c <= maxCol; c++) {
        row.push(this.context.getCellValue(r, c, sheet));
      }
      values.push(row);
    }
    return { kind: 'matrix', rows, cols, values };
  }

  private evaluateBinaryOp(node: BinaryOpNode): FormulaValue | FormulaMatrix {
    // Expand range operands to matrices so e.g. A1:A5>100 works element-wise
    const leftRaw = node.left.type === ASTNodeType.RANGE
      ? this.rangeToMatrix(node.left)
      : this.evaluate(node.left);
    const rightRaw = node.right.type === ASTNodeType.RANGE
      ? this.rangeToMatrix(node.right)
      : this.evaluate(node.right);
    // Use === undefined (not ??) because null is a valid value for empty cells
    const left = leftRaw === undefined ? createError(FormulaErrorType.VALUE, 'Range cannot be used as a value') : leftRaw;
    const right = rightRaw === undefined ? createError(FormulaErrorType.VALUE, 'Range cannot be used as a value') : rightRaw;

    const leftIsMatrix = isFormulaMatrix(left);
    const rightIsMatrix = isFormulaMatrix(right);

    // Element-wise array arithmetic (e.g. =1/{1;2;0})
    if (leftIsMatrix || rightIsMatrix) {
      const lm = leftIsMatrix ? (left as FormulaMatrix) : null;
      const rm = rightIsMatrix ? (right as FormulaMatrix) : null;
      const rows = Math.max(lm?.rows ?? 1, rm?.rows ?? 1);
      const cols = Math.max(lm?.cols ?? 1, rm?.cols ?? 1);
      const values: FormulaValue[][] = [];
      for (let r = 0; r < rows; r++) {
        const row: FormulaValue[] = [];
        for (let c = 0; c < cols; c++) {
          const lv: FormulaValue = lm ? (lm.values[r]?.[c] ?? null) : (left as FormulaValue);
          const rv: FormulaValue = rm ? (rm.values[r]?.[c] ?? null) : (right as FormulaValue);
          row.push(this.applyScalarOp(node.operator, lv, rv));
        }
        values.push(row);
      }
      return { kind: 'matrix', rows, cols, values } as FormulaMatrix;
    }

    // Both scalars
    return this.applyScalarOp(node.operator, left as FormulaValue, right as FormulaValue);
  }

  private evaluateUnaryOp(node: UnaryOpNode): FormulaResult {
    const operandResult = this.evaluate(node.operand);

    // Handle matrix operands element-wise (e.g. --(A1:A3="Apple"))
    if (isFormulaMatrix(operandResult)) {
      const applyOp = (v: FormulaValue): FormulaValue => {
        if (isFormulaError(v)) return v;
        switch (node.operator) {
          case '-': { const n = toNumber(v); return isFormulaError(n) ? n : -n; }
          case '+': { const n = toNumber(v); return isFormulaError(n) ? n : n; }
          case '%': { const n = toNumber(v); return isFormulaError(n) ? n : n / 100; }
          default: return createError(FormulaErrorType.VALUE);
        }
      };
      const values: FormulaValue[][] = operandResult.values.map(
        (row) => row.map((v) => applyOp(v)),
      );
      return { kind: 'matrix', values, rows: operandResult.rows, cols: operandResult.cols };
    }

    const operand = operandResult as FormulaValue;
    if (isFormulaError(operand)) return operand;

    switch (node.operator) {
      case '-': {
        const num = toNumber(operand);
        if (isFormulaError(num)) return num;
        return -num;
      }
      case '+': {
        const num = toNumber(operand);
        if (isFormulaError(num)) return num;
        return num;
      }
      case '%': {
        const num = toNumber(operand);
        if (isFormulaError(num)) return num;
        return num / 100;
      }
      default:
        return createError(FormulaErrorType.ERROR, `Unknown unary operator: ${node.operator}`);
    }
  }

  // Aggregate functions that should receive literal booleans coerced to numbers.
  // These functions skip booleans from cell references (typeof === 'boolean' → continue)
  // but Excel coerces literal TRUE/FALSE to 1/0 when passed as direct arguments.
  private static readonly BOOLEAN_COERCING_FUNCTIONS = new Set([
    'SUM', 'AVERAGE', 'AVERAGEA', 'MIN', 'MAX', 'MINA', 'MAXA',
    'COUNT', 'COUNTA', 'PRODUCT', 'SUMSQ',
    'MEDIAN', 'MODE', 'LARGE', 'SMALL',
    'STDEV', 'STDEVP', 'STDEV.S', 'STDEV.P',
    'VAR', 'VARP', 'VAR.S', 'VAR.P',
    'DEVSQ', 'AVEDEV', 'GEOMEAN', 'HARMEAN', 'TRIMMEAN',
    'PERCENTILE', 'PERCENTRANK', 'QUARTILE', 'RANK',
  ]);

  // Aggregate functions where literal string args must be coerced to numbers
  // (non-numeric strings → #VALUE!). Excludes MAXA/MINA/AVERAGEA which handle text as 0.
  private static readonly STRING_COERCING_FUNCTIONS = new Set([
    'SUM', 'AVERAGE', 'MIN', 'MAX', 'PRODUCT', 'SUMSQ',
    'MEDIAN', 'MODE', 'LARGE', 'SMALL',
    'STDEV', 'STDEVP', 'STDEV.S', 'STDEV.P',
    'VAR', 'VARP', 'VAR.S', 'VAR.P',
    'DEVSQ', 'AVEDEV', 'GEOMEAN', 'HARMEAN', 'TRIMMEAN',
    'PERCENTILE', 'PERCENTRANK', 'QUARTILE', 'RANK',
  ]);

  // Functions that intentionally receive error values and should NOT have
  // errors auto-propagated before they're called (they handle errors themselves)
  private static readonly ERROR_HANDLING_FUNCTIONS = new Set([
    'IFERROR', 'IFNA', 'ISERROR', 'ISNA', 'ISERR',
    'IF', 'IFS', 'AND', 'OR', 'NOT', 'XOR', 'SWITCH',
    'ERROR.TYPE', 'ISBLANK', 'ISNUMBER', 'ISTEXT', 'ISLOGICAL',
    'ISREF', 'ISNONTEXT', 'TYPE',
    'AGGREGATE',
    // COUNT/COUNTA skip errors in ranges (Excel behavior)
    'COUNT', 'COUNTA',
  ]);

  private evaluateFunctionCall(node: FunctionCallNode): FormulaResult {
    const registry = getFunctionRegistry();
    const funcDef = registry.get(node.name);

    if (!funcDef) {
      return createError(FormulaErrorType.NAME);
    }

    // Validate argument count — use sentinel message so formulaSpill stores
    // the formula text as cell value (Excel shows formula text + red border for wrong arg count)
    if (node.args.length < funcDef.minArgs) {
      return createError(FormulaErrorType.VALUE, '__arg_count_error');
    }
    if (node.args.length > funcDef.maxArgs) {
      return createError(FormulaErrorType.VALUE, '__arg_count_error');
    }

    // Range-aware functions get raw AST args so they can expand each range independently
    if (funcDef.calculateWithRanges) {
      return funcDef.calculateWithRanges(
        node.args,
        (argNode) => {
          if (argNode.type === ASTNodeType.ARRAY_LITERAL) {
            return this.evaluateArrayLiteral(argNode as ArrayLiteralNode).values.flat();
          }
          return this.expandRange(argNode as RangeNode);
        },
        // Type cast: evaluate can return FormulaMatrix for array literals;
        // callers that need matrices (matrixFromNode) already cast back to FormulaResult
        (argNode) => this.evaluate(argNode) as FormulaValue,
        this.context.getCellValue,
        this.context.variables,
      );
    }

    // Vectorization: scalar functions (maxArgs === 1) receiving array literal
    // should apply element-wise and return a spill matrix — like Excel does.
    // e.g. =ABS({-10, 20, -30}) → spills [10, 20, 30]
    if (
      funcDef.maxArgs === 1 &&
      node.args.length === 1 &&
      node.args[0].type === ASTNodeType.ARRAY_LITERAL
    ) {
      const matrix = this.evaluateArrayLiteral(node.args[0] as ArrayLiteralNode);
      const resultValues: FormulaValue[][] = [];
      for (let r = 0; r < matrix.rows; r++) {
        const row: FormulaValue[] = [];
        for (let c = 0; c < matrix.cols; c++) {
          const cellVal = matrix.values[r]?.[c] ?? null;
          const res = funcDef.calculate([cellVal], this.context.getCellValue);
          row.push(isFormulaMatrix(res) ? (res.values[0]?.[0] ?? null) : (res as FormulaValue));
        }
        resultValues.push(row);
      }
      return { kind: 'matrix', values: resultValues, rows: matrix.rows, cols: matrix.cols };
    }

    // Vectorization: scalar functions (maxArgs === 1) receiving a range arg
    // should apply element-wise and return a spill matrix — like Excel does.
    // e.g. =ABS(A1:A3) → spills 3 results
    if (
      funcDef.maxArgs === 1 &&
      node.args.length === 1 &&
      node.args[0].type === ASTNodeType.RANGE
    ) {
      const rangeNode = node.args[0] as RangeNode;
      const startCol = columnLetterToIndex(rangeNode.start.column);
      const startRow = rangeNode.start.row - 1;
      const endCol = columnLetterToIndex(rangeNode.end.column);
      const endRow = rangeNode.end.row - 1;
      const numRows = Math.abs(endRow - startRow) + 1;
      const numCols = Math.abs(endCol - startCol) + 1;
      const flatValues = this.expandRange(rangeNode);
      if (isFormulaError(flatValues)) return flatValues;

      const matrix: FormulaValue[][] = [];
      let idx = 0;
      for (let r = 0; r < numRows; r++) {
        const row: FormulaValue[] = [];
        for (let c = 0; c < numCols; c++) {
          const cellVal = flatValues[idx++] ?? null;
          const res = funcDef.calculate([cellVal], this.context.getCellValue);
          row.push(isFormulaMatrix(res) ? (res.values[0]?.[0] ?? null) : (res as FormulaValue));
        }
        matrix.push(row);
      }
      return { kind: 'matrix', values: matrix, rows: numRows, cols: numCols };
    }

    // Multi-arg vectorization: scalar functions (maxArgs <= 10) where exactly one arg is a range.
    // e.g. =LOG(A1:A3, 10) or =ROUND(5.5, A1:A3) → apply element-wise and spill.
    // maxArgs <= 10 excludes aggregate functions (SUM etc.) which have maxArgs=255.
    if (
      !funcDef.calculateWithRanges &&
      funcDef.maxArgs > 1 &&
      funcDef.maxArgs <= 10
    ) {
      // Check for array literal arg first, then range arg
      const arrayLitArgIdx = node.args.findIndex(a => a.type === ASTNodeType.ARRAY_LITERAL);
      if (arrayLitArgIdx !== -1) {
        const arrMatrix = this.evaluateArrayLiteral(node.args[arrayLitArgIdx] as ArrayLiteralNode);
        const staticArgs: (FormulaValue | null)[] = node.args.map((arg, i) => {
          if (i === arrayLitArgIdx) return null;
          const v = this.evaluateScalar(arg);
          return v;
        });
        for (const sa of staticArgs) {
          if (sa !== null && isFormulaError(sa)) return sa as FormulaValue;
        }
        const resultValues: FormulaValue[][] = [];
        for (let r = 0; r < arrMatrix.rows; r++) {
          const row: FormulaValue[] = [];
          for (let c = 0; c < arrMatrix.cols; c++) {
            const cellVal = arrMatrix.values[r]?.[c] ?? null;
            const callArgs: FormulaValue[] = staticArgs.map((sa, i) =>
              i === arrayLitArgIdx ? cellVal : (sa as FormulaValue)
            );
            const res = funcDef.calculate(callArgs, this.context.getCellValue);
            row.push(isFormulaMatrix(res) ? (res.values[0]?.[0] ?? null) : (res as FormulaValue));
          }
          resultValues.push(row);
        }
        return { kind: 'matrix', values: resultValues, rows: arrMatrix.rows, cols: arrMatrix.cols };
      }
      const rangeArgIdx = node.args.findIndex(a => a.type === ASTNodeType.RANGE);
      if (rangeArgIdx !== -1) {
        const rangeNode = node.args[rangeArgIdx] as RangeNode;
        const startCol = columnLetterToIndex(rangeNode.start.column);
        const startRow = rangeNode.start.row - 1;
        const endCol = columnLetterToIndex(rangeNode.end.column);
        const endRow = rangeNode.end.row - 1;
        const numRows = Math.abs(endRow - startRow) + 1;
        const numCols = Math.abs(endCol - startCol) + 1;
        const flatValues = this.expandRange(rangeNode);
        if (isFormulaError(flatValues)) return flatValues;

        // Evaluate all scalar (non-range) args
        const staticArgs: (FormulaValue | null)[] = node.args.map((arg, i) => {
          if (i === rangeArgIdx) return null; // placeholder
          const v = this.evaluateScalar(arg);
          if (isFormulaError(v)) return v;
          return v;
        });
        for (const sa of staticArgs) {
          if (sa !== null && isFormulaError(sa)) return sa as FormulaValue;
        }

        const matrix: FormulaValue[][] = [];
        let idx = 0;
        for (let r = 0; r < numRows; r++) {
          const row: FormulaValue[] = [];
          for (let c = 0; c < numCols; c++) {
            const cellVal = flatValues[idx++] ?? null;
            const callArgs: FormulaValue[] = staticArgs.map((sa, i) =>
              i === rangeArgIdx ? cellVal : (sa as FormulaValue)
            );
            const res = funcDef.calculate(callArgs, this.context.getCellValue);
            row.push(isFormulaMatrix(res) ? (res.values[0]?.[0] ?? null) : (res as FormulaValue));
          }
          matrix.push(row);
        }
        return { kind: 'matrix', values: matrix, rows: numRows, cols: numCols };
      }
    }

    // Only coerce literal booleans to numbers for aggregate functions.
    // Functions like ISLOGICAL, NOT, IF need raw boolean values.
    const coerceLiteralBooleans = Evaluator.BOOLEAN_COERCING_FUNCTIONS.has(node.name);

    // Standard path: flatten ranges into a single array
    const evaluatedArgs: FormulaValue[] = [];

    for (const arg of node.args) {
      if (arg.type === ASTNodeType.RANGE) {
        // Expand range into array of values
        const rangeValues = this.expandRange(arg as RangeNode);
        if (isFormulaError(rangeValues)) {
          evaluatedArgs.push(rangeValues);
        } else {
          evaluatedArgs.push(...rangeValues);
        }
      } else if (arg.type === ASTNodeType.ARRAY_LITERAL) {
        // Expand inline array literal {1,2,3} into flat array of values
        const matrix = this.evaluateArrayLiteral(arg as ArrayLiteralNode);
        evaluatedArgs.push(...matrix.values.flat());
      } else if (arg.type === ASTNodeType.IDENTIFIER) {
        const variableValue = this.context.variables?.[(arg as IdentifierNode).name];
        if (Array.isArray(variableValue)) {
          evaluatedArgs.push(...variableValue);
        } else if (isFormulaMatrix(variableValue)) {
          evaluatedArgs.push(...variableValue.values.flat());
        } else if (variableValue !== undefined) {
          evaluatedArgs.push(variableValue);
        } else {
          evaluatedArgs.push(this.evaluateScalar(arg));
        }
      } else {
        const val = this.evaluate(arg);
        if (isFormulaMatrix(val)) {
          // Flatten matrix results (e.g. from MAKEARRAY, SUM(IF(A1:A5>0, A1:A5, 0)))
          evaluatedArgs.push(...val.values.flat());
        } else {
          const scalarVal = val as FormulaValue;
          if (coerceLiteralBooleans && arg.type === ASTNodeType.BOOLEAN && typeof scalarVal === 'boolean') {
            evaluatedArgs.push(scalarVal ? 1 : 0);
          } else if (Evaluator.STRING_COERCING_FUNCTIONS.has(node.name) && arg.type === ASTNodeType.STRING && typeof scalarVal === 'string') {
            // For aggregate functions (SUM, AVERAGE, etc.), literal string args
            // must be coerced to numbers. Non-numeric strings → #VALUE! (Excel behavior).
            const num = Number(scalarVal.trim());
            if (!isNaN(num) && scalarVal.trim() !== '') {
              evaluatedArgs.push(num);
            } else {
              evaluatedArgs.push(createError(FormulaErrorType.VALUE));
            }
          } else {
            evaluatedArgs.push(scalarVal);
          }
        }
      }
    }

    // Auto-propagate errors: if any arg is an error and this function doesn't
    // handle errors itself, return the first error (Excel behavior)
    if (!Evaluator.ERROR_HANDLING_FUNCTIONS.has(node.name) && !funcDef.calculateWithRanges) {
      for (const arg of evaluatedArgs) {
        if (isFormulaError(arg)) return arg;
      }
    }

    // Call the function
    return funcDef.calculate(evaluatedArgs, this.context.getCellValue);
  }

  /**
   * Evaluate an inline LAMBDA invocation: =LAMBDA(params..., body)(args...)
   */
  private evaluateLambdaInvoke(node: LambdaInvokeNode): FormulaResult {
    const lambdaNode = node.lambda;
    // LAMBDA args: all except last are parameter names, last is the body
    if (lambdaNode.args.length < 2) {
      return createError(FormulaErrorType.VALUE, 'LAMBDA requires at least one parameter and a body');
    }

    const paramNodes = lambdaNode.args.slice(0, -1);
    const bodyNode = lambdaNode.args[lambdaNode.args.length - 1];

    // Extract parameter names from identifier nodes
    const paramNames: string[] = [];
    for (const paramNode of paramNodes) {
      if (paramNode.type !== ASTNodeType.IDENTIFIER) {
        return createError(FormulaErrorType.VALUE, 'LAMBDA parameters must be names');
      }
      paramNames.push((paramNode as IdentifierNode).name);
    }

    // Validate invocation arg count matches parameter count
    if (node.invokeArgs.length !== paramNames.length) {
      return createError(
        FormulaErrorType.VALUE,
        `LAMBDA expects ${paramNames.length} argument(s), got ${node.invokeArgs.length}`,
      );
    }

    // Evaluate invocation arguments
    const variables: Record<string, FormulaVariableValue> = { ...this.context.variables };
    for (let i = 0; i < paramNames.length; i++) {
      const argValue = this.evaluate(node.invokeArgs[i]);
      variables[paramNames[i].toUpperCase()] = argValue;
    }

    // Evaluate the body with the bound variables
    const bodyEvaluator = new Evaluator({
      ...this.context,
      variables,
    });
    return bodyEvaluator.evaluate(bodyNode);
  }

  /**
   * Evaluate a range node as a FormulaMatrix (2D array of cell values).
   */
  private evaluateRangeAsMatrix(node: RangeNode): FormulaMatrix {
    const startCol = columnLetterToIndex(node.start.column);
    const startRow = node.start.row - 1;
    const endCol = columnLetterToIndex(node.end.column);
    const endRow = node.end.row - 1;
    const minCol = Math.min(startCol, endCol);
    const maxCol = Math.max(startCol, endCol);
    const minRow = Math.min(startRow, endRow);
    const maxRow = Math.max(startRow, endRow);
    const sheet = node.sheet;

    const rows: FormulaValue[][] = [];
    for (let row = minRow; row <= maxRow; row++) {
      const currentRow: FormulaValue[] = [];
      for (let col = minCol; col <= maxCol; col++) {
        if (this.isSelfReference(row, col, sheet)) {
          this.circularRefDetected = true;
          currentRow.push(0);
        } else {
          currentRow.push(this.context.getCellValue(row, col, sheet));
        }
      }
      rows.push(currentRow);
    }

    return {
      kind: 'matrix',
      values: rows,
      rows: maxRow - minRow + 1,
      cols: maxCol - minCol + 1,
    };
  }

  /**
   * Expand a range into an array of cell values
   */
  private expandRange(node: RangeNode): FormulaValue[] | FormulaError {
    let startCol = columnLetterToIndex(node.start.column);
    let startRow = node.start.row - 1;
    let endCol = columnLetterToIndex(node.end.column);
    let endRow = node.end.row - 1;
    const sheet = node.sheet;

    // Apply offsets for relative references (used by data validation formulas).
    // Cross-sheet ranges are absolute by sheet identity — don't apply offsets.
    if (!sheet) {
      if (this.context.rowOffset) {
        if (!node.start.absoluteRow) startRow += this.context.rowOffset;
        if (!node.end.absoluteRow) endRow += this.context.rowOffset;
      }
      if (this.context.colOffset) {
        if (!node.start.absoluteColumn) startCol += this.context.colOffset;
        if (!node.end.absoluteColumn) endCol += this.context.colOffset;
      }
    }

    const minCol = Math.min(startCol, endCol);
    const maxCol = Math.max(startCol, endCol);
    const minRow = Math.min(startRow, endRow);
    const maxRow = Math.max(startRow, endRow);

    const values: FormulaValue[] = [];

    for (let row = minRow; row <= maxRow; row++) {
      for (let col = minCol; col <= maxCol; col++) {
        if (this.isSelfReference(row, col, sheet)) {
          this.circularRefDetected = true;
          values.push(0);
          continue;
        }
        values.push(this.context.getCellValue(row, col, sheet));
      }
    }

    return values;
  }

  // Excel stores/compares numbers at 15 significant decimal digits, so it
  // cleans IEEE-754 artifacts: 0.1+0.2 → exactly 0.3 (and =(0.1+0.2)=0.3 is
  // TRUE). Rounding each arithmetic result to 15 sig figs replicates that.
  private clean(n: number): number {
    if (!isFinite(n) || n === 0) return n;
    return Number(n.toPrecision(15));
  }

  // Arithmetic operations
  // Numeric coercion for arithmetic operators. Same as the shared `toNumber`,
  // but a date-like STRING (a date cell stores its value as text, e.g.
  // "2001/9/26") additionally coerces to its Excel serial number — so date
  // arithmetic like =E4+2 yields the serial (37162), matching Excel/WPS,
  // instead of #VALUE!. Falls back to the original #VALUE! for non-dates.
  private toNum(value: FormulaValue): number | FormulaError {
    const n = toNumber(value);
    if (!isFormulaError(n)) return n;
    if (typeof value === 'string') {
      const d = parseDateArg(value, '');
      if (!isFormulaError(d)) return dateToExcelSerial(d);
    }
    return n;
  }

  private add(left: FormulaValue, right: FormulaValue): FormulaValue {
    const l = this.toNum(left);
    const r = this.toNum(right);
    if (isFormulaError(l)) return l;
    if (isFormulaError(r)) return r;
    const result = l + r;
    if (!isFinite(result)) return createError(FormulaErrorType.NUM);
    return this.clean(result);
  }

  private subtract(left: FormulaValue, right: FormulaValue): FormulaValue {
    const l = this.toNum(left);
    const r = this.toNum(right);
    if (isFormulaError(l)) return l;
    if (isFormulaError(r)) return r;
    const result = l - r;
    if (!isFinite(result)) return createError(FormulaErrorType.NUM);
    return this.clean(result);
  }

  private multiply(left: FormulaValue, right: FormulaValue): FormulaValue {
    const l = this.toNum(left);
    const r = this.toNum(right);
    if (isFormulaError(l)) return l;
    if (isFormulaError(r)) return r;
    const result = l * r;
    if (!isFinite(result)) return createError(FormulaErrorType.NUM);
    return this.clean(result);
  }

  private divide(left: FormulaValue, right: FormulaValue): FormulaValue {
    const l = this.toNum(left);
    const r = this.toNum(right);
    if (isFormulaError(l)) return l;
    if (isFormulaError(r)) return r;
    if (r === 0) return createError(FormulaErrorType.DIV_ZERO);
    return this.clean(l / r);
  }

  private power(left: FormulaValue, right: FormulaValue): FormulaValue {
    const l = this.toNum(left);
    const r = this.toNum(right);
    if (isFormulaError(l)) return l;
    if (isFormulaError(r)) return r;
    if (l === 0 && r < 0) return createError(FormulaErrorType.DIV_ZERO, 'Division by zero');
    const result = Math.pow(l, r);
    if (!isFinite(result)) return createError(FormulaErrorType.NUM);
    return this.clean(result);
  }

  // String operations
  private concat(left: FormulaValue, right: FormulaValue): FormulaValue {
    const toStr = (v: FormulaValue): string => {
      if (v === null) return '';
      if (typeof v === 'boolean') return v ? 'TRUE' : 'FALSE'; // Excel uses uppercase
      return String(v);
    };
    return toStr(left) + toStr(right);
  }

  // Comparison operations
  private equals(left: FormulaValue, right: FormulaValue): FormulaValue {
    return this.compareValues(left, right) === 0;
  }

  private notEquals(left: FormulaValue, right: FormulaValue): FormulaValue {
    return this.compareValues(left, right) !== 0;
  }

  private lessThan(left: FormulaValue, right: FormulaValue): FormulaValue {
    const cmp = this.compareValues(left, right);
    if (isFormulaError(cmp)) return cmp;
    return cmp < 0;
  }

  private greaterThan(left: FormulaValue, right: FormulaValue): FormulaValue {
    const cmp = this.compareValues(left, right);
    if (isFormulaError(cmp)) return cmp;
    return cmp > 0;
  }

  private lessEqual(left: FormulaValue, right: FormulaValue): FormulaValue {
    const cmp = this.compareValues(left, right);
    if (isFormulaError(cmp)) return cmp;
    return cmp <= 0;
  }

  private greaterEqual(left: FormulaValue, right: FormulaValue): FormulaValue {
    const cmp = this.compareValues(left, right);
    if (isFormulaError(cmp)) return cmp;
    return cmp >= 0;
  }

  /**
   * Compare two values, returning -1, 0, or 1 (like Array.sort comparator)
   * Excel type ordering: Numbers(0) < Strings(1) < Booleans(2)
   * Within same type, compare naturally (strings case-insensitive)
   * null/empty treated as 0 for numbers, "" for strings, false for booleans
   */
  private compareValues(left: FormulaValue, right: FormulaValue): number | FormulaError {
    // Handle nulls — Excel treats blank cells as 0 for numeric and "" for string comparisons
    const l = left === null ? (typeof right === 'string' ? '' : 0) : left;
    const r = right === null ? (typeof left === 'string' ? '' : 0) : right;

    // Propagate errors
    if (isFormulaError(l)) return l;
    if (isFormulaError(r)) return r;

    const typeOrd = (v: Exclude<FormulaValue, null | FormulaError>): number => {
      if (typeof v === 'number') return 0;
      if (typeof v === 'string') return 1;
      if (typeof v === 'boolean') return 2;
      return 0;
    };

    const lOrd = typeOrd(l as Exclude<FormulaValue, null | FormulaError>);
    const rOrd = typeOrd(r as Exclude<FormulaValue, null | FormulaError>);

    // Different types: use Excel type hierarchy (numbers < strings < booleans)
    if (lOrd !== rOrd) {
      return lOrd < rOrd ? -1 : 1;
    }

    // Same type comparison
    if (typeof l === 'number' && typeof r === 'number') {
      return l < r ? -1 : l > r ? 1 : 0;
    }
    if (typeof l === 'string' && typeof r === 'string') {
      // Case-insensitive string comparison (Excel default)
      const lLower = l.toLowerCase();
      const rLower = r.toLowerCase();
      return lLower < rLower ? -1 : lLower > rLower ? 1 : 0;
    }
    if (typeof l === 'boolean' && typeof r === 'boolean') {
      return l === r ? 0 : l ? 1 : -1;
    }

    return 0;
  }

  /**
   * Static comparison for use by array-aware functions (e.g. IF with array conditions).
   * Applies a binary comparison operator to two scalar values and returns the boolean result.
   */
  static compareForOperator(left: FormulaValue, right: FormulaValue, operator: string): FormulaValue {
    const instance = new Evaluator({ getCellValue: () => null });
    const cmp = instance.compareValues(left, right);
    if (isFormulaError(cmp)) return cmp;
    switch (operator) {
      case '=': return cmp === 0;
      case '<>': return cmp !== 0;
      case '<': return cmp < 0;
      case '>': return cmp > 0;
      case '<=': return cmp <= 0;
      case '>=': return cmp >= 0;
      default: return createError(FormulaErrorType.VALUE, `Unsupported operator: ${operator}`);
    }
  }

  /**
   * Static helper: apply any binary operator (+, -, *, /, ^, &, =, <>, <, >, <=, >=)
   * to two scalar values. Used by array-aware functions like IFERROR.
   */
  static computeBinaryOp(left: FormulaValue, right: FormulaValue, operator: string): FormulaValue {
    if (isFormulaError(left)) return left;
    if (isFormulaError(right)) return right;
    const instance = new Evaluator({ getCellValue: () => null });
    switch (operator) {
      case '+': return instance.add(left, right);
      case '-': return instance.subtract(left, right);
      case '*': return instance.multiply(left, right);
      case '/': return instance.divide(left, right);
      case '^': return instance.power(left, right);
      case '&': return instance.concat(left, right);
      default: return Evaluator.compareForOperator(left, right, operator);
    }
  }
}

/**
 * Evaluate a formula AST with the given context
 */
export function evaluate(node: ASTNode, context: EvaluatorContext): FormulaResult {
  const evaluator = new Evaluator(context);
  const result = evaluator.evaluate(node);
  // Excel returns 0 for circular references (with iterative calculation off)
  if (evaluator.hasCircularReference()) return 0;
  return result;
}

/**
 * Get the range bounds from a RangeNode
 */
export function getRangeBounds(node: RangeNode): CellRange {
  const startCol = columnLetterToIndex(node.start.column);
  const startRow = node.start.row - 1;
  const endCol = columnLetterToIndex(node.end.column);
  const endRow = node.end.row - 1;

  return {
    startRow: Math.min(startRow, endRow),
    startCol: Math.min(startCol, endCol),
    endRow: Math.max(startRow, endRow),
    endCol: Math.max(startCol, endCol),
  };
}
